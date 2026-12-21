import { motion } from 'framer-motion';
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
        className={`inline-flex items-center gap-1.5 rounded-xl bg-[var(--bg-surface)] font-mono text-zinc-600 dark:text-zinc-300 ${
          compact ? 'px-2.5 py-1.5 text-xs' : 'px-3 py-1.5 text-xs'
        }`}
        title="Durasi tidak terbatas"
      >
        <InfinityIcon className="h-3.5 w-3.5 text-zinc-400" />
        <span className="tabular-nums">{formatDurationClock(elapsedSeconds)}</span>
      </div>
    );
  }

  const toneStyle =
    urgency === 'critical'
      ? 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300'
      : urgency === 'warning'
        ? 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300'
        : 'bg-[var(--bg-surface)] text-zinc-900 dark:text-zinc-100';

  return (
    <motion.div
      animate={urgency === 'critical' ? { scale: [1, 1.04, 1] } : { scale: 1 }}
      transition={
        urgency === 'critical'
          ? { duration: 1, repeat: Infinity, ease: 'easeInOut' }
          : { duration: 0.2 }
      }
      title={perQuestion ? 'Sisa waktu untuk soal ini' : 'Sisa waktu pengerjaan kuis'}
      className={`inline-flex items-center gap-1.5 rounded-xl font-mono font-semibold transition-colors ${toneStyle} ${
        compact ? 'px-2.5 py-1.5 text-xs' : 'px-3 py-1.5 text-sm'
      }`}
    >
      {perQuestion ? <Timer className="h-3.5 w-3.5" /> : <Clock className="h-3.5 w-3.5" />}
      <span className="tabular-nums">{formatDurationClock(remainingSeconds)}</span>
      {perQuestion && !compact && (
        <span className="text-[10px] font-medium opacity-75">/soal</span>
      )}
    </motion.div>
  );
}
