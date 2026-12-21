import { motion } from 'framer-motion';
import { Link2, RotateCcw, Unlink } from 'lucide-react';
import { useState } from 'react';
import { SPRING_SNAPPY } from '../../constants/motion';
import { getQuizUiText } from '../../constants/quizLabels';
import type { MatchingAnswerMap, MatchingPair, QuizLanguage } from '../../types/quiz';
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

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          {selectedLeft !== null ? ui.matchingSelectedHint : ui.matchingInstruction}
        </p>
        <div className="flex items-center gap-2">
          <span className="font-mono text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">
            {pairedCount}/{pairs.length}
          </span>
          {!disabled && pairedCount > 0 && (
            <button
              type="button"
              onClick={handleResetAll}
              className="surface-control inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-zinc-500 transition-colors hover:bg-zinc-200/75 hover:text-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-800"
            >
              <RotateCcw className="h-3 w-3" />
              {ui.matchingClearAll}
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {/* Left Column */}
        <div className="space-y-2">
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
                whileTap={disabled ? undefined : { scale: 0.99 }}
                transition={SPRING_SNAPPY}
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
                  <span
                    className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg font-mono text-[11px] font-bold ${
                      isPaired || isSelected
                        ? badgeColor
                        : 'bg-[var(--bg-surface)] text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300'
                    }`}
                  >
                    {leftIdx + 1}
                  </span>
                  <div className="min-w-0 flex-1 text-sm text-zinc-800 dark:text-zinc-200">
                    <MarkdownContent content={pair.left} />
                  </div>
                </button>

                {isPaired && !disabled && (
                  <button
                    type="button"
                    onClick={() => handleUnpairLeft(leftIdx)}
                    aria-label={`Lepas pasangan item ${leftIdx + 1}`}
                    className="mt-0.5 shrink-0 rounded-lg p-1 text-zinc-400 transition-colors hover:bg-white/80 hover:text-rose-500 dark:hover:bg-zinc-800"
                  >
                    <Unlink className="h-3.5 w-3.5" />
                  </button>
                )}
              </motion.div>
            );
          })}
        </div>

        {/* Right Column */}
        <div className="space-y-2">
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
                whileTap={disabled ? undefined : { scale: 0.99 }}
                transition={SPRING_SNAPPY}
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
                <span
                  className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg font-mono text-[11px] font-bold ${
                    isPaired
                      ? badgeColor
                      : 'bg-[var(--bg-surface)] text-zinc-400 dark:bg-zinc-800 dark:text-zinc-500'
                  }`}
                >
                  {isPaired ? pairedLeft + 1 : String.fromCharCode(65 + visualIdx)}
                </span>
                <div className="min-w-0 flex-1 text-sm text-zinc-800 dark:text-zinc-200">
                  <MarkdownContent content={pair.right} />
                </div>
                {isPaired && <Link2 className="mt-1 h-3.5 w-3.5 shrink-0 text-zinc-400" />}
              </motion.button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
