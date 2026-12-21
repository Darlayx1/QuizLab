import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, X, XCircle } from 'lucide-react';
import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { MODAL_OVERLAY_VARIANTS, SPRING_SMOOTH, SPRING_SNAPPY } from '../../constants/motion';
import type { NavPresentation } from '../../hooks/useDeviceProfile';
import type { NavigationMode, QuizQuestion, UserAnswerMap } from '../../types/quiz';
import { QuestionNavGrid } from './QuestionNavGrid';

interface MobileNavSheetProps {
  open: boolean;
  presentation: Extract<NavPresentation, 'sheet' | 'drawer'>;
  questions: QuizQuestion[];
  currentIndex: number;
  answers: UserAnswerMap;
  flaggedIds: Set<number>;
  answeredCount: number;
  navigationMode: NavigationMode;
  onSelectIndex: (index: number) => void;
  onClose: () => void;
  onRequestSubmit: () => void;
  onRequestAbort?: () => void;
}

export function MobileNavSheet({
  open,
  presentation,
  questions,
  currentIndex,
  answers,
  flaggedIds,
  answeredCount,
  navigationMode,
  onSelectIndex,
  onClose,
  onRequestSubmit,
  onRequestAbort,
}: MobileNavSheetProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const handleSelect = (idx: number) => {
    onSelectIndex(idx);
    onClose();
  };

  const isDrawer = presentation === 'drawer';

  const sheetNode = (
    <AnimatePresence>
      {open && (
        <div role="dialog" aria-modal="true" aria-label="Daftar nomor soal" className="fixed inset-0 z-50">
          {/* Backdrop */}
          <motion.div
            variants={MODAL_OVERLAY_VARIANTS}
            initial="initial"
            animate="animate"
            exit="exit"
            onClick={onClose}
            className="fixed inset-0 bg-zinc-950/45 backdrop-blur-sm"
          />

          {/* Adaptive Panel: Bottom Sheet for Mobile, Right Slide-Over Drawer for Tablet Portrait (Flat, Zero Shadow) */}
          <motion.div
            initial={isDrawer ? { x: '100%' } : { y: '100%' }}
            animate={isDrawer ? { x: 0 } : { y: 0 }}
            exit={isDrawer ? { x: '100%' } : { y: '100%' }}
            transition={SPRING_SMOOTH}
            className={
              isDrawer
                ? 'fixed inset-y-0 right-0 z-10 flex w-84 max-w-[88vw] flex-col border-l border-zinc-200 bg-[var(--bg-surface)] p-5 dark:border-zinc-800'
                : 'fixed inset-x-0 bottom-0 z-10 flex max-h-[82dvh] flex-col rounded-t-3xl border-t border-zinc-200 bg-[var(--bg-surface)] p-5 pb-safe dark:border-zinc-800'
            }
          >
            {!isDrawer && (
              <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-zinc-300 dark:bg-zinc-700" />
            )}

            {/* Header */}
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="font-display text-base font-bold text-zinc-950 dark:text-zinc-50">
                  Daftar Nomor Soal
                </h3>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  {answeredCount} dari {questions.length} terjawab ·{' '}
                  {navigationMode === 'free' ? 'Mode Bebas' : 'Mode Sekuensial'}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup daftar nomor soal"
                className="rounded-xl bg-white p-2 text-zinc-500 transition-colors hover:bg-zinc-200/75 hover:text-zinc-900 dark:bg-zinc-900 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Scrollable Grid */}
            <div className="flex-1 overflow-y-auto py-1">
              <QuestionNavGrid
                questions={questions}
                currentIndex={currentIndex}
                answers={answers}
                flaggedIds={flaggedIds}
                navigationMode={navigationMode}
                onSelectIndex={handleSelect}
              />
            </div>

            {/* Footer Actions */}
            <div className="mt-4 space-y-2 border-t border-zinc-200/75 pt-4 dark:border-zinc-800">
              {navigationMode === 'free' && (
                <motion.button
                  whileTap={{ scale: 0.97 }}
                  transition={SPRING_SNAPPY}
                  type="button"
                  onClick={() => {
                    onClose();
                    onRequestSubmit();
                  }}
                  className="cta-shimmer flex w-full items-center justify-center gap-2 rounded-2xl bg-zinc-950 px-4 py-3 text-sm font-semibold text-white dark:bg-indigo-500"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Selesaikan Kuis</span>
                </motion.button>
              )}

              {onRequestAbort && (
                <motion.button
                  whileTap={{ scale: 0.97 }}
                  transition={SPRING_SNAPPY}
                  type="button"
                  onClick={() => {
                    onClose();
                    onRequestAbort();
                  }}
                  className="flex w-full items-center justify-center gap-1.5 rounded-2xl bg-white px-4 py-2.5 text-xs font-semibold text-rose-600 transition-colors hover:bg-rose-50 dark:bg-zinc-900 dark:text-rose-400 dark:hover:bg-rose-500/15"
                >
                  <XCircle className="h-3.5 w-3.5" />
                  <span>Batalkan Kuis</span>
                </motion.button>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );

  if (typeof document === 'undefined') return sheetNode;
  return createPortal(sheetNode, document.body);
}
