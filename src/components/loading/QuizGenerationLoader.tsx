import { motion } from 'framer-motion';
import { Check, Cpu, FileUp, Layers, ShieldCheck, Sparkles } from 'lucide-react';
import { useEffect, useState } from 'react';
import { getEffortLabel, getModelLabel } from '../../constants/models';
import { getQuizTypeMeta } from '../../constants/presets';
import { formatDurationClock } from '../../hooks/useQuizTimer';
import type { GenerationProgress, QuizConfig } from '../../types/quiz';

interface QuizGenerationLoaderProps {
  progress: GenerationProgress;
  config: QuizConfig;
  fileCount: number;
  onCancel: () => void;
}

const PIPELINE_STEPS = [
  {
    id: 'uploading',
    label: 'Ingesti & Pemindaian Materi',
    icon: FileUp,
  },
  {
    id: 'analyzing',
    label: 'Analisis Konsep & Struktur Pengetahuan',
    icon: Cpu,
  },
  {
    id: 'generating',
    label: 'Merangkai Pertanyaan & Pembahasan',
    icon: Layers,
  },
  {
    id: 'validating',
    label: 'Validasi Format & Kunci Jawaban',
    icon: ShieldCheck,
  },
] as const;

function getStageIndex(stage: GenerationProgress['stage']): number {
  if (stage === 'preparing' || stage === 'uploading') return 0;
  if (stage === 'analyzing') return 1;
  if (stage === 'generating') return 2;
  return 3;
}

export function QuizGenerationLoader({
  progress,
  config,
  fileCount,
  onCancel,
}: QuizGenerationLoaderProps) {
  const [elapsed, setElapsed] = useState(0);
  const activeIndex = getStageIndex(progress.stage);
  const typeMeta = getQuizTypeMeta(config.quizType);

  useEffect(() => {
    const start = Date.now();
    const timer = window.setInterval(() => {
      setElapsed(Math.floor((Date.now() - start) / 1000));
    }, 500);
    return () => window.clearInterval(timer);
  }, []);

  const orbitDuration =
    config.effort === 'xhigh'
      ? 11
      : config.effort === 'high'
        ? 9
        : config.effort === 'medium'
          ? 7.5
          : 6;

  const targetCount = progress.targetQuestionCount ?? config.questionCount;
  const generatedCount = progress.generatedQuestionCount ?? 0;
  const streamPercent =
    targetCount > 0 ? Math.min(100, Math.round((generatedCount / targetCount) * 100)) : 0;

  return (
    <motion.section
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.98 }}
      transition={{ duration: 0.3 }}
      className="mx-auto flex min-h-[calc(100dvh-5rem)] w-full max-w-2xl flex-col items-center justify-center px-4 py-10 sm:px-6"
    >
      <div className="w-full rounded-3xl border border-zinc-200/90 bg-white/95 p-6 shadow-[0_20px_60px_rgba(9,9,11,0.06)] backdrop-blur-xl sm:p-9 dark:border-zinc-800/90 dark:bg-zinc-900/85 dark:shadow-none">
        {/* Custom Neural Synthesis Orbital Visualizer */}
        <div className="relative mx-auto mb-7 flex h-40 w-40 items-center justify-center sm:h-44 sm:w-44">
          <motion.div
            animate={{ scale: [0.92, 1.08, 0.92], opacity: [0.35, 0.65, 0.35] }}
            transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute inset-3 rounded-full bg-indigo-500/15 blur-2xl dark:bg-indigo-400/20"
          />

          <motion.svg
            viewBox="0 0 180 180"
            className="absolute inset-0 h-full w-full"
            animate={{ rotate: 360 }}
            transition={{ duration: orbitDuration * 2, repeat: Infinity, ease: 'linear' }}
          >
            <circle
              cx="90"
              cy="90"
              r="76"
              fill="none"
              stroke="currentColor"
              strokeWidth="1"
              strokeDasharray="4 7"
              className="text-zinc-300 dark:text-zinc-700"
            />
            <circle cx="90" cy="14" r="3.5" className="fill-indigo-500 dark:fill-indigo-400" />
            <circle cx="166" cy="90" r="2.5" className="fill-violet-500/80 dark:fill-violet-400/80" />
          </motion.svg>

          <motion.svg
            viewBox="0 0 180 180"
            className="absolute inset-0 h-full w-full"
            animate={{ rotate: -360 }}
            transition={{ duration: orbitDuration, repeat: Infinity, ease: 'linear' }}
          >
            <circle
              cx="90"
              cy="90"
              r="54"
              fill="none"
              stroke="url(#quizlab-orbit-grad)"
              strokeWidth="2"
              strokeLinecap="round"
              strokeDasharray="95 245"
            />
            <defs>
              <linearGradient id="quizlab-orbit-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#6366F1" />
                <stop offset="100%" stopColor="#A855F7" stopOpacity="0.1" />
              </linearGradient>
            </defs>
          </motion.svg>

          {[0, 1, 2].map((shard) => (
            <motion.div
              key={shard}
              animate={{
                y: [0, -6, 0],
                opacity: [0.45, 0.95, 0.45],
              }}
              transition={{
                duration: 2.4,
                delay: shard * 0.55,
                repeat: Infinity,
                ease: 'easeInOut',
              }}
              style={{
                transform: `rotate(${shard * 120 - 30}deg) translateY(-60px)`,
              }}
              className="absolute h-2.5 w-6 rounded-full border border-indigo-200/80 bg-white/90 shadow-2xs dark:border-indigo-500/30 dark:bg-zinc-800"
            />
          ))}

          <motion.div
            animate={{ scale: [1, 1.05, 1] }}
            transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
            className="relative z-10 flex h-16 w-16 items-center justify-center rounded-2xl border border-zinc-200/90 bg-white shadow-md dark:border-zinc-700 dark:bg-zinc-950"
          >
            <Sparkles className="h-7 w-7 text-indigo-600 dark:text-indigo-400" />
          </motion.div>
        </div>

        {/* Dynamic Status Headline */}
        <div className="text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-zinc-200/80 bg-zinc-50 px-3 py-1 font-mono text-[11px] font-medium text-zinc-600 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-indigo-500" />
            <span>{getModelLabel(config.model)}</span>
            <span>·</span>
            <span>Effort {getEffortLabel(config.effort)}</span>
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
            <motion.p
              key={progress.detail}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="mt-1.5 text-sm text-zinc-500 dark:text-zinc-400"
            >
              {progress.detail}
            </motion.p>
          )}
        </div>

        {/* Real-Time Streaming Progress Bar when assembling questions */}
        {(progress.stage === 'generating' || progress.stage === 'validating') &&
          generatedCount > 0 && (
            <div className="mt-5 rounded-2xl border border-indigo-200/70 bg-indigo-50/40 px-4 py-3 dark:border-indigo-500/25 dark:bg-indigo-500/10">
              <div className="mb-1.5 flex items-center justify-between text-xs">
                <span className="font-medium text-indigo-800 dark:text-indigo-200">
                  Progres Streaming Soal
                </span>
                <span className="font-mono font-semibold text-indigo-600 dark:text-indigo-300">
                  {generatedCount}/{targetCount} ({streamPercent}%)
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-indigo-100 dark:bg-indigo-950">
                <motion.div
                  animate={{ width: `${streamPercent}%` }}
                  transition={{ duration: 0.3 }}
                  className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500"
                />
              </div>
            </div>
          )}

        {/* Live 4-Stage Pipeline Tracker */}
        <div className="mt-6 space-y-2">
          {PIPELINE_STEPS.map((stepItem, idx) => {
            const Icon = stepItem.icon;
            const isCompleted = idx < activeIndex;
            const isCurrent = idx === activeIndex;

            return (
              <div
                key={stepItem.id}
                className={`flex items-center gap-3 rounded-2xl border px-3.5 py-2.5 transition-all duration-300 ${
                  isCurrent
                    ? 'border-indigo-200 bg-indigo-50/60 dark:border-indigo-500/30 dark:bg-indigo-500/10'
                    : isCompleted
                      ? 'border-zinc-200/60 bg-zinc-50/70 dark:border-zinc-800/70 dark:bg-zinc-950/40'
                      : 'border-transparent bg-transparent opacity-50'
                }`}
              >
                <div
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-xl transition-colors ${
                    isCompleted
                      ? 'bg-emerald-500 text-white'
                      : isCurrent
                        ? 'bg-indigo-600 text-white dark:bg-indigo-500'
                        : 'bg-zinc-100 text-zinc-400 dark:bg-zinc-800 dark:text-zinc-500'
                  }`}
                >
                  {isCompleted ? (
                    <Check className="h-3.5 w-3.5" />
                  ) : (
                    <Icon className="h-3.5 w-3.5" />
                  )}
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
                        animate={{ opacity: [0.25, 1, 0.25] }}
                        transition={{
                          duration: 1.1,
                          delay: dot * 0.2,
                          repeat: Infinity,
                        }}
                        className="h-1.5 w-1.5 rounded-full bg-indigo-500 dark:bg-indigo-400"
                      />
                    ))}
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {/* Active Spec Summary & Cancel */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-zinc-100 pt-5 text-xs text-zinc-500 dark:border-zinc-800 dark:text-zinc-400">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded-md bg-zinc-100 px-2 py-0.5 font-medium text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
              {typeMeta.label}
            </span>
            <span className="rounded-md bg-zinc-100 px-2 py-0.5 font-mono dark:bg-zinc-800">
              {targetCount} soal
            </span>
            {config.difficulty !== null && (
              <span className="rounded-md bg-zinc-100 px-2 py-0.5 font-mono dark:bg-zinc-800">
                Level {config.difficulty}/9
              </span>
            )}
            {fileCount > 0 && (
              <span className="rounded-md bg-zinc-100 px-2 py-0.5 dark:bg-zinc-800">
                {fileCount} file
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={onCancel}
            className="rounded-xl border border-zinc-200 px-3 py-1.5 text-xs font-medium text-zinc-600 transition-colors hover:border-zinc-300 hover:bg-zinc-50 hover:text-zinc-900 dark:border-zinc-700 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
          >
            Batalkan
          </button>
        </div>
      </div>
    </motion.section>
  );
}
