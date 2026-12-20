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

export interface StarterTopicQuest {
  id: string;
  topic: string;
  label: string;
  category: string;
  tone: 'sky' | 'indigo' | 'emerald' | 'amber' | 'violet' | 'fuchsia';
  featured?: boolean;
}

export const STARTER_TOPIC_QUESTS: readonly StarterTopicQuest[] = [
  {
    id: 'thermo',
    topic: 'Termodinamika Hukum I & II',
    label: 'Termodinamika',
    category: 'Fisika',
    tone: 'sky',
    featured: true,
  },
  {
    id: 'microservices',
    topic: 'Arsitektur Microservices & API Gateway',
    label: 'Microservices',
    category: 'Teknologi',
    tone: 'indigo',
    featured: true,
  },
  {
    id: 'photosynthesis',
    topic: 'Fotosintesis & Respirasi Seluler',
    label: 'Biologi Sel',
    category: 'Biologi',
    tone: 'emerald',
    featured: true,
  },
  {
    id: 'diponegoro',
    topic: 'Sejarah Perang Diponegoro (1825–1830)',
    label: 'Perang Diponegoro',
    category: 'Sejarah',
    tone: 'amber',
    featured: true,
  },
  {
    id: 'macroecon',
    topic: 'Kebijakan Moneter, Inflasi & Suku Bunga',
    label: 'Makroekonomi',
    category: 'Ekonomi',
    tone: 'violet',
    featured: true,
  },
  {
    id: 'algorithms',
    topic: 'Struktur Data, Graf & Kompleksitas Big-O',
    label: 'Algoritma & Graf',
    category: 'Teknologi',
    tone: 'indigo',
  },
  {
    id: 'neuroscience',
    topic: 'Anatomi Sistem Saraf & Transmisi Sinapsis',
    label: 'Sistem Saraf',
    category: 'Biologi',
    tone: 'emerald',
  },
  {
    id: 'cognitive-bias',
    topic: 'Psikologi Kognitif & Bias Pengambilan Keputusan',
    label: 'Bias Kognitif',
    category: 'Psikologi',
    tone: 'fuchsia',
  },
  {
    id: 'sql-tuning',
    topic: 'SQL Indexing, Normalisasi & Optimasi Query',
    label: 'SQL & Indexing',
    category: 'Teknologi',
    tone: 'sky',
  },
  {
    id: 'industrial-rev',
    topic: 'Revolusi Industri 4.0 & Transformasi Digital',
    label: 'Revolusi Industri',
    category: 'Sejarah',
    tone: 'amber',
  },
] as const;

export interface MaterialReadinessTelemetry {
  /** 0 to 4 stepped power bars */
  level: 0 | 1 | 2 | 3 | 4;
  tierLabel: string;
  tone: 'zinc' | 'sky' | 'indigo' | 'emerald' | 'violet';
  densityLabel: 'Kosong' | 'Singkat' | 'Ideal' | 'Kaya Materi';
  summaryHint: string;
  activeSlotCount: number;
}

export function computeMaterialReadiness(params: {
  hasTopic: boolean;
  contextWords: number;
  readyFileCount: number;
  nativeMultimodalCount: number;
}): MaterialReadinessTelemetry {
  const { hasTopic, contextWords, readyFileCount, nativeMultimodalCount } = params;
  const hasContext = contextWords > 0;
  const hasFiles = readyFileCount > 0;
  const activeSlotCount = (hasTopic ? 1 : 0) + (hasContext ? 1 : 0) + (hasFiles ? 1 : 0);

  const densityLabel: MaterialReadinessTelemetry['densityLabel'] = !hasContext
    ? 'Kosong'
    : contextWords < 40
      ? 'Singkat'
      : contextWords < 250
        ? 'Ideal'
        : 'Kaya Materi';

  if (activeSlotCount === 0) {
    return {
      level: 0,
      tierLabel: 'Menunggu Bahan',
      tone: 'zinc',
      densityLabel,
      summaryHint: 'Isi topik, tempel catatan, atau jatuhkan file untuk mengaktifkan studio.',
      activeSlotCount: 0,
    };
  }

  let score = 0;
  if (hasTopic) score += 1;
  if (hasContext) score += contextWords >= 120 ? 2 : 1;
  if (hasFiles) score += readyFileCount >= 2 || nativeMultimodalCount > 0 ? 2 : 1.5;

  if (nativeMultimodalCount > 0 && (hasTopic || hasContext || readyFileCount >= 2)) {
    return {
      level: 4,
      tierLabel: 'Multimodal Pro',
      tone: 'violet',
      densityLabel,
      summaryHint: 'AI memadukan media multimodal dengan konteks Anda untuk soal super presisi.',
      activeSlotCount,
    };
  }

  if (score >= 3.5 || activeSlotCount === 3) {
    return {
      level: 4,
      tierLabel: 'Siap Maksimal',
      tone: 'violet',
      densityLabel,
      summaryHint: 'Kombinasi lengkap — siap menghasilkan evaluasi mendalam dan variatif.',
      activeSlotCount,
    };
  }

  if (score >= 2.5) {
    return {
      level: 3,
      tierLabel: 'Materi Kaya',
      tone: 'emerald',
      densityLabel,
      summaryHint: 'Bahan cukup kaya untuk soal analitis, studi kasus, dan pengecoh tajam.',
      activeSlotCount,
    };
  }

  if (score >= 1.5) {
    return {
      level: 2,
      tierLabel: 'Terarah',
      tone: 'indigo',
      densityLabel,
      summaryHint: 'Fokus materi jelas. Tambahkan catatan atau file bila ingin referensi lebih ketat.',
      activeSlotCount,
    };
  }

  return {
    level: 1,
    tierLabel: 'Siap Dasar',
    tone: 'sky',
    densityLabel,
    summaryHint: 'Sudah siap lanjut ke konfigurasi, atau lengkapi dengan catatan & lampiran.',
    activeSlotCount,
  };
}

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
