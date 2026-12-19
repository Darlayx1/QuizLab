import { motion } from 'framer-motion';
import {
  ArrowUp,
  ChevronsDownUp,
  ChevronsUpDown,
  Plus,
  RotateCcw,
  Target,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { supportsPartialStatus } from '../../constants/presets';
import { getQuizUiText } from '../../constants/quizLabels';
import type { EvaluationStatus, QuizResult } from '../../types/quiz';
import { ToastBanner } from '../ui/ToastBanner';
import { QuestionReviewCard } from './QuestionReviewCard';
import { ScoreHeroCard } from './ScoreHeroCard';

interface ResultPageProps {
  result: QuizResult;
  canUseRemedialAi?: boolean;
  error?: string | null;
  onDismissError?: () => void;
  onRetake: () => void;
  onDrillWrong?: () => void;
  onGenerateRemedialAi?: () => void;
  onReconfigure: () => void;
  onNewQuiz: () => void;
}

type FilterKey = 'all' | 'correct' | 'partial' | 'wrong';

export function ResultPage({
  result,
  canUseRemedialAi = false,
  error = null,
  onDismissError,
  onRetake,
  onDrillWrong,
  onGenerateRemedialAi,
  onReconfigure,
  onNewQuiz,
}: ResultPageProps) {
  const [filter, setFilter] = useState<FilterKey>('all');
  const [showFloatingDock, setShowFloatingDock] = useState(false);
  const [openMap, setOpenMap] = useState<Record<number, boolean>>(() => {
    const initial: Record<number, boolean> = {};
    for (const q of result.quiz.questions) {
      initial[q.id] = true;
    }
    return initial;
  });

  useEffect(() => {
    const onScroll = () => {
      setShowFloatingDock(window.scrollY > 360);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const ui = getQuizUiText(result.quiz.language);

  const evalById = useMemo(() => {
    const map = new Map(result.evaluations.map((ev) => [ev.questionId, ev]));
    return map;
  }, [result.evaluations]);

  const hasPartialCategory =
    supportsPartialStatus(result.quiz.quizType) || result.partialCount > 0;
  const weakCount = result.incorrectCount + result.partialCount + result.unansweredCount;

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
      .filter(({ evaluation }) => {
        if (filter === 'all') return true;
        if (filter === 'correct') return evaluation.status === 'correct';
        if (filter === 'partial') return evaluation.status === 'partial';
        return evaluation.status === 'incorrect' || evaluation.status === 'unanswered';
      });
  }, [result.quiz.questions, evalById, filter]);

  const allOpen = result.quiz.questions.every((q) => openMap[q.id]);

  const toggleAllExplanations = () => {
    const nextState = !allOpen;
    const updated: Record<number, boolean> = {};
    for (const q of result.quiz.questions) {
      updated[q.id] = nextState;
    }
    setOpenMap(updated);
  };

  const scrollToQuestion = (questionId: number) => {
    if (filter !== 'all') {
      setFilter('all');
      window.setTimeout(() => {
        document.getElementById(`review-q-${questionId}`)?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else {
      document.getElementById(`review-q-${questionId}`)?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const filterButtons: Array<{ id: FilterKey; label: string; count: number }> = [
    { id: 'all', label: ui.filterAll, count: result.quiz.questions.length },
    { id: 'correct', label: ui.filterCorrect, count: result.correctCount },
    ...(hasPartialCategory
      ? [{ id: 'partial' as const, label: ui.filterPartial, count: result.partialCount }]
      : []),
    {
      id: 'wrong',
      label: ui.filterWrong,
      count: result.incorrectCount + result.unansweredCount,
    },
  ];

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3 }}
      className="mx-auto w-full max-w-5xl px-4 pb-24 pt-6 sm:px-6 sm:pt-8"
    >
      {error && onDismissError && <ToastBanner message={error} onDismiss={onDismissError} />}

      {/* 1. Complete Score Hero */}
      <ScoreHeroCard
        result={result}
        canUseRemedialAi={canUseRemedialAi}
        onRetake={onRetake}
        onDrillWrong={onDrillWrong}
        onGenerateRemedialAi={onGenerateRemedialAi}
        onReconfigure={onReconfigure}
        onNewQuiz={onNewQuiz}
      />

      {/* 2. Quick Question Status Map */}
      <div className="mt-5 rounded-3xl border border-zinc-200/90 bg-white p-4 sm:p-5 dark:border-zinc-800/90 dark:bg-zinc-900/75">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            Peta Ringkasan Pertanyaan
          </span>
          <span className="text-[11px] text-zinc-400 dark:text-zinc-500">
            Klik nomor untuk langsung menuju pembahasan
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          {result.quiz.questions.map((q, idx) => {
            const ev = evalById.get(q.id);
            const status = ev?.status ?? 'unanswered';
            const chipTone =
              status === 'correct'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300'
                : status === 'partial'
                  ? 'border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300'
                  : status === 'incorrect'
                    ? 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300'
                    : 'border-zinc-200 bg-zinc-100 text-zinc-500 hover:bg-zinc-200/70 dark:border-zinc-800 dark:bg-zinc-800 dark:text-zinc-400';

            return (
              <button
                key={q.id}
                type="button"
                onClick={() => scrollToQuestion(q.id)}
                className={`flex h-9 w-9 items-center justify-center rounded-xl border font-mono text-xs font-semibold transition-all active:scale-95 ${chipTone}`}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Filter & Expand/Collapse Controls */}
      <div className="mb-4 mt-7 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          {filterButtons.map((btn) => {
            const active = filter === btn.id;
            return (
              <button
                key={btn.id}
                type="button"
                onClick={() => setFilter(btn.id)}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition-all ${
                  active
                    ? 'border-zinc-950 bg-zinc-950 text-white dark:border-white dark:bg-white dark:text-zinc-950'
                    : 'border-zinc-200 bg-white text-zinc-600 hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400'
                }`}
              >
                <span>{btn.label}</span>
                <span
                  className={`rounded-md px-1.5 py-0.5 font-mono text-[10px] ${
                    active
                      ? 'bg-white/20 text-white dark:bg-zinc-900/20 dark:text-zinc-950'
                      : 'bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400'
                  }`}
                >
                  {btn.count}
                </span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={toggleAllExplanations}
          className="inline-flex items-center gap-1.5 self-start rounded-xl border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-600 transition-colors hover:bg-zinc-50 hover:text-zinc-950 sm:self-auto dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
        >
          {allOpen ? (
            <>
              <ChevronsDownUp className="h-3.5 w-3.5" />
              <span>Tutup Semua Pembahasan</span>
            </>
          ) : (
            <>
              <ChevronsUpDown className="h-3.5 w-3.5" />
              <span>Buka Semua Pembahasan</span>
            </>
          )}
        </button>
      </div>

      {/* 4. Full Question Previews & Explanations */}
      {filteredItems.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-zinc-200 bg-white/70 p-10 text-center text-sm text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900/50 dark:text-zinc-400">
          Tidak ada pertanyaan pada kategori filter ini.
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

      {/* Comfortable Floating Quick-Action Dock when scrolled down */}
      {showFloatingDock && (
        <div className="fixed inset-x-0 bottom-3 z-20 flex justify-center px-4 pointer-events-none">
          <div className="pointer-events-auto flex items-center gap-1.5 rounded-2xl border border-zinc-200/90 bg-white/92 p-1.5 shadow-[0_12px_32px_rgba(9,9,11,0.12)] backdrop-blur-xl dark:border-zinc-700/90 dark:bg-zinc-900/92">
            <button
              type="button"
              onClick={onRetake}
              className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-950 px-3 py-2 text-xs font-semibold text-white transition-all hover:bg-zinc-800 active:scale-95 dark:bg-white dark:text-zinc-950"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Ulangi</span>
            </button>
            {weakCount > 0 && onDrillWrong && (
              <button
                type="button"
                onClick={onDrillWrong}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800 transition-colors hover:bg-amber-100 dark:bg-amber-500/20 dark:text-amber-300"
              >
                <Target className="h-3.5 w-3.5" />
                <span>Salah ({weakCount})</span>
              </button>
            )}
            <button
              type="button"
              onClick={onNewQuiz}
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Kuis Baru</span>
            </button>
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              aria-label="Kembali ke atas"
              className="flex h-8 w-8 items-center justify-center rounded-xl border border-zinc-200 bg-zinc-50 text-zinc-600 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
            >
              <ArrowUp className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </motion.section>
  );
}
