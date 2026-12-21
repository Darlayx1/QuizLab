import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { QuizEvaluationLoader } from '../components/loading/QuizEvaluationLoader';
import { QuizGenerationLoader } from '../components/loading/QuizGenerationLoader';
import { MatchingQuestionInput } from '../components/quiz/MatchingQuestionInput';
import { OrderingQuestionInput } from '../components/quiz/OrderingQuestionInput';
import { AmbientCanvas } from '../components/ui/AmbientCanvas';
import { CountUpNumber, OdometerNumber } from '../components/ui/AnimatedNumber';
import { CelebrationCanvas } from '../components/ui/CelebrationCanvas';
import { DEFAULT_QUIZ_CONFIG } from '../constants/presets';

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

  it('renders QuizGenerationLoader and QuizEvaluationLoader cleanly with pipeline progress', () => {
    render(
      <QuizGenerationLoader
        progress={{
          stage: 'generating',
          message: 'Menyusun pertanyaan',
          detail: 'Streaming soal...',
          generatedQuestionCount: 4,
          targetQuestionCount: 10,
        }}
        config={DEFAULT_QUIZ_CONFIG}
        fileCount={1}
        onCancel={vi.fn()}
      />
    );
    expect(screen.getByText('Menyusun pertanyaan')).toBeInTheDocument();
    expect(screen.getByText(/40%/)).toBeInTheDocument();

    render(
      <QuizEvaluationLoader
        progress={{
          stage: 'calibrating',
          message: 'Mengkalibrasi rubrik',
          answeredCount: 5,
          totalCount: 5,
        }}
        config={DEFAULT_QUIZ_CONFIG}
        onCancel={vi.fn()}
      />
    );
    expect(screen.getByText('Mengkalibrasi rubrik')).toBeInTheDocument();
  });
});
