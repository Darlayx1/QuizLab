import { motion } from 'framer-motion';
import {
  ArrowUpDown,
  Binary,
  CheckCircle2,
  FilePenLine,
  GitCompareArrows,
  ListChecks,
  TextCursorInput,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import {
  EASE_PREMIUM,
  SPRING_BOUNCY,
  SPRING_SNAPPY,
} from '../../constants/motion';
import { QUIZ_TYPES, formatPerQuestionSeconds, getSmartPerQuestionSeconds } from '../../constants/presets';
import { useDeviceProfile } from '../../hooks/useDeviceProfile';
import type { QuizType } from '../../types/quiz';
import { SwipeableSheet } from '../ui/SwipeableSheet';

interface QuizTypePickerModalProps {
  open: boolean;
  value: QuizType;
  onSelect: (type: QuizType) => void;
  onClose: () => void;
}

export function getQuizTypeVisual(type: QuizType) {
  switch (type) {
    case 'multiple_choice':
      return {
        icon: ListChecks,
        iconBg: 'bg-indigo-100/90 text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-300',
        activeRow:
          'bg-indigo-50/90 ring-1 ring-indigo-500/40 dark:bg-indigo-500/15 dark:ring-indigo-400/40',
        pill: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300',
        checkColor: 'text-indigo-600 dark:text-indigo-400',
        heroBg: 'bg-indigo-50/60 dark:bg-indigo-500/10',
        accentBar: 'from-indigo-500 to-violet-500',
      };
    case 'true_false':
      return {
        icon: Binary,
        iconBg: 'bg-sky-100/90 text-sky-600 dark:bg-sky-500/20 dark:text-sky-300',
        activeRow:
          'bg-sky-50/90 ring-1 ring-sky-500/40 dark:bg-sky-500/15 dark:ring-sky-400/40',
        pill: 'bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300',
        checkColor: 'text-sky-600 dark:text-sky-400',
        heroBg: 'bg-sky-50/60 dark:bg-sky-500/10',
        accentBar: 'from-sky-500 to-cyan-500',
      };
    case 'ordering':
      return {
        icon: ArrowUpDown,
        iconBg: 'bg-amber-100/90 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300',
        activeRow:
          'bg-amber-50/90 ring-1 ring-amber-500/40 dark:bg-amber-500/15 dark:ring-amber-400/40',
        pill: 'bg-amber-50 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300',
        checkColor: 'text-amber-600 dark:text-amber-400',
        heroBg: 'bg-amber-50/60 dark:bg-amber-500/10',
        accentBar: 'from-amber-500 to-orange-500',
      };
    case 'matching':
      return {
        icon: GitCompareArrows,
        iconBg: 'bg-emerald-100/90 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300',
        activeRow:
          'bg-emerald-50/90 ring-1 ring-emerald-500/40 dark:bg-emerald-500/15 dark:ring-emerald-400/40',
        pill: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
        checkColor: 'text-emerald-600 dark:text-emerald-400',
        heroBg: 'bg-emerald-50/60 dark:bg-emerald-500/10',
        accentBar: 'from-emerald-500 to-teal-500',
      };
    case 'short_answer':
      return {
        icon: TextCursorInput,
        iconBg: 'bg-violet-100/90 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300',
        activeRow:
          'bg-violet-50/90 ring-1 ring-violet-500/40 dark:bg-violet-500/15 dark:ring-violet-400/40',
        pill: 'bg-violet-50 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300',
        checkColor: 'text-violet-600 dark:text-violet-400',
        heroBg: 'bg-violet-50/60 dark:bg-violet-500/10',
        accentBar: 'from-violet-500 to-purple-500',
      };
    case 'essay':
      return {
        icon: FilePenLine,
        iconBg: 'bg-fuchsia-100/90 text-fuchsia-700 dark:bg-fuchsia-500/20 dark:text-fuchsia-300',
        activeRow:
          'bg-fuchsia-50/90 ring-1 ring-fuchsia-500/40 dark:bg-fuchsia-500/15 dark:ring-fuchsia-400/40',
        pill: 'bg-fuchsia-50 text-fuchsia-700 dark:bg-fuchsia-500/15 dark:text-fuchsia-300',
        checkColor: 'text-fuchsia-600 dark:text-fuchsia-400',
        heroBg: 'bg-fuchsia-50/60 dark:bg-fuchsia-500/10',
        accentBar: 'from-fuchsia-500 to-pink-500',
      };
  }
}

/**
 * Miniature flat mechanic preview illustrating each question format at a glance.
 * Comes subtly alive when active or hovered.
 */
export function QuizTypeMiniPreview({
  type,
  animated = false,
}: {
  type: QuizType;
  animated?: boolean;
}) {
  switch (type) {
    case 'multiple_choice':
      return (
        <div aria-hidden="true" className="flex w-[84px] flex-col gap-1">
          {['A', 'B', 'C'].map((letter) => (
            <motion.div
              key={letter}
              animate={
                animated && letter === 'B'
                  ? { scale: [1, 1.05, 1], x: [0, 2, 0] }
                  : undefined
              }
              transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
              className={`flex items-center gap-1.5 rounded-md px-1.5 py-0.5 ${
                letter === 'B'
                  ? 'bg-indigo-500/15 dark:bg-indigo-500/25'
                  : 'bg-white/90 dark:bg-zinc-900/80'
              }`}
            >
              <span
                className={`font-mono text-[8px] font-bold ${
                  letter === 'B'
                    ? 'text-indigo-600 dark:text-indigo-300'
                    : 'text-zinc-400 dark:text-zinc-500'
                }`}
              >
                {letter}
              </span>
              <span
                className={`h-1 flex-1 rounded-full ${
                  letter === 'B'
                    ? 'bg-indigo-500/70 dark:bg-indigo-300/70'
                    : 'bg-zinc-200 dark:bg-zinc-700'
                }`}
              />
            </motion.div>
          ))}
        </div>
      );

    case 'true_false':
      return (
        <div aria-hidden="true" className="grid w-[84px] grid-cols-2 gap-1.5">
          <motion.div
            animate={animated ? { scale: [1, 1.06, 1], y: [0, -1.5, 0] } : undefined}
            transition={{ duration: 1.7, repeat: Infinity, ease: 'easeInOut' }}
            className="flex flex-col items-center justify-center rounded-lg bg-sky-500/15 py-2 dark:bg-sky-500/20"
          >
            <span className="font-mono text-[10px] font-bold text-sky-600 dark:text-sky-300">✓</span>
            <span className="mt-0.5 text-[8px] font-semibold text-sky-700 dark:text-sky-300">Benar</span>
          </motion.div>
          <div className="flex flex-col items-center justify-center rounded-lg bg-white/90 py-2 dark:bg-zinc-900/80">
            <span className="font-mono text-[10px] font-bold text-zinc-400 dark:text-zinc-500">✕</span>
            <span className="mt-0.5 text-[8px] font-medium text-zinc-500 dark:text-zinc-400">Salah</span>
          </div>
        </div>
      );

    case 'ordering':
      return (
        <div aria-hidden="true" className="flex w-[84px] flex-col gap-1">
          {[1, 2, 3].map((step) => (
            <motion.div
              key={step}
              animate={
                animated && step === 2
                  ? { x: [2, 6, 2], y: [0, -1.5, 0] }
                  : undefined
              }
              transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
              className={`flex items-center gap-1.5 rounded-md px-1.5 py-0.5 ${
                step === 2
                  ? 'translate-x-1 bg-amber-500/15 dark:bg-amber-500/20'
                  : 'bg-white/90 dark:bg-zinc-900/80'
              }`}
            >
              <span className="font-mono text-[8px] font-bold text-amber-600 dark:text-amber-300">
                #{step}
              </span>
              <span className="h-1 flex-1 rounded-full bg-zinc-300/90 dark:bg-zinc-700" />
            </motion.div>
          ))}
        </div>
      );

    case 'matching':
      return (
        <svg aria-hidden="true" viewBox="0 0 88 46" className="h-[44px] w-[84px]">
          <rect x="2" y="4" width="26" height="10" rx="4" className="fill-emerald-500/20" />
          <rect x="2" y="18" width="26" height="10" rx="4" className="fill-zinc-200/80 dark:fill-zinc-800" />
          <rect x="2" y="32" width="26" height="10" rx="4" className="fill-zinc-200/80 dark:fill-zinc-800" />
          <rect x="60" y="4" width="26" height="10" rx="4" className="fill-zinc-200/80 dark:fill-zinc-800" />
          <rect x="60" y="18" width="26" height="10" rx="4" className="fill-emerald-500/20" />
          <rect x="60" y="32" width="26" height="10" rx="4" className="fill-zinc-200/80 dark:fill-zinc-800" />
          <motion.path
            d="M29 9 C44 9, 44 23, 59 23"
            fill="none"
            className="stroke-emerald-500"
            strokeWidth="1.8"
            strokeLinecap="round"
            initial={false}
            animate={animated ? { pathLength: [0.15, 1, 1], opacity: [0.5, 1, 0.85] } : { pathLength: 1, opacity: 1 }}
            transition={
              animated
                ? { duration: 1.8, repeat: Infinity, ease: EASE_PREMIUM }
                : { duration: 0.2 }
            }
          />
          <path d="M29 23 C44 23, 44 9, 59 9" fill="none" className="stroke-zinc-300 dark:stroke-zinc-700" strokeWidth="1.2" strokeDasharray="2 2" />
        </svg>
      );

    case 'short_answer':
      return (
        <div aria-hidden="true" className="flex w-[84px] flex-col gap-1.5 rounded-lg bg-white/90 p-2 dark:bg-zinc-900/90">
          <div className="h-1.5 w-10 rounded-full bg-zinc-200 dark:bg-zinc-700" />
          <div className="flex items-center gap-0.5 rounded bg-violet-500/15 px-1.5 py-1">
            <motion.span
              animate={animated ? { width: ['20px', '38px', '32px'] } : undefined}
              transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
              className="h-1.5 w-9 rounded-full bg-violet-500/75 dark:bg-violet-300/80"
            />
            <motion.span
              animate={animated ? { opacity: [1, 0, 1] } : undefined}
              transition={{ duration: 0.9, repeat: Infinity, ease: 'linear' }}
              className="h-2.5 w-0.5 bg-violet-600 dark:bg-violet-300"
            />
          </div>
        </div>
      );

    case 'essay':
      return (
        <div aria-hidden="true" className="flex w-[84px] flex-col gap-1 rounded-lg bg-white/90 p-2 dark:bg-zinc-900/90">
          <motion.div
            animate={animated ? { scaleX: [0.65, 1, 0.85] } : undefined}
            transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
            style={{ transformOrigin: 'left' }}
            className="h-1 w-full rounded-full bg-fuchsia-400/75 dark:bg-fuchsia-400/60"
          />
          <div className="h-1 w-4/5 rounded-full bg-zinc-300 dark:bg-zinc-700" />
          <div className="h-1 w-11/12 rounded-full bg-zinc-300 dark:bg-zinc-700" />
          <div className="mt-0.5 flex items-center gap-1">
            {[0, 1, 2].map((dot) => (
              <motion.span
                key={dot}
                animate={
                  animated
                    ? { scale: [0.8, 1.3, 0.8], opacity: [0.45, 1, 0.45] }
                    : undefined
                }
                transition={{
                  duration: 1.4,
                  delay: dot * 0.25,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }}
                className={`h-1.5 w-1.5 rounded-full ${
                  dot === 0
                    ? 'bg-fuchsia-500'
                    : dot === 1
                      ? 'bg-fuchsia-400/75'
                      : 'bg-zinc-300 dark:bg-zinc-700'
                }`}
              />
            ))}
          </div>
        </div>
      );
  }
}

export function QuizTypePickerModal({
  open,
  value,
  onSelect,
  onClose,
}: QuizTypePickerModalProps) {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const triggerRestoreRef = useRef<HTMLElement | null>(null);
  const [hoveredType, setHoveredType] = useState<QuizType | null>(null);
  const device = useDeviceProfile();

  // Body scroll lock, Escape close, Focus trap, and Focus restoration
  useEffect(() => {
    if (!open) return;

    triggerRestoreRef.current = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const rafId = window.requestAnimationFrame(() => {
      const container = dialogRef.current;
      if (!container) return;
      const selectedBtn = container.querySelector<HTMLElement>('[role="radio"][aria-checked="true"]');
      const firstFocusable = container.querySelector<HTMLElement>(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
      );
      (selectedBtn ?? firstFocusable)?.focus();
    });

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }

      if (e.key === 'Tab') {
        const container = dialogRef.current;
        if (!container) return;
        const focusables = Array.from(
          container.querySelectorAll<HTMLElement>(
            'button:not([disabled]), [href], input:not([disabled]), [tabindex]:not([tabindex="-1"])'
          )
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];

        if (e.shiftKey) {
          if (document.activeElement === first || !container.contains(document.activeElement)) {
            e.preventDefault();
            last.focus();
          }
        } else if (document.activeElement === last || !container.contains(document.activeElement)) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
      triggerRestoreRef.current?.focus();
    };
  }, [open, onClose]);

  const handleChoose = (type: QuizType) => {
    onSelect(type);
    onClose();
  };

  return (
    <SwipeableSheet
      open={open}
      mode={device.isMobile ? 'sheet' : 'modal'}
      onClose={onClose}
      ariaLabelledBy="quiz-type-modal-title"
      panelRef={dialogRef}
      panelClassName="flex max-h-[86dvh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl border border-zinc-200 bg-white sm:rounded-3xl dark:border-zinc-800 dark:bg-zinc-900"
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-zinc-100 px-5 py-4 sm:px-6 dark:border-zinc-800">
        <div>
          <h2
            id="quiz-type-modal-title"
            className="font-display text-base font-bold text-zinc-950 sm:text-lg dark:text-zinc-50"
          >
            Pilih Tipe Pertanyaan
          </h2>
          <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
            6 format asesmen interaktif dengan estimasi durasi otomatis
          </p>
        </div>
        <motion.button
          whileHover={{ scale: 1.06, rotate: 90 }}
          whileTap={{ scale: 0.9 }}
          transition={SPRING_SNAPPY}
          type="button"
          onClick={onClose}
          aria-label="Tutup daftar tipe pertanyaan"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--bg-surface)] text-zinc-500 transition-colors hover:bg-zinc-200/80 hover:text-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
        >
          <X className="h-4 w-4" />
        </motion.button>
      </div>

      {/* Strict 1-Column List of 6 Quiz Types */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-5">
        <div
          role="radiogroup"
          aria-labelledby="quiz-type-modal-title"
          className="grid grid-cols-1 gap-2.5"
        >
          {QUIZ_TYPES.map((item, idx) => {
            const selected = value === item.id;
            const visual = getQuizTypeVisual(item.id);
            const Icon = visual.icon;
            const smartSec = getSmartPerQuestionSeconds(item.id);
            const isPreviewLive = selected || hoveredType === item.id;

            return (
              <motion.button
                key={item.id}
                type="button"
                role="radio"
                aria-checked={selected}
                aria-labelledby={`quiz-type-${item.id}-label`}
                aria-describedby={`quiz-type-${item.id}-desc`}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ ...SPRING_SNAPPY, delay: idx * 0.028 }}
                whileHover={{ scale: 1.008 }}
                whileTap={{ scale: 0.99 }}
                onMouseEnter={() => setHoveredType(item.id)}
                onMouseLeave={() => setHoveredType((prev) => (prev === item.id ? null : prev))}
                onFocus={() => setHoveredType(item.id)}
                onClick={() => handleChoose(item.id)}
                className={`group flex w-full items-center justify-between gap-4 rounded-2xl p-4 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                  selected
                    ? visual.activeRow
                    : 'bg-[var(--bg-surface)] hover:bg-zinc-200/65 dark:hover:bg-zinc-800/80'
                }`}
              >
                <div className="flex min-w-0 flex-1 items-start gap-3">
                  <span
                    className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-105 ${visual.iconBg}`}
                  >
                    <Icon className="h-4.5 w-4.5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        id={`quiz-type-${item.id}-label`}
                        className="font-display text-sm font-bold text-zinc-950 dark:text-zinc-50"
                      >
                        {item.label}
                      </span>
                      <span
                        className={`rounded-md px-2 py-0.5 text-[10px] font-semibold ${visual.pill}`}
                      >
                        {item.evaluationLabel}
                      </span>
                      <span className="rounded-md bg-white/85 px-1.5 py-0.5 font-mono text-[10px] font-medium text-zinc-500 dark:bg-zinc-900 dark:text-zinc-400">
                        ~{formatPerQuestionSeconds(smartSec)}/soal
                      </span>
                    </div>
                    <p
                      id={`quiz-type-${item.id}-desc`}
                      className="mt-1 text-xs leading-relaxed text-zinc-600 dark:text-zinc-300"
                    >
                      {item.description}
                    </p>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-zinc-400 dark:text-zinc-500">
                      {item.detailHint}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-3">
                  <div className="hidden transition-transform duration-200 group-hover:scale-105 sm:block">
                    <QuizTypeMiniPreview type={item.id} animated={isPreviewLive} />
                  </div>
                  <div className="flex h-6 w-6 items-center justify-center">
                    {selected && (
                      <motion.span
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={SPRING_BOUNCY}
                      >
                        <CheckCircle2
                          aria-hidden="true"
                          className={`h-5 w-5 ${visual.checkColor}`}
                        />
                      </motion.span>
                    )}
                  </div>
                </div>
              </motion.button>
            );
          })}
        </div>
      </div>
    </SwipeableSheet>
  );
}
