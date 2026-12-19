export type AppStep = 'intake' | 'config' | 'generating' | 'taking' | 'evaluating' | 'results';

export type QuizType =
  | 'multiple_choice'
  | 'true_false'
  | 'ordering'
  | 'matching'
  | 'short_answer'
  | 'essay';

export type DifficultyLevel = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;

export type NavigationMode = 'free' | 'sequential';

export type StudyMode = 'exam' | 'learning';

export type DurationMode = 'unlimited' | 'preset' | 'custom';

export type DurationScope = 'total' | 'per_question';

export type SourceStrictness = 'supporting' | 'prioritized' | 'strict_only';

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
  /** True when extracted text exceeded context cap and was truncated */
  wasTruncated?: boolean;
  /** Original character count before truncation */
  originalCharCount?: number;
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
  studyMode: StudyMode;
  navigationMode: NavigationMode;
  durationMode: DurationMode;
  /** 'total' for whole quiz duration, 'per_question' (sequential only) */
  durationScope: DurationScope;
  /** Minutes when durationScope === 'total' and durationMode is 'preset' or 'custom'; null when 'unlimited' */
  durationMinutes: number | null;
  /** Seconds per question when navigationMode === 'sequential' and durationScope === 'per_question' */
  perQuestionSeconds: number | null;
  /** Shuffle question order on start / retake */
  shuffleQuestions: boolean;
  /** Shuffle option order on multiple choice */
  shuffleOptions: boolean;
  /** How strictly AI should rely on materialContext / uploaded files when present */
  sourceStrictness: SourceStrictness;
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

export interface MatchingPair {
  left: string;
  right: string;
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
  /** Items in the exact CORRECT order when quizType === 'ordering' (4-6 items) */
  orderingItems?: string[];
  /** Shuffled initial indices into orderingItems for presentation */
  orderingDisplayOrder?: number[];
  /** Pairs in correct 1-to-1 matching when quizType === 'matching' (4-5 pairs) */
  matchingPairs?: MatchingPair[];
  /** Shuffled indices into matchingPairs for right-column presentation */
  matchingRightOrder?: number[];
  /** Model reference answer when quizType === 'short_answer' | 'essay' */
  referenceAnswer?: string;
  /** Key criteria points used by AI evaluator when quizType === 'short_answer' | 'essay' */
  gradingRubric?: string[];
  /** Optional progressive hint for Learning Mode */
  hint?: string;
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

export type MatchingAnswerMap = Record<number, number>;

export type UserAnswerValue =
  | number
  | boolean
  | string
  | number[]
  | MatchingAnswerMap
  | null;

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

export interface QuizAttemptSummary {
  completedAt: number;
  finalScore: number;
  correctCount: number;
  partialCount: number;
  incorrectCount: number;
  unansweredCount: number;
  elapsedSeconds: number;
  timedOut: boolean;
}

export interface QuizHistoryEntry {
  id: string;
  quiz: GeneratedQuiz;
  configSnapshot: Omit<QuizConfig, 'apiKey'>;
  lastResult: QuizResult;
  attempts: QuizAttemptSummary[];
  updatedAt: number;
}

export interface PersistedSessionState {
  version: number;
  savedAt: number;
  step: Extract<AppStep, 'intake' | 'config' | 'taking' | 'results'>;
  topic: string;
  materialContext: string;
  quiz: GeneratedQuiz | null;
  answers: UserAnswerMap;
  flaggedIds: number[];
  checkedQuestionIds: number[];
  instantEvaluations: Record<number, QuestionEvaluation>;
  currentIndex: number;
  elapsedSeconds: number;
  questionElapsedSeconds: number;
  awaitingEvalRetry: boolean;
  pendingEvalTimedOut: boolean;
  result: QuizResult | null;
}

export interface GenerationProgress {
  stage: 'preparing' | 'uploading' | 'analyzing' | 'generating' | 'validating';
  message: string;
  detail?: string;
  fileIndex?: number;
  fileTotal?: number;
  generatedQuestionCount?: number;
  targetQuestionCount?: number;
}

export interface EvaluationProgress {
  stage: 'preparing' | 'scanning' | 'calibrating' | 'finalizing';
  message: string;
  detail?: string;
  answeredCount: number;
  totalCount: number;
}
