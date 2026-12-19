import { Clock, Infinity as InfinityIcon, Timer } from 'lucide-react';
import { formatDurationClock } from '../../hooks/useQuizTimer';

interface QuizTimerBadgeProps {
  remainingSeconds: number | null;
  elapsedSeconds: number;
  urgency: 'normal' | 'warning' | 'critical';
  compact?: boolean;
  perQuestion?: boolean;
}

export function QuizTimerBadge({
  remainingSeconds,
  elapsedSeconds,
  urgency,
  compact = false,
  perQuestion = false,
}: QuizTimerBadgeProps) {
  if (remainingSeconds === null) {
    return (
      <div
        className={`inline-flex items-center gap-1.5 rounded-xl border border-zinc-200/90 bg-zinc-50 font-mono text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400 ${
          compact ? 'px-2.5 py-1 text-xs' : 'px-3 py-1.5 text-xs'
        }`}
        title="Durasi tidak terbatas"
      >
        <InfinityIcon className="h-3.5 w-3.5 text-zinc-400" />
        <span>{formatDurationClock(elapsedSeconds)}</span>
      </div>
    );
  }

  const toneStyle =
    urgency === 'critical'
      ? 'border-rose-300 bg-rose-50 text-rose-700 animate-pulse dark:border-rose-500/40 dark:bg-rose-950/60 dark:text-rose-300'
      : urgency === 'warning'
        ? 'border-amber-300 bg-amber-50 text-amber-700 dark:border-amber-500/40 dark:bg-amber-950/50 dark:text-amber-300'
        : 'border-zinc-200/90 bg-white text-zinc-900 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100';

  return (
    <div
      title={perQuestion ? 'Sisa waktu untuk soal ini' : 'Sisa waktu pengerjaan kuis'}
      className={`inline-flex items-center gap-1.5 rounded-xl border font-mono font-semibold transition-colors ${toneStyle} ${
        compact ? 'px-2.5 py-1 text-xs' : 'px-3 py-1.5 text-sm'
      }`}
    >
      {perQuestion ? <Timer className="h-3.5 w-3.5" /> : <Clock className="h-3.5 w-3.5" />}
      <span>{formatDurationClock(remainingSeconds)}</span>
      {perQuestion && !compact && (
        <span className="text-[10px] font-medium opacity-75">/soal</span>
      )}
    </div>
  );
}
