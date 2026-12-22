import { motion } from 'framer-motion';
import { useCallback, useMemo, useRef, useState } from 'react';
import { EASE_PREMIUM, SPRING_BOUNCY, SPRING_SNAPPY } from '../../constants/motion';
import { getQuizUiText } from '../../constants/quizLabels';
import type { EvaluationStatus, QuizLanguage, ScaleUnitPosition } from '../../types/quiz';
import {
  formatScaleNumber,
  formatScaleValue,
  snapToScaleStep,
  valueToTrackPercent,
} from '../../utils/scaleFormat';

interface ScaleRulerTrackProps {
  min: number;
  max: number;
  step: number;
  unit?: string;
  unitPosition?: ScaleUnitPosition;
  language: QuizLanguage;
  value: number | null;
  interactive?: boolean;
  disabled?: boolean;
  onChange?: (nextValue: number) => void;
  /** When provided, renders exact & close tolerance zones plus target pin */
  reveal?: {
    target: number;
    exactTolerance: number;
    maxTolerance: number;
    status: EvaluationStatus;
  };
}

export function ScaleRulerTrack({
  min,
  max,
  step,
  unit = '',
  unitPosition = 'suffix',
  language,
  value,
  interactive = false,
  disabled = false,
  onChange,
  reveal,
}: ScaleRulerTrackProps) {
  const ui = getQuizUiText(language);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const canInteract = interactive && !disabled && Boolean(onChange);
  const span = Math.max(1e-9, max - min);

  const majorTicks = useMemo(() => {
    const count = 4; // 5 labels: 0%, 25%, 50%, 75%, 100%
    return Array.from({ length: count + 1 }, (_, idx) => {
      const ratio = idx / count;
      const raw = min + span * ratio;
      const snapped = idx === 0 ? min : idx === count ? max : snapToScaleStep(raw, min, max, step);
      return {
        pct: ratio * 100,
        value: snapped,
        label: formatScaleNumber(snapped, step, language, unit),
      };
    });
  }, [min, max, span, step, language, unit]);

  const minorTicks = useMemo(() => {
    const totalSubdivisions = 20;
    return Array.from({ length: totalSubdivisions + 1 }, (_, idx) => ({
      pct: (idx / totalSubdivisions) * 100,
      isMajor: idx % 5 === 0,
    }));
  }, []);

  const commitClientX = useCallback(
    (clientX: number) => {
      if (!canInteract || !onChange || !trackRef.current) return;
      const rect = trackRef.current.getBoundingClientRect();
      if (rect.width <= 0) return;
      const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
      const next = snapToScaleStep(min + ratio * span, min, max, step);
      onChange(next);
    },
    [canInteract, onChange, min, max, span, step]
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!canInteract) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    setIsDragging(true);
    commitClientX(e.clientX);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || !canInteract) return;
    commitClientX(e.clientX);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    e.currentTarget.releasePointerCapture?.(e.pointerId);
    setIsDragging(false);
  };

  const hasValue = typeof value === 'number' && Number.isFinite(value);
  const userPct = hasValue ? valueToTrackPercent(value, min, max) : 50;

  // Tolerance bands for reveal/review mode
  const targetPct = reveal ? valueToTrackPercent(reveal.target, min, max) : null;
  const closeStartPct = reveal
    ? valueToTrackPercent(reveal.target - reveal.maxTolerance, min, max)
    : 0;
  const closeEndPct = reveal
    ? valueToTrackPercent(reveal.target + reveal.maxTolerance, min, max)
    : 0;
  const exactStartPct = reveal
    ? valueToTrackPercent(reveal.target - reveal.exactTolerance, min, max)
    : 0;
  const exactEndPct = reveal
    ? valueToTrackPercent(reveal.target + reveal.exactTolerance, min, max)
    : 0;

  const userPinTone = reveal
    ? reveal.status === 'correct'
      ? 'bg-emerald-600 ring-emerald-500/30 dark:bg-emerald-400'
      : reveal.status === 'partial'
        ? 'bg-amber-500 ring-amber-500/30 dark:bg-amber-400'
        : 'bg-rose-600 ring-rose-500/30 dark:bg-rose-400'
    : 'bg-orange-500 ring-orange-500/25 dark:bg-orange-400';

  const ariaValueText = hasValue
    ? formatScaleValue(value, { unit, unitPosition, step, language })
    : ui.unansweredText;

  return (
    <div className="w-full select-none">
      {/* Interactive or Static Calibrated Ruler Surface */}
      <div
        ref={trackRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className={`relative flex h-14 items-center touch-none ${
          canInteract ? 'cursor-pointer' : 'cursor-default'
        }`}
      >
        {/* Base Rail */}
        <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-zinc-200/90 dark:bg-zinc-800">
          {/* Active Fill Bar (Interactive Mode) */}
          {!reveal && hasValue && (
            <motion.div
              animate={{ width: `${userPct}%` }}
              transition={isDragging ? { duration: 0.03 } : SPRING_SNAPPY}
              className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-orange-400 to-amber-500 dark:from-orange-500 dark:to-amber-400"
            />
          )}

          {/* Reveal Tolerance Bands */}
          {reveal && (
            <>
              {/* Close / Partial Zone */}
              <motion.div
                initial={{ opacity: 0, scaleX: 0.7 }}
                animate={{ opacity: 1, scaleX: 1 }}
                transition={{ duration: 0.35, ease: EASE_PREMIUM }}
                style={{
                  left: `${closeStartPct}%`,
                  width: `${Math.max(1.5, closeEndPct - closeStartPct)}%`,
                }}
                className="absolute inset-y-0 bg-amber-300/70 dark:bg-amber-400/35"
              />
              {/* Exact / Bullseye Zone */}
              <motion.div
                initial={{ opacity: 0, scaleX: 0.5 }}
                animate={{ opacity: 1, scaleX: 1 }}
                transition={{ duration: 0.4, delay: 0.06, ease: EASE_PREMIUM }}
                style={{
                  left: `${exactStartPct}%`,
                  width: `${Math.max(1.2, exactEndPct - exactStartPct)}%`,
                }}
                className="absolute inset-y-0 bg-emerald-500/85 dark:bg-emerald-400/80"
              />
            </>
          )}
        </div>

        {/* Delta Bridge Line between User Pin and Target Pin in Reveal Mode */}
        {reveal && hasValue && targetPct !== null && Math.abs(userPct - targetPct) > 0.5 && (
          <div
            aria-hidden="true"
            style={{
              left: `${Math.min(userPct, targetPct)}%`,
              width: `${Math.abs(userPct - targetPct)}%`,
            }}
            className="pointer-events-none absolute top-1/2 h-0.5 -translate-y-1/2 bg-zinc-900/55 dark:bg-white/60"
          />
        )}

        {/* Ruler Minor & Major Tick Marks beneath the Rail */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-1 flex items-end"
        >
          {minorTicks.map((tick, idx) => (
            <span
              key={idx}
              style={{ left: `${tick.pct}%` }}
              className={`absolute -translate-x-1/2 rounded-full ${
                tick.isMajor
                  ? 'h-2.5 w-0.5 bg-zinc-400/80 dark:bg-zinc-500'
                  : 'h-1.5 w-px bg-zinc-300/85 dark:bg-zinc-700'
              }`}
            />
          ))}
        </div>

        {/* Target Pin (Reveal Mode) */}
        {reveal && targetPct !== null && (
          <motion.div
            initial={{ scale: 0, y: -6 }}
            animate={{ scale: 1, y: 0 }}
            transition={SPRING_BOUNCY}
            style={{ left: `${targetPct}%` }}
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 z-10 -translate-x-1/2 -translate-y-1/2"
          >
            <div className="flex flex-col items-center">
              <span className="mb-5 rounded-md bg-emerald-600 px-1.5 py-0.5 font-mono text-[9.5px] font-bold whitespace-nowrap text-white dark:bg-emerald-500">
                {formatScaleValue(reveal.target, { unit, unitPosition, step, language })}
              </span>
            </div>
            <span className="absolute left-1/2 top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rotate-45 rounded-[4px] border-2 border-white bg-emerald-600 dark:border-zinc-950 dark:bg-emerald-400" />
          </motion.div>
        )}

        {/* Interactive / User Value Thumb */}
        {hasValue ? (
          <motion.div
            aria-hidden="true"
            animate={{
              left: `${userPct}%`,
              scale: isDragging ? 1.18 : 1,
            }}
            transition={isDragging ? { duration: 0.03 } : SPRING_SNAPPY}
            className={`pointer-events-none absolute top-1/2 z-20 flex h-6 w-6 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white ring-4 dark:border-zinc-950 ${userPinTone}`}
          >
            <span className="h-1.5 w-1.5 rounded-full bg-white dark:bg-zinc-950" />
          </motion.div>
        ) : (
          !reveal && (
            <div
              aria-hidden="true"
              style={{ left: '50%' }}
              className="pointer-events-none absolute top-1/2 z-10 flex h-5 w-5 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-dashed border-orange-400/75 bg-white/90 dark:border-orange-400/60 dark:bg-zinc-900"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-orange-400/70" />
            </div>
          )
        )}

        {/* Accessible Native Range Input Overlay for Full Keyboard & Screen Reader Support */}
        {canInteract && (
          <input
            type="range"
            role="slider"
            min={min}
            max={max}
            step={step}
            value={hasValue ? value : snapToScaleStep(min + span / 2, min, max, step)}
            aria-label={ui.scaleYourEstimateLabel}
            aria-valuemin={min}
            aria-valuemax={max}
            aria-valuenow={hasValue ? value : undefined}
            aria-valuetext={ariaValueText}
            onChange={(e) => {
              const num = Number(e.target.value);
              if (Number.isFinite(num)) {
                onChange?.(snapToScaleStep(num, min, max, step));
              }
            }}
            className="absolute inset-0 z-30 h-full w-full cursor-pointer opacity-0"
          />
        )}
      </div>

      {/* Major Tick Labels */}
      <div className="relative mt-0.5 h-5 font-mono text-[10.5px] font-medium text-zinc-500 tabular-nums dark:text-zinc-400">
        {majorTicks.map((tick, idx) => (
          <button
            key={idx}
            type="button"
            disabled={!canInteract}
            onClick={() => canInteract && onChange?.(tick.value)}
            style={{ left: `${tick.pct}%` }}
            className={`absolute whitespace-nowrap transition-colors ${
              idx === 0
                ? 'translate-x-0 text-left'
                : idx === majorTicks.length - 1
                  ? '-translate-x-full text-right'
                  : '-translate-x-1/2 text-center'
            } ${
              idx === 1 || idx === 3 ? 'hidden sm:inline-block' : 'inline-block'
            } ${
              canInteract
                ? 'cursor-pointer hover:text-orange-600 dark:hover:text-orange-300'
                : 'cursor-default'
            }`}
          >
            {tick.label}
          </button>
        ))}
      </div>

      {/* Tolerance Legend in Reveal Mode */}
      {reveal && (
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-zinc-500 dark:text-zinc-400">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
            <span>
              {ui.scaleExactZoneLabel} (±
              {formatScaleNumber(reveal.exactTolerance, step, language, unit)})
            </span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
            <span>
              {ui.scaleCloseZoneLabel} (±
              {formatScaleNumber(reveal.maxTolerance, step, language, unit)})
            </span>
          </span>
        </div>
      )}
    </div>
  );
}
