import { getEffortApiValue } from '../constants/models';
import type {
  EvaluationProgress,
  GeneratedQuiz,
  GenerationProgress,
  QuestionEvaluation,
  QuizConfig,
  QuizQuestion,
  UploadedMaterial,
  UserAnswerMap,
} from '../types/quiz';
import { fileToBase64 } from './fileProcessor';
import {
  deleteGeminiFile,
  uploadToGeminiFiles,
  type GeminiUploadedFileRef,
} from './geminiFiles';
import { buildEvaluationPrompts, buildQuizGenerationPrompts } from './promptBuilder';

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

function normalizeQuizQuestions(
  rawQuestions: QuizQuestion[],
  config: QuizConfig
): QuizQuestion[] {
  return rawQuestions.map((q, idx) => {
    const base: QuizQuestion = {
      id: idx + 1,
      question: String(q.question ?? '').trim(),
      explanation: String(q.explanation ?? '').trim() || 'Pembahasan tidak tersedia.',
    };

    if (config.quizType === 'multiple_choice') {
      const rawOpts = Array.isArray(q.options) ? q.options.map((o) => String(o).trim()) : [];
      while (rawOpts.length < 5) {
        rawOpts.push(`Opsi ${rawOpts.length + 1}`);
      }
      const options = rawOpts.slice(0, 5);
      const rawIdx = typeof q.correctOptionIndex === 'number' ? Math.round(q.correctOptionIndex) : 0;
      const correctOptionIndex = Math.min(4, Math.max(0, rawIdx));
      return { ...base, options, correctOptionIndex };
    }

    if (config.quizType === 'true_false') {
      return {
        ...base,
        correctBoolean: Boolean(q.correctBoolean),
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
  materials: UploadedMaterial[];
  config: QuizConfig;
  onProgress?: (progress: GenerationProgress) => void;
  signal?: AbortSignal;
}): Promise<GeneratedQuiz> {
  const { topic, materials, config, onProgress, signal } = params;
  const readyMaterials = materials.filter((m) => m.status === 'ready');
  const uploadedRefs: GeminiUploadedFileRef[] = [];

  try {
    onProgress?.({
      stage: 'preparing',
      message: 'Menyiapkan materi dan parameter kuis',
      detail: 'Menyusun konteks sumber dan kalibrasi instruksi AI...',
    });

    const parts: GeminiContentPart[] = [];
    const nativeFiles = readyMaterials.filter((m) => m.isNativeMultimodal);

    for (let i = 0; i < nativeFiles.length; i++) {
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
          }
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
      config
    );

    parts.push({ text: userPrompt });

    onProgress?.({
      stage: 'analyzing',
      message: 'Menganalisis inti materi & struktur konsep',
      detail: 'Model AI sedang memetakan topik kunci dan tingkat kedalaman soal...',
    });

    // Advance perceived pipeline stage gently during long reasoning
    const stageTimer = window.setTimeout(() => {
      onProgress?.({
        stage: 'generating',
        message: `Merangkai ${config.questionCount} soal & pembahasan lengkap`,
        detail: 'Menyusun pertanyaan presisi beserta pembahasan terintegrasi...',
      });
    }, 3200);

    let rawJsonText: string;
    try {
      rawJsonText = await callGeminiGenerateContent({
        apiKey: config.apiKey,
        model: config.model,
        effort: config.effort,
        systemInstruction,
        parts,
        responseSchema,
        signal,
      });
    } finally {
      window.clearTimeout(stageTimer);
    }

    onProgress?.({
      stage: 'validating',
      message: 'Memvalidasi format soal & kunci jawaban',
      detail: 'Memeriksa integritas setiap butir pertanyaan dan pembahasan...',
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

    return {
      title: String(parsed.title ?? '').trim() || (topic.trim().slice(0, 60) || 'Kuis AI QuizLab'),
      summary: String(parsed.summary ?? '').trim(),
      quizType: config.quizType,
      language: config.language,
      questions,
      createdAt: Date.now(),
    };
  } finally {
    // Clean up temporary Gemini Files API uploads best-effort
    if (uploadedRefs.length > 0) {
      await Promise.allSettled(
        uploadedRefs.map((ref) => deleteGeminiFile(ref.name, config.apiKey))
      );
    }
  }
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
