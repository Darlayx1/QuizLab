import { Check, Flag, Lock } from 'lucide-react';
import type { NavigationMode, QuizQuestion, UserAnswerMap } from '../../types/quiz';

interface QuestionNavGridProps {
  questions: QuizQuestion[];
  currentIndex: number;
  answers: UserAnswerMap;
  flaggedIds: Set<number>;
  navigationMode: NavigationMode;
  onSelectIndex: (index: number) => void;
}

export function isQuestionAnswered(value: UserAnswerMap[number]): boolean {
  if (value === null || value === undefined) return false;
  if (typeof value === 'string') return value.trim().length > 0;
  if (Array.isArray(value)) return value.length > 0;
  if (typeof value === 'object') return Object.keys(value).length > 0;
  return true;
}

export function QuestionNavGrid({
  questions,
  currentIndex,
  answers,
  flaggedIds,
  navigationMode,
  onSelectIndex,
}: QuestionNavGridProps) {
  return (
    <div>
      <div className="grid grid-cols-5 gap-2">
        {questions.map((q, idx) => {
          const isCurrent = idx === currentIndex;
          const answered = isQuestionAnswered(answers[q.id]);
          const flagged = flaggedIds.has(q.id);
          const isSequentialLocked = navigationMode === 'sequential' && idx !== currentIndex;
          const isSequentialPassed = navigationMode === 'sequential' && idx < currentIndex;

          let cellStyle =
            'border-zinc-200 bg-white text-zinc-600 hover:border-zinc-300 hover:text-zinc-950 dark:border-zinc-800 dark:bg-zinc-950/60 dark:text-zinc-400 dark:hover:border-zinc-700';

          if (isCurrent) {
            cellStyle =
              'border-indigo-600 bg-indigo-600 text-white shadow-sm ring-4 ring-indigo-500/15 dark:border-indigo-500 dark:bg-indigo-500';
          } else if (isSequentialPassed) {
            cellStyle = answered
              ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300'
              : 'border-zinc-200/80 bg-zinc-100 text-zinc-400 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-500';
          } else if (isSequentialLocked) {
            cellStyle =
              'border-zinc-200/60 bg-zinc-50 text-zinc-400 dark:border-zinc-800/70 dark:bg-zinc-900/50 dark:text-zinc-600';
          } else if (flagged) {
            cellStyle =
              'border-amber-300 bg-amber-50 text-amber-800 hover:border-amber-400 dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-300';
          } else if (answered) {
            cellStyle =
              'border-zinc-900 bg-zinc-900 text-white hover:bg-zinc-800 dark:border-zinc-200 dark:bg-zinc-100 dark:text-zinc-950';
          }

          return (
            <button
              key={q.id}
              type="button"
              disabled={isSequentialLocked}
              onClick={() => onSelectIndex(idx)}
              aria-label={`Soal ${idx + 1}${isCurrent ? ' (sedang dikerjakan)' : answered ? ' (terjawab)' : ''}`}
              aria-current={isCurrent ? 'step' : undefined}
              className={`relative flex h-10 items-center justify-center rounded-xl border font-mono text-xs font-semibold transition-all active:scale-95 disabled:cursor-not-allowed ${cellStyle}`}
            >
              {isSequentialLocked && !isSequentialPassed ? (
                <span className="flex items-center gap-0.5 opacity-65">
                  <span>{idx + 1}</span>
                </span>
              ) : (
                <span>{idx + 1}</span>
              )}

              {!isCurrent && flagged && navigationMode === 'free' && (
                <Flag className="absolute right-1 top-1 h-2.5 w-2.5 fill-amber-500 text-amber-500" />
              )}
              {isSequentialPassed && answered && (
                <Check className="absolute right-1 top-1 h-2.5 w-2.5" />
              )}
              {isSequentialLocked && !isSequentialPassed && (
                <Lock className="absolute right-1 top-1 h-2.5 w-2.5 opacity-55" />
              )}
            </button>
          );
        })}
      </div>

      {/* Concise Legend */}
      <div className="mt-4 flex flex-wrap gap-x-3.5 gap-y-1.5 text-[11px] text-zinc-500 dark:text-zinc-400">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-indigo-600" />
          Aktif
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            className={`h-2.5 w-2.5 rounded-full ${
              navigationMode === 'sequential'
                ? 'bg-emerald-500'
                : 'bg-zinc-900 dark:bg-zinc-100'
            }`}
          />
          {navigationMode === 'sequential' ? 'Selesai' : 'Terjawab'}
        </span>
        {navigationMode === 'free' ? (
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
            Ragu-ragu
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5">
            <Lock className="h-2.5 w-2.5 text-zinc-400" />
            Terkunci
          </span>
        )}
      </div>
    </div>
  );
}
