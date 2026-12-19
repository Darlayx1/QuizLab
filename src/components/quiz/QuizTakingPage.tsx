import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  LayoutGrid,
  Lock,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { getQuizTypeMeta } from '../../constants/presets';
import { useDeviceProfile } from '../../hooks/useDeviceProfile';
import { useQuizTimer } from '../../hooks/useQuizTimer';
import type {
  GeneratedQuiz,
  QuizConfig,
  UserAnswerMap,
  UserAnswerValue,
} from '../../types/quiz';
import { ConfirmModal } from '../ui/ConfirmModal';
import { ToastBanner } from '../ui/ToastBanner';
import { DesktopNavSidebar } from './DesktopNavSidebar';
import { MobileNavSheet } from './MobileNavSheet';
import { QuestionCard } from './QuestionCard';
import { isQuestionAnswered } from './QuestionNavGrid';
import { QuizTimerBadge } from './QuizTimerBadge';

interface QuizTakingPageProps {
  quiz: GeneratedQuiz;
  config: QuizConfig;
  answers: UserAnswerMap;
  onAnswerChange: (questionId: number, value: UserAnswerValue) => void;
  error: string | null;
  onDismissError: () => void;
  onSubmitQuiz: (elapsedSeconds: number, timedOut: boolean) => void;
}

export function QuizTakingPage({
  quiz,
  config,
  answers,
  onAnswerChange,
  error,
  onDismissError,
  onSubmitQuiz,
}: QuizTakingPageProps) {
  const device = useDeviceProfile();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [flaggedIds, setFlaggedIds] = useState<Set<number>>(() => new Set());
  const [navOverlayOpen, setNavOverlayOpen] = useState(false);
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);
  const [confirmSkipSeqOpen, setConfirmSkipSeqOpen] = useState(false);

  const currentQuestion = quiz.questions[currentIndex];
  const isFirst = currentIndex === 0;
  const isLast = currentIndex === quiz.questions.length - 1;
  const isSequential = config.navigationMode === 'sequential';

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

  const timer = useQuizTimer({
    durationMinutes: config.durationMinutes,
    active: true,
    onTimeUp: handleTimeUp,
  });

  // Close mobile/tablet nav drawer automatically if viewport widens to desktop
  useEffect(() => {
    if (device.showRightSidebar && navOverlayOpen) {
      setNavOverlayOpen(false);
    }
  }, [device.showRightSidebar, navOverlayOpen]);

  // Keyboard shortcuts for Desktop speed (only when not focused in text inputs)
  useEffect(() => {
    if (!device.isDesktop || confirmSubmitOpen || confirmSkipSeqOpen) return;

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

      if (quiz.quizType === 'multiple_choice' && currentQuestion.options) {
        const keyLower = e.key.toLowerCase();
        const keyMap: Record<string, number> = {
          '1': 0, a: 0,
          '2': 1, b: 1,
          '3': 2, c: 2,
          '4': 3, d: 3,
          '5': 4, e: 4,
        };
        if (keyLower in keyMap) {
          onAnswerChange(currentQuestion.id, keyMap[keyLower]);
          return;
        }
      }

      if (quiz.quizType === 'true_false') {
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
        if (e.key === 'ArrowRight' && !isLast) {
          setCurrentIndex((prev) => Math.min(quiz.questions.length - 1, prev + 1));
        } else if (e.key === 'ArrowLeft' && !isFirst) {
          setCurrentIndex((prev) => Math.max(0, prev - 1));
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    device.isDesktop,
    confirmSubmitOpen,
    confirmSkipSeqOpen,
    quiz.quizType,
    quiz.questions.length,
    currentQuestion,
    isSequential,
    isFirst,
    isLast,
    onAnswerChange,
  ]);

  const handleToggleFlag = () => {
    setFlaggedIds((prev) => {
      const next = new Set(prev);
      if (next.has(currentQuestion.id)) next.delete(currentQuestion.id);
      else next.add(currentQuestion.id);
      return next;
    });
  };

  const advanceSequential = () => {
    if (isLast) {
      onSubmitQuiz(timer.elapsedSeconds, false);
    } else {
      setCurrentIndex((prev) => prev + 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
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
    setCurrentIndex(idx);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const progressRatio = ((currentIndex + 1) / quiz.questions.length) * 100;

  return (
    <motion.section
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="mx-auto w-full max-w-6xl px-4 pb-28 pt-4 sm:px-6 sm:pt-6 lg:pb-14"
    >
      {/* Quiz Title Strip + Mobile/Tablet Compact Control Bar */}
      <div className="mb-4 sm:mb-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="truncate font-display text-lg font-bold tracking-tight text-zinc-950 sm:text-2xl dark:text-zinc-50">
              {quiz.title}
            </h1>
            <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
              <span>{typeMeta.label}</span>
              <span>·</span>
              <span>{isSequential ? 'Mode Sekuensial' : 'Mode Bebas'}</span>
              {config.difficulty !== null && (
                <>
                  <span>·</span>
                  <span className="font-mono">Level {config.difficulty}/9</span>
                </>
              )}
            </div>
          </div>

          {/* Compact Access Controls shown ONLY on Mobile & Tablet Portrait (when right sidebar is hidden) */}
          {!device.showRightSidebar && (
            <div className="flex items-center gap-2">
              <QuizTimerBadge
                remainingSeconds={timer.remainingSeconds}
                elapsedSeconds={timer.elapsedSeconds}
                urgency={timer.urgency}
                compact
              />
              <button
                type="button"
                onClick={() => setNavOverlayOpen(true)}
                aria-label="Buka daftar nomor soal"
                className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-800 shadow-2xs transition-all hover:border-zinc-300 active:scale-95 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
              >
                <LayoutGrid className="h-3.5 w-3.5 text-indigo-500" />
                <span className="font-mono">
                  {answeredCount}/{quiz.questions.length}
                </span>
              </button>
            </div>
          )}
        </div>

        {/* Hairline Progress Bar */}
        <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-zinc-200/80 dark:bg-zinc-800">
          <motion.div
            animate={{ width: `${progressRatio}%` }}
            transition={{ duration: 0.25 }}
            className="h-full rounded-full bg-indigo-600 dark:bg-indigo-500"
          />
        </div>
      </div>

      <ToastBanner message={error} onDismiss={onDismissError} />

      {/* Adaptive Grid: 2 Columns on Desktop/Landscape Tablet vs 1 Column on Portrait Tablet/Mobile */}
      <div
        className={
          device.showRightSidebar
            ? 'grid grid-cols-[minmax(0,1fr)_280px] items-start gap-6 xl:grid-cols-[minmax(0,1fr)_304px]'
            : 'mx-auto max-w-3xl'
        }
      >
        {/* Main Focused Question Area */}
        <div className="min-w-0">
          <AnimatePresence mode="wait">
            <QuestionCard
              key={currentQuestion.id}
              question={currentQuestion}
              questionIndex={currentIndex}
              totalQuestions={quiz.questions.length}
              quizType={quiz.quizType}
              navigationMode={config.navigationMode}
              answer={answers[currentQuestion.id] ?? null}
              isFlagged={flaggedIds.has(currentQuestion.id)}
              onAnswerChange={(val) => onAnswerChange(currentQuestion.id, val)}
              onToggleFlag={handleToggleFlag}
            />
          </AnimatePresence>

          {/* Desktop/Landscape Navigation Bar (Below Card) */}
          {device.showRightSidebar && (
            <div className="mt-5 flex items-center justify-between gap-3">
              {!isSequential ? (
                <>
                  <button
                    type="button"
                    disabled={isFirst}
                    onClick={() => handleSelectQuestion(currentIndex - 1)}
                    className="inline-flex items-center gap-2 rounded-2xl border border-zinc-200 bg-white px-4 py-2.5 text-sm font-medium text-zinc-700 transition-all hover:border-zinc-300 hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    <span>Sebelumnya</span>
                  </button>

                  <span className="hidden text-xs text-zinc-400 xl:inline dark:text-zinc-500">
                    {quiz.quizType === 'multiple_choice'
                      ? 'Pintasan: tombol A–E atau 1–5 · Panah ←/→'
                      : quiz.quizType === 'true_false'
                        ? 'Pintasan: tombol T (Benar) / F (Salah) · Panah ←/→'
                        : 'Pintasan: Panah ←/→ untuk pindah soal'}
                  </span>

                  {isLast ? (
                    <button
                      type="button"
                      onClick={() => setConfirmSubmitOpen(true)}
                      className="inline-flex items-center gap-2 rounded-2xl bg-zinc-950 px-5 py-2.5 text-sm font-semibold text-white transition-all hover:bg-zinc-800 active:scale-[0.98] dark:bg-indigo-500 dark:hover:bg-indigo-400"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      <span>Selesaikan Kuis</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleSelectQuestion(currentIndex + 1)}
                      className="inline-flex items-center gap-2 rounded-2xl bg-zinc-950 px-5 py-2.5 text-sm font-semibold text-white transition-all hover:bg-zinc-800 active:scale-[0.98] dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200"
                    >
                      <span>Selanjutnya</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  )}
                </>
              ) : (
                <div className="flex w-full items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400">
                    <Lock className="h-3.5 w-3.5" />
                    <span>Mode Sekuensial: soal tidak dapat diulang setelah dilanjutkan</span>
                  </span>
                  <button
                    type="button"
                    onClick={handleSequentialNextClick}
                    className="inline-flex items-center gap-2 rounded-2xl bg-zinc-950 px-6 py-2.5 text-sm font-semibold text-white transition-all hover:bg-zinc-800 active:scale-[0.98] dark:bg-indigo-500 dark:hover:bg-indigo-400"
                  >
                    <span>{isLast ? 'Kunci & Selesaikan' : 'Kunci & Lanjut'}</span>
                    {isLast ? <CheckCircle2 className="h-4 w-4" /> : <ArrowRight className="h-4 w-4" />}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Sticky Sidebar for PC & Landscape Tablet */}
        {device.showRightSidebar && (
          <DesktopNavSidebar
            questions={quiz.questions}
            currentIndex={currentIndex}
            answers={answers}
            flaggedIds={flaggedIds}
            answeredCount={answeredCount}
            navigationMode={config.navigationMode}
            remainingSeconds={timer.remainingSeconds}
            elapsedSeconds={timer.elapsedSeconds}
            urgency={timer.urgency}
            onSelectIndex={handleSelectQuestion}
            onRequestSubmit={() => setConfirmSubmitOpen(true)}
          />
        )}
      </div>

      {/* Sticky Thumb-Friendly Bottom Action Bar for Mobile & Portrait Tablet */}
      {!device.showRightSidebar && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-zinc-200/90 bg-white/92 px-4 pt-3 pb-safe backdrop-blur-xl dark:border-zinc-800/90 dark:bg-zinc-950/92">
          <div className="mx-auto flex max-w-3xl items-center justify-between gap-2.5">
            {!isSequential ? (
              <>
                <button
                  type="button"
                  disabled={isFirst}
                  onClick={() => handleSelectQuestion(currentIndex - 1)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-zinc-700 disabled:opacity-35 sm:px-4 sm:text-sm dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span>Prev</span>
                </button>

                <button
                  type="button"
                  onClick={() => setNavOverlayOpen(true)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-zinc-200/90 bg-zinc-50 px-3.5 py-2.5 font-mono text-xs font-semibold text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200"
                >
                  <LayoutGrid className="h-3.5 w-3.5 text-indigo-500" />
                  <span>
                    Soal {currentIndex + 1}/{quiz.questions.length}
                  </span>
                </button>

                {isLast ? (
                  <button
                    type="button"
                    onClick={() => setConfirmSubmitOpen(true)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-zinc-950 px-4 py-2.5 text-xs font-semibold text-white sm:px-5 sm:text-sm dark:bg-indigo-500"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Selesai</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleSelectQuestion(currentIndex + 1)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-zinc-950 px-4 py-2.5 text-xs font-semibold text-white sm:px-5 sm:text-sm dark:bg-white dark:text-zinc-950"
                  >
                    <span>Next</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                )}
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setNavOverlayOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 font-mono text-xs font-semibold text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200"
                >
                  <LayoutGrid className="h-3.5 w-3.5 text-indigo-500" />
                  <span>
                    {currentIndex + 1}/{quiz.questions.length}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={handleSequentialNextClick}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-zinc-950 px-5 py-2.5 text-sm font-semibold text-white dark:bg-indigo-500"
                >
                  <span>{isLast ? 'Kunci & Selesaikan' : 'Kunci & Lanjut'}</span>
                  {isLast ? <CheckCircle2 className="h-4 w-4" /> : <ArrowRight className="h-4 w-4" />}
                </button>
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
          currentIndex={currentIndex}
          answers={answers}
          flaggedIds={flaggedIds}
          answeredCount={answeredCount}
          navigationMode={config.navigationMode}
          onSelectIndex={handleSelectQuestion}
          onClose={() => setNavOverlayOpen(false)}
          onRequestSubmit={() => setConfirmSubmitOpen(true)}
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
          quiz.quizType === 'short_answer' || quiz.quizType === 'essay'
            ? 'Evaluasi dengan AI'
            : 'Lihat Hasil Kuis'
        }
        cancelLabel="Periksa Lagi"
        onConfirm={() => {
          setConfirmSubmitOpen(false);
          onSubmitQuiz(timer.elapsedSeconds, false);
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
    </motion.section>
  );
}
