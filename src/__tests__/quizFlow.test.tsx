import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { QuizTakingPage } from '../components/quiz/QuizTakingPage';
import { ResultPage } from '../components/results/ResultPage';
import { DEFAULT_QUIZ_CONFIG } from '../constants/presets';
import { aggregateQuizResult, evaluateObjectiveQuiz } from '../services/gradingService';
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
      explanation: 'Isotermal berarti suhu ($T$) tetap konstan selama proses.',
    },
  ],
};

function setViewport(width: number, height: number) {
  Object.defineProperty(window, 'innerWidth', { writable: true, configurable: true, value: width });
  Object.defineProperty(window, 'innerHeight', { writable: true, configurable: true, value: height });
  window.dispatchEvent(new Event('resize'));
}

describe('Adaptive QuizTakingPage & ResultPage', () => {
  it('renders right sidebar navigation on Desktop (1440x900) and displays all 5 options (A-E)', () => {
    setViewport(1440, 900);
    const onAnswerChange = vi.fn();

    render(
      <QuizTakingPage
        quiz={mockQuiz}
        config={DEFAULT_QUIZ_CONFIG}
        answers={{}}
        onAnswerChange={onAnswerChange}
        error={null}
        onDismissError={vi.fn()}
        onSubmitQuiz={vi.fn()}
      />
    );

    expect(screen.getByRole('complementary', { name: /daftar nomor soal/i })).toBeInTheDocument();
    expect(screen.getAllByRole('radio')).toHaveLength(5);
    expect(screen.getByText('A')).toBeInTheDocument();
    expect(screen.getByText('E')).toBeInTheDocument();
  });

  it('hides right sidebar on Mobile (390x844) and opens Bottom Sheet on access button click', () => {
    setViewport(390, 844);

    render(
      <QuizTakingPage
        quiz={mockQuiz}
        config={DEFAULT_QUIZ_CONFIG}
        answers={{}}
        onAnswerChange={vi.fn()}
        error={null}
        onDismissError={vi.fn()}
        onSubmitQuiz={vi.fn()}
      />
    );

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

    render(
      <QuizTakingPage
        quiz={mockQuiz}
        config={seqConfig}
        answers={{ 1: 1 }}
        onAnswerChange={vi.fn()}
        error={null}
        onDismissError={vi.fn()}
        onSubmitQuiz={vi.fn()}
      />
    );

    const q2Btn = screen.getByRole('button', { name: /^Soal 2$/i });
    expect(q2Btn).toBeDisabled();
    expect(screen.getByRole('button', { name: /kunci & lanjut/i })).toBeInTheDocument();
  });

  it('renders complete ResultPage with final score, 5-option preview, and integrated explanations', () => {
    const answers = { 1: 1, 2: 0 };
    const evaluations = evaluateObjectiveQuiz(mockQuiz, answers);
    const result = aggregateQuizResult({
      quiz: mockQuiz,
      config: DEFAULT_QUIZ_CONFIG,
      answers,
      evaluations,
      elapsedSeconds: 65,
      timedOut: false,
    });

    render(
      <ResultPage
        result={result}
        onRetake={vi.fn()}
        onReconfigure={vi.fn()}
        onNewQuiz={vi.fn()}
      />
    );

    expect(screen.getByText('50')).toBeInTheDocument();
    expect(screen.getByText('Termodinamika Modern')).toBeInTheDocument();
    expect(screen.getAllByText(/pembahasan lengkap/i)).toHaveLength(2);
    expect(screen.getByText(/Isotermal berarti suhu/i)).toBeInTheDocument();
  });
});
