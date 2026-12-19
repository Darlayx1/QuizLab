import { describe, expect, it } from 'vitest';
import { DEFAULT_QUIZ_CONFIG } from '../constants/presets';
import {
  aggregateQuizResult,
  evaluateObjectiveQuiz,
  getScorePredicate,
} from '../services/gradingService';
import type { GeneratedQuiz, QuestionEvaluation, UserAnswerMap } from '../types/quiz';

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
      1: 4, // correct (E)
      2: 3, // incorrect
      3: null, // unanswered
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

  it('aggregates partial credit scores from AI evaluation cleanly', () => {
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
    expect(getScorePredicate(result.finalScore).label).toBe('Sangat Baik');
  });
});
