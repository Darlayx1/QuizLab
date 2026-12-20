import { History, Moon, Sun } from 'lucide-react';
import { motion } from 'framer-motion';
import type { AppStep } from '../../types/quiz';
import type { ThemeMode } from '../../hooks/useTheme';

interface AppHeaderProps {
  step: AppStep;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onLogoClick?: () => void;
  onNavigateToConfig?: () => void;
  canNavigateBackToIntake?: boolean;
  canNavigateToConfig?: boolean;
  historyCount?: number;
  onOpenHistory?: () => void;
}

const STEP_LABELS: Array<{ id: AppStep; num: string; label: string }> = [
  { id: 'intake', num: '01', label: 'Materi' },
  { id: 'config', num: '02', label: 'Konfigurasi' },
  { id: 'taking', num: '03', label: 'Pengerjaan' },
  { id: 'results', num: '04', label: 'Hasil' },
];

function getActiveStepIndex(step: AppStep): number {
  if (step === 'intake') return 0;
  if (step === 'config' || step === 'generating') return 1;
  if (step === 'taking' || step === 'evaluating') return 2;
  return 3;
}

export function AppHeader({
  step,
  theme,
  onToggleTheme,
  onLogoClick,
  onNavigateToConfig,
  canNavigateBackToIntake,
  canNavigateToConfig,
  historyCount = 0,
  onOpenHistory,
}: AppHeaderProps) {
  const activeIdx = getActiveStepIndex(step);
  const isBusy = step === 'generating' || step === 'evaluating';
  const canOpenHistory = !isBusy && step !== 'taking' && Boolean(onOpenHistory);

  return (
    <header className="sticky top-0 z-30 border-b border-zinc-200/80 bg-white/80 backdrop-blur-xl dark:border-zinc-800/80 dark:bg-zinc-950/80">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-2 px-4 sm:h-16 sm:px-6">
        {/* Brand Identity */}
        <button
          type="button"
          onClick={canNavigateBackToIntake && !isBusy ? onLogoClick : undefined}
          disabled={!canNavigateBackToIntake || isBusy}
          className="group flex shrink-0 items-center gap-2 rounded-xl text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:cursor-default sm:gap-2.5"
        >
          <span className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-zinc-950 text-white shadow-sm transition-transform duration-200 group-hover:scale-[1.03] dark:bg-white dark:text-zinc-950">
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
          <div className="flex items-baseline gap-1.5">
            <span className="whitespace-nowrap font-display text-[17px] font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
              QuizLab
            </span>
            <span className="hidden shrink-0 whitespace-nowrap rounded-md bg-zinc-100 px-1.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider text-zinc-500 sm:inline-block dark:bg-zinc-800/90 dark:text-zinc-400">
              AI Studio
            </span>
          </div>
        </button>

        {/* Interactive Step Indicator (Desktop) */}
        <nav aria-label="Tahapan kuis" className="hidden items-center gap-1 lg:flex">
          {STEP_LABELS.map((item, idx) => {
            const isCurrent = idx === activeIdx;
            const isCompleted = idx < activeIdx;
            const canClickIntake =
              item.id === 'intake' && !isCurrent && Boolean(canNavigateBackToIntake) && !isBusy && Boolean(onLogoClick);
            const canClickConfig =
              item.id === 'config' && !isCurrent && Boolean(canNavigateToConfig) && !isBusy && Boolean(onNavigateToConfig);
            const isClickable = canClickIntake || canClickConfig;

            const content = (
              <>
                {isCurrent && (
                  <motion.span
                    layoutId="header-step-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 -z-10 rounded-full bg-zinc-100 ring-1 ring-zinc-200/80 dark:bg-zinc-800/90 dark:ring-zinc-700/80"
                  />
                )}
                <span className="font-mono text-[10px] opacity-75">{item.num}</span>
                <span>{item.label}</span>
              </>
            );

            const baseStepClass = `relative flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
              isCurrent
                ? 'font-semibold text-zinc-950 dark:text-zinc-50'
                : isCompleted
                  ? 'text-indigo-600 dark:text-indigo-400'
                  : isClickable
                    ? 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-800/70 dark:hover:text-zinc-50'
                    : 'text-zinc-400 dark:text-zinc-600'
            }`;

            return (
              <div key={item.id} className="flex items-center">
                {isClickable ? (
                  <button
                    type="button"
                    onClick={canClickIntake ? onLogoClick : onNavigateToConfig}
                    className={`${baseStepClass} cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500`}
                  >
                    {content}
                  </button>
                ) : (
                  <div className={baseStepClass}>{content}</div>
                )}
                {idx < STEP_LABELS.length - 1 && (
                  <span
                    className={`mx-1 h-px w-4 transition-colors ${
                      idx < activeIdx
                        ? 'bg-indigo-500/50'
                        : 'bg-zinc-200 dark:bg-zinc-800'
                    }`}
                  />
                )}
              </div>
            );
          })}
        </nav>

        {/* Right Controls */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {/* Compact mobile & tablet step pill */}
          <span className="shrink-0 whitespace-nowrap rounded-full border border-zinc-200 bg-zinc-50 px-2.5 py-1 font-mono text-[11px] font-medium text-zinc-600 lg:hidden dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
            {STEP_LABELS[activeIdx].num} · {STEP_LABELS[activeIdx].label}
          </span>

          {canOpenHistory && (
            <button
              type="button"
              onClick={onOpenHistory}
              aria-label="Buka riwayat kuis lokal"
              className="inline-flex h-10 min-w-[40px] items-center justify-center gap-1.5 rounded-xl border border-zinc-200/90 bg-white px-2.5 text-xs font-medium text-zinc-700 transition-all hover:border-zinc-300 hover:text-zinc-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 active:scale-95 sm:px-3 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:border-zinc-700 dark:hover:text-zinc-50"
            >
              <History className="h-4 w-4 text-indigo-500" />
              <span className="hidden sm:inline">Riwayat</span>
              {historyCount > 0 && (
                <span className="rounded-md bg-indigo-50 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-300">
                  {historyCount}
                </span>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'light' ? 'Aktifkan mode gelap' : 'Aktifkan mode terang'}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-zinc-200/90 bg-white text-zinc-600 transition-all hover:border-zinc-300 hover:text-zinc-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 active:scale-95 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:border-zinc-700 dark:hover:text-zinc-100"
          >
            {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
          </button>
        </div>
      </div>
    </header>
  );
}
