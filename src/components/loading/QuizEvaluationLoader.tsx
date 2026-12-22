import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft } from 'lucide-react';
import { getEffortLabel, getModelLabel } from '../../constants/models';
import { EASE_PREMIUM, PAGE_VARIANTS, SPRING_SNAPPY } from '../../constants/motion';
import type { EvaluationProgress, QuizConfig } from '../../types/quiz';
import { LoadingChronometer } from './LoadingChronometer';
import { PhaseTicker } from './PhaseTicker';
import { Studio3DMotionStage } from './studio3d/Studio3DMotionStage';

interface QuizEvaluationLoaderProps {
  progress: EvaluationProgress;
  config: QuizConfig;
  onCancel: () => void;
}

const EVALUATION_PHASES = [
  'Membaca struktur jawaban & inti argumen Anda',
  'Memetakan kesesuaian terhadap rubrik penilaian',
  'Mengkalibrasi ketepatan dan kedalaman konsep',
  'Menyusun umpan balik personal untuk setiap soal',
  'Merangkum skor akhir dan catatan evaluasi',
] as const;

export function QuizEvaluationLoader({
  progress,
  config,
  onCancel,
}: QuizEvaluationLoaderProps) {
  return (
    <motion.section
      variants={PAGE_VARIANTS}
      initial="initial"
      animate="animate"
      exit="exit"
      className="mx-auto flex min-h-[calc(100dvh-4.5rem)] w-full max-w-xl flex-col items-center justify-center px-4 py-6 sm:min-h-[calc(100dvh-5rem)] sm:px-6 sm:py-10"
    >
      <div className="surface-section w-full !border-b-0 sm:px-10 sm:py-9">
        {/* 3D Motion Graphics Stage — Optical Rubric Calibration */}
        <motion.div
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.45, ease: EASE_PREMIUM }}
          className="mx-auto mb-3 w-full max-w-[300px] sm:mb-4 sm:max-w-[340px]"
        >
          <Studio3DMotionStage mode="evaluating" className="h-[204px] sm:h-[238px]" />
        </motion.div>

        {/* Prominent Dynamic Chronometer */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.36, delay: 0.06, ease: EASE_PREMIUM }}
          className="flex justify-center"
        >
          <LoadingChronometer accent="emerald" label="Durasi evaluasi AI" />
        </motion.div>

        {/* Editorial Headline & Subtle Looping Phase Gimmick */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.38, delay: 0.12, ease: EASE_PREMIUM }}
          className="mt-5 text-center sm:mt-6"
        >
          <h1 className="font-display text-xl font-bold tracking-tight text-zinc-950 sm:text-2xl dark:text-zinc-50">
            Mengevaluasi Jawaban Anda
          </h1>

          <PhaseTicker
            phases={EVALUATION_PHASES}
            accent="emerald"
            intervalMs={2800}
            className="mt-2"
          />

          {/* Compact Failover Notice when Key Bank switches key */}
          <AnimatePresence>
            {progress.failoverNotice && (
              <motion.div
                initial={{ opacity: 0, y: 4, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -4 }}
                transition={SPRING_SNAPPY}
                className="mt-3.5 inline-flex max-w-full items-center gap-1.5 rounded-full bg-amber-50 px-3.5 py-1 text-[11px] font-medium text-amber-800 dark:bg-amber-500/15 dark:text-amber-300"
              >
                <span className="truncate">{progress.failoverNotice}</span>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>

        {/* Quiet Spec Footer & Responsive Cancel Action */}
        <div className="mt-7 flex flex-col gap-3.5 border-t border-zinc-200/75 pt-5 sm:mt-8 sm:flex-row sm:items-center sm:justify-between dark:border-zinc-800/80">
          <div className="flex flex-col items-center gap-1 text-[11px] text-zinc-500 sm:items-start dark:text-zinc-400">
            <span>
              Menilai{' '}
              <strong className="font-mono font-semibold text-zinc-800 tabular-nums dark:text-zinc-200">
                {progress.answeredCount}/{progress.totalCount}
              </strong>{' '}
              soal terjawab
            </span>
            <div className="flex flex-wrap items-center justify-center gap-x-1.5 gap-y-0.5 font-mono text-[10.5px] text-zinc-400 sm:justify-start dark:text-zinc-500">
              <span>{getModelLabel(config.model)}</span>
              <span aria-hidden="true">·</span>
              <span>{getEffortLabel(config.effort)}</span>
              {progress.activeKeyLabel && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-emerald-700 dark:text-emerald-400">
                    {progress.activeKeyLabel}
                  </span>
                </>
              )}
            </div>
          </div>

          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.97 }}
            transition={SPRING_SNAPPY}
            type="button"
            onClick={onCancel}
            className="surface-control inline-flex min-h-[40px] w-full shrink-0 items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-zinc-600 transition-colors hover:bg-zinc-200/80 hover:text-zinc-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 sm:w-auto dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-zinc-50"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Kembali ke Kuis</span>
          </motion.button>
        </div>
      </div>
    </motion.section>
  );
}
