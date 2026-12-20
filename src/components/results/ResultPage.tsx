import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowDown,
  ArrowUp,
  Check,
  ChevronsDownUp,
  ChevronsUpDown,
  CircleDashed,
  CircleDot,
  RotateCcw,
  Search,
  Target,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { supportsPartialStatus } from '../../constants/presets';
import { getQuizUiText } from '../../constants/quizLabels';
import { useDeviceProfile } from '../../hooks/useDeviceProfile';
import type {
  EvaluationStatus,
  QuizAttemptSummary,
  QuizQuestion,
  QuizResult,
} from '../../types/quiz';
import { ConfirmModal } from '../ui/ConfirmModal';
import { ToastBanner } from '../ui/ToastBanner';
import { QuestionReviewCard } from './QuestionReviewCard';
import { ScoreHeroCard, type HeroMetricFilterTarget } from './ScoreHeroCard';

interface ResultPageProps {
  result: QuizResult;
  attempts?: QuizAttemptSummary[];
  canUseRemedialAi?: boolean;
  hasActiveSourceMaterials?: boolean;
  error?: string | null;
  onDismissError?: () => void;
  onRetake: () => void;
  onDrillWrong?: () => void;
  onGenerateRemedialAi?: () => void;
  onReconfigure: () => void;
  onNewQuiz: () => void;
}

type FilterKey = 'all' | 'correct' | 'partial' | 'incorrect' | 'unanswered';

function buildInitialOpenMap(result: QuizResult): Record<number, boolean> {
  const evalMap = new Map(result.evaluations.map((ev) => [ev.questionId, ev.status]));
  const weakCount = result.incorrectCount + result.partialCount + result.unansweredCount;
  const useSmartCollapse = result.quiz.questions.length > 5 && weakCount > 0;

  const initial: Record<number, boolean> = {};
  for (const q of result.quiz.questions) {
    const status = evalMap.get(q.id) ?? 'unanswered';
    initial[q.id] = useSmartCollapse ? status !== 'correct' : true;
  }
  return initial;
}

function matchesSearchQuery(q: QuizQuestion, query: string): boolean {
  const needle = query.trim().toLowerCase();
  if (!needle) return true;
  if (q.question.toLowerCase().includes(needle)) return true;
  if (q.explanation.toLowerCase().includes(needle)) return true;
  if (q.referenceAnswer?.toLowerCase().includes(needle)) return true;
  if (q.options?.some((opt) => opt.toLowerCase().includes(needle))) return true;
  if (q.orderingItems?.some((item) => item.toLowerCase().includes(needle))) return true;
  if (
    q.matchingPairs?.some(
      (p) => p.left.toLowerCase().includes(needle) || p.right.toLowerCase().includes(needle)
    )
  ) {
    return true;
  }
  return false;
}

export function ResultPage({
  result,
  attempts = [],
  canUseRemedialAi = false,
  hasActiveSourceMaterials = false,
  error = null,
  onDismissError,
  onRetake,
  onDrillWrong,
  onGenerateRemedialAi,
  onReconfigure,
  onNewQuiz,
}: ResultPageProps) {
  const device = useDeviceProfile();
  const [filter, setFilter] = useState<FilterKey>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showFloatingDock, setShowFloatingDock] = useState(false);
  const [mobileMapExpanded, setMobileMapExpanded] = useState(false);
  const [confirmNewQuizOpen, setConfirmNewQuizOpen] = useState(false);
  const [pendingScrollId, setPendingScrollId] = useState<number | null>(null);
  const [highlightedId, setHighlightedId] = useState<number | null>(null);
  const [openMap, setOpenMap] = useState<Record<number, boolean>>(() =>
    buildInitialOpenMap(result)
  );

  const weakCursorRef = useRef(-1);
  const highlightTimerRef = useRef<number | null>(null);
  const reviewAnchorRef = useRef<HTMLDivElement | null>(null);

  // Guard against stale state if ResultPage ever receives a new result without remounting
  const resultIdentity = `${result.quiz.createdAt}-${result.completedAt}`;
  useEffect(() => {
    setFilter('all');
    setSearchQuery('');
    setMobileMapExpanded(false);
    setConfirmNewQuizOpen(false);
    setPendingScrollId(null);
    setHighlightedId(null);
    weakCursorRef.current = -1;
    setOpenMap(buildInitialOpenMap(result));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resultIdentity]);

  useEffect(() => {
    const onScroll = () => {
      setShowFloatingDock(window.scrollY > 420);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    return () => {
      if (highlightTimerRef.current !== null) {
        window.clearTimeout(highlightTimerRef.current);
      }
    };
  }, []);

  const ui = getQuizUiText(result.quiz.language);

  const evalById = useMemo(() => {
    return new Map(result.evaluations.map((ev) => [ev.questionId, ev]));
  }, [result.evaluations]);

  const hasPartialCategory =
    supportsPartialStatus(result.quiz.quizType) || result.partialCount > 0;
  const weakCount = result.incorrectCount + result.partialCount + result.unansweredCount;
  const showSearch = result.quiz.questions.length > 5;

  const weakQuestionIds = useMemo(() => {
    return result.quiz.questions
      .filter((q) => {
        const status = evalById.get(q.id)?.status ?? 'unanswered';
        return status !== 'correct';
      })
      .map((q) => q.id);
  }, [result.quiz.questions, evalById]);

  const filteredItems = useMemo(() => {
    return result.quiz.questions
      .map((q, idx) => ({
        question: q,
        index: idx,
        evaluation: evalById.get(q.id) ?? {
          questionId: q.id,
          score: 0,
          status: 'unanswered' as EvaluationStatus,
          feedback: '',
        },
      }))
      .filter(({ question, evaluation }) => {
        if (filter !== 'all' && evaluation.status !== filter) return false;
        return matchesSearchQuery(question, searchQuery);
      });
  }, [result.quiz.questions, evalById, filter, searchQuery]);

  const filteredIdSet = useMemo(
    () => new Set(filteredItems.map((item) => item.question.id)),
    [filteredItems]
  );

  // Sync expand/collapse state strictly with currently visible filteredItems
  const allVisibleOpen =
    filteredItems.length > 0 && filteredItems.every(({ question }) => Boolean(openMap[question.id]));

  const toggleAllVisibleExplanations = () => {
    const nextState = !allVisibleOpen;
    setOpenMap((prev) => {
      const updated = { ...prev };
      for (const { question } of filteredItems) {
        updated[question.id] = nextState;
      }
      return updated;
    });
  };

  // Reliable scroll + focus + highlight after any filter reset/render commit
  useEffect(() => {
    if (pendingScrollId === null) return;
    const targetId = pendingScrollId;
    let raf2 = 0;
    const raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => {
        const el = document.getElementById(`review-q-${targetId}`);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
          el.focus({ preventScroll: true });
          setHighlightedId(targetId);
          if (highlightTimerRef.current !== null) {
            window.clearTimeout(highlightTimerRef.current);
          }
          highlightTimerRef.current = window.setTimeout(() => {
            setHighlightedId(null);
          }, 1800);
        }
        setPendingScrollId(null);
      });
    });

    return () => {
      window.cancelAnimationFrame(raf1);
      window.cancelAnimationFrame(raf2);
    };
  }, [pendingScrollId, filteredItems]);

  const scrollToQuestion = useCallback(
    (questionId: number) => {
      // Only reset filter/search if the target question is hidden by current view
      if (!filteredIdSet.has(questionId)) {
        if (filter !== 'all') setFilter('all');
        if (searchQuery.trim()) setSearchQuery('');
      }
      // Open the target question's explanation automatically when jumped to
      setOpenMap((prev) => (prev[questionId] ? prev : { ...prev, [questionId]: true }));
      setPendingScrollId(questionId);
    },
    [filteredIdSet, filter, searchQuery]
  );

  const jumpToNextWeak = () => {
    if (weakQuestionIds.length === 0) return;
    weakCursorRef.current = (weakCursorRef.current + 1) % weakQuestionIds.length;
    scrollToQuestion(weakQuestionIds[weakCursorRef.current]);
  };

  const handleHeroMetricSelect = (target: HeroMetricFilterTarget) => {
    setFilter((prev) => (prev === target ? 'all' : target));
    reviewAnchorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleRequestNewQuiz = () => {
    if (hasActiveSourceMaterials) {
      setConfirmNewQuizOpen(true);
    } else {
      onNewQuiz();
    }
  };

  const filterButtons: Array<{ id: FilterKey; label: string; count: number }> = [
    { id: 'all', label: ui.filterAll, count: result.quiz.questions.length },
    { id: 'correct', label: ui.filterCorrect, count: result.correctCount },
    ...(hasPartialCategory
      ? [{ id: 'partial' as const, label: ui.filterPartial, count: result.partialCount }]
      : []),
    { id: 'incorrect', label: ui.filterIncorrectOnly, count: result.incorrectCount },
    ...(result.unansweredCount > 0
      ? [{ id: 'unanswered' as const, label: ui.filterUnansweredOnly, count: result.unansweredCount }]
      : []),
  ];

  const focusRing =
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-zinc-900';

  const drillShortLabel =
    result.partialCount > 0 ? ui.drillShortWeak : ui.drillShortWrong;

  const renderQuestionMapChips = (compactLimit: number | null) => {
    const questions = result.quiz.questions;
    const visibleQuestions =
      compactLimit !== null && !mobileMapExpanded && questions.length > compactLimit
        ? questions.slice(0, compactLimit)
        : questions;

    return (
      <>
        <div
          className={
            device.showRightSidebar
              ? 'grid grid-cols-5 gap-2'
              : 'flex flex-wrap gap-2'
          }
        >
          {visibleQuestions.map((q, idx) => {
            const ev = evalById.get(q.id);
            const status = ev?.status ?? 'unanswered';
            const inActiveFilter = filteredIdSet.has(q.id);
            const isActiveTarget = highlightedId === q.id;

            const chipTone =
              status === 'correct'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 dark:border-emerald-500/35 dark:bg-emerald-500/15 dark:text-emerald-200'
                : status === 'partial'
                  ? 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100 dark:border-amber-500/35 dark:bg-amber-500/15 dark:text-amber-200'
                  : status === 'incorrect'
                    ? 'border-rose-200 bg-rose-50 text-rose-800 hover:bg-rose-100 dark:border-rose-500/35 dark:bg-rose-500/15 dark:text-rose-200'
                    : 'border-dashed border-zinc-300 bg-zinc-100 text-zinc-700 hover:bg-zinc-200/70 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300';

            return (
              <button
                key={q.id}
                type="button"
                onClick={() => scrollToQuestion(q.id)}
                aria-label={`${ui.questionPrefix} ${idx + 1} — ${ui.statusLabels[status]}`}
                className={`relative flex h-10 ${
                  device.showRightSidebar ? 'w-full' : 'w-10'
                } items-center justify-center rounded-xl border font-mono text-xs font-semibold transition-all active:scale-95 ${chipTone} ${
                  !inActiveFilter ? 'opacity-45 hover:opacity-100' : ''
                } ${
                  isActiveTarget
                    ? 'ring-2 ring-indigo-500 ring-offset-1 dark:ring-offset-zinc-900'
                    : ''
                } ${focusRing}`}
              >
                <span>{idx + 1}</span>
                {/* Non-color status micro-glyph for WCAG 1.4.1 */}
                {status === 'correct' && (
                  <Check aria-hidden="true" className="absolute right-1 top-1 h-2.5 w-2.5" />
                )}
                {status === 'partial' && (
                  <CircleDot aria-hidden="true" className="absolute right-1 top-1 h-2.5 w-2.5" />
                )}
                {status === 'incorrect' && (
                  <X aria-hidden="true" className="absolute right-1 top-1 h-2.5 w-2.5" />
                )}
                {status === 'unanswered' && (
                  <CircleDashed
                    aria-hidden="true"
                    className="absolute right-1 top-1 h-2.5 w-2.5"
                  />
                )}
              </button>
            );
          })}
        </div>

        {compactLimit !== null && questions.length > compactLimit && (
          <button
            type="button"
            onClick={() => setMobileMapExpanded((prev) => !prev)}
            className={`mt-3 inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300 ${focusRing}`}
          >
            {mobileMapExpanded
              ? ui.questionMapCollapse
              : `${ui.questionMapExpand} (${questions.length})`}
          </button>
        )}

        {/* Concise Status Legend */}
        <div className="mt-3.5 flex flex-wrap items-center gap-x-3.5 gap-y-1.5 border-t border-zinc-100 pt-3 text-[11px] text-zinc-600 dark:border-zinc-800/80 dark:text-zinc-400">
          <span className="inline-flex items-center gap-1">
            <Check className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
            <span>{ui.statusLabels.correct}</span>
          </span>
          {hasPartialCategory && (
            <span className="inline-flex items-center gap-1">
              <CircleDot className="h-3 w-3 text-amber-600 dark:text-amber-400" />
              <span>{ui.statusLabels.partial}</span>
            </span>
          )}
          <span className="inline-flex items-center gap-1">
            <X className="h-3 w-3 text-rose-600 dark:text-rose-400" />
            <span>{ui.statusLabels.incorrect}</span>
          </span>
          {result.unansweredCount > 0 && (
            <span className="inline-flex items-center gap-1">
              <CircleDashed className="h-3 w-3 text-zinc-500 dark:text-zinc-400" />
              <span>{ui.unansweredShortLabel}</span>
            </span>
          )}
        </div>
      </>
    );
  };

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3 }}
      className="mx-auto w-full max-w-6xl px-4 pb-28 pt-6 sm:px-6 sm:pt-8 lg:pb-16"
    >
      {error && onDismissError && <ToastBanner message={error} onDismiss={onDismissError} />}

      {/* 1. Editorial Score Hero with Dominant Score, Edge-to-Edge Bar & Single-Row Action Bar */}
      <ScoreHeroCard
        result={result}
        attempts={attempts}
        canUseRemedialAi={canUseRemedialAi}
        onSelectMetricFilter={handleHeroMetricSelect}
        onRetake={onRetake}
        onDrillWrong={onDrillWrong}
        onGenerateRemedialAi={onGenerateRemedialAi}
        onReconfigure={onReconfigure}
        onNewQuiz={handleRequestNewQuiz}
      />

      {/* Mobile / Portrait Tablet Question Map (above filters) */}
      {!device.showRightSidebar && (
        <nav
          aria-label={ui.questionMapTitle}
          className="print-hidden mt-5 rounded-3xl border border-zinc-200/90 bg-white p-4 sm:p-5 dark:border-zinc-800/90 dark:bg-zinc-900/75"
        >
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-300">
                {ui.questionMapTitle}
              </h2>
              <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                {ui.questionMapHint}
              </p>
            </div>
            {weakQuestionIds.length > 0 && (
              <button
                type="button"
                onClick={jumpToNextWeak}
                className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 transition-colors hover:bg-amber-100 dark:border-amber-500/35 dark:bg-amber-500/15 dark:text-amber-200 ${focusRing}`}
              >
                <ArrowDown className="h-3.5 w-3.5" />
                <span>{ui.jumpNextWeakAction}</span>
              </button>
            )}
          </div>
          {renderQuestionMapChips(15)}
        </nav>
      )}

      {/* 2. Adaptive Review Body (2-Column Sticky Sidebar on Desktop / Single Column on Mobile) */}
      <div
        ref={reviewAnchorRef}
        className={
          device.showRightSidebar
            ? 'mt-6 grid scroll-mt-20 grid-cols-[minmax(0,1fr)_280px] items-start gap-6 xl:grid-cols-[minmax(0,1fr)_304px]'
            : 'mt-6 scroll-mt-20'
        }
      >
        {/* Left / Primary Review Stream */}
        <div className="min-w-0">
          <h2 className="sr-only">{ui.reviewSectionTitle}</h2>

          {/* Sticky Filter, Search & Expand/Collapse Bar */}
          <div className="print-hidden sticky top-[60px] z-10 mb-4 space-y-2.5 rounded-2xl border border-zinc-200/90 bg-white/92 p-3 shadow-[0_6px_24px_rgba(9,9,11,0.04)] backdrop-blur-xl sm:top-[68px] dark:border-zinc-800/90 dark:bg-zinc-900/92 dark:shadow-none">
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-1.5">
                {filterButtons.map((btn) => {
                  const active = filter === btn.id;
                  return (
                    <button
                      key={btn.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setFilter(btn.id)}
                      className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition-all ${
                        active
                          ? 'border-zinc-950 bg-zinc-950 text-white dark:border-indigo-500 dark:bg-indigo-500 dark:text-white'
                          : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-950/60 dark:text-zinc-300'
                      } ${focusRing}`}
                    >
                      <span>{btn.label}</span>
                      <span
                        className={`rounded-md px-1.5 py-0.5 font-mono text-[11px] ${
                          active
                            ? 'bg-white/20 text-white'
                            : 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300'
                        }`}
                      >
                        {btn.count}
                      </span>
                    </button>
                  );
                })}
              </div>

              {filteredItems.length > 0 && (
                <button
                  type="button"
                  onClick={toggleAllVisibleExplanations}
                  className={`inline-flex min-h-[36px] shrink-0 items-center gap-1.5 self-start rounded-xl border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-50 hover:text-zinc-950 sm:self-auto dark:border-zinc-800 dark:bg-zinc-950/60 dark:text-zinc-200 dark:hover:bg-zinc-800 ${focusRing}`}
                >
                  {allVisibleOpen ? (
                    <>
                      <ChevronsDownUp className="h-3.5 w-3.5 shrink-0" />
                      <span>{ui.collapseAllExplanations}</span>
                    </>
                  ) : (
                    <>
                      <ChevronsUpDown className="h-3.5 w-3.5 shrink-0" />
                      <span>{ui.expandAllExplanations}</span>
                    </>
                  )}
                </button>
              )}
            </div>

            {showSearch && (
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500 dark:text-zinc-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={ui.searchPlaceholder}
                  aria-label={ui.searchPlaceholder}
                  className="w-full rounded-xl border border-zinc-200 bg-zinc-50/70 py-2 pl-9 pr-9 text-xs text-zinc-950 placeholder:text-zinc-500 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100 dark:placeholder:text-zinc-400"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label={ui.clearSearchLabel}
                    className={`absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1 text-zinc-500 hover:bg-zinc-200/70 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100 ${focusRing}`}
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Screen-reader polite live announcement for filtered list */}
          <p className="sr-only" aria-live="polite">
            {filteredItems.length} {ui.questionCountSuffix}
          </p>

          {/* Question Review Cards */}
          {filteredItems.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-zinc-200 bg-white/80 p-10 text-center dark:border-zinc-800 dark:bg-zinc-900/50">
              <p className="text-sm text-zinc-600 dark:text-zinc-400">
                {searchQuery.trim() ? ui.emptySearchMessage : ui.emptyFilterMessage}
              </p>
              {(filter !== 'all' || searchQuery.trim()) && (
                <button
                  type="button"
                  onClick={() => {
                    setFilter('all');
                    setSearchQuery('');
                  }}
                  className={`mt-4 inline-flex min-h-[38px] items-center rounded-xl border border-zinc-200 bg-white px-4 py-2 text-xs font-semibold text-zinc-700 transition-colors hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800 ${focusRing}`}
                >
                  {ui.resetFilterAction}
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              {filteredItems.map(({ question, index, evaluation }) => (
                <QuestionReviewCard
                  key={question.id}
                  question={question}
                  index={index}
                  quizType={result.quiz.quizType}
                  language={result.quiz.language}
                  userAnswer={result.answers[question.id] ?? null}
                  evaluation={evaluation}
                  explanationOpen={Boolean(openMap[question.id])}
                  isHighlighted={highlightedId === question.id}
                  onToggleExplanation={() =>
                    setOpenMap((prev) => ({
                      ...prev,
                      [question.id]: !prev[question.id],
                    }))
                  }
                />
              ))}
            </div>
          )}
        </div>

        {/* Right Sticky Navigation Sidebar (Desktop & Tablet Landscape) */}
        {device.showRightSidebar && (
          <aside
            aria-label={ui.questionMapTitle}
            className="print-hidden sticky top-20 space-y-4"
          >
            <div className="rounded-3xl border border-zinc-200/90 bg-white p-4 shadow-[0_6px_26px_rgba(9,9,11,0.03)] dark:border-zinc-800/90 dark:bg-zinc-900/80 dark:shadow-none">
              <div className="mb-3">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-300">
                  {ui.questionMapTitle}
                </h2>
                <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                  {ui.questionMapHint}
                </p>
              </div>

              <div className="max-h-[48dvh] overflow-y-auto pr-0.5">
                {renderQuestionMapChips(null)}
              </div>

              {weakQuestionIds.length > 0 && (
                <button
                  type="button"
                  onClick={jumpToNextWeak}
                  className={`mt-4 flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-2xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900 transition-colors hover:bg-amber-100 dark:border-amber-500/35 dark:bg-amber-500/15 dark:text-amber-200 dark:hover:bg-amber-500/25 ${focusRing}`}
                >
                  <ArrowDown className="h-3.5 w-3.5 shrink-0" />
                  <span>{ui.jumpNextWeakAction}</span>
                </button>
              )}
            </div>

            {/* Compact Sticky Scroll/Practice Controls */}
            <div className="rounded-3xl border border-zinc-200/90 bg-white p-3.5 shadow-[0_6px_26px_rgba(9,9,11,0.03)] dark:border-zinc-800/90 dark:bg-zinc-900/80 dark:shadow-none">
              <div className="flex flex-col gap-2">
                {weakCount > 0 && onDrillWrong && (
                  <button
                    type="button"
                    onClick={onDrillWrong}
                    className={`flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900 transition-colors hover:bg-amber-100 dark:border-amber-500/35 dark:bg-amber-500/15 dark:text-amber-200 ${focusRing}`}
                  >
                    <Target className="h-3.5 w-3.5 shrink-0" />
                    <span>
                      {result.partialCount > 0 ? ui.drillWeakAction : ui.drillWrongAction} (
                      {weakCount})
                    </span>
                  </button>
                )}
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={onRetake}
                    className={`inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl bg-zinc-950 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-zinc-800 dark:bg-indigo-500 dark:hover:bg-indigo-400 ${focusRing}`}
                  >
                    <RotateCcw className="h-3.5 w-3.5 shrink-0" />
                    <span>{ui.retakeShortAction}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                    aria-label={ui.scrollToTopLabel}
                    className={`inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 ${focusRing}`}
                  >
                    <ArrowUp className="h-3.5 w-3.5 shrink-0" />
                    <span>{result.quiz.language === 'en' ? 'Top' : 'Atas'}</span>
                  </button>
                </div>
              </div>
            </div>
          </aside>
        )}
      </div>

      {/* Animated Mobile/Tablet Floating Quick-Action Dock (Safe-Area Aware, No Destructive Button) */}
      {!device.showRightSidebar && (
        <AnimatePresence>
          {showFloatingDock && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="print-hidden pointer-events-none fixed inset-x-0 bottom-0 z-20 flex justify-center px-4 pb-safe"
            >
              <div className="pointer-events-auto flex items-center gap-1.5 rounded-2xl border border-zinc-200/90 bg-white/95 p-1.5 shadow-[0_12px_32px_rgba(9,9,11,0.14)] backdrop-blur-xl dark:border-zinc-700/90 dark:bg-zinc-900/95">
                <button
                  type="button"
                  onClick={onRetake}
                  className={`inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-xl bg-zinc-950 px-3.5 py-2 text-xs font-semibold text-white transition-all hover:bg-zinc-800 active:scale-95 dark:bg-indigo-500 dark:text-white dark:hover:bg-indigo-400 ${focusRing}`}
                >
                  <RotateCcw className="h-3.5 w-3.5 shrink-0" />
                  <span>{ui.retakeShortAction}</span>
                </button>
                {weakCount > 0 && onDrillWrong && (
                  <button
                    type="button"
                    onClick={onDrillWrong}
                    className={`inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-900 transition-colors hover:bg-amber-100 active:scale-95 dark:border-amber-500/35 dark:bg-amber-500/20 dark:text-amber-200 ${focusRing}`}
                  >
                    <Target className="h-3.5 w-3.5 shrink-0" />
                    <span>
                      {drillShortLabel} ({weakCount})
                    </span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                  aria-label={ui.scrollToTopLabel}
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-zinc-200 bg-zinc-50 text-zinc-700 transition-colors hover:bg-zinc-100 active:scale-95 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 ${focusRing}`}
                >
                  <ArrowUp className="h-4 w-4" />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      )}

      {/* Conditional Confirmation Modal for New Quiz */}
      <ConfirmModal
        open={confirmNewQuizOpen}
        title={ui.confirmNewQuizTitle}
        description={ui.confirmNewQuizDesc}
        confirmLabel={ui.confirmNewQuizConfirm}
        cancelLabel={ui.confirmNewQuizCancel}
        onConfirm={() => {
          setConfirmNewQuizOpen(false);
          onNewQuiz();
        }}
        onCancel={() => setConfirmNewQuizOpen(false)}
      />
    </motion.section>
  );
}
