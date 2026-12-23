import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { IntakePage } from './components/intake/IntakePage';
import { AppHeader } from './components/layout/AppHeader';
import { QuizEvaluationLoader } from './components/loading/QuizEvaluationLoader';
import { QuizGenerationLoader } from './components/loading/QuizGenerationLoader';
import { QuizPreparationPage } from './components/quiz/QuizPreparationPage';
import { AiErrorModal, type AiErrorInfo } from './components/ui/AiErrorModal';
import { AmbientCanvas } from './components/ui/AmbientCanvas';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import { isQuestionAnswered } from './components/quiz/QuestionNavGrid';
import { DEFAULT_QUIZ_CONFIG, isDeterministicQuizType } from './constants/presets';
import { useApiKeyBank } from './hooks/useApiKeyBank';
import { useTheme } from './hooks/useTheme';
import { getFileFingerprint, processUploadedFile } from './services/fileProcessor';
import {
  evaluateSingleOpenAnswerWithAI,
  generateQuizWithAI,
  generateRemedialQuizWithAI,
  prepareQuizSession,
} from './services/geminiClient';
import { getScorePredicate, gradeQuizSubmission } from './services/gradingService';
import {
  clearAllQuizHistory,
  clearActiveSession,
  deleteQuizHistoryEntry,
  findHistoryEntryForResult,
  loadActiveSession,
  loadConfigPrefs,
  loadQuizHistory,
  recordQuizResultToHistory,
  saveActiveSession,
  saveConfigPrefs,
} from './services/storageService';
import type { ApiKeyBankTab } from './types/apiKeyBank';
import type {
  AppStep,
  EvaluationProgress,
  GeneratedQuiz,
  GenerationProgress,
  QuestionEvaluation,
  QuizConfig,
  QuizHistoryEntry,
  QuizResult,
  UploadedMaterial,
  UserAnswerMap,
  UserAnswerValue,
} from './types/quiz';

// Route-level code splitting with smart prefetch loaders to avoid transition flashes
const loadConfigPage = () => import('./components/config/ConfigPage');
const loadQuizTakingPage = () => import('./components/quiz/QuizTakingPage');
const loadResultPage = () => import('./components/results/ResultPage');
const loadHistoryModal = () => import('./components/history/HistoryModal');
const loadApiKeyBankPage = () => import('./components/apibank/ApiKeyBankPage');
const loadTopicExplorePage = () => import('./components/explore/TopicExplorePage');

const ConfigPage = lazy(() => loadConfigPage().then((m) => ({ default: m.ConfigPage })));
const QuizTakingPage = lazy(() =>
  loadQuizTakingPage().then((m) => ({ default: m.QuizTakingPage }))
);
const ResultPage = lazy(() => loadResultPage().then((m) => ({ default: m.ResultPage })));
const HistoryModal = lazy(() => loadHistoryModal().then((m) => ({ default: m.HistoryModal })));
const ApiKeyBankPage = lazy(() =>
  loadApiKeyBankPage().then((m) => ({ default: m.ApiKeyBankPage }))
);
const TopicExplorePage = lazy(() =>
  loadTopicExplorePage().then((m) => ({ default: m.TopicExplorePage }))
);

const STEP_RANK: Record<AppStep, number> = {
  intake: 0,
  config: 1,
  generating: 2,
  ready: 3,
  taking: 4,
  evaluating: 5,
  results: 6,
};

function RouteLoadingFallback() {
  return (
    <div className="flex min-h-[52dvh] items-center justify-center">
      <motion.div
        initial={{ opacity: 0, scale: 0.94 }}
        animate={{ opacity: 1, scale: 1 }}
        className="inline-flex items-center gap-3 rounded-2xl bg-[var(--bg-surface)] px-4 py-3 text-xs font-medium text-zinc-600 dark:text-zinc-300"
      >
        <motion.span
          animate={{ scale: [1, 1.12, 1], opacity: [0.7, 1, 0.7] }}
          transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
          className="flex h-7 w-7 items-center justify-center rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-zinc-950"
        >
          <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none">
            <circle cx="11" cy="11" r="6" stroke="currentColor" strokeWidth="2.3" />
            <path d="M15.4 15.4L20 20" stroke="#6366F1" strokeWidth="2.4" strokeLinecap="round" />
            <circle cx="11" cy="11" r="2" fill="#6366F1" />
          </svg>
        </motion.span>
        <span>Memuat tampilan...</span>
      </motion.div>
    </div>
  );
}

export default function App() {
  const { theme, toggleTheme } = useTheme();

  const initialSessionRef = useRef(loadActiveSession());
  const restored = initialSessionRef.current;

  const [step, setStep] = useState<AppStep>(() => {
    if (!restored) return 'intake';
    if (restored.step === 'ready' && restored.quiz) return 'ready';
    if (restored.step === 'taking' && restored.quiz) return 'taking';
    if (restored.step === 'results' && restored.result) return 'results';
    if (restored.step === 'config' && (restored.topic.trim() || restored.materialContext.trim())) {
      return 'config';
    }
    return 'intake';
  });

  const [readyReturnStep, setReadyReturnStep] = useState<'intake' | 'config' | 'results'>(() => {
    if (restored?.result) return 'results';
    if (restored?.topic.trim() || restored?.materialContext.trim()) return 'config';
    return 'intake';
  });
  const [isRemedialGeneration, setIsRemedialGeneration] = useState(false);

  const [topic, setTopic] = useState(() => restored?.topic ?? '');
  const [materialContext, setMaterialContext] = useState(() => restored?.materialContext ?? '');
  const [materials, setMaterials] = useState<UploadedMaterial[]>([]);
  const [config, setConfig] = useState<QuizConfig>(() => {
    const savedPrefs = loadConfigPrefs();
    return {
      ...DEFAULT_QUIZ_CONFIG,
      ...(savedPrefs ?? {}),
      apiKey: '',
    };
  });

  const apiBank = useApiKeyBank(config.model);

  const [apiBankOpen, setApiBankOpen] = useState(false);
  const [apiBankInitialTab, setApiBankInitialTab] = useState<ApiKeyBankTab>('keys');
  const [exploreOpen, setExploreOpen] = useState(false);
  const exploreRetryRef = useRef<(() => void) | null>(null);

  const [quiz, setQuiz] = useState<GeneratedQuiz | null>(() => restored?.quiz ?? null);
  const [answers, setAnswers] = useState<UserAnswerMap>(() => restored?.answers ?? {});
  const [currentIndex, setCurrentIndex] = useState<number>(() => restored?.currentIndex ?? 0);
  const [flaggedIds, setFlaggedIds] = useState<Set<number>>(
    () => new Set(restored?.flaggedIds ?? [])
  );
  const [checkedQuestionIds, setCheckedQuestionIds] = useState<Set<number>>(
    () => new Set(restored?.checkedQuestionIds ?? [])
  );
  const [instantEvaluations, setInstantEvaluations] = useState<Record<number, QuestionEvaluation>>(
    () => restored?.instantEvaluations ?? {}
  );
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(() => restored?.elapsedSeconds ?? 0);
  const [questionElapsedSeconds, setQuestionElapsedSeconds] = useState<number>(
    () => restored?.questionElapsedSeconds ?? 0
  );
  const [awaitingEvalRetry, setAwaitingEvalRetry] = useState<boolean>(
    () => restored?.awaitingEvalRetry ?? false
  );
  const [pendingEvalTimedOut, setPendingEvalTimedOut] = useState<boolean>(
    () => restored?.pendingEvalTimedOut ?? false
  );
  const [gradingSingleQuestionId, setGradingSingleQuestionId] = useState<number | null>(null);

  const [result, setResult] = useState<QuizResult | null>(() => restored?.result ?? null);
  const [aiError, setAiError] = useState<AiErrorInfo | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [historyEntries, setHistoryEntries] = useState<QuizHistoryEntry[]>(() =>
    loadQuizHistory()
  );
  const [headerTimerSlot, setHeaderTimerSlot] = useState<HTMLDivElement | null>(null);
  const [takingTimerUrgency, setTakingTimerUrgency] = useState<'normal' | 'warning' | 'critical'>(
    'normal'
  );

  const prevStepRef = useRef<AppStep>(step);
  const stepDirectionRef = useRef<number>(1);
  if (prevStepRef.current !== step) {
    stepDirectionRef.current = STEP_RANK[step] >= STEP_RANK[prevStepRef.current] ? 1 : -1;
    prevStepRef.current = step;
  }

  // Smart prefetch of next likely lazy route chunks for seamless zero-flash transitions
  useEffect(() => {
    if (step === 'intake' && (topic.trim() || materialContext.trim() || materials.length > 0)) {
      void loadConfigPage();
    } else if (step === 'generating' || step === 'ready') {
      void loadQuizTakingPage();
    } else if (step === 'evaluating') {
      void loadResultPage();
    } else if (step === 'taking' && quiz && currentIndex >= Math.max(0, quiz.questions.length - 2)) {
      void loadResultPage();
    }
  }, [step, topic, materialContext, materials.length, quiz, currentIndex]);

  useEffect(() => {
    if (step !== 'taking') {
      setTakingTimerUrgency('normal');
    }
  }, [step]);

  const activeResultScoreTone = useMemo(() => {
    if (step !== 'results' || !result) return null;
    return getScorePredicate(result.finalScore, result.quiz.language).tone;
  }, [step, result]);

  const [generationProgress, setGenerationProgress] = useState<GenerationProgress>({
    stage: 'preparing',
    message: 'Menyiapkan materi dan parameter kuis',
  });

  const [evaluationProgress, setEvaluationProgress] = useState<EvaluationProgress>({
    stage: 'preparing',
    message: 'Menyiapkan evaluasi jawaban AI',
    answeredCount: 0,
    totalCount: 0,
  });

  const abortRef = useRef<AbortController | null>(null);
  const materialsRef = useRef<UploadedMaterial[]>(materials);
  materialsRef.current = materials;

  // Persist user config preferences (excluding API key)
  useEffect(() => {
    saveConfigPrefs(config);
  }, [config]);

  // Auto-save active session continuously for refresh resilience
  useEffect(() => {
    if (step === 'generating' || step === 'evaluating') return;
    saveActiveSession({
      version: 1,
      savedAt: Date.now(),
      step,
      topic,
      materialContext,
      quiz,
      answers,
      flaggedIds: Array.from(flaggedIds),
      checkedQuestionIds: Array.from(checkedQuestionIds),
      instantEvaluations,
      currentIndex,
      elapsedSeconds,
      questionElapsedSeconds,
      awaitingEvalRetry,
      pendingEvalTimedOut,
      result,
    });
  }, [
    step,
    topic,
    materialContext,
    quiz,
    answers,
    flaggedIds,
    checkedQuestionIds,
    instantEvaluations,
    currentIndex,
    elapsedSeconds,
    questionElapsedSeconds,
    awaitingEvalRetry,
    pendingEvalTimedOut,
    result,
  ]);

  // Warn user before accidentally closing/refreshing tab while taking a quiz
  useEffect(() => {
    if (step !== 'taking') return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [step]);

  // Clean up abort controllers and any remaining object URLs on unmount
  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      for (const mat of materialsRef.current) {
        if (mat.previewUrl) {
          URL.revokeObjectURL(mat.previewUrl);
        }
      }
    };
  }, []);

  const resetTakingProgress = useCallback(() => {
    setAnswers({});
    setCurrentIndex(0);
    setFlaggedIds(new Set());
    setCheckedQuestionIds(new Set());
    setInstantEvaluations({});
    setElapsedSeconds(0);
    setQuestionElapsedSeconds(0);
    setAwaitingEvalRetry(false);
    setPendingEvalTimedOut(false);
    setGradingSingleQuestionId(null);
  }, []);

  const handleConfigChange = useCallback((patch: Partial<QuizConfig>) => {
    setConfig((prev) => ({ ...prev, ...patch, apiKey: '' }));
  }, []);

  const handleOpenApiBank = useCallback((tab: ApiKeyBankTab = 'keys') => {
    setAiError(null);
    setApiBankInitialTab(tab);
    setApiBankOpen(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleQuickAddApiKey = useCallback(
    (rawKey: string) => {
      const res = apiBank.addKey({
        label: apiBank.snapshot.entries.length === 0 ? 'Key Utama' : `Key #${apiBank.snapshot.entries.length + 1}`,
        apiKey: rawKey,
        tier: 'free',
      });
      return { ok: res.ok, error: res.error };
    },
    [apiBank]
  );

  const handleAddFiles = useCallback(async (files: File[]) => {
    const existingFingerprints = new Set(
      materialsRef.current.map((m) => getFileFingerprint(m.file))
    );
    const uniqueFiles: File[] = [];
    for (const file of files) {
      const fp = getFileFingerprint(file);
      if (existingFingerprints.has(fp)) continue;
      existingFingerprints.add(fp);
      uniqueFiles.push(file);
    }
    if (uniqueFiles.length === 0) return;

    const placeholders: UploadedMaterial[] = uniqueFiles.map((file, idx) => ({
      id: `pending-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
      file,
      name: file.name,
      size: file.size,
      mimeType: file.type || 'application/octet-stream',
      category: 'text',
      isNativeMultimodal: false,
      status: 'processing',
    }));

    setMaterials((prev) => [...prev, ...placeholders]);

    const processed = await Promise.all(uniqueFiles.map((file) => processUploadedFile(file)));

    setMaterials((prev) => {
      const next = [...prev];
      placeholders.forEach((ph, i) => {
        const index = next.findIndex((item) => item.id === ph.id);
        if (index !== -1) {
          next[index] = processed[i];
        }
      });
      return next;
    });
  }, []);

  const handleRemoveMaterial = useCallback((id: string) => {
    setMaterials((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target?.previewUrl) {
        URL.revokeObjectURL(target.previewUrl);
      }
      return prev.filter((item) => item.id !== id);
    });
  }, []);

  const handleClearMaterials = useCallback(() => {
    setMaterials((prev) => {
      prev.forEach((m) => {
        if (m.previewUrl) URL.revokeObjectURL(m.previewUrl);
      });
      return [];
    });
  }, []);

  const handleGenerateQuiz = useCallback(async () => {
    setAiError(null);
    setIsRemedialGeneration(false);
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setGenerationProgress({
      stage: 'preparing',
      message: 'Menyiapkan materi dan parameter kuis',
      detail: 'Mengumpulkan topik, konteks, dan lampiran untuk Gemini AI...',
      generatedQuestionCount: 0,
      targetQuestionCount: config.questionCount,
    });
    setStep('generating');
    window.scrollTo({ top: 0, behavior: 'smooth' });

    try {
      const generated = await generateQuizWithAI({
        topic,
        materialContext,
        materials,
        config,
        onProgress: setGenerationProgress,
        apiKeyExecutor: apiBank.executeWithBank,
        signal: controller.signal,
      });

      setQuiz(generated);
      resetTakingProgress();
      setResult(null);
      setReadyReturnStep('config');
      setStep('ready');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      if (controller.signal.aborted) {
        return;
      }
      const msg =
        err instanceof Error ? err.message : 'Gagal membuat kuis. Silakan coba lagi.';
      setStep('config');
      setAiError({ context: 'generate', message: msg });
    }
  }, [topic, materialContext, materials, config, apiBank.executeWithBank, resetTakingProgress]);

  const handleCancelGeneration = useCallback(() => {
    abortRef.current?.abort();
    setAiError(null);
    setStep(isRemedialGeneration && result ? 'results' : 'config');
  }, [isRemedialGeneration, result]);

  const handleStartPreparedQuiz = useCallback(() => {
    if (!quiz) return;
    resetTakingProgress();
    setResult(null);
    setAiError(null);
    setStep('taking');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [quiz, resetTakingProgress]);

  const handleCancelPreparedQuiz = useCallback(() => {
    setAiError(null);
    resetTakingProgress();
    if (readyReturnStep === 'results' && result) {
      setQuiz(result.quiz);
      setStep('results');
    } else if (
      readyReturnStep === 'config' ||
      topic.trim().length > 0 ||
      materialContext.trim().length > 0 ||
      materials.length > 0
    ) {
      setQuiz(null);
      setStep('config');
    } else {
      setQuiz(null);
      setStep('intake');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [readyReturnStep, result, topic, materialContext, materials.length, resetTakingProgress]);

  const handleAnswerChange = useCallback((questionId: number, value: UserAnswerValue) => {
    setAnswers((prev) => ({ ...prev, [questionId]: value }));
  }, []);

  const handleToggleFlag = useCallback((questionId: number) => {
    setFlaggedIds((prev) => {
      const next = new Set(prev);
      if (next.has(questionId)) next.delete(questionId);
      else next.add(questionId);
      return next;
    });
  }, []);

  const handleMarkChecked = useCallback((questionId: number, evaluation?: QuestionEvaluation) => {
    setCheckedQuestionIds((prev) => {
      const next = new Set(prev);
      next.add(questionId);
      return next;
    });
    if (evaluation) {
      setInstantEvaluations((prev) => ({ ...prev, [questionId]: evaluation }));
    }
  }, []);

  const handleEvaluateSingleWithAi = useCallback(
    async (questionId: number) => {
      if (!quiz) return;
      const question = quiz.questions.find((q) => q.id === questionId);
      const ans = answers[questionId];
      if (!question || typeof ans !== 'string' || !ans.trim()) return;

      setAiError(null);
      setGradingSingleQuestionId(questionId);
      try {
        const ev = await evaluateSingleOpenAnswerWithAI({
          quiz,
          question,
          userAnswer: ans.trim(),
          config,
          apiKeyExecutor: apiBank.executeWithBank,
        });
        setInstantEvaluations((prev) => ({ ...prev, [questionId]: ev }));
      } catch (err) {
        setAiError({
          context: 'evaluate_single',
          questionId,
          message:
            err instanceof Error ? err.message : 'Gagal mengevaluasi soal ini dengan AI.',
        });
      } finally {
        setGradingSingleQuestionId(null);
      }
    },
    [quiz, answers, config, apiBank.executeWithBank]
  );

  const handleSubmitQuiz = useCallback(
    async (submittedElapsedSeconds: number, timedOut: boolean) => {
      if (!quiz) return;
      setAiError(null);
      setElapsedSeconds(submittedElapsedSeconds);

      const needsAiEvaluation = !isDeterministicQuizType(quiz.quizType);

      const answeredCount = quiz.questions.filter((q) =>
        isQuestionAnswered(answers[q.id])
      ).length;

      if (needsAiEvaluation && answeredCount > 0) {
        abortRef.current?.abort();
        const controller = new AbortController();
        abortRef.current = controller;

        setEvaluationProgress({
          stage: 'scanning',
          message: 'Memindai jawaban peserta terhadap rubrik',
          detail: `Menilai ${answeredCount} dari ${quiz.questions.length} pertanyaan dengan AI...`,
          answeredCount,
          totalCount: quiz.questions.length,
        });
        setStep('evaluating');
        window.scrollTo({ top: 0, behavior: 'smooth' });

        try {
          const graded = await gradeQuizSubmission({
            quiz,
            config,
            answers,
            elapsedSeconds: submittedElapsedSeconds,
            timedOut,
            onProgress: setEvaluationProgress,
            apiKeyExecutor: apiBank.executeWithBank,
            signal: controller.signal,
          });
          setAwaitingEvalRetry(false);
          setPendingEvalTimedOut(false);
          setResult(graded);
          setHistoryEntries(recordQuizResultToHistory(graded));
          setStep('results');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        } catch (err) {
          if (controller.signal.aborted) {
            return;
          }
          const msg =
            err instanceof Error
              ? err.message
              : 'Gagal mengevaluasi jawaban dengan AI. Silakan coba kirim ulang.';
          if (timedOut) {
            setAwaitingEvalRetry(true);
            setPendingEvalTimedOut(true);
          }
          setStep('taking');
          setAiError({ context: 'evaluate', message: msg });
        }
      } else {
        const graded = await gradeQuizSubmission({
          quiz,
          config,
          answers,
          elapsedSeconds: submittedElapsedSeconds,
          timedOut,
          apiKeyExecutor: apiBank.executeWithBank,
        });
        setAwaitingEvalRetry(false);
        setPendingEvalTimedOut(false);
        setResult(graded);
        setHistoryEntries(recordQuizResultToHistory(graded));
        setStep('results');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    },
    [quiz, config, answers, apiBank.executeWithBank]
  );

  // Stop / cancel active quiz without recording to history
  const handleAbortQuiz = useCallback(() => {
    abortRef.current?.abort();
    setAiError(null);
    setQuiz(null);
    setResult(null);
    resetTakingProgress();

    const hasSource =
      topic.trim().length > 0 ||
      materialContext.trim().length > 0 ||
      materials.length > 0;
    setStep(hasSource ? 'config' : 'intake');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [resetTakingProgress, topic, materialContext, materials.length]);

  const handleCancelEvaluation = useCallback(() => {
    abortRef.current?.abort();
    setAiError(null);
    setStep('taking');
  }, []);

  const handleRetryEvaluation = useCallback(() => {
    void handleSubmitQuiz(elapsedSeconds, pendingEvalTimedOut);
  }, [handleSubmitQuiz, elapsedSeconds, pendingEvalTimedOut]);

  const startPreparedRetake = useCallback(
    (sourceQuiz: GeneratedQuiz, returnTo?: 'intake' | 'config' | 'results') => {
      const prepared = prepareQuizSession(sourceQuiz, {
        shuffleQuestions: true,
        shuffleOptions: true,
      });
      const fallbackOrigin: 'intake' | 'config' | 'results' =
        returnTo ?? (step === 'results' && result ? 'results' : step === 'config' ? 'config' : 'intake');
      setReadyReturnStep(fallbackOrigin);
      setQuiz(prepared);
      resetTakingProgress();
      setAiError(null);
      setStep('ready');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [resetTakingProgress, step, result]
  );

  const handleRetake = useCallback(() => {
    const source = result?.quiz ?? quiz;
    if (!source) return;
    startPreparedRetake(source, result ? 'results' : undefined);
  }, [result, quiz, startPreparedRetake]);

  const handleDrillWrong = useCallback(
    (targetResult?: QuizResult, returnTo?: 'intake' | 'config' | 'results') => {
      const base = targetResult ?? result;
      if (!base) return;
      const weakIds = new Set(
        base.evaluations
          .filter((ev) => ev.status !== 'correct')
          .map((ev) => ev.questionId)
      );
      const weakQuestions = base.quiz.questions.filter((q) => weakIds.has(q.id));
      if (weakQuestions.length === 0) return;

      const drillQuiz: GeneratedQuiz = {
        ...base.quiz,
        title: `Latihan Soal Salah: ${base.quiz.title}`,
        questions: weakQuestions,
        createdAt: Date.now(),
      };
      startPreparedRetake(drillQuiz, returnTo ?? (result ? 'results' : undefined));
    },
    [result, startPreparedRetake]
  );

  const handleGenerateRemedialAi = useCallback(async () => {
    if (!result || !apiBank.summary.hasUsableKey) return;
    setAiError(null);
    setIsRemedialGeneration(true);
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    const weakCount = result.incorrectCount + result.partialCount + result.unansweredCount;
    const remedialCount = Math.min(15, Math.max(3, weakCount));

    setGenerationProgress({
      stage: 'analyzing',
      message: 'Menganalisis kelemahan & menyusun kuis remedial AI',
      detail: `Menyiapkan ${remedialCount} soal baru yang menargetkan konsep belum tepat...`,
      generatedQuestionCount: 0,
      targetQuestionCount: remedialCount,
    });
    setStep('generating');
    window.scrollTo({ top: 0, behavior: 'smooth' });

    try {
      const generated = await generateRemedialQuizWithAI({
        result,
        config,
        remedialCount,
        onProgress: setGenerationProgress,
        apiKeyExecutor: apiBank.executeWithBank,
        signal: controller.signal,
      });
      setQuiz(generated);
      resetTakingProgress();
      setReadyReturnStep('results');
      setStep('ready');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      if (controller.signal.aborted) {
        return;
      }
      const msg =
        err instanceof Error ? err.message : 'Gagal membuat kuis remedial AI. Silakan coba lagi.';
      setStep('results');
      setAiError({ context: 'remedial', message: msg });
    }
  }, [result, config, apiBank.summary.hasUsableKey, apiBank.executeWithBank, resetTakingProgress]);

  const handleRetryAiError = useCallback(() => {
    if (!aiError) return;
    const current = aiError;
    setAiError(null);
    if (current.context === 'generate') {
      void handleGenerateQuiz();
    } else if (current.context === 'evaluate') {
      handleRetryEvaluation();
    } else if (current.context === 'evaluate_single' && current.questionId !== undefined) {
      void handleEvaluateSingleWithAi(current.questionId);
    } else if (current.context === 'remedial') {
      void handleGenerateRemedialAi();
    } else if (current.context === 'explore') {
      exploreRetryRef.current?.();
    }
  }, [
    aiError,
    handleGenerateQuiz,
    handleRetryEvaluation,
    handleEvaluateSingleWithAi,
    handleGenerateRemedialAi,
  ]);

  const handleOpenExplore = useCallback(() => {
    setAiError(null);
    setApiBankOpen(false);
    setExploreOpen(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleSelectExploreTopic = useCallback(
    (selectedTopic: string, optionalContext?: string) => {
      setTopic(selectedTopic);
      if (optionalContext && optionalContext.trim().length > 0) {
        setMaterialContext((prev) =>
          prev.trim().length > 0
            ? `${prev.trim()}\n\n${optionalContext.trim()}`
            : optionalContext.trim()
        );
      }
      setAiError(null);
      setExploreOpen(false);
      setApiBankOpen(false);
      setStep('intake');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    []
  );

  const handleDismissAiError = useCallback(() => {
    setAiError(null);
  }, []);

  const handleReconfigure = useCallback(() => {
    setAiError(null);
    if (
      result &&
      !topic.trim() &&
      !materialContext.trim() &&
      materials.length === 0
    ) {
      setTopic(result.quiz.title);
      setConfig((prev) => ({
        ...prev,
        ...result.config,
        apiKey: prev.apiKey,
      }));
    }
    setStep('config');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [result, topic, materialContext, materials.length]);

  const handleNewQuiz = useCallback(() => {
    setMaterials((prev) => {
      prev.forEach((m) => {
        if (m.previewUrl) URL.revokeObjectURL(m.previewUrl);
      });
      return [];
    });
    setTopic('');
    setMaterialContext('');
    setConfig((prev) => ({
      ...prev,
      writingStyle: '',
      additionalInstructions: '',
      restrictions: '',
    }));
    setQuiz(null);
    resetTakingProgress();
    setResult(null);
    setAiError(null);
    clearActiveSession();
    setStep('intake');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [resetTakingProgress]);

  const handleResetConfig = useCallback(() => {
    setConfig((prev) => ({
      ...DEFAULT_QUIZ_CONFIG,
      apiKey: prev.apiKey,
      model: prev.model,
      effort: prev.effort,
      sourceStrictness: prev.sourceStrictness,
    }));
  }, []);

  // History modal handlers
  const handleOpenHistoryResult = useCallback((entry: QuizHistoryEntry) => {
    setQuiz(entry.quiz);
    setResult(entry.lastResult);
    setAiError(null);
    setHistoryOpen(false);
    setStep('results');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleRetakeHistoryEntry = useCallback(
    (entry: QuizHistoryEntry) => {
      const origin: 'intake' | 'config' | 'results' =
        step === 'results' ? 'results' : step === 'config' ? 'config' : 'intake';
      setHistoryOpen(false);
      setConfig((prev) => ({
        ...prev,
        ...entry.configSnapshot,
        apiKey: prev.apiKey,
      }));
      startPreparedRetake(entry.quiz, origin);
    },
    [startPreparedRetake, step]
  );

  const handleDrillWrongHistoryEntry = useCallback(
    (entry: QuizHistoryEntry) => {
      const origin: 'intake' | 'config' | 'results' =
        step === 'results' ? 'results' : step === 'config' ? 'config' : 'intake';
      setHistoryOpen(false);
      setConfig((prev) => ({
        ...prev,
        ...entry.configSnapshot,
        apiKey: prev.apiKey,
      }));
      handleDrillWrong(entry.lastResult, origin);
    },
    [handleDrillWrong, step]
  );

  const apiBankBackLabel = exploreOpen
    ? 'Kembali ke Eksplorasi Topik'
    : step === 'config'
      ? 'Kembali ke Konfigurasi'
      : step === 'results'
        ? 'Kembali ke Hasil Kuis'
        : 'Kembali ke Materi';

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative flex min-h-dvh flex-col bg-[var(--bg-canvas)]">
        {/* Subtle Living Ambient Visual Backdrop */}
        <AmbientCanvas
          step={step}
          quizType={config.quizType}
          difficulty={config.difficulty}
          studyMode={config.studyMode}
          resultScoreTone={activeResultScoreTone}
          timerUrgency={takingTimerUrgency}
          overlayView={apiBankOpen ? 'api-bank' : exploreOpen ? 'explore' : null}
        />

        <AppHeader
          step={step}
          theme={theme}
          onToggleTheme={toggleTheme}
          canNavigateBackToIntake={
            apiBankOpen || exploreOpen || step === 'config' || step === 'results'
          }
          onLogoClick={() => {
            setAiError(null);
            setApiBankOpen(false);
            setExploreOpen(false);
            setStep('intake');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          apiBankSummary={apiBank.summary}
          apiBankOpen={apiBankOpen}
          exploreOpen={exploreOpen}
          onOpenApiBank={() => {
            setAiError(null);
            setApiBankInitialTab('keys');
            setApiBankOpen((prev) => !prev);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onPreloadApiBank={() => {
            void loadApiKeyBankPage();
          }}
          historyCount={historyEntries.length}
          onOpenHistory={() => setHistoryOpen(true)}
          onPreloadHistory={() => {
            void loadHistoryModal();
          }}
          timerSlotRef={setHeaderTimerSlot}
        />

        <main className="flex-1">
          <ErrorBoundary onResetSession={handleNewQuiz}>
            <Suspense fallback={<RouteLoadingFallback />}>
              <AnimatePresence mode="wait" custom={stepDirectionRef.current}>
                {apiBankOpen ? (
                  <ApiKeyBankPage
                    key="view-api-key-bank"
                    bank={apiBank}
                    activeModel={config.model}
                    backLabel={apiBankBackLabel}
                    initialTab={apiBankInitialTab}
                    onBack={() => {
                      setApiBankOpen(false);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                  />
                ) : exploreOpen ? (
                  <TopicExplorePage
                    key="view-topic-explore"
                    initialQuery={topic}
                    config={config}
                    onConfigChange={handleConfigChange}
                    apiBankSummary={apiBank.summary}
                    apiKeyExecutor={apiBank.executeWithBank}
                    onOpenApiBank={() => handleOpenApiBank('keys')}
                    onSelectTopic={handleSelectExploreTopic}
                    onExploreError={(message, retryFn) => {
                      exploreRetryRef.current = retryFn;
                      setAiError({ context: 'explore', message });
                    }}
                    onBack={() => {
                      setExploreOpen(false);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                  />
                ) : (
                  <>
                    {step === 'intake' && (
                      <IntakePage
                        key="step-intake"
                        topic={topic}
                        onTopicChange={setTopic}
                        materialContext={materialContext}
                        onMaterialContextChange={setMaterialContext}
                        sourceStrictness={config.sourceStrictness}
                        onSourceStrictnessChange={(sourceStrictness) =>
                          handleConfigChange({ sourceStrictness })
                        }
                        materials={materials}
                        onAddFiles={handleAddFiles}
                        onRemoveMaterial={handleRemoveMaterial}
                        onClearMaterials={handleClearMaterials}
                        onOpenExplore={handleOpenExplore}
                        onPreloadExplore={() => {
                          void loadTopicExplorePage();
                        }}
                        onContinue={() => {
                          setAiError(null);
                          setStep('config');
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                      />
                    )}

                    {step === 'config' && (
                      <ConfigPage
                        key="step-config"
                        topic={topic}
                        materialContext={materialContext}
                        materials={materials}
                        config={config}
                        onConfigChange={handleConfigChange}
                        onResetConfig={handleResetConfig}
                        apiBankSummary={apiBank.summary}
                        onOpenApiBank={handleOpenApiBank}
                        onPreloadApiBank={() => {
                          void loadApiKeyBankPage();
                        }}
                        onQuickAddApiKey={handleQuickAddApiKey}
                        onBack={() => {
                          setAiError(null);
                          setStep('intake');
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        onGenerate={handleGenerateQuiz}
                      />
                    )}

                    {step === 'generating' && (
                      <QuizGenerationLoader
                        key="step-generating"
                        progress={generationProgress}
                        config={config}
                        fileCount={materials.filter((m) => m.status === 'ready').length}
                        isRemedial={isRemedialGeneration}
                        onCancel={handleCancelGeneration}
                      />
                    )}

                    {step === 'ready' && quiz && (
                      <QuizPreparationPage
                        key={`step-ready-${quiz.createdAt}`}
                        quiz={quiz}
                        onStart={handleStartPreparedQuiz}
                        onCancel={handleCancelPreparedQuiz}
                      />
                    )}

                    {step === 'taking' && quiz && (
                      <QuizTakingPage
                        key={`step-taking-${quiz.createdAt}`}
                        quiz={quiz}
                        config={config}
                        answers={answers}
                        currentIndex={currentIndex}
                        onCurrentIndexChange={setCurrentIndex}
                        flaggedIds={flaggedIds}
                        onToggleFlag={handleToggleFlag}
                        checkedQuestionIds={checkedQuestionIds}
                        onMarkChecked={handleMarkChecked}
                        instantEvaluations={instantEvaluations}
                        onEvaluateSingleWithAi={handleEvaluateSingleWithAi}
                        gradingSingleQuestionId={gradingSingleQuestionId}
                        hasUsableApiKey={apiBank.summary.hasUsableKey}
                        initialElapsedSeconds={elapsedSeconds}
                        onElapsedChange={setElapsedSeconds}
                        initialQuestionElapsedSeconds={questionElapsedSeconds}
                        onQuestionElapsedChange={setQuestionElapsedSeconds}
                        awaitingEvalRetry={awaitingEvalRetry}
                        onRetryEvaluation={handleRetryEvaluation}
                        onAnswerChange={handleAnswerChange}
                        onSubmitQuiz={handleSubmitQuiz}
                        onAbortQuiz={handleAbortQuiz}
                        onUrgencyChange={setTakingTimerUrgency}
                        headerTimerSlot={headerTimerSlot}
                      />
                    )}

                    {step === 'evaluating' && (
                      <QuizEvaluationLoader
                        key="step-evaluating"
                        progress={evaluationProgress}
                        config={config}
                        onCancel={handleCancelEvaluation}
                      />
                    )}

                    {step === 'results' && result && (
                      <ResultPage
                        key={`step-results-${result.quiz.createdAt}-${result.completedAt}`}
                        result={result}
                        attempts={findHistoryEntryForResult(historyEntries, result)?.attempts ?? []}
                        canUseRemedialAi={apiBank.summary.hasUsableKey}
                        hasActiveSourceMaterials={
                          topic.trim().length > 0 ||
                          materialContext.trim().length > 0 ||
                          materials.length > 0
                        }
                        onRetake={handleRetake}
                        onDrillWrong={() => handleDrillWrong()}
                        onGenerateRemedialAi={handleGenerateRemedialAi}
                        onReconfigure={handleReconfigure}
                        onNewQuiz={handleNewQuiz}
                      />
                    )}
                  </>
                )}
              </AnimatePresence>
            </Suspense>
          </ErrorBoundary>
        </main>

        {/* Windowed AI Error Feedback Modal (Coba Lagi, Bank API Key & Kembali) */}
        <AiErrorModal
          error={aiError}
          onRetry={handleRetryAiError}
          onBack={handleDismissAiError}
          onOpenApiBank={() => {
            setAiError(null);
            handleOpenApiBank('keys');
          }}
        />

        {/* Local Quiz History Modal */}
        <Suspense fallback={null}>
          <HistoryModal
            open={historyOpen}
            entries={historyEntries}
            onClose={() => setHistoryOpen(false)}
            onOpenResult={(entry) => {
              setApiBankOpen(false);
              setExploreOpen(false);
              handleOpenHistoryResult(entry);
            }}
            onRetakeEntry={(entry) => {
              setApiBankOpen(false);
              setExploreOpen(false);
              handleRetakeHistoryEntry(entry);
            }}
            onDrillWrongEntry={(entry) => {
              setApiBankOpen(false);
              setExploreOpen(false);
              handleDrillWrongHistoryEntry(entry);
            }}
            onDeleteEntry={(id) => setHistoryEntries(deleteQuizHistoryEntry(id))}
            onClearAll={() => setHistoryEntries(clearAllQuizHistory())}
          />
        </Suspense>
      </div>
    </MotionConfig>
  );
}
