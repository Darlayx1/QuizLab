import { Link2, RotateCcw, Unlink } from 'lucide-react';
import { useState } from 'react';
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
  'bg-indigo-600 text-white border-indigo-600',
  'bg-emerald-600 text-white border-emerald-600',
  'bg-amber-500 text-white border-amber-500',
  'bg-rose-600 text-white border-rose-600',
  'bg-sky-600 text-white border-sky-600',
] as const;

const PAIR_BORDER_COLORS = [
  'border-indigo-400/80 bg-indigo-50/40 dark:border-indigo-500/45 dark:bg-indigo-500/10',
  'border-emerald-400/80 bg-emerald-50/40 dark:border-emerald-500/45 dark:bg-emerald-500/10',
  'border-amber-400/80 bg-amber-50/40 dark:border-amber-500/45 dark:bg-amber-500/10',
  'border-rose-400/80 bg-rose-50/40 dark:border-rose-500/45 dark:bg-rose-500/10',
  'border-sky-400/80 bg-sky-50/40 dark:border-sky-500/45 dark:bg-sky-500/10',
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

  // Find which leftIndex is paired with a given rightIndex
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
      // If clicking an already paired right item while nothing is selected, select its left partner
      const existingLeft = findLeftForRight(rightIdx);
      if (existingLeft !== null) {
        setSelectedLeft(existingLeft);
      }
      return;
    }

    const next: MatchingAnswerMap = { ...currentMap };
    // Ensure 1-to-1: remove any previous left item pointing to this rightIdx
    for (const key of Object.keys(next)) {
      if (next[Number(key)] === rightIdx) {
        delete next[Number(key)];
      }
    }
    next[selectedLeft] = rightIdx;
    onChange(next);

    // Auto-select next unpaired left item for super smooth flow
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
              className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 px-2 py-1 text-[11px] font-medium text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-800 dark:border-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-800"
            >
              <RotateCcw className="h-3 w-3" />
              {ui.matchingClearAll}
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {/* Left Column (Premises) */}
        <div className="space-y-2">
          <span className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
            {ui.matchingLeftTitle}
          </span>
          {pairs.map((pair, leftIdx) => {
            const pairedRight = currentMap[leftIdx];
            const isPaired = pairedRight !== undefined;
            const isSelected = selectedLeft === leftIdx;
            const badgeColor = PAIR_BADGE_COLORS[leftIdx % PAIR_BADGE_COLORS.length];
            const borderColor = PAIR_BORDER_COLORS[leftIdx % PAIR_BORDER_COLORS.length];

            return (
              <div
                key={`left-${leftIdx}`}
                className={`flex items-start gap-2.5 rounded-2xl border p-3 transition-all ${
                  isSelected
                    ? 'border-indigo-500 bg-indigo-50/70 ring-2 ring-indigo-500/20 dark:border-indigo-400 dark:bg-indigo-500/15'
                    : isPaired
                      ? borderColor
                      : 'border-zinc-200/90 bg-zinc-50/40 hover:border-zinc-300 hover:bg-white dark:border-zinc-800 dark:bg-zinc-950/40 dark:hover:border-zinc-700'
                }`}
              >
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => handleLeftClick(leftIdx)}
                  className="flex min-w-0 flex-1 items-start gap-2.5 text-left"
                >
                  <span
                    className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border font-mono text-[11px] font-bold ${
                      isPaired || isSelected
                        ? badgeColor
                        : 'border-zinc-200 bg-white text-zinc-600 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300'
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
              </div>
            );
          })}
        </div>

        {/* Right Column (Shuffled Targets) */}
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
            const borderColor =
              pairedLeft !== null
                ? PAIR_BORDER_COLORS[pairedLeft % PAIR_BORDER_COLORS.length]
                : '';

            return (
              <button
                key={`right-${rightIdx}`}
                type="button"
                disabled={disabled}
                onClick={() => handleRightClick(rightIdx)}
                className={`flex w-full items-start gap-2.5 rounded-2xl border p-3 text-left transition-all active:scale-[0.99] ${
                  isPaired
                    ? borderColor
                    : selectedLeft !== null
                      ? 'border-indigo-300/80 bg-white hover:border-indigo-500 hover:bg-indigo-50/40 dark:border-indigo-500/35 dark:bg-zinc-900 dark:hover:border-indigo-400'
                      : 'border-zinc-200/90 bg-zinc-50/40 hover:border-zinc-300 hover:bg-white dark:border-zinc-800 dark:bg-zinc-950/40 dark:hover:border-zinc-700'
                }`}
              >
                <span
                  className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border font-mono text-[11px] font-bold ${
                    isPaired
                      ? badgeColor
                      : 'border-zinc-200 bg-white text-zinc-400 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-500'
                  }`}
                >
                  {isPaired ? pairedLeft + 1 : String.fromCharCode(65 + visualIdx)}
                </span>
                <div className="min-w-0 flex-1 text-sm text-zinc-800 dark:text-zinc-200">
                  <MarkdownContent content={pair.right} />
                </div>
                {isPaired && <Link2 className="mt-1 h-3.5 w-3.5 shrink-0 text-zinc-400" />}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
