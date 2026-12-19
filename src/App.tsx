import { AnimatePresence } from 'framer-motion';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ConfigPage } from './components/config/ConfigPage';
import { IntakePage } from './components/intake/IntakePage';
import { AppHeader } from './components/layout/AppHeader';
import { QuizEvaluationLoader } from './components/loading/QuizEvaluationLoader';
import { QuizGenerationLoader } from './components/loading/QuizGenerationLoader';
import { QuizTakingPage } from './components/quiz/QuizTakingPage';
import { ResultPage } from './components/results/ResultPage';
import { DEFAULT_QUIZ_CONFIG } from './constants/presets';
import { useLocalApiKey } from './hooks/useLocalApiKey';
import { useTheme } from './hooks/useTheme';
import { processUploadedFile } from './services/fileProcessor';
import { generateQuizWithAI } from './services/geminiClient';
import { gradeQuizSubmission } from './services/gradingService';
import type {
  AppStep,
  EvaluationProgress,
  GeneratedQuiz,
  GenerationProgress,
  QuizConfig,
  QuizResult,
  UploadedMaterial,
  UserAnswerMap,
  UserAnswerValue,
} from './types/quiz';

export default function App() {
  const { theme, toggleTheme } = useTheme();
  const { apiKey, rememberKey, setRememberKey, updateKey, clearKey } = useLocalApiKey();

  const [step, setStep] = useState<AppStep>('intake');
  const [topic, setTopic] = useState('');
  const [materials, setMaterials] = useState<UploadedMaterial[]>([]);
  const [config, setConfig] = useState<QuizConfig>(() => ({
    ...DEFAULT_QUIZ_CONFIG,
    apiKey,
  }));

  const [quiz, setQuiz] = useState<GeneratedQuiz | null>(null);
  const [answers, setAnswers] = useState<UserAnswerMap>({});
  const [result, setResult] = useState<QuizResult | null>(null);
  const [error, setError] = useState<string | null>(null);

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

  // Sync persisted API key on initial mount
  useEffect(() => {
    if (apiKey && !config.apiKey) {
      setConfig((prev) => ({ ...prev, apiKey }));
    }
  }, [apiKey, config.apiKey]);

  // Clean up object URLs on unmount
  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const handleConfigChange = useCallback(
    (patch: Partial<QuizConfig>) => {
      if (typeof patch.apiKey === 'string') {
        updateKey(patch.apiKey);
      }
      setConfig((prev) => ({ ...prev, ...patch }));
    },
    [updateKey]
  );

  const handleClearApiKey = useCallback(() => {
    clearKey();
    setConfig((prev) => ({ ...prev, apiKey: '' }));
  }, [clearKey]);

  const handleAddFiles = useCallback(async (files: File[]) => {
    const placeholders: UploadedMaterial[] = files.map((file, idx) => ({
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

    const processed = await Promise.all(files.map((file) => processUploadedFile(file)));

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

  const handleGenerateQuiz = useCallback(async () => {
    setError(null);
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setGenerationProgress({
      stage: 'preparing',
      message: 'Menyiapkan materi dan parameter kuis',
      detail: 'Mengumpulkan topik dan lampiran untuk dikirim ke Gemini AI...',
    });
    setStep('generating');
    window.scrollTo({ top: 0, behavior: 'smooth' });

    try {
      const generated = await generateQuizWithAI({
        topic,
        materials,
        config,
        onProgress: setGenerationProgress,
        signal: controller.signal,
      });

      setQuiz(generated);
      setAnswers({});
      setResult(null);
      setStep('taking');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Gagal membuat kuis. Silakan coba lagi.';
      setError(msg);
      setStep('config');
    }
  }, [topic, materials, config]);

  const handleCancelGeneration = useCallback(() => {
    abortRef.current?.abort();
    setStep('config');
  }, []);

  const handleAnswerChange = useCallback((questionId: number, value: UserAnswerValue) => {
    setAnswers((prev) => ({ ...prev, [questionId]: value }));
  }, []);

  const handleSubmitQuiz = useCallback(
    async (elapsedSeconds: number, timedOut: boolean) => {
      if (!quiz) return;
      setError(null);

      const needsAiEvaluation =
        quiz.quizType === 'short_answer' || quiz.quizType === 'essay';

      const answeredCount = quiz.questions.filter((q) => {
        const val = answers[q.id];
        return typeof val === 'string' ? val.trim().length > 0 : val !== null && val !== undefined;
      }).length;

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
            elapsedSeconds,
            timedOut,
            onProgress: setEvaluationProgress,
            signal: controller.signal,
          });
          setResult(graded);
          setStep('results');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        } catch (err) {
          const msg =
            err instanceof Error
              ? err.message
              : 'Gagal mengevaluasi jawaban dengan AI. Silakan coba kirim ulang.';
          setError(msg);
          setStep('taking');
        }
      } else {
        const graded = await gradeQuizSubmission({
          quiz,
          config,
          answers,
          elapsedSeconds,
          timedOut,
        });
        setResult(graded);
        setStep('results');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    },
    [quiz, config, answers]
  );

  const handleCancelEvaluation = useCallback(() => {
    abortRef.current?.abort();
    setStep('taking');
  }, []);

  const handleRetake = useCallback(() => {
    setAnswers({});
    setResult(null);
    setError(null);
    setStep('taking');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleReconfigure = useCallback(() => {
    setError(null);
    setStep('config');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleNewQuiz = useCallback(() => {
    setMaterials((prev) => {
      prev.forEach((m) => {
        if (m.previewUrl) URL.revokeObjectURL(m.previewUrl);
      });
      return [];
    });
    setTopic('');
    setQuiz(null);
    setAnswers({});
    setResult(null);
    setError(null);
    setStep('intake');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  return (
    <div className="studio-backdrop min-h-dvh flex flex-col">
      <AppHeader
        step={step}
        theme={theme}
        onToggleTheme={toggleTheme}
        canNavigateBackToIntake={step === 'config' || step === 'results'}
        onLogoClick={() => setStep('intake')}
      />

      <main className="flex-1">
        <AnimatePresence mode="wait">
          {step === 'intake' && (
            <IntakePage
              key="step-intake"
              topic={topic}
              onTopicChange={setTopic}
              materials={materials}
              onAddFiles={handleAddFiles}
              onRemoveMaterial={handleRemoveMaterial}
              onContinue={() => {
                setError(null);
                setStep('config');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />
          )}

          {step === 'config' && (
            <ConfigPage
              key="step-config"
              topic={topic}
              materials={materials}
              config={config}
              onConfigChange={handleConfigChange}
              rememberKey={rememberKey}
              onRememberKeyChange={setRememberKey}
              onClearApiKey={handleClearApiKey}
              error={error}
              onDismissError={() => setError(null)}
              onBack={() => {
                setError(null);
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
              onCancel={handleCancelGeneration}
            />
          )}

          {step === 'taking' && quiz && (
            <QuizTakingPage
              key={`step-taking-${quiz.createdAt}`}
              quiz={quiz}
              config={config}
              answers={answers}
              onAnswerChange={handleAnswerChange}
              error={error}
              onDismissError={() => setError(null)}
              onSubmitQuiz={handleSubmitQuiz}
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
              key="step-results"
              result={result}
              onRetake={handleRetake}
              onReconfigure={handleReconfigure}
              onNewQuiz={handleNewQuiz}
            />
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
