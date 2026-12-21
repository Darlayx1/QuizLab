import { motion } from 'framer-motion';
import { CheckCircle2, XCircle } from 'lucide-react';
import { SPRING_SMOOTH, SPRING_SNAPPY } from '../../constants/motion';
import type { NavigationMode, QuizQuestion, UserAnswerMap } from '../../types/quiz';
import { RollingNumber } from '../ui/AnimatedNumber';
import { SpotlightSurface } from '../ui/SpotlightSurface';
import { QuestionNavGrid } from './QuestionNavGrid';
import { QuizTimerBadge } from './QuizTimerBadge';

interface DesktopNavSidebarProps {
  questions: QuizQuestion[];
  currentIndex: number;
  answers: UserAnswerMap;
  flaggedIds: Set<number>;
  answeredCount: number;
  navigationMode: NavigationMode;
  remainingSeconds: number | null;
  elapsedSeconds: number;
  urgency: 'normal' | 'warning' | 'critical';
  perQuestion?: boolean;
  onSelectIndex: (index: number) => void;
  onRequestSubmit: () => void;
  onRequestAbort?: () => void;
}

export function DesktopNavSidebar({
  questions,
  currentIndex,
  answers,
  flaggedIds,
  answeredCount,
  navigationMode,
  remainingSeconds,
  elapsedSeconds,
  urgency,
  perQuestion = false,
  onSelectIndex,
  onRequestSubmit,
  onRequestAbort,
}: DesktopNavSidebarProps) {
  const progressPct =
    questions.length > 0 ? Math.round((answeredCount / questions.length) * 100) : 0;

  return (
    <aside aria-label="Daftar nomor soal" className="sticky top-20">
      <SpotlightSurface className="surface-card flex flex-col gap-4 p-5">
      {/* Timer Header */}
      <div className="relative z-10 flex items-center justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
          Navigasi Soal
        </span>
        <div className="rounded-xl bg-white dark:bg-zinc-950">
          <QuizTimerBadge
            remainingSeconds={remainingSeconds}
            elapsedSeconds={elapsedSeconds}
            urgency={urgency}
            perQuestion={perQuestion}
          />
        </div>
      </div>

      {/* Single PC Answered Progress Bar (Exclusively in Nav Sidebar) */}
      <div data-testid="pc-answered-progress">
        <div className="mb-1.5 flex items-center justify-between text-xs">
          <span className="text-zinc-500 dark:text-zinc-400">Progres terjawab</span>
          <span className="font-mono font-semibold text-zinc-900 dark:text-zinc-100">
            <RollingNumber value={answeredCount} />/{questions.length} ({progressPct}%)
          </span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-200/80 dark:bg-zinc-800">
          <motion.div
            animate={{ width: `${progressPct}%` }}
            transition={SPRING_SMOOTH}
            className={`progress-shimmer h-full rounded-full transition-colors duration-300 ${
              progressPct === 100
                ? 'bg-emerald-500 dark:bg-emerald-400'
                : 'bg-indigo-600 dark:bg-indigo-500'
            }`}
          />
        </div>
      </div>

      <div className="h-px bg-zinc-200/75 dark:bg-zinc-800" />

      {/* Question Number Grid */}
      <div className="max-h-[44vh] overflow-y-auto pr-0.5">
        <QuestionNavGrid
          questions={questions}
          currentIndex={currentIndex}
          answers={answers}
          flaggedIds={flaggedIds}
          navigationMode={navigationMode}
          onSelectIndex={onSelectIndex}
        />
      </div>

      {/* Actions: Selesaikan Kuis (Free mode) + Batalkan Kuis (All modes) */}
      <div className="space-y-2 border-t border-zinc-200/75 pt-4 dark:border-zinc-800">
        {navigationMode === 'free' && (
          <motion.button
            whileHover={{ scale: 1.015 }}
            whileTap={{ scale: 0.97 }}
            transition={SPRING_SNAPPY}
            type="button"
            onClick={onRequestSubmit}
            className="cta-shimmer flex w-full items-center justify-center gap-2 rounded-2xl bg-zinc-950 px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-zinc-800 dark:bg-indigo-500 dark:hover:bg-indigo-400"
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
            onClick={onRequestAbort}
            className="flex w-full items-center justify-center gap-1.5 rounded-2xl bg-white px-4 py-2.5 text-xs font-semibold text-zinc-600 transition-colors hover:bg-rose-50 hover:text-rose-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 dark:bg-zinc-950/75 dark:text-zinc-400 dark:hover:bg-rose-500/15 dark:hover:text-rose-400"
          >
            <XCircle className="h-3.5 w-3.5" />
            <span>Batalkan Kuis</span>
          </motion.button>
        )}
      </div>
      </SpotlightSurface>
    </aside>
  );
}
