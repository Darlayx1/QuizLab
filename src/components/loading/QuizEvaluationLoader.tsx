import { motion } from 'framer-motion';
import { Award, Check, FileSearch, Scale } from 'lucide-react';
import { useEffect, useState } from 'react';
import { getEffortLabel, getModelLabel } from '../../constants/models';
import { formatDurationClock } from '../../hooks/useQuizTimer';
import type { EvaluationProgress, QuizConfig } from '../../types/quiz';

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
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.98 }}
      transition={{ duration: 0.3 }}
      className="mx-auto flex min-h-[calc(100dvh-5rem)] w-full max-w-2xl flex-col items-center justify-center px-4 py-10 sm:px-6"
    >
      <div className="w-full rounded-3xl border border-zinc-200/90 bg-white/95 p-6 shadow-[0_20px_60px_rgba(9,9,11,0.06)] backdrop-blur-xl sm:p-9 dark:border-zinc-800/90 dark:bg-zinc-900/85 dark:shadow-none">
        {/* Optical Rubric Scanner & Calibration Visualizer */}
        <div className="relative mx-auto mb-7 w-full max-w-xs overflow-hidden rounded-2xl border border-zinc-200/80 bg-zinc-50/90 p-5 dark:border-zinc-800 dark:bg-zinc-950/80">
          {/* Stylized answer lines being evaluated */}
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
                    className="h-2 rounded-full bg-zinc-200/90 dark:bg-zinc-800"
                  />
                  <motion.span
                    animate={{ opacity: [0.35, 1, 0.35] }}
                    transition={{ duration: 1.8, delay: idx * 0.45, repeat: Infinity }}
                    className="h-2 w-7 shrink-0 rounded-full bg-emerald-500/70 dark:bg-emerald-400/70"
                  />
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-200/60 dark:bg-zinc-800/70">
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

          {/* Sweeping optical calibration beam */}
          <motion.div
            animate={{ y: ['-10%', '115%', '-10%'] }}
            transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
            className="pointer-events-none absolute inset-x-0 top-0 h-10 bg-gradient-to-b from-indigo-500/0 via-indigo-500/20 to-indigo-500/0"
          >
            <div className="mx-auto mt-5 h-[2px] w-full bg-gradient-to-r from-transparent via-indigo-500 to-transparent shadow-[0_0_12px_rgba(99,102,241,0.7)]" />
          </motion.div>
        </div>

        {/* Status Headline */}
        <div className="text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-zinc-200/80 bg-zinc-50 px-3 py-1 font-mono text-[11px] font-medium text-zinc-600 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
            <span>AI Grader · {getModelLabel(config.model)}</span>
            <span>·</span>
            <span>{formatDurationClock(elapsed)}</span>
          </div>

          <motion.h2
            key={progress.message}
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22 }}
            className="mt-4 font-display text-xl font-bold tracking-tight text-zinc-950 sm:text-2xl dark:text-zinc-50"
          >
            {progress.message}
          </motion.h2>
          {progress.detail && (
            <p className="mt-1.5 text-sm text-zinc-500 dark:text-zinc-400">{progress.detail}</p>
          )}
        </div>

        {/* 3-Stage Rubric Calibration Progress */}
        <div className="mt-7 space-y-2">
          {EVAL_STEPS.map((stepItem, idx) => {
            const Icon = stepItem.icon;
            const isCompleted = idx < activeIndex;
            const isCurrent = idx === activeIndex;

            return (
              <div
                key={stepItem.id}
                className={`flex items-center gap-3 rounded-2xl border px-3.5 py-2.5 transition-all duration-300 ${
                  isCurrent
                    ? 'border-emerald-200 bg-emerald-50/50 dark:border-emerald-500/30 dark:bg-emerald-500/10'
                    : isCompleted
                      ? 'border-zinc-200/60 bg-zinc-50/70 dark:border-zinc-800/70 dark:bg-zinc-950/40'
                      : 'border-transparent opacity-50'
                }`}
              >
                <div
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-xl ${
                    isCompleted
                      ? 'bg-emerald-500 text-white'
                      : isCurrent
                        ? 'bg-zinc-950 text-white dark:bg-emerald-500 dark:text-zinc-950'
                        : 'bg-zinc-100 text-zinc-400 dark:bg-zinc-800 dark:text-zinc-500'
                  }`}
                >
                  {isCompleted ? <Check className="h-3.5 w-3.5" /> : <Icon className="h-3.5 w-3.5" />}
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
              </div>
            );
          })}
        </div>

        {/* Footer Info & Cancel */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-zinc-100 pt-5 text-xs text-zinc-500 dark:border-zinc-800 dark:text-zinc-400">
          <span>
            Menilai <strong className="font-mono text-zinc-800 dark:text-zinc-200">{progress.answeredCount}</strong>{' '}
            dari <strong className="font-mono text-zinc-800 dark:text-zinc-200">{progress.totalCount}</strong>{' '}
            pertanyaan · Effort {getEffortLabel(config.effort)}
          </span>
          <button
            type="button"
            onClick={onCancel}
            className="rounded-xl border border-zinc-200 px-3 py-1.5 text-xs font-medium text-zinc-600 transition-colors hover:bg-zinc-50 hover:text-zinc-900 dark:border-zinc-700 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
          >
            Kembali ke Kuis
          </button>
        </div>
      </div>
    </motion.section>
  );
}
