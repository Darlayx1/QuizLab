import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { EASE_EXIT, EASE_PREMIUM } from '../../constants/motion';

interface PhaseTickerProps {
  phases: readonly string[];
  accent?: 'indigo' | 'emerald';
  intervalMs?: number;
  className?: string;
}

/**
 * Lightweight, non-dominant looping phase gimmick ticker.
 * Cycles smoothly through curated activity phrases with zero layout shift.
 */
export function PhaseTicker({
  phases,
  accent = 'indigo',
  intervalMs = 2800,
  className = '',
}: PhaseTickerProps) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    setIndex(0);
    if (phases.length <= 1) return;
    const timer = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % phases.length);
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [phases, intervalMs]);

  const currentPhase = phases[index % Math.max(1, phases.length)] ?? '';

  const dotClass =
    accent === 'emerald'
      ? 'bg-emerald-500/75 dark:bg-emerald-400/80'
      : 'bg-indigo-500/75 dark:bg-sky-400/80';

  return (
    <div
      data-testid="loading-phase-ticker"
      data-phase-index={index}
      data-phase-text={currentPhase}
      aria-live="polite"
      className={`relative flex min-h-[26px] items-center justify-center overflow-hidden ${className}`}
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={`${index}-${currentPhase}`}
          initial={{ opacity: 0, y: 7 }}
          animate={{
            opacity: 1,
            y: 0,
            transition: { duration: 0.28, ease: EASE_PREMIUM },
          }}
          exit={{
            opacity: 0,
            y: -7,
            transition: { duration: 0.18, ease: EASE_EXIT },
          }}
          className="inline-flex items-center justify-center gap-2 text-center text-sm text-zinc-500 sm:text-[15px] dark:text-zinc-400"
        >
          <span aria-hidden="true" className={`h-1.5 w-1.5 shrink-0 rounded-full ${dotClass}`} />
          <span>{currentPhase}</span>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
