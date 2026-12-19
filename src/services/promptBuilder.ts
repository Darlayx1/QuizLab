import { getDifficultyProfile } from '../constants/difficulty';
import type {
  GeneratedQuiz,
  QuizConfig,
  QuizType,
  UploadedMaterial,
  UserAnswerMap,
} from '../types/quiz';

export interface BuiltQuizPrompt {
  systemInstruction: string;
  userPrompt: string;
  responseSchema: Record<string, unknown>;
}

export interface BuiltEvaluationPrompt {
  systemInstruction: string;
  userPrompt: string;
  responseSchema: Record<string, unknown>;
}

function getQuizTypeInstruction(quizType: QuizType): string {
  switch (quizType) {
    case 'multiple_choice':
      return [
        'QUESTION FORMAT: MULTIPLE CHOICE (EXACTLY 5 OPTIONS: A, B, C, D, E).',
        '• Every single question MUST have an `options` array of EXACTLY 5 distinct string options (index 0 to 4).',
        '• Do NOT prefix options with "A.", "B.", etc. — write clean option text directly.',
        '• `correctOptionIndex` MUST be an integer from 0 to 4 indicating the single indisputable correct answer.',
        '• Balance the position of `correctOptionIndex` across 0, 1, 2, 3, and 4 so answers do not cluster on one letter.',
        '• `explanation` MUST clearly explain why the correct option is right AND concisely clarify why the key distractors are incorrect.',
      ].join('\n');

    case 'true_false':
      return [
        'QUESTION FORMAT: TRUE OR FALSE.',
        '• Every question MUST present a clear, decisive declarative statement to be judged as True or False.',
        '• `correctBoolean` MUST be `true` or `false`.',
        '• Mix True and False statements naturally across the quiz.',
        '• `explanation` MUST clearly justify why the statement is true or false, referencing exact facts/concepts.',
      ].join('\n');

    case 'short_answer':
      return [
        'QUESTION FORMAT: SHORT ANSWER (ISIAN SINGKAT).',
        '• Every question MUST elicit a concise, specific, unambiguous answer (a term, value, formula, short phrase, or 1–2 concise sentences).',
        '• `referenceAnswer` MUST provide the crisp ideal answer.',
        '• `gradingRubric` MUST list 2–4 concrete, checkable scoring criteria points (including acceptable synonyms or essential keywords) so an AI grader can score answers fairly from 0 to 100.',
        '• `explanation` MUST provide a clear, complete conceptual breakdown behind the reference answer.',
      ].join('\n');

    case 'essay':
      return [
        'QUESTION FORMAT: ESSAY (ESAI).',
        '• Every question MUST prompt a substantive written response demonstrating understanding, reasoning, or synthesis.',
        '• `referenceAnswer` MUST provide a comprehensive, well-structured model answer.',
        '• `gradingRubric` MUST list 3–5 concrete, weighted/checkable rubric points specifying what an excellent response must cover so an AI grader can evaluate fairly from 0 to 100.',
        '• `explanation` MUST explain the underlying framework, core arguments, and common pitfalls to deepen the learner’s mastery.',
      ].join('\n');
  }
}

export function buildQuizResponseSchema(quizType: QuizType): Record<string, unknown> {
  const baseQuestionProps: Record<string, unknown> = {
    id: { type: 'INTEGER' },
    question: { type: 'STRING' },
    explanation: { type: 'STRING' },
  };

  const requiredQuestionFields = ['id', 'question', 'explanation'];

  if (quizType === 'multiple_choice') {
    baseQuestionProps.options = {
      type: 'ARRAY',
      items: { type: 'STRING' },
      minItems: 5,
      maxItems: 5,
    };
    baseQuestionProps.correctOptionIndex = {
      type: 'INTEGER',
    };
    requiredQuestionFields.push('options', 'correctOptionIndex');
  } else if (quizType === 'true_false') {
    baseQuestionProps.correctBoolean = {
      type: 'BOOLEAN',
    };
    requiredQuestionFields.push('correctBoolean');
  } else {
    baseQuestionProps.referenceAnswer = { type: 'STRING' };
    baseQuestionProps.gradingRubric = {
      type: 'ARRAY',
      items: { type: 'STRING' },
      minItems: 2,
    };
    requiredQuestionFields.push('referenceAnswer', 'gradingRubric');
  }

  return {
    type: 'OBJECT',
    properties: {
      title: { type: 'STRING' },
      summary: { type: 'STRING' },
      questions: {
        type: 'ARRAY',
        items: {
          type: 'OBJECT',
          properties: baseQuestionProps,
          required: requiredQuestionFields,
        },
      },
    },
    required: ['title', 'summary', 'questions'],
  };
}

export function buildQuizGenerationPrompts(
  topic: string,
  materials: UploadedMaterial[],
  config: QuizConfig
): BuiltQuizPrompt {
  const languageDirective =
    config.language === 'id'
      ? 'LANGUAGE: Write ALL titles, summaries, questions, options, reference answers, grading rubrics, and explanations strictly in natural, clear, well-structured Indonesian (Bahasa Indonesia).'
      : 'LANGUAGE: Write ALL titles, summaries, questions, options, reference answers, grading rubrics, and explanations strictly in clear, natural, well-structured English.';

  const systemSections: string[] = [
    'You are QuizLab AI, an elite assessment architect and subject-matter educator.',
    'Your task is to generate a high-quality, factually accurate, well-structured quiz strictly aligned with the user’s provided topic and/or attached multimodal/document materials.',
    'Generate BOTH the quiz questions AND rich, thorough explanations in this single response.',
    'Use clean Markdown when helpful (inline `$...$` or display `$$...$$` LaTeX for math/science formulas, fenced code blocks for programming). Do not add redundant numbering prefixes like "1." inside the `question` field.',
    languageDirective,
    getQuizTypeInstruction(config.quizType),
  ];

  // Difficulty: strictly omitted when null (default: ignored); strongly enforced when set (1-9)
  if (config.difficulty !== null) {
    const profile = getDifficultyProfile(config.difficulty);
    systemSections.push(
      [
        'MANDATORY DIFFICULTY CALIBRATION (STRICTLY ENFORCED — DO NOT DILUTE OR DOWNGRADE):',
        profile.aiDirective,
        'Every single question in the quiz MUST unmistakably embody this exact difficulty tier.',
      ].join('\n')
    );
  }

  // Optional fields: strictly omitted when blank
  const writingStyle = config.writingStyle.trim();
  if (writingStyle.length > 0) {
    systemSections.push(`WRITING STYLE & TONE DIRECTIVE:\nApply this style consistently across questions and explanations: ${writingStyle}`);
  }

  const additionalInstructions = config.additionalInstructions.trim();
  if (additionalInstructions.length > 0) {
    systemSections.push(`ADDITIONAL USER INSTRUCTIONS (MUST FOLLOW):\n${additionalInstructions}`);
  }

  const restrictions = config.restrictions.trim();
  if (restrictions.length > 0) {
    systemSections.push(`PROHIBITIONS & PREVENTIONS (STRICTLY FORBIDDEN — NEVER VIOLATE):\n${restrictions}`);
  }

  const userParts: string[] = [
    `Generate EXACTLY ${config.questionCount} unique, non-repetitive questions.`,
    'Ensure each question tests a distinct concept or angle from the source material and includes a clear, comprehensive `explanation`.',
  ];

  const cleanTopic = topic.trim();
  if (cleanTopic.length > 0) {
    userParts.push(`=== TOPIC / USER INPUT ===\n${cleanTopic}`);
  }

  const extractedDocs = materials.filter((m) => !m.isNativeMultimodal && m.extractedText);
  if (extractedDocs.length > 0) {
    const docsBlock = extractedDocs
      .map((doc) => `--- FILE: ${doc.name} (${doc.category}) ---\n${doc.extractedText}`)
      .join('\n\n');
    userParts.push(`=== EXTRACTED DOCUMENT MATERIALS ===\n${docsBlock}`);
  }

  const nativeFiles = materials.filter((m) => m.isNativeMultimodal);
  if (nativeFiles.length > 0) {
    const names = nativeFiles.map((f) => `${f.name} (${f.mimeType})`).join(', ');
    userParts.push(
      `=== ATTACHED MULTIMODAL MEDIA ===\nAnalyze the attached media files carefully (${names}) and ground questions directly in their visual, audio, video, or PDF contents.`
    );
  }

  if (config.difficulty !== null) {
    const profile = getDifficultyProfile(config.difficulty);
    userParts.push(
      `REMINDER: Strictly enforce Difficulty Level ${profile.level}/9 (${profile.label} — ${profile.tier}) on all ${config.questionCount} questions.`
    );
  }

  return {
    systemInstruction: systemSections.join('\n\n'),
    userPrompt: userParts.join('\n\n'),
    responseSchema: buildQuizResponseSchema(config.quizType),
  };
}

export function buildEvaluationPrompts(
  quiz: GeneratedQuiz,
  answers: UserAnswerMap,
  config: QuizConfig
): BuiltEvaluationPrompt {
  const isIndonesian = config.language === 'id';

  const systemSections: string[] = [
    'You are QuizLab AI Grader, a fair, objective, and insightful academic evaluator.',
    quiz.quizType === 'short_answer'
      ? 'Evaluate each SHORT ANSWER response strictly on conceptual accuracy, recognizing valid synonyms, equivalent phrasings, and numerical/unit equivalences while penalizing factual inaccuracies or missing key elements.'
      : 'Evaluate each ESSAY response holistically and rigorously against the reference answer and grading rubric, awarding proportional partial credit (0 to 100) based on accuracy, completeness, depth of reasoning, and clarity.',
    'Scoring rules per question:',
    '• `score`: integer from 0 to 100.',
    '• `status`: `"correct"` if score >= 80, `"partial"` if score is between 25 and 79, `"incorrect"` if score < 25.',
    '• `feedback`: concise, constructive, specific feedback explaining what the learner got right and what was missing or inaccurate.',
    isIndonesian
      ? 'LANGUAGE: Write ALL `feedback` strictly in natural, encouraging, clear Indonesian (Bahasa Indonesia).'
      : 'LANGUAGE: Write ALL `feedback` strictly in natural, encouraging, clear English.',
  ];

  if (config.difficulty !== null) {
    const profile = getDifficultyProfile(config.difficulty);
    systemSections.push(
      `GRADING RIGOR CONTEXT: The quiz was calibrated at Difficulty Level ${profile.level}/9 (${profile.label}). Match grading precision accordingly.`
    );
  }

  const writingStyle = config.writingStyle.trim();
  if (writingStyle.length > 0) {
    systemSections.push(`FEEDBACK STYLE HINT: Maintain a compatible tone (${writingStyle}) while remaining fair and objective.`);
  }

  const itemsToGrade = quiz.questions
    .filter((q) => {
      const val = answers[q.id];
      return typeof val === 'string' && val.trim().length > 0;
    })
    .map((q) => ({
      questionId: q.id,
      question: q.question,
      referenceAnswer: q.referenceAnswer ?? '',
      gradingRubric: q.gradingRubric ?? [],
      userAnswer: String(answers[q.id] ?? '').trim(),
    }));

  const userPrompt = [
    `Evaluate the following ${itemsToGrade.length} submitted learner responses.`,
    'Return one evaluation entry for EVERY `questionId` listed below without skipping any.',
    JSON.stringify(itemsToGrade, null, 2),
  ].join('\n\n');

  const responseSchema: Record<string, unknown> = {
    type: 'OBJECT',
    properties: {
      evaluations: {
        type: 'ARRAY',
        items: {
          type: 'OBJECT',
          properties: {
            questionId: { type: 'INTEGER' },
            score: { type: 'INTEGER' },
            status: {
              type: 'STRING',
              enum: ['correct', 'partial', 'incorrect'],
            },
            feedback: { type: 'STRING' },
          },
          required: ['questionId', 'score', 'status', 'feedback'],
        },
      },
    },
    required: ['evaluations'],
  };

  return {
    systemInstruction: systemSections.join('\n\n'),
    userPrompt,
    responseSchema,
  };
}
