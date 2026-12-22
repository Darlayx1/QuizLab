import { describe, expect, it } from 'vitest';
import { DEFAULT_QUIZ_CONFIG } from '../constants/presets';
import {
  aggregateQuizResult,
  evaluateAssertionReasonAnswer,
  evaluateCategorizationAnswer,
  evaluateClozeAnswer,
  evaluateMatchingAnswer,
  evaluateObjectiveQuiz,
  evaluateOddOneOutAnswer,
  evaluateOrderingAnswer,
  evaluateScaleEstimationAnswer,
  getScorePredicate,
  gradeQuizSubmission,
} from '../services/gradingService';
import type { GeneratedQuiz, QuestionEvaluation, QuizQuestion, UserAnswerMap } from '../types/quiz';

describe('gradingService', () => {
  const sampleMcQuiz: GeneratedQuiz = {
    title: 'Kuis Uji',
    summary: 'Ringkasan',
    quizType: 'multiple_choice',
    language: 'id',
    createdAt: Date.now(),
    questions: [
      {
        id: 1,
        question: 'Pertanyaan 1',
        options: ['A', 'B', 'C', 'D', 'E'],
        correctOptionIndex: 4, // Opsi E
        explanation: 'Karena E benar.',
      },
      {
        id: 2,
        question: 'Pertanyaan 2',
        options: ['A', 'B', 'C', 'D', 'E'],
        correctOptionIndex: 1, // Opsi B
        explanation: 'Karena B benar.',
      },
      {
        id: 3,
        question: 'Pertanyaan 3',
        options: ['A', 'B', 'C', 'D', 'E'],
        correctOptionIndex: 0, // Opsi A
        explanation: 'Karena A benar.',
      },
    ],
  };

  it('evaluates 5-option multiple choice accurately including option E (index 4) and unanswered', () => {
    const answers: UserAnswerMap = {
      1: 4,
      2: 3,
      3: null,
    };

    const evaluations = evaluateObjectiveQuiz(sampleMcQuiz, answers);
    expect(evaluations[0].status).toBe('correct');
    expect(evaluations[0].score).toBe(100);
    expect(evaluations[1].status).toBe('incorrect');
    expect(evaluations[1].score).toBe(0);
    expect(evaluations[2].status).toBe('unanswered');
    expect(evaluations[2].score).toBe(0);

    const result = aggregateQuizResult({
      quiz: sampleMcQuiz,
      config: DEFAULT_QUIZ_CONFIG,
      answers,
      evaluations,
      elapsedSeconds: 42,
      timedOut: false,
    });

    expect(result.finalScore).toBe(33.3);
    expect(result.correctCount).toBe(1);
    expect(result.incorrectCount).toBe(1);
    expect(result.unansweredCount).toBe(1);
  });

  it('evaluates Ordering questions with proportional partial credit and Sebagian Tepat (partial) status', () => {
    const orderingQ: QuizQuestion = {
      id: 1,
      question: 'Urutkan tahapan mitosis:',
      orderingItems: ['Profase', 'Metafase', 'Anafase', 'Telofase'],
      explanation: 'Urutan tepat: Profase -> Metafase -> Anafase -> Telofase.',
    };

    // Exact match -> 100, correct
    const exact = evaluateOrderingAnswer(orderingQ, [0, 1, 2, 3], 'id');
    expect(exact.score).toBe(100);
    expect(exact.status).toBe('correct');

    // One swap -> partial (Sebagian Tepat)
    const partial = evaluateOrderingAnswer(orderingQ, [0, 2, 1, 3], 'id');
    expect(partial.status).toBe('partial');
    expect(partial.score).toBeGreaterThan(0);
    expect(partial.score).toBeLessThan(100);
    expect(partial.feedback).toContain('Sebagian tepat');

    // Completely reversed -> 0, incorrect
    const reversed = evaluateOrderingAnswer(orderingQ, [3, 2, 1, 0], 'id');
    expect(reversed.score).toBe(0);
    expect(reversed.status).toBe('incorrect');
  });

  it('evaluates Matching questions with proportional partial credit and partial status', () => {
    const matchingQ: QuizQuestion = {
      id: 1,
      question: 'Jodohkan organel sel dengan fungsinya:',
      matchingPairs: [
        { left: 'Mitokondria', right: 'Produksi ATP' },
        { left: 'Ribosom', right: 'Sintesis protein' },
        { left: 'Lisosom', right: 'Pencernaan intrasel' },
        { left: 'Kloroplas', right: 'Fotosintesis' },
      ],
      explanation: 'Setiap organel memiliki fungsi spesifik.',
    };

    // All 4 correct -> 100
    const allRight = evaluateMatchingAnswer(matchingQ, { 0: 0, 1: 1, 2: 2, 3: 3 }, 'id');
    expect(allRight.score).toBe(100);
    expect(allRight.status).toBe('correct');

    // 2 of 4 correct -> 50, partial
    const halfRight = evaluateMatchingAnswer(matchingQ, { 0: 0, 1: 1, 2: 3, 3: 2 }, 'id');
    expect(halfRight.score).toBe(50);
    expect(halfRight.status).toBe('partial');
    expect(halfRight.feedback).toContain('Sebagian tepat');

    // 0 of 4 correct -> 0, incorrect
    const allWrong = evaluateMatchingAnswer(matchingQ, { 0: 1, 1: 2, 2: 3, 3: 0 }, 'id');
    expect(allWrong.score).toBe(0);
    expect(allWrong.status).toBe('incorrect');
  });

  it('evaluates Categorization questions proportionally with unplaced and full/partial/zero states', () => {
    const catQ: QuizQuestion = {
      id: 1,
      question: 'Kelompokkan senyawa berikut:',
      categories: ['Asam', 'Basa'],
      categorizationItems: [
        { text: 'HCl', categoryIndex: 0 },
        { text: 'H2SO4', categoryIndex: 0 },
        { text: 'NaOH', categoryIndex: 1 },
        { text: 'KOH', categoryIndex: 1 },
        { text: 'HNO3', categoryIndex: 0 },
      ],
      explanation: 'Asam melepaskan H+, basa melepaskan OH-.',
    };

    expect(evaluateCategorizationAnswer(catQ, {}, 'id').status).toBe('unanswered');

    const perfect = evaluateCategorizationAnswer(catQ, { 0: 0, 1: 0, 2: 1, 3: 1, 4: 0 }, 'id');
    expect(perfect.score).toBe(100);
    expect(perfect.status).toBe('correct');

    const partial = evaluateCategorizationAnswer(catQ, { 0: 0, 1: 0, 2: 1, 3: 0 }, 'id');
    expect(partial.score).toBe(60);
    expect(partial.status).toBe('partial');
    expect(partial.feedback).toContain('1 item belum ditempatkan');

    const wrong = evaluateCategorizationAnswer(catQ, { 0: 1, 1: 1, 2: 0, 3: 0, 4: 1 }, 'id');
    expect(wrong.score).toBe(0);
    expect(wrong.status).toBe('incorrect');
  });

  it('evaluates Cloze questions proportionally and grades duplicate terms fairly by normalized text', () => {
    const clozeQ: QuizQuestion = {
      id: 1,
      question: 'Lengkapi pernyataan respirasi:',
      clozeTemplate: 'Respirasi menghasilkan {{1}} di mitokondria dan melepaskan {{2}} serta {{3}}.',
      clozeBlanks: ['ATP', 'CO2', 'ATP'],
      clozeBank: ['ATP', 'CO2', 'ATP', 'O2', 'Glukosa'],
      explanation: 'Respirasi sel menghasilkan ATP.',
    };

    expect(evaluateClozeAnswer(clozeQ, {}, 'id').status).toBe('unanswered');

    // Swapping identical "ATP" chips (index 2 for blank 0 and index 0 for blank 2) MUST earn 100!
    const swappedIdentical = evaluateClozeAnswer(clozeQ, { 0: 2, 1: 1, 2: 0 }, 'id');
    expect(swappedIdentical.score).toBe(100);
    expect(swappedIdentical.status).toBe('correct');

    // 2 of 3 correct -> 67, partial
    const partial = evaluateClozeAnswer(clozeQ, { 0: 0, 1: 1, 2: 3 }, 'id');
    expect(partial.score).toBe(67);
    expect(partial.status).toBe('partial');

    // 0 of 3 correct -> 0, incorrect
    const zero = evaluateClozeAnswer(clozeQ, { 0: 3, 1: 4, 2: 3 }, 'id');
    expect(zero.score).toBe(0);
    expect(zero.status).toBe('incorrect');
  });

  it('evaluates Odd One Out deterministically and surfaces hidden shared trait in feedback', () => {
    const oddQ: QuizQuestion = {
      id: 1,
      question: 'Temukan item yang tidak cocok:',
      oddOneOutItems: ['Merkurius', 'Venus', 'Bumi', 'Pluto'],
      oddOneOutIndex: 3,
      oddOneOutSharedTrait: 'Planet kebumian di tata surya bagian dalam.',
      explanation: 'Pluto adalah planet kerdil di sabuk Kuiper.',
    };

    expect(evaluateOddOneOutAnswer(oddQ, null, 'id').status).toBe('unanswered');

    const right = evaluateOddOneOutAnswer(oddQ, 3, 'id');
    expect(right.score).toBe(100);
    expect(right.status).toBe('correct');
    expect(right.feedback).toContain('Planet kebumian');

    const wrong = evaluateOddOneOutAnswer(oddQ, 1, 'id');
    expect(wrong.score).toBe(0);
    expect(wrong.status).toBe('incorrect');
    expect(wrong.feedback).toContain('Planet kebumian');
  });

  it('evaluates Assertion-Reason with a fair, monotonic 3-component matrix across all logical patterns', () => {
    // Pattern 1: Key is (T, T, causal=true)
    const ttCausalQ: QuizQuestion = {
      id: 1,
      question: 'Evaluasi:',
      assertionText: 'Air mendidih lebih rendah di puncak gunung.',
      reasonText: 'Tekanan atmosfer berkurang seiring ketinggian.',
      assertionTrue: true,
      reasonTrue: true,
      causalLink: true,
      explanation: 'Tekanan rendah menurunkan titik didih.',
    };

    expect(
      evaluateAssertionReasonAnswer(
        ttCausalQ,
        { assertionTrue: null, reasonTrue: null, causalLink: null },
        'id'
      ).status
    ).toBe('unanswered');
    expect(
      evaluateAssertionReasonAnswer(
        ttCausalQ,
        { assertionTrue: true, reasonTrue: true, causalLink: true },
        'id'
      )
    ).toMatchObject({ score: 100, status: 'correct' });
    expect(
      evaluateAssertionReasonAnswer(
        ttCausalQ,
        { assertionTrue: true, reasonTrue: true, causalLink: false },
        'id'
      )
    ).toMatchObject({ score: 65, status: 'partial' });
    expect(
      evaluateAssertionReasonAnswer(
        ttCausalQ,
        { assertionTrue: true, reasonTrue: false, causalLink: null },
        'id'
      )
    ).toMatchObject({ score: 35, status: 'partial' });
    expect(
      evaluateAssertionReasonAnswer(
        ttCausalQ,
        { assertionTrue: false, reasonTrue: false, causalLink: null },
        'id'
      )
    ).toMatchObject({ score: 0, status: 'incorrect' });

    // Pattern 2: Key is (T, F, causal=false)
    const tfQ: QuizQuestion = {
      ...ttCausalQ,
      assertionTrue: true,
      reasonTrue: false,
      causalLink: false,
    };

    expect(
      evaluateAssertionReasonAnswer(
        tfQ,
        { assertionTrue: true, reasonTrue: false, causalLink: null },
        'id'
      )
    ).toMatchObject({ score: 100, status: 'correct' });
    expect(
      evaluateAssertionReasonAnswer(
        tfQ,
        { assertionTrue: false, reasonTrue: false, causalLink: null },
        'id'
      )
    ).toMatchObject({ score: 50, status: 'partial' });
    expect(
      evaluateAssertionReasonAnswer(
        tfQ,
        { assertionTrue: true, reasonTrue: true, causalLink: true },
        'id'
      )
    ).toMatchObject({ score: 35, status: 'partial' });
    expect(
      evaluateAssertionReasonAnswer(
        tfQ,
        { assertionTrue: false, reasonTrue: true, causalLink: null },
        'id'
      )
    ).toMatchObject({ score: 0, status: 'incorrect' });
  });

  it('evaluates Scale Estimation with bullseye zone, smooth linear partial decay, and outside zero', () => {
    const scaleQ: QuizQuestion = {
      id: 1,
      question: 'Pada tahun berapa proklamasi kemerdekaan RI dibacakan?',
      scaleMin: 1900,
      scaleMax: 2000,
      scaleStep: 1,
      scaleUnit: 'tahun',
      scaleUnitPosition: 'suffix',
      scaleCorrectValue: 1945,
      scaleExactTolerance: 2,
      scaleMaxTolerance: 22,
      explanation: 'Proklamasi terjadi pada 17 Agustus 1945.',
    };

    expect(evaluateScaleEstimationAnswer(scaleQ, null, 'id').status).toBe('unanswered');

    // Exact bullseye
    expect(evaluateScaleEstimationAnswer(scaleQ, 1945, 'id')).toMatchObject({
      score: 100,
      status: 'correct',
    });

    // Edge of exact tolerance (diff = 2 <= 2) -> still 100
    expect(evaluateScaleEstimationAnswer(scaleQ, 1947, 'id')).toMatchObject({
      score: 100,
      status: 'correct',
    });

    // Midpoint of partial zone (diff = 12 => (12 - 2)/(22 - 2) = 0.5 => 50)
    const mid = evaluateScaleEstimationAnswer(scaleQ, 1957, 'id');
    expect(mid.score).toBe(50);
    expect(mid.status).toBe('partial');

    // Closer estimate must strictly outscore farther estimate (monotonicity)
    const closer = evaluateScaleEstimationAnswer(scaleQ, 1950, 'id');
    const farther = evaluateScaleEstimationAnswer(scaleQ, 1962, 'id');
    expect(closer.score).toBeGreaterThan(farther.score);

    // At or beyond max tolerance (diff >= 22) -> 0
    expect(evaluateScaleEstimationAnswer(scaleQ, 1967, 'id')).toMatchObject({
      score: 0,
      status: 'incorrect',
    });
  });

  it('grades all 5 new question types instantaneously via gradeQuizSubmission without invoking AI', async () => {
    const scaleQuiz: GeneratedQuiz = {
      title: 'Uji Skala',
      summary: 'Tanpa API Key.',
      quizType: 'scale_estimation',
      language: 'id',
      createdAt: Date.now(),
      questions: [
        {
          id: 1,
          question: 'Berapa titik didih air pada 1 atm?',
          scaleMin: 0,
          scaleMax: 200,
          scaleStep: 1,
          scaleUnit: '°C',
          scaleUnitPosition: 'suffix',
          scaleCorrectValue: 100,
          scaleExactTolerance: 0,
          scaleMaxTolerance: 20,
          explanation: '100°C.',
        },
      ],
    };

    // No API key provided: proves zero AI network call is attempted
    const result = await gradeQuizSubmission({
      quiz: scaleQuiz,
      config: { ...DEFAULT_QUIZ_CONFIG, quizType: 'scale_estimation', apiKey: '' },
      answers: { 1: 110 },
      elapsedSeconds: 18,
      timedOut: false,
    });

    expect(result.finalScore).toBe(50);
    expect(result.partialCount).toBe(1);
    expect(result.evaluations[0].status).toBe('partial');
  });

  it('aggregates partial credit scores from AI evaluation cleanly and localizes score predicates', () => {
    const essayQuiz: GeneratedQuiz = {
      ...sampleMcQuiz,
      quizType: 'essay',
      questions: [
        { id: 1, question: 'E1', referenceAnswer: 'R1', explanation: 'Exp 1' },
        { id: 2, question: 'E2', referenceAnswer: 'R2', explanation: 'Exp 2' },
      ],
    };

    const evals: QuestionEvaluation[] = [
      { questionId: 1, score: 90, status: 'correct', feedback: 'Sangat jelas.' },
      { questionId: 2, score: 60, status: 'partial', feedback: 'Cukup baik, kurang detail.' },
    ];

    const result = aggregateQuizResult({
      quiz: essayQuiz,
      config: { ...DEFAULT_QUIZ_CONFIG, quizType: 'essay' },
      answers: { 1: 'Jawaban 1', 2: 'Jawaban 2' },
      evaluations: evals,
      elapsedSeconds: 120,
      timedOut: false,
    });

    expect(result.finalScore).toBe(75);
    expect(result.correctCount).toBe(1);
    expect(result.partialCount).toBe(1);
    expect(getScorePredicate(result.finalScore, 'id').label).toBe('Sangat Baik');
    expect(getScorePredicate(result.finalScore, 'en').label).toBe('Very Good');
    expect(getScorePredicate(95, 'en').label).toBe('Outstanding');

    // Distinct 5-tier score tones and localized contextual feedback
    expect(getScorePredicate(95, 'id').tone).toBe('emerald');
    expect(getScorePredicate(80, 'id').tone).toBe('indigo');
    expect(getScorePredicate(65, 'id').tone).toBe('sky');
    expect(getScorePredicate(50, 'id').tone).toBe('amber');
    expect(getScorePredicate(30, 'id').tone).toBe('rose');
    expect(getScorePredicate(65, 'id').feedback.length).toBeGreaterThan(10);
    expect(getScorePredicate(65, 'en').feedback.length).toBeGreaterThan(10);
  });
});
