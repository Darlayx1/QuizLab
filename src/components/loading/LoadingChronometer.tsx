import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { OdometerNumber } from '../ui/AnimatedNumber';

interface LoadingChronometerProps {
  accent?: 'indigo' | 'emerald';
  label?: string;
}

/**
 * Prominent, dynamic studio chronometer for AI loading screens.
 * Uses per-digit mechanical odometer rolling, rhythmic live pulse, and a
 * continuous slim kinetic shimmer rail without layout shift.
 */
export function LoadingChronometer({
  accent = 'indigo',
  label = 'Durasi proses',
}: LoadingChronometerProps) {
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  useEffect(() => {
    const startedAt = Date.now();
    const timer = window.setInterval(() => {
      const next = Math.max(0, Math.floor((Date.now() - startedAt) / 1000));
      setElapsedSeconds((prev) => (prev === next ? prev : next));
    }, 200);
    return () => window.clearInterval(timer);
  }, []);

  const mins = String(Math.floor(elapsedSeconds / 60)).padStart(2, '0');
  const secs = String(elapsedSeconds % 60).padStart(2, '0');

  const dotClass =
    accent === 'emerald'
      ? 'bg-emerald-500 dark:bg-emerald-400'
      : 'bg-indigo-500 dark:bg-sky-400';

  const haloClass =
    accent === 'emerald'
      ? 'bg-emerald-500/35 dark:bg-emerald-400/35'
      : 'bg-indigo-500/35 dark:bg-sky-400/35';

  const railTrackClass =
    accent === 'emerald'
      ? 'bg-emerald-500/12 dark:bg-emerald-400/12'
      : 'bg-indigo-500/12 dark:bg-sky-400/12';

  const railBeamClass =
    accent === 'emerald'
      ? 'from-transparent via-emerald-500 to-transparent dark:via-emerald-400'
      : 'from-transparent via-indigo-500 to-transparent dark:via-sky-400';

  return (
    <div
      data-testid="loading-chronometer"
      aria-live="off"
      aria-label={`${label}: ${mins} menit ${secs} detik`}
      className="relative inline-flex flex-col items-center overflow-hidden rounded-2xl bg-[var(--bg-surface)] px-5 pb-3 pt-2.5 sm:bg-[var(--bg-inner)] sm:px-6 sm:pb-3.5 sm:pt-3"
    >
      <div className="flex items-center gap-3">
        {/* Live rhythmic status pulse */}
        <span className="relative flex h-2.5 w-2.5 shrink-0 items-center justify-center">
          <motion.span
            animate={{ scale: [1, 2.2, 1], opacity: [0.65, 0, 0.65] }}
            transition={{ duration: 1.8, repeat: Infinity, ease: 'easeOut' }}
            className={`absolute inset-0 rounded-full ${haloClass}`}
          />
          <span className={`relative h-2 w-2 rounded-full ${dotClass}`} />
        </span>

        {/* Prominent dynamic odometer time display */}
        <div className="flex items-baseline font-mono text-[26px] font-semibold leading-none tracking-tight text-zinc-950 tabular-nums sm:text-[32px] dark:text-zinc-50">
          <OdometerNumber value={mins} direction={1} />
          <motion.span
            animate={{ opacity: [1, 0.32, 1] }}
            transition={{ duration: 1, repeat: Infinity, ease: 'easeInOut' }}
            className="mx-0.5 inline-block text-zinc-400 dark:text-zinc-500"
          >
            :
          </motion.span>
          <OdometerNumber value={secs} direction={1} />
        </div>
      </div>

      {/* Slim kinetic momentum rail */}
      <div className={`relative mt-2.5 h-[2px] w-28 overflow-hidden rounded-full sm:w-32 ${railTrackClass}`}>
        <span
          className={`loading-kinetic-beam absolute inset-y-0 left-0 w-1/2 rounded-full bg-gradient-to-r ${railBeamClass}`}
        />
      </div>
    </div>
  );
}
