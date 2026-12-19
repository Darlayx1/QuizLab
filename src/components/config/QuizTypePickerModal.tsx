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
import { useEffect } from 'react';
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
        iconBg: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400',
        ring: 'border-indigo-500 bg-indigo-50/50 ring-indigo-500/15 dark:border-indigo-400 dark:bg-indigo-500/10',
        pill: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300',
      };
    case 'true_false':
      return {
        icon: Binary,
        iconBg: 'bg-sky-50 text-sky-600 dark:bg-sky-500/15 dark:text-sky-400',
        ring: 'border-sky-500 bg-sky-50/50 ring-sky-500/15 dark:border-sky-400 dark:bg-sky-500/10',
        pill: 'bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300',
      };
    case 'ordering':
      return {
        icon: ArrowUpDown,
        iconBg: 'bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400',
        ring: 'border-amber-500 bg-amber-50/50 ring-amber-500/15 dark:border-amber-400 dark:bg-amber-500/10',
        pill: 'bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300',
      };
    case 'matching':
      return {
        icon: GitCompareArrows,
        iconBg: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400',
        ring: 'border-emerald-500 bg-emerald-50/50 ring-emerald-500/15 dark:border-emerald-400 dark:bg-emerald-500/10',
        pill: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
      };
    case 'short_answer':
      return {
        icon: TextCursorInput,
        iconBg: 'bg-violet-50 text-violet-600 dark:bg-violet-500/15 dark:text-violet-400',
        ring: 'border-violet-500 bg-violet-50/50 ring-violet-500/15 dark:border-violet-400 dark:bg-violet-500/10',
        pill: 'bg-violet-50 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300',
      };
    case 'essay':
      return {
        icon: FilePenLine,
        iconBg: 'bg-fuchsia-50 text-fuchsia-600 dark:bg-fuchsia-500/15 dark:text-fuchsia-400',
        ring: 'border-fuchsia-500 bg-fuchsia-50/50 ring-fuchsia-500/15 dark:border-fuchsia-400 dark:bg-fuchsia-500/10',
        pill: 'bg-fuchsia-50 text-fuchsia-700 dark:bg-fuchsia-500/15 dark:text-fuchsia-300',
      };
  }
}

export function QuizTypePickerModal({
  open,
  value,
  onSelect,
  onClose,
}: QuizTypePickerModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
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
          aria-label="Pilih tipe pertanyaan"
          className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-zinc-950/50 backdrop-blur-xs"
          />

          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 400, damping: 34 }}
            className="relative z-10 flex max-h-[86dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl border border-zinc-200 bg-white shadow-2xl sm:rounded-3xl dark:border-zinc-800 dark:bg-zinc-900"
          >
            {/* Mobile handle */}
            <div className="mx-auto mt-3 h-1 w-10 rounded-full bg-zinc-300 sm:hidden dark:bg-zinc-700" />

            {/* Header */}
            <div className="flex items-center justify-between border-b border-zinc-100 px-5 py-4 sm:px-6 dark:border-zinc-800">
              <div>
                <h2 className="font-display text-base font-bold text-zinc-950 sm:text-lg dark:text-zinc-50">
                  Pilih Tipe Pertanyaan
                </h2>
                <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                  6 format asesmen dari penilaian instan hingga nilai parsial & evaluasi AI
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup daftar tipe pertanyaan"
                className="rounded-xl border border-zinc-200 p-2 text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:border-zinc-800 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Grid of 6 Quiz Types */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {QUIZ_TYPES.map((item) => {
                  const selected = value === item.id;
                  const visual = getQuizTypeVisual(item.id);
                  const Icon = visual.icon;

                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleChoose(item.id)}
                      className={`group flex flex-col justify-between rounded-2xl border p-4 text-left transition-all active:scale-[0.99] ${
                        selected
                          ? `${visual.ring} ring-2`
                          : 'border-zinc-200/90 bg-white hover:border-zinc-300 hover:bg-zinc-50/70 dark:border-zinc-800 dark:bg-zinc-950/60 dark:hover:border-zinc-700 dark:hover:bg-zinc-900'
                      }`}
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2.5">
                          <div className="flex items-center gap-2.5">
                            <span
                              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${visual.iconBg}`}
                            >
                              <Icon className="h-4.5 w-4.5" />
                            </span>
                            <div>
                              <span className="block font-display text-sm font-bold text-zinc-950 dark:text-zinc-50">
                                {item.label}
                              </span>
                              <span className="text-[11px] font-medium text-zinc-400 dark:text-zinc-500">
                                {item.evaluationLabel}
                              </span>
                            </div>
                          </div>
                          {selected && (
                            <CheckCircle2 className="h-4.5 w-4.5 shrink-0 text-indigo-600 dark:text-indigo-400" />
                          )}
                        </div>

                        <p className="mt-2.5 text-xs leading-relaxed text-zinc-600 dark:text-zinc-300">
                          {item.description}
                        </p>
                        <p className="mt-1 text-[11px] leading-relaxed text-zinc-400 dark:text-zinc-500">
                          {item.detailHint}
                        </p>
                      </div>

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
