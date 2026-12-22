import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { AppHeader } from '../components/layout/AppHeader';
import { QuizEvaluationLoader } from '../components/loading/QuizEvaluationLoader';
import { QuizGenerationLoader } from '../components/loading/QuizGenerationLoader';
import { MatchingQuestionInput } from '../components/quiz/MatchingQuestionInput';
import { OrderingQuestionInput } from '../components/quiz/OrderingQuestionInput';
import { QuizPreparationPage } from '../components/quiz/QuizPreparationPage';
import { AmbientCanvas } from '../components/ui/AmbientCanvas';
import { CountUpNumber, OdometerNumber } from '../components/ui/AnimatedNumber';
import { CelebrationCanvas } from '../components/ui/CelebrationCanvas';
import { DEFAULT_QUIZ_CONFIG } from '../constants/presets';
import type { GeneratedQuiz } from '../types/quiz';

describe('QuizLab Living Studio Motion & Visual Primitives', () => {
  it('initializes CountUpNumber from 0 without flashing final value on mount', () => {
    const { container } = render(<CountUpNumber value={95} duration={0.4} />);
    // Initial frame starts at 0 rather than flashing 95 before dropping to 0
    expect(container.textContent).toBe('0');
  });

  it('renders OdometerNumber accurately across digit updates', () => {
    const { container, rerender } = render(<OdometerNumber value={12} />);
    expect(container.textContent).toBe('12');

    rerender(<OdometerNumber value={47} direction={1} />);
    expect(container.textContent).toContain('4');
    expect(container.textContent).toContain('7');
  });

  it('adapts AmbientCanvas mood attributes to resultScoreTone and timerUrgency', () => {
    const { rerender } = render(
      <AmbientCanvas
        step="results"
        quizType="multiple_choice"
        difficulty={5}
        studyMode="exam"
        resultScoreTone="emerald"
      />
    );

    const canvas = screen.getByTestId('ambient-canvas');
    expect(canvas).toHaveAttribute('data-score-tone', 'emerald');
    expect(canvas).toHaveAttribute('data-timer-urgency', 'normal');

    rerender(
      <AmbientCanvas
        step="taking"
        quizType="multiple_choice"
        difficulty={5}
        studyMode="exam"
        timerUrgency="critical"
      />
    );
    expect(screen.getByTestId('ambient-canvas')).toHaveAttribute('data-timer-urgency', 'critical');
  });

  it('renders CelebrationCanvas safely in jsdom and skips when prefers-reduced-motion is active', () => {
    const originalMatchMedia = window.matchMedia;
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      configurable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: query.includes('prefers-reduced-motion'),
        media: query,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        addListener: vi.fn(),
        removeListener: vi.fn(),
      })),
    });

    const { rerender } = render(<CelebrationCanvas active mode="hero" intensity="grand" />);
    expect(screen.queryByTestId('celebration-canvas')).not.toBeInTheDocument();

    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      configurable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: false,
        media: query,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        addListener: vi.fn(),
        removeListener: vi.fn(),
      })),
    });

    rerender(<CelebrationCanvas active={false} mode="hero" />);
    expect(screen.queryByTestId('celebration-canvas')).not.toBeInTheDocument();

    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      configurable: true,
      value: originalMatchMedia,
    });
  });

  it('supports Pairing interactions in MatchingQuestionInput and Reorder controls in OrderingQuestionInput', () => {
    const onMatchChange = vi.fn();
    render(
      <MatchingQuestionInput
        pairs={[
          { left: 'H2O', right: 'Air' },
          { left: 'CO2', right: 'Karbon Dioksida' },
        ]}
        rightOrder={[1, 0]}
        value={{}}
        language="id"
        onChange={onMatchChange}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /H2O/i }));
    fireEvent.click(screen.getByRole('button', { name: /Air/i }));
    expect(onMatchChange).toHaveBeenCalledWith({ 0: 0 });

    const onOrderChange = vi.fn();
    render(
      <OrderingQuestionInput
        items={['Langkah A', 'Langkah B', 'Langkah C']}
        defaultOrder={[2, 0, 1]}
        value={null}
        language="id"
        onChange={onOrderChange}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /geser item 2 ke atas/i }));
    expect(onOrderChange).toHaveBeenCalledWith([0, 2, 1]);
  });

  it('renders upgraded QuizGenerationLoader and QuizEvaluationLoader with 3D stages, dynamic chronometer, and looping phase ticker', () => {
    vi.useFakeTimers();
    try {
      const onCancelGen = vi.fn();
      const { unmount } = render(
        <QuizGenerationLoader
          progress={{
            stage: 'generating',
            message: 'Menyusun pertanyaan',
            detail: 'Streaming soal...',
            generatedQuestionCount: 4,
            targetQuestionCount: 10,
            failoverNotice: 'Beralih otomatis dari Key 1 ke Key 2',
          }}
          config={DEFAULT_QUIZ_CONFIG}
          fileCount={1}
          onCancel={onCancelGen}
        />
      );

      expect(screen.getByTestId('studio-3d-stage-generating')).toBeInTheDocument();
      expect(screen.getByTestId('loading-chronometer')).toBeInTheDocument();
      expect(screen.getByRole('heading', { level: 1, name: /menyusun kuis anda/i })).toBeInTheDocument();
      expect(screen.getByText(/40%/)).toBeInTheDocument();
      expect(screen.getByText(/beralih otomatis dari key 1 ke key 2/i)).toBeInTheDocument();

      // Only one subtle gimmick phase is active at a time (no dominant 4-card phase stack)
      const ticker = screen.getByTestId('loading-phase-ticker');
      const initialPhase = ticker.getAttribute('data-phase-text');
      expect(ticker).toHaveAttribute('data-phase-index', '0');
      expect(initialPhase).toBeTruthy();

      // Advance timers past first interval (2800ms) -> chronometer ticks & phase advances to index 1
      act(() => {
        vi.advanceTimersByTime(3000);
      });
      expect(screen.getByTestId('loading-chronometer')).toHaveAttribute(
        'aria-label',
        expect.stringContaining('03 detik')
      );
      expect(screen.getByTestId('loading-phase-ticker')).toHaveAttribute('data-phase-index', '1');
      expect(screen.getByTestId('loading-phase-ticker').getAttribute('data-phase-text')).not.toBe(
        initialPhase
      );

      // Wrap full loop of 5 phases (4 more intervals = 11200ms -> back to index 0)
      act(() => {
        vi.advanceTimersByTime(11200);
      });
      expect(screen.getByTestId('loading-phase-ticker')).toHaveAttribute('data-phase-index', '0');
      expect(screen.getByTestId('loading-phase-ticker')).toHaveAttribute(
        'data-phase-text',
        initialPhase
      );

      fireEvent.click(screen.getByRole('button', { name: /batalkan/i }));
      expect(onCancelGen).toHaveBeenCalledTimes(1);
      unmount();

      // Evaluation Loader check
      const onCancelEval = vi.fn();
      render(
        <QuizEvaluationLoader
          progress={{
            stage: 'calibrating',
            message: 'Mengkalibrasi rubrik',
            answeredCount: 5,
            totalCount: 5,
          }}
          config={DEFAULT_QUIZ_CONFIG}
          onCancel={onCancelEval}
        />
      );

      expect(screen.getByTestId('studio-3d-stage-evaluating')).toBeInTheDocument();
      expect(screen.getByTestId('loading-chronometer')).toBeInTheDocument();
      expect(
        screen.getByRole('heading', { level: 1, name: /mengevaluasi jawaban anda/i })
      ).toBeInTheDocument();
      expect(screen.getByText('5/5')).toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: /kembali ke kuis/i }));
      expect(onCancelEval).toHaveBeenCalledTimes(1);
    } finally {
      vi.useRealTimers();
    }
  });

  it('renders simple, serene QuizPreparationPage in ID & EN and keeps AppHeader clean on ready step', () => {
    const sampleQuiz: GeneratedQuiz = {
      title: 'Termodinamika Modern',
      summary: 'Uji pemahaman konsep energi, kalor, dan hukum entropi secara terstruktur.',
      quizType: 'multiple_choice',
      language: 'id',
      createdAt: 1700000000000,
      questions: [
        {
          id: 1,
          question: 'Contoh soal',
          options: ['A', 'B', 'C', 'D', 'E'],
          correctOptionIndex: 0,
          explanation: 'Pembahasan.',
        },
      ],
    };

    const onStart = vi.fn();
    const onCancel = vi.fn();

    const { rerender } = render(
      <QuizPreparationPage quiz={sampleQuiz} onStart={onStart} onCancel={onCancel} />
    );

    expect(screen.getByTestId('studio-3d-stage-ready')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Termodinamika Modern' })).toBeInTheDocument();
    expect(
      screen.getByText(/uji pemahaman konsep energi, kalor, dan hukum entropi/i)
    ).toBeInTheDocument();

    // Only two action buttons (Start & Cancel) to keep preparation screen calm and simple
    expect(screen.getAllByRole('button')).toHaveLength(2);

    fireEvent.click(screen.getByRole('button', { name: /mulai kuis/i }));
    expect(onStart).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: /^batal$/i }));
    expect(onCancel).toHaveBeenCalledTimes(1);

    // English + empty summary fallback
    rerender(
      <QuizPreparationPage
        quiz={{ ...sampleQuiz, title: 'Linear Algebra', summary: '', language: 'en' }}
        onStart={onStart}
        onCancel={onCancel}
      />
    );
    expect(screen.getByRole('heading', { level: 1, name: 'Linear Algebra' })).toBeInTheDocument();
    expect(screen.getByText(/your quiz is ready/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /start quiz/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /cancel/i })).toBeInTheDocument();

    // Header stays clean without History or API Bank buttons on ready step
    render(
      <AppHeader
        step="ready"
        theme="light"
        onToggleTheme={vi.fn()}
        historyCount={3}
        onOpenHistory={vi.fn()}
        onOpenApiBank={vi.fn()}
      />
    );
    expect(screen.queryByRole('button', { name: /riwayat kuis/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /bank api key/i })).not.toBeInTheDocument();
  });
});
