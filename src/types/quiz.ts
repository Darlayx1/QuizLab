export type AppStep =
  | 'intake'
  | 'config'
  | 'generating'
  | 'ready'
  | 'taking'
  | 'evaluating'
  | 'results';

export type QuizType =
  | 'multiple_choice'
  | 'true_false'
  | 'odd_one_out'
  | 'ordering'
  | 'matching'
  | 'categorization'
  | 'cloze'
  | 'assertion_reason'
  | 'scale_estimation'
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

export interface CategorizationItem {
  text: string;
  /** 0-based index into question.categories */
  categoryIndex: number;
}

export type ScaleUnitPosition = 'prefix' | 'suffix';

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
  /** 2-3 mutually exclusive category labels when quizType === 'categorization' */
  categories?: string[];
  /** 5-8 items mapped to their exact categoryIndex when quizType === 'categorization' */
  categorizationItems?: CategorizationItem[];
  /** Shuffled indices into categorizationItems for presentation */
  categorizationDisplayOrder?: number[];
  /** Passage/statement/code snippet containing {{1}}, {{2}}, ... placeholders when quizType === 'cloze' */
  clozeTemplate?: string;
  /** Exact correct text for each blank (index 0 corresponds to {{1}}) when quizType === 'cloze' */
  clozeBlanks?: string[];
  /** Combined deduplicated word bank (correct blanks + distractors) when quizType === 'cloze' */
  clozeBank?: string[];
  /** Shuffled indices into clozeBank for presentation */
  clozeBankOrder?: number[];
  /** 4-5 concise items where all except one share a hidden trait when quizType === 'odd_one_out' */
  oddOneOutItems?: string[];
  /** Index of the single outlier item when quizType === 'odd_one_out' */
  oddOneOutIndex?: number;
  /** Concise description of the hidden unifying trait revealed after checking/review */
  oddOneOutSharedTrait?: string;
  /** Main assertion statement (A) when quizType === 'assertion_reason' */
  assertionText?: string;
  /** Supporting reason statement (R) when quizType === 'assertion_reason' */
  reasonText?: string;
  /** Truth value of assertionText when quizType === 'assertion_reason' */
  assertionTrue?: boolean;
  /** Truth value of reasonText when quizType === 'assertion_reason' */
  reasonTrue?: boolean;
  /** True only when both assertion and reason are true AND reason directly explains assertion */
  causalLink?: boolean;
  /** Lower bound of numeric scale when quizType === 'scale_estimation' */
  scaleMin?: number;
  /** Upper bound of numeric scale when quizType === 'scale_estimation' */
  scaleMax?: number;
  /** Clean step increment when quizType === 'scale_estimation' */
  scaleStep?: number;
  /** Unit string (e.g., "%", "°C", "tahun", "km", "$") when quizType === 'scale_estimation' */
  scaleUnit?: string;
  /** Where to place scaleUnit relative to numeric readout */
  scaleUnitPosition?: ScaleUnitPosition;
  /** Exact target value on the scale when quizType === 'scale_estimation' */
  scaleCorrectValue?: number;
  /** Distance from scaleCorrectValue that still earns 100% (bullseye zone) */
  scaleExactTolerance?: number;
  /** Maximum distance from scaleCorrectValue that earns partial credit (> 0%) */
  scaleMaxTolerance?: number;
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

export type CategorizationAnswerMap = Record<number, number>;

export type ClozeAnswerMap = Record<number, number>;

export interface AssertionReasonAnswer {
  assertionTrue: boolean | null;
  reasonTrue: boolean | null;
  causalLink: boolean | null;
}

export type UserAnswerValue =
  | number
  | boolean
  | string
  | number[]
  | MatchingAnswerMap
  | AssertionReasonAnswer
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
  step: Extract<AppStep, 'intake' | 'config' | 'ready' | 'taking' | 'results'>;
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
  activeKeyLabel?: string;
  failoverNotice?: string;
}

export interface EvaluationProgress {
  stage: 'preparing' | 'scanning' | 'calibrating' | 'finalizing';
  message: string;
  detail?: string;
  answeredCount: number;
  totalCount: number;
  activeKeyLabel?: string;
  failoverNotice?: string;
}
