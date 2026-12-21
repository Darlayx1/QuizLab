import { Reorder, motion } from 'framer-motion';
import { ArrowDown, ArrowUp, Check, GripVertical } from 'lucide-react';
import { SPRING_BOUNCY, SPRING_SNAPPY } from '../../constants/motion';
import { getQuizUiText } from '../../constants/quizLabels';
import type { QuizLanguage } from '../../types/quiz';
import { RollingNumber } from '../ui/AnimatedNumber';
import { MarkdownContent } from '../ui/MarkdownContent';

interface OrderingQuestionInputProps {
  items: string[];
  defaultOrder: number[];
  value: number[] | null;
  language: QuizLanguage;
  disabled?: boolean;
  onChange: (nextOrder: number[]) => void;
}

export function OrderingQuestionInput({
  items,
  defaultOrder,
  value,
  language,
  disabled = false,
  onChange,
}: OrderingQuestionInputProps) {
  const ui = getQuizUiText(language);
  const isConfirmed = Array.isArray(value) && value.length === items.length;
  const activeOrder = isConfirmed
    ? value
    : defaultOrder.length === items.length
      ? defaultOrder
      : items.map((_, i) => i);

  const handleMove = (fromIdx: number, toIdx: number) => {
    if (disabled || toIdx < 0 || toIdx >= activeOrder.length) return;
    const next = [...activeOrder];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    onChange(next);
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-zinc-500 dark:text-zinc-400">{ui.orderingInstruction}</p>
        {isConfirmed ? (
          <motion.span
            initial={{ scale: 0.85, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={SPRING_BOUNCY}
            className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
          >
            <Check className="h-3 w-3" />
            {ui.orderingConfirmedBadge}
          </motion.span>
        ) : (
          !disabled && (
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.95 }}
              transition={SPRING_SNAPPY}
              type="button"
              onClick={() => onChange([...activeOrder])}
              className="inline-flex items-center gap-1 rounded-xl bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold text-indigo-700 transition-colors hover:bg-indigo-100 dark:bg-indigo-500/15 dark:text-indigo-300"
            >
              <Check className="h-3 w-3" />
              {ui.orderingConfirmCurrent}
            </motion.button>
          )
        )}
      </div>

      <Reorder.Group
        axis="y"
        values={activeOrder}
        onReorder={(newOrder) => {
          if (!disabled) onChange(newOrder);
        }}
        className="space-y-2.5"
      >
        {activeOrder.map((itemIdx, visualPos) => {
          const text = items[itemIdx] ?? '';
          return (
            <Reorder.Item
              key={itemIdx}
              value={itemIdx}
              dragListener={!disabled}
              transition={SPRING_SNAPPY}
              whileDrag={{
                scale: 1.022,
                zIndex: 25,
              }}
              className={`relative flex items-center gap-3 rounded-2xl p-3.5 transition-colors select-none sm:p-4 ${
                disabled
                  ? 'surface-control cursor-default opacity-80'
                  : isConfirmed
                    ? 'surface-control cursor-grab ring-1 ring-indigo-400/40 active:cursor-grabbing active:ring-2 active:ring-indigo-500/55 dark:ring-indigo-500/35'
                    : 'surface-control cursor-grab hover:bg-zinc-200/65 active:cursor-grabbing active:ring-2 active:ring-indigo-500/50 dark:hover:bg-zinc-800/80'
              }`}
            >
              <div className="flex shrink-0 items-center gap-2">
                {!disabled && (
                  <GripVertical className="h-4 w-4 text-zinc-400 transition-colors group-hover:text-indigo-500 dark:text-zinc-500" />
                )}
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-zinc-950 font-mono text-xs font-bold text-white dark:bg-zinc-100 dark:text-zinc-950">
                  <RollingNumber value={visualPos + 1} />
                </span>
              </div>

              <div className="min-w-0 flex-1 text-sm text-zinc-800 sm:text-[15px] dark:text-zinc-200">
                <MarkdownContent content={text} />
              </div>

              {!disabled && (
                <div className="flex shrink-0 items-center gap-1">
                  <motion.button
                    whileHover={visualPos > 0 ? { scale: 1.08 } : undefined}
                    whileTap={visualPos > 0 ? { scale: 0.88 } : undefined}
                    transition={SPRING_SNAPPY}
                    type="button"
                    disabled={visualPos === 0}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleMove(visualPos, visualPos - 1);
                    }}
                    aria-label={`Geser item ${visualPos + 1} ke atas`}
                    className="rounded-lg bg-[var(--bg-surface)] p-1.5 text-zinc-600 transition-colors hover:bg-zinc-200/80 hover:text-indigo-600 disabled:opacity-30 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </motion.button>
                  <motion.button
                    whileHover={visualPos < activeOrder.length - 1 ? { scale: 1.08 } : undefined}
                    whileTap={visualPos < activeOrder.length - 1 ? { scale: 0.88 } : undefined}
                    transition={SPRING_SNAPPY}
                    type="button"
                    disabled={visualPos === activeOrder.length - 1}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleMove(visualPos, visualPos + 1);
                    }}
                    aria-label={`Geser item ${visualPos + 1} ke bawah`}
                    className="rounded-lg bg-[var(--bg-surface)] p-1.5 text-zinc-600 transition-colors hover:bg-zinc-200/80 hover:text-indigo-600 disabled:opacity-30 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </motion.button>
                </div>
              )}
            </Reorder.Item>
          );
        })}
      </Reorder.Group>
    </div>
  );
}
