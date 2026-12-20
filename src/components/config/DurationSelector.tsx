import { AnimatePresence, motion } from 'framer-motion';
import { Clock, Infinity as InfinityIcon, Info, Timer, Zap } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  DURATION_PRESETS,
  PER_QUESTION_SECOND_PRESETS,
  formatPerQuestionSeconds,
} from '../../constants/presets';
import type { DurationMode, DurationScope, NavigationMode } from '../../types/quiz';
import { SegmentedControl } from '../ui/SegmentedControl';

interface DurationSelectorProps {
  navigationMode: NavigationMode;
  scope: DurationScope;
  mode: DurationMode;
  minutes: number | null;
  perQuestionSeconds: number | null;
  onChange: (patch: {
    navigationMode?: NavigationMode;
    durationScope?: DurationScope;
    durationMode?: DurationMode;
    durationMinutes?: number | null;
    perQuestionSeconds?: number | null;
  }) => void;
}

type TempoChoice = 'unlimited' | 'total' | 'per_question';

const TEMPO_OPTIONS: readonly { value: TempoChoice; label: string }[] = [
  { value: 'unlimited', label: 'Tanpa Batas' },
  { value: 'total', label: 'Total Kuis' },
  { value: 'per_question', label: 'Per Soal' },
];

const SUB_MODE_OPTIONS = [
  { value: 'preset' as const, label: 'Preset' },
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
  const isPerQuestion = navigationMode === 'sequential' && scope === 'per_question';
  const activeTempo: TempoChoice = isPerQuestion
    ? 'per_question'
    : mode === 'unlimited'
      ? 'unlimited'
      : 'total';

  const subMode: 'preset' | 'custom' = mode === 'custom' ? 'custom' : 'preset';

  const [minutesDraft, setMinutesDraft] = useState(minutes !== null ? String(minutes) : '');
  const [secondsDraft, setSecondsDraft] = useState(
    perQuestionSeconds !== null ? String(perQuestionSeconds) : ''
  );
  const [autoSeqNotice, setAutoSeqNotice] = useState(false);

  // Sync draft when prop changes externally (e.g. Quick Presets or Reset)
  useEffect(() => {
    if (minutes !== null) {
      setMinutesDraft(String(minutes));
    }
  }, [minutes]);

  useEffect(() => {
    if (perQuestionSeconds !== null) {
      setSecondsDraft(String(perQuestionSeconds));
    }
  }, [perQuestionSeconds]);

  // Clear auto-sequential notice when leaving per_question
  useEffect(() => {
    if (!isPerQuestion && autoSeqNotice) {
      setAutoSeqNotice(false);
    }
  }, [isPerQuestion, autoSeqNotice]);

  const handleTempoChange = (next: TempoChoice) => {
    if (next === 'unlimited') {
      setAutoSeqNotice(false);
      onChange({
        durationScope: 'total',
        durationMode: 'unlimited',
        durationMinutes: null,
      });
      return;
    }

    if (next === 'total') {
      setAutoSeqNotice(false);
      const nextMinutes = minutes && minutes >= 1 ? Math.min(300, minutes) : 15;
      const isPreset = (DURATION_PRESETS as readonly number[]).includes(nextMinutes);
      setMinutesDraft(String(nextMinutes));
      onChange({
        durationScope: 'total',
        durationMode: isPreset ? 'preset' : 'custom',
        durationMinutes: nextMinutes,
      });
      return;
    }

    // Per soal requires sequential navigation — auto-switch transparently with clear notice
    const switchedFromFree = navigationMode !== 'sequential';
    setAutoSeqNotice(switchedFromFree);
    const nextSeconds =
      perQuestionSeconds && perQuestionSeconds >= 5 ? Math.min(600, perQuestionSeconds) : 45;
    const isPreset = (PER_QUESTION_SECOND_PRESETS as readonly number[]).includes(nextSeconds);
    setSecondsDraft(String(nextSeconds));
    onChange({
      navigationMode: 'sequential',
      durationScope: 'per_question',
      durationMode: isPreset ? 'preset' : 'custom',
      perQuestionSeconds: nextSeconds,
    });
  };

  const handleTotalSubModeChange = (nextSub: 'preset' | 'custom') => {
    if (nextSub === 'preset') {
      const validPreset =
        minutes !== null && (DURATION_PRESETS as readonly number[]).includes(minutes)
          ? minutes
          : 15;
      setMinutesDraft(String(validPreset));
      onChange({
        durationScope: 'total',
        durationMode: 'preset',
        durationMinutes: validPreset,
      });
    } else {
      const nextVal = minutes && minutes >= 1 ? Math.min(300, minutes) : 25;
      setMinutesDraft(String(nextVal));
      onChange({
        durationScope: 'total',
        durationMode: 'custom',
        durationMinutes: nextVal,
      });
    }
  };

  const handlePerQSubModeChange = (nextSub: 'preset' | 'custom') => {
    if (nextSub === 'preset') {
      const validPreset =
        perQuestionSeconds !== null &&
        (PER_QUESTION_SECOND_PRESETS as readonly number[]).includes(perQuestionSeconds)
          ? perQuestionSeconds
          : 45;
      setSecondsDraft(String(validPreset));
      onChange({
        durationScope: 'per_question',
        durationMode: 'preset',
        perQuestionSeconds: validPreset,
      });
    } else {
      const nextVal =
        perQuestionSeconds && perQuestionSeconds >= 5 ? Math.min(600, perQuestionSeconds) : 45;
      setSecondsDraft(String(nextVal));
      onChange({
        durationScope: 'per_question',
        durationMode: 'custom',
        perQuestionSeconds: nextVal,
      });
    }
  };

  const parsedMinutes = parseInt(minutesDraft, 10);
  const minutesError =
    activeTempo === 'total' && subMode === 'custom'
      ? minutesDraft === ''
        ? 'Masukkan durasi antara 1–300 menit.'
        : Number.isNaN(parsedMinutes) || parsedMinutes < 1
          ? 'Minimal 1 menit.'
          : parsedMinutes > 300
            ? 'Maksimal 300 menit.'
            : null
      : null;

  const parsedSeconds = parseInt(secondsDraft, 10);
  const secondsError =
    activeTempo === 'per_question' && subMode === 'custom'
      ? secondsDraft === ''
        ? 'Masukkan durasi antara 5–600 detik.'
        : Number.isNaN(parsedSeconds) || parsedSeconds < 5
          ? 'Minimal 5 detik per soal.'
          : parsedSeconds > 600
            ? 'Maksimal 600 detik per soal.'
            : null
      : null;

  return (
    <div className="space-y-3">
      {/* Header + 3-Way Tempo Control (Stacks cleanly on mobile — zero horizontal overflow) */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2.5">
          <div
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl transition-colors ${
              activeTempo === 'per_question'
                ? 'bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300'
                : activeTempo === 'total'
                  ? 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300'
                  : 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300'
            }`}
          >
            {activeTempo === 'per_question' ? (
              <Zap className="h-4 w-4" />
            ) : activeTempo === 'total' ? (
              <Timer className="h-4 w-4" />
            ) : (
              <Clock className="h-4 w-4" />
            )}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-display text-sm font-bold text-zinc-950 dark:text-zinc-50">
                Durasi Pengerjaan
              </span>
              {activeTempo === 'per_question' && (
                <span className="rounded-md bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700 ring-1 ring-amber-200/80 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-500/30">
                  Sekuensial
                </span>
              )}
            </div>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
              {activeTempo === 'unlimited'
                ? 'Ritme santai tanpa hitung mundur'
                : activeTempo === 'total'
                  ? 'Satu timer untuk keseluruhan sesi kuis'
                  : 'Timer ketat untuk setiap nomor soal'}
            </p>
          </div>
        </div>

        <div className="w-full shrink-0 sm:w-auto">
          <SegmentedControl
            options={TEMPO_OPTIONS}
            value={activeTempo}
            onChange={handleTempoChange}
            layoutId="duration-tempo-pill"
            size="sm"
            fullWidthMobile
            ariaLabel="Pilih jenis batas waktu kuis"
          />
        </div>
      </div>

      {/* Transparent feedback if Per Soal automatically switched navigation to Sequential */}
      <AnimatePresence initial={false}>
        {autoSeqNotice && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            role="status"
            aria-live="polite"
            className="flex items-center gap-2 rounded-xl border border-amber-200/80 bg-amber-50/70 px-3 py-2 text-xs text-amber-800 dark:border-amber-500/25 dark:bg-amber-500/10 dark:text-amber-300"
          >
            <Info className="h-3.5 w-3.5 shrink-0" />
            <span>Alur pengerjaan otomatis disesuaikan ke Sekuensial untuk mendukung timer per soal.</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Dynamic Panel for Active Tempo */}
      <AnimatePresence mode="wait" initial={false}>
        {activeTempo === 'unlimited' && (
          <motion.div
            key="tempo-unlimited"
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16 }}
            className="flex items-center gap-2 rounded-2xl border border-dashed border-zinc-200/90 bg-zinc-50/70 px-3.5 py-2.5 text-xs text-zinc-500 dark:border-zinc-800 dark:bg-zinc-950/60 dark:text-zinc-400"
          >
            <InfinityIcon className="h-4 w-4 shrink-0 text-indigo-500" />
            <span>Waktu pengerjaan dicatat sebagai stopwatch tanpa auto-submit.</span>
          </motion.div>
        )}

        {activeTempo === 'total' && (
          <motion.div
            key="tempo-total"
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16 }}
            className="space-y-3 rounded-2xl border border-zinc-200/80 bg-zinc-50/75 p-3 dark:border-zinc-800 dark:bg-zinc-950/60"
          >
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <span className="text-xs font-medium text-zinc-600 dark:text-zinc-300">
                Batas waktu total kuis
              </span>
              <div className="w-full shrink-0 sm:w-auto">
                <SegmentedControl
                  options={SUB_MODE_OPTIONS}
                  value={subMode}
                  onChange={handleTotalSubModeChange}
                  layoutId="total-duration-submode"
                  size="sm"
                  fullWidthMobile
                  ariaLabel="Pilih preset atau kustom durasi total"
                />
              </div>
            </div>

            {subMode === 'preset' ? (
              <div className="flex flex-wrap gap-1.5">
                {DURATION_PRESETS.map((preset) => {
                  const selected = minutes === preset;
                  return (
                    <button
                      key={preset}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => {
                        setMinutesDraft(String(preset));
                        onChange({
                          durationScope: 'total',
                          durationMode: 'preset',
                          durationMinutes: preset,
                        });
                      }}
                      className={`tactile-key min-h-[36px] rounded-xl border px-3 py-1.5 font-mono text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-1 dark:focus-visible:ring-offset-zinc-950 ${
                        selected
                          ? 'border-indigo-600 border-b-indigo-800 bg-indigo-600 text-white shadow-xs dark:border-indigo-400 dark:border-b-indigo-700 dark:bg-indigo-500'
                          : 'border-zinc-200 border-b-zinc-300 bg-white text-zinc-700 hover:border-zinc-300 hover:text-zinc-950 dark:border-zinc-800 dark:border-b-zinc-950 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:border-zinc-700 dark:hover:text-zinc-100'
                      }`}
                    >
                      {preset} mnt
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2.5">
                  <input
                    type="text"
                    inputMode="numeric"
                    value={minutesDraft}
                    onChange={(e) => {
                      const raw = e.target.value.replace(/[^\d]/g, '').slice(0, 4);
                      setMinutesDraft(raw);
                      if (raw === '') {
                        onChange({
                          durationScope: 'total',
                          durationMode: 'custom',
                          durationMinutes: null,
                        });
                        return;
                      }
                      const parsed = parseInt(raw, 10);
                      if (!Number.isNaN(parsed) && parsed >= 1 && parsed <= 300) {
                        onChange({
                          durationScope: 'total',
                          durationMode: 'custom',
                          durationMinutes: parsed,
                        });
                      } else {
                        onChange({
                          durationScope: 'total',
                          durationMode: 'custom',
                          durationMinutes: null,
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
                    aria-invalid={Boolean(minutesError)}
                    className={`h-[40px] w-24 rounded-xl border bg-white px-3.5 font-mono text-sm font-semibold text-zinc-950 focus:outline-none focus:ring-4 dark:bg-zinc-900 dark:text-zinc-100 ${
                      minutesError
                        ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/15'
                        : 'border-zinc-200 focus:border-indigo-500 focus:ring-indigo-500/15 dark:border-zinc-700'
                    }`}
                  />
                  <span className="text-xs text-zinc-500 dark:text-zinc-400">
                    menit (1–300 · auto-submit saat waktu habis)
                  </span>
                </div>
                {minutesError && (
                  <p role="alert" className="text-xs font-medium text-rose-600 dark:text-rose-400">
                    {minutesError}
                  </p>
                )}
              </div>
            )}
          </motion.div>
        )}

        {activeTempo === 'per_question' && (
          <motion.div
            key="tempo-per-question"
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16 }}
            className="space-y-3 rounded-2xl border border-amber-200/75 bg-amber-50/40 p-3 dark:border-amber-500/25 dark:bg-amber-500/5"
          >
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                Batas waktu per nomor soal
              </span>
              <div className="w-full shrink-0 sm:w-auto">
                <SegmentedControl
                  options={SUB_MODE_OPTIONS}
                  value={subMode}
                  onChange={handlePerQSubModeChange}
                  layoutId="per-question-submode"
                  size="sm"
                  fullWidthMobile
                  ariaLabel="Pilih preset atau kustom durasi per soal"
                />
              </div>
            </div>

            {subMode === 'preset' ? (
              <div className="space-y-2">
                <div className="flex flex-wrap gap-1.5">
                  {PER_QUESTION_SECOND_PRESETS.map((sec) => {
                    const selected = perQuestionSeconds === sec;
                    return (
                      <button
                        key={sec}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => {
                          setSecondsDraft(String(sec));
                          onChange({
                            durationScope: 'per_question',
                            durationMode: 'preset',
                            perQuestionSeconds: sec,
                          });
                        }}
                        className={`tactile-key min-h-[36px] rounded-xl border px-3 py-1.5 font-mono text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-1 dark:focus-visible:ring-offset-zinc-950 ${
                          selected
                            ? 'border-indigo-600 border-b-indigo-800 bg-indigo-600 text-white shadow-xs dark:border-indigo-400 dark:border-b-indigo-700 dark:bg-indigo-500'
                            : 'border-zinc-200 border-b-zinc-300 bg-white text-zinc-700 hover:border-zinc-300 hover:text-zinc-950 dark:border-zinc-800 dark:border-b-zinc-950 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:border-zinc-700 dark:hover:text-zinc-100'
                        }`}
                      >
                        {formatPerQuestionSeconds(sec)}
                      </button>
                    );
                  })}
                </div>
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                  Saat waktu satu soal habis, jawaban terkunci otomatis dan langsung lanjut ke nomor berikutnya.
                </p>
              </div>
            ) : (
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2.5">
                  <input
                    type="text"
                    inputMode="numeric"
                    value={secondsDraft}
                    onChange={(e) => {
                      const raw = e.target.value.replace(/[^\d]/g, '').slice(0, 4);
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
                      if (!Number.isNaN(parsed) && parsed >= 5 && parsed <= 600) {
                        onChange({
                          durationScope: 'per_question',
                          durationMode: 'custom',
                          perQuestionSeconds: parsed,
                        });
                      } else {
                        onChange({
                          durationScope: 'per_question',
                          durationMode: 'custom',
                          perQuestionSeconds: null,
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
                    aria-invalid={Boolean(secondsError)}
                    className={`h-[40px] w-24 rounded-xl border bg-white px-3.5 font-mono text-sm font-semibold text-zinc-950 focus:outline-none focus:ring-4 dark:bg-zinc-900 dark:text-zinc-100 ${
                      secondsError
                        ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/15'
                        : 'border-zinc-200 focus:border-indigo-500 focus:ring-indigo-500/15 dark:border-zinc-700'
                    }`}
                  />
                  <span className="text-xs text-zinc-500 dark:text-zinc-400">
                    detik / soal (5–600 · otomatis kunci & lanjut)
                  </span>
                </div>
                {secondsError && (
                  <p role="alert" className="text-xs font-medium text-rose-600 dark:text-rose-400">
                    {secondsError}
                  </p>
                )}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
