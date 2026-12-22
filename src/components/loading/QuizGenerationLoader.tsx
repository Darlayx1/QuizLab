import { AnimatePresence, motion } from 'framer-motion';
import { Cpu, FileUp, Layers, ShieldCheck, Sparkles } from 'lucide-react';
import { useEffect, useState } from 'react';
import { getEffortLabel, getModelLabel } from '../../constants/models';
import { PAGE_VARIANTS, SPRING_BOUNCY, SPRING_SMOOTH, SPRING_SNAPPY } from '../../constants/motion';
import { getQuizTypeMeta } from '../../constants/presets';
import { formatDurationClock } from '../../hooks/useQuizTimer';
import type { GenerationProgress, QuizConfig } from '../../types/quiz';
import { AnimatedCheckSvg } from '../ui/AnimatedIcons';
import { RollingNumber } from '../ui/AnimatedNumber';

interface QuizGenerationLoaderProps {
  progress: GenerationProgress;
  config: QuizConfig;
  fileCount: number;
  onCancel: () => void;
}

const PIPELINE_STEPS = [
  { id: 'uploading', label: 'Ingesti & Pemindaian Materi', icon: FileUp },
  { id: 'analyzing', label: 'Analisis Konsep & Struktur Pengetahuan', icon: Cpu },
  { id: 'generating', label: 'Merangkai Pertanyaan & Pembahasan', icon: Layers },
  { id: 'validating', label: 'Validasi Format & Kunci Jawaban', icon: ShieldCheck },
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
      variants={PAGE_VARIANTS}
      initial="initial"
      animate="animate"
      exit="exit"
      className="mx-auto flex min-h-[calc(100dvh-5rem)] w-full max-w-2xl flex-col items-center justify-center px-4 py-8 sm:px-6"
    >
      <div className="surface-section w-full border-b-0 sm:p-9">
        {/* Flat Premium Neural Orbital Visualizer (Zero Shadow) */}
        <div className="relative mx-auto mb-7 flex h-40 w-40 items-center justify-center sm:h-44 sm:w-44">
          <motion.div
            animate={{ scale: [0.9, 1.12, 0.9], opacity: [0.3, 0.6, 0.3] }}
            transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute inset-4 rounded-full bg-indigo-500/15 blur-2xl dark:bg-indigo-400/20"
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
              strokeWidth="1.2"
              strokeDasharray="4 7"
              className="text-zinc-300 dark:text-zinc-700"
            />
            <circle cx="90" cy="14" r="4" className="fill-indigo-500 dark:fill-indigo-400" />
            <circle cx="166" cy="90" r="3" className="fill-violet-500/80 dark:fill-violet-400/80" />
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
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeDasharray="105 235"
            />
            <defs>
              <linearGradient id="quizlab-orbit-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#6366F1" />
                <stop offset="100%" stopColor="#A855F7" stopOpacity="0.1" />
              </linearGradient>
            </defs>
          </motion.svg>

          {/* Third subtle inner constellation ring */}
          <motion.svg
            viewBox="0 0 180 180"
            className="absolute inset-0 h-full w-full"
            animate={{ rotate: 360 }}
            transition={{ duration: orbitDuration * 1.4, repeat: Infinity, ease: 'linear' }}
          >
            <circle
              cx="90"
              cy="90"
              r="38"
              fill="none"
              stroke="currentColor"
              strokeWidth="1"
              strokeDasharray="2 8"
              className="text-indigo-400/50 dark:text-indigo-400/40"
            />
          </motion.svg>

          {/* Fixed Radial Orbital Shards (Separate outer positioning transform from inner Framer Motion y) */}
          {[0, 1, 2].map((shard) => (
            <div
              key={shard}
              style={{ transform: `rotate(${shard * 120 - 30}deg) translateY(-62px)` }}
              className="pointer-events-none absolute left-1/2 top-1/2 -ml-3 -mt-1.25"
            >
              <motion.span
                animate={{ y: [0, -5, 0], opacity: [0.45, 0.95, 0.45], scale: [0.95, 1.08, 0.95] }}
                transition={{
                  duration: 2.2,
                  delay: shard * 0.55,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }}
                className="surface-control block h-2.5 w-6 rounded-full ring-1 ring-indigo-300/65 dark:ring-indigo-500/40"
              />
            </div>
          ))}

          <motion.div
            animate={{ scale: [1, 1.06, 1], rotate: [0, 3, -3, 0] }}
            transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
            className="surface-control relative z-10 flex h-16 w-16 items-center justify-center rounded-2xl ring-1 ring-indigo-500/20"
          >
            <Sparkles className="h-7 w-7 text-indigo-600 dark:text-indigo-400" />
          </motion.div>
        </div>

        {/* Status Headline */}
        <div className="text-center">
          <div className="surface-control inline-flex flex-wrap items-center justify-center gap-2 rounded-full px-3 py-1 font-mono text-[11px] font-medium text-zinc-600 dark:text-zinc-400">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-indigo-500" />
            <span>{getModelLabel(config.model)}</span>
            <span>·</span>
            <span>Effort {getEffortLabel(config.effort)}</span>
            {progress.activeKeyLabel && (
              <>
                <span>·</span>
                <span className="text-indigo-600 dark:text-indigo-300">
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
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={SPRING_SNAPPY}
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

        {/* Real-Time Streaming Progress Bar */}
        {(progress.stage === 'generating' || progress.stage === 'validating') &&
          generatedCount > 0 && (
            <div className="mt-5 rounded-2xl bg-indigo-50/75 px-4 py-3 dark:bg-indigo-500/12">
              <div className="mb-1.5 flex items-center justify-between text-xs">
                <span className="font-medium text-indigo-800 dark:text-indigo-200">
                  Progres Streaming Soal
                </span>
                <span className="font-mono font-semibold text-indigo-600 dark:text-indigo-300">
                  <RollingNumber value={generatedCount} />/{targetCount} ({streamPercent}%)
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-indigo-100 dark:bg-indigo-950">
                <motion.div
                  animate={{ width: `${streamPercent}%` }}
                  transition={SPRING_SMOOTH}
                  className="progress-shimmer h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500"
                />
              </div>
            </div>
          )}

        {/* Live 4-Stage Pipeline Tracker with Sliding Highlight */}
        <div className="mt-6 space-y-2">
          {PIPELINE_STEPS.map((stepItem, idx) => {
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
                    layoutId="gen-active-stage-bg"
                    transition={SPRING_SMOOTH}
                    className="absolute inset-0 -z-10 rounded-2xl bg-indigo-50/95 ring-1 ring-indigo-500/20 dark:bg-indigo-500/15 dark:ring-indigo-400/25"
                  />
                )}
                <div
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-xl transition-colors ${
                    isCompleted
                      ? 'bg-emerald-500 text-white'
                      : isCurrent
                        ? 'bg-indigo-600 text-white dark:bg-indigo-500'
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
                        className="h-1.5 w-1.5 rounded-full bg-indigo-500 dark:bg-indigo-400"
                      />
                    ))}
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {/* Footer Spec & Cancel */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-zinc-200/75 pt-5 text-xs text-zinc-500 dark:border-zinc-800 dark:text-zinc-400">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="surface-control rounded-md px-2 py-0.5 font-medium text-zinc-700 dark:text-zinc-300">
              {typeMeta.label}
            </span>
            <span className="surface-control rounded-md px-2 py-0.5 font-mono">
              {targetCount} soal
            </span>
            {config.difficulty !== null && (
              <span className="surface-control rounded-md px-2 py-0.5 font-mono">
                Level {config.difficulty}/9
              </span>
            )}
            {fileCount > 0 && (
              <span className="surface-control rounded-md px-2 py-0.5">
                {fileCount} file
              </span>
            )}
          </div>

          <motion.button
            whileTap={{ scale: 0.96 }}
            transition={SPRING_SNAPPY}
            type="button"
            onClick={onCancel}
            className="surface-control rounded-xl px-3.5 py-1.5 text-xs font-semibold text-zinc-600 transition-colors hover:bg-zinc-200/80 hover:text-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
          >
            Batalkan
          </motion.button>
        </div>
      </div>
    </motion.section>
  );
}
