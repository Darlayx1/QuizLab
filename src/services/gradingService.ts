import { isDeterministicQuizType } from '../constants/presets';
import type {
  AssertionReasonAnswer,
  CategorizationAnswerMap,
  ClozeAnswerMap,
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
import { formatScaleNumber, formatScaleValue } from '../utils/scaleFormat';
import { evaluateOpenAnswersWithAI } from './geminiClient';

export function isAssertionReasonAnswer(
  value: UserAnswerValue
): value is AssertionReasonAnswer {
  return (
    typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value) &&
    'assertionTrue' in value &&
    'reasonTrue' in value &&
    'causalLink' in value
  );
}

export function isMatchingAnswerMap(value: UserAnswerValue): value is MatchingAnswerMap {
  return (
    typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value) &&
    !isAssertionReasonAnswer(value)
  );
}

export function isCategorizationAnswerMap(
  value: UserAnswerValue
): value is CategorizationAnswerMap {
  return isMatchingAnswerMap(value);
}

export function isClozeAnswerMap(value: UserAnswerValue): value is ClozeAnswerMap {
  return isMatchingAnswerMap(value);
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

/**
 * Evaluates a Categorization question with proportional partial credit per item.
 * Unplaced items score 0. Score is capped at 99 unless all items are placed accurately.
 */
export function evaluateCategorizationAnswer(
  question: QuizQuestion,
  userAssignments: CategorizationAnswerMap,
  language: QuizLanguage
): QuestionEvaluation {
  const isIndonesian = language === 'id';
  const items = question.categorizationItems ?? [];
  const total = items.length;
  const answeredCount = items.reduce(
    (acc, _, idx) => (typeof userAssignments[idx] === 'number' ? acc + 1 : acc),
    0
  );

  if (total === 0 || answeredCount === 0) {
    return {
      questionId: question.id,
      score: 0,
      status: 'unanswered',
      feedback: isIndonesian
        ? 'Belum ada item yang dikelompokkan.'
        : 'No items were assigned to any category.',
    };
  }

  let correctItems = 0;
  for (let idx = 0; idx < total; idx++) {
    if (userAssignments[idx] === items[idx].categoryIndex) {
      correctItems += 1;
    }
  }

  let score = Math.round((correctItems / total) * 100);
  if (correctItems === total) {
    score = 100;
  } else if (score === 100) {
    score = 99;
  }

  const status =
    correctItems === total ? 'correct' : correctItems > 0 ? 'partial' : 'incorrect';
  const unplaced = total - answeredCount;

  let feedback: string;
  if (status === 'correct') {
    feedback = isIndonesian
      ? `Seluruh ${total} item berhasil dikelompokkan dengan tepat.`
      : `All ${total} items were categorized accurately.`;
  } else if (status === 'partial') {
    feedback = isIndonesian
      ? `Sebagian tepat: ${correctItems} dari ${total} item berada di kategori yang benar (${score}%)${
          unplaced > 0 ? ` · ${unplaced} item belum ditempatkan` : ''
        }.`
      : `Partially correct: ${correctItems} of ${total} items placed in the right category (${score}%)${
          unplaced > 0 ? ` · ${unplaced} unplaced` : ''
        }.`;
  } else {
    feedback = isIndonesian
      ? `Belum ada item yang berada di kategori tepat (0 dari ${total}).`
      : `None of the placed items matched their correct category (0 of ${total}).`;
  }

  return {
    questionId: question.id,
    score,
    status,
    feedback,
  };
}

/**
 * Evaluates a Tap-to-Fill Cloze question with proportional partial credit per blank.
 * Uses case-insensitive trimmed text comparison so duplicate words across blanks are graded fairly.
 */
export function evaluateClozeAnswer(
  question: QuizQuestion,
  userBlanks: ClozeAnswerMap,
  language: QuizLanguage
): QuestionEvaluation {
  const isIndonesian = language === 'id';
  const blanks = question.clozeBlanks ?? [];
  const bank = question.clozeBank ?? [];
  const total = blanks.length;

  const filledCount = blanks.reduce(
    (acc, _, idx) => (typeof userBlanks[idx] === 'number' ? acc + 1 : acc),
    0
  );

  if (total === 0 || filledCount === 0) {
    return {
      questionId: question.id,
      score: 0,
      status: 'unanswered',
      feedback: isIndonesian
        ? 'Belum ada bagian rumpang yang diisi.'
        : 'No blanks were filled for this question.',
    };
  }

  let correctBlanks = 0;
  for (let i = 0; i < total; i++) {
    const bankIdx = userBlanks[i];
    if (typeof bankIdx !== 'number') continue;
    const chosenText = bank[bankIdx]?.trim().toLowerCase() ?? '';
    const expectedText = blanks[i].trim().toLowerCase();
    if (chosenText.length > 0 && chosenText === expectedText) {
      correctBlanks += 1;
    }
  }

  let score = Math.round((correctBlanks / total) * 100);
  if (correctBlanks === total) {
    score = 100;
  } else if (score === 100) {
    score = 99;
  }

  const status =
    correctBlanks === total ? 'correct' : correctBlanks > 0 ? 'partial' : 'incorrect';
  const emptyCount = total - filledCount;

  let feedback: string;
  if (status === 'correct') {
    feedback = isIndonesian
      ? `Seluruh ${total} rumpang berhasil dilengkapi dengan tepat.`
      : `All ${total} blanks were completed accurately.`;
  } else if (status === 'partial') {
    feedback = isIndonesian
      ? `Sebagian tepat: ${correctBlanks} dari ${total} rumpang benar (${score}%)${
          emptyCount > 0 ? ` · ${emptyCount} rumpang belum diisi` : ''
        }.`
      : `Partially correct: ${correctBlanks} of ${total} blanks filled accurately (${score}%)${
          emptyCount > 0 ? ` · ${emptyCount} unfilled` : ''
        }.`;
  } else {
    feedback = isIndonesian
      ? `Belum ada rumpang yang terisi dengan tepat (0 dari ${total}).`
      : `None of the filled blanks matched the answer key (0 of ${total}).`;
  }

  return {
    questionId: question.id,
    score,
    status,
    feedback,
  };
}

/**
 * Evaluates an Odd One Out question deterministically (binary 100 / 0) and reveals the hidden trait.
 */
export function evaluateOddOneOutAnswer(
  question: QuizQuestion,
  userIndex: number | null,
  language: QuizLanguage
): QuestionEvaluation {
  const isIndonesian = language === 'id';
  if (typeof userIndex !== 'number' || !Number.isInteger(userIndex)) {
    return {
      questionId: question.id,
      score: 0,
      status: 'unanswered',
      feedback: isIndonesian
        ? 'Anda belum memilih item penyusup.'
        : 'You did not select an outlier item.',
    };
  }

  const isCorrect = userIndex === question.oddOneOutIndex;
  const trait = question.oddOneOutSharedTrait?.trim();

  if (isCorrect) {
    return {
      questionId: question.id,
      score: 100,
      status: 'correct',
      feedback: trait
        ? isIndonesian
          ? `Tepat! Pola kelompok lainnya: ${trait}`
          : `Correct! Shared group pattern: ${trait}`
        : isIndonesian
          ? 'Tepat! Anda berhasil menemukan sang penyusup.'
          : 'Correct! You identified the outlier.',
    };
  }

  return {
    questionId: question.id,
    score: 0,
    status: 'incorrect',
    feedback: trait
      ? isIndonesian
        ? `Belum tepat. Pola yang menyatukan kelompok lainnya: ${trait}`
        : `Incorrect. The hidden pattern unifying the group is: ${trait}`
      : isIndonesian
        ? 'Pilihan Anda masih termasuk dalam pola kelompok.'
        : 'Your selection still fits the shared group pattern.',
  };
}

/**
 * Evaluates a Structured Assertion–Reason question using a fair, monotonic 3-component matrix:
 * - Key (T, T): both truths + causal link right -> 100; both truths right, causal wrong -> 65; 1 truth right -> 35; 0 -> 0.
 * - Key non-(T, T): both truths right -> 100; 1 truth right -> 50 (or 35 if user falsely claimed causal link); 0 -> 0.
 */
export function evaluateAssertionReasonAnswer(
  question: QuizQuestion,
  userAnswer: AssertionReasonAnswer | null,
  language: QuizLanguage
): QuestionEvaluation {
  const isIndonesian = language === 'id';

  if (
    !userAnswer ||
    (userAnswer.assertionTrue === null &&
      userAnswer.reasonTrue === null &&
      userAnswer.causalLink === null)
  ) {
    return {
      questionId: question.id,
      score: 0,
      status: 'unanswered',
      feedback: isIndonesian
        ? 'Evaluasi Pernyataan dan Alasan belum diisi.'
        : 'Assertion and Reason evaluation was not submitted.',
    };
  }

  const keyA = Boolean(question.assertionTrue);
  const keyR = Boolean(question.reasonTrue);
  const keyC = keyA && keyR ? Boolean(question.causalLink) : false;

  const userA = userAnswer.assertionTrue;
  const userR = userAnswer.reasonTrue;
  const userC = userA === true && userR === true ? userAnswer.causalLink : false;

  const aRight = userA !== null && userA === keyA;
  const rRight = userR !== null && userR === keyR;
  const truthMatches = (aRight ? 1 : 0) + (rRight ? 1 : 0);

  let score: number;
  let status: 'correct' | 'partial' | 'incorrect';
  let feedback: string;

  if (keyA && keyR) {
    if (truthMatches === 2 && userC !== null && userC === keyC) {
      score = 100;
      status = 'correct';
      feedback = isIndonesian
        ? 'Penilaian Pernyataan, Alasan, dan hubungan sebab–akibat Anda tepat 100%.'
        : 'Your evaluation of Assertion, Reason, and their causal link is 100% accurate.';
    } else if (truthMatches === 2) {
      score = 65;
      status = 'partial';
      feedback = isIndonesian
        ? 'Sebagian tepat: kebenaran Pernyataan dan Alasan sudah benar, tetapi penilaian hubungan sebab–akibatnya belum tepat.'
        : 'Partially correct: both Assertion and Reason truth values are right, but the causal link judgment is off.';
    } else if (truthMatches === 1) {
      score = 35;
      status = 'partial';
      feedback = isIndonesian
        ? `Sebagian tepat: penilaian ${
            aRight ? 'Pernyataan (A)' : 'Alasan (R)'
          } sudah benar, namun klaim lainnya keliru.`
        : `Partially correct: your ${
            aRight ? 'Assertion (A)' : 'Reason (R)'
          } judgment is right, while the other statement is inaccurate.`;
    } else {
      score = 0;
      status = 'incorrect';
      feedback = isIndonesian
        ? 'Penilaian kebenaran Pernyataan dan Alasan belum sesuai dengan kunci.'
        : 'Neither the Assertion nor Reason truth judgment matched the answer key.';
    }
  } else {
    if (truthMatches === 2) {
      score = 100;
      status = 'correct';
      feedback = isIndonesian
        ? 'Penilaian kebenaran Pernyataan dan Alasan Anda tepat 100%.'
        : 'Your truth evaluation of both Assertion and Reason is 100% accurate.';
    } else if (truthMatches === 1) {
      const claimedFalseCausal = userA === true && userR === true && userAnswer.causalLink === true;
      score = claimedFalseCausal ? 35 : 50;
      status = 'partial';
      feedback = isIndonesian
        ? `Sebagian tepat: ${
            aRight ? 'Pernyataan (A)' : 'Alasan (R)'
          } sudah tepat, sedangkan ${
            aRight ? 'Alasan (R)' : 'Pernyataan (A)'
          } keliru${claimedFalseCausal ? ' (hubungan sebab–akibat tidak berlaku)' : ''}.`
        : `Partially correct: ${
            aRight ? 'Assertion (A)' : 'Reason (R)'
          } is right, while ${
            aRight ? 'Reason (R)' : 'Assertion (A)'
          } is off${claimedFalseCausal ? ' (causal link does not apply)' : ''}.`;
    } else {
      score = 0;
      status = 'incorrect';
      feedback = isIndonesian
        ? 'Penilaian kebenaran Pernyataan dan Alasan belum sesuai dengan kunci.'
        : 'Neither the Assertion nor Reason truth judgment matched the answer key.';
    }
  }

  return {
    questionId: question.id,
    score,
    status,
    feedback,
  };
}

/**
 * Evaluates a Numeric Scale Estimation question using a smooth, fair tolerance curve:
 * - |x - target| <= exactTol -> 100 ('correct')
 * - exactTol < |x - target| < maxTol -> smooth linear decay 99..1 ('partial')
 * - |x - target| >= maxTol -> 0 ('incorrect')
 */
export function evaluateScaleEstimationAnswer(
  question: QuizQuestion,
  userValue: number | null,
  language: QuizLanguage
): QuestionEvaluation {
  const isIndonesian = language === 'id';

  if (typeof userValue !== 'number' || !Number.isFinite(userValue)) {
    return {
      questionId: question.id,
      score: 0,
      status: 'unanswered',
      feedback: isIndonesian
        ? 'Estimasi skala belum ditentukan.'
        : 'No scale estimate was submitted.',
    };
  }

  const target = question.scaleCorrectValue ?? 0;
  const step = question.scaleStep ?? 1;
  const unit = question.scaleUnit ?? '';
  const unitPosition = question.scaleUnitPosition ?? 'suffix';
  const exactTol = Math.max(0, question.scaleExactTolerance ?? 0);
  const maxTol = Math.max(exactTol + step, question.scaleMaxTolerance ?? step);

  const diff = Math.abs(userValue - target);
  const eps = 1e-9;

  const formattedUser = formatScaleValue(userValue, { unit, unitPosition, step, language });
  const formattedTarget = formatScaleValue(target, { unit, unitPosition, step, language });
  const formattedDiff = formatScaleNumber(diff, step, language, unit);
  const signedPrefix = userValue > target ? '+' : userValue < target ? '−' : '±';
  const diffDisplay = diff <= eps ? '0' : `${signedPrefix}${formattedDiff}`;

  if (diff <= exactTol + eps) {
    const isBullseye = diff <= eps;
    return {
      questionId: question.id,
      score: 100,
      status: 'correct',
      feedback: isBullseye
        ? isIndonesian
          ? `Tepat sempurna! Estimasi Anda (${formattedUser}) persis sama dengan nilai kunci.`
          : `Bullseye! Your estimate (${formattedUser}) matches the target value exactly.`
        : isIndonesian
          ? `Tepat dalam zona presisi! Estimasi ${formattedUser} hanya berselisih ${diffDisplay} dari nilai kunci ${formattedTarget}.`
          : `Right inside the exact zone! Your estimate (${formattedUser}) is within ${diffDisplay} of ${formattedTarget}.`,
    };
  }

  if (diff < maxTol - eps) {
    const ratio = (diff - exactTol) / Math.max(eps, maxTol - exactTol);
    const score = Math.min(99, Math.max(1, Math.round((1 - ratio) * 100)));
    return {
      questionId: question.id,
      score,
      status: 'partial',
      feedback: isIndonesian
        ? `Cukup dekat! Estimasi ${formattedUser} berselisih ${diffDisplay} dari nilai kunci ${formattedTarget} (skor kedekatan ${score}%).`
        : `Close estimate! ${formattedUser} is off by ${diffDisplay} from ${formattedTarget} (${score}% proximity score).`,
    };
  }

  return {
    questionId: question.id,
    score: 0,
    status: 'incorrect',
    feedback: isIndonesian
      ? `Di luar zona toleransi: estimasi ${formattedUser} berselisih ${diffDisplay} dari nilai kunci ${formattedTarget}.`
      : `Outside tolerance range: ${formattedUser} is off by ${diffDisplay} from target ${formattedTarget}.`,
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

  if (quizType === 'categorization') {
    return evaluateCategorizationAnswer(
      question,
      isCategorizationAnswerMap(userAnswer) ? userAnswer : {},
      language
    );
  }

  if (quizType === 'cloze') {
    return evaluateClozeAnswer(
      question,
      isClozeAnswerMap(userAnswer) ? userAnswer : {},
      language
    );
  }

  if (quizType === 'odd_one_out') {
    return evaluateOddOneOutAnswer(
      question,
      typeof userAnswer === 'number' ? userAnswer : null,
      language
    );
  }

  if (quizType === 'assertion_reason') {
    return evaluateAssertionReasonAnswer(
      question,
      isAssertionReasonAnswer(userAnswer) ? userAnswer : null,
      language
    );
  }

  if (quizType === 'scale_estimation') {
    return evaluateScaleEstimationAnswer(
      question,
      typeof userAnswer === 'number' ? userAnswer : null,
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
  apiKeyExecutor?: import('../types/apiKeyBank').ApiKeyExecutor;
  signal?: AbortSignal;
}): Promise<QuizResult> {
  const {
    quiz,
    config,
    answers,
    elapsedSeconds,
    timedOut,
    onProgress,
    apiKeyExecutor,
    signal,
  } = params;

  // Deterministic instant evaluation: all non-open-ended question types (no AI call)
  if (isDeterministicQuizType(quiz.quizType)) {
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
      apiKeyExecutor,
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

export type ScoreTone = 'emerald' | 'indigo' | 'sky' | 'amber' | 'rose';

export interface ScorePredicate {
  label: string;
  feedback: string;
  tone: ScoreTone;
}

export function getScorePredicate(
  score: number,
  language: QuizLanguage = 'id'
): ScorePredicate {
  const isEn = language === 'en';
  if (score >= 90) {
    return {
      label: isEn ? 'Outstanding' : 'Istimewa',
      feedback: isEn
        ? 'Exceptional mastery with consistent accuracy across almost every item.'
        : 'Penguasaan materi luar biasa dan sangat konsisten di hampir seluruh butir.',
      tone: 'emerald',
    };
  }
  if (score >= 75) {
    return {
      label: isEn ? 'Very Good' : 'Sangat Baik',
      feedback: isEn
        ? 'Strong command of the core concepts; review a few details to reach full mastery.'
        : 'Pemahaman inti sudah kuat; tinjau sedikit catatan untuk mencapai penguasaan penuh.',
      tone: 'indigo',
    };
  }
  if (score >= 60) {
    return {
      label: isEn ? 'Good' : 'Baik',
      feedback: isEn
        ? 'Solid foundation is in place, with a few concepts worth sharpening.'
        : 'Dasar konsep sudah terbentuk, namun beberapa bagian masih perlu dipertajam.',
      tone: 'sky',
    };
  }
  if (score >= 45) {
    return {
      label: isEn ? 'Fair' : 'Cukup',
      feedback: isEn
        ? 'Partial grasp of the material; focus practice on the items that missed the mark.'
        : 'Sebagian konsep telah dipahami; fokuskan latihan pada soal yang belum tepat.',
      tone: 'amber',
    };
  }
  return {
    label: isEn ? 'Needs Practice' : 'Perlu Latihan',
    feedback: isEn
      ? 'Key gaps remain—walk through the explanations and try Remedial AI to build mastery.'
      : 'Masih banyak celah pemahaman—pelajari pembahasan dan coba Remedial AI untuk memperkuat dasar.',
    tone: 'rose',
  };
}

export function getScoreToneBadgeClass(tone: ScoreTone): string {
  switch (tone) {
    case 'emerald':
      return 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300';
    case 'indigo':
      return 'border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300';
    case 'sky':
      return 'border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-500/30 dark:bg-sky-500/15 dark:text-sky-300';
    case 'amber':
      return 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300';
    case 'rose':
      return 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300';
  }
}

export function getScoreToneBarClass(tone: ScoreTone): string {
  switch (tone) {
    case 'emerald':
      return 'bg-emerald-500';
    case 'indigo':
      return 'bg-indigo-500';
    case 'sky':
      return 'bg-sky-500';
    case 'amber':
      return 'bg-amber-500';
    case 'rose':
      return 'bg-rose-500';
  }
}
