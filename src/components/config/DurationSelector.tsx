import { AnimatePresence, motion } from 'framer-motion';
import {
  Clock,
  Infinity as InfinityIcon,
  Info,
  RotateCcw,
  Sparkles,
  Timer,
  Zap,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { SPRING_BOUNCY, SPRING_SNAPPY } from '../../constants/motion';
import {
  MAX_PER_QUESTION_SECONDS,
  MAX_TOTAL_DURATION_MINUTES,
  MIN_PER_QUESTION_SECONDS,
  MIN_TOTAL_DURATION_MINUTES,
  formatPerQuestionSeconds,
  formatTotalMinutesHuman,
  getQuizTypeMeta,
  getSmartPerQuestionSeconds,
  getSmartTotalDurationMinutes,
} from '../../constants/presets';
import type {
  DurationMode,
  DurationScope,
  NavigationMode,
  QuizType,
} from '../../types/quiz';
import { SegmentedControl } from '../ui/SegmentedControl';

interface DurationSelectorProps {
  quizType: QuizType;
  questionCount: number;
  navigationMode: NavigationMode;
  scope: DurationScope;
  mode: DurationMode;
  minutes: number | null;
  perQuestionSeconds: number | null;
  isAutoSynced: boolean;
  onResetAutoDuration: () => void;
  onChange: (
    patch: {
      navigationMode?: NavigationMode;
      durationScope?: DurationScope;
      durationMode?: DurationMode;
      durationMinutes?: number | null;
      perQuestionSeconds?: number | null;
    },
    options?: { manual?: boolean }
  ) => void;
}

const SCOPE_OPTIONS: readonly { value: DurationScope; label: string }[] = [
  { value: 'total', label: 'Total Kuis' },
  { value: 'per_question', label: 'Per Soal' },
];

function formatSecondsAsClock(sec: number): string {
  const safe = Math.max(0, Math.round(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

/**
 * Parses either plain seconds ("90", "600") or mm:ss ("1:30", "10:00") into seconds.
 */
function parsePerQuestionInput(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  if (trimmed.includes(':')) {
    const parts = trimmed.split(':');
    if (parts.length !== 2) return null;
    const mins = parseInt(parts[0] || '0', 10);
    const secs = parseInt(parts[1] || '0', 10);
    if (Number.isNaN(mins) || Number.isNaN(secs) || mins < 0 || secs < 0 || secs >= 60) {
      return null;
    }
    return mins * 60 + secs;
  }

  const digits = parseInt(trimmed, 10);
  if (Number.isNaN(digits)) return null;
  return digits;
}

function getPaceAssessment(actualSecPerQ: number, smartSecPerQ: number) {
  const ratio = actualSecPerQ / Math.max(1, smartSecPerQ);
  if (ratio >= 1.35) {
    return {
      label: 'Sangat Lega',
      barClass: 'bg-emerald-500 dark:bg-emerald-400',
      badgeClass: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
      pct: Math.min(100, Math.round(28 + Math.min(ratio - 1.35, 1) * 18)),
    };
  }
  if (ratio >= 0.85) {
    return {
      label: 'Ideal & Seimbang',
      barClass: 'bg-indigo-500 dark:bg-indigo-400',
      badgeClass: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300',
      pct: 58,
    };
  }
  if (ratio >= 0.55) {
    return {
      label: 'Cepat & Menantang',
      barClass: 'bg-amber-500 dark:bg-amber-400',
      badgeClass: 'bg-amber-50 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300',
      pct: 78,
    };
  }
  return {
    label: 'Sangat Ketat',
    barClass: 'bg-rose-500 dark:bg-rose-400',
    badgeClass: 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300',
    pct: 94,
  };
}

export function DurationSelector({
  quizType,
  questionCount,
  navigationMode,
  scope,
  mode,
  minutes,
  perQuestionSeconds,
  isAutoSynced,
  onResetAutoDuration,
  onChange,
}: DurationSelectorProps) {
  const isUnlimited = mode === 'unlimited';
  const activeScope: DurationScope =
    !isUnlimited && navigationMode === 'sequential' && scope === 'per_question'
      ? 'per_question'
      : 'total';

  const smartPerQ = getSmartPerQuestionSeconds(quizType);
  const smartTotalMin = getSmartTotalDurationMinutes(quizType, questionCount);
  const typeMeta = getQuizTypeMeta(quizType);

  const effectiveMinutes = minutes ?? smartTotalMin;
  const effectiveSeconds = perQuestionSeconds ?? smartPerQ;

  const [minutesDraft, setMinutesDraft] = useState(String(effectiveMinutes));
  const [secondsDraft, setSecondsDraft] = useState(formatSecondsAsClock(effectiveSeconds));
  const [isEditingSeconds, setIsEditingSeconds] = useState(false);
  const [autoSeqNotice, setAutoSeqNotice] = useState(false);
  const [pulseState, setPulseState] = useState<{ key: number; dir: number }>({ key: 0, dir: 1 });

  // Keep drafts synchronized when updated via smart defaults, steppers, or reset
  useEffect(() => {
    if (minutes !== null) {
      setMinutesDraft(String(minutes));
    }
  }, [minutes]);

  useEffect(() => {
    if (!isEditingSeconds && perQuestionSeconds !== null) {
      setSecondsDraft(formatSecondsAsClock(perQuestionSeconds));
    }
  }, [perQuestionSeconds, isEditingSeconds]);

  useEffect(() => {
    if ((isUnlimited || activeScope !== 'per_question') && autoSeqNotice) {
      setAutoSeqNotice(false);
    }
  }, [isUnlimited, activeScope, autoSeqNotice]);

  const triggerPulse = (dir: number = 1) =>
    setPulseState((prev) => ({ key: prev.key + 1, dir }));

  const handleToggleUnlimited = (checked: boolean) => {
    if (checked) {
      setAutoSeqNotice(false);
      onChange(
        {
          durationScope: 'total',
          durationMode: 'unlimited',
          durationMinutes: null,
          perQuestionSeconds: null,
        },
        { manual: false }
      );
      return;
    }

    // Turning OFF "Tanpa batas" activates Total Kuis with the smart automatic default!
    setAutoSeqNotice(false);
    setMinutesDraft(String(smartTotalMin));
    triggerPulse();
    onChange(
      {
        durationScope: 'total',
        durationMode: 'custom',
        durationMinutes: smartTotalMin,
        perQuestionSeconds: null,
      },
      { manual: false }
    );
  };

  const handleScopeChange = (nextScope: DurationScope) => {
    if (nextScope === 'total') {
      setAutoSeqNotice(false);
      const nextMin = isAutoSynced || !minutes ? smartTotalMin : minutes;
      setMinutesDraft(String(nextMin));
      triggerPulse();
      onChange(
        {
          durationScope: 'total',
          durationMode: 'custom',
          durationMinutes: nextMin,
        },
        { manual: !isAutoSynced }
      );
      return;
    }

    // Per Soal requires Sequential navigation
    const switchedFromFree = navigationMode !== 'sequential';
    setAutoSeqNotice(switchedFromFree);
    const nextSec = isAutoSynced || !perQuestionSeconds ? smartPerQ : perQuestionSeconds;
    setSecondsDraft(formatSecondsAsClock(nextSec));
    triggerPulse();
    onChange(
      {
        navigationMode: 'sequential',
        durationScope: 'per_question',
        durationMode: 'custom',
        perQuestionSeconds: nextSec,
      },
      { manual: !isAutoSynced }
    );
  };

  const handleAdjustTotalMinutes = (delta: number) => {
    const base = minutes ?? smartTotalMin;
    const next = Math.min(
      MAX_TOTAL_DURATION_MINUTES,
      Math.max(MIN_TOTAL_DURATION_MINUTES, base + delta)
    );
    setMinutesDraft(String(next));
    triggerPulse(delta >= 0 ? 1 : -1);
    onChange(
      {
        durationScope: 'total',
        durationMode: 'custom',
        durationMinutes: next,
      },
      { manual: true }
    );
  };

  const handleAdjustPerQuestionSeconds = (delta: number) => {
    const base = perQuestionSeconds ?? smartPerQ;
    const next = Math.min(
      MAX_PER_QUESTION_SECONDS,
      Math.max(MIN_PER_QUESTION_SECONDS, base + delta)
    );
    setIsEditingSeconds(false);
    setSecondsDraft(formatSecondsAsClock(next));
    triggerPulse(delta >= 0 ? 1 : -1);
    onChange(
      {
        navigationMode: 'sequential',
        durationScope: 'per_question',
        durationMode: 'custom',
        perQuestionSeconds: next,
      },
      { manual: true }
    );
  };

  const parsedMinutes = parseInt(minutesDraft, 10);
  const minutesError =
    !isUnlimited && activeScope === 'total'
      ? minutesDraft === ''
        ? `Masukkan durasi ${MIN_TOTAL_DURATION_MINUTES}–${MAX_TOTAL_DURATION_MINUTES} menit.`
        : Number.isNaN(parsedMinutes) || parsedMinutes < MIN_TOTAL_DURATION_MINUTES
          ? `Minimal ${MIN_TOTAL_DURATION_MINUTES} menit.`
          : parsedMinutes > MAX_TOTAL_DURATION_MINUTES
            ? `Maksimal ${MAX_TOTAL_DURATION_MINUTES} menit.`
            : null
      : null;

  const parsedSeconds = parsePerQuestionInput(secondsDraft);
  const secondsError =
    !isUnlimited && activeScope === 'per_question'
      ? secondsDraft.trim() === ''
        ? `Masukkan durasi ${MIN_PER_QUESTION_SECONDS}–${MAX_PER_QUESTION_SECONDS} detik.`
        : parsedSeconds === null || parsedSeconds < MIN_PER_QUESTION_SECONDS
          ? `Minimal ${MIN_PER_QUESTION_SECONDS} detik (gunakan angka detik atau m:dd).`
          : parsedSeconds > MAX_PER_QUESTION_SECONDS
            ? `Maksimal ${MAX_PER_QUESTION_SECONDS} detik (30 menit).`
            : null
      : null;

  const currentSecPerQ =
    activeScope === 'per_question'
      ? effectiveSeconds
      : Math.round((effectiveMinutes * 60) / Math.max(1, questionCount));

  const pace = getPaceAssessment(currentSecPerQ, smartPerQ);

  const matchesSmartDefault =
    activeScope === 'total'
      ? minutes === smartTotalMin
      : perQuestionSeconds === smartPerQ;

  return (
    <div className="space-y-4">
      {/* Header Row + Interactive "Tanpa Batas" Checkbox */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl transition-colors ${
              isUnlimited
                ? 'bg-white text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300'
                : activeScope === 'per_question'
                  ? 'bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300'
                  : 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300'
            }`}
          >
            <AnimatePresence mode="wait" initial={false}>
              {isUnlimited ? (
                <motion.span
                  key="dur-clock"
                  initial={{ scale: 0.7, rotate: -12, opacity: 0 }}
                  animate={{ scale: 1, rotate: 0, opacity: 1 }}
                  exit={{ scale: 0.7, opacity: 0 }}
                  transition={SPRING_SNAPPY}
                >
                  <Clock className="h-4.5 w-4.5" />
                </motion.span>
              ) : activeScope === 'per_question' ? (
                <motion.span
                  key="dur-zap"
                  initial={{ scale: 0.7, rotate: -14, opacity: 0 }}
                  animate={{ scale: 1, rotate: 0, opacity: 1 }}
                  exit={{ scale: 0.7, opacity: 0 }}
                  transition={SPRING_SNAPPY}
                >
                  <Zap className="h-4.5 w-4.5" />
                </motion.span>
              ) : (
                <motion.span
                  key="dur-timer"
                  initial={{ scale: 0.7, rotate: 12, opacity: 0 }}
                  animate={{ scale: 1, rotate: 0, opacity: 1 }}
                  exit={{ scale: 0.7, opacity: 0 }}
                  transition={SPRING_SNAPPY}
                >
                  <Timer className="h-4.5 w-4.5" />
                </motion.span>
              )}
            </AnimatePresence>
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-1.5">
              <h2 className="font-display text-sm font-bold text-zinc-950 sm:text-[15px] dark:text-zinc-50">
                Durasi Pengerjaan
              </h2>
              {!isUnlimited && activeScope === 'per_question' && (
                <span className="rounded-md bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">
                  Sekuensial
                </span>
              )}
            </div>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
              {isUnlimited
                ? `Bebas waktu · Rekomendasi ${typeMeta.shortLabel}: ${formatPerQuestionSeconds(smartPerQ)}/soal`
                : activeScope === 'total'
                  ? 'Satu timer hitung mundur untuk seluruh kuis'
                  : 'Timer ketat untuk setiap nomor pertanyaan'}
            </p>
          </div>
        </div>

        {/* Custom Animated Checkbox for "Tanpa Batas" */}
        <label className="surface-control group inline-flex cursor-pointer select-none items-center gap-2.5 rounded-2xl px-3.5 py-2 transition-colors hover:bg-zinc-200/70 dark:hover:bg-zinc-800">
          <span className="relative flex h-5 w-5 items-center justify-center">
            <input
              type="checkbox"
              checked={isUnlimited}
              onChange={(e) => handleToggleUnlimited(e.target.checked)}
              aria-label="Tanpa batas waktu"
              className="peer sr-only"
            />
            <span
              className={`flex h-5 w-5 items-center justify-center rounded-md border transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-indigo-500 peer-focus-visible:ring-offset-1 ${
                isUnlimited
                  ? 'border-indigo-600 bg-indigo-600 dark:border-indigo-500 dark:bg-indigo-500'
                  : 'border-zinc-300 bg-white dark:border-zinc-600 dark:bg-zinc-900'
              }`}
            >
              <svg viewBox="0 0 14 14" className="h-3.5 w-3.5 text-white" fill="none">
                <motion.path
                  d="M2.75 7.25L5.75 10.25L11.25 4.25"
                  stroke="currentColor"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  initial={false}
                  animate={{
                    pathLength: isUnlimited ? 1 : 0,
                    opacity: isUnlimited ? 1 : 0,
                  }}
                  transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                />
              </svg>
            </span>
          </span>
          <span className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">
            Tanpa batas
          </span>
        </label>
      </div>

      {/* Transparent feedback if Per Soal automatically switched navigation to Sequential */}
      <AnimatePresence initial={false}>
        {autoSeqNotice && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            role="status"
            aria-live="polite"
            className="overflow-hidden"
          >
            <div className="flex items-center gap-2 rounded-2xl bg-amber-50/85 px-3.5 py-2.5 text-xs text-amber-800 dark:bg-amber-500/12 dark:text-amber-300">
              <Info className="h-3.5 w-3.5 shrink-0" />
              <span>
                Alur pengerjaan otomatis disesuaikan ke Sekuensial untuk mendukung timer per soal.
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Body: Calm Unlimited Strip OR Interactive Timed Stepper Panel */}
      <AnimatePresence mode="wait" initial={false}>
        {isUnlimited ? (
          <motion.div
            key="duration-unlimited"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={SPRING_SNAPPY}
            className="surface-control flex flex-wrap items-center justify-between gap-2 rounded-2xl px-4 py-3 text-xs text-zinc-500 dark:text-zinc-400"
          >
            <div className="flex items-center gap-2">
              <InfinityIcon className="h-4 w-4 shrink-0 text-indigo-500" />
              <span>Stopwatch aktif tanpa batas waktu & tanpa auto-submit.</span>
            </div>
            <span className="rounded-lg bg-indigo-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300">
              Est. ~{smartTotalMin} mnt
            </span>
          </motion.div>
        ) : (
          <motion.div
            key="duration-timed"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={SPRING_SNAPPY}
            className="space-y-3.5"
          >
            {/* Scope Switcher (Total Kuis vs Per Soal) + Smart Auto Indicator */}
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
              <SegmentedControl
                options={SCOPE_OPTIONS}
                value={activeScope}
                onChange={handleScopeChange}
                layoutId="duration-scope-pill"
                size="sm"
                fullWidthMobile
                ariaLabel="Pilih cakupan durasi kuis"
              />

              {matchesSmartDefault ? (
                <span className="inline-flex items-center gap-1.5 self-start rounded-xl bg-indigo-50 px-2.5 py-1.5 text-[11px] font-semibold text-indigo-700 sm:self-auto dark:bg-indigo-500/15 dark:text-indigo-300">
                  <Sparkles className="h-3 w-3 shrink-0" />
                  <span>
                    Otomatis · {formatPerQuestionSeconds(smartPerQ)}/soal
                  </span>
                </span>
              ) : (
                <motion.button
                  whileTap={{ scale: 0.96 }}
                  transition={SPRING_SNAPPY}
                  type="button"
                  onClick={() => {
                    triggerPulse();
                    onResetAutoDuration();
                  }}
                  className="surface-control inline-flex items-center gap-1.5 self-start rounded-xl px-2.5 py-1.5 text-[11px] font-semibold text-indigo-600 transition-colors hover:bg-indigo-50 sm:self-auto dark:text-indigo-300 dark:hover:bg-indigo-500/15"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>
                    Gunakan Otomatis (
                    {activeScope === 'total'
                      ? `${smartTotalMin} mnt`
                      : formatPerQuestionSeconds(smartPerQ)}
                    )
                  </span>
                </motion.button>
              )}
            </div>

            {/* Interactive Stepper Stage */}
            <AnimatePresence mode="wait" initial={false}>
              {activeScope === 'total' ? (
                <motion.div
                  key="stepper-total"
                  initial={{ opacity: 0, x: -12 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 12 }}
                  transition={SPRING_SNAPPY}
                  className="surface-control rounded-2xl p-3.5 sm:p-4"
                >
                  <div className="flex items-center justify-between gap-1.5 sm:gap-3">
                    {/* Decrement Buttons: -10m & -1m */}
                    <div className="flex items-center gap-1 sm:gap-1.5">
                      <motion.button
                        whileHover={{ scale: 1.04 }}
                        whileTap={{ scale: 0.92 }}
                        transition={SPRING_SNAPPY}
                        type="button"
                        disabled={effectiveMinutes <= MIN_TOTAL_DURATION_MINUTES}
                        onClick={() => handleAdjustTotalMinutes(-10)}
                        aria-label="Kurangi 10 menit"
                        className="flex h-11 min-w-[48px] items-center justify-center rounded-xl bg-[var(--bg-surface)] px-2 font-mono text-xs font-bold text-zinc-700 transition-colors hover:bg-zinc-200/80 hover:text-zinc-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:cursor-not-allowed disabled:opacity-35 sm:min-w-[56px] dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
                      >
                        -10m
                      </motion.button>
                      <motion.button
                        whileHover={{ scale: 1.04 }}
                        whileTap={{ scale: 0.92 }}
                        transition={SPRING_SNAPPY}
                        type="button"
                        disabled={effectiveMinutes <= MIN_TOTAL_DURATION_MINUTES}
                        onClick={() => handleAdjustTotalMinutes(-1)}
                        aria-label="Kurangi 1 menit"
                        className="flex h-11 min-w-[44px] items-center justify-center rounded-xl bg-[var(--bg-surface)] px-2 font-mono text-xs font-bold text-zinc-700 transition-colors hover:bg-zinc-200/80 hover:text-zinc-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:cursor-not-allowed disabled:opacity-35 sm:min-w-[50px] dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
                      >
                        -1m
                      </motion.button>
                    </div>

                    {/* Editable Center Output */}
                    <div className="flex min-w-0 flex-1 flex-col items-center">
                      <motion.div
                        key={`total-pop-${pulseState.key}`}
                        initial={{ scale: 0.93, y: pulseState.dir >= 0 ? -5 : 5 }}
                        animate={{ scale: 1, y: 0 }}
                        transition={SPRING_BOUNCY}
                        className="flex items-baseline justify-center gap-1"
                      >
                        <input
                          type="text"
                          inputMode="numeric"
                          value={minutesDraft}
                          onChange={(e) => {
                            const raw = e.target.value.replace(/[^\d]/g, '').slice(0, 3);
                            setMinutesDraft(raw);
                            if (raw === '') {
                              onChange(
                                {
                                  durationScope: 'total',
                                  durationMode: 'custom',
                                  durationMinutes: null,
                                },
                                { manual: true }
                              );
                              return;
                            }
                            const parsed = parseInt(raw, 10);
                            if (
                              !Number.isNaN(parsed) &&
                              parsed >= MIN_TOTAL_DURATION_MINUTES &&
                              parsed <= MAX_TOTAL_DURATION_MINUTES
                            ) {
                              onChange(
                                {
                                  durationScope: 'total',
                                  durationMode: 'custom',
                                  durationMinutes: parsed,
                                },
                                { manual: true }
                              );
                            } else {
                              onChange(
                                {
                                  durationScope: 'total',
                                  durationMode: 'custom',
                                  durationMinutes: null,
                                },
                                { manual: true }
                              );
                            }
                          }}
                          onBlur={() => {
                            const parsed = parseInt(minutesDraft, 10);
                            const clamped = Number.isNaN(parsed)
                              ? smartTotalMin
                              : Math.min(
                                  MAX_TOTAL_DURATION_MINUTES,
                                  Math.max(MIN_TOTAL_DURATION_MINUTES, parsed)
                                );
                            setMinutesDraft(String(clamped));
                            onChange(
                              {
                                durationScope: 'total',
                                durationMode: 'custom',
                                durationMinutes: clamped,
                              },
                              { manual: clamped !== smartTotalMin }
                            );
                          }}
                          aria-label="Durasi total kuis dalam menit"
                          aria-invalid={Boolean(minutesError)}
                          className={`w-20 rounded-xl bg-transparent py-0.5 text-center font-mono text-3xl font-extrabold tabular-nums tracking-tight text-zinc-950 transition-colors focus:bg-[var(--bg-surface)] focus:outline-none focus:ring-2 sm:w-24 sm:text-4xl dark:text-zinc-50 dark:focus:bg-zinc-900 ${
                            minutesError
                              ? 'text-rose-600 focus:ring-rose-500/40 dark:text-rose-400'
                              : 'focus:ring-indigo-500/35'
                          }`}
                        />
                        <span className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">
                          mnt
                        </span>
                      </motion.div>
                      <span className="mt-0.5 text-center font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                        {effectiveMinutes >= 60
                          ? `${formatTotalMinutesHuman(effectiveMinutes)} · `
                          : ''}
                        ≈ {formatPerQuestionSeconds(currentSecPerQ)}/soal
                      </span>
                    </div>

                    {/* Increment Buttons: +1m & +10m */}
                    <div className="flex items-center gap-1 sm:gap-1.5">
                      <motion.button
                        whileHover={{ scale: 1.04 }}
                        whileTap={{ scale: 0.92 }}
                        transition={SPRING_SNAPPY}
                        type="button"
                        disabled={effectiveMinutes >= MAX_TOTAL_DURATION_MINUTES}
                        onClick={() => handleAdjustTotalMinutes(1)}
                        aria-label="Tambah 1 menit"
                        className="flex h-11 min-w-[44px] items-center justify-center rounded-xl bg-indigo-50 px-2 font-mono text-xs font-bold text-indigo-700 transition-colors hover:bg-indigo-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:cursor-not-allowed disabled:opacity-35 sm:min-w-[50px] dark:bg-indigo-500/15 dark:text-indigo-300 dark:hover:bg-indigo-500/25"
                      >
                        +1m
                      </motion.button>
                      <motion.button
                        whileHover={{ scale: 1.04 }}
                        whileTap={{ scale: 0.92 }}
                        transition={SPRING_SNAPPY}
                        type="button"
                        disabled={effectiveMinutes >= MAX_TOTAL_DURATION_MINUTES}
                        onClick={() => handleAdjustTotalMinutes(10)}
                        aria-label="Tambah 10 menit"
                        className="flex h-11 min-w-[48px] items-center justify-center rounded-xl bg-indigo-50 px-2 font-mono text-xs font-bold text-indigo-700 transition-colors hover:bg-indigo-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:cursor-not-allowed disabled:opacity-35 sm:min-w-[56px] dark:bg-indigo-500/15 dark:text-indigo-300 dark:hover:bg-indigo-500/25"
                      >
                        +10m
                      </motion.button>
                    </div>
                  </div>

                  {minutesError && (
                    <p
                      role="alert"
                      className="mt-2 text-center text-xs font-medium text-rose-600 dark:text-rose-400"
                    >
                      {minutesError}
                    </p>
                  )}
                </motion.div>
              ) : (
                <motion.div
                  key="stepper-per-question"
                  initial={{ opacity: 0, x: 12 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -12 }}
                  transition={SPRING_SNAPPY}
                  className="surface-control rounded-2xl p-3.5 sm:p-4"
                >
                  <div className="flex items-center justify-between gap-1.5 sm:gap-3">
                    {/* Decrement Buttons: -2 mnt & -15 dtk */}
                    <div className="flex items-center gap-1 sm:gap-1.5">
                      <motion.button
                        whileHover={{ scale: 1.04 }}
                        whileTap={{ scale: 0.92 }}
                        transition={SPRING_SNAPPY}
                        type="button"
                        disabled={effectiveSeconds <= MIN_PER_QUESTION_SECONDS}
                        onClick={() => handleAdjustPerQuestionSeconds(-120)}
                        aria-label="Kurangi 2 menit per soal"
                        className="flex h-11 min-w-[48px] items-center justify-center rounded-xl bg-[var(--bg-surface)] px-2 font-mono text-xs font-bold text-zinc-700 transition-colors hover:bg-zinc-200/80 hover:text-zinc-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:cursor-not-allowed disabled:opacity-35 sm:min-w-[56px] dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
                      >
                        -2m
                      </motion.button>
                      <motion.button
                        whileHover={{ scale: 1.04 }}
                        whileTap={{ scale: 0.92 }}
                        transition={SPRING_SNAPPY}
                        type="button"
                        disabled={effectiveSeconds <= MIN_PER_QUESTION_SECONDS}
                        onClick={() => handleAdjustPerQuestionSeconds(-15)}
                        aria-label="Kurangi 15 detik per soal"
                        className="flex h-11 min-w-[46px] items-center justify-center rounded-xl bg-[var(--bg-surface)] px-2 font-mono text-xs font-bold text-zinc-700 transition-colors hover:bg-zinc-200/80 hover:text-zinc-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:cursor-not-allowed disabled:opacity-35 sm:min-w-[52px] dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
                      >
                        -15d
                      </motion.button>
                    </div>

                    {/* Editable Center Output (mm:ss or custom seconds) */}
                    <div className="flex min-w-0 flex-1 flex-col items-center">
                      <motion.div
                        key={`perq-pop-${pulseState.key}`}
                        initial={{ scale: 0.93, y: pulseState.dir >= 0 ? -5 : 5 }}
                        animate={{ scale: 1, y: 0 }}
                        transition={SPRING_BOUNCY}
                        className="flex items-baseline justify-center gap-1"
                      >
                        <input
                          type="text"
                          inputMode="text"
                          value={secondsDraft}
                          onFocus={(e) => {
                            setIsEditingSeconds(true);
                            e.currentTarget.select();
                          }}
                          onChange={(e) => {
                            const raw = e.target.value.replace(/[^\d:]/g, '').slice(0, 6);
                            setSecondsDraft(raw);
                            const parsed = parsePerQuestionInput(raw);
                            if (
                              parsed !== null &&
                              parsed >= MIN_PER_QUESTION_SECONDS &&
                              parsed <= MAX_PER_QUESTION_SECONDS
                            ) {
                              onChange(
                                {
                                  navigationMode: 'sequential',
                                  durationScope: 'per_question',
                                  durationMode: 'custom',
                                  perQuestionSeconds: parsed,
                                },
                                { manual: true }
                              );
                            } else {
                              onChange(
                                {
                                  navigationMode: 'sequential',
                                  durationScope: 'per_question',
                                  durationMode: 'custom',
                                  perQuestionSeconds: null,
                                },
                                { manual: true }
                              );
                            }
                          }}
                          onBlur={() => {
                            setIsEditingSeconds(false);
                            const parsed = parsePerQuestionInput(secondsDraft);
                            const clamped =
                              parsed === null
                                ? smartPerQ
                                : Math.min(
                                    MAX_PER_QUESTION_SECONDS,
                                    Math.max(MIN_PER_QUESTION_SECONDS, parsed)
                                  );
                            setSecondsDraft(formatSecondsAsClock(clamped));
                            onChange(
                              {
                                navigationMode: 'sequential',
                                durationScope: 'per_question',
                                durationMode: 'custom',
                                perQuestionSeconds: clamped,
                              },
                              { manual: clamped !== smartPerQ }
                            );
                          }}
                          aria-label="Durasi per soal kustom (detik atau menit:detik)"
                          aria-invalid={Boolean(secondsError)}
                          className={`w-28 rounded-xl bg-transparent py-0.5 text-center font-mono text-3xl font-extrabold tabular-nums tracking-tight text-zinc-950 transition-colors focus:bg-[var(--bg-surface)] focus:outline-none focus:ring-2 sm:w-32 sm:text-4xl dark:text-zinc-50 dark:focus:bg-zinc-900 ${
                            secondsError
                              ? 'text-rose-600 focus:ring-rose-500/40 dark:text-rose-400'
                              : 'focus:ring-indigo-500/35'
                          }`}
                        />
                      </motion.div>
                      <span className="mt-0.5 text-center font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                        {formatPerQuestionSeconds(effectiveSeconds)}/soal · Total maks ~
                        {Math.max(1, Math.ceil((effectiveSeconds * questionCount) / 60))} mnt
                      </span>
                    </div>

                    {/* Increment Buttons: +15 dtk & +2 mnt */}
                    <div className="flex items-center gap-1 sm:gap-1.5">
                      <motion.button
                        whileHover={{ scale: 1.04 }}
                        whileTap={{ scale: 0.92 }}
                        transition={SPRING_SNAPPY}
                        type="button"
                        disabled={effectiveSeconds >= MAX_PER_QUESTION_SECONDS}
                        onClick={() => handleAdjustPerQuestionSeconds(15)}
                        aria-label="Tambah 15 detik per soal"
                        className="flex h-11 min-w-[46px] items-center justify-center rounded-xl bg-amber-50 px-2 font-mono text-xs font-bold text-amber-800 transition-colors hover:bg-amber-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 disabled:cursor-not-allowed disabled:opacity-35 sm:min-w-[52px] dark:bg-amber-500/15 dark:text-amber-300 dark:hover:bg-amber-500/25"
                      >
                        +15d
                      </motion.button>
                      <motion.button
                        whileHover={{ scale: 1.04 }}
                        whileTap={{ scale: 0.92 }}
                        transition={SPRING_SNAPPY}
                        type="button"
                        disabled={effectiveSeconds >= MAX_PER_QUESTION_SECONDS}
                        onClick={() => handleAdjustPerQuestionSeconds(120)}
                        aria-label="Tambah 2 menit per soal"
                        className="flex h-11 min-w-[48px] items-center justify-center rounded-xl bg-amber-50 px-2 font-mono text-xs font-bold text-amber-800 transition-colors hover:bg-amber-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 disabled:cursor-not-allowed disabled:opacity-35 sm:min-w-[56px] dark:bg-amber-500/15 dark:text-amber-300 dark:hover:bg-amber-500/25"
                      >
                        +2m
                      </motion.button>
                    </div>
                  </div>

                  {secondsError && (
                    <p
                      role="alert"
                      className="mt-2 text-center text-xs font-medium text-rose-600 dark:text-rose-400"
                    >
                      {secondsError}
                    </p>
                  )}
                </motion.div>
              )}
            </AnimatePresence>

            {/* Live Interactive Pace Gauge */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-zinc-500 dark:text-zinc-400">
                  Klik angka tengah untuk ubah kustom · Ritme tempo
                </span>
                <AnimatePresence mode="wait" initial={false}>
                  <motion.span
                    key={pace.label}
                    initial={{ opacity: 0, y: 4, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -4, scale: 0.95 }}
                    transition={SPRING_SNAPPY}
                    className={`rounded-full px-2 py-0.5 font-semibold ${pace.badgeClass}`}
                  >
                    {pace.label}
                  </motion.span>
                </AnimatePresence>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-200/80 dark:bg-zinc-800">
                <motion.div
                  animate={{ width: `${pace.pct}%` }}
                  transition={SPRING_BOUNCY}
                  className={`progress-shimmer h-full rounded-full transition-colors duration-300 ${pace.barClass}`}
                />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
