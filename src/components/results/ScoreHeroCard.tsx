import { motion } from 'framer-motion';
import {
  Award,
  CheckCircle2,
  CircleDashed,
  CircleDot,
  Clock,
  Info,
  Plus,
  Printer,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Target,
  TrendingDown,
  TrendingUp,
  XCircle,
} from 'lucide-react';
import { getModelLabel } from '../../constants/models';
import { supportsPartialStatus } from '../../constants/presets';
import { getQuizUiText } from '../../constants/quizLabels';
import { formatDurationClock } from '../../hooks/useQuizTimer';
import {
  getScorePredicate,
  getScoreToneBadgeClass,
  getScoreToneBarClass,
  type ScoreTone,
} from '../../services/gradingService';
import type { QuizAttemptSummary, QuizResult } from '../../types/quiz';

export type HeroMetricFilterTarget = 'correct' | 'partial' | 'incorrect' | 'unanswered';

interface ScoreHeroCardProps {
  result: QuizResult;
  attempts?: QuizAttemptSummary[];
  canUseRemedialAi?: boolean;
  onSelectMetricFilter?: (target: HeroMetricFilterTarget) => void;
  onRetake: () => void;
  onDrillWrong?: () => void;
  onGenerateRemedialAi?: () => void;
  onReconfigure: () => void;
  onPrint?: () => void;
  onNewQuiz: () => void;
}

function getScoreTextTone(tone: ScoreTone): string {
  switch (tone) {
    case 'emerald':
      return 'text-emerald-600 dark:text-emerald-400';
    case 'indigo':
      return 'text-indigo-600 dark:text-indigo-400';
    case 'sky':
      return 'text-sky-600 dark:text-sky-400';
    case 'amber':
      return 'text-amber-600 dark:text-amber-400';
    case 'rose':
      return 'text-rose-600 dark:text-rose-400';
  }
}

function formatScoreNumber(score: number): string {
  return Number.isInteger(score) ? String(score) : score.toFixed(1);
}

export function ScoreHeroCard({
  result,
  attempts = [],
  canUseRemedialAi = false,
  onSelectMetricFilter,
  onRetake,
  onDrillWrong,
  onGenerateRemedialAi,
  onReconfigure,
  onPrint,
  onNewQuiz,
}: ScoreHeroCardProps) {
  const predicate = getScorePredicate(result.finalScore, result.quiz.language);
  const ui = getQuizUiText(result.quiz.language);
  const totalQuestions = Math.max(1, result.quiz.questions.length);
  const hasPartialCategory =
    supportsPartialStatus(result.quiz.quizType) || result.partialCount > 0;
  const weakCount = result.incorrectCount + result.partialCount + result.unansweredCount;
  const clampedScore = Math.min(100, Math.max(0, result.finalScore));
  const formattedScore = formatScoreNumber(result.finalScore);

  const avgSecondsPerQuestion = Math.max(
    1,
    Math.round(result.elapsedSeconds / totalQuestions)
  );
  const totalLimitSeconds =
    result.config.durationScope === 'total' && result.config.durationMinutes
      ? result.config.durationMinutes * 60
      : null;

  // Attempt progression & delta vs previous attempt
  const currentAttemptIdx = attempts.findIndex((a) => a.completedAt === result.completedAt);
  const resolvedIdx = currentAttemptIdx >= 0 ? currentAttemptIdx : 0;
  const previousAttempt = attempts.length > resolvedIdx + 1 ? attempts[resolvedIdx + 1] : null;
  const attemptNumber = attempts.length > 0 ? attempts.length - resolvedIdx : 1;
  const scoreDelta = previousAttempt
    ? Math.round((result.finalScore - previousAttempt.finalScore) * 10) / 10
    : null;
  const isPersonalBest =
    attempts.length > 1 &&
    result.finalScore >= Math.max(...attempts.map((item) => item.finalScore));

  const badgeToneClass = getScoreToneBadgeClass(predicate.tone);
  const barToneClass = getScoreToneBarClass(predicate.tone);
  const scoreTextClass = getScoreTextTone(predicate.tone);

  const drillLabel =
    result.partialCount > 0 ? ui.drillWeakAction : ui.drillWrongAction;

  const pct = (count: number) => Math.round((count / totalQuestions) * 100);

  const handlePrint = () => {
    if (onPrint) {
      onPrint();
    } else {
      window.print();
    }
  };

  const focusRing =
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-zinc-900';

  return (
    <div className="print-avoid-break rounded-3xl border border-zinc-200/90 bg-white p-5 shadow-[0_10px_36px_rgba(9,9,11,0.04)] sm:p-7 dark:border-zinc-800/90 dark:bg-zinc-900/80 dark:shadow-none">
      {/* Band 1: Editorial Quiz Identity & Session Metadata */}
      <div>
        <div className="flex flex-wrap items-center gap-1.5 text-xs text-zinc-600 dark:text-zinc-300">
          <span className="rounded-lg bg-zinc-100 px-2.5 py-0.5 font-medium text-zinc-800 dark:bg-zinc-800 dark:text-zinc-200">
            {ui.quizTypeLabels[result.quiz.quizType]}
          </span>
          <span className="rounded-lg bg-zinc-100 px-2.5 py-0.5 font-mono text-[11px] font-medium text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
            {result.quiz.questions.length} {ui.questionCountSuffix}
          </span>
          <span className="rounded-lg bg-zinc-100 px-2.5 py-0.5 text-[11px] font-medium text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
            {result.config.studyMode === 'learning'
              ? ui.studyModeLearning
              : ui.studyModeExam}
          </span>
          {result.config.difficulty !== null && (
            <span className="rounded-lg bg-zinc-100 px-2.5 py-0.5 font-mono text-[11px] text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
              {ui.levelPrefix} {result.config.difficulty}/9
            </span>
          )}
          <span className="rounded-lg bg-zinc-100 px-2.5 py-0.5 text-[11px] text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400">
            {getModelLabel(result.config.model)}
          </span>
          {result.timedOut && (
            <span className="rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 dark:border-amber-500/35 dark:bg-amber-500/15 dark:text-amber-300">
              {ui.timedOutBadge}
            </span>
          )}
        </div>

        <h1 className="mt-3 font-display text-2xl font-bold tracking-tight text-zinc-950 sm:text-[28px] sm:leading-tight dark:text-zinc-50">
          {result.quiz.title}
        </h1>
        {result.quiz.summary && (
          <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
            {result.quiz.summary}
          </p>
        )}
      </div>

      {/* Band 2: Dominant Score Numeral & Proportional Score Feedback */}
      <div className="mt-6 border-t border-zinc-100 pt-5 dark:border-zinc-800/80">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          {/* Dominant Score Block */}
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                {ui.finalScoreEyebrow}
              </span>
              {attempts.length > 1 && (
                <span className="rounded-md bg-zinc-100 px-2 py-0.5 font-mono text-[11px] font-medium text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                  {ui.attemptPrefix} #{attemptNumber}
                </span>
              )}
              {isPersonalBest && (
                <span className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300">
                  <Award className="h-3 w-3" />
                  <span>{ui.bestRecordLabel}</span>
                </span>
              )}
            </div>

            <div className="mt-1.5 flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
              <span
                className={`font-mono text-5xl font-extrabold leading-none tracking-tighter tabular-nums sm:text-6xl ${scoreTextClass}`}
              >
                {formattedScore}
              </span>
              <span className="font-mono text-lg font-medium text-zinc-500 sm:text-xl dark:text-zinc-400">
                / 100
              </span>

              {scoreDelta !== null && (
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-xs font-semibold ${
                    scoreDelta > 0
                      ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
                      : scoreDelta < 0
                        ? 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300'
                        : 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300'
                  }`}
                >
                  {scoreDelta > 0 ? (
                    <>
                      <TrendingUp className="h-3.5 w-3.5" />
                      <span>
                        +{formatScoreNumber(scoreDelta)} {ui.deltaVsPreviousLabel}
                      </span>
                    </>
                  ) : scoreDelta < 0 ? (
                    <>
                      <TrendingDown className="h-3.5 w-3.5" />
                      <span>
                        {formatScoreNumber(scoreDelta)} {ui.deltaVsPreviousLabel}
                      </span>
                    </>
                  ) : (
                    <span>{ui.deltaSameLabel}</span>
                  )}
                </span>
              )}
            </div>
          </div>

          {/* Score Feedback & Predicate Block */}
          <div className="md:max-w-md md:text-right">
            <span
              className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold ${badgeToneClass}`}
            >
              {predicate.label}
            </span>
            <p className="mt-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-300">
              {predicate.feedback}
            </p>
          </div>
        </div>

        {/* Band 3: Edge-to-Edge Full-Width Horizontal Progress Bar */}
        <div className="mt-4 w-full">
          <div
            role="progressbar"
            aria-valuenow={clampedScore}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`${ui.scoreProgressAriaLabel}: ${formattedScore} / 100`}
            className="relative h-3.5 w-full overflow-hidden rounded-full bg-zinc-100 ring-1 ring-inset ring-zinc-200/80 sm:h-4 dark:bg-zinc-800 dark:ring-zinc-700/60"
          >
            {/* Subtle architectural benchmark markers at 50%, 75%, 90% */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-[50%] z-10 w-px bg-white/60 dark:bg-zinc-950/50"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-[75%] z-10 w-px bg-white/60 dark:bg-zinc-950/50"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-[90%] z-10 w-px bg-white/60 dark:bg-zinc-950/50"
            />

            {clampedScore > 0 && (
              <motion.div
                initial={{ width: '0%' }}
                animate={{ width: `${clampedScore}%` }}
                transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
                className={`h-full rounded-full ${barToneClass}`}
              />
            )}
          </div>

          <div
            aria-hidden="true"
            className="relative mt-1.5 h-4 font-mono text-[11px] text-zinc-500 dark:text-zinc-400"
          >
            <span className="absolute left-0">0</span>
            <span className="absolute left-[50%] hidden -translate-x-1/2 sm:inline">50</span>
            <span className="absolute left-[75%] hidden -translate-x-1/2 sm:inline">75</span>
            <span className="absolute left-[90%] hidden -translate-x-1/2 sm:inline">90</span>
            <span className="absolute right-0">100</span>
          </div>
        </div>
      </div>

      {/* Band 4: Metrics Breakdown Strip (Zero-Orphan Mobile Grid + Unique Icons) */}
      <div
        className={`mt-5 grid gap-2.5 ${
          hasPartialCategory ? 'grid-cols-2 sm:grid-cols-5' : 'grid-cols-2 sm:grid-cols-4'
        }`}
      >
        <button
          type="button"
          onClick={() => onSelectMetricFilter?.('correct')}
          disabled={!onSelectMetricFilter}
          className={`rounded-2xl border border-zinc-200/80 bg-zinc-50/70 px-3.5 py-3 text-left transition-colors hover:border-emerald-300/80 hover:bg-emerald-50/40 disabled:pointer-events-none dark:border-zinc-800/80 dark:bg-zinc-950/60 dark:hover:border-emerald-500/40 ${focusRing}`}
        >
          <div className="flex items-center gap-1.5 text-xs font-medium text-zinc-600 dark:text-zinc-300">
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
            <span className="truncate">{ui.statusLabels.correct}</span>
          </div>
          <div className="mt-1.5 flex items-baseline justify-between gap-1">
            <span className="font-mono text-xl font-bold text-zinc-950 dark:text-zinc-50">
              {result.correctCount}
            </span>
            <span className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
              {pct(result.correctCount)}%
            </span>
          </div>
        </button>

        {hasPartialCategory && (
          <button
            type="button"
            onClick={() => onSelectMetricFilter?.('partial')}
            disabled={!onSelectMetricFilter}
            className={`rounded-2xl border border-zinc-200/80 bg-zinc-50/70 px-3.5 py-3 text-left transition-colors hover:border-amber-300/80 hover:bg-amber-50/40 disabled:pointer-events-none dark:border-zinc-800/80 dark:bg-zinc-950/60 dark:hover:border-amber-500/40 ${focusRing}`}
          >
            <div className="flex items-center gap-1.5 text-xs font-medium text-zinc-600 dark:text-zinc-300">
              <CircleDot className="h-3.5 w-3.5 shrink-0 text-amber-500" />
              <span className="truncate">{ui.statusLabels.partial}</span>
            </div>
            <div className="mt-1.5 flex items-baseline justify-between gap-1">
              <span className="font-mono text-xl font-bold text-zinc-950 dark:text-zinc-50">
                {result.partialCount}
              </span>
              <span className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                {pct(result.partialCount)}%
              </span>
            </div>
          </button>
        )}

        <button
          type="button"
          onClick={() => onSelectMetricFilter?.('incorrect')}
          disabled={!onSelectMetricFilter}
          className={`rounded-2xl border border-zinc-200/80 bg-zinc-50/70 px-3.5 py-3 text-left transition-colors hover:border-rose-300/80 hover:bg-rose-50/40 disabled:pointer-events-none dark:border-zinc-800/80 dark:bg-zinc-950/60 dark:hover:border-rose-500/40 ${focusRing}`}
        >
          <div className="flex items-center gap-1.5 text-xs font-medium text-zinc-600 dark:text-zinc-300">
            <XCircle className="h-3.5 w-3.5 shrink-0 text-rose-500" />
            <span className="truncate">{ui.statusLabels.incorrect}</span>
          </div>
          <div className="mt-1.5 flex items-baseline justify-between gap-1">
            <span className="font-mono text-xl font-bold text-zinc-950 dark:text-zinc-50">
              {result.incorrectCount}
            </span>
            <span className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
              {pct(result.incorrectCount)}%
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onSelectMetricFilter?.('unanswered')}
          disabled={!onSelectMetricFilter}
          className={`rounded-2xl border border-zinc-200/80 bg-zinc-50/70 px-3.5 py-3 text-left transition-colors hover:border-zinc-300 hover:bg-zinc-100/70 disabled:pointer-events-none dark:border-zinc-800/80 dark:bg-zinc-950/60 dark:hover:border-zinc-700 ${focusRing}`}
        >
          <div className="flex items-center gap-1.5 text-xs font-medium text-zinc-600 dark:text-zinc-300">
            <CircleDashed className="h-3.5 w-3.5 shrink-0 text-zinc-500 dark:text-zinc-400" />
            <span className="truncate">{ui.unansweredShortLabel}</span>
          </div>
          <div className="mt-1.5 flex items-baseline justify-between gap-1">
            <span className="font-mono text-xl font-bold text-zinc-950 dark:text-zinc-50">
              {result.unansweredCount}
            </span>
            <span className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
              {pct(result.unansweredCount)}%
            </span>
          </div>
        </button>

        <div
          className={`rounded-2xl border border-zinc-200/80 bg-zinc-50/70 px-3.5 py-3 dark:border-zinc-800/80 dark:bg-zinc-950/60 ${
            hasPartialCategory ? 'col-span-2 sm:col-span-1' : ''
          }`}
        >
          <div className="flex items-center gap-1.5 text-xs font-medium text-zinc-600 dark:text-zinc-300">
            <Clock className="h-3.5 w-3.5 shrink-0 text-indigo-500" />
            <span className="truncate">{ui.durationLabel}</span>
          </div>
          <div className="mt-1.5 flex items-baseline justify-between gap-1.5">
            <span className="font-mono text-xl font-bold text-zinc-950 dark:text-zinc-50">
              {formatDurationClock(result.elapsedSeconds)}
            </span>
            <span className="truncate font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
              {totalLimitSeconds
                ? `/ ${formatDurationClock(totalLimitSeconds)}`
                : `~${avgSecondsPerQuestion} ${ui.avgPerQuestionSuffix}`}
            </span>
          </div>
        </div>
      </div>

      {/* Band 5: Single-Row Horizontal Action Bar */}
      <div className="print-hidden mt-6 border-t border-zinc-100 pt-5 dark:border-zinc-800/80">
        <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
          {/* Primary Learning Actions (Left) */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onRetake}
              className={`inline-flex min-h-[40px] items-center justify-center gap-2 whitespace-nowrap rounded-2xl bg-zinc-950 px-4 py-2 text-xs font-semibold text-white transition-all hover:bg-zinc-800 active:scale-[0.98] sm:text-sm dark:bg-indigo-500 dark:text-white dark:hover:bg-indigo-400 ${focusRing}`}
            >
              <RotateCcw className="h-4 w-4 shrink-0" />
              <span>{ui.retakeAction}</span>
            </button>

            {weakCount > 0 && onDrillWrong && (
              <button
                type="button"
                onClick={onDrillWrong}
                className={`inline-flex min-h-[40px] items-center justify-center gap-2 whitespace-nowrap rounded-2xl border border-amber-300/90 bg-amber-50 px-4 py-2 text-xs font-semibold text-amber-900 transition-colors hover:bg-amber-100 active:scale-[0.98] sm:text-sm dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-200 dark:hover:bg-amber-500/25 ${focusRing}`}
              >
                <Target className="h-4 w-4 shrink-0" />
                <span>
                  {drillLabel} ({weakCount})
                </span>
              </button>
            )}

            {weakCount > 0 && onGenerateRemedialAi && (
              <button
                type="button"
                disabled={!canUseRemedialAi}
                title={
                  canUseRemedialAi
                    ? ui.remedialAiTooltipReady
                    : ui.remedialAiMissingKeyHint
                }
                onClick={onGenerateRemedialAi}
                className={`inline-flex min-h-[40px] items-center justify-center gap-2 whitespace-nowrap rounded-2xl border border-indigo-200 bg-indigo-50/80 px-4 py-2 text-xs font-semibold text-indigo-700 transition-colors hover:bg-indigo-100 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm dark:border-indigo-500/35 dark:bg-indigo-500/15 dark:text-indigo-300 dark:hover:bg-indigo-500/25 ${focusRing}`}
              >
                <Sparkles className="h-4 w-4 shrink-0" />
                <span>{ui.remedialAiAction}</span>
              </button>
            )}
          </div>

          {/* Utility Actions (Right) */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onReconfigure}
              className={`inline-flex min-h-[40px] items-center justify-center gap-1.5 whitespace-nowrap rounded-2xl border border-zinc-200 bg-white px-3.5 py-2 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-50 hover:text-zinc-950 sm:text-sm dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800 ${focusRing}`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" />
              <span>{ui.reconfigureAction}</span>
            </button>

            <button
              type="button"
              onClick={handlePrint}
              className={`inline-flex min-h-[40px] items-center justify-center gap-1.5 whitespace-nowrap rounded-2xl border border-zinc-200 bg-white px-3.5 py-2 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-50 hover:text-zinc-950 sm:text-sm dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800 ${focusRing}`}
            >
              <Printer className="h-3.5 w-3.5 shrink-0" />
              <span>{ui.printAction}</span>
            </button>

            <button
              type="button"
              onClick={onNewQuiz}
              className={`inline-flex min-h-[40px] items-center justify-center gap-1.5 whitespace-nowrap rounded-2xl border border-zinc-200/90 bg-zinc-50 px-3.5 py-2 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100 hover:text-zinc-950 sm:text-sm dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-zinc-100 ${focusRing}`}
            >
              <Plus className="h-3.5 w-3.5 shrink-0" />
              <span>{ui.newQuizAction}</span>
            </button>
          </div>
        </div>

        {/* Accessible Helper Hint when Remedial AI is disabled (visible on touch & keyboard) */}
        {weakCount > 0 && onGenerateRemedialAi && !canUseRemedialAi && (
          <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-indigo-200/70 bg-indigo-50/50 px-3 py-2 text-xs text-indigo-800 dark:border-indigo-500/25 dark:bg-indigo-500/10 dark:text-indigo-200">
            <Info className="h-3.5 w-3.5 shrink-0 text-indigo-600 dark:text-indigo-400" />
            <span>{ui.remedialAiMissingKeyHint}</span>
            <button
              type="button"
              onClick={onReconfigure}
              className={`ml-auto font-semibold underline decoration-indigo-400 underline-offset-2 hover:text-indigo-950 dark:hover:text-white ${focusRing}`}
            >
              {ui.reconfigureAction}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
