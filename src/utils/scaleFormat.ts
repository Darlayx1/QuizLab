import type { QuizLanguage, ScaleUnitPosition } from '../types/quiz';

/**
 * Returns the number of decimal places represented by a numeric step (capped at 4).
 */
export function getStepPrecision(step: number): number {
  if (!Number.isFinite(step) || step <= 0) return 0;
  const normalized = step.toFixed(6).replace(/0+$/, '');
  const dotIdx = normalized.indexOf('.');
  if (dotIdx === -1) return 0;
  return Math.min(4, normalized.length - dotIdx - 1);
}

/**
 * Rounds a number cleanly to avoid binary floating-point artifacts (e.g. 0.30000000000000004).
 */
export function roundToPrecision(value: number, precision: number): number {
  if (!Number.isFinite(value)) return 0;
  const factor = Math.pow(10, Math.max(0, Math.min(6, precision)));
  const rounded = Math.round(value * factor) / factor;
  return Object.is(rounded, -0) ? 0 : rounded;
}

/**
 * Clamps and snaps a numeric value to the nearest valid step grid within [min, max].
 */
export function snapToScaleStep(
  value: number,
  min: number,
  max: number,
  step: number
): number {
  const safeStep = Number.isFinite(step) && step > 0 ? step : 1;
  const clamped = Math.min(max, Math.max(min, value));
  const precision = Math.max(getStepPrecision(safeStep), getStepPrecision(min));
  const stepsFromMin = Math.round((clamped - min) / safeStep);
  const snapped = min + stepsFromMin * safeStep;
  const bounded = Math.min(max, Math.max(min, snapped));
  return roundToPrecision(bounded, precision);
}

/**
 * Computes a clean human-friendly step size for a given span targeting ~20-200 steps.
 */
export function computeNiceScaleStep(span: number): number {
  if (!Number.isFinite(span) || span <= 0) return 1;
  const rawStep = span / 100;
  const magnitude = Math.pow(10, Math.floor(Math.log10(rawStep)));
  const fraction = rawStep / magnitude;
  let niceFactor: number;
  if (fraction <= 1.5) niceFactor = 1;
  else if (fraction <= 3.5) niceFactor = 2;
  else if (fraction <= 7.5) niceFactor = 5;
  else niceFactor = 10;
  return roundToPrecision(niceFactor * magnitude, 4) || 1;
}

/**
 * Formats a numeric value cleanly without locale separator confusion on years (e.g., 1945 vs 1,945).
 */
export function formatScaleNumber(
  value: number,
  step: number = 1,
  language: QuizLanguage = 'id',
  unit: string = ''
): string {
  const precision = getStepPrecision(step);
  const clean = roundToPrecision(value, precision);
  const lowerUnit = unit.trim().toLowerCase();
  const isYearLike =
    precision === 0 &&
    (lowerUnit === 'tahun' ||
      lowerUnit === 'year' ||
      lowerUnit === 'years' ||
      lowerUnit === 'm' ||
      lowerUnit === 'ad' ||
      lowerUnit === 'ce' ||
      lowerUnit === 'sm' ||
      lowerUnit === 'bc' ||
      lowerUnit === 'bce') &&
    Math.abs(clean) >= 1000 &&
    Math.abs(clean) <= 9999;

  if (isYearLike) {
    return String(clean);
  }

  try {
    return new Intl.NumberFormat(language === 'en' ? 'en-US' : 'id-ID', {
      minimumFractionDigits: precision,
      maximumFractionDigits: precision,
    }).format(clean);
  } catch {
    return precision > 0 ? clean.toFixed(precision) : String(clean);
  }
}

/**
 * Formats a scale value together with its unit in natural prefix or suffix form.
 */
export function formatScaleValue(
  value: number,
  options: {
    unit?: string;
    unitPosition?: ScaleUnitPosition;
    step?: number;
    language?: QuizLanguage;
  } = {}
): string {
  const { unit = '', unitPosition = 'suffix', step = 1, language = 'id' } = options;
  const trimmedUnit = unit.trim();
  const numStr = formatScaleNumber(value, step, language, trimmedUnit);
  if (!trimmedUnit) return numStr;

  if (unitPosition === 'prefix') {
    const needsSpace = /^[a-zA-Z]{2,}$/.test(trimmedUnit);
    return needsSpace ? `${trimmedUnit} ${numStr}` : `${trimmedUnit}${numStr}`;
  }

  const tightSuffix = /^([%°‰″′]|°[CFK])$/.test(trimmedUnit);
  return tightSuffix ? `${numStr}${trimmedUnit}` : `${numStr} ${trimmedUnit}`;
}

/**
 * Converts a value within [min, max] to a 0..100 percentage along the track.
 */
export function valueToTrackPercent(value: number, min: number, max: number): number {
  const span = max - min;
  if (!Number.isFinite(span) || span <= 0) return 0;
  const ratio = (value - min) / span;
  return Math.min(100, Math.max(0, ratio * 100));
}
