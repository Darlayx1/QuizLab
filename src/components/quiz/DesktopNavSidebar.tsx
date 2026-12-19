import { CheckCircle2 } from 'lucide-react';
import type { NavigationMode, QuizQuestion, UserAnswerMap } from '../../types/quiz';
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
}: DesktopNavSidebarProps) {
  const progressPct =
    questions.length > 0 ? Math.round((answeredCount / questions.length) * 100) : 0;

  return (
    <aside
      aria-label="Daftar nomor soal"
      className="sticky top-22 flex flex-col gap-4 rounded-3xl border border-zinc-200/90 bg-white p-5 shadow-[0_6px_28px_rgba(9,9,11,0.03)] dark:border-zinc-800/90 dark:bg-zinc-900/80 dark:shadow-none"
    >
      {/* Timer & Progress */}
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
          Navigasi Soal
        </span>
        <QuizTimerBadge
          remainingSeconds={remainingSeconds}
          elapsedSeconds={elapsedSeconds}
          urgency={urgency}
          perQuestion={perQuestion}
        />
      </div>

      {/* Completion Bar */}
      <div>
        <div className="mb-1.5 flex items-center justify-between text-xs">
          <span className="text-zinc-500 dark:text-zinc-400">Progres terjawab</span>
          <span className="font-mono font-semibold text-zinc-900 dark:text-zinc-100">
            {answeredCount}/{questions.length} ({progressPct}%)
          </span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
          <div
            style={{ width: `${progressPct}%` }}
            className="h-full rounded-full bg-indigo-600 transition-all duration-300 dark:bg-indigo-500"
          />
        </div>
      </div>

      <div className="h-px bg-zinc-100 dark:bg-zinc-800" />

      {/* Question Number Grid */}
      <div className="max-h-[46vh] overflow-y-auto pr-0.5">
        <QuestionNavGrid
          questions={questions}
          currentIndex={currentIndex}
          answers={answers}
          flaggedIds={flaggedIds}
          navigationMode={navigationMode}
          onSelectIndex={onSelectIndex}
        />
      </div>

      {/* Submit Action */}
      {navigationMode === 'free' && (
        <div className="border-t border-zinc-100 pt-4 dark:border-zinc-800">
          <button
            type="button"
            onClick={onRequestSubmit}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-zinc-950 px-4 py-3 text-sm font-semibold text-white transition-all hover:bg-zinc-800 active:scale-[0.98] dark:bg-indigo-500 dark:hover:bg-indigo-400"
          >
            <CheckCircle2 className="h-4 w-4" />
            <span>Selesaikan Kuis</span>
          </button>
        </div>
      )}
    </aside>
  );
}
