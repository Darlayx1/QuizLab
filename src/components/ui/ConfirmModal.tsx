import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, X } from 'lucide-react';
import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  MODAL_OVERLAY_VARIANTS,
  MODAL_WINDOW_VARIANTS,
  SPRING_BOUNCY,
  SPRING_SNAPPY,
} from '../../constants/motion';

interface ConfirmModalProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel?: string;
  tone?: 'default' | 'danger';
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmModal({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel = 'Batal',
  tone = 'default',
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onCancel]);

  const modalNode = (
    <AnimatePresence>
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <motion.div
            variants={MODAL_OVERLAY_VARIANTS}
            initial="initial"
            animate="animate"
            exit="exit"
            onClick={onCancel}
            className="fixed inset-0 bg-zinc-950/45 backdrop-blur-sm"
          />

          <motion.div
            variants={MODAL_WINDOW_VARIANTS}
            initial="initial"
            animate="animate"
            exit="exit"
            className="relative z-10 w-full max-w-md rounded-3xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900"
          >
            <motion.button
              type="button"
              whileHover={{ scale: 1.08, rotate: 90 }}
              whileTap={{ scale: 0.9 }}
              transition={SPRING_SNAPPY}
              onClick={onCancel}
              aria-label="Tutup dialog"
              className="absolute right-4 top-4 rounded-xl p-1.5 text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
            >
              <X className="h-4 w-4" />
            </motion.button>

            <div className="flex items-start gap-3.5">
              <motion.div
                initial={{ scale: 0.72, rotate: -10, opacity: 0 }}
                animate={{ scale: 1, rotate: 0, opacity: 1 }}
                transition={{ ...SPRING_BOUNCY, delay: 0.04 }}
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${
                  tone === 'danger'
                    ? 'bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400'
                    : 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400'
                }`}
              >
                <AlertTriangle className="h-5 w-5" />
              </motion.div>

              <div className="min-w-0 pr-5">
                <h3 className="font-display text-base font-bold text-zinc-950 dark:text-zinc-50">
                  {title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                  {description}
                </p>
              </div>
            </div>

            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <motion.button
                whileHover={{ scale: 1.015 }}
                whileTap={{ scale: 0.96 }}
                transition={SPRING_SNAPPY}
                type="button"
                onClick={onCancel}
                className="rounded-2xl bg-[var(--bg-surface)] px-4 py-2.5 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-200/80 dark:text-zinc-200 dark:hover:bg-zinc-800"
              >
                {cancelLabel}
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.96 }}
                transition={SPRING_SNAPPY}
                type="button"
                onClick={onConfirm}
                className={`cta-shimmer rounded-2xl px-4 py-2.5 text-sm font-semibold text-white transition-colors ${
                  tone === 'danger'
                    ? 'bg-rose-600 hover:bg-rose-700'
                    : 'bg-zinc-950 hover:bg-zinc-800 dark:bg-indigo-500 dark:hover:bg-indigo-400'
                }`}
              >
                {confirmLabel}
              </motion.button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );

  if (typeof document === 'undefined') return modalNode;
  return createPortal(modalNode, document.body);
}
