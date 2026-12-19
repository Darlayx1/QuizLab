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
