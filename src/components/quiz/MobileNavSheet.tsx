import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, X } from 'lucide-react';
import { useEffect } from 'react';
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

  return (
    <AnimatePresence>
      {open && (
        <div role="dialog" aria-modal="true" aria-label="Daftar nomor soal" className="fixed inset-0 z-50">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-zinc-950/45 backdrop-blur-xs"
          />

          {/* Adaptive Panel: Bottom Sheet for Mobile, Right Slide-Over Drawer for Tablet Portrait */}
          <motion.div
            initial={isDrawer ? { x: '100%' } : { y: '100%' }}
            animate={isDrawer ? { x: 0 } : { y: 0 }}
            exit={isDrawer ? { x: '100%' } : { y: '100%' }}
            transition={{ type: 'spring', stiffness: 380, damping: 36 }}
            className={
              isDrawer
                ? 'fixed inset-y-0 right-0 z-10 flex w-84 max-w-[88vw] flex-col border-l border-zinc-200 bg-white p-5 shadow-2xl dark:border-zinc-800 dark:bg-zinc-900'
                : 'fixed inset-x-0 bottom-0 z-10 flex max-h-[80dvh] flex-col rounded-t-3xl border-t border-zinc-200 bg-white p-5 pb-safe shadow-2xl dark:border-zinc-800 dark:bg-zinc-900'
            }
          >
            {/* Mobile drag pill handle */}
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
                className="rounded-xl border border-zinc-200 p-2 text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:border-zinc-800 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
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

            {/* Footer CTA */}
            {navigationMode === 'free' && (
              <div className="mt-4 border-t border-zinc-100 pt-4 dark:border-zinc-800">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onRequestSubmit();
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl bg-zinc-950 px-4 py-3 text-sm font-semibold text-white transition-all active:scale-[0.98] dark:bg-indigo-500"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Selesaikan Kuis</span>
                </button>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
