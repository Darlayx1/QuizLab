import { AnimatePresence, motion, type PanInfo, useMotionValue, useTransform } from 'framer-motion';
import { ChevronLeft, ChevronRight, Flame, Gauge, Sparkles } from 'lucide-react';
import { useRef, useState } from 'react';
import { DIFFICULTY_LEVELS, getDifficultyProfile } from '../../constants/difficulty';
import { SLIDE_HORIZONTAL, SPRING_BOUNCY, SPRING_SNAPPY } from '../../constants/motion';
import type { DifficultyLevel } from '../../types/quiz';
import { OdometerNumber } from '../ui/AnimatedNumber';

interface DifficultySelectorProps {
  value: DifficultyLevel | null;
  onChange: (value: DifficultyLevel | null) => void;
}

interface LevelVisualStyle {
  badge: string;
  pip: string;
  dotActive: string;
  dotPassed: string;
  accentText: string;
  softTint: string;
}

function getLevelVisual(level: DifficultyLevel): LevelVisualStyle {
  if (level <= 2) {
    return {
      badge: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
      pip: 'bg-emerald-500 dark:bg-emerald-400',
      dotActive: 'bg-emerald-500 dark:bg-emerald-400',
      dotPassed: 'bg-emerald-300 dark:bg-emerald-500/50',
      accentText: 'text-emerald-600 dark:text-emerald-400',
      softTint: 'bg-emerald-50/55 dark:bg-emerald-500/[0.08]',
    };
  }
  if (level <= 4) {
    return {
      badge: 'bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300',
      pip: 'bg-sky-500 dark:bg-sky-400',
      dotActive: 'bg-sky-500 dark:bg-sky-400',
      dotPassed: 'bg-sky-300 dark:bg-sky-500/50',
      accentText: 'text-sky-600 dark:text-sky-400',
      softTint: 'bg-sky-50/55 dark:bg-sky-500/[0.08]',
    };
  }
  if (level <= 6) {
    return {
      badge: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300',
      pip: 'bg-indigo-500 dark:bg-indigo-400',
      dotActive: 'bg-indigo-600 dark:bg-indigo-400',
      dotPassed: 'bg-indigo-300 dark:bg-indigo-500/50',
      accentText: 'text-indigo-600 dark:text-indigo-400',
      softTint: 'bg-indigo-50/55 dark:bg-indigo-500/[0.08]',
    };
  }
  if (level <= 8) {
    return {
      badge: 'bg-amber-50 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300',
      pip: 'bg-amber-500 dark:bg-amber-400',
      dotActive: 'bg-amber-500 dark:bg-amber-400',
      dotPassed: 'bg-amber-300 dark:bg-amber-500/50',
      accentText: 'text-amber-600 dark:text-amber-400',
      softTint: 'bg-amber-50/60 dark:bg-amber-500/[0.08]',
    };
  }
  return {
    badge: 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300',
    pip: 'bg-rose-500 dark:bg-rose-400',
    dotActive: 'bg-rose-600 dark:bg-rose-400',
    dotPassed: 'bg-rose-300 dark:bg-rose-500/50',
    accentText: 'text-rose-600 dark:text-rose-400',
    softTint: 'bg-rose-50/60 dark:bg-rose-500/[0.09]',
  };
}

function getLevelMicroStats(level: DifficultyLevel) {
  return [
    {
      label: 'Penalaran',
      score: Math.min(5, Math.max(1, Math.ceil((level + 0.5) / 2))),
    },
    {
      label: 'Pengecoh',
      score: Math.min(5, Math.max(1, Math.ceil(level / 2))),
    },
    {
      label: 'Kedalaman',
      score: Math.min(5, Math.max(1, Math.round((level / 9) * 5))),
    },
  ] as const;
}

export function DifficultySelector({ value, onChange }: DifficultySelectorProps) {
  const isEnabled = value !== null;
  const activeProfile = value !== null ? getDifficultyProfile(value) : null;
  const visual = value !== null ? getLevelVisual(value) : null;
  const [direction, setDirection] = useState(1);
  const dotRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const dragX = useMotionValue(0);
  const cardRotate = useTransform(dragX, [-120, 0, 120], [-2.5, 0, 2.5]);

  const selectLevel = (nextLevel: DifficultyLevel) => {
    if (value !== null) {
      setDirection(nextLevel >= value ? 1 : -1);
    }
    onChange(nextLevel);
  };

  const handleToggle = () => {
    if (isEnabled) {
      onChange(null);
    } else {
      setDirection(1);
      onChange(5);
    }
  };

  const handleStep = (delta: -1 | 1) => {
    if (value === null) return;
    const next = Math.min(9, Math.max(1, value + delta)) as DifficultyLevel;
    if (next !== value) {
      setDirection(delta);
      onChange(next);
    }
  };

  const handleDragEnd = (_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (value === null) return;
    if (info.offset.x < -36 && value < 9) {
      handleStep(1);
    } else if (info.offset.x > 36 && value > 1) {
      handleStep(-1);
    }
  };

  const handleDotKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    let nextIdx: number | null = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      nextIdx = Math.min(DIFFICULTY_LEVELS.length - 1, index + 1);
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      nextIdx = Math.max(0, index - 1);
    } else if (e.key === 'Home') {
      nextIdx = 0;
    } else if (e.key === 'End') {
      nextIdx = DIFFICULTY_LEVELS.length - 1;
    }

    if (nextIdx !== null) {
      e.preventDefault();
      selectLevel(DIFFICULTY_LEVELS[nextIdx].level);
      dotRefs.current[nextIdx]?.focus();
    }
  };

  return (
    <section
      aria-labelledby="difficulty-heading"
      className="surface-section relative overflow-hidden"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl transition-colors ${
              isEnabled && visual
                ? visual.badge
                : 'bg-white text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300'
            }`}
          >
            <AnimatePresence mode="wait" initial={false}>
              {value !== null && value >= 7 ? (
                <motion.span
                  key="icon-flame"
                  initial={{ scale: 0.65, rotate: -14, opacity: 0 }}
                  animate={{ scale: [1, 1.1, 1], rotate: 0, opacity: 1 }}
                  exit={{ scale: 0.65, opacity: 0 }}
                  transition={{
                    scale: { duration: 1.8, repeat: Infinity, ease: 'easeInOut' },
                    rotate: SPRING_SNAPPY,
                    opacity: { duration: 0.16 },
                  }}
                >
                  <Flame className="h-4.5 w-4.5" />
                </motion.span>
              ) : (
                <motion.span
                  key="icon-gauge"
                  initial={{ scale: 0.65, rotate: 14, opacity: 0 }}
                  animate={{ scale: 1, rotate: 0, opacity: 1 }}
                  exit={{ scale: 0.65, opacity: 0 }}
                  transition={SPRING_SNAPPY}
                >
                  <Gauge className="h-4.5 w-4.5" />
                </motion.span>
              )}
            </AnimatePresence>
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2
                id="difficulty-heading"
                className="font-display text-sm font-bold text-zinc-950 sm:text-[15px] dark:text-zinc-50"
              >
                Tingkat Kesulitan
              </h2>
              {isEnabled && activeProfile && visual ? (
                <span
                  className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wide ${visual.badge}`}
                >
                  L{activeProfile.level} · {activeProfile.tier}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300">
                  <Sparkles className="h-2.5 w-2.5" />
                  Adaptif
                </span>
              )}
            </div>
            <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
              {isEnabled
                ? 'Gunakan panah kiri/kanan atau klik titik poin untuk lompat tingkatan'
                : 'AI menyesuaikan level soal secara otomatis mengikuti kedalaman materi'}
            </p>
          </div>
        </div>

        {/* Clean Flat Toggle Switch (Flex-aligned layout spring — zero translate-x conflict) */}
        <motion.button
          whileTap={{ scale: 0.94 }}
          transition={SPRING_SNAPPY}
          type="button"
          role="switch"
          aria-checked={isEnabled}
          aria-label="Aktifkan kalibrasi tingkat kesulitan"
          onClick={handleToggle}
          className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full p-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-zinc-900 ${
            isEnabled
              ? 'justify-end bg-indigo-600 dark:bg-indigo-500'
              : 'justify-start bg-zinc-300/80 dark:bg-zinc-700'
          }`}
        >
          <motion.span
            layout
            transition={SPRING_BOUNCY}
            className="block h-5 w-5 rounded-full bg-white"
          />
        </motion.button>
      </div>

      <AnimatePresence initial={false}>
        {isEnabled && activeProfile && visual && value !== null && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            <div className="mt-4 pt-3 border-t border-zinc-200/70 dark:border-zinc-800/90">
              {/* Main Arrow Carousel + Interactive Center Stage */}
              <div className="flex items-center gap-2 sm:gap-3">
                {/* Left Arrow */}
                <motion.button
                  type="button"
                  whileHover={value > 1 ? { scale: 1.06 } : undefined}
                  whileTap={value > 1 ? { scale: 0.92 } : undefined}
                  transition={SPRING_SNAPPY}
                  disabled={value <= 1}
                  onClick={() => handleStep(-1)}
                  aria-label="Turunkan tingkat kesulitan"
                  className="surface-control flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-zinc-700 transition-colors hover:bg-zinc-200/75 hover:text-zinc-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:cursor-not-allowed disabled:opacity-30 dark:text-zinc-200 dark:hover:bg-zinc-800"
                >
                  <ChevronLeft className="h-5 w-5" />
                </motion.button>

                {/* Center Animated Rank Card (Supports Touch Swipe) */}
                <div className="relative min-w-0 flex-1 overflow-hidden rounded-2xl">
                  <AnimatePresence mode="wait" custom={direction} initial={false}>
                    <motion.div
                      key={activeProfile.level}
                      custom={direction}
                      variants={SLIDE_HORIZONTAL}
                      initial="enter"
                      animate="center"
                      exit="exit"
                      drag="x"
                      dragConstraints={{ left: 0, right: 0 }}
                      dragElastic={0.18}
                      style={{ x: dragX, rotate: cardRotate }}
                      onDragEnd={handleDragEnd}
                      className={`surface-control cursor-grab rounded-2xl p-4 active:cursor-grabbing ${visual.softTint}`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-baseline gap-2">
                          <span
                            className={`font-mono text-lg font-extrabold tracking-tight ${visual.accentText}`}
                          >
                            L<OdometerNumber value={activeProfile.level} direction={direction} />
                          </span>
                          <span className="font-display text-sm font-bold text-zinc-950 sm:text-base dark:text-zinc-50">
                            {activeProfile.label}
                          </span>
                        </div>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${visual.badge}`}
                        >
                          {activeProfile.tier}
                        </span>
                      </div>

                      <p className="mt-1.5 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                        {activeProfile.description}
                      </p>

                      {/* 3 Tactical Micro-Stats Bars */}
                      <div className="mt-3 grid grid-cols-3 gap-2.5 border-t border-zinc-200/60 pt-2.5 dark:border-zinc-800/80">
                        {getLevelMicroStats(activeProfile.level).map((stat) => (
                          <div key={stat.label}>
                            <span className="block text-[10px] font-medium text-zinc-500 dark:text-zinc-400">
                              {stat.label}
                            </span>
                            <div
                              className="mt-1 flex items-center gap-1"
                              aria-label={`${stat.label} ${stat.score} dari 5`}
                            >
                              {[1, 2, 3, 4, 5].map((pip) => (
                                <motion.span
                                  key={pip}
                                  initial={false}
                                  animate={{
                                    scaleY: pip <= stat.score ? 1 : 0.75,
                                    opacity: pip <= stat.score ? 1 : 0.35,
                                  }}
                                  transition={{ ...SPRING_SNAPPY, delay: pip * 0.025 }}
                                  className={`h-1.5 flex-1 rounded-full ${
                                    pip <= stat.score
                                      ? visual.pip
                                      : 'bg-zinc-300/80 dark:bg-zinc-700'
                                  }`}
                                />
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    </motion.div>
                  </AnimatePresence>
                </div>

                {/* Right Arrow */}
                <motion.button
                  type="button"
                  whileHover={value < 9 ? { scale: 1.06 } : undefined}
                  whileTap={value < 9 ? { scale: 0.92 } : undefined}
                  transition={SPRING_SNAPPY}
                  disabled={value >= 9}
                  onClick={() => handleStep(1)}
                  aria-label="Naikkan tingkat kesulitan"
                  className="surface-control flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-zinc-700 transition-colors hover:bg-zinc-200/75 hover:text-zinc-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:cursor-not-allowed disabled:opacity-30 dark:text-zinc-200 dark:hover:bg-zinc-800"
                >
                  <ChevronRight className="h-5 w-5" />
                </motion.button>
              </div>

              {/* 9 Interactive Instant-Jump Dot Points Below */}
              <div className="mt-3.5 flex flex-col items-center gap-1.5">
                <div
                  role="radiogroup"
                  aria-label="Pilih level kesulitan dari 1 hingga 9"
                  className="flex items-center justify-center gap-1 sm:gap-1.5"
                >
                  {DIFFICULTY_LEVELS.map((item, idx) => {
                    const selected = value === item.level;
                    const passed = item.level < value;
                    const itemVisual = getLevelVisual(item.level);

                    return (
                      <button
                        key={item.level}
                        ref={(el) => {
                          dotRefs.current[idx] = el;
                        }}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        aria-label={`Level ${item.level}: ${item.label} (${item.tier})`}
                        title={`Level ${item.level} — ${item.label}`}
                        tabIndex={selected ? 0 : -1}
                        onClick={() => selectLevel(item.level)}
                        onKeyDown={(e) => handleDotKeyDown(e, idx)}
                        className="group flex h-8 items-center justify-center rounded-full px-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                      >
                        <motion.span
                          layout
                          transition={SPRING_BOUNCY}
                          className={`block h-2.5 rounded-full transition-colors ${
                            selected
                              ? `w-7 ${itemVisual.dotActive}`
                              : passed
                                ? `w-2.5 ${visual.dotPassed} group-hover:scale-125`
                                : 'w-2.5 bg-zinc-300/90 group-hover:scale-125 group-hover:bg-zinc-400 dark:bg-zinc-700 dark:group-hover:bg-zinc-500'
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>

                {/* Minimal Position Anchor Labels */}
                <div className="flex w-full max-w-xs items-center justify-between text-[10px] font-medium text-zinc-400 dark:text-zinc-500">
                  <span>L1 · Pengenalan</span>
                  <span className="font-mono font-semibold text-zinc-600 dark:text-zinc-300">
                    <OdometerNumber value={value} direction={direction} /> / 9
                  </span>
                  <span>L9 · Grandmaster</span>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
