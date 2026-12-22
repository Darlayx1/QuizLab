import { AnimatePresence, motion } from 'framer-motion';
import katex from 'katex';
import { Check, Puzzle, RotateCcw, X } from 'lucide-react';
import { Fragment, useCallback, useEffect, useMemo, useState } from 'react';
import { SPRING_BOUNCY, SPRING_SNAPPY } from '../../constants/motion';
import { getQuizUiText } from '../../constants/quizLabels';
import type { ClozeAnswerMap, QuizLanguage } from '../../types/quiz';
import { RollingNumber } from '../ui/AnimatedNumber';

export type ClozeSegment =
  | { kind: 'text'; value: string }
  | { kind: 'blank'; blankIndex: number };

/**
 * Splits a cloze template containing {{1}}, {{2}}, ... into ordered text and blank segments.
 */
export function parseClozeTemplate(template: string, blankCount: number): ClozeSegment[] {
  const segments: ClozeSegment[] = [];
  const regex = /\{\{(\d+)\}\}/g;
  let lastIdx = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(template)) !== null) {
    if (match.index > lastIdx) {
      segments.push({ kind: 'text', value: template.slice(lastIdx, match.index) });
    }
    const oneBased = Number(match[1]);
    const zeroBased = oneBased - 1;
    if (zeroBased >= 0 && zeroBased < blankCount) {
      segments.push({ kind: 'blank', blankIndex: zeroBased });
    } else {
      segments.push({ kind: 'text', value: match[0] });
    }
    lastIdx = match.index + match[0].length;
  }

  if (lastIdx < template.length) {
    segments.push({ kind: 'text', value: template.slice(lastIdx) });
  }

  return segments;
}

/**
 * Renders lightweight inline Markdown/LaTeX (`$math$`, `` `code` ``, `**bold**`, `*italic*`)
 * strictly inside `<span>` nodes so inline cloze slots flow seamlessly mid-sentence.
 */
export function ClozeInlineText({ text }: { text: string }) {
  const tokens = useMemo(() => {
    const out: Array<{ type: 'plain' | 'math' | 'code' | 'bold' | 'italic' | 'br'; content: string }> =
      [];
    const pattern = /(\$[^$\n]+\$|`[^`\n]+`|\*\*[^*\n]+\*\*|\*[^*\n]+\*|\n)/g;
    let last = 0;
    let m: RegExpExecArray | null;

    while ((m = pattern.exec(text)) !== null) {
      if (m.index > last) {
        out.push({ type: 'plain', content: text.slice(last, m.index) });
      }
      const raw = m[0];
      if (raw === '\n') {
        out.push({ type: 'br', content: '' });
      } else if (raw.startsWith('$') && raw.endsWith('$')) {
        out.push({ type: 'math', content: raw.slice(1, -1) });
      } else if (raw.startsWith('`') && raw.endsWith('`')) {
        out.push({ type: 'code', content: raw.slice(1, -1) });
      } else if (raw.startsWith('**') && raw.endsWith('**')) {
        out.push({ type: 'bold', content: raw.slice(2, -2) });
      } else if (raw.startsWith('*') && raw.endsWith('*')) {
        out.push({ type: 'italic', content: raw.slice(1, -1) });
      }
      last = m.index + raw.length;
    }

    if (last < text.length) {
      out.push({ type: 'plain', content: text.slice(last) });
    }
    return out;
  }, [text]);

  return (
    <>
      {tokens.map((tok, i) => {
        if (tok.type === 'br') {
          return <br key={i} />;
        }
        if (tok.type === 'code') {
          return (
            <code
              key={i}
              className="rounded-md bg-zinc-200/75 px-1.5 py-0.5 font-mono text-[0.86em] text-zinc-900 dark:bg-zinc-800 dark:text-zinc-100"
            >
              {tok.content}
            </code>
          );
        }
        if (tok.type === 'bold') {
          return (
            <strong key={i} className="font-semibold">
              {tok.content}
            </strong>
          );
        }
        if (tok.type === 'italic') {
          return (
            <em key={i} className="italic">
              {tok.content}
            </em>
          );
        }
        if (tok.type === 'math') {
          try {
            const html = katex.renderToString(tok.content, {
              throwOnError: false,
              displayMode: false,
            });
            return <span key={i} dangerouslySetInnerHTML={{ __html: html }} />;
          } catch {
            return <span key={i}>{tok.content}</span>;
          }
        }
        return <Fragment key={i}>{tok.content}</Fragment>;
      })}
    </>
  );
}

interface ClozeQuestionInputProps {
  template: string;
  blanks: string[];
  bank: string[];
  bankOrder: number[];
  value: ClozeAnswerMap | null;
  language: QuizLanguage;
  disabled?: boolean;
  showReview?: boolean;
  onChange: (nextMap: ClozeAnswerMap) => void;
}

export function ClozeQuestionInput({
  template,
  blanks,
  bank,
  bankOrder,
  value,
  language,
  disabled = false,
  showReview = false,
  onChange,
}: ClozeQuestionInputProps) {
  const ui = getQuizUiText(language);
  const currentMap: ClozeAnswerMap = useMemo(() => value ?? {}, [value]);

  const orderedBankIndices = useMemo(
    () => (bankOrder.length === bank.length ? bankOrder : bank.map((_, i) => i)),
    [bankOrder, bank]
  );

  const segments = useMemo(
    () => parseClozeTemplate(template, blanks.length),
    [template, blanks.length]
  );

  const [activeBlank, setActiveBlank] = useState<number>(() => {
    const firstEmpty = blanks.findIndex((_, idx) => typeof currentMap[idx] !== 'number');
    return firstEmpty >= 0 ? firstEmpty : 0;
  });

  // Map bankIdx -> blankIdx for instant lookup & ghosted slot badges
  const bankUsageMap = useMemo(() => {
    const map = new Map<number, number>();
    for (let bIdx = 0; bIdx < blanks.length; bIdx++) {
      const assigned = currentMap[bIdx];
      if (typeof assigned === 'number') {
        map.set(assigned, bIdx);
      }
    }
    return map;
  }, [currentMap, blanks.length]);

  const filledCount = bankUsageMap.size;

  const findNextEmptyBlank = useCallback(
    (map: ClozeAnswerMap, afterIdx: number): number | null => {
      for (let step = 1; step <= blanks.length; step++) {
        const candidate = (afterIdx + step) % blanks.length;
        if (typeof map[candidate] !== 'number') return candidate;
      }
      return null;
    },
    [blanks.length]
  );

  const handleSelectChip = useCallback(
    (bankIdx: number) => {
      if (disabled) return;
      const usedByBlank = bankUsageMap.get(bankIdx);

      // Clicking an already-placed chip returns it cleanly to the bank and focuses that slot
      if (usedByBlank !== undefined) {
        const next: ClozeAnswerMap = { ...currentMap };
        delete next[usedByBlank];
        onChange(next);
        setActiveBlank(usedByBlank);
        return;
      }

      const targetBlank =
        activeBlank >= 0 && activeBlank < blanks.length ? activeBlank : 0;
      const next: ClozeAnswerMap = { ...currentMap, [targetBlank]: bankIdx };
      onChange(next);

      const nextEmpty = findNextEmptyBlank(next, targetBlank);
      if (nextEmpty !== null) {
        setActiveBlank(nextEmpty);
      }
    },
    [disabled, bankUsageMap, currentMap, onChange, activeBlank, blanks.length, findNextEmptyBlank]
  );

  const handleSlotClick = (blankIdx: number) => {
    if (disabled) return;
    if (typeof currentMap[blankIdx] === 'number' && activeBlank === blankIdx) {
      // Second tap on active filled slot clears it
      const next: ClozeAnswerMap = { ...currentMap };
      delete next[blankIdx];
      onChange(next);
      return;
    }
    setActiveBlank(blankIdx);
  };

  const handleClearSlot = (blankIdx: number) => {
    if (disabled) return;
    const next: ClozeAnswerMap = { ...currentMap };
    delete next[blankIdx];
    onChange(next);
    setActiveBlank(blankIdx);
  };

  const handleResetAll = () => {
    if (disabled) return;
    onChange({});
    setActiveBlank(0);
  };

  // Backspace clears active filled slot on desktop
  useEffect(() => {
    if (disabled) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Backspace') return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (typeof currentMap[activeBlank] === 'number') {
        e.preventDefault();
        const next: ClozeAnswerMap = { ...currentMap };
        delete next[activeBlank];
        onChange(next);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [disabled, activeBlank, currentMap, onChange]);

  return (
    <div className="space-y-4">
      {/* Header Instruction & Progress */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          {!disabled && filledCount < blanks.length
            ? `${ui.clozeActiveSlotHintPrefix} #${activeBlank + 1} · ${ui.clozeInstruction}`
            : ui.clozeInstruction}
        </p>
        <div className="flex items-center gap-2">
          <span className="font-mono text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">
            <RollingNumber value={filledCount} />/{blanks.length}
          </span>
          <AnimatePresence>
            {!disabled && filledCount > 0 && (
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
                <span>{ui.clozeClearAll}</span>
              </motion.button>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Inline Passage Canvas */}
      <div className="surface-control rounded-2xl p-4 sm:p-5">
        <div className="text-[15px] leading-[2.2] text-zinc-900 sm:text-base sm:leading-[2.3] dark:text-zinc-100">
          {segments.map((seg, idx) => {
            if (seg.kind === 'text') {
              return <ClozeInlineText key={`txt-${idx}`} text={seg.value} />;
            }

            const blankIdx = seg.blankIndex;
            const bankIdx = currentMap[blankIdx];
            const isFilled = typeof bankIdx === 'number' && bank[bankIdx] !== undefined;
            const chosenText = isFilled ? bank[bankIdx] : null;
            const expectedText = blanks[blankIdx] ?? '';
            const isActive = !disabled && activeBlank === blankIdx;

            const isCorrectSlot =
              showReview &&
              isFilled &&
              chosenText !== null &&
              chosenText.trim().toLowerCase() === expectedText.trim().toLowerCase();

            if (showReview) {
              return (
                <span
                  key={`blank-${blankIdx}`}
                  className="mx-1 inline-flex flex-wrap items-center gap-1 align-baseline"
                >
                  <span
                    className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-0.5 text-[13.5px] font-semibold leading-snug ${
                      isCorrectSlot
                        ? 'bg-emerald-100/90 text-emerald-900 ring-1 ring-emerald-500/40 dark:bg-emerald-500/20 dark:text-emerald-200'
                        : 'bg-rose-100/90 text-rose-900 ring-1 ring-rose-500/40 dark:bg-rose-500/20 dark:text-rose-200'
                    }`}
                  >
                    <span className="font-mono text-[10px] opacity-70">#{blankIdx + 1}</span>
                    <span className={!isCorrectSlot && isFilled ? 'line-through decoration-rose-500/80' : ''}>
                      {chosenText ?? ui.unansweredText}
                    </span>
                    {isCorrectSlot ? (
                      <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                    ) : (
                      <X className="h-3.5 w-3.5 text-rose-600 dark:text-rose-400" />
                    )}
                  </span>
                  {!isCorrectSlot && (
                    <span className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-2.5 py-0.5 text-[13px] font-semibold leading-snug text-white dark:bg-emerald-500">
                      <Check className="h-3 w-3" />
                      <span>{expectedText}</span>
                    </span>
                  )}
                </span>
              );
            }

            return (
              <span
                key={`blank-${blankIdx}`}
                className="mx-1 inline-flex items-center align-baseline"
              >
                <motion.button
                  type="button"
                  disabled={disabled}
                  whileTap={disabled ? undefined : { scale: 0.96 }}
                  transition={SPRING_SNAPPY}
                  onClick={() => handleSlotClick(blankIdx)}
                  aria-label={`${ui.clozeBlankLabelPrefix} ${blankIdx + 1}: ${
                    chosenText ?? ui.unansweredText
                  }`}
                  aria-current={isActive ? 'true' : undefined}
                  className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-xl px-2.5 py-1 text-[13.5px] font-semibold leading-snug transition-colors ${
                    isFilled
                      ? isActive
                        ? 'bg-cyan-600 text-white ring-2 ring-cyan-500/35 dark:bg-cyan-500 dark:text-zinc-950'
                        : 'bg-cyan-50 text-cyan-900 ring-1 ring-cyan-500/45 hover:bg-cyan-100/80 dark:bg-cyan-500/18 dark:text-cyan-200'
                      : isActive
                        ? 'border border-dashed border-cyan-500 bg-cyan-50/85 text-cyan-700 ring-2 ring-cyan-500/25 dark:bg-cyan-500/15 dark:text-cyan-300'
                        : 'border border-dashed border-zinc-300 bg-[var(--bg-surface)] text-zinc-400 hover:border-cyan-400 hover:text-cyan-600 dark:border-zinc-700 dark:bg-zinc-900/70 dark:text-zinc-500'
                  }`}
                >
                  <span
                    className={`rounded px-1 py-0.5 font-mono text-[10px] font-bold ${
                      isFilled && isActive
                        ? 'bg-white/25 text-white dark:bg-zinc-950/20 dark:text-zinc-950'
                        : 'bg-black/6 text-current dark:bg-white/10'
                    }`}
                  >
                    #{blankIdx + 1}
                  </span>
                  {isFilled ? (
                    <motion.span
                      key={`filled-${blankIdx}-${bankIdx}`}
                      initial={{ scale: 0.88, opacity: 0.5 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={SPRING_BOUNCY}
                    >
                      {chosenText}
                    </motion.span>
                  ) : (
                    <span className="inline-flex items-center gap-1 font-mono text-xs tracking-widest opacity-70">
                      <span>___</span>
                      {isActive && (
                        <motion.span
                          animate={{ opacity: [1, 0, 1] }}
                          transition={{ duration: 0.9, repeat: Infinity, ease: 'linear' }}
                          className="inline-block h-3.5 w-0.5 rounded-full bg-cyan-600 dark:bg-cyan-300"
                        />
                      )}
                    </span>
                  )}
                </motion.button>
                {isFilled && !disabled && (
                  <button
                    type="button"
                    onClick={() => handleClearSlot(blankIdx)}
                    aria-label={`Kosongkan rumpang ${blankIdx + 1}`}
                    className="-ml-1.5 inline-flex h-5 w-5 items-center justify-center rounded-full bg-zinc-900 text-white transition-transform hover:scale-110 hover:bg-rose-600 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-rose-500 dark:hover:text-white"
                  >
                    <X className="h-2.5 w-2.5" />
                  </button>
                )}
              </span>
            );
          })}
        </div>
      </div>

      {/* Word Bank Tray (Spatially Stable Chips) */}
      {!showReview && (
        <div className="rounded-2xl bg-[var(--bg-surface)] p-3.5 sm:p-4 dark:bg-zinc-900/65">
          <div className="mb-2.5 flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              <Puzzle className="h-3.5 w-3.5 text-cyan-600 dark:text-cyan-400" />
              <span>{ui.clozeWordBankTitle}</span>
            </span>
            <span className="font-mono text-[10.5px] text-zinc-400 dark:text-zinc-500">
              {bank.length - filledCount} tersedia
            </span>
          </div>

          <div className="flex flex-wrap gap-2">
            {orderedBankIndices.map((bankIdx) => {
              const label = bank[bankIdx];
              if (label === undefined) return null;
              const usedByBlank = bankUsageMap.get(bankIdx);
              const isUsed = usedByBlank !== undefined;

              return (
                <motion.button
                  key={`bank-${bankIdx}`}
                  whileHover={disabled ? undefined : { scale: isUsed ? 1.01 : 1.03, y: isUsed ? 0 : -1 }}
                  whileTap={disabled ? undefined : { scale: 0.95 }}
                  transition={SPRING_SNAPPY}
                  type="button"
                  disabled={disabled}
                  onClick={() => handleSelectChip(bankIdx)}
                  aria-pressed={isUsed}
                  className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors sm:text-[13.5px] ${
                    isUsed
                      ? 'border border-dashed border-zinc-300 bg-transparent text-zinc-400 hover:border-rose-300 hover:text-rose-500 dark:border-zinc-700 dark:text-zinc-500 dark:hover:border-rose-500/40 dark:hover:text-rose-400'
                      : 'surface-control text-zinc-800 ring-1 ring-zinc-200/80 hover:bg-cyan-50 hover:text-cyan-800 hover:ring-cyan-400/50 dark:text-zinc-100 dark:ring-zinc-800 dark:hover:bg-cyan-500/15 dark:hover:text-cyan-200'
                  }`}
                >
                  <span>{label}</span>
                  {isUsed && (
                    <span className="rounded-md bg-cyan-100/90 px-1.5 py-0.5 font-mono text-[10px] font-bold text-cyan-800 dark:bg-cyan-500/20 dark:text-cyan-300">
                      #{usedByBlank + 1}
                    </span>
                  )}
                </motion.button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
