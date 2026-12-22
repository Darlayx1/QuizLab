import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  LayoutGrid,
  Lock,
  RefreshCw,
  XCircle,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { PAGE_VARIANTS, SPRING_SMOOTH, SPRING_SNAPPY } from '../../constants/motion';
import {
  formatPerQuestionSeconds,
  getQuizTypeMeta,
  isDeterministicQuizType,
} from '../../constants/presets';
import { useDeviceProfile } from '../../hooks/useDeviceProfile';
import { usePerQuestionTimer, useQuizTimer } from '../../hooks/useQuizTimer';
import { evaluateSingleObjectiveQuestion } from '../../services/gradingService';
import type {
  GeneratedQuiz,
  QuestionEvaluation,
  QuizConfig,
  UserAnswerMap,
  UserAnswerValue,
} from '../../types/quiz';
import { ConfirmModal } from '../ui/ConfirmModal';
import { DesktopNavSidebar } from './DesktopNavSidebar';
import { MobileNavSheet } from './MobileNavSheet';
import { QuestionCard } from './QuestionCard';
import { isQuestionAnswered } from './QuestionNavGrid';
import { QuizTimerBadge } from './QuizTimerBadge';

interface QuizTakingPageProps {
  quiz: GeneratedQuiz;
  config: QuizConfig;
  answers: UserAnswerMap;
  currentIndex: number;
  onCurrentIndexChange: (index: number) => void;
  flaggedIds: Set<number>;
  onToggleFlag: (questionId: number) => void;
  checkedQuestionIds: Set<number>;
  onMarkChecked: (questionId: number, evaluation?: QuestionEvaluation) => void;
  instantEvaluations: Record<number, QuestionEvaluation>;
  onEvaluateSingleWithAi?: (questionId: number) => Promise<void>;
  gradingSingleQuestionId?: number | null;
  /** True when Bank API Key (or legacy config.apiKey) has at least one usable key */
  hasUsableApiKey?: boolean;
  initialElapsedSeconds: number;
  onElapsedChange: (seconds: number) => void;
  initialQuestionElapsedSeconds: number;
  onQuestionElapsedChange: (seconds: number) => void;
  awaitingEvalRetry?: boolean;
  onRetryEvaluation?: () => void;
  onAnswerChange: (questionId: number, value: UserAnswerValue) => void;
  onSubmitQuiz: (elapsedSeconds: number, timedOut: boolean) => void;
  onAbortQuiz?: () => void;
  /** Optional urgency observer to synchronize AmbientCanvas breathing on critical timer */
  onUrgencyChange?: (urgency: 'normal' | 'warning' | 'critical') => void;
  /** Optional portal target inside AppHeader so mobile timer stays sticky & always visible */
  headerTimerSlot?: HTMLElement | null;
}

export function QuizTakingPage({
  quiz,
  config,
  answers,
  currentIndex,
  onCurrentIndexChange,
  flaggedIds,
  onToggleFlag,
  checkedQuestionIds,
  onMarkChecked,
  instantEvaluations,
  onEvaluateSingleWithAi,
  gradingSingleQuestionId = null,
  hasUsableApiKey,
  initialElapsedSeconds,
  onElapsedChange,
  initialQuestionElapsedSeconds,
  onQuestionElapsedChange,
  awaitingEvalRetry = false,
  onRetryEvaluation,
  onAnswerChange,
  onSubmitQuiz,
  onAbortQuiz,
  onUrgencyChange,
  headerTimerSlot = null,
}: QuizTakingPageProps) {
  const device = useDeviceProfile();
  const [navOverlayOpen, setNavOverlayOpen] = useState(false);
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);
  const [confirmSkipSeqOpen, setConfirmSkipSeqOpen] = useState(false);
  const [confirmAbortOpen, setConfirmAbortOpen] = useState(false);
  const [slideDirection, setSlideDirection] = useState(1);

  const safeIndex = Math.min(Math.max(0, currentIndex), Math.max(0, quiz.questions.length - 1));
  const currentQuestion = quiz.questions[safeIndex];
  const isFirst = safeIndex === 0;
  const isLast = safeIndex === quiz.questions.length - 1;
  const isSequential = config.navigationMode === 'sequential';
  const isPerQuestionTimed =
    config.durationMode !== 'unlimited' &&
    isSequential &&
    config.durationScope === 'per_question' &&
    config.perQuestionSeconds !== null &&
    config.perQuestionSeconds > 0;

  const answeredCount = useMemo(
    () => quiz.questions.filter((q) => isQuestionAnswered(answers[q.id])).length,
    [quiz.questions, answers]
  );

  const unansweredCount = quiz.questions.length - answeredCount;
  const typeMeta = getQuizTypeMeta(quiz.quizType);

  const handleTimeUp = useCallback(
    (elapsed: number) => {
      onSubmitQuiz(elapsed, true);
    },
    [onSubmitQuiz]
  );

  const totalTimer = useQuizTimer({
    durationMinutes:
      config.durationMode === 'unlimited' || isPerQuestionTimed
        ? null
        : config.durationMinutes,
    active: !awaitingEvalRetry,
    initialElapsedSeconds,
    onElapsedChange,
    onTimeUp: handleTimeUp,
  });

  const elapsedRef = useRef(totalTimer.elapsedSeconds);
  useEffect(() => {
    elapsedRef.current = totalTimer.elapsedSeconds;
  }, [totalTimer.elapsedSeconds]);

  const navigateToIndex = useCallback(
    (nextIdx: number) => {
      setSlideDirection(nextIdx >= safeIndex ? 1 : -1);
      onCurrentIndexChange(nextIdx);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [safeIndex, onCurrentIndexChange]
  );

  const handlePerQuestionTimeUp = useCallback(() => {
    if (isLast) {
      onSubmitQuiz(elapsedRef.current, true);
    } else {
      setConfirmSkipSeqOpen(false);
      onQuestionElapsedChange(0);
      navigateToIndex(safeIndex + 1);
    }
  }, [isLast, onSubmitQuiz, onQuestionElapsedChange, navigateToIndex, safeIndex]);

  const perQuestionTimer = usePerQuestionTimer({
    secondsPerQuestion: isPerQuestionTimed ? config.perQuestionSeconds : null,
    questionKey: `${quiz.createdAt}-${currentQuestion.id}`,
    active: isPerQuestionTimed && !awaitingEvalRetry,
    initialQuestionElapsed: initialQuestionElapsedSeconds,
    onQuestionElapsedChange,
    onQuestionTimeUp: handlePerQuestionTimeUp,
  });

  const activeRemainingSeconds = isPerQuestionTimed
    ? perQuestionTimer.remainingSeconds
    : totalTimer.remainingSeconds;
  const activeUrgency = isPerQuestionTimed ? perQuestionTimer.urgency : totalTimer.urgency;

  useEffect(() => {
    onUrgencyChange?.(activeUrgency);
  }, [activeUrgency, onUrgencyChange]);

  useEffect(() => {
    if (device.showRightSidebar && navOverlayOpen) {
      setNavOverlayOpen(false);
    }
  }, [device.showRightSidebar, navOverlayOpen]);

  // Desktop keyboard shortcuts
  useEffect(() => {
    if (
      !device.isDesktop ||
      confirmSubmitOpen ||
      confirmSkipSeqOpen ||
      confirmAbortOpen ||
      awaitingEvalRetry
    ) {
      return;
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }

      const isLockedInLearning =
        config.studyMode === 'learning' && checkedQuestionIds.has(currentQuestion.id);

      if (!isLockedInLearning && quiz.quizType === 'multiple_choice' && currentQuestion.options) {
        const keyLower = e.key.toLowerCase();
        const keyMap: Record<string, number> = {
          '1': 0,
          a: 0,
          '2': 1,
          b: 1,
          '3': 2,
          c: 2,
          '4': 3,
          d: 3,
          '5': 4,
          e: 4,
        };
        if (keyLower in keyMap) {
          onAnswerChange(currentQuestion.id, keyMap[keyLower]);
          return;
        }
      }

      if (!isLockedInLearning && quiz.quizType === 'odd_one_out' && currentQuestion.oddOneOutItems) {
        const keyLower = e.key.toLowerCase();
        const keyMap: Record<string, number> = {
          '1': 0,
          a: 0,
          '2': 1,
          b: 1,
          '3': 2,
          c: 2,
          '4': 3,
          d: 3,
          '5': 4,
          e: 4,
        };
        if (keyLower in keyMap && keyMap[keyLower] < currentQuestion.oddOneOutItems.length) {
          onAnswerChange(currentQuestion.id, keyMap[keyLower]);
          return;
        }
      }

      if (!isLockedInLearning && quiz.quizType === 'true_false') {
        const keyLower = e.key.toLowerCase();
        if (keyLower === 't' || keyLower === 'b') {
          onAnswerChange(currentQuestion.id, true);
          return;
        }
        if (keyLower === 'f' || keyLower === 's') {
          onAnswerChange(currentQuestion.id, false);
          return;
        }
      }

      if (!isSequential) {
        const isSliderTarget = target?.getAttribute('role') === 'slider';
        if (isSliderTarget) return;
        if (e.key === 'ArrowRight' && !isLast) {
          navigateToIndex(Math.min(quiz.questions.length - 1, safeIndex + 1));
        } else if (e.key === 'ArrowLeft' && !isFirst) {
          navigateToIndex(Math.max(0, safeIndex - 1));
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    device.isDesktop,
    confirmSubmitOpen,
    confirmSkipSeqOpen,
    confirmAbortOpen,
    awaitingEvalRetry,
    config.studyMode,
    checkedQuestionIds,
    quiz.quizType,
    quiz.questions.length,
    currentQuestion,
    isSequential,
    isFirst,
    isLast,
    safeIndex,
    onAnswerChange,
    navigateToIndex,
  ]);

  const advanceSequential = () => {
    if (isLast) {
      onSubmitQuiz(totalTimer.elapsedSeconds, false);
    } else {
      onQuestionElapsedChange(0);
      navigateToIndex(safeIndex + 1);
    }
  };

  const handleSequentialNextClick = () => {
    const hasCurrentAnswer = isQuestionAnswered(answers[currentQuestion.id]);
    if (!hasCurrentAnswer) {
      setConfirmSkipSeqOpen(true);
      return;
    }
    advanceSequential();
  };

  const handleSelectQuestion = (idx: number) => {
    if (isSequential) return;
    navigateToIndex(idx);
  };

  const handleCheckCurrentAnswer = () => {
    if (isDeterministicQuizType(quiz.quizType)) {
      const ev = evaluateSingleObjectiveQuestion(
        currentQuestion,
        quiz.quizType,
        answers[currentQuestion.id] ?? null,
        quiz.language
      );
      onMarkChecked(currentQuestion.id, ev);
    } else {
      onMarkChecked(currentQuestion.id);
    }
  };

  const mobileAnsweredPct =
    quiz.questions.length > 0 ? Math.round((answeredCount / quiz.questions.length) * 100) : 0;

  const mobileTimerNode = !device.showRightSidebar ? (
    <QuizTimerBadge
      remainingSeconds={activeRemainingSeconds}
      elapsedSeconds={totalTimer.elapsedSeconds}
      urgency={activeUrgency}
      perQuestion={isPerQuestionTimed}
      compact
    />
  ) : null;

  return (
    <motion.section
      variants={PAGE_VARIANTS}
      initial="initial"
      animate="animate"
      exit="exit"
      className="mx-auto w-full max-w-6xl px-4 pb-28 pt-3 sm:px-6 sm:pt-6 lg:pb-14"
    >
      {/* Portal Mobile/Tablet Timer into Sticky AppHeader so it always stays visible */}
      {!device.showRightSidebar && headerTimerSlot && mobileTimerNode
        ? createPortal(mobileTimerNode, headerTimerSlot)
        : null}

      {/* Quiz Title Strip */}
      <div className="mb-3 border-b border-zinc-200/80 pb-3 sm:mb-6 sm:border-0 sm:pb-0 dark:border-zinc-800/80">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="truncate font-display text-lg font-bold tracking-tight text-zinc-950 sm:text-2xl dark:text-zinc-50">
              {quiz.title}
            </h1>
            <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
              <span>{typeMeta.label}</span>
              <span>·</span>
              <span>{config.studyMode === 'learning' ? 'Mode Belajar' : 'Mode Ujian'}</span>
              <span>·</span>
              <span>{isSequential ? 'Sekuensial' : 'Bebas'}</span>
              {isPerQuestionTimed && config.perQuestionSeconds && (
                <>
                  <span>·</span>
                  <span className="font-mono text-indigo-600 dark:text-indigo-400">
                    {formatPerQuestionSeconds(config.perQuestionSeconds)}/soal
                  </span>
                </>
              )}
              {config.difficulty !== null && (
                <>
                  <span>·</span>
                  <span className="font-mono">Level {config.difficulty}/9</span>
                </>
              )}
            </div>
          </div>

          {/* Mobile Controls: Inline Timer Fallback (only when header slot unavailable) + Cancel Button */}
          {!device.showRightSidebar && (
            <div className="flex shrink-0 items-center gap-1.5">
              {!headerTimerSlot && mobileTimerNode}
              {onAbortQuiz && (
                <button
                  type="button"
                  onClick={() => setConfirmAbortOpen(true)}
                  aria-label="Batalkan kuis"
                  title="Batalkan Kuis (tidak tercatat)"
                  className="inline-flex h-9 items-center gap-1 rounded-xl bg-[var(--bg-surface)] px-2.5 text-xs font-semibold text-zinc-600 transition-colors hover:bg-rose-50 hover:text-rose-600 dark:text-zinc-300 dark:hover:bg-rose-500/15 dark:hover:text-rose-400"
                >
                  <XCircle className="h-3.5 w-3.5" />
                  <span className="hidden xs:inline">Batalkan</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Hairline Answered Progress Bar — ONLY on Mobile/Portrait Tablet (PC uses single bar in DesktopNavSidebar) */}
        {!device.showRightSidebar && (
          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-zinc-200/80 dark:bg-zinc-800">
            <motion.div
              animate={{ width: `${mobileAnsweredPct}%` }}
              transition={SPRING_SMOOTH}
              className={`progress-shimmer h-full rounded-full transition-colors duration-300 ${
                mobileAnsweredPct === 100
                  ? 'bg-emerald-500 dark:bg-emerald-400'
                  : 'bg-indigo-600 dark:bg-indigo-500'
              }`}
            />
          </div>
        )}

        {/* Per-Question Countdown Progress Bar */}
        {isPerQuestionTimed && !awaitingEvalRetry && (
          <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-zinc-200/70 dark:bg-zinc-800">
            <motion.div
              animate={{ width: `${perQuestionTimer.progressRatio}%` }}
              transition={{ duration: 0.25 }}
              className={`h-full rounded-full ${
                perQuestionTimer.urgency === 'critical'
                  ? 'bg-rose-500'
                  : perQuestionTimer.urgency === 'warning'
                    ? 'bg-amber-500'
                    : 'bg-emerald-500'
              }`}
            />
          </div>
        )}
      </div>

      {/* Timed-Out AI Evaluation Retry Banner */}
      {awaitingEvalRetry && onRetryEvaluation && (
        <div className="mb-5 flex flex-col items-start justify-between gap-3 rounded-2xl bg-amber-50/90 p-4 sm:flex-row sm:items-center dark:bg-amber-950/40">
          <div>
            <p className="text-sm font-semibold text-amber-900 dark:text-amber-200">
              Waktu kuis telah selesai, tetapi evaluasi AI sempat terhenti.
            </p>
            <p className="mt-0.5 text-xs text-amber-800/80 dark:text-amber-300/80">
              Seluruh jawaban Anda tetap tersimpan utuh. Klik tombol di samping untuk mengulangi
              penilaian AI.
            </p>
          </div>
          <motion.button
            whileTap={{ scale: 0.96 }}
            transition={SPRING_SNAPPY}
            type="button"
            onClick={onRetryEvaluation}
            className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-amber-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-amber-700"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Coba Evaluasi Ulang</span>
          </motion.button>
        </div>
      )}

      {/* Adaptive Grid */}
      <div
        className={
          device.showRightSidebar
            ? 'grid grid-cols-[minmax(0,1fr)_280px] items-start gap-6 xl:grid-cols-[minmax(0,1fr)_304px]'
            : 'mx-auto max-w-3xl'
        }
      >
        {/* Main Focused Question Area */}
        <div className="min-w-0">
          <AnimatePresence mode="wait" custom={slideDirection} initial={false}>
            <QuestionCard
              key={currentQuestion.id}
              question={currentQuestion}
              questionIndex={safeIndex}
              totalQuestions={quiz.questions.length}
              direction={slideDirection}
              quizType={quiz.quizType}
              language={quiz.language}
              studyMode={config.studyMode}
              navigationMode={config.navigationMode}
              answer={answers[currentQuestion.id] ?? null}
              isFlagged={flaggedIds.has(currentQuestion.id)}
              isChecked={checkedQuestionIds.has(currentQuestion.id)}
              instantEvaluation={instantEvaluations[currentQuestion.id] ?? null}
              isGradingSingle={gradingSingleQuestionId === currentQuestion.id}
              canGradeSingleWithAi={
                (hasUsableApiKey ?? config.apiKey.trim().length > 0) &&
                Boolean(onEvaluateSingleWithAi)
              }
              onAnswerChange={(val) => {
                if (!awaitingEvalRetry) {
                  onAnswerChange(currentQuestion.id, val);
                }
              }}
              onToggleFlag={() => onToggleFlag(currentQuestion.id)}
              onCheckAnswer={handleCheckCurrentAnswer}
              onEvaluateSingleWithAi={
                onEvaluateSingleWithAi
                  ? () => void onEvaluateSingleWithAi(currentQuestion.id)
                  : undefined
              }
            />
          </AnimatePresence>

          {/* Desktop/Landscape Bottom Action Bar */}
          {device.showRightSidebar && (
            <div className="mt-5 flex items-center justify-between gap-3">
              {!isSequential ? (
                <>
                  <motion.button
                    whileHover={isFirst ? undefined : { scale: 1.02 }}
                    whileTap={isFirst ? undefined : { scale: 0.96 }}
                    transition={SPRING_SNAPPY}
                    type="button"
                    disabled={isFirst}
                    onClick={() => handleSelectQuestion(safeIndex - 1)}
                    className="group inline-flex items-center gap-2 rounded-2xl bg-[var(--bg-surface)] px-4 py-2.5 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-200/80 disabled:cursor-not-allowed disabled:opacity-35 dark:text-zinc-200 dark:hover:bg-zinc-800"
                  >
                    <ArrowLeft className="h-4 w-4 transition-transform duration-200 group-hover:-translate-x-0.5" />
                    <span>Sebelumnya</span>
                  </motion.button>

                  <span className="hidden text-xs text-zinc-400 xl:inline dark:text-zinc-500">
                    {quiz.quizType === 'multiple_choice' || quiz.quizType === 'odd_one_out'
                      ? 'Pintasan: tombol A–E atau 1–5 · Panah ←/→'
                      : quiz.quizType === 'true_false'
                        ? 'Pintasan: tombol T (Benar) / F (Salah) · Panah ←/→'
                        : quiz.quizType === 'categorization'
                          ? 'Pintasan: tombol 1–3 untuk kelompokkan · Panah ←/→'
                          : quiz.quizType === 'cloze'
                            ? 'Pintasan: Backspace kosongkan rumpang · Panah ←/→'
                            : 'Pintasan: Panah ←/→ untuk pindah soal'}
                  </span>

                  {isLast ? (
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.97 }}
                      transition={SPRING_SNAPPY}
                      type="button"
                      onClick={() => setConfirmSubmitOpen(true)}
                      className="cta-shimmer inline-flex items-center gap-2 rounded-2xl bg-zinc-950 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-zinc-800 dark:bg-indigo-500 dark:hover:bg-indigo-400"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      <span>Selesaikan Kuis</span>
                    </motion.button>
                  ) : (
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.97 }}
                      transition={SPRING_SNAPPY}
                      type="button"
                      onClick={() => handleSelectQuestion(safeIndex + 1)}
                      className="group inline-flex items-center gap-2 rounded-2xl bg-zinc-950 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200"
                    >
                      <span>Selanjutnya</span>
                      <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                    </motion.button>
                  )}
                </>
              ) : (
                <div className="flex w-full items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400">
                    <Lock className="h-3.5 w-3.5" />
                    <span>Mode Sekuensial: soal tidak dapat diulang setelah dilanjutkan</span>
                  </span>
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.97 }}
                    transition={SPRING_SNAPPY}
                    type="button"
                    onClick={handleSequentialNextClick}
                    className="cta-shimmer inline-flex items-center gap-2 rounded-2xl bg-zinc-950 px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-zinc-800 dark:bg-indigo-500 dark:hover:bg-indigo-400"
                  >
                    <span>{isLast ? 'Kunci & Selesaikan' : 'Kunci & Lanjut'}</span>
                    {isLast ? (
                      <CheckCircle2 className="h-4 w-4" />
                    ) : (
                      <ArrowRight className="h-4 w-4" />
                    )}
                  </motion.button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Sticky Sidebar for PC & Landscape Tablet */}
        {device.showRightSidebar && (
          <DesktopNavSidebar
            questions={quiz.questions}
            currentIndex={safeIndex}
            answers={answers}
            flaggedIds={flaggedIds}
            answeredCount={answeredCount}
            navigationMode={config.navigationMode}
            remainingSeconds={activeRemainingSeconds}
            elapsedSeconds={totalTimer.elapsedSeconds}
            urgency={activeUrgency}
            perQuestion={isPerQuestionTimed}
            onSelectIndex={handleSelectQuestion}
            onRequestSubmit={() => setConfirmSubmitOpen(true)}
            onRequestAbort={onAbortQuiz ? () => setConfirmAbortOpen(true) : undefined}
          />
        )}
      </div>

      {/* Sticky Thumb-Friendly Bottom Action Bar for Mobile & Portrait Tablet */}
      {!device.showRightSidebar && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-zinc-200/80 bg-white/92 px-4 pt-3 pb-safe backdrop-blur-xl dark:border-zinc-800/90 dark:bg-zinc-950/92">
          <div className="mx-auto flex max-w-3xl items-center justify-between gap-2.5">
            {!isSequential ? (
              <>
                <motion.button
                  whileTap={isFirst ? undefined : { scale: 0.94 }}
                  transition={SPRING_SNAPPY}
                  type="button"
                  disabled={isFirst}
                  onClick={() => handleSelectQuestion(safeIndex - 1)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[var(--bg-surface)] px-3.5 py-2.5 text-xs font-semibold text-zinc-700 disabled:opacity-35 sm:px-4 sm:text-sm dark:text-zinc-200"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span>Prev</span>
                </motion.button>

                <motion.button
                  whileTap={{ scale: 0.94 }}
                  transition={SPRING_SNAPPY}
                  type="button"
                  onClick={() => setNavOverlayOpen(true)}
                  aria-label="Buka daftar nomor soal"
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[var(--bg-surface)] px-3.5 py-2.5 font-mono text-xs font-semibold text-zinc-700 dark:text-zinc-200"
                >
                  <LayoutGrid className="h-3.5 w-3.5 text-indigo-500" />
                  <span>
                    {safeIndex + 1}/{quiz.questions.length}
                  </span>
                </motion.button>

                {isLast ? (
                  <motion.button
                    whileTap={{ scale: 0.94 }}
                    transition={SPRING_SNAPPY}
                    type="button"
                    onClick={() => setConfirmSubmitOpen(true)}
                    className="cta-shimmer inline-flex items-center justify-center gap-1.5 rounded-xl bg-zinc-950 px-4 py-2.5 text-xs font-semibold text-white sm:px-5 sm:text-sm dark:bg-indigo-500"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Selesai</span>
                  </motion.button>
                ) : (
                  <motion.button
                    whileTap={{ scale: 0.94 }}
                    transition={SPRING_SNAPPY}
                    type="button"
                    onClick={() => handleSelectQuestion(safeIndex + 1)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-zinc-950 px-4 py-2.5 text-xs font-semibold text-white sm:px-5 sm:text-sm dark:bg-white dark:text-zinc-950"
                  >
                    <span>Next</span>
                    <ArrowRight className="h-4 w-4" />
                  </motion.button>
                )}
              </>
            ) : (
              <>
                <motion.button
                  whileTap={{ scale: 0.94 }}
                  transition={SPRING_SNAPPY}
                  type="button"
                  onClick={() => setNavOverlayOpen(true)}
                  aria-label="Buka daftar nomor soal"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--bg-surface)] px-3.5 py-2.5 font-mono text-xs font-semibold text-zinc-700 dark:text-zinc-200"
                >
                  <LayoutGrid className="h-3.5 w-3.5 text-indigo-500" />
                  <span>
                    {safeIndex + 1}/{quiz.questions.length}
                  </span>
                </motion.button>
                <motion.button
                  whileTap={{ scale: 0.96 }}
                  transition={SPRING_SNAPPY}
                  type="button"
                  onClick={handleSequentialNextClick}
                  className="cta-shimmer inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-zinc-950 px-5 py-2.5 text-sm font-semibold text-white dark:bg-indigo-500"
                >
                  <span>{isLast ? 'Kunci & Selesaikan' : 'Kunci & Lanjut'}</span>
                  {isLast ? (
                    <CheckCircle2 className="h-4 w-4" />
                  ) : (
                    <ArrowRight className="h-4 w-4" />
                  )}
                </motion.button>
              </>
            )}
          </div>
        </div>
      )}

      {/* Adaptive Overlay (Bottom Sheet on Mobile / Slide-Over Drawer on Tablet Portrait) */}
      {!device.showRightSidebar && (
        <MobileNavSheet
          open={navOverlayOpen}
          presentation={device.navPresentation === 'drawer' ? 'drawer' : 'sheet'}
          questions={quiz.questions}
          currentIndex={safeIndex}
          answers={answers}
          flaggedIds={flaggedIds}
          answeredCount={answeredCount}
          navigationMode={config.navigationMode}
          onSelectIndex={handleSelectQuestion}
          onClose={() => setNavOverlayOpen(false)}
          onRequestSubmit={() => setConfirmSubmitOpen(true)}
          onRequestAbort={onAbortQuiz ? () => setConfirmAbortOpen(true) : undefined}
        />
      )}

      {/* Submit Confirmation Modal */}
      <ConfirmModal
        open={confirmSubmitOpen}
        title="Selesaikan & nilai kuis sekarang?"
        description={
          unansweredCount > 0
            ? `Anda telah menjawab ${answeredCount} dari ${quiz.questions.length} pertanyaan. Masih ada ${unansweredCount} soal belum dijawab.`
            : `Seluruh ${quiz.questions.length} pertanyaan telah dijawab. Lanjutkan untuk melihat nilai dan pembahasan lengkap?`
        }
        confirmLabel={
          !isDeterministicQuizType(quiz.quizType)
            ? 'Evaluasi dengan AI'
            : 'Lihat Hasil Kuis'
        }
        cancelLabel="Periksa Lagi"
        onConfirm={() => {
          setConfirmSubmitOpen(false);
          onSubmitQuiz(totalTimer.elapsedSeconds, false);
        }}
        onCancel={() => setConfirmSubmitOpen(false)}
      />

      {/* Sequential Unanswered Skip Warning Modal */}
      <ConfirmModal
        open={confirmSkipSeqOpen}
        title="Lanjut tanpa menjawab soal ini?"
        description="Pada mode Sekuensial, Anda tidak dapat kembali ke pertanyaan ini setelah melanjutkannya."
        confirmLabel={isLast ? 'Lewati & Selesaikan' : 'Lewati & Lanjut'}
        cancelLabel="Isi Jawaban Dulu"
        tone="danger"
        onConfirm={() => {
          setConfirmSkipSeqOpen(false);
          advanceSequential();
        }}
        onCancel={() => setConfirmSkipSeqOpen(false)}
      />

      {/* Abort / Cancel Quiz Confirmation Modal (Unrecorded) */}
      <ConfirmModal
        open={confirmAbortOpen}
        title="Batalkan kuis sekarang?"
        description="Sesi kuis yang sedang berjalan akan dihentikan. Progres dan jawaban Anda tidak akan dinilai maupun dicatat ke dalam Riwayat Kuis."
        confirmLabel="Ya, Batalkan Kuis"
        cancelLabel="Lanjutkan Kuis"
        tone="danger"
        onConfirm={() => {
          setConfirmAbortOpen(false);
          onAbortQuiz?.();
        }}
        onCancel={() => setConfirmAbortOpen(false)}
      />
    </motion.section>
  );
}
