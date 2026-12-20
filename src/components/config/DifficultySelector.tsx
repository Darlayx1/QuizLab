import { AnimatePresence, motion } from 'framer-motion';
import { Flame, Gauge, Sparkles } from 'lucide-react';
import { useRef } from 'react';
import { DIFFICULTY_LEVELS, getDifficultyProfile } from '../../constants/difficulty';
import type { DifficultyLevel } from '../../types/quiz';

interface DifficultySelectorProps {
  value: DifficultyLevel | null;
  onChange: (value: DifficultyLevel | null) => void;
}

interface LevelVisualStyle {
  barActive: string;
  barPassed: string;
  tileActive: string;
  badge: string;
  pip: string;
  glow: string;
  borderTint: string;
}

function getLevelVisual(level: DifficultyLevel): LevelVisualStyle {
  if (level <= 2) {
    return {
      barActive:
        'border-emerald-600 border-b-emerald-700 bg-emerald-500 text-white shadow-[0_6px_16px_-4px_rgba(16,185,129,0.55)]',
      barPassed:
        'border-emerald-200 bg-emerald-100/80 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/20 dark:text-emerald-300',
      tileActive:
        'border-emerald-500 border-b-emerald-700 bg-emerald-500 text-white shadow-sm',
      badge:
        'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-500/30',
      pip: 'bg-emerald-500 dark:bg-emerald-400',
      glow: 'from-emerald-500/10 via-transparent to-transparent dark:from-emerald-500/15',
      borderTint: 'border-emerald-200/80 dark:border-emerald-500/25',
    };
  }
  if (level <= 4) {
    return {
      barActive:
        'border-sky-600 border-b-sky-700 bg-sky-500 text-white shadow-[0_6px_16px_-4px_rgba(14,165,233,0.55)]',
      barPassed:
        'border-sky-200 bg-sky-100/80 text-sky-700 dark:border-sky-500/30 dark:bg-sky-500/20 dark:text-sky-300',
      tileActive: 'border-sky-500 border-b-sky-700 bg-sky-500 text-white shadow-sm',
      badge:
        'bg-sky-50 text-sky-700 ring-1 ring-sky-200/80 dark:bg-sky-500/15 dark:text-sky-300 dark:ring-sky-500/30',
      pip: 'bg-sky-500 dark:bg-sky-400',
      glow: 'from-sky-500/10 via-transparent to-transparent dark:from-sky-500/15',
      borderTint: 'border-sky-200/80 dark:border-sky-500/25',
    };
  }
  if (level <= 6) {
    return {
      barActive:
        'border-indigo-600 border-b-indigo-800 bg-indigo-600 text-white shadow-[0_6px_16px_-4px_rgba(79,70,229,0.55)]',
      barPassed:
        'border-indigo-200 bg-indigo-100/80 text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/20 dark:text-indigo-300',
      tileActive: 'border-indigo-500 border-b-indigo-800 bg-indigo-600 text-white shadow-sm',
      badge:
        'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200/80 dark:bg-indigo-500/15 dark:text-indigo-300 dark:ring-indigo-500/30',
      pip: 'bg-indigo-500 dark:bg-indigo-400',
      glow: 'from-indigo-500/10 via-transparent to-transparent dark:from-indigo-500/15',
      borderTint: 'border-indigo-200/80 dark:border-indigo-500/25',
    };
  }
  if (level <= 8) {
    return {
      barActive:
        'border-amber-600 border-b-amber-700 bg-amber-500 text-white shadow-[0_6px_16px_-4px_rgba(245,158,11,0.55)]',
      barPassed:
        'border-amber-200 bg-amber-100/80 text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/20 dark:text-amber-300',
      tileActive: 'border-amber-500 border-b-amber-700 bg-amber-500 text-white shadow-sm',
      badge:
        'bg-amber-50 text-amber-800 ring-1 ring-amber-200/80 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-500/30',
      pip: 'bg-amber-500 dark:bg-amber-400',
      glow: 'from-amber-500/12 via-transparent to-transparent dark:from-amber-500/16',
      borderTint: 'border-amber-200/80 dark:border-amber-500/30',
    };
  }
  return {
    barActive:
      'border-rose-600 border-b-rose-800 bg-rose-600 text-white shadow-[0_6px_18px_-3px_rgba(225,29,72,0.6)]',
    barPassed:
      'border-rose-200 bg-rose-100/80 text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/20 dark:text-rose-300',
    tileActive: 'border-rose-600 border-b-rose-800 bg-rose-600 text-white shadow-sm',
    badge:
      'bg-rose-50 text-rose-700 ring-1 ring-rose-200/80 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-500/30',
    pip: 'bg-rose-500 dark:bg-rose-400',
    glow: 'from-rose-500/12 via-transparent to-transparent dark:from-rose-500/18',
    borderTint: 'border-rose-200/80 dark:border-rose-500/30',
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

const BAR_HEIGHT_CLASSES: Record<DifficultyLevel, string> = {
  1: 'sm:h-7',
  2: 'sm:h-8',
  3: 'sm:h-8.5',
  4: 'sm:h-9',
  5: 'sm:h-10',
  6: 'sm:h-10.5',
  7: 'sm:h-11',
  8: 'sm:h-12',
  9: 'sm:h-13',
};

export function DifficultySelector({ value, onChange }: DifficultySelectorProps) {
  const isEnabled = value !== null;
  const activeProfile = value !== null ? getDifficultyProfile(value) : null;
  const visual = value !== null ? getLevelVisual(value) : null;
  const levelRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const handleToggle = () => {
    if (isEnabled) {
      onChange(null);
    } else {
      onChange(5);
    }
  };

  const handleRadioKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    let nextIdx: number | null = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      nextIdx = (index + 1) % DIFFICULTY_LEVELS.length;
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      nextIdx = (index - 1 + DIFFICULTY_LEVELS.length) % DIFFICULTY_LEVELS.length;
    } else if (e.key === 'Home') {
      nextIdx = 0;
    } else if (e.key === 'End') {
      nextIdx = DIFFICULTY_LEVELS.length - 1;
    }

    if (nextIdx !== null) {
      e.preventDefault();
      onChange(DIFFICULTY_LEVELS[nextIdx].level);
      levelRefs.current[nextIdx]?.focus();
    }
  };

  return (
    <section
      aria-labelledby="difficulty-heading"
      className="tactile-card relative overflow-hidden p-4 sm:p-5"
    >
      {/* Dynamic subtle corner glow when calibrated */}
      {isEnabled && visual && (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${visual.glow} transition-all duration-500`}
        />
      )}

      <div className="relative flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl transition-colors ${
              isEnabled && visual
                ? visual.badge
                : 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300'
            }`}
          >
            {value !== null && value >= 7 ? (
              <Flame className="h-4.5 w-4.5" />
            ) : (
              <Gauge className="h-4.5 w-4.5" />
            )}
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
                ? 'Kalibrasi kognitif ketat aktif (9 tingkatan)'
                : 'AI menyesuaikan level soal secara otomatis mengikuti kedalaman materi'}
            </p>
          </div>
        </div>

        {/* Tactile Toggle Switch */}
        <button
          type="button"
          role="switch"
          aria-checked={isEnabled}
          aria-label="Aktifkan kalibrasi tingkat kesulitan"
          onClick={handleToggle}
          className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-zinc-900 ${
            isEnabled
              ? 'border-indigo-600 bg-indigo-600 dark:border-indigo-400 dark:bg-indigo-500'
              : 'border-zinc-300/90 bg-zinc-200 dark:border-zinc-700 dark:bg-zinc-800'
          }`}
        >
          <span
            className={`inline-block h-5 w-5 rounded-full bg-white shadow-sm transition-transform duration-200 ${
              isEnabled ? 'translate-x-5.5' : 'translate-x-1'
            }`}
          />
        </button>
      </div>

      <AnimatePresence initial={false}>
        {isEnabled && activeProfile && visual && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="relative overflow-hidden"
          >
            <div className="mt-4 border-t border-zinc-100 pt-4 dark:border-zinc-800/90">
              {/* Ascending Power Bar Grid (3x3 tactile tiles on mobile >=44px, 9 stepped equalizer bars on sm+) */}
              <div
                role="radiogroup"
                aria-label="Pilih level kesulitan dari 1 hingga 9"
                className="grid grid-cols-3 gap-2 sm:grid-cols-9 sm:items-end sm:gap-1.5"
              >
                {DIFFICULTY_LEVELS.map((item, idx) => {
                  const selected = value === item.level;
                  const passed = value !== null && item.level < value;
                  return (
                    <button
                      key={item.level}
                      ref={(el) => {
                        levelRefs.current[idx] = el;
                      }}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      aria-label={`Level ${item.level}: ${item.label} (${item.tier})`}
                      tabIndex={selected ? 0 : -1}
                      onClick={() => onChange(item.level)}
                      onKeyDown={(e) => handleRadioKeyDown(e, idx)}
                      title={`Level ${item.level}: ${item.label}`}
                      className={`tactile-key group relative flex min-h-[44px] flex-col items-center justify-center rounded-xl border px-2 py-2 font-mono text-xs font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-1 sm:min-h-0 sm:px-0 sm:py-0 dark:focus-visible:ring-offset-zinc-900 ${
                        BAR_HEIGHT_CLASSES[item.level]
                      } ${
                        selected
                          ? `${visual.barActive} scale-[1.03]`
                          : passed
                            ? visual.barPassed
                            : 'border-zinc-200/90 border-b-zinc-300/90 bg-zinc-50/70 text-zinc-600 hover:border-zinc-300 hover:bg-white hover:text-zinc-950 dark:border-zinc-800 dark:border-b-zinc-950 dark:bg-zinc-950/70 dark:text-zinc-400 dark:hover:border-zinc-700 dark:hover:text-zinc-100'
                      }`}
                    >
                      <span className="leading-none">
                        <span className="sm:hidden">L</span>
                        {item.level}
                      </span>
                      <span
                        className={`mt-1 max-w-full truncate font-sans text-[10px] font-medium sm:hidden ${
                          selected ? 'text-white/90' : 'text-zinc-500 dark:text-zinc-400'
                        }`}
                      >
                        {item.label}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Spectrum Anchor Labels */}
              <div className="mt-2 hidden items-center justify-between text-[11px] font-medium text-zinc-400 sm:flex dark:text-zinc-500">
                <span>L1 · Pengenalan</span>
                <span>L5 · Analitis</span>
                <span>L9 · Grandmaster</span>
              </div>

              {/* Dynamic Rank & Micro-Stats Card */}
              <motion.div
                key={activeProfile.level}
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.18 }}
                className={`mt-3 rounded-2xl border bg-zinc-50/85 p-3.5 dark:bg-zinc-950/70 ${visual.borderTint}`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-zinc-950 dark:text-zinc-50">
                      Level {activeProfile.level}/9
                    </span>
                    <span className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                      — {activeProfile.label}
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
                <div className="mt-3 grid grid-cols-3 gap-2.5 border-t border-zinc-200/70 pt-2.5 dark:border-zinc-800/80">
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
                          <span
                            key={pip}
                            className={`h-1.5 flex-1 rounded-full transition-colors ${
                              pip <= stat.score
                                ? visual.pip
                                : 'bg-zinc-200/90 dark:bg-zinc-800'
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
