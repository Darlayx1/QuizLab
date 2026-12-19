import { getEffortApiValue } from '../constants/models';
import type {
  AIModelId,
  EvaluationProgress,
  GeneratedQuiz,
  GenerationProgress,
  MatchingPair,
  QuestionEvaluation,
  QuizConfig,
  QuizQuestion,
  QuizResult,
  UploadedMaterial,
  UserAnswerMap,
} from '../types/quiz';
import { fileToBase64 } from './fileProcessor';
import {
  deleteGeminiFile,
  uploadToGeminiFiles,
  type GeminiUploadedFileRef,
} from './geminiFiles';
import {
  buildEvaluationPrompts,
  buildQuizGenerationPrompts,
  buildRemedialQuizPrompts,
  buildSingleQuestionEvaluationPrompt,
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
  const detail = rawMessage ? ` (${rawMessage})` : '';
  if (status === 400) {
    return `Permintaan ditolak oleh Gemini API${detail}. Periksa format file atau konfigurasi Anda.`;
  }
  if (status === 401 || status === 403) {
    return `API Key tidak valid atau tidak memiliki izin akses untuk model ${model}${detail}.`;
  }
  if (status === 404) {
    return `Model "${model}" tidak ditemukan pada akun/endpoint API Key Anda${detail}.`;
  }
  if (status === 429) {
    return `Batas kuota atau rate limit API tercapai${detail}. Tunggu beberapa saat lalu coba lagi.`;
  }
  if (status >= 500) {
    return `Server Google Gemini sedang mengalami gangguan sementara (HTTP ${status})${detail}.`;
  }
  return `Terjadi kesalahan Gemini API (HTTP ${status})${detail}.`;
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
    return { ok: false, message: 'Masukkan Gemini API Key terlebih dahulu.' };
  }

  const url = `${GEMINI_API_BASE}/${encodeURIComponent(model)}`;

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
    if (err instanceof DOMException && err.name === 'AbortError') {
      return { ok: false, message: 'Pengujian koneksi dibatalkan.' };
    }
    return {
      ok: false,
      message: 'Gagal terhubung ke Google Gemini API. Periksa koneksi internet Anda.',
    };
  }

  const data = (await response.json().catch(() => ({}))) as {
    displayName?: string;
    name?: string;
    error?: { message?: string };
  };

  if (!response.ok) {
    return {
      ok: false,
      message: formatApiError(response.status, data.error?.message ?? '', model),
    };
  }

  return {
    ok: true,
    modelDisplayName: data.displayName || model,
    message: `API Key valid · Model ${data.displayName || model} siap digunakan.`,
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
  options: { shuffleQuestions?: boolean; shuffleOptions?: boolean }
): GeneratedQuiz {
  const { shuffleQuestions = false, shuffleOptions = false } = options;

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
      throw new Error('Proses dibatalkan oleh pengguna.');
    }
    throw new Error('Gagal terhubung ke server Google Gemini. Periksa koneksi internet Anda.');
  }

  const data = (await response.json().catch(() => ({}))) as GeminiGenerateResponse;

  if (!response.ok) {
    throw new Error(formatApiError(response.status, data.error?.message ?? '', params.model));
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
      throw new Error('Proses dibatalkan oleh pengguna.');
    }
    throw new Error('Gagal terhubung ke server Google Gemini. Periksa koneksi internet Anda.');
  }

  if (!response.ok) {
    const errData = (await response.json().catch(() => ({}))) as GeminiGenerateResponse;
    throw new Error(formatApiError(response.status, errData.error?.message ?? '', params.model));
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
      throw new Error(
        formatApiError(chunk.error.code ?? 500, chunk.error.message, params.model)
      );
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
      throw new Error('Proses dibatalkan oleh pengguna.');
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

function normalizeQuizQuestions(rawQuestions: QuizQuestion[], config: QuizConfig): QuizQuestion[] {
  return rawQuestions.map((q, idx) => {
    const base: QuizQuestion = {
      id: idx + 1,
      question: String(q.question ?? '').trim(),
      hint: typeof q.hint === 'string' && q.hint.trim().length > 0 ? q.hint.trim() : undefined,
      explanation: String(q.explanation ?? '').trim() || 'Pembahasan tidak tersedia.',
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
  signal?: AbortSignal;
}): Promise<GeneratedQuiz> {
  const { topic, materialContext = '', materials, config, onProgress, signal } = params;
  const readyMaterials = materials.filter((m) => m.status === 'ready');
  const uploadedRefs: GeminiUploadedFileRef[] = [];

  try {
    onProgress?.({
      stage: 'preparing',
      message: 'Menyiapkan materi dan parameter kuis',
      detail: 'Menyusun konteks sumber dan kalibrasi instruksi AI...',
      generatedQuestionCount: 0,
      targetQuestionCount: config.questionCount,
    });

    const parts: GeminiContentPart[] = [];
    const nativeFiles = readyMaterials.filter((m) => m.isNativeMultimodal);

    for (let i = 0; i < nativeFiles.length; i++) {
      if (signal?.aborted) {
        throw new Error('Proses dibatalkan oleh pengguna.');
      }

      const mat = nativeFiles[i];
      const useFilesApi =
        mat.category === 'video' ||
        mat.category === 'audio' ||
        mat.size > INLINE_DATA_MAX_BYTES;

      if (useFilesApi) {
        onProgress?.({
          stage: 'uploading',
          message: `Mengunggah file multimodal (${i + 1}/${nativeFiles.length})`,
          detail: mat.name,
          fileIndex: i + 1,
          fileTotal: nativeFiles.length,
        });

        const uploaded = await uploadToGeminiFiles(
          mat.file,
          mat.mimeType,
          config.apiKey,
          (statusMsg) => {
            onProgress?.({
              stage: 'uploading',
              message: `Mengunggah & memproses media (${i + 1}/${nativeFiles.length})`,
              detail: statusMsg,
              fileIndex: i + 1,
              fileTotal: nativeFiles.length,
            });
          },
          signal
        );

        uploadedRefs.push(uploaded);
        parts.push({
          fileData: {
            mimeType: uploaded.mimeType,
            fileUri: uploaded.uri,
          },
        });
      } else {
        onProgress?.({
          stage: 'uploading',
          message: `Memindai lampiran (${i + 1}/${nativeFiles.length})`,
          detail: mat.name,
          fileIndex: i + 1,
          fileTotal: nativeFiles.length,
        });
        const base64 = await fileToBase64(mat.file);
        parts.push({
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

    parts.push({ text: userPrompt });

    onProgress?.({
      stage: 'analyzing',
      message: 'Menganalisis inti materi & struktur konsep',
      detail: 'Model AI sedang memetakan topik kunci dan tingkat kedalaman soal...',
      generatedQuestionCount: 0,
      targetQuestionCount: config.questionCount,
    });

    const rawJsonText = await callGeminiStreamGenerateContent({
      apiKey: config.apiKey,
      model: config.model,
      effort: config.effort,
      systemInstruction,
      parts,
      responseSchema,
      targetQuestionCount: config.questionCount,
      onProgress,
      signal,
    });

    onProgress?.({
      stage: 'validating',
      message: 'Memvalidasi format soal & kunci jawaban',
      detail: 'Memeriksa integritas setiap butir pertanyaan dan pembahasan...',
      generatedQuestionCount: config.questionCount,
      targetQuestionCount: config.questionCount,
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
      shuffleQuestions: config.shuffleQuestions,
      shuffleOptions: config.shuffleOptions,
    });
  } finally {
    // Clean up temporary Gemini Files API uploads best-effort
    if (uploadedRefs.length > 0) {
      await Promise.allSettled(
        uploadedRefs.map((ref) => deleteGeminiFile(ref.name, config.apiKey))
      );
    }
  }
}

export async function generateRemedialQuizWithAI(params: {
  result: QuizResult;
  config: QuizConfig;
  remedialCount: number;
  onProgress?: (progress: GenerationProgress) => void;
  signal?: AbortSignal;
}): Promise<GeneratedQuiz> {
  const { result, config, remedialCount, onProgress, signal } = params;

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

  const rawJsonText = await callGeminiStreamGenerateContent({
    apiKey: config.apiKey,
    model: config.model,
    effort: config.effort,
    systemInstruction,
    parts: [{ text: userPrompt }],
    responseSchema,
    targetQuestionCount: remedialCount,
    onProgress,
    signal,
  });

  onProgress?.({
    stage: 'validating',
    message: 'Memvalidasi paket soal remedial',
    detail: 'Memeriksa integritas soal & pembahasan...',
    generatedQuestionCount: remedialCount,
    targetQuestionCount: remedialCount,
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
    shuffleQuestions: config.shuffleQuestions,
    shuffleOptions: config.shuffleOptions,
  });
}

export async function evaluateOpenAnswersWithAI(params: {
  quiz: GeneratedQuiz;
  answers: UserAnswerMap;
  config: QuizConfig;
  onProgress?: (progress: EvaluationProgress) => void;
  signal?: AbortSignal;
}): Promise<QuestionEvaluation[]> {
  const { quiz, answers, config, onProgress, signal } = params;
  const totalCount = quiz.questions.length;
  const answeredCount = quiz.questions.filter((q) => {
    const val = answers[q.id];
    return typeof val === 'string' && val.trim().length > 0;
  }).length;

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
    });
  }, 2400);

  let rawJsonText: string;
  try {
    rawJsonText = await callGeminiGenerateContent({
      apiKey: config.apiKey,
      model: config.model,
      effort: config.effort,
      systemInstruction,
      parts: [{ text: userPrompt }],
      responseSchema,
      signal,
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
  signal?: AbortSignal;
}): Promise<QuestionEvaluation> {
  const { quiz, question, userAnswer, config, signal } = params;
  const { systemInstruction, userPrompt, responseSchema } = buildSingleQuestionEvaluationPrompt(
    quiz,
    question,
    userAnswer,
    config
  );

  const rawJsonText = await callGeminiGenerateContent({
    apiKey: config.apiKey,
    model: config.model,
    effort: config.effort,
    systemInstruction,
    parts: [{ text: userPrompt }],
    responseSchema,
    signal,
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
