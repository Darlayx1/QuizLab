import { motion } from 'framer-motion';
import { Gauge, Minus, Plus, Target } from 'lucide-react';
import { useEffect, useState } from 'react';
import { SPRING_BOUNCY, SPRING_SNAPPY } from '../../constants/motion';
import { getQuizUiText } from '../../constants/quizLabels';
import type { EvaluationStatus, QuizLanguage, ScaleUnitPosition } from '../../types/quiz';
import {
  formatScaleNumber,
  formatScaleValue,
  snapToScaleStep,
} from '../../utils/scaleFormat';
import { ScaleRulerTrack } from './ScaleRulerTrack';

interface ScaleEstimationQuestionInputProps {
  min: number;
  max: number;
  step: number;
  unit?: string;
  unitPosition?: ScaleUnitPosition;
  value: number | null;
  language: QuizLanguage;
  disabled?: boolean;
  onChange: (nextValue: number) => void;
  /** Provided in Learning Mode once checked */
  reveal?: {
    target: number;
    exactTolerance: number;
    maxTolerance: number;
    status: EvaluationStatus;
  };
}

export function ScaleEstimationQuestionInput({
  min,
  max,
  step,
  unit = '',
  unitPosition = 'suffix',
  value,
  language,
  disabled = false,
  onChange,
  reveal,
}: ScaleEstimationQuestionInputProps) {
  const ui = getQuizUiText(language);
  const hasValue = typeof value === 'number' && Number.isFinite(value);
  const [isEditingManual, setIsEditingManual] = useState(false);
  const [manualDraft, setManualDraft] = useState('');

  useEffect(() => {
    if (!isEditingManual && hasValue) {
      setManualDraft(String(value));
    }
  }, [value, hasValue, isEditingManual]);

  const midpoint = snapToScaleStep(min + (max - min) / 2, min, max, step);

  const handleStep = (deltaSteps: number) => {
    if (disabled) return;
    const base = hasValue ? value : midpoint;
    const next = snapToScaleStep(base + deltaSteps * step, min, max, step);
    onChange(next);
  };

  const commitManualDraft = () => {
    setIsEditingManual(false);
    const cleaned = manualDraft.replace(',', '.').trim();
    const parsed = Number(cleaned);
    if (Number.isFinite(parsed)) {
      onChange(snapToScaleStep(parsed, min, max, step));
    }
  };

  const formattedEstimate = hasValue
    ? formatScaleValue(value, { unit, unitPosition, step, language })
    : '—';

  const diffInfo =
    reveal && hasValue
      ? (() => {
          const diff = Math.abs(value - reveal.target);
          const sign = value > reveal.target ? '+' : value < reveal.target ? '−' : '';
          return diff < 1e-9
            ? '0'
            : `${sign}${formatScaleNumber(diff, step, language, unit)}`;
        })()
      : null;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          {hasValue || reveal ? ui.scaleInstruction : ui.scaleUntouchedHint}
        </p>
        <span className="rounded-lg bg-orange-50 px-2 py-0.5 font-mono text-[10.5px] font-semibold text-orange-700 dark:bg-orange-500/15 dark:text-orange-300">
          {formatScaleValue(min, { unit, unitPosition, step, language })} –{' '}
          {formatScaleValue(max, { unit, unitPosition, step, language })}
        </span>
      </div>

      {/* Main Calibrated Instrument Surface */}
      <div className="surface-control rounded-2xl p-4 sm:p-5">
        {/* Hero Readout + Tactile Fine Steppers */}
        <div className="mb-5 flex items-center justify-between gap-3">
          <motion.button
            whileHover={disabled ? undefined : { scale: 1.06 }}
            whileTap={disabled ? undefined : { scale: 0.9 }}
            transition={SPRING_SNAPPY}
            type="button"
            disabled={disabled || (hasValue && value <= min)}
            onClick={() => handleStep(-1)}
            aria-label={language === 'en' ? 'Decrease estimate by one step' : 'Kurangi estimasi satu langkah'}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--bg-surface)] text-zinc-700 transition-colors hover:bg-orange-50 hover:text-orange-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 disabled:cursor-not-allowed disabled:opacity-35 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-orange-500/15 dark:hover:text-orange-300"
          >
            <Minus className="h-4.5 w-4.5" />
          </motion.button>

          <div className="flex min-w-0 flex-1 flex-col items-center text-center">
            <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
              <Gauge className="h-3 w-3 text-orange-500" />
              <span>{ui.scaleYourEstimateLabel}</span>
            </span>

            {isEditingManual && !disabled ? (
              <input
                type="text"
                inputMode="decimal"
                autoFocus
                value={manualDraft}
                onChange={(e) => setManualDraft(e.target.value)}
                onBlur={commitManualDraft}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    commitManualDraft();
                  } else if (e.key === 'Escape') {
                    e.preventDefault();
                    setIsEditingManual(false);
                  }
                }}
                aria-label={ui.scaleYourEstimateLabel}
                className="mt-1 w-40 rounded-xl bg-[var(--bg-surface)] px-3 py-1 text-center font-mono text-2xl font-extrabold text-zinc-950 tabular-nums focus:outline-none focus:ring-2 focus:ring-orange-500/45 sm:text-3xl dark:bg-zinc-900 dark:text-zinc-50"
              />
            ) : (
              <motion.button
                key={hasValue ? String(value) : 'empty'}
                initial={{ scale: 0.96 }}
                animate={{ scale: 1 }}
                transition={SPRING_BOUNCY}
                type="button"
                disabled={disabled}
                onClick={() => {
                  if (disabled) return;
                  setManualDraft(hasValue ? String(value) : String(midpoint));
                  setIsEditingManual(true);
                }}
                title={disabled ? undefined : ui.scaleEditHint}
                className={`mt-1 rounded-xl px-3 py-0.5 font-mono text-3xl font-extrabold tracking-tight tabular-nums transition-colors sm:text-4xl ${
                  hasValue
                    ? reveal
                      ? reveal.status === 'correct'
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : reveal.status === 'partial'
                          ? 'text-amber-600 dark:text-amber-400'
                          : 'text-rose-600 dark:text-rose-400'
                      : 'text-zinc-950 hover:bg-[var(--bg-surface)] dark:text-zinc-50 dark:hover:bg-zinc-800/80'
                    : 'text-zinc-400 hover:text-zinc-600 dark:text-zinc-600 dark:hover:text-zinc-400'
                }`}
              >
                {formattedEstimate}
              </motion.button>
            )}

            {!disabled && !reveal && (
              <span className="mt-0.5 text-[10.5px] text-zinc-400 dark:text-zinc-500">
                {ui.scaleEditHint}
              </span>
            )}
          </div>

          <motion.button
            whileHover={disabled ? undefined : { scale: 1.06 }}
            whileTap={disabled ? undefined : { scale: 0.9 }}
            transition={SPRING_SNAPPY}
            type="button"
            disabled={disabled || (hasValue && value >= max)}
            onClick={() => handleStep(1)}
            aria-label={language === 'en' ? 'Increase estimate by one step' : 'Tambah estimasi satu langkah'}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-orange-700 transition-colors hover:bg-orange-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 disabled:cursor-not-allowed disabled:opacity-35 dark:bg-orange-500/15 dark:text-orange-300 dark:hover:bg-orange-500/25"
          >
            <Plus className="h-4.5 w-4.5" />
          </motion.button>
        </div>

        {/* Precision Interactive Ruler Track */}
        <ScaleRulerTrack
          min={min}
          max={max}
          step={step}
          unit={unit}
          unitPosition={unitPosition}
          language={language}
          value={value}
          interactive={!disabled}
          disabled={disabled}
          onChange={onChange}
          reveal={reveal}
        />

        {/* Compact Reveal Readout Strip in Learning Mode */}
        {reveal && (
          <div className="mt-4 grid grid-cols-1 gap-2 border-t border-zinc-200/75 pt-3.5 sm:grid-cols-3 dark:border-zinc-800">
            <div className="rounded-xl bg-[var(--bg-surface)] px-3 py-2 dark:bg-zinc-900/70">
              <span className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                {ui.scaleYourEstimateLabel}
              </span>
              <span className="mt-0.5 block font-mono text-sm font-bold text-zinc-900 dark:text-zinc-100">
                {formattedEstimate}
              </span>
            </div>
            <div className="rounded-xl bg-emerald-50/85 px-3 py-2 dark:bg-emerald-500/12">
              <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                <Target className="h-3 w-3" />
                {ui.scaleTargetLabel}
              </span>
              <span className="mt-0.5 block font-mono text-sm font-bold text-emerald-950 dark:text-emerald-100">
                {formatScaleValue(reveal.target, { unit, unitPosition, step, language })}
              </span>
            </div>
            <div className="rounded-xl bg-[var(--bg-surface)] px-3 py-2 dark:bg-zinc-900/70">
              <span className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                {ui.scaleDiffLabel}
              </span>
              <span className="mt-0.5 block font-mono text-sm font-bold text-zinc-900 dark:text-zinc-100">
                {diffInfo ?? '—'}
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
