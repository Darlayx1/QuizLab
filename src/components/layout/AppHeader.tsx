import { AnimatePresence, motion, useScroll, useSpring, useTransform } from 'framer-motion';
import { History, KeyRound, Lock, Moon, Sun } from 'lucide-react';
import { SPRING_BOUNCY, SPRING_SNAPPY } from '../../constants/motion';
import type { ThemeMode, ThemeToggleOrigin } from '../../hooks/useTheme';
import type { ApiKeyBankSummary } from '../../types/apiKeyBank';
import type { AppStep } from '../../types/quiz';

interface AppHeaderProps {
  step: AppStep;
  theme: ThemeMode;
  onToggleTheme: (origin?: ThemeToggleOrigin) => void;
  onLogoClick?: () => void;
  canNavigateBackToIntake?: boolean;
  historyCount?: number;
  onOpenHistory?: () => void;
  onPreloadHistory?: () => void;
  apiBankSummary?: ApiKeyBankSummary;
  apiBankOpen?: boolean;
  exploreOpen?: boolean;
  onOpenApiBank?: () => void;
  onPreloadApiBank?: () => void;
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
  onPreloadHistory,
  apiBankSummary,
  apiBankOpen = false,
  exploreOpen = false,
  onOpenApiBank,
  onPreloadApiBank,
  timerSlotRef,
}: AppHeaderProps) {
  const isBusy = step === 'generating' || step === 'evaluating';
  const canOpenHistory = !isBusy && step !== 'taking' && step !== 'ready' && Boolean(onOpenHistory);
  const canOpenApiBank = !isBusy && step !== 'taking' && step !== 'ready' && Boolean(onOpenApiBank);
  const showReadingProgress =
    !apiBankOpen && (exploreOpen || step === 'config' || step === 'results');

  const { scrollY, scrollYProgress } = useScroll();
  const hairlineOpacity = useTransform(scrollY, [0, 28], [0, 1]);
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 280,
    damping: 32,
    restDelta: 0.001,
  });

  const handleThemeClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      onToggleTheme({
        x: rect.left + rect.width / 2,
        y: rect.top + rect.height / 2,
      });
    } else {
      onToggleTheme();
    }
  };

  const bankTone = apiBankSummary?.statusTone ?? 'empty';
  const bankDotClass =
    bankTone === 'ready'
      ? 'bg-emerald-500 dark:bg-emerald-400'
      : bankTone === 'locked'
        ? 'bg-indigo-500 dark:bg-indigo-400'
        : 'bg-amber-500 animate-pulse dark:bg-amber-400';

  const bankAriaLabel = apiBankSummary
    ? apiBankSummary.vaultStatus === 'locked'
      ? 'Buka Bank API Key (Brankas terkunci)'
      : `Buka Bank API Key (${apiBankSummary.readyKeys} dari ${apiBankSummary.totalKeys} key siap)`
    : 'Buka Bank API Key';

  return (
    <header className="sticky top-0 z-30 bg-transparent backdrop-blur-xl">
      {/* Scroll-Reactive Translucent Canvas Veil (keeps top transparent, prevents muddy dark bleed-through when scrolling) */}
      <motion.div
        aria-hidden="true"
        style={{ opacity: hairlineOpacity }}
        className="pointer-events-none absolute inset-0 -z-10 bg-[var(--bg-canvas)]/88"
      />
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-2 px-4 sm:h-16 sm:px-6">
        {/* Brand Identity with Living Lens Micro-Animation */}
        <motion.button
          type="button"
          whileHover={canNavigateBackToIntake && !isBusy ? { scale: 1.025 } : undefined}
          whileTap={canNavigateBackToIntake && !isBusy ? { scale: 0.96 } : undefined}
          transition={SPRING_SNAPPY}
          onClick={canNavigateBackToIntake && !isBusy ? onLogoClick : undefined}
          disabled={!canNavigateBackToIntake || isBusy}
          className="group flex shrink-0 items-center gap-2 rounded-xl text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:cursor-default sm:gap-2.5"
        >
          <span className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-zinc-950 text-white transition-transform duration-200 group-hover:scale-105 dark:bg-white dark:text-zinc-950">
            <svg viewBox="0 0 24 24" className="h-4 w-4 overflow-visible" fill="none">
              <circle cx="11" cy="11" r="6" stroke="currentColor" strokeWidth="2.3" />
              <path
                d="M15.4 15.4L20 20"
                stroke="#6366F1"
                strokeWidth="2.4"
                strokeLinecap="round"
                className="transition-transform duration-200 group-hover:translate-x-[0.5px] group-hover:translate-y-[0.5px]"
              />
              <circle
                cx="11"
                cy="11"
                r="2"
                fill="#6366F1"
                className="origin-[11px_11px] transition-transform duration-300 group-hover:scale-125"
              />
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

          {canOpenApiBank && (
            <motion.button
              type="button"
              whileHover={{ scale: 1.06 }}
              whileTap={{ scale: 0.93 }}
              transition={SPRING_SNAPPY}
              onClick={onOpenApiBank}
              onMouseEnter={onPreloadApiBank}
              onFocus={onPreloadApiBank}
              aria-label={bankAriaLabel}
              aria-pressed={apiBankOpen}
              title={bankAriaLabel}
              className={`group relative flex h-10 w-10 items-center justify-center rounded-xl transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                apiBankOpen
                  ? 'bg-indigo-600 text-white dark:bg-indigo-500'
                  : 'bg-zinc-100/75 text-zinc-700 hover:bg-zinc-200/80 hover:text-zinc-950 dark:bg-zinc-900/75 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-zinc-50'
              }`}
            >
              {apiBankSummary?.vaultStatus === 'locked' ? (
                <Lock className="h-[18px] w-[18px]" />
              ) : (
                <KeyRound className="h-[18px] w-[18px] transition-transform duration-300 group-hover:-rotate-12" />
              )}
              {!apiBankOpen && (
                <motion.span
                  aria-hidden="true"
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={SPRING_BOUNCY}
                  className={`pointer-events-none absolute right-2 top-2 h-1.5 w-1.5 rounded-full ring-2 ring-white/80 dark:ring-zinc-900 ${bankDotClass}`}
                />
              )}
            </motion.button>
          )}

          {canOpenHistory && (
            <motion.button
              type="button"
              whileHover={{ scale: 1.06 }}
              whileTap={{ scale: 0.93 }}
              transition={SPRING_SNAPPY}
              onClick={onOpenHistory}
              onMouseEnter={onPreloadHistory}
              onFocus={onPreloadHistory}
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
              className="group relative flex h-10 w-10 items-center justify-center rounded-xl bg-zinc-100/75 text-zinc-700 transition-colors hover:bg-zinc-200/80 hover:text-zinc-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:bg-zinc-900/75 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-zinc-50"
            >
              <History className="h-[18px] w-[18px] transition-transform duration-300 group-hover:-rotate-18" />
              {historyCount > 0 && (
                <motion.span
                  aria-hidden="true"
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={SPRING_BOUNCY}
                  className="pointer-events-none absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-indigo-500 ring-2 ring-white/80 dark:bg-indigo-400 dark:ring-zinc-900"
                />
              )}
            </motion.button>
          )}

          <motion.button
            type="button"
            whileHover={{ scale: 1.06 }}
            whileTap={{ scale: 0.93 }}
            transition={SPRING_SNAPPY}
            onClick={handleThemeClick}
            aria-label={theme === 'light' ? 'Aktifkan mode gelap' : 'Aktifkan mode terang'}
            title={theme === 'light' ? 'Mode Gelap' : 'Mode Terang'}
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-zinc-100/75 text-zinc-700 transition-colors hover:bg-zinc-200/80 hover:text-zinc-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:bg-zinc-900/75 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-zinc-50"
          >
            <AnimatePresence mode="wait" initial={false}>
              {theme === 'light' ? (
                <motion.span
                  key="icon-moon"
                  initial={{ rotate: -65, scale: 0.55, opacity: 0 }}
                  animate={{ rotate: 0, scale: 1, opacity: 1 }}
                  exit={{ rotate: 65, scale: 0.55, opacity: 0 }}
                  transition={SPRING_SNAPPY}
                >
                  <Moon className="h-[18px] w-[18px]" />
                </motion.span>
              ) : (
                <motion.span
                  key="icon-sun"
                  initial={{ rotate: 65, scale: 0.55, opacity: 0 }}
                  animate={{ rotate: 0, scale: 1, opacity: 1 }}
                  exit={{ rotate: -65, scale: 0.55, opacity: 0 }}
                  transition={SPRING_SNAPPY}
                >
                  <Sun className="h-[18px] w-[18px]" />
                </motion.span>
              )}
            </AnimatePresence>
          </motion.button>
        </div>
      </div>

      {/* Scroll-Reactive Hairline Border */}
      <motion.div
        aria-hidden="true"
        style={{ opacity: hairlineOpacity }}
        className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-zinc-200/70 dark:bg-zinc-800/80"
      />

      {/* Subtle Scroll Reading Progress Hairline on Long Pages */}
      {showReadingProgress && (
        <motion.div
          aria-hidden="true"
          style={{ scaleX: smoothProgress, opacity: hairlineOpacity, transformOrigin: 'left' }}
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[1.5px] bg-gradient-to-r from-indigo-500 via-violet-500 to-sky-400"
        />
      )}
    </header>
  );
}
