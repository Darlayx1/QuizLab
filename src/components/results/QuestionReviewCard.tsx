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
import { EASE_PREMIUM } from '../../constants/motion';
import { OPTION_LETTERS, supportsPartialStatus } from '../../constants/presets';
import { getQuizUiText } from '../../constants/quizLabels';
import {
  isAssertionReasonAnswer,
  isCategorizationAnswerMap,
  isClozeAnswerMap,
  isMatchingAnswerMap,
} from '../../services/gradingService';
import type {
  QuestionEvaluation,
  QuizLanguage,
  QuizQuestion,
  QuizType,
  UserAnswerValue,
} from '../../types/quiz';
import { formatScaleNumber, formatScaleValue } from '../../utils/scaleFormat';
import { ClozeInlineText, parseClozeTemplate } from '../quiz/ClozeQuestionInput';
import { ScaleRulerTrack } from '../quiz/ScaleRulerTrack';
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
      pill: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
      scoreBadge: 'bg-emerald-50 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-200',
      feedbackBox: 'bg-emerald-50/75 text-emerald-950 dark:bg-emerald-500/12 dark:text-emerald-100',
      accentBar: 'bg-emerald-500',
    },
    partial: {
      label: ui.statusLabels.partial,
      icon: CircleDot,
      pill: 'bg-amber-50 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300',
      scoreBadge: 'bg-amber-50 text-amber-800 dark:bg-amber-500/15 dark:text-amber-200',
      feedbackBox: 'bg-amber-50/75 text-zinc-800 dark:bg-amber-500/12 dark:text-zinc-200',
      accentBar: 'bg-amber-500',
    },
    incorrect: {
      label: ui.statusLabels.incorrect,
      icon: XCircle,
      pill: 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300',
      scoreBadge: 'bg-rose-50 text-rose-800 dark:bg-rose-500/15 dark:text-rose-200',
      feedbackBox: 'bg-rose-50/75 text-rose-950 dark:bg-rose-500/12 dark:text-rose-100',
      accentBar: 'bg-rose-500',
    },
    unanswered: {
      label: ui.statusLabels.unanswered,
      icon: CircleDashed,
      pill: 'surface-control text-zinc-700 dark:text-zinc-300',
      scoreBadge: 'surface-control text-zinc-700 dark:text-zinc-300',
      feedbackBox: 'surface-control text-zinc-700 dark:text-zinc-300',
      accentBar: 'bg-zinc-300 dark:bg-zinc-700',
    },
  }[evaluation.status];

  const StatusIcon = statusMeta.icon;
  const isOpenEnded = quizType === 'short_answer' || quizType === 'essay';
  const showNumericScore = supportsPartialStatus(quizType);
  const userOrder = Array.isArray(userAnswer) ? userAnswer : null;
  const userMatchingMap = isMatchingAnswerMap(userAnswer) ? userAnswer : null;
  const userCategorizationMap = isCategorizationAnswerMap(userAnswer) ? userAnswer : null;
  const userClozeMap = isClozeAnswerMap(userAnswer) ? userAnswer : null;
  const userAssertionReason = isAssertionReasonAnswer(userAnswer) ? userAnswer : null;
  const hasAiFeedback =
    isOpenEnded &&
    evaluation.status !== 'unanswered' &&
    evaluation.feedback.trim().length > 0;
  const hasRubric = Boolean(question.gradingRubric && question.gradingRubric.length > 0);
  const explanationPanelId = `review-explanation-panel-${question.id}`;
  const supportsInView = typeof IntersectionObserver !== 'undefined';

  return (
    <motion.article
      id={`review-q-${question.id}`}
      tabIndex={-1}
      initial={{ opacity: 0, y: 12 }}
      animate={supportsInView ? undefined : { opacity: 1, y: 0 }}
      whileInView={supportsInView ? { opacity: 1, y: 0 } : undefined}
      viewport={supportsInView ? { once: true, amount: 0.05 } : undefined}
      transition={{ duration: 0.3, ease: EASE_PREMIUM }}
      className={`surface-section scroll-mt-20 overflow-hidden transition-colors duration-300 focus:outline-none sm:p-0 lg:scroll-mt-36 ${
        isHighlighted
          ? 'animate-sonar-highlight ring-2 ring-indigo-500/45 dark:ring-indigo-400/45'
          : ''
      }`}
    >
      {/* Top thin status accent bar on sm+ */}
      <div className="hidden overflow-hidden rounded-t-3xl sm:block">
        <div className={`h-1 w-full ${statusMeta.accentBar}`} />
      </div>

      <div className="min-w-0 sm:p-6">
        {/* Card Header */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2">
            <h3 className="inline-flex h-7 items-center rounded-lg bg-zinc-950 px-2.5 font-mono text-xs font-semibold text-white dark:bg-zinc-100 dark:text-zinc-950">
              <span className="sr-only">{ui.questionPrefix} </span>#{index + 1}
            </h3>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusMeta.pill}`}
            >
              <StatusIcon className="h-3.5 w-3.5 shrink-0" />
              <span>{statusMeta.label}</span>
            </span>
          </div>

          {showNumericScore && (
            <span
              className={`rounded-lg px-2.5 py-1 font-mono text-xs font-semibold ${statusMeta.scoreBadge}`}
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
          {quizType === 'multiple_choice' && question.options && (
            <div className="space-y-2">
              {question.options.map((opt, idx) => {
                const isCorrectOpt = idx === question.correctOptionIndex;
                const isUserChoice = userAnswer === idx;
                const letter = OPTION_LETTERS[idx] ?? String(idx + 1);

                let style = 'surface-control text-zinc-700 dark:text-zinc-300';
                let letterStyle =
                  'bg-[var(--bg-surface)] text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300';

                if (isCorrectOpt) {
                  style =
                    'bg-emerald-50/90 text-emerald-950 ring-1 ring-emerald-400/45 dark:bg-emerald-500/15 dark:text-emerald-100';
                  letterStyle = 'bg-emerald-600 text-white';
                } else if (isUserChoice && !isCorrectOpt) {
                  style =
                    'bg-rose-50/90 text-rose-950 ring-1 ring-rose-400/45 dark:bg-rose-500/15 dark:text-rose-100';
                  letterStyle = 'bg-rose-600 text-white';
                }

                const hasStatusBadge = isCorrectOpt || isUserChoice;

                return (
                  <div
                    key={idx}
                    className={`flex items-start gap-3 rounded-2xl px-3.5 py-2.5 text-sm ${style}`}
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

          {quizType === 'true_false' && (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {(() => {
                const isAnswered = typeof userAnswer === 'boolean';
                const isCorrect = isAnswered && userAnswer === Boolean(question.correctBoolean);
                const userBoxTone = !isAnswered
                  ? 'surface-control'
                  : isCorrect
                    ? 'bg-emerald-50/85 dark:bg-emerald-500/12'
                    : 'bg-rose-50/85 dark:bg-rose-500/12';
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
                  <div className={`rounded-2xl p-3.5 ${userBoxTone}`}>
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

              <div className="rounded-2xl bg-emerald-50/80 p-3.5 dark:bg-emerald-500/12">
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

          {quizType === 'ordering' && question.orderingItems && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <div className="surface-control rounded-2xl p-4">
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
                            className={`flex items-start gap-2 rounded-xl px-2.5 py-2 text-xs sm:text-sm ${
                              isPosRight
                                ? 'bg-emerald-50/85 text-emerald-950 dark:bg-emerald-500/12 dark:text-emerald-100'
                                : 'bg-rose-50/85 text-rose-950 dark:bg-rose-500/12 dark:text-rose-100'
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

                <div className="rounded-2xl bg-emerald-50/75 p-4 dark:bg-emerald-500/10">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                    {ui.correctOrderTitle}
                  </span>
                  <ol className="mt-2.5 space-y-2">
                    {question.orderingItems.map((itemText, pos) => (
                      <li
                        key={pos}
                        className="flex items-start gap-2 rounded-xl bg-white/85 px-2.5 py-2 text-xs text-emerald-950 sm:text-sm dark:bg-zinc-900/60 dark:text-emerald-100"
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
                <div className={`rounded-2xl px-4 py-3 text-xs ${statusMeta.feedbackBox}`}>
                  <MarkdownContent content={evaluation.feedback} className="text-xs sm:text-sm" />
                </div>
              )}
            </div>
          )}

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
                    ? 'bg-emerald-50/80 dark:bg-emerald-500/12'
                    : isUnansweredPair
                      ? 'surface-control'
                      : 'bg-rose-50/80 dark:bg-rose-500/12';

                  return (
                    <div
                      key={leftIdx}
                      className={`rounded-2xl p-3.5 text-xs sm:text-sm ${pairBoxStyle}`}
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
                <div className={`rounded-2xl px-4 py-3 text-xs ${statusMeta.feedbackBox}`}>
                  <MarkdownContent content={evaluation.feedback} className="text-xs sm:text-sm" />
                </div>
              )}
            </div>
          )}

          {quizType === 'categorization' &&
            question.categories &&
            question.categorizationItems && (
              <div className="space-y-3">
                <div className="space-y-2">
                  {question.categorizationItems.map((item, itemIdx) => {
                    const chosenCatIdx = userCategorizationMap?.[itemIdx];
                    const isUnplaced = typeof chosenCatIdx !== 'number';
                    const isCorrectCat = !isUnplaced && chosenCatIdx === item.categoryIndex;
                    const chosenCatName = !isUnplaced
                      ? question.categories?.[chosenCatIdx] ?? null
                      : null;
                    const correctCatName = question.categories?.[item.categoryIndex] ?? '';

                    const rowTone = isCorrectCat
                      ? 'bg-emerald-50/80 dark:bg-emerald-500/12'
                      : isUnplaced
                        ? 'surface-control'
                        : 'bg-rose-50/80 dark:bg-rose-500/12';

                    return (
                      <div
                        key={itemIdx}
                        className={`rounded-2xl p-3.5 text-xs sm:text-sm ${rowTone}`}
                      >
                        <div className="flex items-start justify-between gap-2.5">
                          <div className="min-w-0 flex-1">
                            <div className="font-semibold text-zinc-900 dark:text-zinc-100">
                              <MarkdownContent
                                content={item.text}
                                compact
                                className="text-xs sm:text-sm"
                              />
                            </div>
                            <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11.5px]">
                              <span
                                className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-semibold ${
                                  isCorrectCat
                                    ? 'bg-emerald-600 text-white'
                                    : isUnplaced
                                      ? 'bg-zinc-200/80 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300'
                                      : 'bg-rose-600 text-white'
                                }`}
                              >
                                {chosenCatName ?? ui.unansweredText}
                              </span>
                              {!isCorrectCat && (
                                <span className="inline-flex items-center gap-1 rounded-md bg-emerald-600/15 px-2 py-0.5 font-semibold text-emerald-800 dark:bg-emerald-500/25 dark:text-emerald-200">
                                  <span>{ui.categorizationShouldBePrefix}</span>
                                  <span>{correctCatName}</span>
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="mt-0.5 shrink-0">
                            {isCorrectCat ? (
                              <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                            ) : isUnplaced ? (
                              <CircleDashed className="h-4 w-4 text-zinc-500 dark:text-zinc-400" />
                            ) : (
                              <X className="h-4 w-4 text-rose-600 dark:text-rose-400" />
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {evaluation.feedback && (
                  <div className={`rounded-2xl px-4 py-3 text-xs ${statusMeta.feedbackBox}`}>
                    <MarkdownContent content={evaluation.feedback} className="text-xs sm:text-sm" />
                  </div>
                )}
              </div>
            )}

          {quizType === 'cloze' &&
            question.clozeTemplate &&
            question.clozeBlanks &&
            question.clozeBank && (
              <div className="space-y-3">
                <div className="surface-control rounded-2xl p-4 sm:p-5">
                  <div className="text-sm leading-[2.1] text-zinc-900 sm:text-[15px] dark:text-zinc-100">
                    {parseClozeTemplate(question.clozeTemplate, question.clozeBlanks.length).map(
                      (seg, segIdx) => {
                        if (seg.kind === 'text') {
                          return <ClozeInlineText key={`rev-txt-${segIdx}`} text={seg.value} />;
                        }
                        const bIdx = seg.blankIndex;
                        const bankIdx = userClozeMap?.[bIdx];
                        const chosenText =
                          typeof bankIdx === 'number' ? question.clozeBank?.[bankIdx] ?? null : null;
                        const expectedText = question.clozeBlanks?.[bIdx] ?? '';
                        const isBlankCorrect =
                          chosenText !== null &&
                          chosenText.trim().toLowerCase() === expectedText.trim().toLowerCase();

                        return (
                          <span
                            key={`rev-blank-${bIdx}`}
                            className="mx-1 inline-flex flex-wrap items-center gap-1 align-baseline"
                          >
                            <span
                              className={`inline-flex items-center gap-1 rounded-xl px-2 py-0.5 text-xs font-semibold sm:text-[13px] ${
                                isBlankCorrect
                                  ? 'bg-emerald-100/90 text-emerald-900 ring-1 ring-emerald-500/40 dark:bg-emerald-500/20 dark:text-emerald-200'
                                  : chosenText !== null
                                    ? 'bg-rose-100/90 text-rose-900 ring-1 ring-rose-500/40 dark:bg-rose-500/20 dark:text-rose-200'
                                    : 'bg-zinc-200/80 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300'
                              }`}
                            >
                              <span className="font-mono text-[10px] opacity-70">#{bIdx + 1}</span>
                              <span
                                className={
                                  !isBlankCorrect && chosenText !== null
                                    ? 'line-through decoration-rose-500/80'
                                    : ''
                                }
                              >
                                {chosenText ?? ui.unansweredText}
                              </span>
                              {isBlankCorrect ? (
                                <Check className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                              ) : (
                                <X className="h-3 w-3 text-rose-600 dark:text-rose-400" />
                              )}
                            </span>
                            {!isBlankCorrect && (
                              <span className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-2 py-0.5 text-xs font-semibold text-white dark:bg-emerald-500">
                                <Check className="h-3 w-3" />
                                <span>{expectedText}</span>
                              </span>
                            )}
                          </span>
                        );
                      }
                    )}
                  </div>
                </div>

                {evaluation.feedback && (
                  <div className={`rounded-2xl px-4 py-3 text-xs ${statusMeta.feedbackBox}`}>
                    <MarkdownContent content={evaluation.feedback} className="text-xs sm:text-sm" />
                  </div>
                )}
              </div>
            )}

          {quizType === 'odd_one_out' && question.oddOneOutItems && (
            <div className="space-y-3">
              {question.oddOneOutSharedTrait && (
                <div className="rounded-2xl bg-indigo-50/80 p-3.5 dark:bg-indigo-500/12">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                    <Sparkles className="h-3.5 w-3.5 shrink-0" />
                    <span>{ui.oddOneOutSharedTraitTitle}</span>
                  </div>
                  <p className="mt-1 text-xs font-medium leading-relaxed text-indigo-950 sm:text-sm dark:text-indigo-100">
                    {question.oddOneOutSharedTrait}
                  </p>
                </div>
              )}

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {question.oddOneOutItems.map((itemText, idx) => {
                  const isCorrectOutlier = idx === question.oddOneOutIndex;
                  const isUserChoice = userAnswer === idx;
                  const letter = OPTION_LETTERS[idx] ?? String(idx + 1);

                  let boxStyle = 'surface-control text-zinc-700 dark:text-zinc-300';
                  let letterStyle =
                    'bg-[var(--bg-surface)] text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300';

                  if (isCorrectOutlier) {
                    boxStyle =
                      'bg-emerald-50/90 text-emerald-950 ring-1 ring-emerald-400/45 dark:bg-emerald-500/15 dark:text-emerald-100';
                    letterStyle = 'bg-emerald-600 text-white';
                  } else if (isUserChoice) {
                    boxStyle =
                      'bg-rose-50/90 text-rose-950 ring-1 ring-rose-400/45 dark:bg-rose-500/15 dark:text-rose-100';
                    letterStyle = 'bg-rose-600 text-white';
                  }

                  return (
                    <div
                      key={idx}
                      className={`flex items-start justify-between gap-2.5 rounded-2xl px-3.5 py-2.5 text-sm ${boxStyle}`}
                    >
                      <div className="flex min-w-0 items-start gap-2.5">
                        <span
                          className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md font-mono text-[11px] font-bold ${letterStyle}`}
                        >
                          {letter}
                        </span>
                        <div className="min-w-0 pt-0.5">
                          <MarkdownContent content={itemText} compact className="text-sm" />
                        </div>
                      </div>
                      <div className="shrink-0 pt-0.5">
                        {isCorrectOutlier ? (
                          <span className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2 py-0.5 text-[10.5px] font-semibold text-white">
                            <Check className="h-3 w-3" />
                            <span>
                              {isUserChoice ? ui.correctAnswerBadge : ui.oddOneOutKeyBadge}
                            </span>
                          </span>
                        ) : isUserChoice ? (
                          <span className="inline-flex items-center gap-1 rounded-md bg-rose-600 px-2 py-0.5 text-[10.5px] font-semibold text-white">
                            <X className="h-3 w-3" />
                            <span>{ui.userAnswerLabel}</span>
                          </span>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>

              {userAnswer === null && (
                <p className="inline-flex items-center gap-1.5 text-xs italic text-zinc-500 dark:text-zinc-400">
                  <CircleDashed className="h-3.5 w-3.5 shrink-0" />
                  <span>{ui.unansweredOptionNotice}</span>
                </p>
              )}
            </div>
          )}

          {quizType === 'assertion_reason' &&
            question.assertionText &&
            question.reasonText && (
              <div className="space-y-3">
                {/* Statement & Reason Context */}
                <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                  <div className="surface-control rounded-2xl p-3.5">
                    <span className="text-[10.5px] font-semibold uppercase tracking-wider text-blue-700 dark:text-blue-300">
                      {ui.assertionLabel}
                    </span>
                    <div className="mt-1 text-xs leading-relaxed text-zinc-900 sm:text-sm dark:text-zinc-100">
                      <MarkdownContent content={question.assertionText} compact />
                    </div>
                  </div>
                  <div className="surface-control rounded-2xl p-3.5">
                    <span className="text-[10.5px] font-semibold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                      {ui.reasonLabel}
                    </span>
                    <div className="mt-1 text-xs leading-relaxed text-zinc-900 sm:text-sm dark:text-zinc-100">
                      <MarkdownContent content={question.reasonText} compact />
                    </div>
                  </div>
                </div>

                {/* 3-Row Truth & Causality Matrix */}
                {(() => {
                  const keyA = Boolean(question.assertionTrue);
                  const keyR = Boolean(question.reasonTrue);
                  const keyCApplicable = keyA && keyR;
                  const keyC = keyCApplicable ? Boolean(question.causalLink) : false;

                  const userA = userAssertionReason?.assertionTrue ?? null;
                  const userR = userAssertionReason?.reasonTrue ?? null;
                  const userBothTrue = userA === true && userR === true;
                  const userC = userBothTrue ? userAssertionReason?.causalLink ?? null : null;

                  const rows = [
                    {
                      label: ui.assertionLabel,
                      userText:
                        userA === null ? ui.unansweredText : userA ? ui.trueLabel : ui.falseLabel,
                      keyText: keyA ? ui.trueLabel : ui.falseLabel,
                      isCorrect: userA !== null && userA === keyA,
                      isUnanswered: userA === null,
                    },
                    {
                      label: ui.reasonLabel,
                      userText:
                        userR === null ? ui.unansweredText : userR ? ui.trueLabel : ui.falseLabel,
                      keyText: keyR ? ui.trueLabel : ui.falseLabel,
                      isCorrect: userR !== null && userR === keyR,
                      isUnanswered: userR === null,
                    },
                    {
                      label: ui.causalRowLabel,
                      userText:
                        userA === null || userR === null
                          ? ui.unansweredText
                          : !userBothTrue
                            ? ui.causalNotApplicableBadge
                            : userC === null
                              ? ui.unansweredText
                              : userC
                                ? ui.causalYesLabel
                                : ui.causalNoLabel,
                      keyText: !keyCApplicable
                        ? ui.causalNotApplicableBadge
                        : keyC
                          ? ui.causalYesLabel
                          : ui.causalNoLabel,
                      isCorrect: keyCApplicable
                        ? userBothTrue && userC !== null && userC === keyC
                        : userA !== null && userR !== null && (!userBothTrue || userC === false),
                      isUnanswered:
                        userA === null || userR === null || (userBothTrue && userC === null),
                    },
                  ];

                  return (
                    <div className="space-y-1.5">
                      {rows.map((row, rIdx) => (
                        <div
                          key={rIdx}
                          className={`flex flex-wrap items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-xs ${
                            row.isCorrect
                              ? 'bg-emerald-50/80 dark:bg-emerald-500/12'
                              : row.isUnanswered
                                ? 'surface-control'
                                : 'bg-rose-50/80 dark:bg-rose-500/12'
                          }`}
                        >
                          <span className="font-semibold text-zinc-800 dark:text-zinc-200">
                            {row.label}
                          </span>
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`rounded-md px-2 py-0.5 font-semibold ${
                                row.isCorrect
                                  ? 'bg-emerald-600 text-white'
                                  : row.isUnanswered
                                    ? 'bg-zinc-200/80 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400'
                                    : 'bg-rose-600 text-white'
                              }`}
                            >
                              {row.userText}
                            </span>
                            {!row.isCorrect && (
                              <span className="rounded-md bg-emerald-600/15 px-2 py-0.5 font-semibold text-emerald-800 dark:bg-emerald-500/25 dark:text-emerald-200">
                                {ui.correctAnswerLabel}: {row.keyText}
                              </span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  );
                })()}

                {evaluation.feedback && (
                  <div className={`rounded-2xl px-4 py-3 text-xs ${statusMeta.feedbackBox}`}>
                    <MarkdownContent content={evaluation.feedback} className="text-xs sm:text-sm" />
                  </div>
                )}
              </div>
            )}

          {quizType === 'scale_estimation' &&
            typeof question.scaleMin === 'number' &&
            typeof question.scaleMax === 'number' && (
              <div className="space-y-3">
                {(() => {
                  const userNum = typeof userAnswer === 'number' ? userAnswer : null;
                  const step = question.scaleStep ?? 1;
                  const unit = question.scaleUnit ?? '';
                  const unitPosition = question.scaleUnitPosition ?? 'suffix';
                  const target = question.scaleCorrectValue ?? question.scaleMin;
                  const exactTol = question.scaleExactTolerance ?? 0;
                  const maxTol = question.scaleMaxTolerance ?? step;

                  const formattedUser =
                    userNum !== null
                      ? formatScaleValue(userNum, { unit, unitPosition, step, language })
                      : ui.unansweredText;
                  const formattedTarget = formatScaleValue(target, {
                    unit,
                    unitPosition,
                    step,
                    language,
                  });
                  const diffText =
                    userNum !== null
                      ? (() => {
                          const d = Math.abs(userNum - target);
                          const sign = userNum > target ? '+' : userNum < target ? '−' : '';
                          return d < 1e-9
                            ? '0'
                            : `${sign}${formatScaleNumber(d, step, language, unit)}`;
                        })()
                      : '—';

                  return (
                    <>
                      <div className="surface-control rounded-2xl p-4 sm:p-5">
                        <div className="mb-4 grid grid-cols-1 gap-2 sm:grid-cols-3">
                          <div className="rounded-xl bg-[var(--bg-surface)] px-3 py-2 dark:bg-zinc-900/70">
                            <span className="block text-[10.5px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                              {ui.scaleYourEstimateLabel}
                            </span>
                            <span
                              className={`mt-0.5 block font-mono text-sm font-bold ${
                                userNum === null
                                  ? 'italic font-normal text-zinc-500 dark:text-zinc-400'
                                  : evaluation.status === 'correct'
                                    ? 'text-emerald-700 dark:text-emerald-300'
                                    : evaluation.status === 'partial'
                                      ? 'text-amber-700 dark:text-amber-300'
                                      : 'text-rose-700 dark:text-rose-300'
                              }`}
                            >
                              {formattedUser}
                            </span>
                          </div>
                          <div className="rounded-xl bg-emerald-50/85 px-3 py-2 dark:bg-emerald-500/12">
                            <span className="block text-[10.5px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                              {ui.scaleTargetLabel}
                            </span>
                            <span className="mt-0.5 block font-mono text-sm font-bold text-emerald-950 dark:text-emerald-100">
                              {formattedTarget}
                            </span>
                          </div>
                          <div className="rounded-xl bg-[var(--bg-surface)] px-3 py-2 dark:bg-zinc-900/70">
                            <span className="block text-[10.5px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                              {ui.scaleDiffLabel}
                            </span>
                            <span className="mt-0.5 block font-mono text-sm font-bold text-zinc-900 dark:text-zinc-100">
                              {diffText}
                            </span>
                          </div>
                        </div>

                        <ScaleRulerTrack
                          min={question.scaleMin}
                          max={question.scaleMax}
                          step={step}
                          unit={unit}
                          unitPosition={unitPosition}
                          language={language}
                          value={userNum}
                          interactive={false}
                          reveal={{
                            target,
                            exactTolerance: exactTol,
                            maxTolerance: maxTol,
                            status: evaluation.status,
                          }}
                        />
                      </div>

                      {evaluation.feedback && (
                        <div className={`rounded-2xl px-4 py-3 text-xs ${statusMeta.feedbackBox}`}>
                          <MarkdownContent
                            content={evaluation.feedback}
                            className="text-xs sm:text-sm"
                          />
                        </div>
                      )}
                    </>
                  );
                })()}
              </div>
            )}

          {isOpenEnded && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <div className="surface-control rounded-2xl p-4">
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

                <div className="rounded-2xl bg-emerald-50/75 p-4 dark:bg-emerald-500/10">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                    {ui.referenceAnswerLabel}
                  </span>
                  <div className="mt-1.5 text-sm text-emerald-950 dark:text-emerald-100">
                    <MarkdownContent content={question.referenceAnswer || '—'} />
                  </div>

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

              {hasAiFeedback && (
                <div className="rounded-2xl bg-indigo-50/75 p-4 dark:bg-indigo-500/12">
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

        {/* Integrated Explanation Drawer */}
        <div className="mt-5 border-t border-zinc-200/75 pt-2.5 dark:border-zinc-800/80">
          <button
            type="button"
            onClick={onToggleExplanation}
            aria-expanded={explanationOpen}
            aria-controls={explanationPanelId}
            className="-mx-3 flex min-h-[44px] w-[calc(100%+1.5rem)] items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs font-semibold text-zinc-700 transition-colors hover:bg-zinc-200/50 hover:text-indigo-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:text-zinc-200 dark:hover:bg-zinc-800/60 dark:hover:text-indigo-400"
          >
            <span className="inline-flex items-center gap-2">
              <BookOpen className="h-4 w-4 shrink-0 text-indigo-500" />
              <span>{ui.explanationTitle}</span>
            </span>
            <ChevronDown
              className={`h-4 w-4 shrink-0 transition-transform duration-200 ${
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
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                className="overflow-hidden"
              >
                <div className="surface-control mt-2 rounded-2xl p-4 text-zinc-700 dark:text-zinc-300">
                  <MarkdownContent content={question.explanation} className="text-sm" />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </motion.article>
  );
}
