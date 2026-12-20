import { describe, expect, it } from 'vitest';
import { DEFAULT_QUIZ_CONFIG } from '../constants/presets';
import {
  aggregateQuizResult,
  evaluateMatchingAnswer,
  evaluateObjectiveQuiz,
  evaluateOrderingAnswer,
  getScorePredicate,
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
