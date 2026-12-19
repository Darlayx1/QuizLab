import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ConfigPage } from '../components/config/ConfigPage';
import { IntakePage } from '../components/intake/IntakePage';
import { QuizTakingPage } from '../components/quiz/QuizTakingPage';
import { ResultPage } from '../components/results/ResultPage';
import { DEFAULT_QUIZ_CONFIG } from '../constants/presets';
import { aggregateQuizResult, evaluateObjectiveQuiz } from '../services/gradingService';
import {
  clearAllQuizHistory,
  computeHistoryAnalytics,
  loadQuizHistory,
  recordQuizResultToHistory,
} from '../services/storageService';
import type { GeneratedQuiz, QuizConfig } from '../types/quiz';

const mockQuiz: GeneratedQuiz = {
  title: 'Termodinamika Modern',
  summary: 'Uji pemahaman konsep energi dan entropi.',
  quizType: 'multiple_choice',
  language: 'id',
  createdAt: 1700000000000,
  questions: [
    {
      id: 1,
      question: 'Apa bunyi hukum pertama termodinamika?',
      options: [
        'Energi dapat diciptakan dari ketiadaan',
        'Perubahan energi dalam sama dengan kalor dikurangi usaha',
        'Entropi sistem selalu menurun',
        'Tekanan selalu konstan dalam semua proses',
        'Suhu mutlak dapat mencapai nol sempurna dalam satu langkah',
      ],
      correctOptionIndex: 1,
      hint: 'Ingat prinsip kekekalan energi yang menghubungkan kalor dan usaha.',
      explanation: 'Hukum pertama menyatakan kekekalan energi: $\\Delta U = Q - W$.',
    },
    {
      id: 2,
      question: 'Proses isotermal berlangsung pada kondisi apa?',
      options: [
        'Volume tetap',
        'Tekanan tetap',
        'Suhu tetap',
        'Kalor masuk sama dengan nol',
        'Usaha selalu nol',
      ],
      correctOptionIndex: 2,
      hint: 'Kata "iso" berarti sama dan "termal" merujuk pada temperatur.',
      explanation: 'Isotermal berarti suhu ($T$) tetap konstan selama proses.',
    },
  ],
};

function setViewport(width: number, height: number) {
  Object.defineProperty(window, 'innerWidth', { writable: true, configurable: true, value: width });
  Object.defineProperty(window, 'innerHeight', { writable: true, configurable: true, value: height });
  window.dispatchEvent(new Event('resize'));
}

function renderTaking(overrides: Partial<Parameters<typeof QuizTakingPage>[0]> = {}) {
  return render(
    <QuizTakingPage
      quiz={mockQuiz}
      config={DEFAULT_QUIZ_CONFIG}
      answers={{}}
      currentIndex={0}
      onCurrentIndexChange={vi.fn()}
      flaggedIds={new Set()}
      onToggleFlag={vi.fn()}
      checkedQuestionIds={new Set()}
      onMarkChecked={vi.fn()}
      instantEvaluations={{}}
      initialElapsedSeconds={0}
      onElapsedChange={vi.fn()}
      initialQuestionElapsedSeconds={0}
      onQuestionElapsedChange={vi.fn()}
      onAnswerChange={vi.fn()}
      error={null}
      onDismissError={vi.fn()}
      onSubmitQuiz={vi.fn()}
      {...overrides}
    />
  );
}

describe('IntakePage, ConfigPage, Adaptive QuizTakingPage, ResultPage & History', () => {
  it('shows dynamic source policy selector on IntakePage when materialContext is filled', () => {
    const onSourceStrictnessChange = vi.fn();
    render(
      <IntakePage
        topic="Biologi"
        onTopicChange={vi.fn()}
        materialContext="Fotosintesis terjadi pada kloroplas."
        onMaterialContextChange={vi.fn()}
        sourceStrictness="prioritized"
        onSourceStrictnessChange={onSourceStrictnessChange}
        materials={[]}
        onAddFiles={vi.fn()}
        onRemoveMaterial={vi.fn()}
        onContinue={vi.fn()}
      />
    );

    expect(screen.getByText(/cakupan penggunaan sumber materi/i)).toBeInTheDocument();
    const strictBtn = screen.getByRole('radio', { name: /hanya dari sumber ini/i });
    fireEvent.click(strictBtn);
    expect(onSourceStrictnessChange).toHaveBeenCalledWith('strict_only');
  });

  it('opens compact QuizTypePickerModal with 6 types and exposes per-question duration for Sequential mode', () => {
    const onConfigChange = vi.fn();
    render(
      <ConfigPage
        topic="Algoritma"
        materialContext=""
        materials={[]}
        config={{ ...DEFAULT_QUIZ_CONFIG, navigationMode: 'sequential' }}
        onConfigChange={onConfigChange}
        rememberKey={true}
        onRememberKeyChange={vi.fn()}
        onClearApiKey={vi.fn()}
        error={null}
        onDismissError={vi.fn()}
        onBack={vi.fn()}
        onGenerate={vi.fn()}
      />
    );

    // Compact active card opens modal with all 6 types including Ordering & Matching
    const trigger = screen.getByRole('button', { name: /ubah tipe pertanyaan/i });
    fireEvent.click(trigger);

    expect(screen.getByRole('dialog', { name: /pilih tipe pertanyaan/i })).toBeInTheDocument();
    expect(screen.getByText('Mengurutkan')).toBeInTheDocument();
    expect(screen.getByText('Menjodohkan')).toBeInTheDocument();

    fireEvent.click(screen.getByText('Menjodohkan'));
    expect(onConfigChange).toHaveBeenCalledWith({ quizType: 'matching' });

    // Sequential mode exposes Per Soal duration scope
    expect(screen.getByRole('radio', { name: /per soal/i })).toBeInTheDocument();
  });

  it('renders right sidebar navigation on Desktop (1440x900) and displays all 5 options (A-E)', () => {
    setViewport(1440, 900);
    renderTaking();

    expect(screen.getByRole('complementary', { name: /daftar nomor soal/i })).toBeInTheDocument();
    expect(screen.getAllByRole('radio')).toHaveLength(5);
    expect(screen.getByText('A')).toBeInTheDocument();
    expect(screen.getByText('E')).toBeInTheDocument();
  });

  it('hides right sidebar on Mobile (390x844) and opens Bottom Sheet on access button click', () => {
    setViewport(390, 844);
    renderTaking();

    expect(
      screen.queryByRole('complementary', { name: /daftar nomor soal/i })
    ).not.toBeInTheDocument();

    const triggerBtn = screen.getByRole('button', { name: /buka daftar nomor soal/i });
    fireEvent.click(triggerBtn);

    expect(screen.getByRole('dialog', { name: /daftar nomor soal/i })).toBeInTheDocument();
  });

  it('locks non-current question buttons in Sequential mode', () => {
    setViewport(1440, 900);
    const seqConfig: QuizConfig = { ...DEFAULT_QUIZ_CONFIG, navigationMode: 'sequential' };
    renderTaking({ config: seqConfig, answers: { 1: 1 } });

    const q2Btn = screen.getByRole('button', { name: /^Soal 2$/i });
    expect(q2Btn).toBeDisabled();
    expect(screen.getByRole('button', { name: /kunci & lanjut/i })).toBeInTheDocument();
  });

  it('supports Learning Mode progressive hint and instant answer check', () => {
    setViewport(1440, 900);
    const onMarkChecked = vi.fn();
    renderTaking({
      config: { ...DEFAULT_QUIZ_CONFIG, studyMode: 'learning' },
      answers: { 1: 1 },
      onMarkChecked,
    });

    const hintBtn = screen.getByRole('button', { name: /lihat petunjuk/i });
    fireEvent.click(hintBtn);
    expect(screen.getByText(/kekekalan energi/i)).toBeInTheDocument();

    const checkBtn = screen.getByRole('button', { name: /periksa jawaban/i });
    fireEvent.click(checkBtn);
    expect(onMarkChecked).toHaveBeenCalledWith(
      1,
      expect.objectContaining({ questionId: 1, score: 100, status: 'correct' })
    );
  });

  it('renders Sebagian Tepat category and review preview for Matching partial results', () => {
    const matchingQuiz: GeneratedQuiz = {
      title: 'Biologi Sel',
      summary: 'Padankan organel.',
      quizType: 'matching',
      language: 'id',
      createdAt: 1700000001234,
      questions: [
        {
          id: 1,
          question: 'Pasangkan organel berikut:',
          matchingPairs: [
            { left: 'Mitokondria', right: 'ATP' },
            { left: 'Ribosom', right: 'Protein' },
            { left: 'Kloroplas', right: 'Fotosintesis' },
            { left: 'Vakuola', right: 'Penyimpanan' },
          ],
          explanation: 'Organel bekerja sinergis.',
        },
      ],
    };

    const answers = { 1: { 0: 0, 1: 1, 2: 3, 3: 2 } };
    const evaluations = evaluateObjectiveQuiz(matchingQuiz, answers);
    const result = aggregateQuizResult({
      quiz: matchingQuiz,
      config: { ...DEFAULT_QUIZ_CONFIG, quizType: 'matching' },
      answers,
      evaluations,
      elapsedSeconds: 50,
      timedOut: false,
    });

    render(
      <ResultPage
        result={result}
        onRetake={vi.fn()}
        onDrillWrong={vi.fn()}
        onReconfigure={vi.fn()}
        onNewQuiz={vi.fn()}
      />
    );

    expect(screen.getByText('50')).toBeInTheDocument();
    expect(screen.getAllByText(/sebagian tepat/i).length).toBeGreaterThanOrEqual(2);
    expect(screen.getByRole('button', { name: /ulangi salah/i })).toBeInTheDocument();

    // Verify local history recording & analytics
    clearAllQuizHistory();
    recordQuizResultToHistory(result);
    const entries = loadQuizHistory();
    expect(entries).toHaveLength(1);
    const stats = computeHistoryAnalytics(entries);
    expect(stats.totalQuizzes).toBe(1);
    expect(stats.averageScore).toBe(50);
  });
});
