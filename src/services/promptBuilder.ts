import { getDifficultyProfile } from '../constants/difficulty';
import { EXPLORE_ASPECTS, EXPLORE_DIMENSIONS } from '../constants/exploreAspects';
import type { ExploreDepth, ExploreDimensionId } from '../types/explore';
import type {
  GeneratedQuiz,
  QuizConfig,
  QuizLanguage,
  QuizQuestion,
  QuizResult,
  QuizType,
  SourceStrictness,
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

    case 'ordering':
      return [
        'QUESTION FORMAT: ORDERING / SEQUENCING (MENGURUTKAN).',
        '• Every question MUST ask the learner to arrange 4 to 6 steps, stages, chronological events, algorithmic phases, or priority levels in the exact correct order.',
        '• `orderingItems` MUST be an array of 4 to 6 distinct, concise strings listed in the EXACT CORRECT ORDER from first (index 0) to last.',
        '• Do NOT add numbering prefixes like "1.", "Step 1:" inside `orderingItems` — the app handles shuffling and numbering automatically.',
        '• Ensure the sequence has ONE objectively indisputable ordering with zero ambiguous ties.',
        '• `explanation` MUST explain the causal/logical progression from the first item to the last.',
      ].join('\n');

    case 'matching':
      return [
        'QUESTION FORMAT: MATCHING (MENJODOHKAN).',
        '• Every question MUST present 4 to 5 distinct 1-to-1 pairs (e.g., term ↔ definition, cause ↔ effect, formula ↔ phenomenon, figure ↔ contribution).',
        '• `matchingPairs` MUST be an array of 4 to 5 objects `{ "left": "...", "right": "..." }` where each `left` maps uniquely and unambiguously to its corresponding `right`.',
        '• Do NOT prefix items with "A.", "1.", etc. — the app shuffles the right column automatically.',
        '• Make pairs conceptually cohesive (from the same domain) so matching requires genuine understanding rather than trivial format clues.',
        '• `explanation` MUST concisely verify each correct pair and clarify easily confused pairs.',
      ].join('\n');

    case 'categorization':
      return [
        'QUESTION FORMAT: CATEGORIZATION / SORTING BUCKETS (PENGELOMPOKAN).',
        '• Every question MUST define 2 to 3 mutually exclusive, conceptually clear categories in `categories` (e.g., "Asam" vs "Basa" vs "Netral", "Frontend" vs "Backend" vs "Database").',
        '• `categorizationItems` MUST contain 5 to 8 concise, distinct items, each an object `{ "text": "...", "categoryIndex": <integer 0..categories.length-1> }`.',
        '• EVERY category MUST have at least 1 item assigned to it so no bucket is trivially empty, and every item MUST belong indisputably to ONE single category (zero boundary ambiguity).',
        '• Do NOT embed the category name verbatim inside item texts or prefix items with numbers/letters — the app shuffles items automatically.',
        '• `question` MUST give a crisp instruction naming the classification lens (e.g., "Kelompokkan senyawa berikut berdasarkan sifat keasamannya:").',
        '• `explanation` MUST summarize the distinguishing criteria of each category and clarify the trickiest items.',
      ].join('\n');

    case 'cloze':
      return [
        'QUESTION FORMAT: TAP-TO-FILL CLOZE / FILL IN THE BLANKS (LENGKAPI RUMPANG).',
        '• `question` MUST be a concise 1-sentence framing prompt (e.g., "Lengkapi konsep mekanisme respirasi sel berikut dengan istilah yang paling tepat:").',
        '• `clozeTemplate` MUST be a cohesive 1–3 sentence passage, definition, formula statement, or short code snippet containing EXACTLY 2 to 4 sequential placeholders written literally as `{{1}}`, `{{2}}`, ... (strictly starting at `{{1}}` with no skipped or repeated numbers).',
        '• `clozeBlanks` MUST be an array of length equal to the number of placeholders in `clozeTemplate`, where index `0` is the exact correct term for `{{1}}`, index `1` for `{{2}}`, etc.',
        '• `clozeDistractors` MUST be an array of 2 to 3 plausible, domain-relevant distractor terms of matching grammatical/syntactic form that do NOT duplicate any string in `clozeBlanks`.',
        '• Ensure every blank has ONE objectively best answer in context; avoid ambiguous synonyms between `clozeBlanks` and `clozeDistractors`.',
        '• `explanation` MUST explain why each filled term completes the logic/syntax accurately and why the key distractors do not fit.',
      ].join('\n');

    case 'odd_one_out':
      return [
        'QUESTION FORMAT: ODD ONE OUT / PATTERN DISCOVERY (CARI SANG PENYUSUP).',
        '• Every question MUST present 4 or 5 concise, parallel items in `oddOneOutItems` where ALL items EXCEPT ONE share a clear, objective, non-trivial unifying rule or property.',
        '• `oddOneOutIndex` MUST be an integer `0..oddOneOutItems.length-1` indicating the single indisputable outlier.',
        '• `oddOneOutSharedTrait` MUST state concisely (1 crisp phrase/sentence) the hidden unifying trait shared by all non-outlier items (this is revealed ONLY after checking/review).',
        '• CRITICAL: Do NOT reveal the hidden shared trait or category name inside `question`! Keep `question` inductive (e.g., "Manakah di antara konsep berikut yang tidak termasuk dalam kelompok yang sama?").',
        '• Balance `oddOneOutIndex` across positions and do NOT prefix items with "A.", "1.", etc.',
        '• `explanation` MUST clearly reveal the shared trait binding the majority AND precisely explain why the outlier violates it.',
      ].join('\n');

    case 'assertion_reason':
      return [
        'QUESTION FORMAT: STRUCTURED ASSERTION–REASON (SEBAB–AKIBAT).',
        '• `question` MUST provide a brief framing cue (e.g., "Evaluasi kebenaran pernyataan, alasan, serta hubungan sebab–akibat berikut:").',
        '• `assertionText` MUST be a crisp, decisive declarative claim (Pernyataan / Assertion A).',
        '• `reasonText` MUST be a crisp, decisive declarative claim (Alasan / Reason R).',
        '• `assertionTrue` (boolean) and `reasonTrue` (boolean) MUST accurately evaluate each statement independently.',
        '• `causalLink` (boolean) MUST be `true` ONLY when BOTH `assertionTrue === true` AND `reasonTrue === true` AND `reasonText` directly explains WHY `assertionText` holds. Whenever either statement is `false`, `causalLink` MUST be `false`.',
        '• Across the quiz, vary all 5 logical patterns naturally: (T,T,Causal), (T,T,Non-Causal), (T,F,false), (F,T,false), and (F,F,false) so learners cannot guess a single pattern.',
        '• `explanation` MUST verify Assertion (A), verify Reason (R), and explicitly clarify whether R causes/explains A.',
      ].join('\n');

    case 'scale_estimation':
      return [
        'QUESTION FORMAT: NUMERIC SCALE ESTIMATION (ESTIMASI SKALA).',
        '• Every question MUST ask for a concrete, verifiable quantitative fact, historical year, scientific constant, percentage, temperature, distance, pH, duration, or numeric benchmark grounded in the topic/material.',
        '• `scaleMin` and `scaleMax` MUST define a clean, intuitive numeric range (`scaleMin < scaleMax`) with round bounds that do NOT give away the answer.',
        '• `scaleStep` MUST be a clean positive increment (e.g., 1, 0.5, 0.1, 5, 10, 50) producing roughly 20 to 200 selectable steps across `[scaleMin, scaleMax]`.',
        '• `scaleCorrectValue` MUST lie strictly within `[scaleMin, scaleMax]` and be a multiple of `scaleStep` from `scaleMin`. Vary its relative position across 10%–90% of the range across questions (NEVER always put the answer in the exact middle!).',
        '• `scaleUnit` MUST be a short clear unit string (e.g., `"%"`, `"°C"`, `"tahun"`, `"km"`, `"pH"`, `""` if unitless) and `scaleUnitPosition` MUST be `"prefix"` (e.g., `"$"`, `"Rp"`) or `"suffix"` (most units).',
        '• `scaleExactTolerance` (>= 0) defines the bullseye distance from `scaleCorrectValue` that still earns 100% (e.g., `0` for exact small counts/well-known single integers, or ~2–5% of span for broad estimates).',
        '• `scaleMaxTolerance` (> `scaleExactTolerance`) defines the outer edge of the partial-credit close zone (typically ~12–25% of span, fair and realistic for the domain).',
        '• `explanation` MUST state the exact factual value, briefly give intuitive anchor/reference points, and explain the underlying fact.',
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

function getSourcePolicyDirective(strictness: SourceStrictness): string {
  switch (strictness) {
    case 'supporting':
      return [
        'SOURCE GROUNDING POLICY — SUPPORTING / SUPPLEMENTARY MATERIAL:',
        '• Treat the provided material context and/or attached files as helpful supplementary reference alongside broader domain knowledge of the topic.',
        '• You may integrate external standard concepts from the topic while naturally incorporating relevant examples or points from the provided sources.',
      ].join('\n');

    case 'prioritized':
      return [
        'SOURCE GROUNDING POLICY — PRIORITIZED PRIMARY REFERENCE:',
        '• Strongly prioritize the facts, terminology, structure, and concepts present in the provided material context and/or attached files as the primary foundation for the quiz.',
        '• You may only introduce light, strictly compatible background knowledge when needed to frame clear questions or distractors, never contradicting the provided sources.',
      ].join('\n');

    case 'strict_only':
      return [
        'SOURCE GROUNDING POLICY — STRICT SOURCE-ONLY (ZERO EXTERNAL KNOWLEDGE):',
        '• Every single question, option/item, reference answer, hint, and explanation MUST be derived 100% EXCLUSIVELY from the provided material context and/or attached files.',
        '• STRICTLY FORBIDDEN: Do NOT introduce facts, dates, formulas, terminology, or claims that are not explicitly stated or directly deducible from the attached material.',
        '• If a detail is absent from the source material, do NOT invent or assume it from outside knowledge.',
      ].join('\n');
  }
}

export function buildQuizResponseSchema(quizType: QuizType): Record<string, unknown> {
  const baseQuestionProps: Record<string, unknown> = {
    id: { type: 'INTEGER' },
    question: { type: 'STRING' },
    hint: { type: 'STRING' },
    explanation: { type: 'STRING' },
  };

  const requiredQuestionFields = ['id', 'question', 'hint', 'explanation'];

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
  } else if (quizType === 'ordering') {
    baseQuestionProps.orderingItems = {
      type: 'ARRAY',
      items: { type: 'STRING' },
      minItems: 4,
      maxItems: 6,
    };
    requiredQuestionFields.push('orderingItems');
  } else if (quizType === 'matching') {
    baseQuestionProps.matchingPairs = {
      type: 'ARRAY',
      minItems: 4,
      maxItems: 5,
      items: {
        type: 'OBJECT',
        properties: {
          left: { type: 'STRING' },
          right: { type: 'STRING' },
        },
        required: ['left', 'right'],
      },
    };
    requiredQuestionFields.push('matchingPairs');
  } else if (quizType === 'categorization') {
    baseQuestionProps.categories = {
      type: 'ARRAY',
      items: { type: 'STRING' },
      minItems: 2,
      maxItems: 3,
    };
    baseQuestionProps.categorizationItems = {
      type: 'ARRAY',
      minItems: 5,
      maxItems: 8,
      items: {
        type: 'OBJECT',
        properties: {
          text: { type: 'STRING' },
          categoryIndex: { type: 'INTEGER' },
        },
        required: ['text', 'categoryIndex'],
      },
    };
    requiredQuestionFields.push('categories', 'categorizationItems');
  } else if (quizType === 'cloze') {
    baseQuestionProps.clozeTemplate = { type: 'STRING' };
    baseQuestionProps.clozeBlanks = {
      type: 'ARRAY',
      items: { type: 'STRING' },
      minItems: 2,
      maxItems: 4,
    };
    baseQuestionProps.clozeDistractors = {
      type: 'ARRAY',
      items: { type: 'STRING' },
      minItems: 2,
      maxItems: 3,
    };
    requiredQuestionFields.push('clozeTemplate', 'clozeBlanks', 'clozeDistractors');
  } else if (quizType === 'odd_one_out') {
    baseQuestionProps.oddOneOutItems = {
      type: 'ARRAY',
      items: { type: 'STRING' },
      minItems: 4,
      maxItems: 5,
    };
    baseQuestionProps.oddOneOutIndex = { type: 'INTEGER' };
    baseQuestionProps.oddOneOutSharedTrait = { type: 'STRING' };
    requiredQuestionFields.push('oddOneOutItems', 'oddOneOutIndex', 'oddOneOutSharedTrait');
  } else if (quizType === 'assertion_reason') {
    baseQuestionProps.assertionText = { type: 'STRING' };
    baseQuestionProps.reasonText = { type: 'STRING' };
    baseQuestionProps.assertionTrue = { type: 'BOOLEAN' };
    baseQuestionProps.reasonTrue = { type: 'BOOLEAN' };
    baseQuestionProps.causalLink = { type: 'BOOLEAN' };
    requiredQuestionFields.push(
      'assertionText',
      'reasonText',
      'assertionTrue',
      'reasonTrue',
      'causalLink'
    );
  } else if (quizType === 'scale_estimation') {
    baseQuestionProps.scaleMin = { type: 'NUMBER' };
    baseQuestionProps.scaleMax = { type: 'NUMBER' };
    baseQuestionProps.scaleStep = { type: 'NUMBER' };
    baseQuestionProps.scaleUnit = { type: 'STRING' };
    baseQuestionProps.scaleUnitPosition = {
      type: 'STRING',
      enum: ['prefix', 'suffix'],
    };
    baseQuestionProps.scaleCorrectValue = { type: 'NUMBER' };
    baseQuestionProps.scaleExactTolerance = { type: 'NUMBER' };
    baseQuestionProps.scaleMaxTolerance = { type: 'NUMBER' };
    requiredQuestionFields.push(
      'scaleMin',
      'scaleMax',
      'scaleStep',
      'scaleUnit',
      'scaleUnitPosition',
      'scaleCorrectValue',
      'scaleExactTolerance',
      'scaleMaxTolerance'
    );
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
  config: QuizConfig,
  materialContext = ''
): BuiltQuizPrompt {
  const languageDirective =
    config.language === 'id'
      ? 'LANGUAGE: Write ALL titles, summaries, questions, options/items, hints, reference answers, grading rubrics, and explanations strictly in natural, clear, well-structured Indonesian (Bahasa Indonesia).'
      : 'LANGUAGE: Write ALL titles, summaries, questions, options/items, hints, reference answers, grading rubrics, and explanations strictly in clear, natural, well-structured English.';

  const cleanContext = materialContext.trim();
  const hasSources = cleanContext.length > 0 || materials.length > 0;

  const systemSections: string[] = [
    'You are QuizLab AI, an elite assessment architect and subject-matter educator.',
    'Your task is to generate a high-quality, factually accurate, well-structured quiz aligned with the user’s provided topic, material context, and/or attached multimodal/document materials.',
    'Generate the quiz questions, a concise non-spoiler `hint` (guiding the learner without giving away the answer), AND rich, thorough `explanation` in this single response.',
    'Use clean Markdown when helpful (inline `$...$` or display `$$...$$` LaTeX for math/science formulas, fenced code blocks for programming). Do not add redundant numbering prefixes like "1." inside the `question` field.',
    languageDirective,
    getQuizTypeInstruction(config.quizType),
  ];

  // Apply source grounding policy whenever materialContext or uploaded files exist
  if (hasSources) {
    systemSections.push(getSourcePolicyDirective(config.sourceStrictness));
  }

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
    systemSections.push(
      `WRITING STYLE & TONE DIRECTIVE:\nApply this style consistently across questions and explanations: ${writingStyle}`
    );
  }

  const additionalInstructions = config.additionalInstructions.trim();
  if (additionalInstructions.length > 0) {
    systemSections.push(`ADDITIONAL USER INSTRUCTIONS (MUST FOLLOW):\n${additionalInstructions}`);
  }

  const restrictions = config.restrictions.trim();
  if (restrictions.length > 0) {
    systemSections.push(
      `PROHIBITIONS & PREVENTIONS (STRICTLY FORBIDDEN — NEVER VIOLATE):\n${restrictions}`
    );
  }

  const userParts: string[] = [
    `Generate EXACTLY ${config.questionCount} unique, non-repetitive questions.`,
    'Ensure each question tests a distinct concept or angle, includes a subtle `hint`, and includes a clear, comprehensive `explanation`.',
  ];

  const cleanTopic = topic.trim();
  if (cleanTopic.length > 0) {
    userParts.push(`=== QUIZ TOPIC ===\n${cleanTopic}`);
  }

  if (cleanContext.length > 0) {
    userParts.push(`=== MATERIAL CONTEXT (USER NOTES / REFERENCE TEXT) ===\n${cleanContext}`);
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

export function buildRemedialQuizPrompts(
  result: QuizResult,
  config: QuizConfig,
  remedialCount: number
): BuiltQuizPrompt {
  const weakItems = result.quiz.questions
    .map((q) => {
      const ev = result.evaluations.find((e) => e.questionId === q.id);
      return { question: q, evaluation: ev };
    })
    .filter(
      ({ evaluation }) =>
        !evaluation ||
        evaluation.status === 'incorrect' ||
        evaluation.status === 'partial' ||
        evaluation.status === 'unanswered'
    );

  const remedialConfig: QuizConfig = {
    ...config,
    quizType: result.quiz.quizType,
    language: result.quiz.language,
    questionCount: remedialCount,
  };

  const base = buildQuizGenerationPrompts(result.quiz.title, [], remedialConfig, '');

  const weaknessSummary = weakItems
    .map(({ question, evaluation }, idx) => {
      const score = evaluation?.score ?? 0;
      const status = evaluation?.status ?? 'unanswered';
      const feedback = evaluation?.feedback ?? '';
      return [
        `${idx + 1}. [Status: ${status}, Score: ${score}/100]`,
        `   Original Question: ${question.question}`,
        `   Concept Explanation: ${question.explanation}`,
        feedback ? `   Learner Gap: ${feedback}` : '',
      ]
        .filter(Boolean)
        .join('\n');
    })
    .join('\n\n');

  const remedialDirective = [
    'REMEDIAL ADAPTIVE DRILL OBJECTIVE:',
    '• Design brand-new, fresh diagnostic questions that specifically target the learner’s demonstrated misconceptions and weak concepts listed below.',
    '• Do NOT copy the original questions verbatim — reframe the concepts with new angles, examples, or scenarios so true mastery is tested.',
    '• Title the quiz clearly as a focused remedial drill for this topic.',
  ].join('\n');

  return {
    systemInstruction: `${base.systemInstruction}\n\n${remedialDirective}`,
    userPrompt: [
      `Generate EXACTLY ${remedialCount} targeted remedial questions based on the learner's missed/partial questions below.`,
      `=== ORIGINAL QUIZ ===\nTitle: ${result.quiz.title}\nFinal Score: ${result.finalScore}/100`,
      `=== WEAKNESSES & MISSED CONCEPTS ===\n${weaknessSummary}`,
    ].join('\n\n'),
    responseSchema: base.responseSchema,
  };
}

export function buildEvaluationPrompts(
  quiz: GeneratedQuiz,
  answers: UserAnswerMap,
  config: QuizConfig
): BuiltEvaluationPrompt {
  const isIndonesian = quiz.language === 'id';

  const systemSections: string[] = [
    'You are QuizLab AI Grader, a fair, objective, and insightful academic evaluator.',
    quiz.quizType === 'short_answer'
      ? 'Evaluate each SHORT ANSWER response strictly on conceptual accuracy, recognizing valid synonyms, equivalent phrasings, and numerical/unit equivalences while penalizing factual inaccuracies or missing key elements.'
      : 'Evaluate each ESSAY response holistically and rigorously against the reference answer and grading rubric, awarding proportional partial credit (0 to 100) based on accuracy, completeness, depth of reasoning, and clarity.',
    'Scoring rules per question:',
    '• `score`: integer from 0 to 100.',
    '• `status`: `"correct"` if score >= 80, `"partial"` if score is between 25 and 79, `"incorrect"` if score < 25.',
    '• `feedback`: concise, constructive, specific feedback (clean Markdown/LaTeX allowed when helpful) explaining what the learner got right and what was missing or inaccurate.',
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
    systemSections.push(
      `FEEDBACK STYLE HINT: Maintain a compatible tone (${writingStyle}) while remaining fair and objective.`
    );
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

export function buildSingleQuestionEvaluationPrompt(
  quiz: GeneratedQuiz,
  question: QuizQuestion,
  userAnswer: string,
  config: QuizConfig
): BuiltEvaluationPrompt {
  const miniQuiz: GeneratedQuiz = {
    ...quiz,
    questions: [question],
  };
  return buildEvaluationPrompts(miniQuiz, { [question.id]: userAnswer }, config);
}

export interface BuiltExplorationPrompt {
  systemInstruction: string;
  userPrompt: string;
  responseSchema: Record<string, unknown>;
}

const EXPLORE_SECTION_ITEM_SCHEMA: Record<string, unknown> = {
  type: 'OBJECT',
  properties: {
    title: { type: 'STRING' },
    quizTopic: { type: 'STRING' },
    summary: { type: 'STRING' },
    lensTag: { type: 'STRING' },
    level: {
      type: 'STRING',
      enum: ['basic', 'intermediate', 'advanced'],
    },
  },
  required: ['title', 'quizTopic', 'summary', 'lensTag', 'level'],
};

const EXPLORE_SECTION_SCHEMA: Record<string, unknown> = {
  type: 'OBJECT',
  properties: {
    aspectId: { type: 'STRING' },
    dimensionId: {
      type: 'STRING',
      enum: ['structure', 'inquiry', 'mechanism', 'context', 'intuition', 'action'],
    },
    title: { type: 'STRING' },
    description: { type: 'STRING' },
    items: {
      type: 'ARRAY',
      items: EXPLORE_SECTION_ITEM_SCHEMA,
    },
  },
  required: ['aspectId', 'dimensionId', 'title', 'description', 'items'],
};

/**
 * Builds structured prompts for comprehensive multi-dimensional topic exploration.
 */
export function buildTopicExplorationPrompts(params: {
  query: string;
  language: QuizLanguage;
  depth: ExploreDepth;
  focusDimensions?: ExploreDimensionId[];
  excludeTitles?: string[];
}): BuiltExplorationPrompt {
  const { query, language, depth, focusDimensions, excludeTitles } = params;
  const langLabel = language === 'en' ? 'English' : 'Indonesian (Bahasa Indonesia)';
  const targetSections = depth === 'comprehensive' ? '11 to 14' : '8 to 10';
  const itemsPerSection = depth === 'comprehensive' ? '4 to 6' : '3 to 5';

  const aspectCatalogText = EXPLORE_ASPECTS.map(
    (a) => `- aspectId: "${a.id}" | dimensionId: "${a.dimensionId}" | ${a.label}${a.isCore ? ' [CORE]' : ''}: ${a.description}`
  ).join('\n');

  const dimensionCatalogText = EXPLORE_DIMENSIONS.map(
    (d) => `- "${d.id}": ${d.label} (${d.description})`
  ).join('\n');

  const systemInstruction = [
    'You are QuizLab Topic Explorer, an expert polymath, curriculum designer, and curiosity catalyst.',
    `Write ALL output strictly in ${langLabel}.`,
    'Your mission is to transform any user topic into a rich, varied, curiosity-sparking, active-learning exploration map.',
    '',
    'CRITICAL QUALITY & VARIETY RULES:',
    `1. Produce ${targetSections} distinct exploration sections spanning across ALL 6 dimensions (unless specific focus dimensions are requested).`,
    '2. ALWAYS include the 5 [CORE] aspects (`subtopics`, `curiosity_hooks`, `basic_questions`, `guided_questions`, `critical_questions`) AND dynamically choose the most compelling, diverse adaptive aspects from the catalog below that best fit this specific topic.',
    `3. Vary the number of items naturally per section (${itemsPerSection} items) so the list feels organic and substantive—never repetitive or formulaic.`,
    '4. EVERY SINGLE ITEM in EVERY section MUST be directly usable as a standalone quiz topic:',
    '   - `title`: Engaging display text (can be a sharp sub-topic, curiosity hook, question, paradox, myth, analogy, case study, or mini-challenge).',
    '   - `quizTopic`: Clean, concise, self-contained topic string (4–14 words) suitable to feed directly into QuizLab quiz generator.',
    '   - `summary`: 1–2 crisp sentences explaining why it matters, the curiosity angle, or what active insight the learner gains.',
    '   - `lensTag`: Varied, expressive 1–2 word lens tag (e.g., Fondasi, Mekanisme, Paradoks, Miskonsepsi, Kritis, Studi Kasus, Lintas Disiplin, Analogi, Historis, Kuantitatif, Etika, Eksperimen, Masa Depan, Komparatif, Filosofis). Vary lens tags across items!',
    '   - `level`: Calibrated conceptual depth (`basic`, `intermediate`, or `advanced`). Mix levels naturally.',
    '5. Zero fluff, zero duplicate ideas across sections. Make every item spark genuine curiosity ("I want to know more about this!").',
    '',
    'DIMENSIONS:',
    dimensionCatalogText,
    '',
    'AVAILABLE ASPECT CATALOG:',
    aspectCatalogText,
  ].join('\n');

  const userLines: string[] = [
    `Topic to explore: "${query.trim()}"`,
    `Exploration depth: ${depth === 'comprehensive' ? 'COMPREHENSIVE FULL MAP' : 'STANDARD BALANCED MAP'}.`,
  ];

  if (focusDimensions && focusDimensions.length > 0) {
    userLines.push(
      `User requested extra emphasis on these dimensions: ${focusDimensions.join(', ')}. Include core aspects plus rich adaptive aspects from these focused dimensions.`
    );
  }

  if (excludeTitles && excludeTitles.length > 0) {
    userLines.push(
      `Generate FRESH, DIFFERENT angles and items. Avoid repeating these previously shown titles:\n${excludeTitles
        .slice(0, 40)
        .map((t) => `- ${t}`)
        .join('\n')}`
    );
  }

  userLines.push(
    'Return valid JSON matching the exact schema with `overview` (2–3 inspiring sentences framing the big picture of the topic) and `sections`.'
  );

  const responseSchema: Record<string, unknown> = {
    type: 'OBJECT',
    properties: {
      overview: { type: 'STRING' },
      sections: {
        type: 'ARRAY',
        items: EXPLORE_SECTION_SCHEMA,
      },
    },
    required: ['overview', 'sections'],
  };

  return {
    systemInstruction,
    userPrompt: userLines.join('\n\n'),
    responseSchema,
  };
}

/**
 * Builds structured prompts to expand a single on-demand aspect for an existing topic exploration.
 */
export function buildAspectExpansionPrompts(params: {
  query: string;
  aspectId: string;
  language: QuizLanguage;
  existingTitles?: string[];
}): BuiltExplorationPrompt {
  const { query, aspectId, language, existingTitles } = params;
  const langLabel = language === 'en' ? 'English' : 'Indonesian (Bahasa Indonesia)';
  const aspect = EXPLORE_ASPECTS.find((a) => a.id === aspectId);

  const systemInstruction = [
    'You are QuizLab Topic Explorer expanding a specific exploration aspect on demand.',
    `Write ALL output strictly in ${langLabel}.`,
    'Generate 4 to 6 deeply insightful, varied, curiosity-provoking items for the requested aspect.',
    'Every item MUST include a clean standalone `quizTopic`, engaging `title`, concise `summary`, varied `lensTag`, and calibrated `level`.',
  ].join('\n');

  const userLines: string[] = [
    `Main topic: "${query.trim()}"`,
    aspect
      ? `Target aspect: aspectId="${aspect.id}", dimensionId="${aspect.dimensionId}", label="${aspect.label}" — ${aspect.description}`
      : `Target aspectId: "${aspectId}"`,
  ];

  if (existingTitles && existingTitles.length > 0) {
    userLines.push(
      `Do NOT repeat these existing items:\n${existingTitles
        .slice(0, 30)
        .map((t) => `- ${t}`)
        .join('\n')}`
    );
  }

  userLines.push('Return valid JSON matching the schema with a single `section` object.');

  const responseSchema: Record<string, unknown> = {
    type: 'OBJECT',
    properties: {
      section: EXPLORE_SECTION_SCHEMA,
    },
    required: ['section'],
  };

  return {
    systemInstruction,
    userPrompt: userLines.join('\n\n'),
    responseSchema,
  };
}
