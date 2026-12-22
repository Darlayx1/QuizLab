import { describe, expect, it } from 'vitest';
import { DIFFICULTY_LEVELS } from '../constants/difficulty';
import { DEFAULT_QUIZ_CONFIG } from '../constants/presets';
import {
  buildQuizGenerationPrompts,
  buildQuizResponseSchema,
  buildRemedialQuizPrompts,
} from '../services/promptBuilder';
import type { QuizConfig, QuizResult } from '../types/quiz';

describe('promptBuilder', () => {
  it('omits difficulty, writingStyle, additionalInstructions, and restrictions completely when unset/empty', () => {
    const config: QuizConfig = {
      ...DEFAULT_QUIZ_CONFIG,
      difficulty: null,
      writingStyle: '   ',
      additionalInstructions: '',
      restrictions: '\n  ',
    };

    const { systemInstruction, userPrompt } = buildQuizGenerationPrompts(
      'Fisika Kuantum',
      [],
      config
    );

    expect(systemInstruction).not.toContain('MANDATORY DIFFICULTY CALIBRATION');
    expect(systemInstruction).not.toContain('WRITING STYLE & TONE DIRECTIVE');
    expect(systemInstruction).not.toContain('ADDITIONAL USER INSTRUCTIONS');
    expect(systemInstruction).not.toContain('PROHIBITIONS & PREVENTIONS');
    expect(systemInstruction).not.toContain('SOURCE GROUNDING POLICY');
    expect(userPrompt).not.toContain('Difficulty Level');
  });

  it('injects strong distinct directives for all 9 difficulty levels', () => {
    expect(DIFFICULTY_LEVELS).toHaveLength(9);
    const directives = new Set<string>();

    for (const profile of DIFFICULTY_LEVELS) {
      const config: QuizConfig = {
        ...DEFAULT_QUIZ_CONFIG,
        difficulty: profile.level,
      };
      const { systemInstruction, userPrompt } = buildQuizGenerationPrompts('Biologi Sel', [], config);

      expect(systemInstruction).toContain('MANDATORY DIFFICULTY CALIBRATION');
      expect(systemInstruction).toContain(`DIFFICULTY LEVEL ${profile.level}/9`);
      expect(userPrompt).toContain(`Difficulty Level ${profile.level}/9`);
      directives.add(profile.aiDirective);
    }

    expect(directives.size).toBe(9);
  });

  it('enforces exactly 5 options (minItems=5, maxItems=5) and hint for multiple_choice schema', () => {
    const schema = buildQuizResponseSchema('multiple_choice') as {
      properties: {
        questions: {
          items: {
            properties: {
              options: { minItems: number; maxItems: number };
              explanation: { type: string };
              hint: { type: string };
            };
            required: string[];
          };
        };
      };
    };

    const qItem = schema.properties.questions.items;
    expect(qItem.properties.options.minItems).toBe(5);
    expect(qItem.properties.options.maxItems).toBe(5);
    expect(qItem.required).toContain('explanation');
    expect(qItem.required).toContain('hint');
    expect(qItem.required).toContain('options');
    expect(qItem.required).toContain('correctOptionIndex');
  });

  it('builds schemas for ordering and matching question types', () => {
    const orderingSchema = buildQuizResponseSchema('ordering') as {
      properties: { questions: { items: { required: string[] } } };
    };
    expect(orderingSchema.properties.questions.items.required).toContain('orderingItems');

    const matchingSchema = buildQuizResponseSchema('matching') as {
      properties: { questions: { items: { required: string[] } } };
    };
    expect(matchingSchema.properties.questions.items.required).toContain('matchingPairs');
  });

  it('builds strict schemas and instructions for all 5 new deterministic question types', () => {
    const cases: Array<{
      type: QuizConfig['quizType'];
      requiredFields: string[];
      instructionFragment: string;
    }> = [
      {
        type: 'categorization',
        requiredFields: ['categories', 'categorizationItems'],
        instructionFragment: 'CATEGORIZATION / SORTING BUCKETS',
      },
      {
        type: 'cloze',
        requiredFields: ['clozeTemplate', 'clozeBlanks', 'clozeDistractors'],
        instructionFragment: 'TAP-TO-FILL CLOZE',
      },
      {
        type: 'odd_one_out',
        requiredFields: ['oddOneOutItems', 'oddOneOutIndex', 'oddOneOutSharedTrait'],
        instructionFragment: 'ODD ONE OUT',
      },
      {
        type: 'assertion_reason',
        requiredFields: [
          'assertionText',
          'reasonText',
          'assertionTrue',
          'reasonTrue',
          'causalLink',
        ],
        instructionFragment: 'STRUCTURED ASSERTION–REASON',
      },
      {
        type: 'scale_estimation',
        requiredFields: [
          'scaleMin',
          'scaleMax',
          'scaleStep',
          'scaleUnit',
          'scaleUnitPosition',
          'scaleCorrectValue',
          'scaleExactTolerance',
          'scaleMaxTolerance',
        ],
        instructionFragment: 'NUMERIC SCALE ESTIMATION',
      },
    ];

    for (const c of cases) {
      const schema = buildQuizResponseSchema(c.type) as {
        properties: { questions: { items: { required: string[] } } };
      };
      for (const field of c.requiredFields) {
        expect(schema.properties.questions.items.required).toContain(field);
      }

      const built = buildQuizGenerationPrompts('Kimia Dasar', [], {
        ...DEFAULT_QUIZ_CONFIG,
        quizType: c.type,
      });
      expect(built.systemInstruction).toContain(c.instructionFragment);
    }
  });

  it('injects materialContext and sourceStrictness policy (supporting, prioritized, strict_only)', () => {
    const baseCtx = 'Ringkasan fotosintesis: reaksi terang terjadi di tilakoid, siklus Calvin di stroma.';

    const supporting = buildQuizGenerationPrompts(
      'Biologi',
      [],
      { ...DEFAULT_QUIZ_CONFIG, sourceStrictness: 'supporting' },
      baseCtx
    );
    expect(supporting.systemInstruction).toContain('SUPPORTING / SUPPLEMENTARY MATERIAL');
    expect(supporting.userPrompt).toContain('MATERIAL CONTEXT');
    expect(supporting.userPrompt).toContain('tilakoid');

    const prioritized = buildQuizGenerationPrompts(
      'Biologi',
      [],
      { ...DEFAULT_QUIZ_CONFIG, sourceStrictness: 'prioritized' },
      baseCtx
    );
    expect(prioritized.systemInstruction).toContain('PRIORITIZED PRIMARY REFERENCE');

    const strictOnly = buildQuizGenerationPrompts(
      'Biologi',
      [],
      { ...DEFAULT_QUIZ_CONFIG, sourceStrictness: 'strict_only' },
      baseCtx
    );
    expect(strictOnly.systemInstruction).toContain('STRICT SOURCE-ONLY');
  });

  it('builds remedial prompts focusing on missed and partial concepts', () => {
    const mockResult: QuizResult = {
      quiz: {
        title: 'Kuis Jaringan',
        summary: 'Ringkasan',
        quizType: 'multiple_choice',
        language: 'id',
        createdAt: Date.now(),
        questions: [
          {
            id: 1,
            question: 'Apa fungsi lapisan transport?',
            options: ['A', 'B', 'C', 'D', 'E'],
            correctOptionIndex: 1,
            explanation: 'Lapisan transport menangani pengiriman end-to-end (TCP/UDP).',
          },
        ],
      },
      config: DEFAULT_QUIZ_CONFIG,
      answers: { 1: 0 },
      evaluations: [
        { questionId: 1, score: 0, status: 'incorrect', feedback: 'Salah konsep lapisan OSI.' },
      ],
      finalScore: 0,
      correctCount: 0,
      partialCount: 0,
      incorrectCount: 1,
      unansweredCount: 0,
      elapsedSeconds: 30,
      timedOut: false,
      completedAt: Date.now(),
    };

    const remedial = buildRemedialQuizPrompts(mockResult, DEFAULT_QUIZ_CONFIG, 4);
    expect(remedial.systemInstruction).toContain('REMEDIAL ADAPTIVE DRILL');
    expect(remedial.userPrompt).toContain('WEAKNESSES & MISSED CONCEPTS');
    expect(remedial.userPrompt).toContain('lapisan transport');
  });

  it('includes optional style, instructions, and restrictions when provided', () => {
    const config: QuizConfig = {
      ...DEFAULT_QUIZ_CONFIG,
      language: 'en',
      writingStyle: 'Socratic & rigorous',
      additionalInstructions: 'Focus on real-world distributed systems',
      restrictions: 'Never ask trivia dates',
    };

    const { systemInstruction } = buildQuizGenerationPrompts('Distributed Systems', [], config);

    expect(systemInstruction).toContain('strictly in clear, natural, well-structured English');
    expect(systemInstruction).toContain('Socratic & rigorous');
    expect(systemInstruction).toContain('Focus on real-world distributed systems');
    expect(systemInstruction).toContain('Never ask trivia dates');
  });
});
