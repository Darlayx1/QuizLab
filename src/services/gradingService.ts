import type {
  EvaluationProgress,
  GeneratedQuiz,
  MatchingAnswerMap,
  QuestionEvaluation,
  QuizConfig,
  QuizLanguage,
  QuizQuestion,
  QuizResult,
  QuizType,
  UserAnswerMap,
  UserAnswerValue,
} from '../types/quiz';
import { evaluateOpenAnswersWithAI } from './geminiClient';

export function isMatchingAnswerMap(value: UserAnswerValue): value is MatchingAnswerMap {
  return (
    typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value)
  );
}

/**
 * Evaluates an Ordering question with proportional partial credit:
 * 50% exact position accuracy + 50% Kendall pairwise relative order accuracy.
 * Status: 100 -> 'correct', 1..99 -> 'partial' (Sebagian Tepat), 0 -> 'incorrect'.
 */
export function evaluateOrderingAnswer(
  question: QuizQuestion,
  userOrder: number[],
  language: QuizLanguage
): QuestionEvaluation {
  const isIndonesian = language === 'id';
  const total = question.orderingItems?.length ?? 0;

  if (total === 0 || userOrder.length !== total) {
    return {
      questionId: question.id,
      score: 0,
      status: 'unanswered',
      feedback: isIndonesian
        ? 'Urutan belum lengkap atau belum disimpan.'
        : 'Sequence was incomplete or not submitted.',
    };
  }

  let exactMatches = 0;
  for (let i = 0; i < total; i++) {
    if (userOrder[i] === i) {
      exactMatches += 1;
    }
  }

  const totalPairs = (total * (total - 1)) / 2;
  let concordantPairs = 0;
  for (let i = 0; i < total; i++) {
    for (let j = i + 1; j < total; j++) {
      if (userOrder[i] < userOrder[j]) {
        concordantPairs += 1;
      }
    }
  }

  const exactRatio = exactMatches / total;
  const pairwiseRatio = totalPairs > 0 ? concordantPairs / totalPairs : exactRatio;

  let score = Math.round((0.5 * exactRatio + 0.5 * pairwiseRatio) * 100);
  if (exactMatches === total) {
    score = 100;
  } else if (score === 100) {
    // Never award 100 unless sequence is completely exact
    score = 99;
  }

  const status = score === 100 ? 'correct' : score > 0 ? 'partial' : 'incorrect';
  const relativePct = Math.round(pairwiseRatio * 100);

  let feedback: string;
  if (status === 'correct') {
    feedback = isIndonesian
      ? `Seluruh ${total} urutan Anda tepat 100%.`
      : `All ${total} items are in the exact right order.`;
  } else if (status === 'partial') {
    feedback = isIndonesian
      ? `Sebagian tepat: ${exactMatches} dari ${total} posisi tepat dengan keselarasan urutan relatif ${relativePct}%.`
      : `Partially correct: ${exactMatches} of ${total} exact positions with ${relativePct}% relative order alignment.`;
  } else {
    feedback = isIndonesian
      ? `Belum ada posisi maupun urutan relatif yang sesuai (${exactMatches}/${total} posisi tepat).`
      : `Order does not match the correct sequence (${exactMatches}/${total} exact positions).`;
  }

  return {
    questionId: question.id,
    score,
    status,
    feedback,
  };
}

/**
 * Evaluates a Matching question with proportional partial credit per matched pair.
 * Status: 100 -> 'correct', 1..99 -> 'partial' (Sebagian Tepat), 0 -> 'incorrect'.
 */
export function evaluateMatchingAnswer(
  question: QuizQuestion,
  userPairs: MatchingAnswerMap,
  language: QuizLanguage
): QuestionEvaluation {
  const isIndonesian = language === 'id';
  const pairs = question.matchingPairs ?? [];
  const total = pairs.length;
  const answeredKeys = Object.keys(userPairs).filter(
    (k) => typeof userPairs[Number(k)] === 'number'
  );

  if (total === 0 || answeredKeys.length === 0) {
    return {
      questionId: question.id,
      score: 0,
      status: 'unanswered',
      feedback: isIndonesian
        ? 'Pertanyaan menjodohkan ini belum dipasangkan.'
        : 'No pairs were matched for this question.',
    };
  }

  let correctPairs = 0;
  for (let leftIdx = 0; leftIdx < total; leftIdx++) {
    if (userPairs[leftIdx] === leftIdx) {
      correctPairs += 1;
    }
  }

  const score = Math.round((correctPairs / total) * 100);
  const status =
    correctPairs === total ? 'correct' : correctPairs > 0 ? 'partial' : 'incorrect';

  let feedback: string;
  if (status === 'correct') {
    feedback = isIndonesian
      ? `Seluruh ${total} pasangan berhasil dijodohkan dengan tepat.`
      : `All ${total} pairs were matched accurately.`;
  } else if (status === 'partial') {
    feedback = isIndonesian
      ? `Sebagian tepat: ${correctPairs} dari ${total} pasangan benar (${score}%).`
      : `Partially correct: ${correctPairs} of ${total} pairs matched accurately (${score}%).`;
  } else {
    feedback = isIndonesian
      ? `Belum ada pasangan yang tepat (0 dari ${total}).`
      : `None of the submitted pairs matched the answer key (0 of ${total}).`;
  }

  return {
    questionId: question.id,
    score,
    status,
    feedback,
  };
}

export function evaluateSingleObjectiveQuestion(
  question: QuizQuestion,
  quizType: QuizType,
  userAnswer: UserAnswerValue,
  language: QuizLanguage
): QuestionEvaluation {
  const isIndonesian = language === 'id';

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

  if (quizType === 'multiple_choice') {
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

  if (quizType === 'true_false') {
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
  }

  if (quizType === 'ordering') {
    return evaluateOrderingAnswer(
      question,
      Array.isArray(userAnswer) ? userAnswer : [],
      language
    );
  }

  if (quizType === 'matching') {
    return evaluateMatchingAnswer(
      question,
      isMatchingAnswerMap(userAnswer) ? userAnswer : {},
      language
    );
  }

  return {
    questionId: question.id,
    score: 0,
    status: 'unanswered',
    feedback: isIndonesian
      ? 'Menunggu evaluasi AI.'
      : 'Awaiting AI evaluation.',
  };
}

export function evaluateObjectiveQuiz(
  quiz: GeneratedQuiz,
  answers: UserAnswerMap
): QuestionEvaluation[] {
  return quiz.questions.map((question) =>
    evaluateSingleObjectiveQuestion(
      question,
      quiz.quizType,
      answers[question.id] ?? null,
      quiz.language
    )
  );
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

  // Deterministic instant evaluation: Multiple Choice, True/False, Ordering, Matching
  if (
    quiz.quizType === 'multiple_choice' ||
    quiz.quizType === 'true_false' ||
    quiz.quizType === 'ordering' ||
    quiz.quizType === 'matching'
  ) {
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

  // Short Answer & Essay: AI Evaluation (standard single request)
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

export function getScorePredicate(
  score: number,
  language: QuizLanguage = 'id'
): {
  label: string;
  tone: 'emerald' | 'indigo' | 'amber' | 'rose';
} {
  const isEn = language === 'en';
  if (score >= 90) return { label: isEn ? 'Outstanding' : 'Istimewa', tone: 'emerald' };
  if (score >= 75) return { label: isEn ? 'Very Good' : 'Sangat Baik', tone: 'indigo' };
  if (score >= 60) return { label: isEn ? 'Good' : 'Baik', tone: 'indigo' };
  if (score >= 45) return { label: isEn ? 'Fair' : 'Cukup', tone: 'amber' };
  return { label: isEn ? 'Needs Practice' : 'Perlu Latihan', tone: 'rose' };
}
