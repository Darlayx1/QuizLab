import type { QuizConfig, QuizType, SourceStrictness } from '../types/quiz';

export interface QuizTypeMeta {
  id: QuizType;
  label: string;
  shortLabel: string;
  description: string;
  detailHint: string;
  evaluationLabel: string;
  evaluationKind: 'instant' | 'partial_instant' | 'ai_partial';
  supportsPartialCredit: boolean;
  badgeText?: string;
}

export const QUIZ_TYPES: readonly QuizTypeMeta[] = [
  {
    id: 'multiple_choice',
    label: 'Pilihan Ganda',
    shortLabel: 'PG (5 Opsi)',
    description: '5 pilihan jawaban (A–E) dengan satu kunci paling tepat.',
    detailHint: 'Cocok untuk uji pemahaman cepat, tryout, dan ketepatan konsep.',
    evaluationLabel: 'Penilaian Instan',
    evaluationKind: 'instant',
    supportsPartialCredit: false,
    badgeText: 'A–E (5 Opsi)',
  },
  {
    id: 'true_false',
    label: 'Benar atau Salah',
    shortLabel: 'Benar / Salah',
    description: 'Verifikasi ketepatan pernyataan secara cepat dan presisi.',
    detailHint: 'Ideal untuk mendeteksi miskonsepsi dan klaim faktual.',
    evaluationLabel: 'Penilaian Instan',
    evaluationKind: 'instant',
    supportsPartialCredit: false,
    badgeText: 'Biner · Cepat',
  },
  {
    id: 'ordering',
    label: 'Mengurutkan',
    shortLabel: 'Mengurutkan',
    description: 'Susun tahapan, kronologi, atau langkah logis sesuai urutan tepat.',
    detailHint: 'Mendukung seret & lepas (drag & drop) dengan nilai parsial otomatis.',
    evaluationLabel: 'Nilai Parsial Instan',
    evaluationKind: 'partial_instant',
    supportsPartialCredit: true,
    badgeText: 'Nilai Parsial',
  },
  {
    id: 'matching',
    label: 'Menjodohkan',
    shortLabel: 'Menjodohkan',
    description: 'Pasangkan konsep, istilah, atau premis dengan padanan yang tepat.',
    detailHint: 'Penilaian proporsional per pasangan tepat dengan status sebagian tepat.',
    evaluationLabel: 'Nilai Parsial Instan',
    evaluationKind: 'partial_instant',
    supportsPartialCredit: true,
    badgeText: 'Nilai Parsial',
  },
  {
    id: 'short_answer',
    label: 'Isian Singkat',
    shortLabel: 'Isian Singkat',
    description: 'Jawaban ringkas & padat yang dinilai langsung oleh AI.',
    detailHint: 'Mengenali sinonim dan padanan konsep dengan skor 0–100.',
    evaluationLabel: 'Evaluasi AI',
    evaluationKind: 'ai_partial',
    supportsPartialCredit: true,
  },
  {
    id: 'essay',
    label: 'Esai',
    shortLabel: 'Esai',
    description: 'Uraian mendalam dengan penilaian rubrik, skor parsial & umpan balik AI.',
    detailHint: 'Menilai kedalaman analisis, kelengkapan argumen, dan struktur.',
    evaluationLabel: 'Evaluasi AI · Parsial',
    evaluationKind: 'ai_partial',
    supportsPartialCredit: true,
    badgeText: 'Rubrik AI',
  },
] as const;

export const QUESTION_COUNT_PRESETS = [5, 10, 15, 20] as const;

export const DURATION_PRESETS = [5, 10, 15, 20, 30, 45, 60] as const;

export const PER_QUESTION_SECOND_PRESETS = [15, 30, 45, 60, 90, 120] as const;

export const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E'] as const;

export interface SourceStrictnessOption {
  id: SourceStrictness;
  label: string;
  shortLabel: string;
  description: string;
}

export const SOURCE_STRICTNESS_OPTIONS: readonly SourceStrictnessOption[] = [
  {
    id: 'supporting',
    label: 'Sumber Pendukung',
    shortLabel: 'Pendukung',
    description: 'Konteks & file menjadi pelengkap di samping pengetahuan luas mengenai topik.',
  },
  {
    id: 'prioritized',
    label: 'Referensi Diprioritaskan',
    shortLabel: 'Diprioritaskan',
    description: 'Fokus utama pada konteks & file terlampir, diperkaya wawasan relevan bila perlu.',
  },
  {
    id: 'strict_only',
    label: 'Hanya dari Sumber Ini',
    shortLabel: 'Hanya Sumber',
    description: 'Seluruh soal, kunci, dan pembahasan diambil ketat 100% dari materi terlampir.',
  },
] as const;

export const WRITING_STYLE_SUGGESTIONS = [
  'Formal akademis',
  'Studi kasus UTBK / HOTS',
  'Santai & komunikatif',
  'Sokratik & analitis',
  'Teknis profesional',
] as const;

export const ACCEPTED_FILE_EXTENSIONS = [
  // Images
  '.png', '.jpg', '.jpeg', '.webp', '.gif', '.bmp', '.heic', '.heif', '.svg',
  // Video
  '.mp4', '.webm', '.mov', '.avi', '.mkv', '.mpeg', '.mpg', '.3gp', '.flv', '.m4v',
  // Audio
  '.mp3', '.wav', '.aac', '.flac', '.ogg', '.m4a', '.opus', '.wma',
  // Documents & Office
  '.pdf', '.docx', '.pptx', '.xlsx', '.odt', '.epub', '.rtf', '.txt', '.md', '.markdown', '.csv', '.tsv',
  // Data & Code
  '.json', '.xml', '.yaml', '.yml', '.html', '.htm', '.css', '.js', '.jsx', '.ts', '.tsx',
  '.py', '.java', '.c', '.cpp', '.h', '.cs', '.go', '.rs', '.php', '.rb', '.swift', '.kt', '.sql', '.sh',
].join(',');

export const DEFAULT_QUIZ_CONFIG: QuizConfig = {
  quizType: 'multiple_choice',
  questionCount: 10,
  difficulty: null, // Default: diabaikan
  studyMode: 'exam', // Default: Mode Ujian
  navigationMode: 'free',
  durationMode: 'unlimited', // Default: tidak terbatas
  durationScope: 'total',
  durationMinutes: null,
  perQuestionSeconds: null,
  shuffleQuestions: false,
  shuffleOptions: false,
  sourceStrictness: 'prioritized',
  language: 'id',
  writingStyle: '',
  additionalInstructions: '',
  restrictions: '',
  apiKey: '',
  model: 'gemini-helium', // Default: Gemini 4 Helium
  effort: 'medium', // Default: Medium
};

export function getQuizTypeMeta(type: QuizType): QuizTypeMeta {
  return QUIZ_TYPES.find((q) => q.id === type) ?? QUIZ_TYPES[0];
}

export function getSourceStrictnessMeta(mode: SourceStrictness): SourceStrictnessOption {
  return SOURCE_STRICTNESS_OPTIONS.find((item) => item.id === mode) ?? SOURCE_STRICTNESS_OPTIONS[1];
}

export function supportsPartialStatus(type: QuizType): boolean {
  return (
    type === 'ordering' ||
    type === 'matching' ||
    type === 'short_answer' ||
    type === 'essay'
  );
}

export function formatPerQuestionSeconds(seconds: number): string {
  if (seconds >= 60 && seconds % 60 === 0) {
    return `${seconds / 60} mnt`;
  }
  return `${seconds} dtk`;
}

export interface QuickScenarioPreset {
  id: 'latihan' | 'cepat' | 'ujian' | 'pakar';
  label: string;
  tagline: string;
  tone: 'emerald' | 'amber' | 'indigo' | 'rose';
  patch: Partial<QuizConfig>;
}

export const QUICK_SCENARIO_PRESETS: readonly QuickScenarioPreset[] = [
  {
    id: 'latihan',
    label: 'Latihan Santai',
    tagline: 'Mode Belajar · Tanpa timer · 10 soal',
    tone: 'emerald',
    patch: {
      studyMode: 'learning',
      navigationMode: 'free',
      durationScope: 'total',
      durationMode: 'unlimited',
      durationMinutes: null,
      perQuestionSeconds: null,
      questionCount: 10,
      difficulty: null,
      shuffleQuestions: false,
      shuffleOptions: false,
    },
  },
  {
    id: 'cepat',
    label: 'Tantangan Cepat',
    tagline: 'Sekuensial · 30 dtk/soal · 10 soal',
    tone: 'amber',
    patch: {
      studyMode: 'exam',
      navigationMode: 'sequential',
      durationScope: 'per_question',
      durationMode: 'preset',
      durationMinutes: null,
      perQuestionSeconds: 30,
      questionCount: 10,
      difficulty: 5,
      shuffleQuestions: true,
      shuffleOptions: true,
    },
  },
  {
    id: 'ujian',
    label: 'Simulasi Ujian',
    tagline: 'Mode Ujian · 20 mnt · 20 soal · Acak',
    tone: 'indigo',
    patch: {
      studyMode: 'exam',
      navigationMode: 'free',
      durationScope: 'total',
      durationMode: 'preset',
      durationMinutes: 20,
      perQuestionSeconds: null,
      questionCount: 20,
      difficulty: 6,
      shuffleQuestions: true,
      shuffleOptions: true,
    },
  },
  {
    id: 'pakar',
    label: 'Uji Pakar',
    tagline: 'Level 8 · Sekuensial · 15 soal',
    tone: 'rose',
    patch: {
      studyMode: 'exam',
      navigationMode: 'sequential',
      durationScope: 'per_question',
      durationMode: 'preset',
      durationMinutes: null,
      perQuestionSeconds: 45,
      questionCount: 15,
      difficulty: 8,
      shuffleQuestions: true,
      shuffleOptions: true,
    },
  },
] as const;

export function matchQuickScenarioPreset(config: QuizConfig): QuickScenarioPreset['id'] | null {
  for (const preset of QUICK_SCENARIO_PRESETS) {
    const p = preset.patch;
    const isPerQ = p.navigationMode === 'sequential' && p.durationScope === 'per_question';
    const matches =
      config.studyMode === p.studyMode &&
      config.navigationMode === p.navigationMode &&
      config.durationScope === p.durationScope &&
      config.questionCount === p.questionCount &&
      config.difficulty === p.difficulty &&
      config.shuffleQuestions === p.shuffleQuestions &&
      (config.quizType !== 'multiple_choice' || config.shuffleOptions === p.shuffleOptions) &&
      (isPerQ
        ? config.perQuestionSeconds === p.perQuestionSeconds
        : config.durationMode === p.durationMode && config.durationMinutes === p.durationMinutes);

    if (matches) return preset.id;
  }
  return null;
}

export interface ChallengeTelemetry {
  /** 1 to 5 intensity meter bars */
  intensityLevel: 1 | 2 | 3 | 4 | 5;
  intensityLabel: string;
  intensityTone: 'emerald' | 'sky' | 'indigo' | 'amber' | 'rose';
  estimatedTimeText: string;
  assistLabel: string;
}

export function computeChallengeTelemetry(config: QuizConfig): ChallengeTelemetry {
  let score = 0;

  // Difficulty weight
  if (config.difficulty === null) {
    score += 1.4;
  } else if (config.difficulty <= 2) {
    score += 0.6;
  } else if (config.difficulty <= 4) {
    score += 1.5;
  } else if (config.difficulty <= 6) {
    score += 2.4;
  } else if (config.difficulty <= 8) {
    score += 3.4;
  } else {
    score += 4.2;
  }

  if (config.studyMode === 'exam') score += 0.8;
  if (config.navigationMode === 'sequential') score += 0.7;

  const isPerQ =
    config.navigationMode === 'sequential' &&
    config.durationScope === 'per_question' &&
    config.perQuestionSeconds !== null;

  if (isPerQ && config.perQuestionSeconds !== null) {
    score += config.perQuestionSeconds <= 30 ? 1.0 : 0.6;
  } else if (config.durationMode !== 'unlimited' && config.durationMinutes !== null) {
    const secPerQ = (config.durationMinutes * 60) / Math.max(1, config.questionCount);
    score += secPerQ <= 45 ? 0.9 : 0.4;
  }

  let intensityLevel: 1 | 2 | 3 | 4 | 5;
  let intensityLabel: string;
  let intensityTone: ChallengeTelemetry['intensityTone'];

  if (score < 1.8) {
    intensityLevel = 1;
    intensityLabel = 'Santai';
    intensityTone = 'emerald';
  } else if (score < 2.9) {
    intensityLevel = 2;
    intensityLabel = 'Seimbang';
    intensityTone = 'sky';
  } else if (score < 4.1) {
    intensityLevel = 3;
    intensityLabel = 'Menantang';
    intensityTone = 'indigo';
  } else if (score < 5.3) {
    intensityLevel = 4;
    intensityLabel = 'Ketat';
    intensityTone = 'amber';
  } else {
    intensityLevel = 5;
    intensityLabel = 'Ekstrem';
    intensityTone = 'rose';
  }

  // Dynamic duration estimate
  let estimatedTimeText: string;
  if (isPerQ && config.perQuestionSeconds !== null) {
    const maxMin = Math.max(1, Math.ceil((config.perQuestionSeconds * config.questionCount) / 60));
    estimatedTimeText = `Maks ~${maxMin} mnt`;
  } else if (config.durationMode !== 'unlimited' && config.durationMinutes !== null) {
    estimatedTimeText = `Batas ${config.durationMinutes} mnt`;
  } else {
    const baseSecPerQ =
      config.quizType === 'essay'
        ? 150
        : config.quizType === 'short_answer' || config.quizType === 'matching' || config.quizType === 'ordering'
          ? 75
          : config.quizType === 'true_false'
            ? 30
            : 50;
    const estMin = Math.max(1, Math.round((baseSecPerQ * config.questionCount) / 60));
    estimatedTimeText = `Est. ~${estMin} mnt`;
  }

  const assistLabel =
    config.studyMode === 'learning'
      ? config.quizType === 'essay' || config.quizType === 'short_answer'
        ? 'Hint & Cek AI'
        : 'Hint & Instan'
      : 'Tanpa Bocoran';

  return {
    intensityLevel,
    intensityLabel,
    intensityTone,
    estimatedTimeText,
    assistLabel,
  };
}
