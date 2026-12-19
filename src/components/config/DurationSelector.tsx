import { AnimatePresence, motion } from 'framer-motion';
import { Clock } from 'lucide-react';
import { DURATION_PRESETS } from '../../constants/presets';
import type { DurationMode } from '../../types/quiz';
import { SegmentedControl } from '../ui/SegmentedControl';

interface DurationSelectorProps {
  mode: DurationMode;
  minutes: number | null;
  onChange: (mode: DurationMode, minutes: number | null) => void;
}

const MODE_OPTIONS = [
  { value: 'unlimited' as const, label: 'Tak Terbatas' },
  { value: 'preset' as const, label: 'Opsi Durasi' },
  { value: 'custom' as const, label: 'Kustom' },
];

export function DurationSelector({ mode, minutes, onChange }: DurationSelectorProps) {
  const handleModeChange = (nextMode: DurationMode) => {
    if (nextMode === 'unlimited') {
      onChange('unlimited', null);
    } else if (nextMode === 'preset') {
      const currentValid =
        minutes !== null && (DURATION_PRESETS as readonly number[]).includes(minutes);
      onChange('preset', currentValid ? minutes : 15);
    } else {
      onChange('custom', minutes && minutes > 0 ? minutes : 25);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <Clock className="h-4 w-4 text-zinc-400" />
          <span className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
            Durasi Pengerjaan
          </span>
        </div>
        <SegmentedControl
          options={MODE_OPTIONS}
          value={mode}
          onChange={handleModeChange}
          layoutId="duration-mode-pill"
          size="sm"
        />
      </div>

      <AnimatePresence mode="wait" initial={false}>
        {mode === 'preset' && (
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
                  onClick={() => onChange('preset', preset)}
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

        {mode === 'custom' && (
          <motion.div
            key="custom-duration"
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16 }}
            className="flex items-center gap-2.5"
          >
            <input
              type="number"
              min={1}
              max={300}
              value={minutes ?? ''}
              onChange={(e) => {
                const raw = parseInt(e.target.value, 10);
                if (Number.isNaN(raw)) {
                  onChange('custom', null);
                } else {
                  onChange('custom', Math.min(300, Math.max(1, raw)));
                }
              }}
              placeholder="25"
              aria-label="Durasi kustom dalam menit"
              className="w-28 rounded-xl border border-zinc-200 bg-zinc-50/70 px-3.5 py-2 font-mono text-sm text-zinc-950 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
            />
            <span className="text-xs text-zinc-500 dark:text-zinc-400">
              menit (1–300 · otomatis submit saat waktu habis)
            </span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
