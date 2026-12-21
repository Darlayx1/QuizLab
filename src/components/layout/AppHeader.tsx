import { AnimatePresence, motion } from 'framer-motion';
import { History, Moon, Sun } from 'lucide-react';
import { SPRING_SNAPPY } from '../../constants/motion';
import type { ThemeMode } from '../../hooks/useTheme';
import type { AppStep } from '../../types/quiz';

interface AppHeaderProps {
  step: AppStep;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onLogoClick?: () => void;
  canNavigateBackToIntake?: boolean;
  historyCount?: number;
  onOpenHistory?: () => void;
  /** Callback ref hosting the mobile/tablet quiz timer portal during active quiz taking */
  timerSlotRef?: (node: HTMLDivElement | null) => void;
}

export function AppHeader({
  step,
  theme,
  onToggleTheme,
  onLogoClick,
  canNavigateBackToIntake,
  historyCount = 0,
  onOpenHistory,
  timerSlotRef,
}: AppHeaderProps) {
  const isBusy = step === 'generating' || step === 'evaluating';
  const canOpenHistory = !isBusy && step !== 'taking' && Boolean(onOpenHistory);

  return (
    <header className="sticky top-0 z-30 bg-transparent backdrop-blur-xl">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-2 px-4 sm:h-16 sm:px-6">
        {/* Brand Identity */}
        <motion.button
          type="button"
          whileHover={canNavigateBackToIntake && !isBusy ? { scale: 1.02 } : undefined}
          whileTap={canNavigateBackToIntake && !isBusy ? { scale: 0.97 } : undefined}
          transition={SPRING_SNAPPY}
          onClick={canNavigateBackToIntake && !isBusy ? onLogoClick : undefined}
          disabled={!canNavigateBackToIntake || isBusy}
          className="group flex shrink-0 items-center gap-2 rounded-xl text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:cursor-default sm:gap-2.5"
        >
          <span className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-zinc-950 text-white transition-transform duration-200 group-hover:scale-105 dark:bg-white dark:text-zinc-950">
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none">
              <circle cx="11" cy="11" r="6" stroke="currentColor" strokeWidth="2.3" />
              <path
                d="M15.4 15.4L20 20"
                stroke="#6366F1"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
              <circle cx="11" cy="11" r="2" fill="#6366F1" />
            </svg>
          </span>
          <span className="whitespace-nowrap font-display text-[17px] font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
            QuizLab
          </span>
        </motion.button>

        {/* Right Controls + Mobile Sticky Quiz Timer Slot */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {/* Live Quiz Timer Portal Slot for Mobile & Tablet Portrait */}
          <div
            ref={timerSlotRef}
            data-testid="header-timer-slot"
            className="flex items-center empty:hidden"
          />

          {canOpenHistory && (
            <motion.button
              type="button"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.94 }}
              transition={SPRING_SNAPPY}
              onClick={onOpenHistory}
              aria-label={
                historyCount > 0
                  ? `Buka riwayat kuis lokal (${historyCount} kuis)`
                  : 'Buka riwayat kuis lokal'
              }
              title={
                historyCount > 0
                  ? `Riwayat Kuis (${historyCount})`
                  : 'Riwayat Kuis'
              }
              className="group flex h-10 w-10 items-center justify-center rounded-xl bg-zinc-100/75 text-zinc-700 transition-colors hover:bg-zinc-200/80 hover:text-zinc-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:bg-zinc-900/75 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-zinc-50"
            >
              <History className="h-[18px] w-[18px] transition-transform duration-300 group-hover:-rotate-12" />
            </motion.button>
          )}

          <motion.button
            type="button"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.94 }}
            transition={SPRING_SNAPPY}
            onClick={onToggleTheme}
            aria-label={theme === 'light' ? 'Aktifkan mode gelap' : 'Aktifkan mode terang'}
            title={theme === 'light' ? 'Mode Gelap' : 'Mode Terang'}
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-zinc-100/75 text-zinc-700 transition-colors hover:bg-zinc-200/80 hover:text-zinc-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:bg-zinc-900/75 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-zinc-50"
          >
            <AnimatePresence mode="wait" initial={false}>
              {theme === 'light' ? (
                <motion.span
                  key="icon-moon"
                  initial={{ rotate: -60, scale: 0.6, opacity: 0 }}
                  animate={{ rotate: 0, scale: 1, opacity: 1 }}
                  exit={{ rotate: 60, scale: 0.6, opacity: 0 }}
                  transition={SPRING_SNAPPY}
                >
                  <Moon className="h-[18px] w-[18px]" />
                </motion.span>
              ) : (
                <motion.span
                  key="icon-sun"
                  initial={{ rotate: 60, scale: 0.6, opacity: 0 }}
                  animate={{ rotate: 0, scale: 1, opacity: 1 }}
                  exit={{ rotate: -60, scale: 0.6, opacity: 0 }}
                  transition={SPRING_SNAPPY}
                >
                  <Sun className="h-[18px] w-[18px]" />
                </motion.span>
              )}
            </AnimatePresence>
          </motion.button>
        </div>
      </div>
    </header>
  );
}
