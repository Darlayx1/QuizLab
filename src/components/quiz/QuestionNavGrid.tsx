import { motion } from 'framer-motion';
import { Check, Flag, Lock } from 'lucide-react';
import { SPRING_BOUNCY, SPRING_SNAPPY } from '../../constants/motion';
import { isAssertionReasonAnswer } from '../../services/gradingService';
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
  if (typeof value === 'number') return Number.isFinite(value);
  if (Array.isArray(value)) return value.length > 0;
  if (isAssertionReasonAnswer(value)) {
    if (value.assertionTrue === null || value.reasonTrue === null) return false;
    if (value.assertionTrue && value.reasonTrue) {
      return value.causalLink !== null;
    }
    return true;
  }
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
            'bg-white text-zinc-600 hover:bg-zinc-200/70 hover:text-zinc-950 dark:bg-zinc-950/75 dark:text-zinc-400 dark:hover:bg-zinc-800';

          if (isCurrent) {
            cellStyle = 'text-white';
          } else if (isSequentialPassed) {
            cellStyle = answered
              ? 'bg-emerald-100/90 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300'
              : 'bg-zinc-200/75 text-zinc-400 dark:bg-zinc-800 dark:text-zinc-500';
          } else if (isSequentialLocked) {
            cellStyle =
              'bg-white/60 text-zinc-400 dark:bg-zinc-950/40 dark:text-zinc-600';
          } else if (flagged) {
            cellStyle =
              'bg-amber-100/90 text-amber-900 hover:bg-amber-200/75 dark:bg-amber-500/20 dark:text-amber-300';
          } else if (answered) {
            cellStyle =
              'bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950';
          }

          return (
            <motion.button
              key={q.id}
              whileHover={isSequentialLocked || isCurrent ? undefined : { scale: 1.06 }}
              whileTap={isSequentialLocked ? undefined : { scale: 0.9 }}
              transition={SPRING_SNAPPY}
              type="button"
              disabled={isSequentialLocked}
              onClick={() => onSelectIndex(idx)}
              aria-label={`Soal ${idx + 1}${isCurrent ? ' (sedang dikerjakan)' : answered ? ' (terjawab)' : ''}`}
              aria-current={isCurrent ? 'step' : undefined}
              className={`relative isolate z-0 flex h-10 items-center justify-center rounded-xl font-mono text-xs font-semibold transition-colors disabled:cursor-not-allowed ${cellStyle}`}
            >
              {isCurrent && (
                <motion.span
                  layoutId="quiz-nav-active-cell"
                  transition={SPRING_SNAPPY}
                  className="absolute inset-0 -z-10 rounded-xl bg-indigo-600 ring-2 ring-indigo-500/25 dark:bg-indigo-500"
                />
              )}

              {isSequentialLocked && !isSequentialPassed ? (
                <span className="flex items-center gap-0.5 opacity-65">
                  <span>{idx + 1}</span>
                </span>
              ) : (
                <span>{idx + 1}</span>
              )}

              {!isCurrent && flagged && navigationMode === 'free' && (
                <motion.span
                  initial={{ scale: 0, rotate: -18 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={SPRING_BOUNCY}
                  className="absolute right-1 top-1"
                >
                  <Flag className="h-2.5 w-2.5 fill-amber-500 text-amber-500" />
                </motion.span>
              )}
              {isSequentialPassed && answered && (
                <motion.span
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={SPRING_BOUNCY}
                  className="absolute right-1 top-1"
                >
                  <Check className="h-2.5 w-2.5" />
                </motion.span>
              )}
              {isSequentialLocked && !isSequentialPassed && (
                <Lock className="absolute right-1 top-1 h-2.5 w-2.5 opacity-55" />
              )}
            </motion.button>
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
