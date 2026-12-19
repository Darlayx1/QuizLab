import { describe, expect, it } from 'vitest';
import { DIFFICULTY_LEVELS } from '../constants/difficulty';
import { DEFAULT_QUIZ_CONFIG } from '../constants/presets';
import { buildQuizGenerationPrompts, buildQuizResponseSchema } from '../services/promptBuilder';
import type { QuizConfig } from '../types/quiz';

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

  it('enforces exactly 5 options (minItems=5, maxItems=5) for multiple_choice schema', () => {
    const schema = buildQuizResponseSchema('multiple_choice') as {
      properties: {
        questions: {
          items: {
            properties: {
              options: { minItems: number; maxItems: number };
              explanation: { type: string };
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
    expect(qItem.required).toContain('options');
    expect(qItem.required).toContain('correctOptionIndex');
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
