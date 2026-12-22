import { AnimatePresence, motion } from 'framer-motion';
import { Check, CheckCircle2, Layers, RotateCcw, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { SPRING_BOUNCY, SPRING_SNAPPY } from '../../constants/motion';
import { getQuizUiText } from '../../constants/quizLabels';
import type {
  CategorizationAnswerMap,
  CategorizationItem,
  QuizLanguage,
} from '../../types/quiz';
import { RollingNumber } from '../ui/AnimatedNumber';
import { MarkdownContent } from '../ui/MarkdownContent';

interface CategorizationQuestionInputProps {
  categories: string[];
  items: CategorizationItem[];
  displayOrder: number[];
  value: CategorizationAnswerMap | null;
  language: QuizLanguage;
  disabled?: boolean;
  showReview?: boolean;
  onChange: (nextMap: CategorizationAnswerMap) => void;
}

const BUCKET_THEMES = [
  {
    headerBg: 'bg-indigo-50/90 text-indigo-800 dark:bg-indigo-500/15 dark:text-indigo-200',
    badge: 'bg-indigo-600 text-white dark:bg-indigo-500',
    activeRing: 'ring-2 ring-indigo-500/50 bg-indigo-50/45 dark:bg-indigo-500/10',
    dropHover: 'ring-2 ring-indigo-500 bg-indigo-50/75 dark:bg-indigo-500/18',
    chipRing: 'ring-1 ring-indigo-400/40',
  },
  {
    headerBg: 'bg-teal-50/90 text-teal-800 dark:bg-teal-500/15 dark:text-teal-200',
    badge: 'bg-teal-600 text-white dark:bg-teal-500',
    activeRing: 'ring-2 ring-teal-500/50 bg-teal-50/45 dark:bg-teal-500/10',
    dropHover: 'ring-2 ring-teal-500 bg-teal-50/75 dark:bg-teal-500/18',
    chipRing: 'ring-1 ring-teal-400/40',
  },
  {
    headerBg: 'bg-amber-50/90 text-amber-900 dark:bg-amber-500/15 dark:text-amber-200',
    badge: 'bg-amber-500 text-white',
    activeRing: 'ring-2 ring-amber-500/50 bg-amber-50/45 dark:bg-amber-500/10',
    dropHover: 'ring-2 ring-amber-500 bg-amber-50/75 dark:bg-amber-500/18',
    chipRing: 'ring-1 ring-amber-400/40',
  },
] as const;

export function CategorizationQuestionInput({
  categories,
  items,
  displayOrder,
  value,
  language,
  disabled = false,
  showReview = false,
  onChange,
}: CategorizationQuestionInputProps) {
  const ui = getQuizUiText(language);
  const currentMap: CategorizationAnswerMap = useMemo(() => value ?? {}, [value]);

  const orderedIndices = useMemo(() => {
    return displayOrder.length === items.length
      ? displayOrder
      : items.map((_, idx) => idx);
  }, [displayOrder, items]);

  const unplacedIndices = useMemo(
    () => orderedIndices.filter((itemIdx) => typeof currentMap[itemIdx] !== 'number'),
    [orderedIndices, currentMap]
  );

  const [selectedItemIdx, setSelectedItemIdx] = useState<number | null>(
    () => unplacedIndices[0] ?? null
  );
  const [draggedItemIdx, setDraggedItemIdx] = useState<number | null>(null);
  const [dragOverCatIdx, setDragOverCatIdx] = useState<number | null>(null);

  // Keep selectedItemIdx synced with remaining unplaced items for zero-friction 1-tap flow
  useEffect(() => {
    if (disabled) {
      setSelectedItemIdx(null);
      return;
    }
    if (selectedItemIdx === null && unplacedIndices.length > 0) {
      setSelectedItemIdx(unplacedIndices[0]);
    }
  }, [disabled, selectedItemIdx, unplacedIndices]);

  const placedCount = items.length - unplacedIndices.length;

  const assignItemToCategory = useCallback(
    (itemIdx: number, catIdx: number) => {
      if (disabled) return;
      const next: CategorizationAnswerMap = { ...currentMap, [itemIdx]: catIdx };
      onChange(next);

      const nextUnplaced = orderedIndices.find(
        (idx) => idx !== itemIdx && typeof next[idx] !== 'number'
      );
      setSelectedItemIdx(nextUnplaced ?? null);
    },
    [disabled, currentMap, onChange, orderedIndices]
  );

  const unassignItem = useCallback(
    (itemIdx: number) => {
      if (disabled) return;
      const next: CategorizationAnswerMap = { ...currentMap };
      delete next[itemIdx];
      onChange(next);
      setSelectedItemIdx(itemIdx);
    },
    [disabled, currentMap, onChange]
  );

  const handleResetAll = () => {
    if (disabled) return;
    onChange({});
    setSelectedItemIdx(orderedIndices[0] ?? null);
  };

  // Desktop quick-assign keyboard shortcuts: keys 1..categories.length drop the selected item
  useEffect(() => {
    if (disabled || selectedItemIdx === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }
      const num = Number(e.key);
      if (Number.isInteger(num) && num >= 1 && num <= categories.length) {
        e.preventDefault();
        assignItemToCategory(selectedItemIdx, num - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [disabled, selectedItemIdx, categories.length, assignItemToCategory]);

  const gridColsClass =
    categories.length >= 3
      ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
      : 'grid-cols-1 sm:grid-cols-2';

  return (
    <div className="space-y-4">
      {/* Header Instruction & Progress Counter */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          {selectedItemIdx !== null && !disabled
            ? ui.categorizationSelectedHint
            : ui.categorizationInstruction}
        </p>
        <div className="flex items-center gap-2">
          <span className="font-mono text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">
            <RollingNumber value={placedCount} />/{items.length}
          </span>
          <AnimatePresence>
            {!disabled && placedCount > 0 && (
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
                <span>{ui.categorizationClearAll}</span>
              </motion.button>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Uncategorized Item Pool */}
      <div className="surface-control rounded-2xl p-3.5 sm:p-4">
        <div className="mb-2.5 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            <Layers className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
            <span>{ui.categorizationPoolTitle}</span>
          </span>
          <span className="font-mono text-[11px] text-zinc-400 dark:text-zinc-500">
            {unplacedIndices.length}
          </span>
        </div>

        {unplacedIndices.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={SPRING_BOUNCY}
            className="flex items-center justify-center gap-1.5 rounded-xl bg-emerald-50/80 py-2.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-500/12 dark:text-emerald-300"
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span>{ui.categorizationPoolDone}</span>
          </motion.div>
        ) : (
          <div className="flex flex-wrap gap-2">
            {unplacedIndices.map((itemIdx) => {
              const item = items[itemIdx];
              if (!item) return null;
              const isSelected = selectedItemIdx === itemIdx && !disabled;

              return (
                <motion.button
                  key={`pool-${itemIdx}`}
                  layout
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.85 }}
                  whileHover={disabled ? undefined : { scale: 1.025, y: -1 }}
                  whileTap={disabled ? undefined : { scale: 0.96 }}
                  transition={SPRING_SNAPPY}
                  type="button"
                  disabled={disabled}
                  draggable={!disabled}
                  onDragStart={() => {
                    setDraggedItemIdx(itemIdx);
                    setSelectedItemIdx(itemIdx);
                  }}
                  onDragEnd={() => {
                    setDraggedItemIdx(null);
                    setDragOverCatIdx(null);
                  }}
                  onClick={() =>
                    setSelectedItemIdx((prev) => (prev === itemIdx ? null : itemIdx))
                  }
                  aria-pressed={isSelected}
                  className={`inline-flex min-h-[38px] max-w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-medium transition-colors sm:text-[13px] ${
                    isSelected
                      ? 'bg-teal-600 text-white ring-2 ring-teal-500/35 dark:bg-teal-500 dark:text-zinc-950'
                      : 'bg-[var(--bg-surface)] text-zinc-800 hover:bg-zinc-200/80 dark:bg-zinc-800/90 dark:text-zinc-100 dark:hover:bg-zinc-700/80'
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                      isSelected
                        ? 'bg-white dark:bg-zinc-950'
                        : 'bg-teal-500/75 dark:bg-teal-400'
                    }`}
                  />
                  <div className="min-w-0">
                    <MarkdownContent content={item.text} compact className="text-xs sm:text-[13px]" />
                  </div>
                </motion.button>
              );
            })}
          </div>
        )}
      </div>

      {/* Category Buckets */}
      <div className={`grid gap-3 ${gridColsClass}`}>
        {categories.map((catLabel, catIdx) => {
          const theme = BUCKET_THEMES[catIdx % BUCKET_THEMES.length];
          const bucketItems = orderedIndices.filter(
            (itemIdx) => currentMap[itemIdx] === catIdx
          );
          const isDropReady = selectedItemIdx !== null && !disabled;
          const isDragHover = dragOverCatIdx === catIdx;

          return (
            <div
              key={`bucket-${catIdx}`}
              onDragOver={(e) => {
                if (disabled || draggedItemIdx === null) return;
                e.preventDefault();
                setDragOverCatIdx(catIdx);
              }}
              onDragLeave={() => {
                setDragOverCatIdx((prev) => (prev === catIdx ? null : prev));
              }}
              onDrop={(e) => {
                if (disabled || draggedItemIdx === null) return;
                e.preventDefault();
                assignItemToCategory(draggedItemIdx, catIdx);
                setDraggedItemIdx(null);
                setDragOverCatIdx(null);
              }}
              className={`surface-control flex flex-col overflow-hidden rounded-2xl transition-all duration-200 ${
                isDragHover
                  ? theme.dropHover
                  : isDropReady
                    ? `${theme.activeRing}`
                    : ''
              }`}
            >
              {/* Bucket Clickable Header */}
              <button
                type="button"
                disabled={disabled || selectedItemIdx === null}
                onClick={() => {
                  if (selectedItemIdx !== null) {
                    assignItemToCategory(selectedItemIdx, catIdx);
                  }
                }}
                aria-label={`${catLabel} (${bucketItems.length})`}
                className={`flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left transition-colors disabled:cursor-default ${theme.headerBg}`}
              >
                <div className="flex min-w-0 items-center gap-2">
                  <span
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md font-mono text-[10.5px] font-bold ${theme.badge}`}
                  >
                    {catIdx + 1}
                  </span>
                  <span className="truncate font-display text-xs font-bold sm:text-[13px]">
                    {catLabel}
                  </span>
                </div>
                <span className="shrink-0 rounded-md bg-white/75 px-1.5 py-0.5 font-mono text-[10.5px] font-bold text-zinc-700 dark:bg-zinc-950/60 dark:text-zinc-200">
                  <RollingNumber value={bucketItems.length} />
                </span>
              </button>

              {/* Bucket Body / Drop Surface */}
              <div
                onClick={() => {
                  if (!disabled && selectedItemIdx !== null) {
                    assignItemToCategory(selectedItemIdx, catIdx);
                  }
                }}
                className={`flex flex-1 flex-col gap-1.5 p-2.5 min-h-[108px] ${
                  isDropReady ? 'cursor-pointer' : ''
                }`}
              >
                {bucketItems.length === 0 ? (
                  <div className="flex flex-1 items-center justify-center rounded-xl border border-dashed border-zinc-200/90 px-3 py-5 text-center text-[11px] text-zinc-400 dark:border-zinc-800 dark:text-zinc-500">
                    {ui.categorizationEmptyBucket}
                  </div>
                ) : (
                  <AnimatePresence initial={false}>
                    {bucketItems.map((itemIdx) => {
                      const item = items[itemIdx];
                      if (!item) return null;
                      const isCorrectHere = item.categoryIndex === catIdx;
                      const isReselected = selectedItemIdx === itemIdx && !disabled;

                      let chipTone =
                        'bg-[var(--bg-surface)] text-zinc-800 dark:bg-zinc-800/85 dark:text-zinc-100';
                      if (showReview) {
                        chipTone = isCorrectHere
                          ? 'bg-emerald-50/95 text-emerald-950 ring-1 ring-emerald-500/40 dark:bg-emerald-500/15 dark:text-emerald-100'
                          : 'bg-rose-50/95 text-rose-950 ring-1 ring-rose-500/40 dark:bg-rose-500/15 dark:text-rose-100';
                      } else if (isReselected) {
                        chipTone = `bg-teal-50/90 text-teal-950 ring-2 ring-teal-500/50 dark:bg-teal-500/20 dark:text-teal-100`;
                      }

                      return (
                        <motion.div
                          key={`placed-${itemIdx}`}
                          layout
                          initial={{ opacity: 0, scale: 0.9, y: -4 }}
                          animate={{ opacity: 1, scale: 1, y: 0 }}
                          exit={{ opacity: 0, scale: 0.85 }}
                          transition={SPRING_SNAPPY}
                          draggable={!disabled}
                          onDragStart={(e) => {
                            e.stopPropagation();
                            setDraggedItemIdx(itemIdx);
                            setSelectedItemIdx(itemIdx);
                          }}
                          onDragEnd={() => {
                            setDraggedItemIdx(null);
                            setDragOverCatIdx(null);
                          }}
                          onClick={(e) => {
                            e.stopPropagation();
                            if (!disabled) {
                              setSelectedItemIdx((prev) =>
                                prev === itemIdx ? null : itemIdx
                              );
                            }
                          }}
                          className={`group flex items-start justify-between gap-2 rounded-xl px-2.5 py-2 text-xs transition-colors ${chipTone}`}
                        >
                          <div className="min-w-0 flex-1">
                            <MarkdownContent
                              content={item.text}
                              compact
                              className="text-xs leading-snug"
                            />
                            {showReview && !isCorrectHere && (
                              <span className="mt-1 inline-block rounded-md bg-rose-600/12 px-1.5 py-0.5 text-[10.5px] font-semibold text-rose-800 dark:bg-rose-500/20 dark:text-rose-200">
                                {ui.categorizationShouldBePrefix}{' '}
                                {categories[item.categoryIndex] ?? ''}
                              </span>
                            )}
                          </div>

                          {showReview ? (
                            isCorrectHere ? (
                              <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                            ) : (
                              <X className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-600 dark:text-rose-400" />
                            )
                          ) : (
                            !disabled && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  unassignItem(itemIdx);
                                }}
                                aria-label={`Keluarkan ${item.text}`}
                                className="mt-0.5 shrink-0 rounded-md p-0.5 text-zinc-400 transition-colors hover:bg-white/80 hover:text-rose-600 dark:hover:bg-zinc-700 dark:hover:text-rose-400"
                              >
                                <X className="h-3.5 w-3.5" />
                              </button>
                            )
                          )}
                        </motion.div>
                      );
                    })}
                  </AnimatePresence>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
