import { AnimatePresence, motion } from 'framer-motion';
import {
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  MinusCircle,
  Sparkles,
  X,
  XCircle,
} from 'lucide-react';
import { OPTION_LETTERS } from '../../constants/presets';
import type {
  QuestionEvaluation,
  QuizQuestion,
  QuizType,
  UserAnswerValue,
} from '../../types/quiz';
import { MarkdownContent } from '../ui/MarkdownContent';

interface QuestionReviewCardProps {
  question: QuizQuestion;
  index: number;
  quizType: QuizType;
  userAnswer: UserAnswerValue;
  evaluation: QuestionEvaluation;
  explanationOpen: boolean;
  onToggleExplanation: () => void;
}

export function QuestionReviewCard({
  question,
  index,
  quizType,
  userAnswer,
  evaluation,
  explanationOpen,
  onToggleExplanation,
}: QuestionReviewCardProps) {
  const statusMeta = {
    correct: {
      label: 'Benar',
      icon: CheckCircle2,
      pill: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30',
      accentBar: 'bg-emerald-500',
    },
    partial: {
      label: 'Parsial',
      icon: MinusCircle,
      pill: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30',
      accentBar: 'bg-amber-500',
    },
    incorrect: {
      label: 'Salah',
      icon: XCircle,
      pill: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30',
      accentBar: 'bg-rose-500',
    },
    unanswered: {
      label: 'Tidak Dijawab',
      icon: MinusCircle,
      pill: 'bg-zinc-100 text-zinc-600 border-zinc-200 dark:bg-zinc-800 dark:text-zinc-400 dark:border-zinc-700',
      accentBar: 'bg-zinc-300 dark:bg-zinc-700',
    },
  }[evaluation.status];

  const StatusIcon = statusMeta.icon;
  const isOpenEnded = quizType === 'short_answer' || quizType === 'essay';

  return (
    <article
      id={`review-q-${question.id}`}
      className="scroll-mt-24 overflow-hidden rounded-3xl border border-zinc-200/90 bg-white shadow-[0_4px_20px_rgba(9,9,11,0.025)] dark:border-zinc-800/90 dark:bg-zinc-900/75 dark:shadow-none"
    >
      {/* Top thin status bar */}
      <div className={`h-1 w-full ${statusMeta.accentBar}`} />

      <div className="p-5 sm:p-6">
        {/* Card Header */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-7 items-center rounded-lg bg-zinc-950 px-2.5 font-mono text-xs font-semibold text-white dark:bg-zinc-100 dark:text-zinc-950">
              #{index + 1}
            </span>
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${statusMeta.pill}`}
            >
              <StatusIcon className="h-3.5 w-3.5" />
              <span>{statusMeta.label}</span>
            </span>
          </div>

          <span className="rounded-lg bg-zinc-100 px-2.5 py-1 font-mono text-xs font-semibold text-zinc-800 dark:bg-zinc-800 dark:text-zinc-200">
            Nilai: {evaluation.score}/100
          </span>
        </div>

        {/* Full Question Preview */}
        <div className="max-w-[74ch] text-zinc-950 dark:text-zinc-50">
          <MarkdownContent content={question.question} className="text-[15px] font-medium sm:text-base" />
        </div>

        {/* Answer Preview by Quiz Type */}
        <div className="mt-5">
          {/* Multiple Choice 5 Options Preview */}
          {quizType === 'multiple_choice' && question.options && (
            <div className="space-y-2">
              {question.options.map((opt, idx) => {
                const isCorrectOpt = idx === question.correctOptionIndex;
                const isUserChoice = userAnswer === idx;
                const letter = OPTION_LETTERS[idx] ?? String(idx + 1);

                let style =
                  'border-zinc-200/80 bg-zinc-50/40 text-zinc-700 dark:border-zinc-800 dark:bg-zinc-950/40 dark:text-zinc-300';
                let letterStyle =
                  'bg-white border border-zinc-200 text-zinc-500 dark:bg-zinc-900 dark:border-zinc-700 dark:text-zinc-400';

                if (isCorrectOpt) {
                  style =
                    'border-emerald-300 bg-emerald-50/70 text-emerald-950 dark:border-emerald-500/40 dark:bg-emerald-500/12 dark:text-emerald-100';
                  letterStyle = 'bg-emerald-600 text-white border-emerald-600';
                } else if (isUserChoice && !isCorrectOpt) {
                  style =
                    'border-rose-300 bg-rose-50/70 text-rose-950 dark:border-rose-500/40 dark:bg-rose-500/12 dark:text-rose-100';
                  letterStyle = 'bg-rose-600 text-white border-rose-600';
                }

                return (
                  <div
                    key={idx}
                    className={`flex items-start gap-3 rounded-2xl border px-3.5 py-2.5 text-sm ${style}`}
                  >
                    <span
                      className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md font-mono text-[11px] font-bold ${letterStyle}`}
                    >
                      {letter}
                    </span>
                    <div className="min-w-0 flex-1 pt-0.5">
                      <MarkdownContent content={opt} className="text-sm" />
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5 pt-0.5">
                      {isUserChoice && isCorrectOpt && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2 py-0.5 text-[10px] font-semibold text-white">
                          <Check className="h-3 w-3" />
                          Jawaban Anda
                        </span>
                      )}
                      {!isUserChoice && isCorrectOpt && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-emerald-600/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:bg-emerald-500/25 dark:text-emerald-300">
                          Kunci Jawaban
                        </span>
                      )}
                      {isUserChoice && !isCorrectOpt && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-rose-600 px-2 py-0.5 text-[10px] font-semibold text-white">
                          <X className="h-3 w-3" />
                          Jawaban Anda
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* True / False Preview */}
          {quizType === 'true_false' && (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div className="rounded-2xl border border-zinc-200/80 bg-zinc-50/70 p-3.5 dark:border-zinc-800 dark:bg-zinc-950/60">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                  Jawaban Anda
                </span>
                <p className="mt-1 font-display text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  {typeof userAnswer === 'boolean'
                    ? userAnswer
                      ? 'Benar'
                      : 'Salah'
                    : 'Tidak dijawab'}
                </p>
              </div>
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-3.5 dark:border-emerald-500/30 dark:bg-emerald-500/10">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                  Kunci Jawaban
                </span>
                <p className="mt-1 font-display text-sm font-semibold text-emerald-900 dark:text-emerald-200">
                  {question.correctBoolean ? 'Benar' : 'Salah'}
                </p>
              </div>
            </div>
          )}

          {/* Short Answer & Essay Preview + AI Evaluation Feedback */}
          {isOpenEnded && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <div className="rounded-2xl border border-zinc-200/90 bg-zinc-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-950/60">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                    Jawaban Anda
                  </span>
                  {typeof userAnswer === 'string' && userAnswer.trim() ? (
                    <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-zinc-800 dark:text-zinc-200">
                      {userAnswer.trim()}
                    </p>
                  ) : (
                    <p className="mt-1.5 text-sm italic text-zinc-400 dark:text-zinc-500">
                      Tidak ada jawaban yang diisi.
                    </p>
                  )}
                </div>

                <div className="rounded-2xl border border-emerald-200/90 bg-emerald-50/50 p-4 dark:border-emerald-500/30 dark:bg-emerald-500/10">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                    Jawaban Referensi / Kunci
                  </span>
                  <div className="mt-1.5 text-sm text-emerald-950 dark:text-emerald-100">
                    <MarkdownContent content={question.referenceAnswer || '—'} />
                  </div>
                </div>
              </div>

              {/* AI Grader Feedback */}
              <div className="rounded-2xl border border-indigo-200/80 bg-indigo-50/50 p-4 dark:border-indigo-500/25 dark:bg-indigo-500/10">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-indigo-700 dark:text-indigo-300">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Evaluasi & Umpan Balik AI</span>
                </div>
                <p className="mt-1.5 text-sm leading-relaxed text-indigo-950/90 dark:text-indigo-100/90">
                  {evaluation.feedback}
                </p>
                {question.gradingRubric && question.gradingRubric.length > 0 && (
                  <div className="mt-3 border-t border-indigo-200/60 pt-2.5 dark:border-indigo-500/20">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600/80 dark:text-indigo-400/80">
                      Poin Rubrik Penilaian
                    </span>
                    <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs text-indigo-900/80 dark:text-indigo-200/80">
                      {question.gradingRubric.map((point, idx) => (
                        <li key={idx}>{point}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Integrated Explanation Drawer */}
        <div className="mt-5 border-t border-zinc-100 pt-4 dark:border-zinc-800/80">
          <button
            type="button"
            onClick={onToggleExplanation}
            aria-expanded={explanationOpen}
            className="flex w-full items-center justify-between gap-2 text-left text-xs font-semibold text-zinc-700 transition-colors hover:text-indigo-600 dark:text-zinc-300 dark:hover:text-indigo-400"
          >
            <span className="inline-flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-indigo-500" />
              <span>Pembahasan Lengkap</span>
            </span>
            <ChevronDown
              className={`h-4 w-4 transition-transform duration-200 ${
                explanationOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          <AnimatePresence initial={false}>
            {explanationOpen && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.2 }}
                className="overflow-hidden"
              >
                <div className="mt-3 rounded-2xl border border-zinc-200/70 bg-zinc-50/75 p-4 text-zinc-700 dark:border-zinc-800 dark:bg-zinc-950/60 dark:text-zinc-300">
                  <MarkdownContent content={question.explanation} className="text-sm" />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </article>
  );
}
