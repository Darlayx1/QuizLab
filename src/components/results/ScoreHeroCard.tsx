import { motion } from 'framer-motion';
import {
  CheckCircle2,
  Clock,
  MinusCircle,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Target,
  XCircle,
} from 'lucide-react';
import { getModelLabel } from '../../constants/models';
import { getQuizTypeMeta, supportsPartialStatus } from '../../constants/presets';
import { getQuizUiText } from '../../constants/quizLabels';
import { formatDurationClock } from '../../hooks/useQuizTimer';
import { getScorePredicate } from '../../services/gradingService';
import type { QuizResult } from '../../types/quiz';

interface ScoreHeroCardProps {
  result: QuizResult;
  canUseRemedialAi?: boolean;
  onRetake: () => void;
  onDrillWrong?: () => void;
  onGenerateRemedialAi?: () => void;
  onReconfigure: () => void;
  onNewQuiz: () => void;
}

export function ScoreHeroCard({
  result,
  canUseRemedialAi = false,
  onRetake,
  onDrillWrong,
  onGenerateRemedialAi,
  onReconfigure,
  onNewQuiz,
}: ScoreHeroCardProps) {
  const predicate = getScorePredicate(result.finalScore, result.quiz.language);
  const typeMeta = getQuizTypeMeta(result.quiz.quizType);
  const ui = getQuizUiText(result.quiz.language);
  const hasPartialCategory =
    supportsPartialStatus(result.quiz.quizType) || result.partialCount > 0;
  const weakCount = result.incorrectCount + result.partialCount + result.unansweredCount;

  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  const strokeOffset =
    circumference * (1 - Math.min(100, Math.max(0, result.finalScore)) / 100);

  const ringColor =
    predicate.tone === 'emerald'
      ? 'stroke-emerald-500'
      : predicate.tone === 'indigo'
        ? 'stroke-indigo-500'
        : predicate.tone === 'amber'
          ? 'stroke-amber-500'
          : 'stroke-rose-500';

  const badgeTone =
    predicate.tone === 'emerald'
      ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30'
      : predicate.tone === 'indigo'
        ? 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-500/15 dark:text-indigo-300 dark:border-indigo-500/30'
        : predicate.tone === 'amber'
          ? 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30'
          : 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30';

  return (
    <div className="rounded-3xl border border-zinc-200/90 bg-white p-5 shadow-[0_10px_36px_rgba(9,9,11,0.04)] sm:p-7 dark:border-zinc-800/90 dark:bg-zinc-900/80 dark:shadow-none">
      <div className="flex flex-col items-center gap-6 md:flex-row md:items-center md:justify-between">
        {/* Animated Circular Score Gauge */}
        <div className="flex flex-col items-center gap-5 sm:flex-row">
          <div className="relative flex h-36 w-36 shrink-0 items-center justify-center">
            <svg viewBox="0 0 140 140" className="h-full w-full -rotate-90">
              <circle
                cx="70"
                cy="70"
                r={radius}
                fill="none"
                strokeWidth="9"
                className="stroke-zinc-100 dark:stroke-zinc-800"
              />
              <motion.circle
                cx="70"
                cy="70"
                r={radius}
                fill="none"
                strokeWidth="9"
                strokeLinecap="round"
                strokeDasharray={circumference}
                initial={{ strokeDashoffset: circumference }}
                animate={{ strokeDashoffset: strokeOffset }}
                transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
                className={ringColor}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-mono text-3xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
                {Number.isInteger(result.finalScore)
                  ? result.finalScore
                  : result.finalScore.toFixed(1)}
              </span>
              <span className="font-mono text-[11px] text-zinc-400 dark:text-zinc-500">
                / 100
              </span>
            </div>
          </div>

          {/* Title, Predicate & Metadata */}
          <div className="text-center sm:text-left">
            <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
              <span
                className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${badgeTone}`}
              >
                {predicate.label}
              </span>
              {result.timedOut && (
                <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-medium text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300">
                  Waktu Habis (Auto-Submit)
                </span>
              )}
            </div>

            <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl dark:text-zinc-50">
              {result.quiz.title}
            </h1>
            {result.quiz.summary && (
              <p className="mt-1 max-w-xl text-sm leading-relaxed text-zinc-500 dark:text-zinc-400">
                {result.quiz.summary}
              </p>
            )}

            <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5 text-[11px] text-zinc-500 sm:justify-start dark:text-zinc-400">
              <span className="rounded-md bg-zinc-100 px-2 py-0.5 font-medium text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                {typeMeta.label}
              </span>
              {result.config.difficulty !== null && (
                <span className="rounded-md bg-zinc-100 px-2 py-0.5 font-mono dark:bg-zinc-800">
                  Level {result.config.difficulty}/9
                </span>
              )}
              <span className="rounded-md bg-zinc-100 px-2 py-0.5 dark:bg-zinc-800">
                {getModelLabel(result.config.model)}
              </span>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex w-full flex-col gap-2 sm:flex-row sm:flex-wrap md:w-52 md:shrink-0 md:flex-col">
          <button
            type="button"
            onClick={onRetake}
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-zinc-950 px-4 py-2.5 text-xs font-semibold text-white transition-all hover:bg-zinc-800 active:scale-[0.98] sm:text-sm dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Kerjakan Ulang</span>
          </button>

          {weakCount > 0 && onDrillWrong && (
            <button
              type="button"
              onClick={onDrillWrong}
              className="inline-flex items-center justify-center gap-2 rounded-2xl border border-amber-300/90 bg-amber-50 px-4 py-2.5 text-xs font-semibold text-amber-900 transition-colors hover:bg-amber-100 active:scale-[0.98] sm:text-sm dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-200 dark:hover:bg-amber-500/25"
            >
              <Target className="h-4 w-4" />
              <span>Ulangi Salah ({weakCount})</span>
            </button>
          )}

          {weakCount > 0 && onGenerateRemedialAi && (
            <button
              type="button"
              disabled={!canUseRemedialAi}
              title={
                canUseRemedialAi
                  ? 'Generate kuis baru yang khusus melatih konsep dari soal yang belum tepat'
                  : 'Masukkan Gemini API Key di konfigurasi untuk memakai Remedial AI'
              }
              onClick={onGenerateRemedialAi}
              className="inline-flex items-center justify-center gap-2 rounded-2xl border border-indigo-200 bg-indigo-50/80 px-4 py-2.5 text-xs font-semibold text-indigo-700 transition-colors hover:bg-indigo-100 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45 sm:text-sm dark:border-indigo-500/35 dark:bg-indigo-500/15 dark:text-indigo-300"
            >
              <Sparkles className="h-4 w-4" />
              <span>Remedial AI</span>
            </button>
          )}

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onReconfigure}
              className="inline-flex items-center justify-center gap-1.5 rounded-2xl border border-zinc-200 bg-white px-3 py-2 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>Konfigurasi</span>
            </button>
            <button
              type="button"
              onClick={onNewQuiz}
              className="inline-flex items-center justify-center gap-1.5 rounded-2xl border border-zinc-200/80 bg-zinc-50 px-3 py-2 text-xs font-medium text-zinc-600 transition-colors hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Kuis Baru</span>
            </button>
          </div>
        </div>
      </div>

      {/* Metrics Breakdown Strip */}
      <div
        className={`mt-6 grid gap-2.5 border-t border-zinc-100 pt-5 dark:border-zinc-800 ${
          hasPartialCategory ? 'grid-cols-2 sm:grid-cols-5' : 'grid-cols-2 sm:grid-cols-4'
        }`}
      >
        <div className="rounded-2xl border border-zinc-200/70 bg-zinc-50/70 px-3.5 py-3 dark:border-zinc-800/80 dark:bg-zinc-950/60">
          <div className="flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
            <span>{ui.statusLabels.correct}</span>
          </div>
          <p className="mt-1 font-mono text-xl font-bold text-zinc-950 dark:text-zinc-50">
            {result.correctCount}
          </p>
        </div>

        {hasPartialCategory && (
          <div className="rounded-2xl border border-zinc-200/70 bg-zinc-50/70 px-3.5 py-3 dark:border-zinc-800/80 dark:bg-zinc-950/60">
            <div className="flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400">
              <MinusCircle className="h-3.5 w-3.5 text-amber-500" />
              <span>{ui.statusLabels.partial}</span>
            </div>
            <p className="mt-1 font-mono text-xl font-bold text-zinc-950 dark:text-zinc-50">
              {result.partialCount}
            </p>
          </div>
        )}

        <div className="rounded-2xl border border-zinc-200/70 bg-zinc-50/70 px-3.5 py-3 dark:border-zinc-800/80 dark:bg-zinc-950/60">
          <div className="flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400">
            <XCircle className="h-3.5 w-3.5 text-rose-500" />
            <span>{ui.statusLabels.incorrect}</span>
          </div>
          <p className="mt-1 font-mono text-xl font-bold text-zinc-950 dark:text-zinc-50">
            {result.incorrectCount}
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-200/70 bg-zinc-50/70 px-3.5 py-3 dark:border-zinc-800/80 dark:bg-zinc-950/60">
          <div className="flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400">
            <MinusCircle className="h-3.5 w-3.5 text-zinc-400" />
            <span>Kosong</span>
          </div>
          <p className="mt-1 font-mono text-xl font-bold text-zinc-950 dark:text-zinc-50">
            {result.unansweredCount}
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-200/70 bg-zinc-50/70 px-3.5 py-3 dark:border-zinc-800/80 dark:bg-zinc-950/60">
          <div className="flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400">
            <Clock className="h-3.5 w-3.5 text-indigo-500" />
            <span>Durasi</span>
          </div>
          <p className="mt-1 font-mono text-xl font-bold text-zinc-950 dark:text-zinc-50">
            {formatDurationClock(result.elapsedSeconds)}
          </p>
        </div>
      </div>
    </div>
  );
}
