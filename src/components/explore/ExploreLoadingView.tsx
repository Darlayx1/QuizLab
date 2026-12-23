import { motion } from 'framer-motion';
import { Compass, Cpu, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { getEffortLabel, getModelLabel } from '../../constants/models';
import { EASE_PREMIUM, SPRING_SNAPPY } from '../../constants/motion';
import type { ExploreDepth } from '../../types/explore';
import type { AIEffortLevel, AIModelId } from '../../types/quiz';
import { PhaseTicker } from '../loading/PhaseTicker';

interface ExploreLoadingViewProps {
  query: string;
  model: AIModelId;
  effort: AIEffortLevel;
  depth: ExploreDepth;
  onCancel: () => void;
}

const EXPLORE_LOADING_PHASES = [
  'Memetakan cabang utama, prasyarat, dan struktur fondasi...',
  'Merancang pemantik rasa ingin tahu & pertanyaan bertingkat...',
  'Menelusuri mekanisme sebab–akibat, mitos, dan paradoks...',
  'Menghubungkan studi kasus nyata & koneksi lintas disiplin...',
  'Menyusun analogi intuitif, skala angka, dan tantangan aktif...',
  'Menyelaraskan topik siap kuis & tag lensa yang bervariasi...',
] as const;

export function ExploreLoadingView({
  query,
  model,
  effort,
  depth,
  onCancel,
}: ExploreLoadingViewProps) {
  const [elapsedSec, setElapsedSec] = useState(0);

  useEffect(() => {
    setElapsedSec(0);
    const timer = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [query]);

  return (
    <motion.div
      key="explore-studio-loading"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.28, ease: EASE_PREMIUM }}
      className="space-y-4"
    >
      {/* Studio Focal Stage */}
      <div className="surface-card relative overflow-hidden px-5 py-9 text-center sm:px-8 sm:py-11">
        {/* Ambient Pulsing Compass Emblem */}
        <div className="relative mx-auto flex h-16 w-16 items-center justify-center">
          <motion.span
            aria-hidden="true"
            animate={{ scale: [1, 1.55], opacity: [0.45, 0] }}
            transition={{ duration: 2.1, repeat: Infinity, ease: 'easeOut' }}
            className="absolute inset-0 rounded-2xl bg-indigo-500/25 dark:bg-indigo-400/25"
          />
          <motion.span
            aria-hidden="true"
            animate={{ scale: [1, 1.9], opacity: [0.28, 0] }}
            transition={{ duration: 2.1, delay: 0.65, repeat: Infinity, ease: 'easeOut' }}
            className="absolute inset-0 rounded-2xl bg-violet-500/20 dark:bg-violet-400/20"
          />
          <div className="relative flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white">
            <motion.div
              animate={{ rotate: [0, 360] }}
              transition={{ duration: 6, repeat: Infinity, ease: 'linear' }}
            >
              <Compass className="h-7 w-7" />
            </motion.div>
          </div>
        </div>

        <h2 className="mt-5 font-display text-lg font-extrabold tracking-tight text-zinc-950 sm:text-xl dark:text-zinc-50">
          Mengeksplorasi &ldquo;{query}&rdquo;
        </h2>

        <div className="mt-2">
          <PhaseTicker phases={EXPLORE_LOADING_PHASES} accent="indigo" intervalMs={2400} />
        </div>

        {/* Slim Kinetic Progress Rail */}
        <div
          aria-hidden="true"
          className="relative mx-auto mt-5 h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-zinc-200/80 dark:bg-zinc-800"
        >
          <div className="loading-kinetic-beam h-full w-1/3 rounded-full bg-gradient-to-r from-indigo-500 via-violet-500 to-sky-400" />
        </div>

        {/* Telemetry Badges + Cancel */}
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-[11px]">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-inner)] px-3 py-1 font-mono font-medium text-zinc-600 dark:bg-zinc-950 dark:text-zinc-300">
            <Cpu className="h-3 w-3 text-indigo-500" />
            <span>
              {getModelLabel(model)} · {getEffortLabel(effort)}
            </span>
          </span>
          <span className="inline-flex items-center rounded-full bg-[var(--bg-inner)] px-3 py-1 font-mono font-medium text-zinc-500 dark:bg-zinc-950 dark:text-zinc-400">
            {depth === 'comprehensive' ? 'Komprehensif' : 'Standar'} · {elapsedSec}d
          </span>
          <motion.button
            type="button"
            whileTap={{ scale: 0.95 }}
            transition={SPRING_SNAPPY}
            onClick={onCancel}
            className="inline-flex min-h-[28px] items-center gap-1 rounded-full bg-rose-50 px-3 py-1 font-semibold text-rose-700 transition-colors hover:bg-rose-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 dark:bg-rose-500/15 dark:text-rose-300 dark:hover:bg-rose-500/25"
          >
            <X className="h-3 w-3" />
            <span>Batalkan</span>
          </motion.button>
        </div>
      </div>

      {/* Shimmer Skeleton Preview Cards */}
      <div aria-hidden="true" className="grid gap-4">
        {[0, 1].map((idx) => (
          <div key={idx} className="surface-card space-y-3.5 p-4 sm:p-5">
            <div className="flex items-center gap-2.5">
              <div className="shimmer-skeleton h-7 w-7 rounded-xl bg-zinc-200/80 dark:bg-zinc-800" />
              <div className="space-y-1.5">
                <div className="shimmer-skeleton h-4 w-44 rounded-lg bg-zinc-200/80 dark:bg-zinc-800" />
                <div className="shimmer-skeleton h-2.5 w-64 max-w-[60vw] rounded-md bg-zinc-200/60 dark:bg-zinc-800/70" />
              </div>
            </div>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {[0, 1].map((cardIdx) => (
                <div
                  key={cardIdx}
                  className="space-y-2.5 rounded-2xl bg-[var(--bg-inner)] p-3.5 dark:bg-zinc-950/90"
                >
                  <div className="flex items-center gap-1.5">
                    <div className="shimmer-skeleton h-5 w-16 rounded-md bg-zinc-200/75 dark:bg-zinc-800" />
                    <div className="shimmer-skeleton h-5 w-14 rounded-md bg-zinc-200/60 dark:bg-zinc-800/70" />
                  </div>
                  <div className="shimmer-skeleton h-4 w-4/5 rounded-md bg-zinc-200/80 dark:bg-zinc-800" />
                  <div className="shimmer-skeleton h-3 w-full rounded-md bg-zinc-200/55 dark:bg-zinc-800/65" />
                  <div className="shimmer-skeleton h-8 w-full rounded-xl bg-zinc-200/60 dark:bg-zinc-800/65" />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </motion.div>
  );
}
