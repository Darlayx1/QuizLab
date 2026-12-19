import { AnimatePresence, motion } from 'framer-motion';
import { Clock, Timer } from 'lucide-react';
import { useEffect, useState } from 'react';
import { DURATION_PRESETS, PER_QUESTION_SECOND_PRESETS } from '../../constants/presets';
import type { DurationMode, DurationScope, NavigationMode } from '../../types/quiz';
import { SegmentedControl } from '../ui/SegmentedControl';

interface DurationSelectorProps {
  navigationMode: NavigationMode;
  scope: DurationScope;
  mode: DurationMode;
  minutes: number | null;
  perQuestionSeconds: number | null;
  onChange: (patch: {
    durationScope?: DurationScope;
    durationMode?: DurationMode;
    durationMinutes?: number | null;
    perQuestionSeconds?: number | null;
  }) => void;
}

const SCOPE_OPTIONS = [
  { value: 'total' as const, label: 'Total Kuis' },
  { value: 'per_question' as const, label: 'Per Soal' },
];

const MODE_OPTIONS = [
  { value: 'unlimited' as const, label: 'Tak Terbatas' },
  { value: 'preset' as const, label: 'Opsi Durasi' },
  { value: 'custom' as const, label: 'Kustom' },
];

const PER_Q_MODE_OPTIONS = [
  { value: 'preset' as const, label: 'Preset Detik' },
  { value: 'custom' as const, label: 'Kustom' },
];

export function DurationSelector({
  navigationMode,
  scope,
  mode,
  minutes,
  perQuestionSeconds,
  onChange,
}: DurationSelectorProps) {
  const isSequential = navigationMode === 'sequential';
  const effectiveScope: DurationScope = isSequential ? scope : 'total';

  const [minutesDraft, setMinutesDraft] = useState(minutes !== null ? String(minutes) : '');
  const [secondsDraft, setSecondsDraft] = useState(
    perQuestionSeconds !== null ? String(perQuestionSeconds) : ''
  );

  useEffect(() => {
    setMinutesDraft(minutes !== null ? String(minutes) : '');
  }, [minutes]);

  useEffect(() => {
    setSecondsDraft(perQuestionSeconds !== null ? String(perQuestionSeconds) : '');
  }, [perQuestionSeconds]);

  const handleScopeChange = (nextScope: DurationScope) => {
    if (nextScope === 'per_question') {
      const nextSeconds =
        perQuestionSeconds && perQuestionSeconds >= 5 ? perQuestionSeconds : 45;
      onChange({
        durationScope: 'per_question',
        durationMode: (PER_QUESTION_SECOND_PRESETS as readonly number[]).includes(nextSeconds)
          ? 'preset'
          : 'custom',
        perQuestionSeconds: nextSeconds,
      });
    } else {
      onChange({
        durationScope: 'total',
        durationMode: minutes && minutes > 0 ? mode : 'unlimited',
      });
    }
  };

  const handleTotalModeChange = (nextMode: DurationMode) => {
    if (nextMode === 'unlimited') {
      onChange({ durationScope: 'total', durationMode: 'unlimited', durationMinutes: null });
    } else if (nextMode === 'preset') {
      const currentValid =
        minutes !== null && (DURATION_PRESETS as readonly number[]).includes(minutes);
      onChange({
        durationScope: 'total',
        durationMode: 'preset',
        durationMinutes: currentValid ? minutes : 15,
      });
    } else {
      onChange({
        durationScope: 'total',
        durationMode: 'custom',
        durationMinutes: minutes && minutes > 0 ? minutes : 25,
      });
    }
  };

  const handlePerQuestionModeChange = (nextMode: 'preset' | 'custom') => {
    if (nextMode === 'preset') {
      const currentValid =
        perQuestionSeconds !== null &&
        (PER_QUESTION_SECOND_PRESETS as readonly number[]).includes(perQuestionSeconds);
      onChange({
        durationScope: 'per_question',
        durationMode: 'preset',
        perQuestionSeconds: currentValid ? perQuestionSeconds : 45,
      });
    } else {
      onChange({
        durationScope: 'per_question',
        durationMode: 'custom',
        perQuestionSeconds: perQuestionSeconds && perQuestionSeconds >= 5 ? perQuestionSeconds : 45,
      });
    }
  };

  const perQMode: 'preset' | 'custom' = mode === 'custom' ? 'custom' : 'preset';

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          {effectiveScope === 'per_question' ? (
            <Timer className="h-4 w-4 text-indigo-500" />
          ) : (
            <Clock className="h-4 w-4 text-zinc-400" />
          )}
          <div>
            <span className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
              Durasi Pengerjaan
            </span>
            {isSequential && (
              <span className="ml-2 rounded-md bg-indigo-50 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300">
                Sekuensial
              </span>
            )}
          </div>
        </div>

        {isSequential ? (
          <SegmentedControl
            options={SCOPE_OPTIONS}
            value={effectiveScope}
            onChange={handleScopeChange}
            layoutId="duration-scope-pill"
            size="sm"
          />
        ) : (
          <SegmentedControl
            options={MODE_OPTIONS}
            value={mode}
            onChange={handleTotalModeChange}
            layoutId="duration-mode-pill"
            size="sm"
          />
        )}
      </div>

      {/* Sub-mode selector when Sequential is active */}
      {isSequential && (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-zinc-200/70 bg-zinc-50/70 px-3 py-2 dark:border-zinc-800 dark:bg-zinc-950/60">
          <span className="text-xs text-zinc-500 dark:text-zinc-400">
            {effectiveScope === 'per_question'
              ? 'Batas waktu per nomor soal'
              : 'Pengaturan batas waktu total'}
          </span>
          {effectiveScope === 'per_question' ? (
            <SegmentedControl
              options={PER_Q_MODE_OPTIONS}
              value={perQMode}
              onChange={handlePerQuestionModeChange}
              layoutId="per-question-mode-pill"
              size="sm"
            />
          ) : (
            <SegmentedControl
              options={MODE_OPTIONS}
              value={mode}
              onChange={handleTotalModeChange}
              layoutId="duration-mode-pill"
              size="sm"
            />
          )}
        </div>
      )}

      <AnimatePresence mode="wait" initial={false}>
        {effectiveScope === 'total' && mode === 'preset' && (
          <motion.div
            key="preset-list"
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16 }}
            className="flex flex-wrap gap-1.5"
          >
            {DURATION_PRESETS.map((preset) => {
              const selected = minutes === preset;
              return (
                <button
                  key={preset}
                  type="button"
                  onClick={() =>
                    onChange({ durationScope: 'total', durationMode: 'preset', durationMinutes: preset })
                  }
                  className={`rounded-xl border px-3 py-1.5 font-mono text-xs font-medium transition-all active:scale-95 ${
                    selected
                      ? 'border-zinc-950 bg-zinc-950 text-white dark:border-white dark:bg-white dark:text-zinc-950'
                      : 'border-zinc-200 bg-white text-zinc-600 hover:border-zinc-300 hover:text-zinc-950 dark:border-zinc-800 dark:bg-zinc-950/60 dark:text-zinc-400 dark:hover:border-zinc-700 dark:hover:text-zinc-100'
                  }`}
                >
                  {preset} mnt
                </button>
              );
            })}
          </motion.div>
        )}

        {effectiveScope === 'total' && mode === 'custom' && (
          <motion.div
            key="custom-duration"
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16 }}
            className="flex flex-wrap items-center gap-2.5"
          >
            <input
              type="text"
              inputMode="numeric"
              value={minutesDraft}
              onChange={(e) => {
                const raw = e.target.value.replace(/[^\d]/g, '');
                setMinutesDraft(raw);
                if (raw === '') {
                  onChange({ durationScope: 'total', durationMode: 'custom', durationMinutes: null });
                  return;
                }
                const parsed = parseInt(raw, 10);
                if (!Number.isNaN(parsed) && parsed >= 1) {
                  onChange({
                    durationScope: 'total',
                    durationMode: 'custom',
                    durationMinutes: Math.min(300, parsed),
                  });
                }
              }}
              onBlur={() => {
                const parsed = parseInt(minutesDraft, 10);
                const clamped = Number.isNaN(parsed) ? 15 : Math.min(300, Math.max(1, parsed));
                setMinutesDraft(String(clamped));
                onChange({
                  durationScope: 'total',
                  durationMode: 'custom',
                  durationMinutes: clamped,
                });
              }}
              placeholder="25"
              aria-label="Durasi kustom dalam menit"
              className="w-24 rounded-xl border border-zinc-200 bg-zinc-50/70 px-3.5 py-2 font-mono text-sm text-zinc-950 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
            />
            <span className="text-xs text-zinc-500 dark:text-zinc-400">
              menit (1–300 · otomatis submit saat waktu habis)
            </span>
          </motion.div>
        )}

        {effectiveScope === 'per_question' && perQMode === 'preset' && (
          <motion.div
            key="per-q-preset-list"
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16 }}
            className="space-y-2"
          >
            <div className="flex flex-wrap gap-1.5">
              {PER_QUESTION_SECOND_PRESETS.map((sec) => {
                const selected = perQuestionSeconds === sec;
                return (
                  <button
                    key={sec}
                    type="button"
                    onClick={() =>
                      onChange({
                        durationScope: 'per_question',
                        durationMode: 'preset',
                        perQuestionSeconds: sec,
                      })
                    }
                    className={`rounded-xl border px-3 py-1.5 font-mono text-xs font-medium transition-all active:scale-95 ${
                      selected
                        ? 'border-indigo-600 bg-indigo-600 text-white dark:border-indigo-500 dark:bg-indigo-500'
                        : 'border-zinc-200 bg-white text-zinc-600 hover:border-zinc-300 hover:text-zinc-950 dark:border-zinc-800 dark:bg-zinc-950/60 dark:text-zinc-400 dark:hover:border-zinc-700'
                    }`}
                  >
                    {sec >= 60 && sec % 60 === 0 ? `${sec / 60} mnt` : `${sec} dtk`}
                  </button>
                );
              })}
            </div>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
              Saat waktu satu soal habis, jawaban terkunci otomatis dan lanjut ke nomor berikutnya.
            </p>
          </motion.div>
        )}

        {effectiveScope === 'per_question' && perQMode === 'custom' && (
          <motion.div
            key="per-q-custom"
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16 }}
            className="flex flex-wrap items-center gap-2.5"
          >
            <input
              type="text"
              inputMode="numeric"
              value={secondsDraft}
              onChange={(e) => {
                const raw = e.target.value.replace(/[^\d]/g, '');
                setSecondsDraft(raw);
                if (raw === '') {
                  onChange({
                    durationScope: 'per_question',
                    durationMode: 'custom',
                    perQuestionSeconds: null,
                  });
                  return;
                }
                const parsed = parseInt(raw, 10);
                if (!Number.isNaN(parsed) && parsed >= 5) {
                  onChange({
                    durationScope: 'per_question',
                    durationMode: 'custom',
                    perQuestionSeconds: Math.min(600, parsed),
                  });
                }
              }}
              onBlur={() => {
                const parsed = parseInt(secondsDraft, 10);
                const clamped = Number.isNaN(parsed) ? 45 : Math.min(600, Math.max(5, parsed));
                setSecondsDraft(String(clamped));
                onChange({
                  durationScope: 'per_question',
                  durationMode: 'custom',
                  perQuestionSeconds: clamped,
                });
              }}
              placeholder="45"
              aria-label="Durasi per soal kustom dalam detik"
              className="w-24 rounded-xl border border-zinc-200 bg-zinc-50/70 px-3.5 py-2 font-mono text-sm text-zinc-950 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
            />
            <span className="text-xs text-zinc-500 dark:text-zinc-400">
              detik / soal (5–600 · otomatis kunci & lanjut)
            </span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
