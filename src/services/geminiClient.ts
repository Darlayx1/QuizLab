import { getEffortApiValue } from '../constants/models';
import type {
  ApiKeyErrorKind,
  ApiKeyExecutor,
  ApiKeyFailoverNotice,
  ApiKeyOperationType,
  SelectedApiKeyContext,
} from '../types/apiKeyBank';
import type {
  ExploreDepth,
  ExploreDimensionId,
  ExploreItemLevel,
  ExploreResult,
  ExploreSection,
  ExploreTopicItem,
} from '../types/explore';
import type {
  AIModelId,
  CategorizationItem,
  EvaluationProgress,
  GeneratedQuiz,
  GenerationProgress,
  MatchingPair,
  QuestionEvaluation,
  QuizConfig,
  QuizLanguage,
  QuizQuestion,
  QuizResult,
  ScaleUnitPosition,
  UploadedMaterial,
  UserAnswerMap,
} from '../types/quiz';
import {
  computeNiceScaleStep,
  getStepPrecision,
  roundToPrecision,
  snapToScaleStep,
} from '../utils/scaleFormat';
import { maskApiKey } from './apiKeyCrypto';
import {
  GeminiApiError,
  classifyGeminiHttpError,
  formatGeminiHttpErrorMessage,
} from './apiKeyRouter';
import { fileToBase64 } from './fileProcessor';
import {
  deleteGeminiFile,
  uploadToGeminiFiles,
  type GeminiUploadedFileRef,
} from './geminiFiles';
import {
  buildAspectExpansionPrompts,
  buildEvaluationPrompts,
  buildQuizGenerationPrompts,
  buildRemedialQuizPrompts,
  buildSingleQuestionEvaluationPrompt,
  buildTopicExplorationPrompts,
} from './promptBuilder';

const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';
const INLINE_DATA_MAX_BYTES = 4 * 1024 * 1024; // 4 MB threshold for inline base64 vs Files API

interface GeminiContentPart {
  text?: string;
  inlineData?: {
    mimeType: string;
    data: string;
  };
  fileData?: {
    mimeType: string;
    fileUri: string;
  };
}

interface GeminiGenerateResponse {
  candidates?: Array<{
    content?: {
      parts?: Array<{
        text?: string;
        thought?: boolean;
      }>;
    };
    finishReason?: string;
  }>;
  error?: {
    code?: number;
    message?: string;
    status?: string;
  };
}

export interface ApiKeyTestResult {
  ok: boolean;
  message: string;
  modelDisplayName?: string;
  latencyMs?: number;
  httpStatus?: number;
  errorKind?: ApiKeyErrorKind;
}

function nowMs(): number {
  return typeof performance !== 'undefined' && typeof performance.now === 'function'
    ? performance.now()
    : Date.now();
}

function parseJsonSafely<T>(rawText: string): T {
  const trimmed = rawText.trim();
  const fencedMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fencedMatch ? fencedMatch[1].trim() : trimmed;
  try {
    return JSON.parse(candidate) as T;
  } catch {
    const firstBrace = candidate.indexOf('{');
    const lastBrace = candidate.lastIndexOf('}');
    if (firstBrace >= 0 && lastBrace > firstBrace) {
      return JSON.parse(candidate.slice(firstBrace, lastBrace + 1)) as T;
    }
    throw new Error('Respons AI tidak berformat JSON valid. Silakan coba generate ulang.');
  }
}

function formatApiError(status: number, rawMessage: string, model: string): string {
  return formatGeminiHttpErrorMessage(status, rawMessage, model);
}

/**
 * Lightweight API Key & model availability check (GET model metadata, zero generation tokens).
 */
export async function testGeminiApiKey(
  apiKey: string,
  model: AIModelId,
  signal?: AbortSignal
): Promise<ApiKeyTestResult> {
  const trimmedKey = apiKey.trim();
  if (!trimmedKey) {
    return {
      ok: false,
      message: 'Masukkan Gemini API Key terlebih dahulu.',
      errorKind: 'auth',
    };
  }

  const url = `${GEMINI_API_BASE}/${encodeURIComponent(model)}`;
  const startedAt = nowMs();

  let response: Response;
  try {
    response = await fetch(url, {
      method: 'GET',
      headers: {
        'x-goog-api-key': trimmedKey,
      },
      signal,
    });
  } catch (err) {
    const latencyMs = Math.max(1, Math.round(nowMs() - startedAt));
    if (err instanceof DOMException && err.name === 'AbortError') {
      return { ok: false, message: 'Pengujian koneksi dibatalkan.', latencyMs };
    }
    return {
      ok: false,
      message: 'Gagal terhubung ke Google Gemini API. Periksa koneksi internet Anda.',
      latencyMs,
      httpStatus: 0,
      errorKind: 'network',
    };
  }

  const latencyMs = Math.max(1, Math.round(nowMs() - startedAt));
  const data = (await response.json().catch(() => ({}))) as {
    displayName?: string;
    name?: string;
    error?: { message?: string };
  };

  if (!response.ok) {
    const classified = classifyGeminiHttpError(
      response.status,
      data.error?.message ?? '',
      model
    );
    return {
      ok: false,
      message: classified.userMessage,
      latencyMs,
      httpStatus: response.status,
      errorKind: classified.errorKind,
    };
  }

  return {
    ok: true,
    modelDisplayName: data.displayName || model,
    latencyMs,
    httpStatus: response.status,
    message: `API Key valid · Model ${data.displayName || model} siap digunakan (${latencyMs} ms).`,
  };
}

/**
 * Shuffles an array using Fisher-Yates (returns a new array).
 */
export function shuffleArray<T>(items: readonly T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Generates a shuffled index permutation [0..n-1] that is guaranteed not to equal identity when n > 1.
 */
export function createShuffledIndices(length: number): number[] {
  const indices = Array.from({ length }, (_, idx) => idx);
  if (length <= 1) return indices;

  let shuffled = shuffleArray(indices);
  const isIdentity = (arr: number[]) => arr.every((val, idx) => val === idx);
  let attempts = 0;
  while (isIdentity(shuffled) && attempts < 8) {
    shuffled = shuffleArray(indices);
    attempts += 1;
  }
  if (isIdentity(shuffled)) {
    // Guaranteed swap
    [shuffled[0], shuffled[1]] = [shuffled[1], shuffled[0]];
  }
  return shuffled;
}

/**
 * Prepares a quiz instance for a taking/retake session with optional question/option shuffling
 * and fresh randomized display orders for Ordering & Matching questions.
 */
export function prepareQuizSession(
  quiz: GeneratedQuiz,
  options: { shuffleQuestions?: boolean; shuffleOptions?: boolean } = {}
): GeneratedQuiz {
  const { shuffleQuestions = true, shuffleOptions = true } = options;

  const transformedQuestions = quiz.questions.map((q) => {
    let nextQ: QuizQuestion = { ...q };

    if (quiz.quizType === 'multiple_choice' && shuffleOptions && q.options && q.options.length > 1) {
      const perm = shuffleArray(q.options.map((_, idx) => idx));
      const newOptions = perm.map((oldIdx) => q.options![oldIdx]);
      const newCorrectIndex = perm.indexOf(q.correctOptionIndex ?? 0);
      nextQ = {
        ...nextQ,
        options: newOptions,
        correctOptionIndex: newCorrectIndex >= 0 ? newCorrectIndex : 0,
      };
    }

    if (quiz.quizType === 'ordering' && q.orderingItems && q.orderingItems.length > 1) {
      nextQ = {
        ...nextQ,
        orderingDisplayOrder: createShuffledIndices(q.orderingItems.length),
      };
    }

    if (quiz.quizType === 'matching' && q.matchingPairs && q.matchingPairs.length > 1) {
      nextQ = {
        ...nextQ,
        matchingRightOrder: createShuffledIndices(q.matchingPairs.length),
      };
    }

    if (
      quiz.quizType === 'categorization' &&
      q.categorizationItems &&
      q.categorizationItems.length > 1
    ) {
      nextQ = {
        ...nextQ,
        categorizationDisplayOrder: createShuffledIndices(q.categorizationItems.length),
      };
    }

    if (quiz.quizType === 'cloze' && q.clozeBank && q.clozeBank.length > 1) {
      nextQ = {
        ...nextQ,
        clozeBankOrder: createShuffledIndices(q.clozeBank.length),
      };
    }

    if (
      quiz.quizType === 'odd_one_out' &&
      shuffleOptions &&
      q.oddOneOutItems &&
      q.oddOneOutItems.length > 1
    ) {
      const perm = shuffleArray(q.oddOneOutItems.map((_, idx) => idx));
      const newItems = perm.map((oldIdx) => q.oddOneOutItems![oldIdx]);
      const newOddIndex = perm.indexOf(q.oddOneOutIndex ?? 0);
      nextQ = {
        ...nextQ,
        oddOneOutItems: newItems,
        oddOneOutIndex: newOddIndex >= 0 ? newOddIndex : 0,
      };
    }

    return nextQ;
  });

  const orderedQuestions = shuffleQuestions
    ? shuffleArray(transformedQuestions)
    : transformedQuestions;

  return {
    ...quiz,
    questions: orderedQuestions,
  };
}

function createAbortError(): Error {
  const err = new Error('Proses dibatalkan oleh pengguna.');
  err.name = 'AbortError';
  return err;
}

async function runWithOptionalExecutor<T>(params: {
  apiKeyExecutor?: ApiKeyExecutor;
  fallbackApiKey: string;
  model: AIModelId;
  operation: ApiKeyOperationType;
  signal?: AbortSignal;
  onAttemptStart?: (ctx: SelectedApiKeyContext) => void;
  onFailover?: (notice: ApiKeyFailoverNotice) => void;
  task: (ctx: SelectedApiKeyContext) => Promise<T>;
}): Promise<T> {
  if (params.apiKeyExecutor) {
    const out = await params.apiKeyExecutor({
      model: params.model,
      operation: params.operation,
      signal: params.signal,
      onAttemptStart: params.onAttemptStart,
      onFailover: params.onFailover,
      task: params.task,
    });
    return out.result;
  }

  const trimmed = params.fallbackApiKey.trim();
  if (!trimmed) {
    throw new Error('Masukkan Gemini API Key terlebih dahulu di Bank API Key.');
  }
  const fallbackCtx: SelectedApiKeyContext = {
    entryId: 'direct',
    label: 'API Key Langsung',
    maskedKey: maskApiKey(trimmed),
    apiKey: trimmed,
    attemptIndex: 0,
    totalCandidates: 1,
  };
  params.onAttemptStart?.(fallbackCtx);
  return params.task(fallbackCtx);
}

async function callGeminiGenerateContent(params: {
  apiKey: string;
  model: QuizConfig['model'];
  effort: QuizConfig['effort'];
  systemInstruction: string;
  parts: GeminiContentPart[];
  responseSchema: Record<string, unknown>;
  signal?: AbortSignal;
}): Promise<string> {
  const url = `${GEMINI_API_BASE}/${encodeURIComponent(params.model)}:generateContent`;

  const payload = {
    systemInstruction: {
      parts: [{ text: params.systemInstruction }],
    },
    contents: [
      {
        role: 'user',
        parts: params.parts,
      },
    ],
    generationConfig: {
      responseMimeType: 'application/json',
      responseSchema: params.responseSchema,
      thinkingConfig: {
        thinkingLevel: getEffortApiValue(params.effort),
      },
    },
  };

  let response: Response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': params.apiKey.trim(),
      },
      body: JSON.stringify(payload),
      signal: params.signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw createAbortError();
    }
    throw new GeminiApiError({
      status: 0,
      rawMessage: err instanceof Error ? err.message : 'Network error',
      model: params.model,
    });
  }

  const data = (await response.json().catch(() => ({}))) as GeminiGenerateResponse;

  if (!response.ok) {
    throw new GeminiApiError({
      status: response.status,
      rawMessage: data.error?.message ?? '',
      model: params.model,
      retryAfterHeader: response.headers.get('retry-after'),
      userMessage: formatApiError(response.status, data.error?.message ?? '', params.model),
    });
  }

  const candidate = data.candidates?.[0];
  const textParts = (candidate?.content?.parts ?? [])
    .filter((p) => !p.thought && typeof p.text === 'string')
    .map((p) => p.text ?? '');

  const combined = textParts.join('').trim();
  if (!combined) {
    const reason = candidate?.finishReason ? ` (alasan: ${candidate.finishReason})` : '';
    throw new Error(`AI mengembalikan respons kosong${reason}. Silakan coba lagi.`);
  }

  return combined;
}

/**
 * Streams quiz generation via Gemini SSE endpoint (`streamGenerateContent?alt=sse`) to report
 * real-time question assembly progress. Gracefully falls back to non-streaming if body stream
 * is unavailable.
 */
async function callGeminiStreamGenerateContent(params: {
  apiKey: string;
  model: QuizConfig['model'];
  effort: QuizConfig['effort'];
  systemInstruction: string;
  parts: GeminiContentPart[];
  responseSchema: Record<string, unknown>;
  targetQuestionCount: number;
  activeKeyLabel?: string;
  failoverNotice?: string;
  onProgress?: (progress: GenerationProgress) => void;
  signal?: AbortSignal;
}): Promise<string> {
  const url = `${GEMINI_API_BASE}/${encodeURIComponent(params.model)}:streamGenerateContent?alt=sse`;

  const payload = {
    systemInstruction: {
      parts: [{ text: params.systemInstruction }],
    },
    contents: [
      {
        role: 'user',
        parts: params.parts,
      },
    ],
    generationConfig: {
      responseMimeType: 'application/json',
      responseSchema: params.responseSchema,
      thinkingConfig: {
        thinkingLevel: getEffortApiValue(params.effort),
      },
    },
  };

  let response: Response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': params.apiKey.trim(),
      },
      body: JSON.stringify(payload),
      signal: params.signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw createAbortError();
    }
    throw new GeminiApiError({
      status: 0,
      rawMessage: err instanceof Error ? err.message : 'Network error',
      model: params.model,
    });
  }

  if (!response.ok) {
    const errData = (await response.json().catch(() => ({}))) as GeminiGenerateResponse;
    throw new GeminiApiError({
      status: response.status,
      rawMessage: errData.error?.message ?? '',
      model: params.model,
      retryAfterHeader: response.headers.get('retry-after'),
      userMessage: formatApiError(response.status, errData.error?.message ?? '', params.model),
    });
  }

  if (!response.body || typeof response.body.getReader !== 'function') {
    const fallbackText = await response.text();
    return fallbackText.trim();
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder('utf-8');
  let sseBuffer = '';
  let accumulatedJson = '';
  let lastReportedQuestions = 0;
  let hasEnteredGenerating = false;
  let lastFinishReason = '';

  const processDataPayload = (jsonLine: string) => {
    const trimmed = jsonLine.trim();
    if (!trimmed || trimmed === '[DONE]') return;

    let chunk: GeminiGenerateResponse;
    try {
      chunk = JSON.parse(trimmed) as GeminiGenerateResponse;
    } catch {
      return;
    }

    if (chunk.error?.message) {
      throw new GeminiApiError({
        status: chunk.error.code ?? 500,
        rawMessage: chunk.error.message,
        model: params.model,
        userMessage: formatApiError(chunk.error.code ?? 500, chunk.error.message, params.model),
      });
    }

    const candidate = chunk.candidates?.[0];
    if (candidate?.finishReason) {
      lastFinishReason = candidate.finishReason;
    }

    const parts = candidate?.content?.parts ?? [];
    for (const part of parts) {
      if (part.thought) {
        if (!hasEnteredGenerating) {
          params.onProgress?.({
            stage: 'analyzing',
            message: 'Menalar inti materi & menyusun struktur konsep',
            detail: 'AI sedang memetakan konsep kunci dan kalibrasi soal...',
            generatedQuestionCount: 0,
            targetQuestionCount: params.targetQuestionCount,
            activeKeyLabel: params.activeKeyLabel,
            failoverNotice: params.failoverNotice,
          });
        }
        continue;
      }

      if (typeof part.text === 'string' && part.text.length > 0) {
        accumulatedJson += part.text;
        const matches = accumulatedJson.match(/"question"\s*:/g);
        const count = Math.min(params.targetQuestionCount, matches ? matches.length : 0);

        if (!hasEnteredGenerating || count > lastReportedQuestions) {
          hasEnteredGenerating = true;
          lastReportedQuestions = count;
          params.onProgress?.({
            stage: 'generating',
            message:
              count > 0
                ? `Merangkai soal ${count} dari ${params.targetQuestionCount}`
                : `Merangkai ${params.targetQuestionCount} soal & pembahasan lengkap`,
            detail:
              count > 0
                ? `Menyusun pertanyaan, petunjuk, kunci jawaban, dan pembahasan (${Math.round(
                    (count / Math.max(1, params.targetQuestionCount)) * 100
                  )}%)...`
                : 'Streaming struktur kuis secara langsung dari Gemini AI...',
            generatedQuestionCount: count,
            targetQuestionCount: params.targetQuestionCount,
            activeKeyLabel: params.activeKeyLabel,
            failoverNotice: params.failoverNotice,
          });
        }
      }
    }
  };

  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;

      sseBuffer += decoder.decode(value, { stream: true });
      const lines = sseBuffer.split(/\r?\n/);
      sseBuffer = lines.pop() ?? '';

      for (const line of lines) {
        if (line.startsWith('data:')) {
          processDataPayload(line.slice(5));
        }
      }
    }

    if (sseBuffer.trim().startsWith('data:')) {
      processDataPayload(sseBuffer.trim().slice(5));
    }
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw createAbortError();
    }
    throw err;
  } finally {
    reader.releaseLock();
  }

  const combined = accumulatedJson.trim();
  if (!combined) {
    const reason = lastFinishReason ? ` (alasan: ${lastFinishReason})` : '';
    throw new Error(`AI mengembalikan respons kosong${reason}. Silakan coba lagi.`);
  }

  return combined;
}

type RawQuizQuestion = QuizQuestion & {
  clozeDistractors?: unknown;
};

export function normalizeQuizQuestions(
  rawQuestions: RawQuizQuestion[],
  config: QuizConfig
): QuizQuestion[] {
  const isEn = config.language === 'en';

  return rawQuestions.map((q, idx) => {
    const base: QuizQuestion = {
      id: idx + 1,
      question: String(q.question ?? '').trim(),
      hint: typeof q.hint === 'string' && q.hint.trim().length > 0 ? q.hint.trim() : undefined,
      explanation:
        String(q.explanation ?? '').trim() ||
        (isEn ? 'Explanation is not available.' : 'Pembahasan tidak tersedia.'),
    };

    if (config.quizType === 'multiple_choice') {
      const rawOpts = Array.isArray(q.options) ? q.options.map((o) => String(o).trim()) : [];
      while (rawOpts.length < 5) {
        rawOpts.push(`Opsi ${rawOpts.length + 1}`);
      }
      const options = rawOpts.slice(0, 5);
      const rawIdx =
        typeof q.correctOptionIndex === 'number' ? Math.round(q.correctOptionIndex) : 0;
      const correctOptionIndex = Math.min(4, Math.max(0, rawIdx));
      return { ...base, options, correctOptionIndex };
    }

    if (config.quizType === 'true_false') {
      return {
        ...base,
        correctBoolean: Boolean(q.correctBoolean),
      };
    }

    if (config.quizType === 'ordering') {
      const rawItems = Array.isArray(q.orderingItems)
        ? q.orderingItems.map((item) => String(item).trim()).filter(Boolean)
        : [];
      const orderingItems =
        rawItems.length >= 2 ? rawItems.slice(0, 6) : ['Langkah 1', 'Langkah 2', 'Langkah 3'];
      return {
        ...base,
        orderingItems,
        orderingDisplayOrder: createShuffledIndices(orderingItems.length),
      };
    }

    if (config.quizType === 'matching') {
      const rawPairs: MatchingPair[] = Array.isArray(q.matchingPairs)
        ? q.matchingPairs
            .map((pair) => ({
              left: String(pair?.left ?? '').trim(),
              right: String(pair?.right ?? '').trim(),
            }))
            .filter((p) => p.left.length > 0 && p.right.length > 0)
        : [];
      const matchingPairs =
        rawPairs.length >= 2
          ? rawPairs.slice(0, 5)
          : [
              { left: 'Konsep A', right: 'Definisi A' },
              { left: 'Konsep B', right: 'Definisi B' },
            ];
      return {
        ...base,
        matchingPairs,
        matchingRightOrder: createShuffledIndices(matchingPairs.length),
      };
    }

    if (config.quizType === 'categorization') {
      const rawCats = Array.isArray(q.categories)
        ? q.categories.map((c) => String(c ?? '').trim()).filter(Boolean)
        : [];
      const categories =
        rawCats.length >= 2
          ? rawCats.slice(0, 3)
          : isEn
            ? ['Category A', 'Category B']
            : ['Kategori A', 'Kategori B'];

      const maxCatIdx = categories.length - 1;
      const rawItems: CategorizationItem[] = Array.isArray(q.categorizationItems)
        ? q.categorizationItems
            .map((item) => ({
              text: String(item?.text ?? '').trim(),
              categoryIndex: Math.min(
                maxCatIdx,
                Math.max(0, Math.round(Number(item?.categoryIndex) || 0))
              ),
            }))
            .filter((item) => item.text.length > 0)
        : [];

      const categorizationItems =
        rawItems.length >= 2
          ? rawItems.slice(0, 8)
          : [
              { text: isEn ? 'Item 1' : 'Item 1', categoryIndex: 0 },
              { text: isEn ? 'Item 2' : 'Item 2', categoryIndex: 1 },
            ];

      return {
        ...base,
        categories,
        categorizationItems,
        categorizationDisplayOrder: createShuffledIndices(categorizationItems.length),
      };
    }

    if (config.quizType === 'cloze') {
      const rawBlanks = Array.isArray(q.clozeBlanks)
        ? q.clozeBlanks.map((b) => String(b ?? '').trim()).filter(Boolean)
        : [];
      let clozeBlanks =
        rawBlanks.length >= 1
          ? rawBlanks.slice(0, 4)
          : isEn
            ? ['term A', 'term B']
            : ['istilah A', 'istilah B'];

      let clozeTemplate = String(q.clozeTemplate ?? '').trim();
      if (!clozeTemplate) {
        clozeTemplate = clozeBlanks.map((_, i) => `{{${i + 1}}}`).join(' — ');
      } else {
        // Normalize sequential placeholders if AI used ___ or non-1-based {{n}}
        const hasExactSequential = clozeBlanks.every((_, i) =>
          clozeTemplate.includes(`{{${i + 1}}}`)
        );
        if (!hasExactSequential) {
          let counter = 0;
          const normalized = clozeTemplate.replace(
            /\{\{\s*\d+\s*\}\}|\[_{2,}\]|_{3,}/g,
            () => {
              counter += 1;
              return `{{${counter}}}`;
            }
          );
          if (counter > 0) {
            clozeTemplate = normalized;
            if (counter < clozeBlanks.length) {
              clozeBlanks = clozeBlanks.slice(0, counter);
            } else if (counter > clozeBlanks.length) {
              // Strip extra unmatched placeholders gracefully
              for (let extra = clozeBlanks.length + 1; extra <= counter; extra++) {
                clozeTemplate = clozeTemplate.replace(`{{${extra}}}`, '...');
              }
            }
          } else {
            clozeTemplate = `${clozeTemplate} ${clozeBlanks
              .map((_, i) => `{{${i + 1}}}`)
              .join(', ')}`;
          }
        }
      }

      const rawDistractors = Array.isArray(q.clozeDistractors)
        ? q.clozeDistractors.map((d) => String(d ?? '').trim()).filter(Boolean)
        : [];

      // Keep every blank token (preserving multiplicity if a term appears in two blanks)
      // and append unique distractors that do not collide case-insensitively.
      const seenLower = new Set(clozeBlanks.map((b) => b.toLowerCase()));
      const uniqueDistractors: string[] = [];
      for (const dist of rawDistractors) {
        const key = dist.toLowerCase();
        if (!seenLower.has(key)) {
          seenLower.add(key);
          uniqueDistractors.push(dist);
        }
      }

      const clozeBank = [...clozeBlanks, ...uniqueDistractors.slice(0, 4)];
      return {
        ...base,
        clozeTemplate,
        clozeBlanks,
        clozeBank,
        clozeBankOrder: createShuffledIndices(clozeBank.length),
      };
    }

    if (config.quizType === 'odd_one_out') {
      const rawItems = Array.isArray(q.oddOneOutItems)
        ? q.oddOneOutItems.map((item) => String(item ?? '').trim()).filter(Boolean)
        : [];
      while (rawItems.length < 4) {
        rawItems.push(isEn ? `Item ${rawItems.length + 1}` : `Item ${rawItems.length + 1}`);
      }
      const oddOneOutItems = rawItems.slice(0, 5);
      const rawIdx =
        typeof q.oddOneOutIndex === 'number' ? Math.round(q.oddOneOutIndex) : 0;
      const oddOneOutIndex = Math.min(oddOneOutItems.length - 1, Math.max(0, rawIdx));
      const oddOneOutSharedTrait =
        String(q.oddOneOutSharedTrait ?? '').trim() ||
        (isEn
          ? 'All other items share a common conceptual rule.'
          : 'Item lainnya memiliki kesamaan pola konsep yang sama.');

      return {
        ...base,
        oddOneOutItems,
        oddOneOutIndex,
        oddOneOutSharedTrait,
      };
    }

    if (config.quizType === 'assertion_reason') {
      const assertionTrue = Boolean(q.assertionTrue);
      const reasonTrue = Boolean(q.reasonTrue);
      // Hard logical invariant: causal link can ONLY be true when both statements are true
      const causalLink = assertionTrue && reasonTrue ? Boolean(q.causalLink) : false;

      return {
        ...base,
        assertionText: String(q.assertionText ?? '').trim() || base.question,
        reasonText:
          String(q.reasonText ?? '').trim() ||
          (isEn ? 'Supporting statement unavailable.' : 'Alasan pendukung tidak tersedia.'),
        assertionTrue,
        reasonTrue,
        causalLink,
      };
    }

    if (config.quizType === 'scale_estimation') {
      let scaleMin = Number(q.scaleMin);
      let scaleMax = Number(q.scaleMax);
      if (!Number.isFinite(scaleMin) || !Number.isFinite(scaleMax)) {
        scaleMin = 0;
        scaleMax = 100;
      }
      if (scaleMin > scaleMax) {
        [scaleMin, scaleMax] = [scaleMax, scaleMin];
      }
      if (scaleMax - scaleMin <= 0) {
        scaleMax = scaleMin + 100;
      }

      const span = scaleMax - scaleMin;
      let scaleStep = Number(q.scaleStep);
      const stepCount = Number.isFinite(scaleStep) && scaleStep > 0 ? span / scaleStep : 0;
      if (!Number.isFinite(scaleStep) || scaleStep <= 0 || stepCount < 4 || stepCount > 400) {
        scaleStep = computeNiceScaleStep(span);
      }
      const precision = Math.max(getStepPrecision(scaleStep), getStepPrecision(scaleMin));
      scaleStep = roundToPrecision(scaleStep, precision) || 1;

      const rawCorrect = Number(q.scaleCorrectValue);
      const scaleCorrectValue = snapToScaleStep(
        Number.isFinite(rawCorrect) ? rawCorrect : scaleMin + span / 2,
        scaleMin,
        scaleMax,
        scaleStep
      );

      let scaleExactTolerance = Number(q.scaleExactTolerance);
      if (!Number.isFinite(scaleExactTolerance) || scaleExactTolerance < 0) {
        scaleExactTolerance = 0;
      }
      scaleExactTolerance = roundToPrecision(
        Math.min(scaleExactTolerance, span * 0.25),
        precision
      );

      let scaleMaxTolerance = Number(q.scaleMaxTolerance);
      const minSensibleMax = Math.max(
        scaleExactTolerance + scaleStep,
        roundToPrecision(span * 0.08, precision)
      );
      if (!Number.isFinite(scaleMaxTolerance) || scaleMaxTolerance <= scaleExactTolerance) {
        scaleMaxTolerance = Math.max(minSensibleMax, roundToPrecision(span * 0.18, precision));
      }
      scaleMaxTolerance = roundToPrecision(
        Math.min(span * 0.55, Math.max(scaleExactTolerance + scaleStep, scaleMaxTolerance)),
        precision
      );

      const scaleUnit = String(q.scaleUnit ?? '').trim();
      const scaleUnitPosition: ScaleUnitPosition =
        q.scaleUnitPosition === 'prefix' ? 'prefix' : 'suffix';

      return {
        ...base,
        scaleMin: roundToPrecision(scaleMin, precision),
        scaleMax: roundToPrecision(scaleMax, precision),
        scaleStep,
        scaleUnit,
        scaleUnitPosition,
        scaleCorrectValue,
        scaleExactTolerance,
        scaleMaxTolerance,
      };
    }

    return {
      ...base,
      referenceAnswer: String(q.referenceAnswer ?? '').trim(),
      gradingRubric: Array.isArray(q.gradingRubric)
        ? q.gradingRubric.map((r) => String(r).trim()).filter(Boolean)
        : [],
    };
  });
}

export async function generateQuizWithAI(params: {
  topic: string;
  materialContext?: string;
  materials: UploadedMaterial[];
  config: QuizConfig;
  onProgress?: (progress: GenerationProgress) => void;
  apiKeyExecutor?: ApiKeyExecutor;
  signal?: AbortSignal;
}): Promise<GeneratedQuiz> {
  const {
    topic,
    materialContext = '',
    materials,
    config,
    onProgress,
    apiKeyExecutor,
    signal,
  } = params;
  const readyMaterials = materials.filter((m) => m.status === 'ready');

  onProgress?.({
    stage: 'preparing',
    message: 'Menyiapkan materi dan parameter kuis',
    detail: 'Menyusun konteks sumber dan kalibrasi instruksi AI...',
    generatedQuestionCount: 0,
    targetQuestionCount: config.questionCount,
  });

  const nativeFiles = readyMaterials.filter((m) => m.isNativeMultimodal);
  const inlineParts: GeminiContentPart[] = [];
  const filesApiMaterials: Array<{ mat: UploadedMaterial; index: number }> = [];

  for (let i = 0; i < nativeFiles.length; i++) {
    if (signal?.aborted) {
      throw createAbortError();
    }

    const mat = nativeFiles[i];
    const useFilesApi =
      mat.category === 'video' ||
      mat.category === 'audio' ||
      mat.size > INLINE_DATA_MAX_BYTES;

    if (useFilesApi) {
      filesApiMaterials.push({ mat, index: i });
    } else {
      onProgress?.({
        stage: 'uploading',
        message: `Memindai lampiran (${i + 1}/${nativeFiles.length})`,
        detail: mat.name,
        fileIndex: i + 1,
        fileTotal: nativeFiles.length,
      });
      const base64 = await fileToBase64(mat.file);
      inlineParts.push({
        inlineData: {
          mimeType: mat.mimeType,
          data: base64,
        },
      });
    }
  }

  const { systemInstruction, userPrompt, responseSchema } = buildQuizGenerationPrompts(
    topic,
    readyMaterials,
    config,
    materialContext
  );

  let currentKeyLabel: string | undefined;
  let currentFailoverNotice: string | undefined;

  const rawJsonText = await runWithOptionalExecutor({
    apiKeyExecutor,
    fallbackApiKey: config.apiKey,
    model: config.model,
    operation: 'generate',
    signal,
    onAttemptStart: (ctx) => {
      currentKeyLabel = ctx.label;
    },
    onFailover: (notice) => {
      currentKeyLabel = notice.toKeyLabel;
      currentFailoverNotice = `Beralih otomatis dari ${notice.fromKeyLabel} ke ${notice.toKeyLabel} (${notice.reason})`;
      onProgress?.({
        stage: filesApiMaterials.length > 0 ? 'uploading' : 'analyzing',
        message: `Failover otomatis ke ${notice.toKeyLabel}`,
        detail: currentFailoverNotice,
        generatedQuestionCount: 0,
        targetQuestionCount: config.questionCount,
        activeKeyLabel: notice.toKeyLabel,
        failoverNotice: currentFailoverNotice,
      });
    },
    task: async (ctx) => {
      // Files uploaded via Gemini Files API belong to the uploading API key's project;
      // keep uploads isolated per attempt so failover always succeeds cleanly.
      const uploadedRefs: GeminiUploadedFileRef[] = [];
      try {
        const filesApiParts: GeminiContentPart[] = [];

        for (const { mat, index } of filesApiMaterials) {
          if (signal?.aborted) {
            throw createAbortError();
          }
          onProgress?.({
            stage: 'uploading',
            message: `Mengunggah file multimodal (${index + 1}/${nativeFiles.length})`,
            detail: mat.name,
            fileIndex: index + 1,
            fileTotal: nativeFiles.length,
            activeKeyLabel: ctx.label,
            failoverNotice: currentFailoverNotice,
          });

          const uploaded = await uploadToGeminiFiles(
            mat.file,
            mat.mimeType,
            ctx.apiKey,
            (statusMsg) => {
              onProgress?.({
                stage: 'uploading',
                message: `Mengunggah & memproses media (${index + 1}/${nativeFiles.length})`,
                detail: statusMsg,
                fileIndex: index + 1,
                fileTotal: nativeFiles.length,
                activeKeyLabel: ctx.label,
                failoverNotice: currentFailoverNotice,
              });
            },
            signal
          );

          uploadedRefs.push(uploaded);
          filesApiParts.push({
            fileData: {
              mimeType: uploaded.mimeType,
              fileUri: uploaded.uri,
            },
          });
        }

        const attemptParts: GeminiContentPart[] = [
          ...inlineParts,
          ...filesApiParts,
          { text: userPrompt },
        ];

        onProgress?.({
          stage: 'analyzing',
          message: 'Menganalisis inti materi & struktur konsep',
          detail: 'Model AI sedang memetakan topik kunci dan tingkat kedalaman soal...',
          generatedQuestionCount: 0,
          targetQuestionCount: config.questionCount,
          activeKeyLabel: ctx.label,
          failoverNotice: currentFailoverNotice,
        });

        return await callGeminiStreamGenerateContent({
          apiKey: ctx.apiKey,
          model: config.model,
          effort: config.effort,
          systemInstruction,
          parts: attemptParts,
          responseSchema,
          targetQuestionCount: config.questionCount,
          activeKeyLabel: ctx.label,
          failoverNotice: currentFailoverNotice,
          onProgress,
          signal,
        });
      } finally {
        if (uploadedRefs.length > 0) {
          await Promise.allSettled(
            uploadedRefs.map((ref) => deleteGeminiFile(ref.name, ctx.apiKey))
          );
        }
      }
    },
  });

  onProgress?.({
    stage: 'validating',
    message: 'Memvalidasi format soal & kunci jawaban',
    detail: 'Memeriksa integritas setiap butir pertanyaan dan pembahasan...',
    generatedQuestionCount: config.questionCount,
    targetQuestionCount: config.questionCount,
    activeKeyLabel: currentKeyLabel,
    failoverNotice: currentFailoverNotice,
  });

  const parsed = parseJsonSafely<{
    title?: string;
    summary?: string;
    questions?: QuizQuestion[];
  }>(rawJsonText);

  if (!Array.isArray(parsed.questions) || parsed.questions.length === 0) {
    throw new Error('AI tidak menghasilkan butir soal. Coba perjelas topik atau materi Anda.');
  }

  const questions = normalizeQuizQuestions(parsed.questions, config);
  const fallbackTitle =
    topic.trim().slice(0, 60) || materialContext.trim().slice(0, 60) || 'Kuis AI QuizLab';

  const baseQuiz: GeneratedQuiz = {
    title: String(parsed.title ?? '').trim() || fallbackTitle,
    summary: String(parsed.summary ?? '').trim(),
    quizType: config.quizType,
    language: config.language,
    questions,
    createdAt: Date.now(),
  };

  return prepareQuizSession(baseQuiz, {
    shuffleQuestions: true,
    shuffleOptions: true,
  });
}

export async function generateRemedialQuizWithAI(params: {
  result: QuizResult;
  config: QuizConfig;
  remedialCount: number;
  onProgress?: (progress: GenerationProgress) => void;
  apiKeyExecutor?: ApiKeyExecutor;
  signal?: AbortSignal;
}): Promise<GeneratedQuiz> {
  const { result, config, remedialCount, onProgress, apiKeyExecutor, signal } = params;

  onProgress?.({
    stage: 'analyzing',
    message: 'Menganalisis kelemahan & menyusun latihan remedial',
    detail: `Memfokuskan ${remedialCount} soal baru pada konsep yang belum tepat...`,
    generatedQuestionCount: 0,
    targetQuestionCount: remedialCount,
  });

  const { systemInstruction, userPrompt, responseSchema } = buildRemedialQuizPrompts(
    result,
    config,
    remedialCount
  );

  let currentKeyLabel: string | undefined;
  let currentFailoverNotice: string | undefined;

  const rawJsonText = await runWithOptionalExecutor({
    apiKeyExecutor,
    fallbackApiKey: config.apiKey,
    model: config.model,
    operation: 'remedial',
    signal,
    onAttemptStart: (ctx) => {
      currentKeyLabel = ctx.label;
    },
    onFailover: (notice) => {
      currentKeyLabel = notice.toKeyLabel;
      currentFailoverNotice = `Beralih otomatis dari ${notice.fromKeyLabel} ke ${notice.toKeyLabel} (${notice.reason})`;
      onProgress?.({
        stage: 'analyzing',
        message: `Failover otomatis ke ${notice.toKeyLabel}`,
        detail: currentFailoverNotice,
        generatedQuestionCount: 0,
        targetQuestionCount: remedialCount,
        activeKeyLabel: notice.toKeyLabel,
        failoverNotice: currentFailoverNotice,
      });
    },
    task: (ctx) =>
      callGeminiStreamGenerateContent({
        apiKey: ctx.apiKey,
        model: config.model,
        effort: config.effort,
        systemInstruction,
        parts: [{ text: userPrompt }],
        responseSchema,
        targetQuestionCount: remedialCount,
        activeKeyLabel: ctx.label,
        failoverNotice: currentFailoverNotice,
        onProgress,
        signal,
      }),
  });

  onProgress?.({
    stage: 'validating',
    message: 'Memvalidasi paket soal remedial',
    detail: 'Memeriksa integritas soal & pembahasan...',
    generatedQuestionCount: remedialCount,
    targetQuestionCount: remedialCount,
    activeKeyLabel: currentKeyLabel,
    failoverNotice: currentFailoverNotice,
  });

  const parsed = parseJsonSafely<{
    title?: string;
    summary?: string;
    questions?: QuizQuestion[];
  }>(rawJsonText);

  if (!Array.isArray(parsed.questions) || parsed.questions.length === 0) {
    throw new Error('AI tidak menghasilkan soal remedial. Silakan coba lagi.');
  }

  const effectiveConfig: QuizConfig = {
    ...config,
    quizType: result.quiz.quizType,
    language: result.quiz.language,
    questionCount: remedialCount,
  };

  const questions = normalizeQuizQuestions(parsed.questions, effectiveConfig);

  const baseQuiz: GeneratedQuiz = {
    title: String(parsed.title ?? '').trim() || `Remedial: ${result.quiz.title}`,
    summary: String(parsed.summary ?? '').trim(),
    quizType: effectiveConfig.quizType,
    language: effectiveConfig.language,
    questions,
    createdAt: Date.now(),
  };

  return prepareQuizSession(baseQuiz, {
    shuffleQuestions: true,
    shuffleOptions: true,
  });
}

export async function evaluateOpenAnswersWithAI(params: {
  quiz: GeneratedQuiz;
  answers: UserAnswerMap;
  config: QuizConfig;
  onProgress?: (progress: EvaluationProgress) => void;
  apiKeyExecutor?: ApiKeyExecutor;
  signal?: AbortSignal;
}): Promise<QuestionEvaluation[]> {
  const { quiz, answers, config, onProgress, apiKeyExecutor, signal } = params;
  const totalCount = quiz.questions.length;
  const answeredCount = quiz.questions.filter((q) => {
    const val = answers[q.id];
    return typeof val === 'string' && val.trim().length > 0;
  }).length;

  let currentKeyLabel: string | undefined;
  let currentFailoverNotice: string | undefined;

  onProgress?.({
    stage: 'scanning',
    message: 'Memindai jawaban peserta terhadap rubrik',
    detail: `Menganalisis ${answeredCount} dari ${totalCount} jawaban terisi...`,
    answeredCount,
    totalCount,
  });

  const { systemInstruction, userPrompt, responseSchema } = buildEvaluationPrompts(
    quiz,
    answers,
    config
  );

  const stageTimer = window.setTimeout(() => {
    onProgress?.({
      stage: 'calibrating',
      message: 'Mengkalibrasi skor & menyusun umpan balik personal',
      detail: 'Menimbang ketepatan konsep, kelengkapan argumen, dan poin rubrik...',
      answeredCount,
      totalCount,
      activeKeyLabel: currentKeyLabel,
      failoverNotice: currentFailoverNotice,
    });
  }, 2400);

  let rawJsonText: string;
  try {
    rawJsonText = await runWithOptionalExecutor({
      apiKeyExecutor,
      fallbackApiKey: config.apiKey,
      model: config.model,
      operation: 'evaluate',
      signal,
      onAttemptStart: (ctx) => {
        currentKeyLabel = ctx.label;
      },
      onFailover: (notice) => {
        currentKeyLabel = notice.toKeyLabel;
        currentFailoverNotice = `Beralih otomatis dari ${notice.fromKeyLabel} ke ${notice.toKeyLabel} (${notice.reason})`;
        onProgress?.({
          stage: 'calibrating',
          message: `Failover otomatis ke ${notice.toKeyLabel}`,
          detail: currentFailoverNotice,
          answeredCount,
          totalCount,
          activeKeyLabel: notice.toKeyLabel,
          failoverNotice: currentFailoverNotice,
        });
      },
      task: (ctx) =>
        callGeminiGenerateContent({
          apiKey: ctx.apiKey,
          model: config.model,
          effort: config.effort,
          systemInstruction,
          parts: [{ text: userPrompt }],
          responseSchema,
          signal,
        }),
    });
  } finally {
    window.clearTimeout(stageTimer);
  }

  onProgress?.({
    stage: 'finalizing',
    message: 'Menyusun laporan nilai akhir',
    detail: 'Menggabungkan hasil evaluasi dengan pembahasan lengkap...',
    answeredCount,
    totalCount,
    activeKeyLabel: currentKeyLabel,
    failoverNotice: currentFailoverNotice,
  });

  const parsed = parseJsonSafely<{
    evaluations?: Array<{
      questionId: number;
      score: number;
      status: 'correct' | 'partial' | 'incorrect';
      feedback: string;
    }>;
  }>(rawJsonText);

  const rawList = Array.isArray(parsed.evaluations) ? parsed.evaluations : [];
  return rawList.map((item) => {
    const score = Math.min(100, Math.max(0, Math.round(Number(item.score) || 0)));
    const status: 'correct' | 'partial' | 'incorrect' =
      score >= 80 ? 'correct' : score >= 25 ? 'partial' : 'incorrect';
    return {
      questionId: Number(item.questionId),
      score,
      status,
      feedback: String(item.feedback ?? '').trim(),
    };
  });
}

export async function evaluateSingleOpenAnswerWithAI(params: {
  quiz: GeneratedQuiz;
  question: QuizQuestion;
  userAnswer: string;
  config: QuizConfig;
  apiKeyExecutor?: ApiKeyExecutor;
  signal?: AbortSignal;
}): Promise<QuestionEvaluation> {
  const { quiz, question, userAnswer, config, apiKeyExecutor, signal } = params;
  const { systemInstruction, userPrompt, responseSchema } = buildSingleQuestionEvaluationPrompt(
    quiz,
    question,
    userAnswer,
    config
  );

  const rawJsonText = await runWithOptionalExecutor({
    apiKeyExecutor,
    fallbackApiKey: config.apiKey,
    model: config.model,
    operation: 'evaluate_single',
    signal,
    task: (ctx) =>
      callGeminiGenerateContent({
        apiKey: ctx.apiKey,
        model: config.model,
        effort: config.effort,
        systemInstruction,
        parts: [{ text: userPrompt }],
        responseSchema,
        signal,
      }),
  });

  const parsed = parseJsonSafely<{
    evaluations?: Array<{
      questionId: number;
      score: number;
      status: 'correct' | 'partial' | 'incorrect';
      feedback: string;
    }>;
  }>(rawJsonText);

  const first = parsed.evaluations?.[0];
  if (!first) {
    throw new Error('AI tidak mengembalikan hasil evaluasi untuk soal ini.');
  }

  const score = Math.min(100, Math.max(0, Math.round(Number(first.score) || 0)));
  const status: 'correct' | 'partial' | 'incorrect' =
    score >= 80 ? 'correct' : score >= 25 ? 'partial' : 'incorrect';

  return {
    questionId: question.id,
    score,
    status,
    feedback: String(first.feedback ?? '').trim(),
  };
}

interface RawExploreItem {
  title?: string;
  quizTopic?: string;
  summary?: string;
  lensTag?: string;
  level?: string;
}

interface RawExploreSection {
  aspectId?: string;
  dimensionId?: string;
  title?: string;
  description?: string;
  items?: RawExploreItem[];
}

const VALID_EXPLORE_DIMENSIONS: ReadonlySet<ExploreDimensionId> = new Set([
  'structure',
  'inquiry',
  'mechanism',
  'context',
  'intuition',
  'action',
]);

function normalizeExploreDimension(raw?: string): ExploreDimensionId {
  if (raw && VALID_EXPLORE_DIMENSIONS.has(raw as ExploreDimensionId)) {
    return raw as ExploreDimensionId;
  }
  return 'structure';
}

function normalizeExploreLevel(raw?: string): ExploreItemLevel {
  if (raw === 'basic' || raw === 'intermediate' || raw === 'advanced') {
    return raw;
  }
  return 'intermediate';
}

function normalizeExploreSection(
  raw: RawExploreSection,
  sectionIndex: number,
  seedTs: number
): ExploreSection | null {
  const rawItems = Array.isArray(raw.items) ? raw.items : [];
  const items: ExploreTopicItem[] = [];

  rawItems.forEach((item, idx) => {
    const title = String(item?.title ?? '').trim();
    const quizTopic = String(item?.quizTopic ?? '').trim() || title;
    const summary = String(item?.summary ?? '').trim();
    const lensTag = String(item?.lensTag ?? '').trim() || 'Eksplorasi';
    if (!title) return;
    items.push({
      id: `exp-item-${seedTs}-${sectionIndex}-${idx}`,
      title,
      quizTopic,
      summary,
      lensTag,
      level: normalizeExploreLevel(item?.level),
    });
  });

  if (items.length === 0) return null;

  const aspectId = String(raw.aspectId ?? `custom_${sectionIndex}`).trim() || `custom_${sectionIndex}`;
  const title = String(raw.title ?? '').trim() || `Aspek ${sectionIndex + 1}`;
  const description = String(raw.description ?? '').trim();

  return {
    id: `exp-sec-${seedTs}-${sectionIndex}-${aspectId}`,
    aspectId,
    dimensionId: normalizeExploreDimension(raw.dimensionId),
    title,
    description,
    items,
  };
}

export async function exploreTopicsWithAI(params: {
  query: string;
  language: QuizLanguage;
  depth: ExploreDepth;
  focusDimensions?: ExploreDimensionId[];
  excludeTitles?: string[];
  config: QuizConfig;
  apiKeyExecutor?: ApiKeyExecutor;
  signal?: AbortSignal;
}): Promise<ExploreResult> {
  const {
    query,
    language,
    depth,
    focusDimensions,
    excludeTitles,
    config,
    apiKeyExecutor,
    signal,
  } = params;

  const trimmedQuery = query.trim();
  if (!trimmedQuery) {
    throw new Error('Masukkan topik yang ingin dieksplorasi terlebih dahulu.');
  }

  const { systemInstruction, userPrompt, responseSchema } = buildTopicExplorationPrompts({
    query: trimmedQuery,
    language,
    depth,
    focusDimensions,
    excludeTitles,
  });

  const rawJsonText = await runWithOptionalExecutor({
    apiKeyExecutor,
    fallbackApiKey: config.apiKey,
    model: config.model,
    operation: 'explore',
    signal,
    task: (ctx) =>
      callGeminiGenerateContent({
        apiKey: ctx.apiKey,
        model: config.model,
        effort: depth === 'comprehensive' ? 'medium' : 'low',
        systemInstruction,
        parts: [{ text: userPrompt }],
        responseSchema,
        signal,
      }),
  });

  const parsed = parseJsonSafely<{
    overview?: string;
    sections?: RawExploreSection[];
  }>(rawJsonText);

  const now = Date.now();
  const sections: ExploreSection[] = [];
  (Array.isArray(parsed.sections) ? parsed.sections : []).forEach((rawSec, idx) => {
    const normalized = normalizeExploreSection(rawSec, idx, now);
    if (normalized) sections.push(normalized);
  });

  if (sections.length === 0) {
    throw new Error('AI tidak mengembalikan daftar eksplorasi yang valid. Silakan coba lagi.');
  }

  return {
    id: `explore-${now}`,
    query: trimmedQuery,
    overview: String(parsed.overview ?? '').trim(),
    language,
    depth,
    sections,
    createdAt: now,
  };
}

export async function expandExploreAspectWithAI(params: {
  query: string;
  aspectId: string;
  language: QuizLanguage;
  existingTitles?: string[];
  config: QuizConfig;
  apiKeyExecutor?: ApiKeyExecutor;
  signal?: AbortSignal;
}): Promise<ExploreSection> {
  const { query, aspectId, language, existingTitles, config, apiKeyExecutor, signal } = params;

  const { systemInstruction, userPrompt, responseSchema } = buildAspectExpansionPrompts({
    query: query.trim(),
    aspectId,
    language,
    existingTitles,
  });

  const rawJsonText = await runWithOptionalExecutor({
    apiKeyExecutor,
    fallbackApiKey: config.apiKey,
    model: config.model,
    operation: 'explore',
    signal,
    task: (ctx) =>
      callGeminiGenerateContent({
        apiKey: ctx.apiKey,
        model: config.model,
        effort: 'low',
        systemInstruction,
        parts: [{ text: userPrompt }],
        responseSchema,
        signal,
      }),
  });

  const parsed = parseJsonSafely<{
    section?: RawExploreSection;
  }>(rawJsonText);

  const now = Date.now();
  const normalized = parsed.section
    ? normalizeExploreSection({ ...parsed.section, aspectId }, 0, now)
    : null;

  if (!normalized) {
    throw new Error('AI tidak mengembalikan aspek tambahan yang valid. Silakan coba lagi.');
  }

  return normalized;
}
