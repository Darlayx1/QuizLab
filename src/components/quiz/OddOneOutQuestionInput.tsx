import { AnimatePresence, motion } from 'framer-motion';
import { Check, ScanSearch, Sparkles, X } from 'lucide-react';
import {
  EASE_PREMIUM,
  ERROR_SHAKE_ANIMATE,
  SPRING_BOUNCY,
  SPRING_SNAPPY,
} from '../../constants/motion';
import { OPTION_LETTERS } from '../../constants/presets';
import { getQuizUiText } from '../../constants/quizLabels';
import type { QuizLanguage } from '../../types/quiz';
import { MarkdownContent } from '../ui/MarkdownContent';

interface OddOneOutQuestionInputProps {
  items: string[];
  value: number | null;
  language: QuizLanguage;
  disabled?: boolean;
  onChange: (selectedIndex: number) => void;
  /** Provided in Learning Mode after checking */
  reveal?: {
    correctIndex: number;
    sharedTrait: string;
  };
}

export function OddOneOutQuestionInput({
  items,
  value,
  language,
  disabled = false,
  onChange,
  reveal,
}: OddOneOutQuestionInputProps) {
  const ui = getQuizUiText(language);
  const hasSelection = typeof value === 'number';

  return (
    <div className="space-y-3.5">
      <p className="text-xs text-zinc-500 dark:text-zinc-400">{ui.oddOneOutInstruction}</p>

      {/* Symmetric Adaptive Card Grid */}
      <div
        role="radiogroup"
        aria-label={ui.quizTypeLabels.odd_one_out}
        className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-3"
      >
        {items.map((itemText, idx) => {
          const isSelected = value === idx;
          const letter = OPTION_LETTERS[idx] ?? String(idx + 1);
          const isLastOddInFive = items.length === 5 && idx === 4;

          const isCorrectOutlier = Boolean(reveal && idx === reveal.correctIndex);
          const isWrongChoice = Boolean(reveal && isSelected && idx !== reveal.correctIndex);
          const isMemberInReveal = Boolean(reveal && !isCorrectOutlier && !isWrongChoice);
          const isMutedUnselected = !reveal && hasSelection && !isSelected;

          let cardClass =
            'surface-control hover:bg-zinc-200/65 dark:hover:bg-zinc-800/80';
          if (isCorrectOutlier) {
            cardClass =
              'bg-emerald-50/90 ring-1 ring-emerald-500/45 dark:bg-emerald-500/15 dark:ring-emerald-400/45';
          } else if (isWrongChoice) {
            cardClass =
              'bg-rose-50/90 ring-1 ring-rose-500/45 dark:bg-rose-500/15 dark:ring-rose-400/45';
          } else if (isSelected) {
            cardClass =
              'bg-rose-50/85 ring-2 ring-rose-500/45 dark:bg-rose-500/15 dark:ring-rose-400/45';
          } else if (isMutedUnselected) {
            cardClass = 'surface-control opacity-75 hover:opacity-100';
          }

          return (
            <motion.button
              key={idx}
              type="button"
              role="radio"
              aria-checked={isSelected}
              disabled={disabled}
              initial={{ opacity: 0, y: 8 }}
              animate={
                isWrongChoice
                  ? { ...ERROR_SHAKE_ANIMATE, opacity: 1, y: 0 }
                  : { opacity: isMutedUnselected ? 0.78 : 1, y: 0 }
              }
              transition={{
                opacity: { duration: 0.2, delay: idx * 0.025, ease: EASE_PREMIUM },
                y: { duration: 0.24, delay: idx * 0.025, ease: EASE_PREMIUM },
              }}
              whileHover={disabled ? undefined : { scale: 1.012, y: -1.5 }}
              whileTap={disabled ? undefined : { scale: 0.985 }}
              onClick={() => onChange(idx)}
              className={`group relative flex min-h-[76px] flex-col justify-between gap-2.5 rounded-2xl p-4 text-left transition-colors disabled:cursor-default ${cardClass} ${
                isLastOddInFive ? 'sm:col-span-2 sm:mx-auto sm:w-[calc(50%-0.375rem)]' : ''
              }`}
            >
              <div className="flex items-start justify-between gap-2.5">
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-bold transition-colors ${
                    isCorrectOutlier
                      ? 'bg-emerald-600 text-white'
                      : isWrongChoice
                        ? 'bg-rose-600 text-white'
                        : isSelected
                          ? 'bg-rose-600 text-white dark:bg-rose-500'
                          : 'bg-[var(--bg-surface)] text-zinc-600 group-hover:text-zinc-900 dark:bg-zinc-800 dark:text-zinc-300'
                  }`}
                >
                  {letter}
                </span>

                {/* Dynamic Outlier / Status Pill */}
                <AnimatePresence mode="wait" initial={false}>
                  {isCorrectOutlier ? (
                    <motion.span
                      key="correct-outlier"
                      initial={{ scale: 0.7, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={SPRING_BOUNCY}
                      className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-0.5 text-[10.5px] font-semibold text-white"
                    >
                      <Check className="h-3 w-3" />
                      <span>{isSelected ? ui.correctAnswerBadge : ui.oddOneOutKeyBadge}</span>
                    </motion.span>
                  ) : isWrongChoice ? (
                    <motion.span
                      key="wrong-choice"
                      initial={{ scale: 0.7, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={SPRING_BOUNCY}
                      className="inline-flex items-center gap-1 rounded-full bg-rose-600 px-2.5 py-0.5 text-[10.5px] font-semibold text-white"
                    >
                      <X className="h-3 w-3" />
                      <span>{ui.userAnswerLabel}</span>
                    </motion.span>
                  ) : isSelected ? (
                    <motion.span
                      key="selected-outlier"
                      initial={{ scale: 0.7, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 0.7, opacity: 0 }}
                      transition={SPRING_BOUNCY}
                      className="inline-flex items-center gap-1 rounded-full bg-rose-600 px-2.5 py-0.5 text-[10.5px] font-semibold text-white dark:bg-rose-500"
                    >
                      <ScanSearch className="h-3 w-3" />
                      <span>{ui.oddOneOutBadge}</span>
                    </motion.span>
                  ) : isMemberInReveal ? (
                    <span className="rounded-full bg-zinc-200/75 px-2 py-0.5 text-[10px] font-medium text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400">
                      {ui.oddOneOutMemberLabel}
                    </span>
                  ) : null}
                </AnimatePresence>
              </div>

              <div className="min-w-0 text-sm font-medium text-zinc-900 sm:text-[15px] dark:text-zinc-100">
                <MarkdownContent content={itemText} compact />
              </div>
            </motion.button>
          );
        })}
      </div>

      {/* Hidden Shared Pattern Reveal Banner (Learning Mode) */}
      <AnimatePresence initial={false}>
        {reveal && reveal.sharedTrait && (
          <motion.div
            initial={{ opacity: 0, y: 6, height: 0 }}
            animate={{ opacity: 1, y: 0, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={SPRING_SNAPPY}
            className="overflow-hidden"
          >
            <div className="rounded-2xl bg-indigo-50/85 p-3.5 dark:bg-indigo-500/12">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                <Sparkles className="h-3.5 w-3.5 shrink-0" />
                <span>{ui.oddOneOutSharedTraitTitle}</span>
              </div>
              <p className="mt-1 text-xs font-medium leading-relaxed text-indigo-950 sm:text-sm dark:text-indigo-100">
                {reveal.sharedTrait}
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
