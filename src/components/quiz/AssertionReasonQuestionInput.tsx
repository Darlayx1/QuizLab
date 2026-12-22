import { AnimatePresence, motion } from 'framer-motion';
import { Check, CheckCircle2, Link2, Unlink, X } from 'lucide-react';
import {
  COLLAPSE_VARIANTS,
  ERROR_SHAKE_ANIMATE,
  SPRING_BOUNCY,
  SPRING_SNAPPY,
} from '../../constants/motion';
import { getQuizUiText } from '../../constants/quizLabels';
import type { AssertionReasonAnswer, QuizLanguage } from '../../types/quiz';
import { MarkdownContent } from '../ui/MarkdownContent';

interface AssertionReasonQuestionInputProps {
  assertionText: string;
  reasonText: string;
  value: AssertionReasonAnswer | null;
  language: QuizLanguage;
  disabled?: boolean;
  onChange: (next: AssertionReasonAnswer) => void;
  /** Provided in Learning Mode once checked */
  reveal?: {
    assertionTrue: boolean;
    reasonTrue: boolean;
    causalLink: boolean;
  };
}

export function AssertionReasonQuestionInput({
  assertionText,
  reasonText,
  value,
  language,
  disabled = false,
  onChange,
  reveal,
}: AssertionReasonQuestionInputProps) {
  const ui = getQuizUiText(language);
  const current: AssertionReasonAnswer = value ?? {
    assertionTrue: null,
    reasonTrue: null,
    causalLink: null,
  };

  const bothTrueSelected = current.assertionTrue === true && current.reasonTrue === true;
  const bothDecidedNonTrue =
    current.assertionTrue !== null && current.reasonTrue !== null && !bothTrueSelected;

  const setAssertion = (nextVal: boolean) => {
    if (disabled) return;
    const staysBothTrue = nextVal && current.reasonTrue === true;
    onChange({
      assertionTrue: nextVal,
      reasonTrue: current.reasonTrue,
      causalLink: staysBothTrue ? current.causalLink : null,
    });
  };

  const setReason = (nextVal: boolean) => {
    if (disabled) return;
    const staysBothTrue = current.assertionTrue === true && nextVal;
    onChange({
      assertionTrue: current.assertionTrue,
      reasonTrue: nextVal,
      causalLink: staysBothTrue ? current.causalLink : null,
    });
  };

  const setCausalLink = (nextVal: boolean) => {
    if (disabled || !bothTrueSelected) return;
    onChange({
      assertionTrue: current.assertionTrue,
      reasonTrue: current.reasonTrue,
      causalLink: nextVal,
    });
  };

  const renderTruthToggle = (
    selected: boolean | null,
    expected: boolean | undefined,
    onSelect: (val: boolean) => void,
    groupLabel: string
  ) => (
    <div
      role="radiogroup"
      aria-label={groupLabel}
      className="mt-3.5 grid grid-cols-2 gap-2 border-t border-zinc-200/70 pt-3 dark:border-zinc-800/80"
    >
      {[
        { val: true, label: ui.trueLabel, icon: Check },
        { val: false, label: ui.falseLabel, icon: X },
      ].map((opt) => {
        const isChosen = selected === opt.val;
        const isCorrectReveal = Boolean(reveal && expected === opt.val);
        const isWrongReveal = Boolean(reveal && isChosen && expected !== opt.val);
        const Icon = opt.icon;

        let btnClass =
          'bg-[var(--bg-surface)] text-zinc-600 hover:bg-zinc-200/75 hover:text-zinc-950 dark:bg-zinc-900/75 dark:text-zinc-300 dark:hover:bg-zinc-800';
        if (isCorrectReveal) {
          btnClass =
            'bg-emerald-600 text-white ring-1 ring-emerald-500/40 dark:bg-emerald-500 dark:text-zinc-950';
        } else if (isWrongReveal) {
          btnClass =
            'bg-rose-600 text-white ring-1 ring-rose-500/40 dark:bg-rose-500';
        } else if (isChosen) {
          btnClass = opt.val
            ? 'bg-blue-600 text-white ring-1 ring-blue-500/45 dark:bg-blue-500'
            : 'bg-zinc-900 text-white ring-1 ring-zinc-700/40 dark:bg-zinc-100 dark:text-zinc-950';
        }

        return (
          <motion.button
            key={String(opt.val)}
            type="button"
            role="radio"
            aria-checked={isChosen}
            disabled={disabled}
            animate={isWrongReveal ? ERROR_SHAKE_ANIMATE : undefined}
            whileHover={disabled ? undefined : { scale: 1.015 }}
            whileTap={disabled ? undefined : { scale: 0.96 }}
            transition={SPRING_SNAPPY}
            onClick={() => onSelect(opt.val)}
            className={`inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition-colors disabled:cursor-default sm:text-[13px] ${btnClass}`}
          >
            <Icon className="h-3.5 w-3.5 shrink-0" />
            <span>{opt.label}</span>
          </motion.button>
        );
      })}
    </div>
  );

  const showCausalSection =
    bothTrueSelected || Boolean(reveal && reveal.assertionTrue && reveal.reasonTrue);

  return (
    <div className="space-y-3.5">
      <p className="text-xs text-zinc-500 dark:text-zinc-400">{ui.assertionReasonInstruction}</p>

      {/* Editorial Two-Card Spine */}
      <div className="relative flex flex-col">
        {/* Card A: Assertion */}
        <div className="surface-control rounded-2xl p-4 sm:p-4.5">
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-blue-600 font-mono text-[11px] font-bold text-white dark:bg-blue-500">
                A
              </span>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-blue-700 dark:text-blue-300">
                {ui.assertionLabel}
              </span>
            </span>
            {reveal && (
              <span
                className={`rounded-md px-2 py-0.5 text-[10.5px] font-semibold ${
                  current.assertionTrue === reveal.assertionTrue
                    ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
                    : 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300'
                }`}
              >
                {reveal.assertionTrue ? ui.trueLabel : ui.falseLabel}
              </span>
            )}
          </div>
          <div className="text-sm leading-relaxed text-zinc-900 sm:text-[15px] dark:text-zinc-100">
            <MarkdownContent content={assertionText} compact />
          </div>
          {renderTruthToggle(
            current.assertionTrue,
            reveal?.assertionTrue,
            setAssertion,
            ui.assertionLabel
          )}
        </div>

        {/* Visual Causal Connector Spine */}
        <div className="relative flex items-center justify-center py-2">
          <div
            aria-hidden="true"
            className={`h-7 w-0.5 transition-colors duration-300 ${
              bothTrueSelected
                ? 'bg-blue-500/70 dark:bg-blue-400/70'
                : 'bg-zinc-200 dark:bg-zinc-800'
            }`}
          />
          <motion.span
            animate={bothTrueSelected ? { scale: [0.94, 1.06, 1] } : { scale: 1 }}
            transition={SPRING_BOUNCY}
            className={`absolute rounded-full px-3 py-0.5 font-mono text-[10px] font-bold tracking-widest transition-colors duration-300 ${
              bothTrueSelected
                ? 'bg-blue-600 text-white dark:bg-blue-500'
                : 'bg-[var(--bg-surface)] text-zinc-500 ring-1 ring-zinc-200 dark:bg-zinc-900 dark:text-zinc-400 dark:ring-zinc-800'
            }`}
          >
            {ui.causalConnectorLabel}
          </motion.span>
        </div>

        {/* Card R: Reason */}
        <div className="surface-control rounded-2xl p-4 sm:p-4.5">
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-indigo-600 font-mono text-[11px] font-bold text-white dark:bg-indigo-500">
                R
              </span>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                {ui.reasonLabel}
              </span>
            </span>
            {reveal && (
              <span
                className={`rounded-md px-2 py-0.5 text-[10.5px] font-semibold ${
                  current.reasonTrue === reveal.reasonTrue
                    ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
                    : 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300'
                }`}
              >
                {reveal.reasonTrue ? ui.trueLabel : ui.falseLabel}
              </span>
            )}
          </div>
          <div className="text-sm leading-relaxed text-zinc-900 sm:text-[15px] dark:text-zinc-100">
            <MarkdownContent content={reasonText} compact />
          </div>
          {renderTruthToggle(
            current.reasonTrue,
            reveal?.reasonTrue,
            setReason,
            ui.reasonLabel
          )}
        </div>
      </div>

      {/* Conditional Step 3: Causal Relationship Drawer */}
      <AnimatePresence initial={false}>
        {showCausalSection ? (
          <motion.div
            key="causal-drawer"
            variants={COLLAPSE_VARIANTS}
            initial="initial"
            animate="animate"
            exit="exit"
            className="overflow-hidden"
          >
            <div className="rounded-2xl bg-blue-50/75 p-4 ring-1 ring-blue-500/25 dark:bg-blue-500/10 dark:ring-blue-400/25">
              <p className="text-xs font-semibold leading-relaxed text-blue-950 sm:text-[13px] dark:text-blue-100">
                {ui.causalQuestionLabel}
              </p>

              <div
                role="radiogroup"
                aria-label={ui.causalRowLabel}
                className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2"
              >
                {[
                  {
                    val: true,
                    label: ui.causalYesLabel,
                    sub: ui.causalYesSub,
                    icon: Link2,
                  },
                  {
                    val: false,
                    label: ui.causalNoLabel,
                    sub: ui.causalNoSub,
                    icon: Unlink,
                  },
                ].map((item) => {
                  const isChosen = bothTrueSelected && current.causalLink === item.val;
                  const keyCausalActive = Boolean(
                    reveal && reveal.assertionTrue && reveal.reasonTrue
                  );
                  const isCorrectReveal = Boolean(
                    keyCausalActive && reveal?.causalLink === item.val
                  );
                  const isWrongReveal = Boolean(
                    reveal && isChosen && (!keyCausalActive || reveal.causalLink !== item.val)
                  );
                  const Icon = item.icon;

                  let style =
                    'bg-white/90 text-zinc-800 hover:bg-white dark:bg-zinc-900/85 dark:text-zinc-100 dark:hover:bg-zinc-900';
                  if (isCorrectReveal) {
                    style =
                      'bg-emerald-50 text-emerald-950 ring-1 ring-emerald-500/50 dark:bg-emerald-500/20 dark:text-emerald-100';
                  } else if (isWrongReveal) {
                    style =
                      'bg-rose-50 text-rose-950 ring-1 ring-rose-500/50 dark:bg-rose-500/20 dark:text-rose-100';
                  } else if (isChosen) {
                    style =
                      'bg-blue-600 text-white ring-1 ring-blue-500/50 dark:bg-blue-500';
                  }

                  return (
                    <motion.button
                      key={String(item.val)}
                      type="button"
                      role="radio"
                      aria-checked={isChosen}
                      disabled={disabled || !bothTrueSelected}
                      animate={isWrongReveal ? ERROR_SHAKE_ANIMATE : undefined}
                      whileHover={disabled || !bothTrueSelected ? undefined : { scale: 1.012 }}
                      whileTap={disabled || !bothTrueSelected ? undefined : { scale: 0.975 }}
                      transition={SPRING_SNAPPY}
                      onClick={() => setCausalLink(item.val)}
                      className={`flex items-start gap-2.5 rounded-xl p-3 text-left transition-colors disabled:cursor-default ${style}`}
                    >
                      <span
                        className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                          isCorrectReveal
                            ? 'bg-emerald-600 text-white'
                            : isWrongReveal
                              ? 'bg-rose-600 text-white'
                              : isChosen
                                ? 'bg-white/20 text-white'
                                : 'bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-300'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <span className="block text-xs font-bold leading-snug">
                          {item.label}
                        </span>
                        <span
                          className={`mt-0.5 block text-[11px] leading-snug ${
                            isChosen && !isCorrectReveal && !isWrongReveal
                              ? 'text-blue-100'
                              : 'text-zinc-500 dark:text-zinc-400'
                          }`}
                        >
                          {item.sub}
                        </span>
                      </div>
                    </motion.button>
                  );
                })}
              </div>
            </div>
          </motion.div>
        ) : bothDecidedNonTrue ? (
          <motion.div
            key="causal-na-note"
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={SPRING_SNAPPY}
            className="flex items-start gap-2 rounded-2xl bg-[var(--bg-surface)] px-3.5 py-2.5 text-xs text-zinc-600 dark:bg-zinc-900/70 dark:text-zinc-400"
          >
            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <span>{ui.causalNotApplicableNote}</span>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
