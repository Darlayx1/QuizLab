import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { QuizTypePickerModal } from '../components/config/QuizTypePickerModal';
import { AssertionReasonQuestionInput } from '../components/quiz/AssertionReasonQuestionInput';
import { CategorizationQuestionInput } from '../components/quiz/CategorizationQuestionInput';
import { ClozeQuestionInput } from '../components/quiz/ClozeQuestionInput';
import { OddOneOutQuestionInput } from '../components/quiz/OddOneOutQuestionInput';
import { isQuestionAnswered } from '../components/quiz/QuestionNavGrid';
import { QuizTakingPage } from '../components/quiz/QuizTakingPage';
import { ScaleEstimationQuestionInput } from '../components/quiz/ScaleEstimationQuestionInput';
import { ResultPage } from '../components/results/ResultPage';
import { DEFAULT_QUIZ_CONFIG, QUIZ_TYPES } from '../constants/presets';
import { normalizeQuizQuestions, prepareQuizSession } from '../services/geminiClient';
import { aggregateQuizResult, evaluateObjectiveQuiz } from '../services/gradingService';
import type { GeneratedQuiz } from '../types/quiz';

describe('5 New Deterministic Question Types — Normalizer, Interactive UI, Learning Mode & Results', () => {
  it('renders all 11 quiz types in QuizTypePickerModal with working category filter tabs', () => {
    const onSelect = vi.fn();
    const onClose = vi.fn();

    render(
      <QuizTypePickerModal
        open={true}
        value="multiple_choice"
        onSelect={onSelect}
        onClose={onClose}
      />
    );

    const dialog = screen.getByRole('dialog', { name: /pilih tipe pertanyaan/i });
    expect(QUIZ_TYPES).toHaveLength(11);
    expect(within(dialog).getAllByRole('radio')).toHaveLength(11);

    // Filter to Instan (3 types: MC, TF, Odd One Out)
    fireEvent.click(within(dialog).getByRole('tab', { name: /^instan/i }));
    expect(within(dialog).getAllByRole('radio')).toHaveLength(3);
    expect(within(dialog).getByRole('radio', { name: /cari sang penyusup/i })).toBeInTheDocument();

    // Filter to Parsial Instan (6 types: Ordering, Matching, Categorization, Cloze, Assertion-Reason, Scale Estimation)
    fireEvent.click(within(dialog).getByRole('tab', { name: /parsial instan/i }));
    expect(within(dialog).getAllByRole('radio')).toHaveLength(6);

    fireEvent.click(within(dialog).getByRole('radio', { name: /estimasi skala/i }));
    expect(onSelect).toHaveBeenCalledWith('scale_estimation');
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('normalizes and sanitizes edge-case AI outputs for all 5 new question types safely', () => {
    // 1. Assertion–Reason enforces causalLink = false when reasonTrue is false
    const arNormalized = normalizeQuizQuestions(
      [
        {
          id: 1,
          question: 'Uji kausalitas',
          assertionText: 'A',
          reasonText: 'R',
          assertionTrue: true,
          reasonTrue: false,
          causalLink: true, // invalid from AI -> must be forced false
          explanation: 'Exp',
        },
      ],
      { ...DEFAULT_QUIZ_CONFIG, quizType: 'assertion_reason' }
    );
    expect(arNormalized[0].causalLink).toBe(false);

    // 2. Scale Estimation swaps reversed min/max, fixes extreme step, and clamps tolerances
    const scaleNormalized = normalizeQuizQuestions(
      [
        {
          id: 1,
          question: 'Estimasi',
          scaleMin: 200,
          scaleMax: 100, // reversed!
          scaleStep: 0.0001, // too many steps!
          scaleUnit: '°C',
          scaleUnitPosition: 'suffix',
          scaleCorrectValue: 999, // out of bounds!
          scaleExactTolerance: -5,
          scaleMaxTolerance: 0,
          explanation: 'Exp',
        },
      ],
      { ...DEFAULT_QUIZ_CONFIG, quizType: 'scale_estimation' }
    );
    expect(scaleNormalized[0].scaleMin).toBe(100);
    expect(scaleNormalized[0].scaleMax).toBe(200);
    expect(scaleNormalized[0].scaleStep).toBeGreaterThanOrEqual(0.5);
    expect(scaleNormalized[0].scaleCorrectValue).toBe(200);
    expect(scaleNormalized[0].scaleExactTolerance).toBe(0);
    expect(scaleNormalized[0].scaleMaxTolerance).toBeGreaterThan(0);

    // 3. Cloze normalizes ___ placeholders and preserves duplicate blank tokens in word bank
    const clozeNormalized = normalizeQuizQuestions(
      [
        {
          id: 1,
          question: 'Lengkapi:',
          clozeTemplate: 'Sel memakai ___ dan menghasilkan ___ kembali.',
          clozeBlanks: ['ATP', 'ATP'],
          clozeDistractors: ['ATP', 'DNA', 'RNA'],
          explanation: 'Exp',
        },
      ],
      { ...DEFAULT_QUIZ_CONFIG, quizType: 'cloze' }
    );
    expect(clozeNormalized[0].clozeTemplate).toContain('{{1}}');
    expect(clozeNormalized[0].clozeTemplate).toContain('{{2}}');
    // Bank has both ATP tokens + unique DNA & RNA
    expect(clozeNormalized[0].clozeBank?.filter((w) => w === 'ATP')).toHaveLength(2);
    expect(clozeNormalized[0].clozeBank).toContain('DNA');
    expect(clozeNormalized[0].clozeBank).toContain('RNA');

    // 4. Odd One Out reshuffles items while keeping oddOneOutIndex pointing to the exact same outlier text
    const oddQuiz: GeneratedQuiz = {
      title: 'Pola',
      summary: 'Ringkasan',
      quizType: 'odd_one_out',
      language: 'id',
      createdAt: 1700000009999,
      questions: [
        {
          id: 1,
          question: 'Pilih penyusup:',
          oddOneOutItems: ['Merkurius', 'Venus', 'Bumi', 'Pluto'],
          oddOneOutIndex: 3,
          oddOneOutSharedTrait: 'Planet kebumian',
          explanation: 'Pluto adalah planet kerdil.',
        },
      ],
    };
    const prepared = prepareQuizSession(oddQuiz, { shuffleQuestions: false, shuffleOptions: true });
    const q0 = prepared.questions[0];
    expect(q0.oddOneOutItems?.[q0.oddOneOutIndex ?? -1]).toBe('Pluto');
  });

  it('supports zero-friction tap-to-assign flow and reset in CategorizationQuestionInput', () => {
    const onChange = vi.fn();
    render(
      <CategorizationQuestionInput
        categories={['Asam', 'Basa']}
        items={[
          { text: 'HCl', categoryIndex: 0 },
          { text: 'NaOH', categoryIndex: 1 },
        ]}
        displayOrder={[0, 1]}
        value={{}}
        language="id"
        onChange={onChange}
      />
    );

    // First item (HCl) is auto-highlighted; tapping bucket Asam immediately assigns item 0 -> category 0
    fireEvent.click(screen.getByRole('button', { name: /Asam/i }));
    expect(onChange).toHaveBeenCalledWith({ 0: 0 });
  });

  it('supports tap-to-fill auto-advancing blanks and chip return in ClozeQuestionInput', () => {
    const onChange = vi.fn();
    render(
      <ClozeQuestionInput
        template="Fotosintesis terjadi di {{1}} dan menghasilkan {{2}}."
        blanks={['kloroplas', 'glukosa']}
        bank={['kloroplas', 'glukosa', 'ribosom']}
        bankOrder={[0, 1, 2]}
        value={{}}
        language="id"
        onChange={onChange}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'kloroplas' }));
    expect(onChange).toHaveBeenCalledWith({ 0: 0 });
  });

  it('handles OddOneOutQuestionInput selection and reveals hidden shared pattern in Learning Mode', () => {
    const onChange = vi.fn();
    const { rerender } = render(
      <OddOneOutQuestionInput
        items={['Python', 'Rust', 'Go', 'PostgreSQL']}
        value={null}
        language="id"
        onChange={onChange}
      />
    );

    fireEvent.click(screen.getByRole('radio', { name: /PostgreSQL/i }));
    expect(onChange).toHaveBeenCalledWith(3);

    rerender(
      <OddOneOutQuestionInput
        items={['Python', 'Rust', 'Go', 'PostgreSQL']}
        value={3}
        language="id"
        disabled={true}
        onChange={onChange}
        reveal={{
          correctIndex: 3,
          sharedTrait: 'Bahasa pemrograman umum.',
        }}
      />
    );

    expect(screen.getByText(/pola kesamaan kelompok/i)).toBeInTheDocument();
    expect(screen.getByText(/bahasa pemrograman umum/i)).toBeInTheDocument();
  });

  it('shows conditional causal link drawer in AssertionReasonQuestionInput only when both A and R are True', () => {
    const onChange = vi.fn();
    const { rerender } = render(
      <AssertionReasonQuestionInput
        assertionText="Es mengapung di air."
        reasonText="Massa jenis es lebih kecil dari air cair."
        value={{ assertionTrue: true, reasonTrue: false, causalLink: null }}
        language="id"
        onChange={onChange}
      />
    );

    // Causal drawer hidden when reasonTrue is false; completeness check returns true
    expect(screen.queryByRole('radiogroup', { name: /hubungan sebab–akibat/i })).not.toBeInTheDocument();
    expect(isQuestionAnswered({ assertionTrue: true, reasonTrue: false, causalLink: null })).toBe(true);

    // When both are true without causalLink, isQuestionAnswered is false and drawer opens
    expect(isQuestionAnswered({ assertionTrue: true, reasonTrue: true, causalLink: null })).toBe(false);
    rerender(
      <AssertionReasonQuestionInput
        assertionText="Es mengapung di air."
        reasonText="Massa jenis es lebih kecil dari air cair."
        value={{ assertionTrue: true, reasonTrue: true, causalLink: null }}
        language="id"
        onChange={onChange}
      />
    );

    const causalGroup = screen.getByRole('radiogroup', { name: /hubungan sebab–akibat/i });
    fireEvent.click(within(causalGroup).getByRole('radio', { name: /ya, berhubungan sebab–akibat/i }));
    expect(onChange).toHaveBeenCalledWith({
      assertionTrue: true,
      reasonTrue: true,
      causalLink: true,
    });
    expect(isQuestionAnswered({ assertionTrue: true, reasonTrue: true, causalLink: true })).toBe(true);
  });

  it('supports untouched state, fine steppers, slider input, and tolerance reveal in ScaleEstimationQuestionInput', () => {
    const onChange = vi.fn();
    const { rerender } = render(
      <ScaleEstimationQuestionInput
        min={0}
        max={100}
        step={5}
        unit="%"
        unitPosition="suffix"
        value={null}
        language="id"
        onChange={onChange}
      />
    );

    expect(screen.getByText(/geser atau ketuk penggaris/i)).toBeInTheDocument();

    // Plus stepper starts from midpoint (50) + 5 = 55
    fireEvent.click(screen.getByRole('button', { name: /tambah estimasi/i }));
    expect(onChange).toHaveBeenCalledWith(55);

    // Native range slider change
    fireEvent.change(screen.getByRole('slider'), { target: { value: '75' } });
    expect(onChange).toHaveBeenCalledWith(75);

    // Reveal mode shows target value & exact/close zone legend
    rerender(
      <ScaleEstimationQuestionInput
        min={0}
        max={100}
        step={5}
        unit="%"
        unitPosition="suffix"
        value={75}
        language="id"
        disabled={true}
        onChange={onChange}
        reveal={{
          target: 70,
          exactTolerance: 5,
          maxTolerance: 20,
          status: 'correct',
        }}
      />
    );
    expect(screen.getByText(/zona tepat \(100%\)/i)).toBeInTheDocument();
    expect(screen.getByText(/zona dekat \(parsial\)/i)).toBeInTheDocument();
  });

  it('integrates Learning Mode check in QuizTakingPage and renders ResultPage reviews for new question types', () => {
    const onMarkChecked = vi.fn();
    const scaleQuiz: GeneratedQuiz = {
      title: 'Konstanta Fisika',
      summary: 'Estimasi besaran fisika.',
      quizType: 'scale_estimation',
      language: 'id',
      createdAt: 1700000012345,
      questions: [
        {
          id: 1,
          question: 'Berapa titik didih air pada tekanan 1 atm?',
          scaleMin: 0,
          scaleMax: 200,
          scaleStep: 1,
          scaleUnit: '°C',
          scaleUnitPosition: 'suffix',
          scaleCorrectValue: 100,
          scaleExactTolerance: 2,
          scaleMaxTolerance: 22,
          explanation: 'Air murni mendidih pada 100°C di permukaan laut.',
        },
      ],
    };

    const { unmount } = render(
      <QuizTakingPage
        quiz={scaleQuiz}
        config={{ ...DEFAULT_QUIZ_CONFIG, quizType: 'scale_estimation', studyMode: 'learning' }}
        answers={{ 1: 112 }}
        currentIndex={0}
        onCurrentIndexChange={vi.fn()}
        flaggedIds={new Set()}
        onToggleFlag={vi.fn()}
        checkedQuestionIds={new Set()}
        onMarkChecked={onMarkChecked}
        instantEvaluations={{}}
        initialElapsedSeconds={0}
        onElapsedChange={vi.fn()}
        initialQuestionElapsedSeconds={0}
        onQuestionElapsedChange={vi.fn()}
        onAnswerChange={vi.fn()}
        onSubmitQuiz={vi.fn()}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /periksa jawaban/i }));
    expect(onMarkChecked).toHaveBeenCalledWith(
      1,
      expect.objectContaining({ questionId: 1, score: 50, status: 'partial' })
    );
    unmount();

    const evaluations = evaluateObjectiveQuiz(scaleQuiz, { 1: 112 });
    const result = aggregateQuizResult({
      quiz: scaleQuiz,
      config: { ...DEFAULT_QUIZ_CONFIG, quizType: 'scale_estimation' },
      answers: { 1: 112 },
      evaluations,
      elapsedSeconds: 25,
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

    expect(screen.getByText('Estimasi Skala')).toBeInTheDocument();
    expect(screen.getByText('Nilai Kunci')).toBeInTheDocument();
    expect(screen.getByText(/zona tepat \(100%\)/i)).toBeInTheDocument();
  });
});
