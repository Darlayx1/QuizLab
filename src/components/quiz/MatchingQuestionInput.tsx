import { AnimatePresence, motion } from 'framer-motion';
import { Link2, RotateCcw, Unlink } from 'lucide-react';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { EASE_PREMIUM, SPRING_BOUNCY, SPRING_SNAPPY } from '../../constants/motion';
import { getQuizUiText } from '../../constants/quizLabels';
import type { MatchingAnswerMap, MatchingPair, QuizLanguage } from '../../types/quiz';
import { RollingNumber } from '../ui/AnimatedNumber';
import { MarkdownContent } from '../ui/MarkdownContent';

interface MatchingQuestionInputProps {
  pairs: MatchingPair[];
  rightOrder: number[];
  value: MatchingAnswerMap | null;
  language: QuizLanguage;
  disabled?: boolean;
  onChange: (nextMap: MatchingAnswerMap) => void;
}

const PAIR_BADGE_COLORS = [
  'bg-indigo-600 text-white',
  'bg-emerald-600 text-white',
  'bg-amber-500 text-white',
  'bg-rose-600 text-white',
  'bg-sky-600 text-white',
] as const;

const PAIR_SURFACE_COLORS = [
  'bg-indigo-50/90 ring-1 ring-indigo-400/50 dark:bg-indigo-500/15 dark:ring-indigo-500/45',
  'bg-emerald-50/90 ring-1 ring-emerald-400/50 dark:bg-emerald-500/15 dark:ring-emerald-500/45',
  'bg-amber-50/90 ring-1 ring-amber-400/50 dark:bg-amber-500/15 dark:ring-amber-500/45',
  'bg-rose-50/90 ring-1 ring-rose-400/50 dark:bg-rose-500/15 dark:ring-rose-500/45',
  'bg-sky-50/90 ring-1 ring-sky-400/50 dark:bg-sky-500/15 dark:ring-sky-500/45',
] as const;

const PAIR_STROKE_COLORS = [
  '#6366F1',
  '#10B981',
  '#F59E0B',
  '#F43F5E',
  '#0EA5E9',
] as const;

interface ConnectorLine {
  leftIdx: number;
  rightIdx: number;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
}

export function MatchingQuestionInput({
  pairs,
  rightOrder,
  value,
  language,
  disabled = false,
  onChange,
}: MatchingQuestionInputProps) {
  const ui = getQuizUiText(language);
  const [selectedLeft, setSelectedLeft] = useState<number | null>(null);
  const [hoveredLeft, setHoveredLeft] = useState<number | null>(null);
  const [lines, setLines] = useState<ConnectorLine[]>([]);

  const gridRef = useRef<HTMLDivElement | null>(null);
  const leftCardRefs = useRef<Record<number, HTMLDivElement | null>>({});
  const rightCardRefs = useRef<Record<number, HTMLButtonElement | null>>({});

  const currentMap: MatchingAnswerMap = value ?? {};
  const displayRightIndices =
    rightOrder.length === pairs.length ? rightOrder : pairs.map((_, idx) => idx);

  const pairedCount = Object.keys(currentMap).length;

  const findLeftForRight = (rightIdx: number): number | null => {
    for (const [k, v] of Object.entries(currentMap)) {
      if (v === rightIdx) return Number(k);
    }
    return null;
  };

  // Recompute live SVG Bezier anchor geometry on desktop 2-column layout
  const recomputeLines = useCallback(() => {
    const container = gridRef.current;
    if (!container) {
      setLines([]);
      return;
    }

    const containerRect = container.getBoundingClientRect();
    if (containerRect.width < 520) {
      setLines([]);
      return;
    }

    const nextLines: ConnectorLine[] = [];
    for (const [leftKey, rightIdx] of Object.entries(currentMap)) {
      const leftIdx = Number(leftKey);
      const leftEl = leftCardRefs.current[leftIdx];
      const rightEl = rightCardRefs.current[rightIdx];
      if (!leftEl || !rightEl) continue;

      const lRect = leftEl.getBoundingClientRect();
      const rRect = rightEl.getBoundingClientRect();
      // Only draw connectors when side-by-side (2 columns)
      if (rRect.left <= lRect.right - 4) continue;

      nextLines.push({
        leftIdx,
        rightIdx,
        x1: lRect.right - containerRect.left,
        y1: lRect.top + lRect.height / 2 - containerRect.top,
        x2: rRect.left - containerRect.left,
        y2: rRect.top + rRect.height / 2 - containerRect.top,
        color: PAIR_STROKE_COLORS[leftIdx % PAIR_STROKE_COLORS.length],
      });
    }

    setLines(nextLines);
  }, [currentMap]);

  useLayoutEffect(() => {
    recomputeLines();
  }, [recomputeLines, pairs.length, rightOrder]);

  useEffect(() => {
    const container = gridRef.current;
    if (!container) return;

    const handleResize = () => recomputeLines();
    window.addEventListener('resize', handleResize);

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(handleResize);
      observer.observe(container);
    }

    return () => {
      window.removeEventListener('resize', handleResize);
      observer?.disconnect();
    };
  }, [recomputeLines]);

  const handleLeftClick = (leftIdx: number) => {
    if (disabled) return;
    setSelectedLeft((prev) => (prev === leftIdx ? null : leftIdx));
  };

  const handleRightClick = (rightIdx: number) => {
    if (disabled) return;
    if (selectedLeft === null) {
      const existingLeft = findLeftForRight(rightIdx);
      if (existingLeft !== null) {
        setSelectedLeft(existingLeft);
      }
      return;
    }

    const next: MatchingAnswerMap = { ...currentMap };
    for (const key of Object.keys(next)) {
      if (next[Number(key)] === rightIdx) {
        delete next[Number(key)];
      }
    }
    next[selectedLeft] = rightIdx;
    onChange(next);

    const nextUnpaired = pairs.findIndex((_, idx) => next[idx] === undefined);
    setSelectedLeft(nextUnpaired >= 0 ? nextUnpaired : null);
  };

  const handleUnpairLeft = (leftIdx: number) => {
    if (disabled) return;
    const next: MatchingAnswerMap = { ...currentMap };
    delete next[leftIdx];
    onChange(next);
  };

  const handleResetAll = () => {
    if (disabled) return;
    setSelectedLeft(null);
    onChange({});
  };

  const activeFocusLeft = hoveredLeft ?? selectedLeft;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          {selectedLeft !== null ? ui.matchingSelectedHint : ui.matchingInstruction}
        </p>
        <div className="flex items-center gap-2">
          <span className="font-mono text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">
            <RollingNumber value={pairedCount} />/{pairs.length}
          </span>
          <AnimatePresence>
            {!disabled && pairedCount > 0 && (
              <motion.button
                initial={{ opacity: 0, scale: 0.85 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.85 }}
                whileTap={{ scale: 0.93 }}
                transition={SPRING_SNAPPY}
                type="button"
                onClick={handleResetAll}
                className="surface-control inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-zinc-500 transition-colors hover:bg-zinc-200/75 hover:text-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-800"
              >
                <RotateCcw className="h-3 w-3" />
                {ui.matchingClearAll}
              </motion.button>
            )}
          </AnimatePresence>
        </div>
      </div>

      <div
        ref={gridRef}
        className="relative grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-10"
      >
        {/* Live Animated SVG Bezier Connector Layer (Desktop 2-Column) */}
        {lines.length > 0 && (
          <svg
            aria-hidden="true"
            data-testid="matching-svg-connectors"
            className="pointer-events-none absolute inset-0 z-0 hidden h-full w-full overflow-visible md:block"
          >
            {lines.map((line) => {
              const span = Math.max(24, (line.x2 - line.x1) * 0.52);
              const d = `M ${line.x1} ${line.y1} C ${line.x1 + span} ${line.y1}, ${line.x2 - span} ${line.y2}, ${line.x2} ${line.y2}`;
              const isHighlighted = activeFocusLeft === line.leftIdx;
              const isDimmed = activeFocusLeft !== null && activeFocusLeft !== line.leftIdx;

              return (
                <g key={`${line.leftIdx}-${line.rightIdx}`}>
                  <motion.path
                    d={d}
                    fill="none"
                    stroke={line.color}
                    strokeLinecap="round"
                    initial={{ pathLength: 0, opacity: 0 }}
                    animate={{
                      pathLength: 1,
                      opacity: isDimmed ? 0.22 : isHighlighted ? 0.95 : 0.65,
                      strokeWidth: isHighlighted ? 2.8 : 2,
                    }}
                    transition={{
                      pathLength: { duration: 0.36, ease: EASE_PREMIUM },
                      opacity: { duration: 0.2 },
                      strokeWidth: { duration: 0.2 },
                    }}
                  />
                  <motion.circle
                    cx={line.x1}
                    cy={line.y1}
                    r={isHighlighted ? 4 : 3}
                    fill={line.color}
                    initial={{ scale: 0 }}
                    animate={{ scale: 1, opacity: isDimmed ? 0.25 : 0.95 }}
                    transition={SPRING_BOUNCY}
                  />
                  <motion.circle
                    cx={line.x2}
                    cy={line.y2}
                    r={isHighlighted ? 4 : 3}
                    fill={line.color}
                    initial={{ scale: 0 }}
                    animate={{ scale: 1, opacity: isDimmed ? 0.25 : 0.95 }}
                    transition={SPRING_BOUNCY}
                  />
                </g>
              );
            })}
          </svg>
        )}

        {/* Left Column */}
        <div className="relative z-10 space-y-2">
          <span className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
            {ui.matchingLeftTitle}
          </span>
          {pairs.map((pair, leftIdx) => {
            const pairedRight = currentMap[leftIdx];
            const isPaired = pairedRight !== undefined;
            const isSelected = selectedLeft === leftIdx;
            const badgeColor = PAIR_BADGE_COLORS[leftIdx % PAIR_BADGE_COLORS.length];
            const surfaceColor = PAIR_SURFACE_COLORS[leftIdx % PAIR_SURFACE_COLORS.length];

            return (
              <motion.div
                key={`left-${leftIdx}`}
                ref={(el) => {
                  leftCardRefs.current[leftIdx] = el;
                }}
                whileHover={disabled ? undefined : { scale: 1.008 }}
                whileTap={disabled ? undefined : { scale: 0.985 }}
                transition={SPRING_SNAPPY}
                onMouseEnter={() => isPaired && setHoveredLeft(leftIdx)}
                onMouseLeave={() => setHoveredLeft((prev) => (prev === leftIdx ? null : prev))}
                className={`flex items-start gap-2.5 rounded-2xl p-3 transition-colors ${
                  isSelected
                    ? 'bg-indigo-50 ring-2 ring-indigo-500/45 dark:bg-indigo-500/15'
                    : isPaired
                      ? surfaceColor
                      : 'surface-control hover:bg-zinc-200/65 dark:hover:bg-zinc-800/80'
                }`}
              >
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => handleLeftClick(leftIdx)}
                  className="flex min-w-0 flex-1 items-start gap-2.5 text-left"
                >
                  <motion.span
                    animate={isPaired || isSelected ? { scale: [0.85, 1.08, 1] } : { scale: 1 }}
                    transition={SPRING_BOUNCY}
                    className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg font-mono text-[11px] font-bold transition-colors ${
                      isPaired || isSelected
                        ? badgeColor
                        : 'bg-[var(--bg-surface)] text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300'
                    }`}
                  >
                    {leftIdx + 1}
                  </motion.span>
                  <div className="min-w-0 flex-1 text-sm text-zinc-800 dark:text-zinc-200">
                    <MarkdownContent content={pair.left} />
                  </div>
                </button>

                {isPaired && !disabled && (
                  <motion.button
                    whileHover={{ scale: 1.12 }}
                    whileTap={{ scale: 0.88 }}
                    transition={SPRING_SNAPPY}
                    type="button"
                    onClick={() => handleUnpairLeft(leftIdx)}
                    aria-label={`Lepas pasangan item ${leftIdx + 1}`}
                    className="mt-0.5 shrink-0 rounded-lg p-1 text-zinc-400 transition-colors hover:bg-white/80 hover:text-rose-500 dark:hover:bg-zinc-800"
                  >
                    <Unlink className="h-3.5 w-3.5" />
                  </motion.button>
                )}
              </motion.div>
            );
          })}
        </div>

        {/* Right Column */}
        <div className="relative z-10 space-y-2">
          <span className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
            {ui.matchingRightTitle}
          </span>
          {displayRightIndices.map((rightIdx, visualIdx) => {
            const pair = pairs[rightIdx];
            if (!pair) return null;
            const pairedLeft = findLeftForRight(rightIdx);
            const isPaired = pairedLeft !== null;
            const badgeColor =
              pairedLeft !== null
                ? PAIR_BADGE_COLORS[pairedLeft % PAIR_BADGE_COLORS.length]
                : '';
            const surfaceColor =
              pairedLeft !== null
                ? PAIR_SURFACE_COLORS[pairedLeft % PAIR_SURFACE_COLORS.length]
                : '';

            return (
              <motion.button
                key={`right-${rightIdx}`}
                ref={(el) => {
                  rightCardRefs.current[rightIdx] = el;
                }}
                whileHover={disabled ? undefined : { scale: 1.008 }}
                whileTap={disabled ? undefined : { scale: 0.985 }}
                transition={SPRING_SNAPPY}
                onMouseEnter={() => isPaired && setHoveredLeft(pairedLeft)}
                onMouseLeave={() =>
                  setHoveredLeft((prev) => (prev === pairedLeft ? null : prev))
                }
                type="button"
                disabled={disabled}
                onClick={() => handleRightClick(rightIdx)}
                className={`flex w-full items-start gap-2.5 rounded-2xl p-3 text-left transition-colors ${
                  isPaired
                    ? surfaceColor
                    : selectedLeft !== null
                      ? 'surface-control ring-1 ring-indigo-300 hover:bg-indigo-50/70 dark:ring-indigo-500/40 dark:hover:bg-indigo-500/15'
                      : 'surface-control hover:bg-zinc-200/65 dark:hover:bg-zinc-800/80'
                }`}
              >
                <motion.span
                  key={isPaired ? `paired-${pairedLeft}` : `unpaired-${visualIdx}`}
                  initial={isPaired ? { scale: 0.6 } : false}
                  animate={{ scale: 1 }}
                  transition={SPRING_BOUNCY}
                  className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg font-mono text-[11px] font-bold transition-colors ${
                    isPaired
                      ? badgeColor
                      : 'bg-[var(--bg-surface)] text-zinc-400 dark:bg-zinc-800 dark:text-zinc-500'
                  }`}
                >
                  {isPaired ? pairedLeft + 1 : String.fromCharCode(65 + visualIdx)}
                </motion.span>
                <div className="min-w-0 flex-1 text-sm text-zinc-800 dark:text-zinc-200">
                  <MarkdownContent content={pair.right} />
                </div>
                {isPaired && (
                  <motion.span
                    initial={{ scale: 0, rotate: -20 }}
                    animate={{ scale: 1, rotate: 0 }}
                    transition={SPRING_BOUNCY}
                    className="mt-1 shrink-0"
                  >
                    <Link2 className="h-3.5 w-3.5 text-zinc-400" />
                  </motion.span>
                )}
              </motion.button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
