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
    id: 'odd_one_out',
    label: 'Cari Sang Penyusup',
    shortLabel: 'Penyusup',
    description: 'Temukan 1 item yang menyimpang dari pola kesamaan tersembunyi.',
    detailHint: 'Melatih penalaran induktif dan abstraksi pola dalam sekali pilih.',
    evaluationLabel: 'Penilaian Instan',
    evaluationKind: 'instant',
    supportsPartialCredit: false,
    badgeText: 'Induktif · Pola',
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
    id: 'categorization',
    label: 'Pengelompokan',
    shortLabel: 'Kelompokkan',
    description: 'Kelompokkan 5–8 item ke dalam 2–3 kategori yang paling tepat.',
    detailHint: 'Menguji taksonomi & pembedaan ciri konsep dengan skor parsial per item.',
    evaluationLabel: 'Nilai Parsial Instan',
    evaluationKind: 'partial_instant',
    supportsPartialCredit: true,
    badgeText: 'Taksonomi · Parsial',
  },
  {
    id: 'cloze',
    label: 'Lengkapi Rumpang',
    shortLabel: 'Rumpang',
    description: 'Isi 2–4 bagian kosong dalam konteks utuh dari bank kata berpengecoh.',
    detailHint: 'Tap-to-fill tanpa mengetik; menguji pemahaman struktur dan konteks.',
    evaluationLabel: 'Nilai Parsial Instan',
    evaluationKind: 'partial_instant',
    supportsPartialCredit: true,
    badgeText: 'Bank Kata · Parsial',
  },
  {
    id: 'assertion_reason',
    label: 'Sebab–Akibat',
    shortLabel: 'Sebab–Akibat',
    description: 'Uji kebenaran Pernyataan, Alasan, dan keterkaitan kausalitas keduanya.',
    detailHint: 'Toggle terstruktur dengan matriks skor 3 komponen tanpa opsi A–E rumit.',
    evaluationLabel: 'Nilai Parsial Instan',
    evaluationKind: 'partial_instant',
    supportsPartialCredit: true,
    badgeText: 'Logika · Kausal',
  },
  {
    id: 'scale_estimation',
    label: 'Estimasi Skala',
    shortLabel: 'Estimasi Skala',
    description: 'Geser penggaris skala untuk memperkirakan angka, tahun, atau besaran.',
    detailHint: 'Melatih intuisi angka dengan penilaian zona toleransi presisi & dekat.',
    evaluationLabel: 'Nilai Parsial Instan',
    evaluationKind: 'partial_instant',
    supportsPartialCredit: true,
    badgeText: 'Toleransi · Skala',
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

export const MIN_TOTAL_DURATION_MINUTES = 1;
export const MAX_TOTAL_DURATION_MINUTES = 600;
export const MIN_PER_QUESTION_SECONDS = 5;
export const MAX_PER_QUESTION_SECONDS = 1800;

/**
 * Smart default duration in seconds per question based on quiz type:
 * - Pilihan Ganda: 60 detik
 * - Benar/Salah: 30 detik
 * - Cari Sang Penyusup: 45 detik
 * - Estimasi Skala: 45 detik
 * - Lengkapi Rumpang: 75 detik
 * - Sebab–Akibat: 75 detik
 * - Isian Singkat: 90 detik
 * - Mengurutkan: 90 detik
 * - Pengelompokan: 90 detik
 * - Menjodohkan: 120 detik
 * - Esai: 600 detik (10 menit)
 */
export const SMART_PER_QUESTION_SECONDS: Record<QuizType, number> = {
  multiple_choice: 60,
  true_false: 30,
  odd_one_out: 45,
  scale_estimation: 45,
  cloze: 75,
  assertion_reason: 75,
  short_answer: 90,
  ordering: 90,
  categorization: 90,
  matching: 120,
  essay: 600,
};

export function getSmartPerQuestionSeconds(type: QuizType): number {
  return SMART_PER_QUESTION_SECONDS[type];
}

export function getSmartTotalDurationMinutes(type: QuizType, questionCount: number): number {
  const safeCount = Math.max(1, Math.min(50, Math.round(questionCount)));
  const totalSec = SMART_PER_QUESTION_SECONDS[type] * safeCount;
  return Math.min(
    MAX_TOTAL_DURATION_MINUTES,
    Math.max(MIN_TOTAL_DURATION_MINUTES, Math.ceil(totalSec / 60))
  );
}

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

export type WritingStyleCategory =
  | 'Akademik'
  | 'Analitis'
  | 'Profesional'
  | 'Komunikatif'
  | 'Kreatif';

export interface WritingStylePresetItem {
  phrase: string;
  category: WritingStyleCategory;
}

export const WRITING_STYLE_CATEGORIES: readonly WritingStyleCategory[] = [
  'Akademik',
  'Analitis',
  'Profesional',
  'Komunikatif',
  'Kreatif',
] as const;

/**
 * Curated 50 single-phrase writing style presets (10 per category).
 */
export const WRITING_STYLE_PRESETS: readonly WritingStylePresetItem[] = [
  // Akademik (10)
  { phrase: 'Formal akademis', category: 'Akademik' },
  { phrase: 'Studi kasus UTBK / HOTS', category: 'Akademik' },
  { phrase: 'Ilmiah berbasis riset', category: 'Akademik' },
  { phrase: 'Olimpiade sains kompetitif', category: 'Akademik' },
  { phrase: 'Gaya buku teks universitas', category: 'Akademik' },
  { phrase: 'Gaya ujian CPNS & kedinasan', category: 'Akademik' },
  { phrase: 'Gaya sertifikasi internasional', category: 'Akademik' },
  { phrase: 'Presisi matematis ketat', category: 'Akademik' },
  { phrase: 'Historis & kronologis', category: 'Akademik' },
  { phrase: 'Sintesis multidisiplin', category: 'Akademik' },

  // Analitis (10)
  { phrase: 'Sokratik & analitis', category: 'Analitis' },
  { phrase: 'Kritis & argumentatif', category: 'Analitis' },
  { phrase: 'Penalaran logika formal', category: 'Analitis' },
  { phrase: 'Berbasis data & statistik', category: 'Analitis' },
  { phrase: 'Debat pro dan kontra', category: 'Analitis' },
  { phrase: 'Komparatif lintas konsep', category: 'Analitis' },
  { phrase: 'Pemikiran tingkat pertama', category: 'Analitis' },
  { phrase: 'Eksperimental & laboratorium', category: 'Analitis' },
  { phrase: 'Filosofis & reflektif', category: 'Analitis' },
  { phrase: 'Evaluasi sebab akibat', category: 'Analitis' },

  // Profesional (10)
  { phrase: 'Teknis profesional', category: 'Profesional' },
  { phrase: 'Diagnostik klinis', category: 'Profesional' },
  { phrase: 'Simulasi wawancara kerja', category: 'Profesional' },
  { phrase: 'Praktis dunia kerja', category: 'Profesional' },
  { phrase: 'Kasus hukum & regulasi', category: 'Profesional' },
  { phrase: 'Konsultan bisnis strategis', category: 'Profesional' },
  { phrase: 'Pemecahan masalah rekayasa', category: 'Profesional' },
  { phrase: 'Audit kualitas & kepatuhan', category: 'Profesional' },
  { phrase: 'Debugging & analisis kode', category: 'Profesional' },
  { phrase: 'Analisis pasar & finansial', category: 'Profesional' },

  // Komunikatif (10)
  { phrase: 'Santai & komunikatif', category: 'Komunikatif' },
  { phrase: 'Ringkas & to-the-point', category: 'Komunikatif' },
  { phrase: 'Pedagogis ramah pemula', category: 'Komunikatif' },
  { phrase: 'Mentor membimbing bertahap', category: 'Komunikatif' },
  { phrase: 'Analogi kehidupan sehari-hari', category: 'Komunikatif' },
  { phrase: 'Percakapan teman belajar', category: 'Komunikatif' },
  { phrase: 'Jurnalistik investigatif', category: 'Komunikatif' },
  { phrase: 'Kebijakan publik & sosial', category: 'Komunikatif' },
  { phrase: 'Kuis cepat cerdas cermat', category: 'Komunikatif' },
  { phrase: 'Evaluasi proyek nyata', category: 'Komunikatif' },

  // Kreatif (10)
  { phrase: 'Naratif bercerita', category: 'Kreatif' },
  { phrase: 'Humor ringan & cerdas', category: 'Kreatif' },
  { phrase: 'Gamifikasi misi petualangan', category: 'Kreatif' },
  { phrase: 'Skenario krisis darurat', category: 'Kreatif' },
  { phrase: 'Detektif mencari anomali', category: 'Kreatif' },
  { phrase: 'Kreatif berbasis skenario', category: 'Kreatif' },
  { phrase: 'Eksploratif penuh rasa ingin tahu', category: 'Kreatif' },
  { phrase: 'Desain produk & pengalaman', category: 'Kreatif' },
  { phrase: 'Literatur klasik elegan', category: 'Kreatif' },
  { phrase: 'Tantangan teka-teki logika', category: 'Kreatif' },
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
  difficulty: null, // Default: adaptif
  studyMode: 'exam', // Default: Mode Ujian
  navigationMode: 'free',
  durationMode: 'unlimited', // Default: tanpa batas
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

export function isDeterministicQuizType(type: QuizType): boolean {
  return type !== 'short_answer' && type !== 'essay';
}

export function supportsPartialStatus(type: QuizType): boolean {
  return (
    type === 'ordering' ||
    type === 'matching' ||
    type === 'categorization' ||
    type === 'cloze' ||
    type === 'assertion_reason' ||
    type === 'scale_estimation' ||
    type === 'short_answer' ||
    type === 'essay'
  );
}

export function formatPerQuestionSeconds(seconds: number): string {
  const safe = Math.max(0, Math.round(seconds));
  if (safe < 60) {
    return `${safe} dtk`;
  }
  const mins = Math.floor(safe / 60);
  const rem = safe % 60;
  if (rem === 0) {
    return `${mins} mnt`;
  }
  return `${mins} mnt ${rem} dtk`;
}

export function formatTotalMinutesHuman(minutes: number): string {
  const safe = Math.max(0, Math.round(minutes));
  if (safe < 60) {
    return `${safe} menit`;
  }
  const hrs = Math.floor(safe / 60);
  const rem = safe % 60;
  return rem === 0 ? `${hrs} jam` : `${hrs} jam ${rem} mnt`;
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

  const smartBaseSec = getSmartPerQuestionSeconds(config.quizType);
  const isPerQ =
    config.durationMode !== 'unlimited' &&
    config.navigationMode === 'sequential' &&
    config.durationScope === 'per_question' &&
    config.perQuestionSeconds !== null;

  if (isPerQ && config.perQuestionSeconds !== null) {
    score += config.perQuestionSeconds <= smartBaseSec * 0.65 ? 1.1 : 0.6;
  } else if (config.durationMode !== 'unlimited' && config.durationMinutes !== null) {
    const secPerQ = (config.durationMinutes * 60) / Math.max(1, config.questionCount);
    score += secPerQ <= smartBaseSec * 0.7 ? 0.9 : 0.4;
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

  // Dynamic duration estimate aligned with smart per-question defaults
  let estimatedTimeText: string;
  if (isPerQ && config.perQuestionSeconds !== null) {
    const maxMin = Math.max(1, Math.ceil((config.perQuestionSeconds * config.questionCount) / 60));
    estimatedTimeText = `Maks ~${maxMin} mnt`;
  } else if (config.durationMode !== 'unlimited' && config.durationMinutes !== null) {
    estimatedTimeText = `Batas ${config.durationMinutes} mnt`;
  } else {
    const estMin = getSmartTotalDurationMinutes(config.quizType, config.questionCount);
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
