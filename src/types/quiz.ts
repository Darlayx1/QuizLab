export type AppStep = 'intake' | 'config' | 'generating' | 'taking' | 'evaluating' | 'results';

export type QuizType = 'multiple_choice' | 'true_false' | 'short_answer' | 'essay';

export type DifficultyLevel = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;

export type NavigationMode = 'free' | 'sequential';

export type DurationMode = 'unlimited' | 'preset' | 'custom';

export type QuizLanguage = 'id' | 'en';

export type AIModelId = 'gemini-helium' | 'gemini-4-hydrogen';

export type AIEffortLevel = 'low' | 'medium' | 'high' | 'xhigh';

export type MaterialCategory =
  | 'image'
  | 'video'
  | 'audio'
  | 'pdf'
  | 'document'
  | 'spreadsheet'
  | 'presentation'
  | 'code'
  | 'text';

export interface UploadedMaterial {
  id: string;
  file: File;
  name: string;
  size: number;
  mimeType: string;
  category: MaterialCategory;
  /** Preview URL for images (object URL) */
  previewUrl?: string;
  /** Extracted text content for non-native document formats (DOCX, PPTX, XLSX, TXT, Code, etc.) */
  extractedText?: string;
  /** Whether file should be sent directly to Gemini as multimodal binary (image, video, audio, pdf) */
  isNativeMultimodal: boolean;
  /** Processing status during local file reading */
  status: 'processing' | 'ready' | 'error';
  errorMessage?: string;
}

export interface QuizConfig {
  quizType: QuizType;
  questionCount: number;
  /** null means ignored (default) */
  difficulty: DifficultyLevel | null;
  navigationMode: NavigationMode;
  durationMode: DurationMode;
  /** Minutes when durationMode is 'preset' or 'custom'; null when 'unlimited' */
  durationMinutes: number | null;
  language: QuizLanguage;
  /** Optional: omitted completely from prompt when blank */
  writingStyle: string;
  /** Optional: omitted completely from prompt when blank */
  additionalInstructions: string;
  /** Optional: omitted completely from prompt when blank */
  restrictions: string;
  apiKey: string;
  model: AIModelId;
  effort: AIEffortLevel;
}

export interface QuizQuestion {
  id: number;
  question: string;
  /** Exactly 5 options (A-E) when quizType === 'multiple_choice' */
  options?: string[];
  /** 0-4 index when quizType === 'multiple_choice' */
  correctOptionIndex?: number;
  /** true/false when quizType === 'true_false' */
  correctBoolean?: boolean;
  /** Model reference answer when quizType === 'short_answer' | 'essay' */
  referenceAnswer?: string;
  /** Key criteria points used by AI evaluator when quizType === 'short_answer' | 'essay' */
  gradingRubric?: string[];
  /** Detailed explanation generated in the same AI generation call */
  explanation: string;
}

export interface GeneratedQuiz {
  title: string;
  summary: string;
  quizType: QuizType;
  language: QuizLanguage;
  questions: QuizQuestion[];
  createdAt: number;
}

export type UserAnswerValue = number | boolean | string | null;

export interface UserAnswerMap {
  [questionId: number]: UserAnswerValue;
}

export type EvaluationStatus = 'correct' | 'partial' | 'incorrect' | 'unanswered';

export interface QuestionEvaluation {
  questionId: number;
  /** 0 to 100 */
  score: number;
  status: EvaluationStatus;
  feedback: string;
}

export interface QuizResult {
  quiz: GeneratedQuiz;
  config: QuizConfig;
  answers: UserAnswerMap;
  evaluations: QuestionEvaluation[];
  finalScore: number;
  correctCount: number;
  partialCount: number;
  incorrectCount: number;
  unansweredCount: number;
  elapsedSeconds: number;
  timedOut: boolean;
  completedAt: number;
}

export interface GenerationProgress {
  stage: 'preparing' | 'uploading' | 'analyzing' | 'generating' | 'validating';
  message: string;
  detail?: string;
  fileIndex?: number;
  fileTotal?: number;
}

export interface EvaluationProgress {
  stage: 'preparing' | 'scanning' | 'calibrating' | 'finalizing';
  message: string;
  detail?: string;
  answeredCount: number;
  totalCount: number;
}
