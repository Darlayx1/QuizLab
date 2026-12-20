import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  CircleDashed,
  CircleDot,
  Sparkles,
  X,
  XCircle,
} from 'lucide-react';
import { OPTION_LETTERS, supportsPartialStatus } from '../../constants/presets';
import { getQuizUiText } from '../../constants/quizLabels';
import { isMatchingAnswerMap } from '../../services/gradingService';
import type {
  QuestionEvaluation,
  QuizLanguage,
  QuizQuestion,
  QuizType,
  UserAnswerValue,
} from '../../types/quiz';
import { MarkdownContent } from '../ui/MarkdownContent';

interface QuestionReviewCardProps {
  question: QuizQuestion;
  index: number;
  quizType: QuizType;
  language: QuizLanguage;
  userAnswer: UserAnswerValue;
  evaluation: QuestionEvaluation;
  explanationOpen: boolean;
  isHighlighted?: boolean;
  onToggleExplanation: () => void;
}

export function QuestionReviewCard({
  question,
  index,
  quizType,
  language,
  userAnswer,
  evaluation,
  explanationOpen,
  isHighlighted = false,
  onToggleExplanation,
}: QuestionReviewCardProps) {
  const ui = getQuizUiText(language);

  const statusMeta = {
    correct: {
      label: ui.statusLabels.correct,
      icon: CheckCircle2,
      pill: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30',
      scoreBadge:
        'bg-emerald-50 text-emerald-800 border-emerald-200/80 dark:bg-emerald-500/15 dark:text-emerald-200 dark:border-emerald-500/30',
      feedbackBox:
        'border-emerald-200/80 bg-emerald-50/50 text-emerald-950 dark:border-emerald-500/25 dark:bg-emerald-500/10 dark:text-emerald-100',
      accentBar: 'bg-emerald-500',
    },
    partial: {
      label: ui.statusLabels.partial,
      icon: CircleDot,
      pill: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30',
      scoreBadge:
        'bg-amber-50 text-amber-800 border-amber-200/80 dark:bg-amber-500/15 dark:text-amber-200 dark:border-amber-500/30',
      feedbackBox:
        'border-amber-200/80 bg-amber-50/50 text-zinc-800 dark:border-amber-500/25 dark:bg-amber-500/10 dark:text-zinc-200',
      accentBar: 'bg-amber-500',
    },
    incorrect: {
      label: ui.statusLabels.incorrect,
      icon: XCircle,
      pill: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30',
      scoreBadge:
        'bg-rose-50 text-rose-800 border-rose-200/80 dark:bg-rose-500/15 dark:text-rose-200 dark:border-rose-500/30',
      feedbackBox:
        'border-rose-200/80 bg-rose-50/50 text-rose-950 dark:border-rose-500/25 dark:bg-rose-500/10 dark:text-rose-100',
      accentBar: 'bg-rose-500',
    },
    unanswered: {
      label: ui.statusLabels.unanswered,
      icon: CircleDashed,
      pill: 'bg-zinc-100 text-zinc-700 border-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700',
      scoreBadge:
        'bg-zinc-100 text-zinc-700 border-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700',
      feedbackBox:
        'border-zinc-200 bg-zinc-50 text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300',
      accentBar: 'bg-zinc-300 dark:bg-zinc-700',
    },
  }[evaluation.status];

  const StatusIcon = statusMeta.icon;
  const isOpenEnded = quizType === 'short_answer' || quizType === 'essay';
  const showNumericScore = supportsPartialStatus(quizType);
  const userOrder = Array.isArray(userAnswer) ? userAnswer : null;
  const userMatchingMap = isMatchingAnswerMap(userAnswer) ? userAnswer : null;
  const hasAiFeedback =
    isOpenEnded &&
    evaluation.status !== 'unanswered' &&
    evaluation.feedback.trim().length > 0;
  const hasRubric = Boolean(question.gradingRubric && question.gradingRubric.length > 0);
  const explanationPanelId = `review-explanation-panel-${question.id}`;

  return (
    <article
      id={`review-q-${question.id}`}
      tabIndex={-1}
      className={`print-avoid-break scroll-mt-32 rounded-3xl border bg-white shadow-[0_4px_20px_rgba(9,9,11,0.025)] transition-shadow duration-300 focus:outline-none dark:bg-zinc-900/75 dark:shadow-none ${
        isHighlighted
          ? 'border-indigo-400 ring-4 ring-indigo-500/20 dark:border-indigo-400 dark:ring-indigo-400/20'
          : 'border-zinc-200/90 dark:border-zinc-800/90'
      }`}
    >
      {/* Top thin status bar */}
      <div className="overflow-hidden rounded-t-3xl">
        <div className={`h-1 w-full ${statusMeta.accentBar}`} />
      </div>

      <div className="min-w-0 p-5 sm:p-6">
        {/* Card Header */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2">
            <h3 className="inline-flex h-7 items-center rounded-lg bg-zinc-950 px-2.5 font-mono text-xs font-semibold text-white dark:bg-zinc-100 dark:text-zinc-950">
              <span className="sr-only">{ui.questionPrefix} </span>#{index + 1}
            </h3>
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${statusMeta.pill}`}
            >
              <StatusIcon className="h-3.5 w-3.5 shrink-0" />
              <span>{statusMeta.label}</span>
            </span>
          </div>

          {showNumericScore && (
            <span
              className={`rounded-lg border px-2.5 py-1 font-mono text-xs font-semibold ${statusMeta.scoreBadge}`}
            >
              {ui.scoreLabel}: {evaluation.score}/100
            </span>
          )}
        </div>

        {/* Full Question Preview */}
        <div className="min-w-0 max-w-[74ch] text-zinc-950 dark:text-zinc-50">
          <MarkdownContent
            content={question.question}
            className="text-[15px] font-medium sm:text-base"
          />
        </div>

        {/* Answer Preview by Quiz Type */}
        <div className="mt-5 min-w-0">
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
                  'bg-white border border-zinc-200 text-zinc-600 dark:bg-zinc-900 dark:border-zinc-700 dark:text-zinc-300';

                if (isCorrectOpt) {
                  style =
                    'border-emerald-300 bg-emerald-50/70 text-emerald-950 dark:border-emerald-500/40 dark:bg-emerald-500/12 dark:text-emerald-100';
                  letterStyle = 'bg-emerald-600 text-white border-emerald-600';
                } else if (isUserChoice && !isCorrectOpt) {
                  style =
                    'border-rose-300 bg-rose-50/70 text-rose-950 dark:border-rose-500/40 dark:bg-rose-500/12 dark:text-rose-100';
                  letterStyle = 'bg-rose-600 text-white border-rose-600';
                }

                const hasStatusBadge = isCorrectOpt || isUserChoice;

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

                    <div className="flex min-w-0 flex-1 flex-col gap-1.5 sm:flex-row sm:items-start sm:justify-between sm:gap-3">
                      <div className="min-w-0 flex-1 pt-0.5">
                        <MarkdownContent content={opt} compact className="text-sm" />
                      </div>

                      {hasStatusBadge && (
                        <div className="flex shrink-0 items-center gap-1.5 sm:pt-0.5">
                          {isUserChoice && isCorrectOpt && (
                            <span className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2 py-0.5 text-[11px] font-semibold text-white">
                              <Check className="h-3 w-3 shrink-0" />
                              <span>{ui.correctAnswerBadge}</span>
                            </span>
                          )}
                          {!isUserChoice && isCorrectOpt && (
                            <span className="inline-flex items-center gap-1 rounded-md bg-emerald-600/15 px-2 py-0.5 text-[11px] font-semibold text-emerald-800 dark:bg-emerald-500/25 dark:text-emerald-200">
                              <Check className="h-3 w-3 shrink-0" />
                              <span>{ui.correctAnswerLabel}</span>
                            </span>
                          )}
                          {isUserChoice && !isCorrectOpt && (
                            <span className="inline-flex items-center gap-1 rounded-md bg-rose-600 px-2 py-0.5 text-[11px] font-semibold text-white">
                              <X className="h-3 w-3 shrink-0" />
                              <span>{ui.userAnswerLabel}</span>
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}

              {userAnswer === null && (
                <p className="mt-2 inline-flex items-center gap-1.5 text-xs italic text-zinc-500 dark:text-zinc-400">
                  <CircleDashed className="h-3.5 w-3.5 shrink-0" />
                  <span>{ui.unansweredOptionNotice}</span>
                </p>
              )}
            </div>
          )}

          {/* True / False Preview with Semantic User Answer Styling */}
          {quizType === 'true_false' && (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {(() => {
                const isAnswered = typeof userAnswer === 'boolean';
                const isCorrect = isAnswered && userAnswer === Boolean(question.correctBoolean);
                const userBoxTone = !isAnswered
                  ? 'border-zinc-200/90 bg-zinc-50/70 dark:border-zinc-800 dark:bg-zinc-950/60'
                  : isCorrect
                    ? 'border-emerald-300 bg-emerald-50/70 dark:border-emerald-500/35 dark:bg-emerald-500/12'
                    : 'border-rose-300 bg-rose-50/70 dark:border-rose-500/35 dark:bg-rose-500/12';
                const userLabelTone = !isAnswered
                  ? 'text-zinc-600 dark:text-zinc-300'
                  : isCorrect
                    ? 'text-emerald-700 dark:text-emerald-300'
                    : 'text-rose-700 dark:text-rose-300';
                const userValueTone = !isAnswered
                  ? 'italic font-normal text-zinc-500 dark:text-zinc-400'
                  : isCorrect
                    ? 'font-display font-semibold text-emerald-950 dark:text-emerald-100'
                    : 'font-display font-semibold text-rose-950 dark:text-rose-100';

                return (
                  <div className={`rounded-2xl border p-3.5 ${userBoxTone}`}>
                    <span
                      className={`text-[11px] font-semibold uppercase tracking-wider ${userLabelTone}`}
                    >
                      {ui.userAnswerLabel}
                    </span>
                    <div className={`mt-1.5 flex items-center gap-1.5 text-sm ${userValueTone}`}>
                      {!isAnswered ? (
                        <CircleDashed className="h-4 w-4 shrink-0 text-zinc-500 dark:text-zinc-400" />
                      ) : isCorrect ? (
                        <Check className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <X className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
                      )}
                      <span>
                        {isAnswered
                          ? userAnswer
                            ? ui.trueLabel
                            : ui.falseLabel
                          : ui.unansweredText}
                      </span>
                    </div>
                  </div>
                );
              })()}

              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-3.5 dark:border-emerald-500/30 dark:bg-emerald-500/10">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                  {ui.correctAnswerLabel}
                </span>
                <div className="mt-1.5 flex items-center gap-1.5 font-display text-sm font-semibold text-emerald-950 dark:text-emerald-100">
                  <Check className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  <span>{question.correctBoolean ? ui.trueLabel : ui.falseLabel}</span>
                </div>
              </div>
            </div>
          )}

          {/* Ordering Review (Full Markdown/KaTeX + Correct-Position Diff Cue) */}
          {quizType === 'ordering' && question.orderingItems && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <div className="rounded-2xl border border-zinc-200/90 bg-zinc-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-950/60">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-300">
                    {ui.yourOrderTitle}
                  </span>
                  {userOrder && userOrder.length === question.orderingItems.length ? (
                    <ol className="mt-2.5 space-y-2">
                      {userOrder.map((origIdx, pos) => {
                        const isPosRight = origIdx === pos;
                        return (
                          <li
                            key={`${pos}-${origIdx}`}
                            className={`flex items-start gap-2 rounded-xl border px-2.5 py-2 text-xs sm:text-sm ${
                              isPosRight
                                ? 'border-emerald-200 bg-emerald-50/70 text-emerald-950 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-100'
                                : 'border-rose-200 bg-rose-50/70 text-rose-950 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-100'
                            }`}
                          >
                            <span
                              className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md font-mono text-[10px] font-bold text-white ${
                                isPosRight ? 'bg-emerald-600' : 'bg-rose-600'
                              }`}
                            >
                              {pos + 1}
                            </span>
                            <div className="min-w-0 flex-1">
                              <MarkdownContent
                                content={question.orderingItems?.[origIdx] ?? ''}
                                compact
                                className="text-xs sm:text-sm"
                              />
                              {!isPosRight && (
                                <span className="mt-1 inline-block rounded-md bg-rose-600/12 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-rose-800 dark:bg-rose-500/20 dark:text-rose-200">
                                  {ui.shouldBePositionPrefix}
                                  {origIdx + 1}
                                </span>
                              )}
                            </div>
                            {isPosRight ? (
                              <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                            ) : (
                              <X className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
                            )}
                          </li>
                        );
                      })}
                    </ol>
                  ) : (
                    <p className="mt-2 text-sm italic text-zinc-500 dark:text-zinc-400">
                      {ui.unansweredText}
                    </p>
                  )}
                </div>

                <div className="rounded-2xl border border-emerald-200/90 bg-emerald-50/50 p-4 dark:border-emerald-500/30 dark:bg-emerald-500/10">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                    {ui.correctOrderTitle}
                  </span>
                  <ol className="mt-2.5 space-y-2">
                    {question.orderingItems.map((itemText, pos) => (
                      <li
                        key={pos}
                        className="flex items-start gap-2 rounded-xl border border-emerald-200/70 bg-white/80 px-2.5 py-2 text-xs text-emerald-950 sm:text-sm dark:border-emerald-500/20 dark:bg-zinc-900/60 dark:text-emerald-100"
                      >
                        <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-emerald-600 font-mono text-[10px] font-bold text-white">
                          {pos + 1}
                        </span>
                        <div className="min-w-0 flex-1">
                          <MarkdownContent
                            content={itemText}
                            compact
                            className="text-xs sm:text-sm"
                          />
                        </div>
                      </li>
                    ))}
                  </ol>
                </div>
              </div>

              {evaluation.feedback && (
                <div className={`rounded-2xl border px-4 py-3 text-xs ${statusMeta.feedbackBox}`}>
                  <MarkdownContent content={evaluation.feedback} className="text-xs sm:text-sm" />
                </div>
              )}
            </div>
          )}

          {/* Matching Review (Structured Rows + Full Markdown/KaTeX + Distinct Unanswered Tone) */}
          {quizType === 'matching' && question.matchingPairs && (
            <div className="space-y-3">
              <div className="space-y-2">
                {question.matchingPairs.map((pair, leftIdx) => {
                  const chosenRightIdx = userMatchingMap?.[leftIdx];
                  const isUnansweredPair = typeof chosenRightIdx !== 'number';
                  const isCorrectPair = !isUnansweredPair && chosenRightIdx === leftIdx;
                  const chosenRightText = !isUnansweredPair
                    ? question.matchingPairs?.[chosenRightIdx]?.right ?? null
                    : null;

                  const pairBoxStyle = isCorrectPair
                    ? 'border-emerald-200 bg-emerald-50/60 dark:border-emerald-500/30 dark:bg-emerald-500/10'
                    : isUnansweredPair
                      ? 'border-zinc-200/90 bg-zinc-50/70 dark:border-zinc-800 dark:bg-zinc-950/60'
                      : 'border-rose-200 bg-rose-50/50 dark:border-rose-500/30 dark:bg-rose-500/10';

                  return (
                    <div
                      key={leftIdx}
                      className={`rounded-2xl border p-3.5 text-xs sm:text-sm ${pairBoxStyle}`}
                    >
                      <div className="flex items-start gap-2.5">
                        <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-zinc-900 font-mono text-[10px] font-bold text-white dark:bg-zinc-100 dark:text-zinc-950">
                          {leftIdx + 1}
                        </span>

                        <div className="grid min-w-0 flex-1 grid-cols-1 gap-2 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] sm:items-start">
                          <div className="min-w-0 font-semibold text-zinc-900 dark:text-zinc-100">
                            <MarkdownContent
                              content={pair.left}
                              compact
                              className="text-xs sm:text-sm"
                            />
                          </div>

                          <ArrowRight
                            aria-hidden="true"
                            className="hidden h-4 w-4 shrink-0 text-zinc-500 sm:mt-0.5 sm:block dark:text-zinc-400"
                          />

                          <div
                            className={`min-w-0 ${
                              isCorrectPair
                                ? 'font-medium text-emerald-900 dark:text-emerald-200'
                                : isUnansweredPair
                                  ? 'italic text-zinc-500 dark:text-zinc-400'
                                  : 'font-medium text-rose-800 dark:text-rose-200'
                            }`}
                          >
                            {chosenRightText ? (
                              <MarkdownContent
                                content={chosenRightText}
                                compact
                                className="text-xs sm:text-sm"
                              />
                            ) : (
                              <span>{ui.unansweredText}</span>
                            )}
                          </div>
                        </div>

                        <div className="mt-0.5 shrink-0">
                          {isCorrectPair ? (
                            <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                          ) : isUnansweredPair ? (
                            <CircleDashed className="h-4 w-4 text-zinc-500 dark:text-zinc-400" />
                          ) : (
                            <X className="h-4 w-4 text-rose-600 dark:text-rose-400" />
                          )}
                        </div>
                      </div>

                      {!isCorrectPair && (
                        <div className="mt-2.5 flex flex-wrap items-baseline gap-1.5 border-t border-black/5 pt-2 pl-7 text-xs text-emerald-800 dark:border-white/10 dark:text-emerald-300">
                          <strong className="shrink-0">{ui.correctAnswerLabel}:</strong>
                          <div className="min-w-0 flex-1">
                            <MarkdownContent
                              content={pair.right}
                              compact
                              className="text-xs"
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {evaluation.feedback && (
                <div className={`rounded-2xl border px-4 py-3 text-xs ${statusMeta.feedbackBox}`}>
                  <MarkdownContent content={evaluation.feedback} className="text-xs sm:text-sm" />
                </div>
              )}
            </div>
          )}

          {/* Short Answer & Essay Preview + Conditional AI Feedback + Markdown Rubric */}
          {isOpenEnded && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <div className="rounded-2xl border border-zinc-200/90 bg-zinc-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-950/60">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-300">
                    {ui.userAnswerLabel}
                  </span>
                  {typeof userAnswer === 'string' && userAnswer.trim() ? (
                    <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-zinc-800 dark:text-zinc-200">
                      {userAnswer.trim()}
                    </p>
                  ) : (
                    <p className="mt-1.5 text-sm italic text-zinc-500 dark:text-zinc-400">
                      {ui.unansweredText}
                    </p>
                  )}
                </div>

                <div className="rounded-2xl border border-emerald-200/90 bg-emerald-50/50 p-4 dark:border-emerald-500/30 dark:bg-emerald-500/10">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                    {ui.referenceAnswerLabel}
                  </span>
                  <div className="mt-1.5 text-sm text-emerald-950 dark:text-emerald-100">
                    <MarkdownContent content={question.referenceAnswer || '—'} />
                  </div>

                  {/* Show rubric inside Reference Answer when AI feedback box is not shown */}
                  {!hasAiFeedback && hasRubric && question.gradingRubric && (
                    <div className="mt-3 border-t border-emerald-200/70 pt-2.5 dark:border-emerald-500/20">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                        {ui.rubricTitle}
                      </span>
                      <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs text-emerald-950/90 dark:text-emerald-100/90">
                        {question.gradingRubric.map((point, idx) => (
                          <li key={idx}>
                            <MarkdownContent content={point} compact className="text-xs" />
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </div>

              {/* AI Grader Feedback (only shown when question was answered and feedback exists) */}
              {hasAiFeedback && (
                <div className="rounded-2xl border border-indigo-200/80 bg-indigo-50/50 p-4 dark:border-indigo-500/25 dark:bg-indigo-500/10">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-indigo-700 dark:text-indigo-300">
                    <Sparkles className="h-3.5 w-3.5 shrink-0" />
                    <span>{ui.aiFeedbackTitle}</span>
                  </div>
                  <div className="mt-1.5 text-indigo-950/95 dark:text-indigo-100/95">
                    <MarkdownContent
                      content={evaluation.feedback}
                      className="text-sm leading-relaxed"
                    />
                  </div>
                  {hasRubric && question.gradingRubric && (
                    <div className="mt-3 border-t border-indigo-200/60 pt-2.5 dark:border-indigo-500/20">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                        {ui.rubricTitle}
                      </span>
                      <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs text-indigo-950/90 dark:text-indigo-100/90">
                        {question.gradingRubric.map((point, idx) => (
                          <li key={idx}>
                            <MarkdownContent content={point} compact className="text-xs" />
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Integrated Explanation Drawer (44px+ Touch Target + Print Auto-Open) */}
        <div className="mt-5 border-t border-zinc-100 pt-2.5 dark:border-zinc-800/80">
          <button
            type="button"
            onClick={onToggleExplanation}
            aria-expanded={explanationOpen}
            aria-controls={explanationPanelId}
            className="-mx-3 flex min-h-[44px] w-[calc(100%+1.5rem)] items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs font-semibold text-zinc-700 transition-colors hover:bg-zinc-50 hover:text-indigo-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:text-zinc-200 dark:hover:bg-zinc-800/60 dark:hover:text-indigo-400"
          >
            <span className="inline-flex items-center gap-2">
              <BookOpen className="h-4 w-4 shrink-0 text-indigo-500" />
              <span>{ui.explanationTitle}</span>
            </span>
            <ChevronDown
              className={`print-hidden h-4 w-4 shrink-0 transition-transform duration-200 ${
                explanationOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          <AnimatePresence initial={false}>
            {explanationOpen && (
              <motion.div
                id={explanationPanelId}
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.2 }}
                className="overflow-hidden"
              >
                <div className="mt-2 rounded-2xl border border-zinc-200/75 bg-zinc-50/75 p-4 text-zinc-700 dark:border-zinc-800 dark:bg-zinc-950/60 dark:text-zinc-300">
                  <MarkdownContent content={question.explanation} className="text-sm" />
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Ensure collapsed explanations still appear when printing/exporting PDF */}
          {!explanationOpen && (
            <div className="print-force-open hidden">
              <div className="mt-2 rounded-2xl border border-zinc-200/75 bg-zinc-50/75 p-4 text-zinc-700">
                <MarkdownContent content={question.explanation} className="text-sm" />
              </div>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
