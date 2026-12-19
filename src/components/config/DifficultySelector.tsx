import { AnimatePresence, motion } from 'framer-motion';
import { Gauge } from 'lucide-react';
import { DIFFICULTY_LEVELS, getDifficultyProfile } from '../../constants/difficulty';
import type { DifficultyLevel } from '../../types/quiz';

interface DifficultySelectorProps {
  value: DifficultyLevel | null;
  onChange: (value: DifficultyLevel | null) => void;
}

function getLevelAccent(level: DifficultyLevel): string {
  if (level <= 2) return 'bg-emerald-500 text-white border-emerald-500';
  if (level <= 4) return 'bg-sky-500 text-white border-sky-500';
  if (level <= 6) return 'bg-indigo-500 text-white border-indigo-500';
  if (level <= 8) return 'bg-amber-500 text-white border-amber-500';
  return 'bg-rose-600 text-white border-rose-600';
}

function getTierBadgeStyle(level: DifficultyLevel): string {
  if (level <= 2) return 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300';
  if (level <= 4) return 'bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300';
  if (level <= 6) return 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300';
  if (level <= 8) return 'bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300';
  return 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300';
}

export function DifficultySelector({ value, onChange }: DifficultySelectorProps) {
  const isEnabled = value !== null;
  const activeProfile = value !== null ? getDifficultyProfile(value) : null;

  const handleToggle = () => {
    if (isEnabled) {
      onChange(null);
    } else {
      onChange(5); // Default to balanced L5 when first enabled
    }
  };

  return (
    <div className="rounded-2xl border border-zinc-200/90 bg-white p-4 sm:p-5 dark:border-zinc-800/90 dark:bg-zinc-900/75">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
            <Gauge className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
              Tingkat Kesulitan
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              {isEnabled
                ? 'Kalibrasi ketat aktif (9 tingkat kognitif)'
                : 'Diabaikan secara default · AI menyesuaikan materi secara alami'}
            </p>
          </div>
        </div>

        {/* Toggle Switch */}
        <button
          type="button"
          role="switch"
          aria-checked={isEnabled}
          aria-label="Aktifkan kalibrasi tingkat kesulitan"
          onClick={handleToggle}
          className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
            isEnabled ? 'bg-indigo-600 dark:bg-indigo-500' : 'bg-zinc-200 dark:bg-zinc-700'
          }`}
        >
          <span
            className={`inline-block h-4.5 w-4.5 rounded-full bg-white shadow-xs transition-transform ${
              isEnabled ? 'translate-x-5.5' : 'translate-x-1'
            }`}
          />
        </button>
      </div>

      <AnimatePresence initial={false}>
        {isEnabled && activeProfile && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.22 }}
            className="overflow-hidden"
          >
            <div className="mt-4 pt-3 border-t border-zinc-100 dark:border-zinc-800">
              {/* 9-level interactive selector grid */}
              <div className="grid grid-cols-9 gap-1.5">
                {DIFFICULTY_LEVELS.map((item) => {
                  const selected = value === item.level;
                  const passed = value !== null && item.level < value;
                  return (
                    <button
                      key={item.level}
                      type="button"
                      onClick={() => onChange(item.level)}
                      title={`Level ${item.level}: ${item.label}`}
                      className={`group flex flex-col items-center justify-center rounded-xl border py-2 font-mono text-xs font-semibold transition-all active:scale-95 ${
                        selected
                          ? `${getLevelAccent(item.level)} shadow-xs scale-[1.03]`
                          : passed
                            ? 'border-zinc-200 bg-zinc-100/90 text-zinc-700 hover:border-zinc-300 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200'
                            : 'border-zinc-200/80 bg-white text-zinc-500 hover:border-zinc-300 hover:text-zinc-900 dark:border-zinc-800 dark:bg-zinc-950/60 dark:text-zinc-400 dark:hover:border-zinc-700 dark:hover:text-zinc-200'
                      }`}
                    >
                      <span>{item.level}</span>
                    </button>
                  );
                })}
              </div>

              {/* Active Level Description Card */}
              <motion.div
                key={activeProfile.level}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.16 }}
                className="mt-3 rounded-xl border border-zinc-200/70 bg-zinc-50/80 p-3 dark:border-zinc-800 dark:bg-zinc-950/60"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                      Level {activeProfile.level}/9
                    </span>
                    <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                      — {activeProfile.label}
                    </span>
                  </div>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${getTierBadgeStyle(
                      activeProfile.level
                    )}`}
                  >
                    {activeProfile.tier}
                  </span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                  {activeProfile.description}
                </p>
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
