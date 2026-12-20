import { AnimatePresence, motion } from 'framer-motion';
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
import { useEffect, useRef } from 'react';
import { QUIZ_TYPES } from '../../constants/presets';
import type { QuizType } from '../../types/quiz';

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
        ring: 'border-indigo-500 border-b-indigo-700 bg-indigo-50/55 ring-indigo-500/15 dark:border-indigo-400 dark:border-b-indigo-600 dark:bg-indigo-500/12',
        pill: 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200/70 dark:bg-indigo-500/15 dark:text-indigo-300 dark:ring-indigo-500/30',
        checkColor: 'text-indigo-600 dark:text-indigo-400',
        heroGradient:
          'from-indigo-50/85 via-white to-violet-50/50 dark:from-indigo-950/45 dark:via-zinc-900 dark:to-violet-950/25',
        ticketGlow:
          'from-indigo-500/14 via-violet-500/8 to-transparent dark:from-indigo-500/22 dark:via-violet-500/12',
        ambientClass: 'bg-indigo-500/[0.06] dark:bg-indigo-500/[0.12]',
        accentBar: 'from-indigo-500 to-violet-500',
      };
    case 'true_false':
      return {
        icon: Binary,
        iconBg: 'bg-sky-100/90 text-sky-600 dark:bg-sky-500/20 dark:text-sky-300',
        ring: 'border-sky-500 border-b-sky-700 bg-sky-50/55 ring-sky-500/15 dark:border-sky-400 dark:border-b-sky-600 dark:bg-sky-500/12',
        pill: 'bg-sky-50 text-sky-700 ring-1 ring-sky-200/70 dark:bg-sky-500/15 dark:text-sky-300 dark:ring-sky-500/30',
        checkColor: 'text-sky-600 dark:text-sky-400',
        heroGradient:
          'from-sky-50/85 via-white to-cyan-50/50 dark:from-sky-950/45 dark:via-zinc-900 dark:to-cyan-950/25',
        ticketGlow:
          'from-sky-500/14 via-cyan-500/8 to-transparent dark:from-sky-500/22 dark:via-cyan-500/12',
        ambientClass: 'bg-sky-500/[0.06] dark:bg-sky-500/[0.12]',
        accentBar: 'from-sky-500 to-cyan-500',
      };
    case 'ordering':
      return {
        icon: ArrowUpDown,
        iconBg: 'bg-amber-100/90 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300',
        ring: 'border-amber-500 border-b-amber-700 bg-amber-50/55 ring-amber-500/15 dark:border-amber-400 dark:border-b-amber-600 dark:bg-amber-500/12',
        pill: 'bg-amber-50 text-amber-800 ring-1 ring-amber-200/70 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-500/30',
        checkColor: 'text-amber-600 dark:text-amber-400',
        heroGradient:
          'from-amber-50/85 via-white to-orange-50/50 dark:from-amber-950/40 dark:via-zinc-900 dark:to-orange-950/20',
        ticketGlow:
          'from-amber-500/14 via-orange-500/8 to-transparent dark:from-amber-500/22 dark:via-orange-500/12',
        ambientClass: 'bg-amber-500/[0.06] dark:bg-amber-500/[0.12]',
        accentBar: 'from-amber-500 to-orange-500',
      };
    case 'matching':
      return {
        icon: GitCompareArrows,
        iconBg: 'bg-emerald-100/90 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300',
        ring: 'border-emerald-500 border-b-emerald-700 bg-emerald-50/55 ring-emerald-500/15 dark:border-emerald-400 dark:border-b-emerald-600 dark:bg-emerald-500/12',
        pill: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/70 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-500/30',
        checkColor: 'text-emerald-600 dark:text-emerald-400',
        heroGradient:
          'from-emerald-50/85 via-white to-teal-50/50 dark:from-emerald-950/40 dark:via-zinc-900 dark:to-teal-950/20',
        ticketGlow:
          'from-emerald-500/14 via-teal-500/8 to-transparent dark:from-emerald-500/22 dark:via-teal-500/12',
        ambientClass: 'bg-emerald-500/[0.06] dark:bg-emerald-500/[0.12]',
        accentBar: 'from-emerald-500 to-teal-500',
      };
    case 'short_answer':
      return {
        icon: TextCursorInput,
        iconBg: 'bg-violet-100/90 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300',
        ring: 'border-violet-500 border-b-violet-700 bg-violet-50/55 ring-violet-500/15 dark:border-violet-400 dark:border-b-violet-600 dark:bg-violet-500/12',
        pill: 'bg-violet-50 text-violet-700 ring-1 ring-violet-200/70 dark:bg-violet-500/15 dark:text-violet-300 dark:ring-violet-500/30',
        checkColor: 'text-violet-600 dark:text-violet-400',
        heroGradient:
          'from-violet-50/85 via-white to-purple-50/50 dark:from-violet-950/40 dark:via-zinc-900 dark:to-purple-950/20',
        ticketGlow:
          'from-violet-500/14 via-purple-500/8 to-transparent dark:from-violet-500/22 dark:via-purple-500/12',
        ambientClass: 'bg-violet-500/[0.06] dark:bg-violet-500/[0.12]',
        accentBar: 'from-violet-500 to-purple-500',
      };
    case 'essay':
      return {
        icon: FilePenLine,
        iconBg: 'bg-fuchsia-100/90 text-fuchsia-700 dark:bg-fuchsia-500/20 dark:text-fuchsia-300',
        ring: 'border-fuchsia-500 border-b-fuchsia-700 bg-fuchsia-50/55 ring-fuchsia-500/15 dark:border-fuchsia-400 dark:border-b-fuchsia-600 dark:bg-fuchsia-500/12',
        pill: 'bg-fuchsia-50 text-fuchsia-700 ring-1 ring-fuchsia-200/70 dark:bg-fuchsia-500/15 dark:text-fuchsia-300 dark:ring-fuchsia-500/30',
        checkColor: 'text-fuchsia-600 dark:text-fuchsia-400',
        heroGradient:
          'from-fuchsia-50/85 via-white to-pink-50/50 dark:from-fuchsia-950/40 dark:via-zinc-900 dark:to-pink-950/20',
        ticketGlow:
          'from-fuchsia-500/14 via-pink-500/8 to-transparent dark:from-fuchsia-500/22 dark:via-pink-500/12',
        ambientClass: 'bg-fuchsia-500/[0.06] dark:bg-fuchsia-500/[0.12]',
        accentBar: 'from-fuchsia-500 to-pink-500',
      };
  }
}

/**
 * Miniature tactile mechanic preview illustrating each question format at a glance.
 */
export function QuizTypeMiniPreview({ type }: { type: QuizType }) {
  switch (type) {
    case 'multiple_choice':
      return (
        <div aria-hidden="true" className="flex w-[88px] flex-col gap-1">
          {['A', 'B', 'C'].map((letter) => (
            <div
              key={letter}
              className={`flex items-center gap-1.5 rounded-md border px-1.5 py-0.5 ${
                letter === 'B'
                  ? 'border-indigo-400 bg-indigo-500/15 dark:border-indigo-400/60 dark:bg-indigo-500/25'
                  : 'border-zinc-200/80 bg-white/80 dark:border-zinc-800 dark:bg-zinc-900/80'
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
            </div>
          ))}
        </div>
      );

    case 'true_false':
      return (
        <div aria-hidden="true" className="grid w-[88px] grid-cols-2 gap-1.5">
          <div className="flex flex-col items-center justify-center rounded-lg border border-sky-400/80 bg-sky-500/15 py-2 dark:border-sky-400/50 dark:bg-sky-500/20">
            <span className="font-mono text-[10px] font-bold text-sky-600 dark:text-sky-300">✓</span>
            <span className="mt-0.5 text-[8px] font-semibold text-sky-700 dark:text-sky-300">Benar</span>
          </div>
          <div className="flex flex-col items-center justify-center rounded-lg border border-zinc-200/90 bg-white/80 py-2 dark:border-zinc-800 dark:bg-zinc-900/80">
            <span className="font-mono text-[10px] font-bold text-zinc-400 dark:text-zinc-500">✕</span>
            <span className="mt-0.5 text-[8px] font-medium text-zinc-500 dark:text-zinc-400">Salah</span>
          </div>
        </div>
      );

    case 'ordering':
      return (
        <div aria-hidden="true" className="flex w-[88px] flex-col gap-1">
          {[1, 2, 3].map((step) => (
            <div
              key={step}
              className={`flex items-center gap-1.5 rounded-md border px-1.5 py-0.5 ${
                step === 2
                  ? 'translate-x-1 border-amber-400 bg-amber-500/15 shadow-2xs dark:border-amber-400/60 dark:bg-amber-500/20'
                  : 'border-zinc-200/80 bg-white/80 dark:border-zinc-800 dark:bg-zinc-900/80'
              }`}
            >
              <span className="font-mono text-[8px] font-bold text-amber-600 dark:text-amber-300">
                #{step}
              </span>
              <span className="h-1 flex-1 rounded-full bg-zinc-300/90 dark:bg-zinc-700" />
            </div>
          ))}
        </div>
      );

    case 'matching':
      return (
        <svg aria-hidden="true" viewBox="0 0 88 46" className="h-[46px] w-[88px]">
          <rect x="2" y="4" width="26" height="10" rx="4" className="fill-emerald-500/20 stroke-emerald-500" strokeWidth="1" />
          <rect x="2" y="18" width="26" height="10" rx="4" className="fill-zinc-200/70 stroke-zinc-300 dark:fill-zinc-800 dark:stroke-zinc-700" strokeWidth="1" />
          <rect x="2" y="32" width="26" height="10" rx="4" className="fill-zinc-200/70 stroke-zinc-300 dark:fill-zinc-800 dark:stroke-zinc-700" strokeWidth="1" />
          <rect x="60" y="4" width="26" height="10" rx="4" className="fill-zinc-200/70 stroke-zinc-300 dark:fill-zinc-800 dark:stroke-zinc-700" strokeWidth="1" />
          <rect x="60" y="18" width="26" height="10" rx="4" className="fill-emerald-500/20 stroke-emerald-500" strokeWidth="1" />
          <rect x="60" y="32" width="26" height="10" rx="4" className="fill-zinc-200/70 stroke-zinc-300 dark:fill-zinc-800 dark:stroke-zinc-700" strokeWidth="1" />
          <path d="M29 9 C44 9, 44 23, 59 23" fill="none" className="stroke-emerald-500" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M29 23 C44 23, 44 9, 59 9" fill="none" className="stroke-zinc-300 dark:stroke-zinc-700" strokeWidth="1.2" strokeDasharray="2 2" />
        </svg>
      );

    case 'short_answer':
      return (
        <div aria-hidden="true" className="flex w-[88px] flex-col gap-1.5 rounded-lg border border-violet-300/70 bg-white/85 p-2 dark:border-violet-500/35 dark:bg-zinc-900/90">
          <div className="h-1.5 w-10 rounded-full bg-zinc-200 dark:bg-zinc-700" />
          <div className="flex items-center gap-0.5 rounded border border-violet-400/70 bg-violet-50/70 px-1.5 py-1 dark:bg-violet-500/15">
            <span className="h-1.5 w-9 rounded-full bg-violet-500/75 dark:bg-violet-300/80" />
            <span className="h-2.5 w-0.5 bg-violet-600 dark:bg-violet-300" />
          </div>
        </div>
      );

    case 'essay':
      return (
        <div aria-hidden="true" className="flex w-[88px] flex-col gap-1 rounded-lg border border-fuchsia-300/70 bg-white/85 p-2 dark:border-fuchsia-500/35 dark:bg-zinc-900/90">
          <div className="h-1 w-full rounded-full bg-fuchsia-400/75 dark:bg-fuchsia-400/60" />
          <div className="h-1 w-4/5 rounded-full bg-zinc-300 dark:bg-zinc-700" />
          <div className="h-1 w-11/12 rounded-full bg-zinc-300 dark:bg-zinc-700" />
          <div className="mt-0.5 flex items-center gap-1">
            <span className="h-1.5 w-1.5 rounded-full bg-fuchsia-500" />
            <span className="h-1.5 w-1.5 rounded-full bg-fuchsia-400/70" />
            <span className="h-1.5 w-1.5 rounded-full bg-zinc-300 dark:bg-zinc-700" />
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

  // Body scroll lock, Escape close, Focus trap, and Focus restoration
  useEffect(() => {
    if (!open) return;

    triggerRestoreRef.current = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    // Move focus into dialog (prefer currently selected option)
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
    <AnimatePresence>
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="quiz-type-modal-title"
          className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-zinc-950/55 backdrop-blur-xs"
          />

          <motion.div
            ref={dialogRef}
            initial={{ opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 420, damping: 34 }}
            className="relative z-10 flex max-h-[86dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl border border-zinc-200 bg-white shadow-2xl sm:rounded-3xl dark:border-zinc-800 dark:bg-zinc-900"
          >
            {/* Mobile handle */}
            <div className="mx-auto mt-3 h-1 w-10 rounded-full bg-zinc-300 sm:hidden dark:bg-zinc-700" />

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
                  6 format asesmen interaktif — dari penilaian instan hingga skor parsial & rubrik AI
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup daftar tipe pertanyaan"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-zinc-200 text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:border-zinc-800 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Grid of 6 Quiz Types */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6">
              <div
                role="radiogroup"
                aria-labelledby="quiz-type-modal-title"
                className="grid grid-cols-1 gap-3 sm:grid-cols-2"
              >
                {QUIZ_TYPES.map((item) => {
                  const selected = value === item.id;
                  const visual = getQuizTypeVisual(item.id);
                  const Icon = visual.icon;
                  const hasFooterBadges = Boolean(item.badgeText || item.supportsPartialCredit);

                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      aria-labelledby={`quiz-type-${item.id}-label`}
                      aria-describedby={`quiz-type-${item.id}-desc`}
                      onClick={() => handleChoose(item.id)}
                      className={`tactile-key group flex flex-col justify-between rounded-2xl border p-4 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-1 dark:focus-visible:ring-offset-zinc-900 ${
                        selected
                          ? `${visual.ring} ring-2`
                          : 'border-zinc-200/90 border-b-zinc-300/90 bg-white hover:border-zinc-300 hover:bg-zinc-50/70 dark:border-zinc-800 dark:border-b-zinc-950 dark:bg-zinc-950/60 dark:hover:border-zinc-700 dark:hover:bg-zinc-900'
                      }`}
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2.5">
                          <div className="flex items-center gap-2.5">
                            <span
                              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-105 ${visual.iconBg}`}
                            >
                              <Icon className="h-4.5 w-4.5" />
                            </span>
                            <div>
                              <span
                                id={`quiz-type-${item.id}-label`}
                                className="block font-display text-sm font-bold text-zinc-950 dark:text-zinc-50"
                              >
                                {item.label}
                              </span>
                              <span className="text-[11px] font-medium text-zinc-400 dark:text-zinc-500">
                                {item.evaluationLabel}
                              </span>
                            </div>
                          </div>
                          {selected && (
                            <CheckCircle2
                              aria-hidden="true"
                              className={`h-5 w-5 shrink-0 ${visual.checkColor}`}
                            />
                          )}
                        </div>

                        <p
                          id={`quiz-type-${item.id}-desc`}
                          className="mt-2.5 text-xs leading-relaxed text-zinc-600 dark:text-zinc-300"
                        >
                          {item.description}
                        </p>
                        <p className="mt-1 text-[11px] leading-relaxed text-zinc-400 dark:text-zinc-500">
                          {item.detailHint}
                        </p>
                      </div>

                      {hasFooterBadges && (
                        <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-zinc-100 pt-2.5 dark:border-zinc-800/80">
                          {item.badgeText && (
                            <span
                              className={`rounded-md px-2 py-0.5 text-[10px] font-semibold ${visual.pill}`}
                            >
                              {item.badgeText}
                            </span>
                          )}
                          {item.supportsPartialCredit && (
                            <span className="rounded-md bg-zinc-100 px-2 py-0.5 text-[10px] font-medium text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                              Status Sebagian Tepat
                            </span>
                          )}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
