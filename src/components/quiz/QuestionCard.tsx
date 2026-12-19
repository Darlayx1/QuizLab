import { AnimatePresence, motion } from 'framer-motion';
import {
  BookOpen,
  Check,
  CheckCircle2,
  Eye,
  Flag,
  Lightbulb,
  Loader2,
  MinusCircle,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { useState } from 'react';
import { OPTION_LETTERS } from '../../constants/presets';
import { getQuizUiText } from '../../constants/quizLabels';
import { isMatchingAnswerMap } from '../../services/gradingService';
import type {
  NavigationMode,
  QuestionEvaluation,
  QuizLanguage,
  QuizQuestion,
  QuizType,
  StudyMode,
  UserAnswerValue,
} from '../../types/quiz';
import { MarkdownContent } from '../ui/MarkdownContent';
import { MatchingQuestionInput } from './MatchingQuestionInput';
import { OrderingQuestionInput } from './OrderingQuestionInput';
import { isQuestionAnswered } from './QuestionNavGrid';

interface QuestionCardProps {
  question: QuizQuestion;
  questionIndex: number;
  totalQuestions: number;
  quizType: QuizType;
  language: QuizLanguage;
  studyMode: StudyMode;
  navigationMode: NavigationMode;
  answer: UserAnswerValue;
  isFlagged: boolean;
  isChecked?: boolean;
  instantEvaluation?: QuestionEvaluation | null;
  isGradingSingle?: boolean;
  canGradeSingleWithAi?: boolean;
  onAnswerChange: (value: UserAnswerValue) => void;
  onToggleFlag: () => void;
  onCheckAnswer?: () => void;
  onEvaluateSingleWithAi?: () => void;
}

export function QuestionCard({
  question,
  questionIndex,
  totalQuestions,
  quizType,
  language,
  studyMode,
  navigationMode,
  answer,
  isFlagged,
  isChecked = false,
  instantEvaluation = null,
  isGradingSingle = false,
  canGradeSingleWithAi = false,
  onAnswerChange,
  onToggleFlag,
  onCheckAnswer,
  onEvaluateSingleWithAi,
}: QuestionCardProps) {
  const [hintVisible, setHintVisible] = useState(false);
  const ui = getQuizUiText(language);

  const stringVal = typeof answer === 'string' ? answer : '';
  const wordCount = stringVal.trim() ? stringVal.trim().split(/\s+/).length : 0;
  const isLearningMode = studyMode === 'learning';
  const isOpenEnded = quizType === 'short_answer' || quizType === 'essay';
  const hasAnswer = isQuestionAnswered(answer);
  const inputsLocked = isLearningMode && isChecked;

  const evalBannerTone = instantEvaluation
    ? {
        correct: {
          box: 'border-emerald-200 bg-emerald-50/70 text-emerald-950 dark:border-emerald-500/35 dark:bg-emerald-500/12 dark:text-emerald-100',
          icon: CheckCircle2,
          iconColor: 'text-emerald-600 dark:text-emerald-400',
        },
        partial: {
          box: 'border-amber-200 bg-amber-50/70 text-amber-950 dark:border-amber-500/35 dark:bg-amber-500/12 dark:text-amber-100',
          icon: MinusCircle,
          iconColor: 'text-amber-600 dark:text-amber-400',
        },
        incorrect: {
          box: 'border-rose-200 bg-rose-50/70 text-rose-950 dark:border-rose-500/35 dark:bg-rose-500/12 dark:text-rose-100',
          icon: XCircle,
          iconColor: 'text-rose-600 dark:text-rose-400',
        },
        unanswered: {
          box: 'border-zinc-200 bg-zinc-50 text-zinc-800 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200',
          icon: MinusCircle,
          iconColor: 'text-zinc-500',
        },
      }[instantEvaluation.status]
    : null;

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
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2.5 border-b border-zinc-100 pb-4 dark:border-zinc-800/80">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-7 items-center rounded-lg bg-zinc-950 px-2.5 font-mono text-xs font-semibold text-white dark:bg-zinc-100 dark:text-zinc-950">
            #{questionIndex + 1}
          </span>
          <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
            dari {totalQuestions} pertanyaan
          </span>
          {isLearningMode && (
            <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300">
              Mode Belajar
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {/* Hint Toggle (Learning Mode Only) */}
          {isLearningMode && question.hint && (
            <button
              type="button"
              onClick={() => setHintVisible((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition-all active:scale-95 ${
                hintVisible
                  ? 'border-indigo-300 bg-indigo-50 text-indigo-700 dark:border-indigo-500/40 dark:bg-indigo-500/15 dark:text-indigo-300'
                  : 'border-zinc-200 bg-white text-zinc-600 hover:border-indigo-300 hover:text-indigo-600 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300'
              }`}
            >
              <Lightbulb className="h-3.5 w-3.5" />
              <span>{hintVisible ? ui.hintHide : ui.hintShow}</span>
            </button>
          )}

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
      </div>

      {/* Progressive Hint Drawer (Learning Mode) */}
      <AnimatePresence initial={false}>
        {isLearningMode && hintVisible && question.hint && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.18 }}
            className="mb-5 overflow-hidden"
          >
            <div className="rounded-2xl border border-indigo-200/80 bg-indigo-50/60 p-3.5 text-xs leading-relaxed text-indigo-950 dark:border-indigo-500/30 dark:bg-indigo-500/10 dark:text-indigo-100">
              <div className="mb-1 flex items-center gap-1.5 font-semibold text-indigo-700 dark:text-indigo-300">
                <Lightbulb className="h-3.5 w-3.5" />
                <span>{ui.hintTitle}</span>
              </div>
              <MarkdownContent content={question.hint} className="text-xs sm:text-sm" />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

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
              const showCorrectHighlight = inputsLocked && idx === question.correctOptionIndex;
              const showWrongHighlight =
                inputsLocked && selected && idx !== question.correctOptionIndex;

              let optClass =
                'border-zinc-200/90 bg-zinc-50/40 hover:border-zinc-300 hover:bg-white dark:border-zinc-800 dark:bg-zinc-950/40 dark:hover:border-zinc-700 dark:hover:bg-zinc-900';
              if (showCorrectHighlight) {
                optClass =
                  'border-emerald-400 bg-emerald-50/75 ring-2 ring-emerald-500/15 dark:border-emerald-500/50 dark:bg-emerald-500/15';
              } else if (showWrongHighlight) {
                optClass =
                  'border-rose-400 bg-rose-50/75 ring-2 ring-rose-500/15 dark:border-rose-500/50 dark:bg-rose-500/15';
              } else if (selected) {
                optClass =
                  'border-indigo-500 bg-indigo-50/60 ring-2 ring-indigo-500/15 dark:border-indigo-400 dark:bg-indigo-500/12';
              }

              return (
                <button
                  key={idx}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  disabled={inputsLocked}
                  onClick={() => onAnswerChange(idx)}
                  className={`group flex w-full items-start gap-3.5 rounded-2xl border p-3.5 text-left transition-all duration-150 active:scale-[0.995] disabled:cursor-default sm:p-4 ${optClass}`}
                >
                  <span
                    className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-bold transition-colors ${
                      showCorrectHighlight
                        ? 'bg-emerald-600 text-white'
                        : showWrongHighlight
                          ? 'bg-rose-600 text-white'
                          : selected
                            ? 'bg-indigo-600 text-white dark:bg-indigo-500'
                            : 'border border-zinc-200 bg-white text-zinc-600 group-hover:border-zinc-300 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300'
                    }`}
                  >
                    {letter}
                  </span>
                  <div className="min-w-0 flex-1 pt-0.5 text-sm text-zinc-800 sm:text-[15px] dark:text-zinc-200">
                    <MarkdownContent content={optText} />
                  </div>
                  {selected && !inputsLocked && (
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
              { value: true, label: ui.trueLabel, sub: ui.trueSub, shortcut: 'T' },
              { value: false, label: ui.falseLabel, sub: ui.falseSub, shortcut: 'F' },
            ].map((item) => {
              const selected = answer === item.value;
              const isCorrectChoice = inputsLocked && item.value === Boolean(question.correctBoolean);
              const isWrongChoice = inputsLocked && selected && !isCorrectChoice;

              return (
                <button
                  key={String(item.value)}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  disabled={inputsLocked}
                  onClick={() => onAnswerChange(item.value)}
                  className={`flex items-center justify-between rounded-2xl border p-4 text-left transition-all active:scale-[0.99] disabled:cursor-default sm:p-5 ${
                    isCorrectChoice
                      ? 'border-emerald-400 bg-emerald-50/75 ring-2 ring-emerald-500/15 dark:border-emerald-500/50 dark:bg-emerald-500/15'
                      : isWrongChoice
                        ? 'border-rose-400 bg-rose-50/75 ring-2 ring-rose-500/15 dark:border-rose-500/50 dark:bg-rose-500/15'
                        : selected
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
                      isCorrectChoice
                        ? 'bg-emerald-600 text-white'
                        : isWrongChoice
                          ? 'bg-rose-600 text-white'
                          : selected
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

        {quizType === 'ordering' && question.orderingItems && (
          <OrderingQuestionInput
            items={question.orderingItems}
            defaultOrder={
              question.orderingDisplayOrder ?? question.orderingItems.map((_, idx) => idx)
            }
            value={Array.isArray(answer) ? answer : null}
            language={language}
            disabled={inputsLocked}
            onChange={(nextOrder) => onAnswerChange(nextOrder)}
          />
        )}

        {quizType === 'matching' && question.matchingPairs && (
          <MatchingQuestionInput
            pairs={question.matchingPairs}
            rightOrder={
              question.matchingRightOrder ?? question.matchingPairs.map((_, idx) => idx)
            }
            value={isMatchingAnswerMap(answer) ? answer : null}
            language={language}
            disabled={inputsLocked}
            onChange={(nextMap) => onAnswerChange(nextMap)}
          />
        )}

        {quizType === 'short_answer' && (
          <div>
            <label
              htmlFor={`short-answer-${question.id}`}
              className="mb-2 block text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400"
            >
              {ui.shortAnswerLabel}
            </label>
            <input
              id={`short-answer-${question.id}`}
              type="text"
              value={stringVal}
              disabled={inputsLocked}
              onChange={(e) => onAnswerChange(e.target.value)}
              placeholder={ui.shortAnswerPlaceholder}
              autoFocus
              className="w-full rounded-2xl border border-zinc-200 bg-zinc-50/60 px-4 py-3.5 text-sm text-zinc-950 placeholder:text-zinc-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10 disabled:opacity-75 sm:text-base dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
            />
            <div className="mt-2 flex items-center justify-between text-xs text-zinc-400 dark:text-zinc-500">
              <span>{ui.shortAnswerHelper}</span>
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
              {ui.essayLabel}
            </label>
            <textarea
              id={`essay-answer-${question.id}`}
              rows={7}
              value={stringVal}
              disabled={inputsLocked}
              onChange={(e) => onAnswerChange(e.target.value)}
              placeholder={ui.essayPlaceholder}
              className="w-full resize-y rounded-2xl border border-zinc-200 bg-zinc-50/60 px-4 py-3.5 text-sm leading-relaxed text-zinc-950 placeholder:text-zinc-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10 disabled:opacity-75 sm:text-[15px] dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
            />
            <div className="mt-2 flex items-center justify-between text-xs text-zinc-400 dark:text-zinc-500">
              <span>{ui.essayHelper}</span>
              <span className="font-mono">{wordCount} kata</span>
            </div>
          </div>
        )}
      </div>

      {/* Learning Mode: Check Answer Button & Instant Feedback / Explanation Drawer */}
      {isLearningMode && (
        <div className="mt-6 border-t border-zinc-100 pt-5 dark:border-zinc-800/80">
          {!isChecked ? (
            <button
              type="button"
              disabled={!hasAnswer}
              onClick={onCheckAnswer}
              className="inline-flex items-center gap-2 rounded-2xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition-all hover:bg-indigo-500 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 sm:text-sm"
            >
              <Eye className="h-4 w-4" />
              <span>{ui.checkAnswer}</span>
            </button>
          ) : (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-3"
            >
              {/* Instant Score & Status Banner */}
              {instantEvaluation && evalBannerTone && (
                <div className={`rounded-2xl border p-4 ${evalBannerTone.box}`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 font-display text-sm font-bold">
                      <evalBannerTone.icon className={`h-4.5 w-4.5 ${evalBannerTone.iconColor}`} />
                      <span>{ui.statusLabels[instantEvaluation.status]}</span>
                    </div>
                    <span className="rounded-lg bg-white/75 px-2.5 py-0.5 font-mono text-xs font-bold text-zinc-900 dark:bg-zinc-950/60 dark:text-zinc-100">
                      {ui.scoreLabel}: {instantEvaluation.score}/100
                    </span>
                  </div>
                  <div className="mt-2 text-xs leading-relaxed sm:text-sm">
                    <MarkdownContent content={instantEvaluation.feedback} />
                  </div>
                </div>
              )}

              {/* Open-ended Reference Answer + Rubric + Optional Single-Item AI Grade */}
              {isOpenEnded && (
                <div className="rounded-2xl border border-emerald-200/90 bg-emerald-50/50 p-4 dark:border-emerald-500/30 dark:bg-emerald-500/10">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                      {ui.referenceAnswerLabel}
                    </span>
                    {!instantEvaluation && canGradeSingleWithAi && onEvaluateSingleWithAi && (
                      <button
                        type="button"
                        disabled={isGradingSingle}
                        onClick={onEvaluateSingleWithAi}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-1.5 text-[11px] font-semibold text-white transition-all hover:bg-indigo-500 disabled:opacity-50"
                      >
                        {isGradingSingle ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Sparkles className="h-3.5 w-3.5" />
                        )}
                        <span>
                          {isGradingSingle ? ui.evaluatingSingle : ui.evaluateWithAiSingle}
                        </span>
                      </button>
                    )}
                  </div>
                  <div className="mt-1.5 text-sm text-emerald-950 dark:text-emerald-100">
                    <MarkdownContent content={question.referenceAnswer || '—'} />
                  </div>
                  {question.gradingRubric && question.gradingRubric.length > 0 && (
                    <div className="mt-3 border-t border-emerald-200/70 pt-2.5 dark:border-emerald-500/20">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700/80 dark:text-emerald-400/80">
                        {ui.rubricTitle}
                      </span>
                      <ul className="mt-1 list-disc space-y-1 pl-4 text-xs text-emerald-900/85 dark:text-emerald-200/85">
                        {question.gradingRubric.map((pt, idx) => (
                          <li key={idx}>{pt}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}

              {/* Correct Order Preview for Ordering in Learning Mode */}
              {quizType === 'ordering' && question.orderingItems && (
                <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/40 p-3.5 dark:border-emerald-500/25 dark:bg-emerald-500/10">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                    {ui.correctOrderTitle}
                  </span>
                  <ol className="mt-2 space-y-1.5 text-xs text-emerald-950 dark:text-emerald-100">
                    {question.orderingItems.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="font-mono font-bold">{idx + 1}.</span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              )}

              {/* Correct Pairs Preview for Matching in Learning Mode */}
              {quizType === 'matching' && question.matchingPairs && (
                <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/40 p-3.5 dark:border-emerald-500/25 dark:bg-emerald-500/10">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                    {ui.correctPairsTitle}
                  </span>
                  <div className="mt-2 space-y-1.5 text-xs text-emerald-950 dark:text-emerald-100">
                    {question.matchingPairs.map((p, idx) => (
                      <div key={idx} className="flex flex-wrap items-baseline gap-1.5">
                        <span className="font-mono font-bold">{idx + 1}.</span>
                        <span className="font-medium">{p.left}</span>
                        <span className="text-emerald-600 dark:text-emerald-400">→</span>
                        <span>{p.right}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Integrated Explanation */}
              <div className="rounded-2xl border border-zinc-200/80 bg-zinc-50/80 p-4 text-zinc-700 dark:border-zinc-800 dark:bg-zinc-950/70 dark:text-zinc-300">
                <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                  <BookOpen className="h-3.5 w-3.5 text-indigo-500" />
                  <span>{ui.explanationTitle}</span>
                </div>
                <MarkdownContent content={question.explanation} className="text-sm" />
              </div>
            </motion.div>
          )}
        </div>
      )}
    </motion.div>
  );
}
