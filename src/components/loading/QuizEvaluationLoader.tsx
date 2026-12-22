import { AnimatePresence, motion } from 'framer-motion';
import { Award, FileSearch, Scale } from 'lucide-react';
import { useEffect, useState } from 'react';
import { getEffortLabel, getModelLabel } from '../../constants/models';
import { PAGE_VARIANTS, SPRING_BOUNCY, SPRING_SMOOTH, SPRING_SNAPPY } from '../../constants/motion';
import { formatDurationClock } from '../../hooks/useQuizTimer';
import type { EvaluationProgress, QuizConfig } from '../../types/quiz';
import { AnimatedCheckSvg } from '../ui/AnimatedIcons';

interface QuizEvaluationLoaderProps {
  progress: EvaluationProgress;
  config: QuizConfig;
  onCancel: () => void;
}

const EVAL_STEPS = [
  { id: 'scanning', label: 'Membaca & Memetakan Jawaban Anda', icon: FileSearch },
  { id: 'calibrating', label: 'Mencocokkan Rubrik & Mengkalibrasi Nilai', icon: Scale },
  { id: 'finalizing', label: 'Menyusun Umpan Balik & Skor Akhir', icon: Award },
] as const;

function getEvalStageIndex(stage: EvaluationProgress['stage']): number {
  if (stage === 'preparing' || stage === 'scanning') return 0;
  if (stage === 'calibrating') return 1;
  return 2;
}

export function QuizEvaluationLoader({
  progress,
  config,
  onCancel,
}: QuizEvaluationLoaderProps) {
  const [elapsed, setElapsed] = useState(0);
  const activeIndex = getEvalStageIndex(progress.stage);

  useEffect(() => {
    const start = Date.now();
    const timer = window.setInterval(() => {
      setElapsed(Math.floor((Date.now() - start) / 1000));
    }, 500);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <motion.section
      variants={PAGE_VARIANTS}
      initial="initial"
      animate="animate"
      exit="exit"
      className="mx-auto flex min-h-[calc(100dvh-5rem)] w-full max-w-2xl flex-col items-center justify-center px-4 py-8 sm:px-6"
    >
      <div className="surface-section w-full border-b-0 sm:p-9">
        {/* Flat Optical Rubric Scanner Visualizer */}
        <div className="surface-control relative mx-auto mb-7 w-full max-w-xs overflow-hidden rounded-2xl p-5">
          <div className="space-y-3">
            {[
              { width: '88%', scoreW: '82%' },
              { width: '74%', scoreW: '94%' },
              { width: '92%', scoreW: '70%' },
            ].map((row, idx) => (
              <div key={idx} className="space-y-1.5">
                <div className="flex items-center justify-between gap-3">
                  <div
                    style={{ width: row.width }}
                    className="h-2 rounded-full bg-zinc-200 dark:bg-zinc-800"
                  />
                  <motion.span
                    animate={{ opacity: [0.35, 1, 0.35] }}
                    transition={{ duration: 1.8, delay: idx * 0.45, repeat: Infinity }}
                    className="h-2 w-7 shrink-0 rounded-full bg-emerald-500/75 dark:bg-emerald-400/75"
                  />
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-200/70 dark:bg-zinc-800/70">
                  <motion.div
                    animate={{ width: ['18%', row.scoreW, '32%'] }}
                    transition={{
                      duration: 2.8,
                      delay: idx * 0.35,
                      repeat: Infinity,
                      ease: 'easeInOut',
                    }}
                    className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-emerald-500"
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Fixed Full-Card-Height Optical Laser Scanner Beam */}
          <motion.div
            animate={{ top: ['4%', '96%', '4%'] }}
            transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
            className="pointer-events-none absolute inset-x-0 -translate-y-1/2"
          >
            <div className="h-10 bg-gradient-to-b from-indigo-500/0 via-emerald-500/20 to-indigo-500/0">
              <div className="mx-auto translate-y-5 h-[2px] w-full bg-gradient-to-r from-transparent via-emerald-500 to-transparent" />
            </div>
          </motion.div>
        </div>

        {/* Status Headline */}
        <div className="text-center">
          <div className="surface-control inline-flex flex-wrap items-center justify-center gap-2 rounded-full px-3 py-1 font-mono text-[11px] font-medium text-zinc-600 dark:text-zinc-400">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
            <span>AI Grader · {getModelLabel(config.model)}</span>
            {progress.activeKeyLabel && (
              <>
                <span>·</span>
                <span className="text-emerald-700 dark:text-emerald-300">
                  {progress.activeKeyLabel}
                </span>
              </>
            )}
            <span>·</span>
            <span className="tabular-nums">{formatDurationClock(elapsed)}</span>
          </div>

          {progress.failoverNotice && (
            <div className="mt-2.5 inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-[11px] font-semibold text-amber-800 dark:bg-amber-500/15 dark:text-amber-300">
              <span>{progress.failoverNotice}</span>
            </div>
          )}

          <motion.h2
            key={progress.message}
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            transition={SPRING_SNAPPY}
            className="mt-4 font-display text-xl font-bold tracking-tight text-zinc-950 sm:text-2xl dark:text-zinc-50"
          >
            {progress.message}
          </motion.h2>
          {progress.detail && (
            <p className="mt-1.5 text-sm text-zinc-500 dark:text-zinc-400">{progress.detail}</p>
          )}
        </div>

        {/* 3-Stage Rubric Calibration Progress with Sliding Highlight */}
        <div className="mt-7 space-y-2">
          {EVAL_STEPS.map((stepItem, idx) => {
            const Icon = stepItem.icon;
            const isCompleted = idx < activeIndex;
            const isCurrent = idx === activeIndex;

            return (
              <div
                key={stepItem.id}
                className={`relative isolate z-0 flex items-center gap-3 rounded-2xl px-3.5 py-2.5 transition-opacity duration-300 ${
                  isCurrent
                    ? ''
                    : isCompleted
                      ? 'surface-control'
                      : 'opacity-45'
                }`}
              >
                {isCurrent && (
                  <motion.span
                    layoutId="eval-active-stage-bg"
                    transition={SPRING_SMOOTH}
                    className="absolute inset-0 -z-10 rounded-2xl bg-emerald-50/90 ring-1 ring-emerald-500/20 dark:bg-emerald-500/15 dark:ring-emerald-400/25"
                  />
                )}
                <div
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-xl transition-colors ${
                    isCompleted
                      ? 'bg-emerald-500 text-white'
                      : isCurrent
                        ? 'bg-zinc-950 text-white dark:bg-emerald-500 dark:text-zinc-950'
                        : 'bg-zinc-200/80 text-zinc-400 dark:bg-zinc-800 dark:text-zinc-500'
                  }`}
                >
                  <AnimatePresence mode="wait" initial={false}>
                    {isCompleted ? (
                      <motion.span
                        key="done"
                        initial={{ scale: 0.5, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={SPRING_BOUNCY}
                      >
                        <AnimatedCheckSvg className="h-3.5 w-3.5" strokeWidth={2.8} />
                      </motion.span>
                    ) : (
                      <motion.span
                        key="icon"
                        initial={{ scale: 0.85, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0.7, opacity: 0 }}
                        transition={SPRING_SNAPPY}
                      >
                        <Icon className="h-3.5 w-3.5" />
                      </motion.span>
                    )}
                  </AnimatePresence>
                </div>
                <span
                  className={`flex-1 text-xs font-medium sm:text-sm ${
                    isCurrent
                      ? 'text-zinc-950 dark:text-zinc-50'
                      : isCompleted
                        ? 'text-zinc-600 dark:text-zinc-300'
                        : 'text-zinc-400 dark:text-zinc-500'
                  }`}
                >
                  {stepItem.label}
                </span>

                {isCurrent && (
                  <span className="flex gap-1">
                    {[0, 1, 2].map((dot) => (
                      <motion.span
                        key={dot}
                        animate={{ opacity: [0.25, 1, 0.25], scale: [0.85, 1.15, 0.85] }}
                        transition={{ duration: 1.1, delay: dot * 0.2, repeat: Infinity }}
                        className="h-1.5 w-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400"
                      />
                    ))}
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {/* Footer Info & Cancel */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-zinc-200/75 pt-5 text-xs text-zinc-500 dark:border-zinc-800 dark:text-zinc-400">
          <span>
            Menilai{' '}
            <strong className="font-mono text-zinc-800 dark:text-zinc-200">
              {progress.answeredCount}
            </strong>{' '}
            dari{' '}
            <strong className="font-mono text-zinc-800 dark:text-zinc-200">
              {progress.totalCount}
            </strong>{' '}
            pertanyaan · Effort {getEffortLabel(config.effort)}
          </span>
          <motion.button
            whileTap={{ scale: 0.96 }}
            transition={SPRING_SNAPPY}
            type="button"
            onClick={onCancel}
            className="surface-control rounded-xl px-3.5 py-1.5 text-xs font-semibold text-zinc-600 transition-colors hover:bg-zinc-200/80 hover:text-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
          >
            Kembali ke Kuis
          </motion.button>
        </div>
      </div>
    </motion.section>
  );
}
