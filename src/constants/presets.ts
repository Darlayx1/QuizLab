import type { QuizConfig, QuizType } from '../types/quiz';

export interface QuizTypeMeta {
  id: QuizType;
  label: string;
  shortLabel: string;
  description: string;
  evaluationLabel: string;
}

export const QUIZ_TYPES: readonly QuizTypeMeta[] = [
  {
    id: 'multiple_choice',
    label: 'Pilihan Ganda',
    shortLabel: 'PG (5 Opsi)',
    description: '5 pilihan jawaban (A–E) dengan satu kunci paling tepat.',
    evaluationLabel: 'Penilaian Instan',
  },
  {
    id: 'true_false',
    label: 'Benar atau Salah',
    shortLabel: 'Benar / Salah',
    description: 'Verifikasi ketepatan pernyataan secara cepat dan presisi.',
    evaluationLabel: 'Penilaian Instan',
  },
  {
    id: 'short_answer',
    label: 'Isian Singkat',
    shortLabel: 'Isian Singkat',
    description: 'Jawaban ringkas & padat yang dinilai langsung oleh AI.',
    evaluationLabel: 'Evaluasi AI',
  },
  {
    id: 'essay',
    label: 'Esai',
    shortLabel: 'Esai',
    description: 'Uraian mendalam dengan penilaian rubrik & umpan balik AI.',
    evaluationLabel: 'Evaluasi AI',
  },
] as const;

export const QUESTION_COUNT_PRESETS = [5, 10, 15, 20] as const;

export const DURATION_PRESETS = [5, 10, 15, 20, 30, 45, 60] as const;

export const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E'] as const;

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
  navigationMode: 'free',
  durationMode: 'unlimited', // Default: tidak terbatas
  durationMinutes: null,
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
