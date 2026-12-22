import { AnimatePresence, motion } from 'framer-motion';
import {
  BookOpen,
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
import {
  EASE_PREMIUM,
  ERROR_SHAKE_ANIMATE,
  FLAG_WAVE_ANIMATE,
  SLIDE_HORIZONTAL,
  SPRING_BOUNCY,
  SPRING_SNAPPY,
} from '../../constants/motion';
import { OPTION_LETTERS, isDeterministicQuizType } from '../../constants/presets';
import { getQuizUiText } from '../../constants/quizLabels';
import {
  isAssertionReasonAnswer,
  isCategorizationAnswerMap,
  isClozeAnswerMap,
  isMatchingAnswerMap,
} from '../../services/gradingService';
import type {
  NavigationMode,
  QuestionEvaluation,
  QuizLanguage,
  QuizQuestion,
  QuizType,
  StudyMode,
  UserAnswerValue,
} from '../../types/quiz';
import { AnimatedCheckSvg } from '../ui/AnimatedIcons';
import { RollingNumber } from '../ui/AnimatedNumber';
import { CelebrationCanvas } from '../ui/CelebrationCanvas';
import { MarkdownContent } from '../ui/MarkdownContent';
import { AssertionReasonQuestionInput } from './AssertionReasonQuestionInput';
import { CategorizationQuestionInput } from './CategorizationQuestionInput';
import { ClozeQuestionInput } from './ClozeQuestionInput';
import { MatchingQuestionInput } from './MatchingQuestionInput';
import { OddOneOutQuestionInput } from './OddOneOutQuestionInput';
import { OrderingQuestionInput } from './OrderingQuestionInput';
import { isQuestionAnswered } from './QuestionNavGrid';
import { ScaleEstimationQuestionInput } from './ScaleEstimationQuestionInput';

interface QuestionCardProps {
  question: QuizQuestion;
  questionIndex: number;
  totalQuestions: number;
  direction?: number;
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
  direction = 1,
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
  const isOpenEnded = !isDeterministicQuizType(quizType);
  const hasAnswer = isQuestionAnswered(answer);
  const inputsLocked = isLearningMode && isChecked;

  const evalBannerTone = instantEvaluation
    ? {
        correct: {
          box: 'bg-emerald-50/90 text-emerald-950 dark:bg-emerald-500/15 dark:text-emerald-100',
          icon: CheckCircle2,
          iconColor: 'text-emerald-600 dark:text-emerald-400',
        },
        partial: {
          box: 'bg-amber-50/90 text-amber-950 dark:bg-amber-500/15 dark:text-amber-100',
          icon: MinusCircle,
          iconColor: 'text-amber-600 dark:text-amber-400',
        },
        incorrect: {
          box: 'bg-rose-50/90 text-rose-950 dark:bg-rose-500/15 dark:text-rose-100',
          icon: XCircle,
          iconColor: 'text-rose-600 dark:text-rose-400',
        },
        unanswered: {
          box: 'bg-[var(--bg-surface)] text-zinc-800 dark:text-zinc-200',
          icon: MinusCircle,
          iconColor: 'text-zinc-500',
        },
      }[instantEvaluation.status]
    : null;

  return (
    <motion.div
      key={question.id}
      custom={direction}
      variants={SLIDE_HORIZONTAL}
      initial="enter"
      animate="center"
      exit="exit"
      className="surface-section border-b-0 sm:p-7"
    >
      {/* Question Header */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2.5 border-b border-zinc-200/75 pb-4 dark:border-zinc-800/80">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-7 items-center rounded-lg bg-zinc-950 px-2.5 font-mono text-xs font-semibold text-white dark:bg-zinc-100 dark:text-zinc-950">
            #{questionIndex + 1}
          </span>
          <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
            dari {totalQuestions} pertanyaan
          </span>
          {isLearningMode && (
            <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
              Mode Belajar
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {isLearningMode && question.hint && (
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.94 }}
              transition={SPRING_SNAPPY}
              type="button"
              onClick={() => setHintVisible((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium transition-colors ${
                hintVisible
                  ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300'
                  : 'surface-control text-zinc-600 hover:bg-indigo-50 hover:text-indigo-600 dark:text-zinc-300'
              }`}
            >
              <motion.span
                animate={hintVisible ? { scale: [1, 1.24, 1], rotate: [0, -10, 8, 0] } : { scale: 1 }}
                transition={{ duration: 0.4, ease: EASE_PREMIUM }}
              >
                <Lightbulb className={`h-3.5 w-3.5 ${hintVisible ? 'fill-amber-400/35 text-amber-500 dark:text-amber-300' : ''}`} />
              </motion.span>
              <span>{hintVisible ? ui.hintHide : ui.hintShow}</span>
            </motion.button>
          )}

          {navigationMode === 'free' && (
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.94 }}
              transition={SPRING_SNAPPY}
              type="button"
              onClick={onToggleFlag}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium transition-colors ${
                isFlagged
                  ? 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300'
                  : 'surface-control text-zinc-500 hover:bg-zinc-200/75 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200'
              }`}
            >
              <motion.span
                key={isFlagged ? 'flagged' : 'unflagged'}
                animate={isFlagged ? FLAG_WAVE_ANIMATE : undefined}
              >
                <Flag className={`h-3.5 w-3.5 ${isFlagged ? 'fill-current' : ''}`} />
              </motion.span>
              <span>{isFlagged ? 'Ditandai' : 'Ragu-ragu'}</span>
            </motion.button>
          )}
        </div>
      </div>

      {/* Progressive Hint Drawer */}
      <AnimatePresence initial={false}>
        {isLearningMode && hintVisible && question.hint && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="mb-5 overflow-hidden"
          >
            <div className="rounded-2xl bg-indigo-50/85 p-3.5 text-xs leading-relaxed text-indigo-950 dark:bg-indigo-500/12 dark:text-indigo-100">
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
          className="text-[15.5px] font-medium leading-[1.74] sm:text-[17px]"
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
                'surface-control hover:bg-zinc-200/65 dark:hover:bg-zinc-800/80';
              if (showCorrectHighlight) {
                optClass =
                  'bg-emerald-50/90 ring-1 ring-emerald-500/45 dark:bg-emerald-500/15';
              } else if (showWrongHighlight) {
                optClass =
                  'bg-rose-50/90 ring-1 ring-rose-500/45 dark:bg-rose-500/15';
              } else if (selected) {
                optClass =
                  'bg-indigo-50/90 ring-1 ring-indigo-500/45 dark:bg-indigo-500/15';
              }

              return (
                <motion.button
                  key={idx}
                  initial={{ opacity: 0, y: 6 }}
                  animate={
                    showWrongHighlight
                      ? { ...ERROR_SHAKE_ANIMATE, opacity: 1, y: 0 }
                      : { opacity: 1, y: 0 }
                  }
                  transition={{
                    opacity: { duration: 0.2, delay: idx * 0.022, ease: EASE_PREMIUM },
                    y: { duration: 0.24, delay: idx * 0.022, ease: EASE_PREMIUM },
                  }}
                  whileHover={inputsLocked ? undefined : { scale: 1.006, x: 2 }}
                  whileTap={inputsLocked ? undefined : { scale: 0.988 }}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  disabled={inputsLocked}
                  onClick={() => onAnswerChange(idx)}
                  className={`group flex w-full items-start gap-3.5 rounded-2xl p-3.5 text-left transition-colors disabled:cursor-default sm:p-4 ${optClass}`}
                >
                  <motion.span
                    animate={selected || showCorrectHighlight ? { scale: [0.88, 1.08, 1] } : { scale: 1 }}
                    transition={SPRING_BOUNCY}
                    className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-bold transition-colors ${
                      showCorrectHighlight
                        ? 'bg-emerald-600 text-white'
                        : showWrongHighlight
                          ? 'bg-rose-600 text-white'
                          : selected
                            ? 'bg-indigo-600 text-white dark:bg-indigo-500'
                            : 'bg-[var(--bg-surface)] text-zinc-600 group-hover:text-zinc-900 dark:bg-zinc-800 dark:text-zinc-300'
                    }`}
                  >
                    {letter}
                  </motion.span>
                  <div className="min-w-0 flex-1 pt-0.5 text-sm text-zinc-800 sm:text-[15px] dark:text-zinc-200">
                    <MarkdownContent content={optText} />
                  </div>
                  {selected && !inputsLocked && (
                    <motion.span
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={SPRING_BOUNCY}
                      className="mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-white dark:bg-indigo-500"
                    >
                      <AnimatedCheckSvg className="h-3 w-3" strokeWidth={2.8} />
                    </motion.span>
                  )}
                  {showCorrectHighlight && (
                    <motion.span
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={SPRING_BOUNCY}
                      className="mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white"
                    >
                      <AnimatedCheckSvg className="h-3 w-3" strokeWidth={2.8} />
                    </motion.span>
                  )}
                </motion.button>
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
                <motion.button
                  key={String(item.value)}
                  animate={isWrongChoice ? ERROR_SHAKE_ANIMATE : undefined}
                  whileHover={inputsLocked ? undefined : { scale: 1.014, y: -1 }}
                  whileTap={inputsLocked ? undefined : { scale: 0.98 }}
                  transition={SPRING_SNAPPY}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  disabled={inputsLocked}
                  onClick={() => onAnswerChange(item.value)}
                  className={`flex items-center justify-between rounded-2xl p-4 text-left transition-colors disabled:cursor-default sm:p-5 ${
                    isCorrectChoice
                      ? 'bg-emerald-50/90 ring-1 ring-emerald-500/45 dark:bg-emerald-500/15'
                      : isWrongChoice
                        ? 'bg-rose-50/90 ring-1 ring-rose-500/45 dark:bg-rose-500/15'
                        : selected
                          ? 'bg-indigo-50/90 ring-1 ring-indigo-500/45 dark:bg-indigo-500/15'
                          : 'surface-control hover:bg-zinc-200/65 dark:hover:bg-zinc-800/80'
                  }`}
                >
                  <div>
                    <span className="font-display text-base font-bold text-zinc-950 dark:text-zinc-50">
                      {item.label}
                    </span>
                    <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">{item.sub}</p>
                  </div>
                  <motion.div
                    animate={selected ? { scale: [0.85, 1.1, 1] } : { scale: 1 }}
                    transition={SPRING_BOUNCY}
                    className={`flex h-8 w-8 items-center justify-center rounded-xl font-mono text-xs font-bold transition-colors ${
                      isCorrectChoice
                        ? 'bg-emerald-600 text-white'
                        : isWrongChoice
                          ? 'bg-rose-600 text-white'
                          : selected
                            ? 'bg-indigo-600 text-white dark:bg-indigo-500'
                            : 'bg-[var(--bg-surface)] text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400'
                    }`}
                  >
                    {selected ? <AnimatedCheckSvg className="h-4 w-4" /> : item.shortcut}
                  </motion.div>
                </motion.button>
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

        {quizType === 'categorization' && question.categories && question.categorizationItems && (
          <CategorizationQuestionInput
            categories={question.categories}
            items={question.categorizationItems}
            displayOrder={
              question.categorizationDisplayOrder ??
              question.categorizationItems.map((_, idx) => idx)
            }
            value={isCategorizationAnswerMap(answer) ? answer : null}
            language={language}
            disabled={inputsLocked}
            showReview={inputsLocked}
            onChange={(nextMap) => onAnswerChange(nextMap)}
          />
        )}

        {quizType === 'cloze' &&
          question.clozeTemplate &&
          question.clozeBlanks &&
          question.clozeBank && (
            <ClozeQuestionInput
              template={question.clozeTemplate}
              blanks={question.clozeBlanks}
              bank={question.clozeBank}
              bankOrder={
                question.clozeBankOrder ?? question.clozeBank.map((_, idx) => idx)
              }
              value={isClozeAnswerMap(answer) ? answer : null}
              language={language}
              disabled={inputsLocked}
              showReview={inputsLocked}
              onChange={(nextMap) => onAnswerChange(nextMap)}
            />
          )}

        {quizType === 'odd_one_out' && question.oddOneOutItems && (
          <OddOneOutQuestionInput
            items={question.oddOneOutItems}
            value={typeof answer === 'number' ? answer : null}
            language={language}
            disabled={inputsLocked}
            onChange={(nextIdx) => onAnswerChange(nextIdx)}
            reveal={
              inputsLocked
                ? {
                    correctIndex: question.oddOneOutIndex ?? 0,
                    sharedTrait: question.oddOneOutSharedTrait ?? '',
                  }
                : undefined
            }
          />
        )}

        {quizType === 'assertion_reason' &&
          question.assertionText &&
          question.reasonText && (
            <AssertionReasonQuestionInput
              assertionText={question.assertionText}
              reasonText={question.reasonText}
              value={isAssertionReasonAnswer(answer) ? answer : null}
              language={language}
              disabled={inputsLocked}
              onChange={(next) => onAnswerChange(next)}
              reveal={
                inputsLocked
                  ? {
                      assertionTrue: Boolean(question.assertionTrue),
                      reasonTrue: Boolean(question.reasonTrue),
                      causalLink: Boolean(question.causalLink),
                    }
                  : undefined
              }
            />
          )}

        {quizType === 'scale_estimation' &&
          typeof question.scaleMin === 'number' &&
          typeof question.scaleMax === 'number' && (
            <ScaleEstimationQuestionInput
              min={question.scaleMin}
              max={question.scaleMax}
              step={question.scaleStep ?? 1}
              unit={question.scaleUnit ?? ''}
              unitPosition={question.scaleUnitPosition ?? 'suffix'}
              value={typeof answer === 'number' ? answer : null}
              language={language}
              disabled={inputsLocked}
              onChange={(nextVal) => onAnswerChange(nextVal)}
              reveal={
                inputsLocked && instantEvaluation
                  ? {
                      target: question.scaleCorrectValue ?? question.scaleMin,
                      exactTolerance: question.scaleExactTolerance ?? 0,
                      maxTolerance:
                        question.scaleMaxTolerance ?? (question.scaleStep ?? 1),
                      status: instantEvaluation.status,
                    }
                  : undefined
              }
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
              className="surface-control focus-aura w-full rounded-2xl px-4 py-3.5 text-sm text-zinc-950 placeholder:text-zinc-400 focus:outline-none disabled:opacity-75 sm:text-base dark:text-zinc-100"
            />
            <div className="mt-2 flex items-center justify-between text-xs text-zinc-400 dark:text-zinc-500">
              <span>{ui.shortAnswerHelper}</span>
              <span className="font-mono">
                <RollingNumber value={stringVal.length} /> karakter
              </span>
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
              className="surface-control focus-aura w-full resize-y rounded-2xl px-4 py-3.5 text-sm leading-relaxed text-zinc-950 placeholder:text-zinc-400 focus:outline-none disabled:opacity-75 sm:text-[15px] dark:text-zinc-100"
            />
            <div className="mt-2 flex items-center justify-between text-xs text-zinc-400 dark:text-zinc-500">
              <span>{ui.essayHelper}</span>
              <span className="font-mono">
                <RollingNumber value={wordCount} /> kata
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Learning Mode: Check Answer Button & Instant Feedback */}
      {isLearningMode && (
        <div className="mt-6 border-t border-zinc-200/75 pt-5 dark:border-zinc-800/80">
          {!isChecked ? (
            <motion.button
              whileHover={hasAnswer ? { scale: 1.02 } : undefined}
              whileTap={hasAnswer ? { scale: 0.96 } : undefined}
              transition={SPRING_SNAPPY}
              type="button"
              disabled={!hasAnswer}
              onClick={onCheckAnswer}
              className="cta-shimmer inline-flex items-center gap-2 rounded-2xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-40 sm:text-sm"
            >
              <Eye className="h-4 w-4" />
              <span>{ui.checkAnswer}</span>
            </motion.button>
          ) : (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={SPRING_SNAPPY}
              className="space-y-3"
            >
              {instantEvaluation && evalBannerTone && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.96, y: 6 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  transition={SPRING_BOUNCY}
                  className={`relative overflow-hidden rounded-2xl p-4 ${evalBannerTone.box}`}
                >
                  {instantEvaluation.status === 'correct' && (
                    <CelebrationCanvas active mode="micro" />
                  )}
                  <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 font-display text-sm font-bold">
                      <evalBannerTone.icon className={`h-4.5 w-4.5 ${evalBannerTone.iconColor}`} />
                      <span>{ui.statusLabels[instantEvaluation.status]}</span>
                    </div>
                    <span className="rounded-lg bg-white/80 px-2.5 py-0.5 font-mono text-xs font-bold text-zinc-900 dark:bg-zinc-950/60 dark:text-zinc-100">
                      {ui.scoreLabel}: {instantEvaluation.score}/100
                    </span>
                  </div>
                  <div className="relative z-10 mt-2 text-xs leading-relaxed sm:text-sm">
                    <MarkdownContent content={instantEvaluation.feedback} />
                  </div>
                </motion.div>
              )}

              {isOpenEnded && (
                <div className="rounded-2xl bg-emerald-50/80 p-4 dark:bg-emerald-500/10">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                      {ui.referenceAnswerLabel}
                    </span>
                    {!instantEvaluation && canGradeSingleWithAi && onEvaluateSingleWithAi && (
                      <motion.button
                        whileTap={{ scale: 0.96 }}
                        transition={SPRING_SNAPPY}
                        type="button"
                        disabled={isGradingSingle}
                        onClick={onEvaluateSingleWithAi}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-1.5 text-[11px] font-semibold text-white transition-colors hover:bg-indigo-500 disabled:opacity-50"
                      >
                        {isGradingSingle ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Sparkles className="h-3.5 w-3.5" />
                        )}
                        <span>
                          {isGradingSingle ? ui.evaluatingSingle : ui.evaluateWithAiSingle}
                        </span>
                      </motion.button>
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

              {quizType === 'ordering' && question.orderingItems && (
                <div className="rounded-2xl bg-emerald-50/75 p-3.5 dark:bg-emerald-500/10">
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

              {quizType === 'matching' && question.matchingPairs && (
                <div className="rounded-2xl bg-emerald-50/75 p-3.5 dark:bg-emerald-500/10">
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

              {quizType === 'categorization' &&
                question.categories &&
                question.categorizationItems && (
                  <div className="rounded-2xl bg-emerald-50/75 p-3.5 dark:bg-emerald-500/10">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                      {ui.categorizationCorrectKeyTitle}
                    </span>
                    <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {question.categories.map((cat, catIdx) => (
                        <div
                          key={catIdx}
                          className="rounded-xl bg-white/80 p-2.5 text-xs dark:bg-zinc-900/60"
                        >
                          <span className="block font-display font-bold text-emerald-800 dark:text-emerald-300">
                            {cat}
                          </span>
                          <ul className="mt-1 list-disc space-y-0.5 pl-4 text-emerald-950 dark:text-emerald-100">
                            {question.categorizationItems
                              ?.filter((it) => it.categoryIndex === catIdx)
                              .map((it, i) => (
                                <li key={i}>{it.text}</li>
                              ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

              <div className="surface-control rounded-2xl p-4 text-zinc-700 dark:text-zinc-300">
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
