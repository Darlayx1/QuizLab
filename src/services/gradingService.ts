import type {
  EvaluationProgress,
  GeneratedQuiz,
  QuestionEvaluation,
  QuizConfig,
  QuizResult,
  UserAnswerMap,
} from '../types/quiz';
import { evaluateOpenAnswersWithAI } from './geminiClient';

export function evaluateObjectiveQuiz(
  quiz: GeneratedQuiz,
  answers: UserAnswerMap
): QuestionEvaluation[] {
  const isIndonesian = quiz.language === 'id';

  return quiz.questions.map((question) => {
    const userAnswer = answers[question.id];

    if (userAnswer === null || userAnswer === undefined || userAnswer === '') {
      return {
        questionId: question.id,
        score: 0,
        status: 'unanswered',
        feedback: isIndonesian
          ? 'Pertanyaan ini tidak dijawab.'
          : 'This question was left unanswered.',
      };
    }

    if (quiz.quizType === 'multiple_choice') {
      const isCorrect = Number(userAnswer) === question.correctOptionIndex;
      return {
        questionId: question.id,
        score: isCorrect ? 100 : 0,
        status: isCorrect ? 'correct' : 'incorrect',
        feedback: isCorrect
          ? isIndonesian
            ? 'Jawaban Anda tepat.'
            : 'Your answer is correct.'
          : isIndonesian
            ? 'Pilihan Anda belum sesuai dengan kunci jawaban.'
            : 'Your selection does not match the correct answer.',
      };
    }

    const isCorrect = Boolean(userAnswer) === Boolean(question.correctBoolean);
    return {
      questionId: question.id,
      score: isCorrect ? 100 : 0,
      status: isCorrect ? 'correct' : 'incorrect',
      feedback: isCorrect
        ? isIndonesian
          ? 'Penilaian Benar/Salah Anda tepat.'
          : 'Your True/False judgment is correct.'
        : isIndonesian
          ? 'Penilaian Benar/Salah Anda kurang tepat.'
          : 'Your True/False judgment is incorrect.',
    };
  });
}

export function aggregateQuizResult(params: {
  quiz: GeneratedQuiz;
  config: QuizConfig;
  answers: UserAnswerMap;
  evaluations: QuestionEvaluation[];
  elapsedSeconds: number;
  timedOut: boolean;
}): QuizResult {
  const { quiz, config, answers, evaluations, elapsedSeconds, timedOut } = params;

  const evalMap = new Map<number, QuestionEvaluation>();
  for (const ev of evaluations) {
    evalMap.set(ev.questionId, ev);
  }

  const orderedEvaluations: QuestionEvaluation[] = quiz.questions.map((q) => {
    const found = evalMap.get(q.id);
    if (found) return found;
    return {
      questionId: q.id,
      score: 0,
      status: 'unanswered',
      feedback:
        quiz.language === 'id'
          ? 'Tidak ada jawaban yang dikirimkan.'
          : 'No answer was submitted.',
    };
  });

  const totalScore = orderedEvaluations.reduce((sum, item) => sum + item.score, 0);
  const rawAverage = orderedEvaluations.length > 0 ? totalScore / orderedEvaluations.length : 0;
  const finalScore = Math.round(rawAverage * 10) / 10;

  let correctCount = 0;
  let partialCount = 0;
  let incorrectCount = 0;
  let unansweredCount = 0;

  for (const ev of orderedEvaluations) {
    if (ev.status === 'correct') correctCount += 1;
    else if (ev.status === 'partial') partialCount += 1;
    else if (ev.status === 'incorrect') incorrectCount += 1;
    else unansweredCount += 1;
  }

  return {
    quiz,
    config,
    answers,
    evaluations: orderedEvaluations,
    finalScore,
    correctCount,
    partialCount,
    incorrectCount,
    unansweredCount,
    elapsedSeconds,
    timedOut,
    completedAt: Date.now(),
  };
}

export async function gradeQuizSubmission(params: {
  quiz: GeneratedQuiz;
  config: QuizConfig;
  answers: UserAnswerMap;
  elapsedSeconds: number;
  timedOut: boolean;
  onProgress?: (progress: EvaluationProgress) => void;
  signal?: AbortSignal;
}): Promise<QuizResult> {
  const { quiz, config, answers, elapsedSeconds, timedOut, onProgress, signal } = params;

  // Multiple Choice & True/False: deterministic instant evaluation
  if (quiz.quizType === 'multiple_choice' || quiz.quizType === 'true_false') {
    const evaluations = evaluateObjectiveQuiz(quiz, answers);
    return aggregateQuizResult({
      quiz,
      config,
      answers,
      evaluations,
      elapsedSeconds,
      timedOut,
    });
  }

  // Short Answer & Essay: AI Evaluation
  const isIndonesian = quiz.language === 'id';
  const unansweredEvaluations: QuestionEvaluation[] = [];
  let hasAnswered = false;

  for (const q of quiz.questions) {
    const val = answers[q.id];
    if (typeof val !== 'string' || val.trim().length === 0) {
      unansweredEvaluations.push({
        questionId: q.id,
        score: 0,
        status: 'unanswered',
        feedback: isIndonesian
          ? 'Pertanyaan ini tidak dijawab.'
          : 'This question was left unanswered.',
      });
    } else {
      hasAnswered = true;
    }
  }

  let aiEvaluations: QuestionEvaluation[] = [];
  if (hasAnswered) {
    aiEvaluations = await evaluateOpenAnswersWithAI({
      quiz,
      answers,
      config,
      onProgress,
      signal,
    });
  }

  const combined = [...unansweredEvaluations, ...aiEvaluations];

  return aggregateQuizResult({
    quiz,
    config,
    answers,
    evaluations: combined,
    elapsedSeconds,
    timedOut,
  });
}

export function getScorePredicate(score: number): {
  label: string;
  tone: 'emerald' | 'indigo' | 'amber' | 'rose';
} {
  if (score >= 90) return { label: 'Istimewa', tone: 'emerald' };
  if (score >= 75) return { label: 'Sangat Baik', tone: 'indigo' };
  if (score >= 60) return { label: 'Baik', tone: 'indigo' };
  if (score >= 45) return { label: 'Cukup', tone: 'amber' };
  return { label: 'Perlu Latihan', tone: 'rose' };
}
