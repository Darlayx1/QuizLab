import { motion } from 'framer-motion';
import {
  Award,
  CheckCircle2,
  CircleDashed,
  CircleDot,
  Clock,
  Info,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Target,
  TrendingDown,
  TrendingUp,
  XCircle,
} from 'lucide-react';
import { getModelLabel } from '../../constants/models';
import {
  EASE_EMPHASIS,
  EASE_PREMIUM,
  SPRING_BOUNCY,
  SPRING_SNAPPY,
  STAGGER_FAST,
  STAGGER_ITEM,
} from '../../constants/motion';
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
import { CountUpNumber } from '../ui/AnimatedNumber';
import { CelebrationCanvas } from '../ui/CelebrationCanvas';
import { SpotlightSurface } from '../ui/SpotlightSurface';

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

function getScoreHaloClass(tone: ScoreTone): string {
  switch (tone) {
    case 'emerald':
      return 'bg-emerald-400/20 dark:bg-emerald-400/18';
    case 'indigo':
      return 'bg-indigo-400/20 dark:bg-indigo-400/18';
    case 'sky':
      return 'bg-sky-400/20 dark:bg-sky-400/18';
    case 'amber':
      return 'bg-amber-400/20 dark:bg-amber-400/18';
    case 'rose':
      return 'bg-rose-400/20 dark:bg-rose-400/18';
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
  const isCelebration = result.finalScore >= 80;

  const avgSecondsPerQuestion = Math.max(
    1,
    Math.round(result.elapsedSeconds / totalQuestions)
  );
  const totalLimitSeconds =
    result.config.durationMode !== 'unlimited' &&
    result.config.durationScope === 'total' &&
    result.config.durationMinutes
      ? result.config.durationMinutes * 60
      : null;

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
  const scoreHaloClass = getScoreHaloClass(predicate.tone);
  const isGrandCelebration = result.finalScore >= 100 || (isCelebration && isPersonalBest);

  const drillLabel =
    result.partialCount > 0 ? ui.drillWeakAction : ui.drillWrongAction;

  const pct = (count: number) => Math.round((count / totalQuestions) * 100);

  const focusRing =
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-zinc-900';

  return (
    <SpotlightSurface className="surface-section relative overflow-hidden sm:p-7">
      {/* Celebratory Canvas 2D Ribbon & Sparkle Burst for High Scores (>= 80) */}
      {isCelebration && (
        <CelebrationCanvas
          active
          mode="hero"
          intensity={isGrandCelebration ? 'grand' : 'standard'}
        />
      )}

      {/* Soft Radial Score Aura Glow */}
      <motion.div
        aria-hidden="true"
        initial={{ opacity: 0, scale: 0.75 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.75, ease: EASE_EMPHASIS }}
        className={`pointer-events-none absolute -left-12 top-24 h-44 w-56 rounded-full blur-3xl ${scoreHaloClass}`}
      />

      {/* Band 1: Quiz Identity & Session Metadata */}
      <div className="relative z-10">
        <div className="flex flex-wrap items-center gap-1.5 text-xs text-zinc-600 dark:text-zinc-300">
          <span className="surface-control rounded-lg px-2.5 py-0.5 font-medium text-zinc-800 dark:text-zinc-200">
            {ui.quizTypeLabels[result.quiz.quizType]}
          </span>
          <span className="surface-control rounded-lg px-2.5 py-0.5 font-mono text-[11px] font-medium text-zinc-700 dark:text-zinc-300">
            {result.quiz.questions.length} {ui.questionCountSuffix}
          </span>
          <span className="surface-control rounded-lg px-2.5 py-0.5 text-[11px] font-medium text-zinc-700 dark:text-zinc-300">
            {result.config.studyMode === 'learning'
              ? ui.studyModeLearning
              : ui.studyModeExam}
          </span>
          {result.config.difficulty !== null && (
            <span className="surface-control rounded-lg px-2.5 py-0.5 font-mono text-[11px] text-zinc-700 dark:text-zinc-300">
              {ui.levelPrefix} {result.config.difficulty}/9
            </span>
          )}
          <span className="surface-control rounded-lg px-2.5 py-0.5 text-[11px] text-zinc-600 dark:text-zinc-400">
            {getModelLabel(result.config.model)}
          </span>
          {result.timedOut && (
            <span className="rounded-lg bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 dark:bg-amber-500/15 dark:text-amber-300">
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

      {/* Band 2: Dominant Animated Score Numeral & Predicate */}
      <div className="relative z-10 mt-6 border-t border-zinc-200/75 pt-5 dark:border-zinc-800/80">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                {ui.finalScoreEyebrow}
              </span>
              {attempts.length > 1 && (
                <span className="surface-control rounded-md px-2 py-0.5 font-mono text-[11px] font-medium text-zinc-600 dark:text-zinc-300">
                  {ui.attemptPrefix} #{attemptNumber}
                </span>
              )}
              {isPersonalBest && (
                <motion.span
                  initial={{ scale: 0.7, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ ...SPRING_BOUNCY, delay: 0.35 }}
                  className="cta-shimmer inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
                >
                  <Award className="h-3 w-3" />
                  <span>{ui.bestRecordLabel}</span>
                </motion.span>
              )}
            </div>

            <div className="mt-1.5 flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
              <motion.span
                initial={{ opacity: 0, y: 8, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.38, ease: EASE_PREMIUM }}
                className={`font-mono text-5xl font-extrabold leading-none tracking-tighter tabular-nums sm:text-6xl ${scoreTextClass}`}
              >
                <CountUpNumber value={result.finalScore} duration={0.92} delay={0.08} />
              </motion.span>
              <span className="font-mono text-lg font-medium text-zinc-500 sm:text-xl dark:text-zinc-400">
                / 100
              </span>

              {scoreDelta !== null && (
                <motion.span
                  initial={{ opacity: 0, scale: 0.85, x: -4 }}
                  animate={{ opacity: 1, scale: 1, x: 0 }}
                  transition={{ ...SPRING_BOUNCY, delay: 0.3 }}
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-xs font-semibold ${
                    scoreDelta > 0
                      ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
                      : scoreDelta < 0
                        ? 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300'
                        : 'surface-control text-zinc-600 dark:text-zinc-300'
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
                </motion.span>
              )}
            </div>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.32, delay: 0.16, ease: EASE_PREMIUM }}
            className="md:max-w-md md:text-right"
          >
            <motion.span
              initial={{ scale: 0.88 }}
              animate={{ scale: 1 }}
              transition={{ ...SPRING_BOUNCY, delay: 0.22 }}
              className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold ${badgeToneClass}`}
            >
              {predicate.label}
            </motion.span>
            <p className="mt-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-300">
              {predicate.feedback}
            </p>
          </motion.div>
        </div>

        {/* Band 3: Full-Width Score Progress Bar with Sequential Milestone Highlights */}
        <div className="mt-4 w-full">
          <div
            role="progressbar"
            aria-valuenow={clampedScore}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`${ui.scoreProgressAriaLabel}: ${formattedScore} / 100`}
            className="relative h-3.5 w-full overflow-hidden rounded-full bg-zinc-200/80 sm:h-4 dark:bg-zinc-800"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-[50%] z-10 w-px bg-white/70 dark:bg-zinc-950/60"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-[75%] z-10 w-px bg-white/70 dark:bg-zinc-950/60"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-[90%] z-10 w-px bg-white/70 dark:bg-zinc-950/60"
            />

            {clampedScore > 0 && (
              <motion.div
                initial={{ width: '0%' }}
                animate={{ width: `${clampedScore}%` }}
                transition={{ duration: 0.95, delay: 0.12, ease: EASE_EMPHASIS }}
                className={`progress-shimmer h-full rounded-full ${barToneClass}`}
              />
            )}
          </div>

          <div
            aria-hidden="true"
            className="relative mt-1.5 h-4 font-mono text-[11px] text-zinc-500 dark:text-zinc-400"
          >
            <span className="absolute left-0">0</span>
            {[
              { mark: 50, delay: 0.42 },
              { mark: 75, delay: 0.58 },
              { mark: 90, delay: 0.72 },
            ].map(({ mark, delay }) => {
              const reached = clampedScore >= mark;
              return (
                <motion.span
                  key={mark}
                  initial={false}
                  animate={
                    reached
                      ? { scale: [1, 1.18, 1], opacity: 1 }
                      : { scale: 1, opacity: 0.65 }
                  }
                  transition={{ duration: 0.32, delay }}
                  style={{ left: `${mark}%` }}
                  className={`absolute hidden -translate-x-1/2 sm:inline ${
                    reached ? `font-bold ${scoreTextClass}` : ''
                  }`}
                >
                  {mark}
                </motion.span>
              );
            })}
            <span className={`absolute right-0 ${clampedScore >= 100 ? `font-bold ${scoreTextClass}` : ''}`}>
              100
            </span>
          </div>
        </div>
      </div>

      {/* Band 4: Metrics Breakdown Strip (Staggered Entrance + CountUp) */}
      <motion.div
        variants={STAGGER_FAST}
        initial="hidden"
        animate="visible"
        className={`relative z-10 mt-5 grid gap-2.5 ${
          hasPartialCategory ? 'grid-cols-2 sm:grid-cols-5' : 'grid-cols-2 sm:grid-cols-4'
        }`}
      >
        <motion.button
          variants={STAGGER_ITEM}
          whileHover={onSelectMetricFilter ? { y: -2, scale: 1.01 } : undefined}
          whileTap={onSelectMetricFilter ? { scale: 0.97 } : undefined}
          transition={SPRING_SNAPPY}
          type="button"
          onClick={() => onSelectMetricFilter?.('correct')}
          disabled={!onSelectMetricFilter}
          className={`surface-control rounded-2xl px-3.5 py-3 text-left transition-colors hover:bg-emerald-50/70 disabled:pointer-events-none dark:hover:bg-emerald-500/12 ${focusRing}`}
        >
          <div className="flex items-center gap-1.5 text-xs font-medium text-zinc-600 dark:text-zinc-300">
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
            <span className="truncate">{ui.statusLabels.correct}</span>
          </div>
          <div className="mt-1.5 flex items-baseline justify-between gap-1">
            <span className="font-mono text-xl font-bold text-zinc-950 dark:text-zinc-50">
              <CountUpNumber value={result.correctCount} duration={0.7} delay={0.18} />
            </span>
            <span className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
              {pct(result.correctCount)}%
            </span>
          </div>
        </motion.button>

        {hasPartialCategory && (
          <motion.button
            variants={STAGGER_ITEM}
            whileHover={onSelectMetricFilter ? { y: -2, scale: 1.01 } : undefined}
            whileTap={onSelectMetricFilter ? { scale: 0.97 } : undefined}
            transition={SPRING_SNAPPY}
            type="button"
            onClick={() => onSelectMetricFilter?.('partial')}
            disabled={!onSelectMetricFilter}
            className={`surface-control rounded-2xl px-3.5 py-3 text-left transition-colors hover:bg-amber-50/70 disabled:pointer-events-none dark:hover:bg-amber-500/12 ${focusRing}`}
          >
            <div className="flex items-center gap-1.5 text-xs font-medium text-zinc-600 dark:text-zinc-300">
              <CircleDot className="h-3.5 w-3.5 shrink-0 text-amber-500" />
              <span className="truncate">{ui.statusLabels.partial}</span>
            </div>
            <div className="mt-1.5 flex items-baseline justify-between gap-1">
              <span className="font-mono text-xl font-bold text-zinc-950 dark:text-zinc-50">
                <CountUpNumber value={result.partialCount} duration={0.7} delay={0.22} />
              </span>
              <span className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                {pct(result.partialCount)}%
              </span>
            </div>
          </motion.button>
        )}

        <motion.button
          variants={STAGGER_ITEM}
          whileHover={onSelectMetricFilter ? { y: -2, scale: 1.01 } : undefined}
          whileTap={onSelectMetricFilter ? { scale: 0.97 } : undefined}
          transition={SPRING_SNAPPY}
          type="button"
          onClick={() => onSelectMetricFilter?.('incorrect')}
          disabled={!onSelectMetricFilter}
          className={`surface-control rounded-2xl px-3.5 py-3 text-left transition-colors hover:bg-rose-50/70 disabled:pointer-events-none dark:hover:bg-rose-500/12 ${focusRing}`}
        >
          <div className="flex items-center gap-1.5 text-xs font-medium text-zinc-600 dark:text-zinc-300">
            <XCircle className="h-3.5 w-3.5 shrink-0 text-rose-500" />
            <span className="truncate">{ui.statusLabels.incorrect}</span>
          </div>
          <div className="mt-1.5 flex items-baseline justify-between gap-1">
            <span className="font-mono text-xl font-bold text-zinc-950 dark:text-zinc-50">
              <CountUpNumber value={result.incorrectCount} duration={0.7} delay={0.26} />
            </span>
            <span className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
              {pct(result.incorrectCount)}%
            </span>
          </div>
        </motion.button>

        <motion.button
          variants={STAGGER_ITEM}
          whileHover={onSelectMetricFilter ? { y: -2, scale: 1.01 } : undefined}
          whileTap={onSelectMetricFilter ? { scale: 0.97 } : undefined}
          transition={SPRING_SNAPPY}
          type="button"
          onClick={() => onSelectMetricFilter?.('unanswered')}
          disabled={!onSelectMetricFilter}
          className={`surface-control rounded-2xl px-3.5 py-3 text-left transition-colors hover:bg-zinc-200/75 disabled:pointer-events-none dark:hover:bg-zinc-800 ${focusRing}`}
        >
          <div className="flex items-center gap-1.5 text-xs font-medium text-zinc-600 dark:text-zinc-300">
            <CircleDashed className="h-3.5 w-3.5 shrink-0 text-zinc-500 dark:text-zinc-400" />
            <span className="truncate">{ui.unansweredShortLabel}</span>
          </div>
          <div className="mt-1.5 flex items-baseline justify-between gap-1">
            <span className="font-mono text-xl font-bold text-zinc-950 dark:text-zinc-50">
              <CountUpNumber value={result.unansweredCount} duration={0.7} delay={0.3} />
            </span>
            <span className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
              {pct(result.unansweredCount)}%
            </span>
          </div>
        </motion.button>

        <motion.div
          variants={STAGGER_ITEM}
          className={`surface-control rounded-2xl px-3.5 py-3 ${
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
        </motion.div>
      </motion.div>

      {/* Band 5: Single-Row Horizontal Action Bar */}
      <div className="relative z-10 mt-6 border-t border-zinc-200/75 pt-5 dark:border-zinc-800/80">
        <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.96 }}
              transition={SPRING_SNAPPY}
              type="button"
              onClick={onRetake}
              className={`cta-shimmer group inline-flex min-h-[40px] items-center justify-center gap-2 whitespace-nowrap rounded-2xl bg-zinc-950 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-zinc-800 sm:text-sm dark:bg-indigo-500 dark:text-white dark:hover:bg-indigo-400 ${focusRing}`}
            >
              <RotateCcw className="h-4 w-4 shrink-0 transition-transform duration-300 group-hover:-rotate-90" />
              <span>{ui.retakeAction}</span>
            </motion.button>

            {weakCount > 0 && onDrillWrong && (
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.96 }}
                transition={SPRING_SNAPPY}
                type="button"
                onClick={onDrillWrong}
                className={`inline-flex min-h-[40px] items-center justify-center gap-2 whitespace-nowrap rounded-2xl bg-amber-100/90 px-4 py-2 text-xs font-semibold text-amber-900 transition-colors hover:bg-amber-200/80 sm:text-sm dark:bg-amber-500/18 dark:text-amber-200 dark:hover:bg-amber-500/28 ${focusRing}`}
              >
                <Target className="h-4 w-4 shrink-0" />
                <span>
                  {drillLabel} ({weakCount})
                </span>
              </motion.button>
            )}

            {weakCount > 0 && onGenerateRemedialAi && (
              <motion.button
                whileHover={canUseRemedialAi ? { scale: 1.02 } : undefined}
                whileTap={canUseRemedialAi ? { scale: 0.96 } : undefined}
                transition={SPRING_SNAPPY}
                type="button"
                disabled={!canUseRemedialAi}
                title={
                  canUseRemedialAi
                    ? ui.remedialAiTooltipReady
                    : ui.remedialAiMissingKeyHint
                }
                onClick={onGenerateRemedialAi}
                className={`group inline-flex min-h-[40px] items-center justify-center gap-2 whitespace-nowrap rounded-2xl bg-indigo-50 px-4 py-2 text-xs font-semibold text-indigo-700 transition-colors hover:bg-indigo-100 disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm dark:bg-indigo-500/18 dark:text-indigo-300 dark:hover:bg-indigo-500/28 ${focusRing}`}
              >
                <Sparkles className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:rotate-12 group-hover:scale-110" />
                <span>{ui.remedialAiAction}</span>
              </motion.button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.96 }}
              transition={SPRING_SNAPPY}
              type="button"
              onClick={onReconfigure}
              className={`surface-control inline-flex min-h-[40px] items-center justify-center gap-1.5 whitespace-nowrap rounded-2xl px-3.5 py-2 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-200/80 hover:text-zinc-950 sm:text-sm dark:text-zinc-200 dark:hover:bg-zinc-800 ${focusRing}`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" />
              <span>{ui.reconfigureAction}</span>
            </motion.button>

            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.96 }}
              transition={SPRING_SNAPPY}
              type="button"
              onClick={onNewQuiz}
              className={`surface-control group inline-flex min-h-[40px] items-center justify-center gap-1.5 whitespace-nowrap rounded-2xl px-3.5 py-2 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-200/80 hover:text-zinc-950 sm:text-sm dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-zinc-100 ${focusRing}`}
            >
              <Plus className="h-3.5 w-3.5 shrink-0 transition-transform duration-200 group-hover:rotate-90" />
              <span>{ui.newQuizAction}</span>
            </motion.button>
          </div>
        </div>

        {weakCount > 0 && onGenerateRemedialAi && !canUseRemedialAi && (
          <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl bg-indigo-50/75 px-3 py-2 text-xs text-indigo-800 dark:bg-indigo-500/12 dark:text-indigo-200">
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
    </SpotlightSurface>
  );
}
