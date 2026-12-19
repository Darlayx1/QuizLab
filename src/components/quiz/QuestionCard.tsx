import { Check, CheckCircle2, Flag } from 'lucide-react';
import { motion } from 'framer-motion';
import { OPTION_LETTERS } from '../../constants/presets';
import type {
  NavigationMode,
  QuizQuestion,
  QuizType,
  UserAnswerValue,
} from '../../types/quiz';
import { MarkdownContent } from '../ui/MarkdownContent';

interface QuestionCardProps {
  question: QuizQuestion;
  questionIndex: number;
  totalQuestions: number;
  quizType: QuizType;
  navigationMode: NavigationMode;
  answer: UserAnswerValue;
  isFlagged: boolean;
  onAnswerChange: (value: UserAnswerValue) => void;
  onToggleFlag: () => void;
}

export function QuestionCard({
  question,
  questionIndex,
  totalQuestions,
  quizType,
  navigationMode,
  answer,
  isFlagged,
  onAnswerChange,
  onToggleFlag,
}: QuestionCardProps) {
  const stringVal = typeof answer === 'string' ? answer : '';
  const wordCount = stringVal.trim() ? stringVal.trim().split(/\s+/).length : 0;

  return (
    <motion.div
      key={question.id}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
      className="rounded-3xl border border-zinc-200/90 bg-white p-5 shadow-[0_6px_28px_rgba(9,9,11,0.03)] sm:p-7 dark:border-zinc-800/90 dark:bg-zinc-900/80 dark:shadow-none"
    >
      {/* Question Header */}
      <div className="mb-5 flex items-center justify-between gap-3 border-b border-zinc-100 pb-4 dark:border-zinc-800/80">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-7 items-center rounded-lg bg-zinc-950 px-2.5 font-mono text-xs font-semibold text-white dark:bg-zinc-100 dark:text-zinc-950">
            #{questionIndex + 1}
          </span>
          <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
            dari {totalQuestions} pertanyaan
          </span>
        </div>

        {navigationMode === 'free' && (
          <button
            type="button"
            onClick={onToggleFlag}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition-all active:scale-95 ${
              isFlagged
                ? 'border-amber-300 bg-amber-50 text-amber-700 dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-300'
                : 'border-zinc-200 bg-white text-zinc-500 hover:border-zinc-300 hover:text-zinc-800 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-200'
            }`}
          >
            <Flag className={`h-3.5 w-3.5 ${isFlagged ? 'fill-current' : ''}`} />
            <span>{isFlagged ? 'Ditandai' : 'Ragu-ragu'}</span>
          </button>
        )}
      </div>

      {/* Question Body (Markdown + KaTeX) */}
      <div className="max-w-[72ch] text-zinc-950 dark:text-zinc-50">
        <MarkdownContent
          content={question.question}
          className="text-[15.5px] font-medium leading-[1.72] sm:text-[17px]"
        />
      </div>

      {/* Answer Surface by Quiz Type */}
      <div className="mt-6">
        {quizType === 'multiple_choice' && question.options && (
          <div className="space-y-2.5" role="radiogroup" aria-label="Pilihan jawaban">
            {question.options.map((optText, idx) => {
              const selected = answer === idx;
              const letter = OPTION_LETTERS[idx] ?? String(idx + 1);
              return (
                <button
                  key={idx}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => onAnswerChange(idx)}
                  className={`group flex w-full items-start gap-3.5 rounded-2xl border p-3.5 text-left transition-all duration-150 active:scale-[0.995] sm:p-4 ${
                    selected
                      ? 'border-indigo-500 bg-indigo-50/60 ring-2 ring-indigo-500/15 dark:border-indigo-400 dark:bg-indigo-500/12'
                      : 'border-zinc-200/90 bg-zinc-50/40 hover:border-zinc-300 hover:bg-white dark:border-zinc-800 dark:bg-zinc-950/40 dark:hover:border-zinc-700 dark:hover:bg-zinc-900'
                  }`}
                >
                  <span
                    className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-bold transition-colors ${
                      selected
                        ? 'bg-indigo-600 text-white dark:bg-indigo-500'
                        : 'border border-zinc-200 bg-white text-zinc-600 group-hover:border-zinc-300 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300'
                    }`}
                  >
                    {letter}
                  </span>
                  <div className="min-w-0 flex-1 pt-0.5 text-sm text-zinc-800 sm:text-[15px] dark:text-zinc-200">
                    <MarkdownContent content={optText} />
                  </div>
                  {selected && (
                    <CheckCircle2 className="mt-1 h-4.5 w-4.5 shrink-0 text-indigo-600 dark:text-indigo-400" />
                  )}
                </button>
              );
            })}
          </div>
        )}

        {quizType === 'true_false' && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2" role="radiogroup">
            {[
              { value: true, label: 'Benar', sub: 'Pernyataan tepat', shortcut: 'T' },
              { value: false, label: 'Salah', sub: 'Pernyataan keliru', shortcut: 'F' },
            ].map((item) => {
              const selected = answer === item.value;
              return (
                <button
                  key={String(item.value)}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => onAnswerChange(item.value)}
                  className={`flex items-center justify-between rounded-2xl border p-4 text-left transition-all active:scale-[0.99] sm:p-5 ${
                    selected
                      ? 'border-indigo-500 bg-indigo-50/60 ring-2 ring-indigo-500/15 dark:border-indigo-400 dark:bg-indigo-500/12'
                      : 'border-zinc-200/90 bg-zinc-50/40 hover:border-zinc-300 hover:bg-white dark:border-zinc-800 dark:bg-zinc-950/40 dark:hover:border-zinc-700'
                  }`}
                >
                  <div>
                    <span className="font-display text-base font-bold text-zinc-950 dark:text-zinc-50">
                      {item.label}
                    </span>
                    <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">{item.sub}</p>
                  </div>
                  <div
                    className={`flex h-8 w-8 items-center justify-center rounded-xl font-mono text-xs font-bold ${
                      selected
                        ? 'bg-indigo-600 text-white dark:bg-indigo-500'
                        : 'border border-zinc-200 bg-white text-zinc-500 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-400'
                    }`}
                  >
                    {selected ? <Check className="h-4 w-4" /> : item.shortcut}
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {quizType === 'short_answer' && (
          <div>
            <label
              htmlFor={`short-answer-${question.id}`}
              className="mb-2 block text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400"
            >
              Jawaban Singkat Anda
            </label>
            <input
              id={`short-answer-${question.id}`}
              type="text"
              value={stringVal}
              onChange={(e) => onAnswerChange(e.target.value)}
              placeholder="Ketik jawaban singkat dan tepat di sini..."
              autoFocus
              className="w-full rounded-2xl border border-zinc-200 bg-zinc-50/60 px-4 py-3.5 text-sm text-zinc-950 placeholder:text-zinc-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10 sm:text-base dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
            />
            <div className="mt-2 flex items-center justify-between text-xs text-zinc-400 dark:text-zinc-500">
              <span>Akan dievaluasi langsung oleh AI berdasarkan ketepatan konsep.</span>
              <span className="font-mono">{stringVal.length} karakter</span>
            </div>
          </div>
        )}

        {quizType === 'essay' && (
          <div>
            <label
              htmlFor={`essay-answer-${question.id}`}
              className="mb-2 block text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400"
            >
              Uraian Jawaban Esai Anda
            </label>
            <textarea
              id={`essay-answer-${question.id}`}
              rows={7}
              value={stringVal}
              onChange={(e) => onAnswerChange(e.target.value)}
              placeholder="Tuliskan penjelasan terstruktur, argumen, atau langkah penyelesaian Anda secara lengkap di sini..."
              className="w-full resize-y rounded-2xl border border-zinc-200 bg-zinc-50/60 px-4 py-3.5 text-sm leading-relaxed text-zinc-950 placeholder:text-zinc-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10 sm:text-[15px] dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
            />
            <div className="mt-2 flex items-center justify-between text-xs text-zinc-400 dark:text-zinc-500">
              <span>Evaluasi AI mempertimbangkan ketepatan konsep, kelengkapan, dan penalaran.</span>
              <span className="font-mono">{wordCount} kata</span>
            </div>
          </div>
        )}
      </div>
    </motion.div>
  );
}
