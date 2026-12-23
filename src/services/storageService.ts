import type { ExploreHistoryEntry, ExploreResult } from '../types/explore';
import type {
  GeneratedQuiz,
  PersistedSessionState,
  QuizAttemptSummary,
  QuizConfig,
  QuizHistoryEntry,
  QuizResult,
} from '../types/quiz';

const SESSION_STORAGE_KEY = 'quizlab_active_session_v1';
const CONFIG_PREFS_KEY = 'quizlab_config_prefs_v1';
const HISTORY_STORAGE_KEY = 'quizlab_quiz_history_v1';
const EXPLORE_HISTORY_STORAGE_KEY = 'quizlab_explore_history_v1';

const SESSION_VERSION = 1;
const MAX_HISTORY_ENTRIES = 30;
const MAX_EXPLORE_HISTORY_ENTRIES = 12;

export type SavedConfigPrefs = Omit<QuizConfig, 'apiKey'>;

export function saveConfigPrefs(config: QuizConfig): void {
  try {
    const { apiKey: _omitted, ...prefs } = config;
    localStorage.setItem(CONFIG_PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota or private mode restrictions
  }
}

export function loadConfigPrefs(): Partial<SavedConfigPrefs> | null {
  try {
    const raw = localStorage.getItem(CONFIG_PREFS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedConfigPrefs>;
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

export function saveActiveSession(session: PersistedSessionState): void {
  try {
    const sanitizedSession: PersistedSessionState = session.result
      ? {
          ...session,
          result: {
            ...session.result,
            config: {
              ...session.result.config,
              apiKey: '',
            },
          },
        }
      : session;
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(sanitizedSession));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadActiveSession(): PersistedSessionState | null {
  try {
    const raw = localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PersistedSessionState;
    if (!parsed || parsed.version !== SESSION_VERSION) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function clearActiveSession(): void {
  try {
    localStorage.removeItem(SESSION_STORAGE_KEY);
  } catch {
    // Ignore
  }
}

export function loadQuizHistory(): QuizHistoryEntry[] {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as QuizHistoryEntry[];
    if (!Array.isArray(parsed)) return [];
    return parsed.sort((a, b) => b.updatedAt - a.updatedAt);
  } catch {
    return [];
  }
}

function persistHistory(entries: QuizHistoryEntry[]): void {
  try {
    localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(entries.slice(0, MAX_HISTORY_ENTRIES)));
  } catch {
    // If quota exceeded, trim oldest entries and retry once
    try {
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(entries.slice(0, 10)));
    } catch {
      // Ignore
    }
  }
}

export function getQuizHistoryId(
  quiz: Pick<GeneratedQuiz, 'createdAt' | 'quizType'>
): string {
  return `quiz-${quiz.createdAt}-${quiz.quizType}`;
}

export function findHistoryEntryForResult(
  entries: QuizHistoryEntry[],
  result: QuizResult
): QuizHistoryEntry | null {
  const id = getQuizHistoryId(result.quiz);
  return entries.find((entry) => entry.id === id) ?? null;
}

export function recordQuizResultToHistory(result: QuizResult): QuizHistoryEntry[] {
  const existing = loadQuizHistory();
  const id = getQuizHistoryId(result.quiz);

  const { apiKey: _omitKey, ...configSnapshot } = result.config;
  const sanitizedResult: QuizResult = {
    ...result,
    config: {
      ...configSnapshot,
      apiKey: '',
    },
  };

  const attempt: QuizAttemptSummary = {
    completedAt: result.completedAt,
    finalScore: result.finalScore,
    correctCount: result.correctCount,
    partialCount: result.partialCount,
    incorrectCount: result.incorrectCount,
    unansweredCount: result.unansweredCount,
    elapsedSeconds: result.elapsedSeconds,
    timedOut: result.timedOut,
  };

  const foundIndex = existing.findIndex((item) => item.id === id);
  let next: QuizHistoryEntry[];

  if (foundIndex >= 0) {
    const prev = existing[foundIndex];
    const updated: QuizHistoryEntry = {
      ...prev,
      lastResult: sanitizedResult,
      attempts: [attempt, ...prev.attempts].slice(0, 20),
      updatedAt: result.completedAt,
    };
    next = [updated, ...existing.filter((_, idx) => idx !== foundIndex)];
  } else {
    const entry: QuizHistoryEntry = {
      id,
      quiz: result.quiz,
      configSnapshot,
      lastResult: sanitizedResult,
      attempts: [attempt],
      updatedAt: result.completedAt,
    };
    next = [entry, ...existing];
  }

  persistHistory(next);
  return next.slice(0, MAX_HISTORY_ENTRIES);
}

export function deleteQuizHistoryEntry(id: string): QuizHistoryEntry[] {
  const next = loadQuizHistory().filter((item) => item.id !== id);
  persistHistory(next);
  return next;
}

export function clearAllQuizHistory(): QuizHistoryEntry[] {
  persistHistory([]);
  return [];
}

function persistExploreHistory(entries: ExploreHistoryEntry[]): void {
  try {
    localStorage.setItem(
      EXPLORE_HISTORY_STORAGE_KEY,
      JSON.stringify(entries.slice(0, MAX_EXPLORE_HISTORY_ENTRIES))
    );
  } catch {
    try {
      localStorage.setItem(EXPLORE_HISTORY_STORAGE_KEY, JSON.stringify(entries.slice(0, 5)));
    } catch {
      // Ignore storage quota errors
    }
  }
}

export function loadExploreHistory(): ExploreHistoryEntry[] {
  try {
    const raw = localStorage.getItem(EXPLORE_HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as ExploreHistoryEntry[];
    if (!Array.isArray(parsed)) return [];
    return parsed.sort((a, b) => b.createdAt - a.createdAt);
  } catch {
    return [];
  }
}

export function saveExploreResultToHistory(result: ExploreResult): ExploreHistoryEntry[] {
  const existing = loadExploreHistory();
  const itemCount = result.sections.reduce((acc, sec) => acc + sec.items.length, 0);
  const entry: ExploreHistoryEntry = {
    id: result.id,
    query: result.query,
    language: result.language,
    depth: result.depth,
    sectionCount: result.sections.length,
    itemCount,
    createdAt: result.createdAt,
    result,
  };
  const filtered = existing.filter((item) => item.id !== result.id);
  const next = [entry, ...filtered].slice(0, MAX_EXPLORE_HISTORY_ENTRIES);
  persistExploreHistory(next);
  return next;
}

export function deleteExploreHistoryEntry(id: string): ExploreHistoryEntry[] {
  const next = loadExploreHistory().filter((item) => item.id !== id);
  persistExploreHistory(next);
  return next;
}

export function clearExploreHistory(): ExploreHistoryEntry[] {
  persistExploreHistory([]);
  return [];
}
