import type {
  ApiKeyBankSettings,
  ApiKeyEntry,
  ApiKeyErrorKind,
  ApiKeyHealthStatus,
  ApiKeyQuotaStatus,
  ApiKeyRoutingStrategy,
  ApiKeyTier,
  ApiKeyUsageStats,
  CandidateRankItem,
  ParsedBulkKeyCandidate,
} from '../types/apiKeyBank';
import type { AIModelId } from '../types/quiz';
import { computeKeyFingerprint, validateGeminiKeyFormat } from './apiKeyCrypto';

const ONE_MINUTE_MS = 60_000;

export const DEFAULT_BANK_SETTINGS: ApiKeyBankSettings = {
  strategy: 'adaptive',
  autoFailover: true,
  maxFailoverAttempts: 4,
  manualFallbackToHealthy: true,
  respectSoftLimits: true,
  persistToBrowser: true,
  autoLockMinutes: null,
  pinnedKeyId: null,
  roundRobinCursor: 0,
};

export interface ClassifiedGeminiError {
  status: number;
  errorKind: ApiKeyErrorKind;
  retryableWithAnotherKey: boolean;
  penalizeKey: boolean;
  openCircuit: boolean;
  markModelUnsupported: boolean;
  cooldownMs: number | null;
  cooldownReason: string | null;
  userMessage: string;
}

export class GeminiApiError extends Error {
  readonly status: number;
  readonly rawMessage: string;
  readonly model: string;
  readonly retryAfterSeconds: number | null;
  readonly errorKind: ApiKeyErrorKind;
  readonly retryableWithAnotherKey: boolean;

  constructor(params: {
    status: number;
    rawMessage: string;
    model: string;
    retryAfterHeader?: string | null;
    userMessage?: string;
  }) {
    const retryAfterSeconds = parseRetryAfterSeconds(params.retryAfterHeader);
    const classified = classifyGeminiHttpError(
      params.status,
      params.rawMessage,
      params.model,
      retryAfterSeconds
    );
    super(params.userMessage ?? classified.userMessage);
    this.name = 'GeminiApiError';
    this.status = params.status;
    this.rawMessage = params.rawMessage;
    this.model = params.model;
    this.retryAfterSeconds = retryAfterSeconds;
    this.errorKind = classified.errorKind;
    this.retryableWithAnotherKey = classified.retryableWithAnotherKey;
  }
}

export function getLocalDateKey(now: number = Date.now()): string {
  const d = new Date(now);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function createInitialUsageStats(now: number = Date.now()): ApiKeyUsageStats {
  return {
    totalRequests: 0,
    successCount: 0,
    failureCount: 0,
    consecutiveFailures: 0,
    avgLatencyMs: null,
    lastLatencyMs: null,
    lastUsedAt: null,
    lastSuccessAt: null,
    lastErrorAt: null,
    lastErrorMessage: null,
    lastErrorKind: null,
    dailyDateKey: getLocalDateKey(now),
    dailyRequestCount: 0,
    recentRequestTimestamps: [],
  };
}

export function createApiKeyEntry(params: {
  id?: string;
  label: string;
  apiKey: string;
  tier?: ApiKeyTier;
  notes?: string;
  enabled?: boolean;
  priorityOrder: number;
  weight?: number;
  softLimits?: { rpmLimit: number | null; rpdLimit: number | null };
  now?: number;
}): ApiKeyEntry {
  const now = params.now ?? Date.now();
  const trimmedKey = params.apiKey.trim();
  return {
    id:
      params.id ??
      `key-${now}-${Math.random().toString(36).slice(2, 8)}`,
    label: params.label.trim() || `Key #${params.priorityOrder + 1}`,
    apiKey: trimmedKey,
    fingerprint: computeKeyFingerprint(trimmedKey),
    tier: params.tier ?? 'free',
    notes: params.notes?.trim() ?? '',
    enabled: params.enabled ?? true,
    priorityOrder: params.priorityOrder,
    weight: Math.min(5, Math.max(1, Math.round(params.weight ?? 3))),
    healthStatus: 'unknown',
    cooldownUntil: null,
    cooldownReason: null,
    softLimits: {
      rpmLimit: params.softLimits?.rpmLimit ?? null,
      rpdLimit: params.softLimits?.rpdLimit ?? null,
    },
    modelSupport: {},
    stats: createInitialUsageStats(now),
    createdAt: now,
    updatedAt: now,
  };
}

export function parseRetryAfterSeconds(headerValue?: string | null): number | null {
  if (!headerValue) return null;
  const trimmed = headerValue.trim();
  if (!trimmed) return null;
  const numeric = Number(trimmed);
  if (Number.isFinite(numeric) && numeric > 0) {
    return Math.min(86_400, Math.ceil(numeric));
  }
  const dateMs = Date.parse(trimmed);
  if (!Number.isNaN(dateMs)) {
    const diffSec = Math.ceil((dateMs - Date.now()) / 1000);
    if (diffSec > 0) return Math.min(86_400, diffSec);
  }
  return null;
}

export function formatGeminiHttpErrorMessage(
  status: number,
  rawMessage: string,
  model: string
): string {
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
    return `Batas kuota atau rate limit API tercapai${detail}. Tunggu beberapa saat atau gunakan key lain.`;
  }
  if (status >= 500) {
    return `Server Google Gemini sedang mengalami gangguan sementara (HTTP ${status})${detail}.`;
  }
  return `Terjadi kesalahan Gemini API (HTTP ${status})${detail}.`;
}

export function classifyGeminiHttpError(
  status: number,
  rawMessage: string,
  model: string,
  retryAfterSeconds: number | null = null,
  consecutiveFailures: number = 0
): ClassifiedGeminiError {
  const lower = rawMessage.toLowerCase();
  const userMessage = formatGeminiHttpErrorMessage(status, rawMessage, model);

  if (status === 401 || status === 403) {
    return {
      status,
      errorKind: 'auth',
      retryableWithAnotherKey: true,
      penalizeKey: true,
      openCircuit: true,
      markModelUnsupported: false,
      cooldownMs: null,
      cooldownReason: 'API Key ditolak atau tidak memiliki izin akses.',
      userMessage,
    };
  }

  if (status === 429) {
    const isDailyQuota =
      /per day|daily|quota exceeded.*day|rpd|day limit|billing/i.test(lower);
    if (isDailyQuota) {
      const msUntilMidnight = getMsUntilNextLocalDay();
      const cooldownMs = retryAfterSeconds
        ? retryAfterSeconds * 1000
        : Math.max(30 * 60_000, Math.min(6 * 3600_000, msUntilMidnight));
      return {
        status,
        errorKind: 'quota_daily',
        retryableWithAnotherKey: true,
        penalizeKey: true,
        openCircuit: false,
        markModelUnsupported: false,
        cooldownMs,
        cooldownReason: 'Kuota harian (RPD) habis pada API Key ini.',
        userMessage,
      };
    }

    const backoffTableSec = [60, 180, 600, 1800];
    const fallbackSec = backoffTableSec[Math.min(backoffTableSec.length - 1, consecutiveFailures)];
    const cooldownMs = (retryAfterSeconds ?? fallbackSec) * 1000;
    return {
      status,
      errorKind: 'rate_limit',
      retryableWithAnotherKey: true,
      penalizeKey: true,
      openCircuit: false,
      markModelUnsupported: false,
      cooldownMs,
      cooldownReason: `Rate limit (HTTP 429) · Cooldown ${Math.ceil(cooldownMs / 1000)}d`,
      userMessage,
    };
  }

  if (status === 404) {
    return {
      status,
      errorKind: 'model_not_found',
      retryableWithAnotherKey: true,
      penalizeKey: false,
      openCircuit: false,
      markModelUnsupported: true,
      cooldownMs: null,
      cooldownReason: `Model ${model} tidak tersedia pada key ini.`,
      userMessage,
    };
  }

  if (status >= 500) {
    const cooldownMs = consecutiveFailures >= 2 ? 120_000 : 30_000;
    return {
      status,
      errorKind: 'server',
      retryableWithAnotherKey: true,
      penalizeKey: true,
      openCircuit: false,
      markModelUnsupported: false,
      cooldownMs,
      cooldownReason: `Gangguan server Gemini (HTTP ${status}) · Jeda sementara.`,
      userMessage,
    };
  }

  if (status === 400) {
    return {
      status,
      errorKind: 'bad_request',
      retryableWithAnotherKey: false,
      penalizeKey: false,
      openCircuit: false,
      markModelUnsupported: false,
      cooldownMs: null,
      cooldownReason: null,
      userMessage,
    };
  }

  if (status === 0) {
    return {
      status: 0,
      errorKind: 'network',
      retryableWithAnotherKey: false,
      penalizeKey: false,
      openCircuit: false,
      markModelUnsupported: false,
      cooldownMs: null,
      cooldownReason: null,
      userMessage: 'Gagal terhubung ke server Google Gemini. Periksa koneksi internet Anda.',
    };
  }

  return {
    status,
    errorKind: 'unknown',
    retryableWithAnotherKey: false,
    penalizeKey: true,
    openCircuit: false,
    markModelUnsupported: false,
    cooldownMs: null,
    cooldownReason: null,
    userMessage,
  };
}

function getMsUntilNextLocalDay(now: number = Date.now()): number {
  const next = new Date(now);
  next.setHours(24, 0, 5, 0);
  return Math.max(60_000, next.getTime() - now);
}

/**
 * Computes effective health status at `now`, auto-recovering expired cooldowns.
 */
export function getEffectiveHealthStatus(
  entry: ApiKeyEntry,
  now: number = Date.now()
): ApiKeyHealthStatus {
  if (!entry.enabled) return 'disabled';
  if (entry.healthStatus === 'invalid') return 'invalid';
  if (entry.cooldownUntil !== null) {
    if (entry.cooldownUntil > now) {
      return entry.healthStatus === 'quota_exceeded' ? 'quota_exceeded' : 'cooldown';
    }
    return entry.stats.consecutiveFailures >= 2 ? 'degraded' : 'healthy';
  }
  return entry.healthStatus;
}

/**
 * Evaluates local rolling RPM and daily RPD soft quota usage for an entry.
 */
export function getKeyQuotaStatus(
  entry: ApiKeyEntry,
  now: number = Date.now()
): ApiKeyQuotaStatus {
  const todayKey = getLocalDateKey(now);
  const rpmUsed = entry.stats.recentRequestTimestamps.filter(
    (ts) => now - ts < ONE_MINUTE_MS
  ).length;
  const rpdUsed = entry.stats.dailyDateKey === todayKey ? entry.stats.dailyRequestCount : 0;

  const rpmLimit = entry.softLimits.rpmLimit;
  const rpdLimit = entry.softLimits.rpdLimit;

  const rpmState: ApiKeyQuotaStatus['rpmState'] =
    rpmLimit === null || rpmLimit <= 0
      ? 'ok'
      : rpmUsed >= rpmLimit
        ? 'exceeded'
        : rpmUsed / rpmLimit >= 0.8
          ? 'warning'
          : 'ok';

  const rpdState: ApiKeyQuotaStatus['rpdState'] =
    rpdLimit === null || rpdLimit <= 0
      ? 'ok'
      : rpdUsed >= rpdLimit
        ? 'exceeded'
        : rpdUsed / rpdLimit >= 0.8
          ? 'warning'
          : 'ok';

  return {
    rpmUsed,
    rpmLimit,
    rpdUsed,
    rpdLimit,
    rpmState,
    rpdState,
    isExceeded: rpmState === 'exceeded' || rpdState === 'exceeded',
    isWarning: rpmState === 'warning' || rpdState === 'warning',
  };
}

/**
 * Computes a deterministic 0..100 Smart Adaptive readiness score for a key.
 * Weights:
 * - Health & Stability: 30
 * - Smoothed Success Rate (Bayesian prior): 25
 * - EWMA Latency: 15
 * - Priority / Weight / Tier: 18
 * - LRU freshness & Quota Headroom: 12
 */
export function computeAdaptiveScore(
  entry: ApiKeyEntry,
  totalEntries: number,
  now: number = Date.now()
): number {
  const effectiveStatus = getEffectiveHealthStatus(entry, now);
  if (effectiveStatus === 'disabled' || effectiveStatus === 'invalid') return 0;
  if (effectiveStatus === 'cooldown' || effectiveStatus === 'quota_exceeded') return 5;

  // 1. Health & stability (0..30)
  let healthPoints = 22; // unknown neutral baseline
  if (effectiveStatus === 'healthy') healthPoints = 30;
  else if (effectiveStatus === 'degraded') healthPoints = 14;
  healthPoints = Math.max(0, healthPoints - Math.min(14, entry.stats.consecutiveFailures * 5));

  // 2. Smoothed success rate with Laplace/Bayesian prior (0..25)
  const priorSuccess = 3;
  const priorTotal = 4; // 75% neutral prior for fresh keys
  const smoothedRate =
    (entry.stats.successCount + priorSuccess) /
    (entry.stats.totalRequests + priorTotal);
  const reliabilityPoints = smoothedRate * 25;

  // 3. EWMA latency score (0..15)
  let latencyPoints = 10; // neutral when untested
  if (entry.stats.avgLatencyMs !== null) {
    if (entry.stats.avgLatencyMs <= 600) latencyPoints = 15;
    else if (entry.stats.avgLatencyMs <= 1500) latencyPoints = 12;
    else if (entry.stats.avgLatencyMs <= 3000) latencyPoints = 9;
    else if (entry.stats.avgLatencyMs <= 6000) latencyPoints = 6;
    else latencyPoints = 3;
  }

  // 4. Priority, weight, and tier bonus (0..18)
  const safeTotal = Math.max(1, totalEntries);
  const priorityNorm = 1 - Math.min(entry.priorityOrder, safeTotal - 1) / Math.max(1, safeTotal);
  const weightNorm = (Math.min(5, Math.max(1, entry.weight)) - 1) / 4;
  const tierBonus =
    entry.tier === 'paid' ? 4 : entry.tier === 'free' ? 2.5 : entry.tier === 'custom' ? 2 : 1;
  const priorityPoints = priorityNorm * 8 + weightNorm * 6 + tierBonus;

  // 5. LRU coolness & soft quota headroom (0..12)
  const quota = getKeyQuotaStatus(entry, now);
  let headroomPoints = 6;
  if (quota.isExceeded) {
    headroomPoints = 0;
  } else if (quota.isWarning) {
    headroomPoints = 2.5;
  } else if (quota.rpmLimit || quota.rpdLimit) {
    const rpmRatio = quota.rpmLimit ? Math.max(0, 1 - quota.rpmUsed / quota.rpmLimit) : 1;
    const rpdRatio = quota.rpdLimit ? Math.max(0, 1 - quota.rpdUsed / quota.rpdLimit) : 1;
    headroomPoints = Math.min(rpmRatio, rpdRatio) * 6;
  }

  let lruPoints = 6;
  if (entry.stats.lastUsedAt !== null) {
    const idleSec = Math.max(0, (now - entry.stats.lastUsedAt) / 1000);
    lruPoints = Math.min(6, (idleSec / 45) * 6);
  }

  const total = healthPoints + reliabilityPoints + latencyPoints + priorityPoints + headroomPoints + lruPoints;
  return Math.max(1, Math.min(100, Math.round(total)));
}

/**
 * Evaluates and orders all keys according to the chosen routing strategy, model compatibility,
 * circuit breaker status, cooldown windows, and local soft-quota guardrails.
 */
export function rankCandidateKeys(params: {
  entries: ApiKeyEntry[];
  settings: ApiKeyBankSettings;
  model: AIModelId;
  now?: number;
}): CandidateRankItem[] {
  const { entries, settings, model, now = Date.now() } = params;
  const sortedByPriority = [...entries].sort((a, b) => a.priorityOrder - b.priorityOrder);

  const items: CandidateRankItem[] = sortedByPriority.map((entry) => {
    const effectiveStatus = getEffectiveHealthStatus(entry, now);
    const quotaStatus = getKeyQuotaStatus(entry, now);
    const adaptiveScore = computeAdaptiveScore(entry, entries.length, now);
    const modelCheck = entry.modelSupport[model];

    let eligible = true;
    let ineligibleReason: string | undefined;

    if (!entry.apiKey.trim()) {
      eligible = false;
      ineligibleReason = 'API Key kosong';
    } else if (effectiveStatus === 'disabled') {
      eligible = false;
      ineligibleReason = 'Dinonaktifkan';
    } else if (effectiveStatus === 'invalid') {
      eligible = false;
      ineligibleReason = 'Key tidak valid (circuit terbuka)';
    } else if (effectiveStatus === 'cooldown' || effectiveStatus === 'quota_exceeded') {
      eligible = false;
      const remainSec = entry.cooldownUntil
        ? Math.max(1, Math.ceil((entry.cooldownUntil - now) / 1000))
        : 0;
      ineligibleReason =
        effectiveStatus === 'quota_exceeded'
          ? `Kuota harian habis (${formatCooldownShort(remainSec)})`
          : `Cooldown aktif (${formatCooldownShort(remainSec)})`;
    } else if (modelCheck && modelCheck.supported === false) {
      eligible = false;
      ineligibleReason = `Model ${model} tidak tersedia`;
    }

    const softLimited = eligible && settings.respectSoftLimits && quotaStatus.isExceeded;

    return {
      entry,
      adaptiveScore,
      quotaStatus,
      effectiveStatus,
      eligible,
      ineligibleReason,
      softLimited,
    };
  });

  const primaryEligible = items.filter((item) => item.eligible && !item.softLimited);
  const softLimitedEligible = items.filter((item) => item.eligible && item.softLimited);
  const ineligible = items.filter((item) => !item.eligible);

  const orderPool = (pool: CandidateRankItem[]): CandidateRankItem[] => {
    if (pool.length <= 1) return pool;

    if (settings.strategy === 'manual') {
      const pinned = pool.find((item) => item.entry.id === settings.pinnedKeyId);
      const rest = pool
        .filter((item) => item.entry.id !== settings.pinnedKeyId)
        .sort((a, b) => a.entry.priorityOrder - b.entry.priorityOrder);

      if (!settings.manualFallbackToHealthy) {
        return pinned ? [pinned] : [];
      }
      return pinned ? [pinned, ...rest] : rest;
    }

    if (settings.strategy === 'priority') {
      return [...pool].sort((a, b) => a.entry.priorityOrder - b.entry.priorityOrder);
    }

    if (settings.strategy === 'round_robin') {
      const ordered = [...pool].sort((a, b) => a.entry.priorityOrder - b.entry.priorityOrder);
      const offset = ((settings.roundRobinCursor % ordered.length) + ordered.length) % ordered.length;
      return [...ordered.slice(offset), ...ordered.slice(0, offset)];
    }

    // Smart Adaptive Health-First
    return [...pool].sort((a, b) => {
      if (b.adaptiveScore !== a.adaptiveScore) return b.adaptiveScore - a.adaptiveScore;
      return a.entry.priorityOrder - b.entry.priorityOrder;
    });
  };

  const orderedPrimary = orderPool(primaryEligible);
  const orderedSoftLimited =
    settings.strategy === 'manual' && !settings.manualFallbackToHealthy
      ? softLimitedEligible.filter((item) => item.entry.id === settings.pinnedKeyId)
      : orderPool(softLimitedEligible);

  // If manual strategy strictly disables fallback, mark non-pinned eligible keys as ineligible
  if (settings.strategy === 'manual' && !settings.manualFallbackToHealthy) {
    const manualSkipped = items
      .filter((item) => item.eligible && item.entry.id !== settings.pinnedKeyId)
      .map((item) => ({
        ...item,
        eligible: false,
        ineligibleReason: 'Mode Manual Pin aktif (fallback nonaktif)',
      }));
    return [...orderedPrimary, ...orderedSoftLimited, ...manualSkipped, ...ineligible];
  }

  return [...orderedPrimary, ...orderedSoftLimited, ...ineligible];
}

/**
 * Returns only executable candidate keys in exact execution order for a request.
 */
export function selectExecutableCandidates(params: {
  entries: ApiKeyEntry[];
  settings: ApiKeyBankSettings;
  model: AIModelId;
  now?: number;
}): CandidateRankItem[] {
  const ranked = rankCandidateKeys(params);
  const executable = ranked.filter((item) => item.eligible);
  const limit = params.settings.autoFailover
    ? Math.max(1, params.settings.maxFailoverAttempts)
    : 1;
  return executable.slice(0, limit);
}

/**
 * Updates entry stats & health after a successful request.
 */
export function applyRequestSuccess(
  entry: ApiKeyEntry,
  model: AIModelId,
  latencyMs: number,
  now: number = Date.now()
): ApiKeyEntry {
  const todayKey = getLocalDateKey(now);
  const safeLatency = Math.max(1, Math.round(latencyMs));
  const prevAvg = entry.stats.avgLatencyMs;
  const nextAvg =
    prevAvg === null ? safeLatency : Math.round(prevAvg * 0.7 + safeLatency * 0.3);

  const recent = [
    ...entry.stats.recentRequestTimestamps.filter((ts) => now - ts < ONE_MINUTE_MS),
    now,
  ];
  const dailyRequestCount =
    entry.stats.dailyDateKey === todayKey ? entry.stats.dailyRequestCount + 1 : 1;

  return {
    ...entry,
    healthStatus: 'healthy',
    cooldownUntil: null,
    cooldownReason: null,
    updatedAt: now,
    modelSupport: {
      ...entry.modelSupport,
      [model]: {
        supported: true,
        checkedAt: now,
        latencyMs: safeLatency,
        displayName: entry.modelSupport[model]?.displayName,
      },
    },
    stats: {
      ...entry.stats,
      totalRequests: entry.stats.totalRequests + 1,
      successCount: entry.stats.successCount + 1,
      consecutiveFailures: 0,
      avgLatencyMs: nextAvg,
      lastLatencyMs: safeLatency,
      lastUsedAt: now,
      lastSuccessAt: now,
      dailyDateKey: todayKey,
      dailyRequestCount,
      recentRequestTimestamps: recent,
    },
  };
}

/**
 * Updates entry stats, circuit breaker, and cooldown after a failed request.
 */
export function applyRequestFailure(
  entry: ApiKeyEntry,
  model: AIModelId,
  classified: ClassifiedGeminiError,
  now: number = Date.now()
): ApiKeyEntry {
  const todayKey = getLocalDateKey(now);
  const recent = [
    ...entry.stats.recentRequestTimestamps.filter((ts) => now - ts < ONE_MINUTE_MS),
    now,
  ];
  const dailyRequestCount =
    entry.stats.dailyDateKey === todayKey ? entry.stats.dailyRequestCount + 1 : 1;

  const nextConsecutiveFailures = classified.penalizeKey
    ? entry.stats.consecutiveFailures + 1
    : entry.stats.consecutiveFailures;

  let nextHealth: ApiKeyHealthStatus = getEffectiveHealthStatus(entry, now);
  let nextCooldownUntil = entry.cooldownUntil;
  let nextCooldownReason = entry.cooldownReason;

  if (classified.openCircuit) {
    nextHealth = 'invalid';
    nextCooldownUntil = null;
    nextCooldownReason = classified.cooldownReason;
  } else if (classified.cooldownMs !== null) {
    nextHealth = classified.errorKind === 'quota_daily' ? 'quota_exceeded' : 'cooldown';
    nextCooldownUntil = now + classified.cooldownMs;
    nextCooldownReason = classified.cooldownReason;
  } else if (classified.penalizeKey && nextConsecutiveFailures >= 2) {
    nextHealth = 'degraded';
  }

  const nextModelSupport = classified.markModelUnsupported
    ? {
        ...entry.modelSupport,
        [model]: {
          supported: false,
          checkedAt: now,
          errorMessage: classified.userMessage,
        },
      }
    : entry.modelSupport;

  return {
    ...entry,
    healthStatus: nextHealth,
    cooldownUntil: nextCooldownUntil,
    cooldownReason: nextCooldownReason,
    updatedAt: now,
    modelSupport: nextModelSupport,
    stats: {
      ...entry.stats,
      totalRequests: entry.stats.totalRequests + 1,
      failureCount: classified.penalizeKey
        ? entry.stats.failureCount + 1
        : entry.stats.failureCount,
      consecutiveFailures: nextConsecutiveFailures,
      lastUsedAt: now,
      lastErrorAt: now,
      lastErrorMessage: classified.userMessage,
      lastErrorKind: classified.errorKind,
      dailyDateKey: todayKey,
      dailyRequestCount,
      recentRequestTimestamps: recent,
    },
  };
}

/**
 * Formats seconds into concise Indonesian duration string (e.g., 45d, 3m 12d, 1j 15m).
 */
export function formatCooldownShort(seconds: number): string {
  const safe = Math.max(0, Math.ceil(seconds));
  if (safe < 60) return `${safe}d`;
  const mins = Math.floor(safe / 60);
  const remSec = safe % 60;
  if (mins < 60) {
    return remSec > 0 ? `${mins}m ${remSec}d` : `${mins}m`;
  }
  const hrs = Math.floor(mins / 60);
  const remMin = mins % 60;
  return remMin > 0 ? `${hrs}j ${remMin}m` : `${hrs}j`;
}

export function getRoutingStrategyMeta(strategy: ApiKeyRoutingStrategy): {
  label: string;
  shortLabel: string;
  description: string;
} {
  switch (strategy) {
    case 'adaptive':
      return {
        label: 'Smart Adaptive Health-First',
        shortLabel: 'Smart Adaptive',
        description:
          'Memilih key dengan skor kesehatan, tingkat sukses, latensi, bobot, dan sisa kuota terbaik secara dinamis.',
      };
    case 'round_robin':
      return {
        label: 'Round-Robin Merata',
        shortLabel: 'Round-Robin',
        description:
          'Mendistribusikan beban permintaan secara bergilir ke setiap key aktif yang sehat agar tidak membebani satu key.',
      };
    case 'priority':
      return {
        label: 'Priority Failover Chain',
        shortLabel: 'Priority Chain',
        description:
          'Selalu mengutamakan urutan prioritas #1 → #2 → #3 dan otomatis turun ke cadangan saat key utama bermasalah.',
      };
    case 'manual':
      return {
        label: 'Manual Pin',
        shortLabel: 'Manual Pin',
        description:
          'Mengunci penggunaan pada satu key pilihan Anda, dengan opsi fallback otomatis ke key sehat jika diperlukan.',
      };
  }
}

export function getTierMeta(tier: ApiKeyTier): {
  label: string;
  badgeClass: string;
} {
  switch (tier) {
    case 'paid':
      return {
        label: 'Berbayar',
        badgeClass:
          'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300',
      };
    case 'free':
      return {
        label: 'Gratis',
        badgeClass:
          'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
      };
    case 'backup':
      return {
        label: 'Cadangan',
        badgeClass:
          'bg-amber-50 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300',
      };
    case 'custom':
      return {
        label: 'Kustom',
        badgeClass:
          'bg-violet-50 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300',
      };
  }
}

/**
 * Parses bulk pasted text supporting:
 * - Plain keys (one per line or comma/semicolon separated)
 * - "Label: AIzaSy..." or "Label | AIzaSy..." or "Label - AIzaSy..."
 * - .env lines ("GEMINI_API_KEY_1=AIzaSy...")
 * - JSON string arrays or objects with { label, apiKey }
 */
export function parseBulkApiKeys(
  rawText: string,
  existingFingerprints: ReadonlySet<string>,
  defaultTier: ApiKeyTier = 'free',
  existingCount: number = 0
): ParsedBulkKeyCandidate[] {
  const trimmed = rawText.trim();
  if (!trimmed) return [];

  const results: ParsedBulkKeyCandidate[] = [];
  const seenInBatch = new Set<string>();
  let autoIndex = existingCount + 1;

  const pushCandidate = (
    lineNumber: number,
    rawLine: string,
    rawLabel: string,
    rawKey: string,
    tier: ApiKeyTier = defaultTier
  ) => {
    const cleanKey = rawKey.trim().replace(/^["'`]+|["'`]+$/g, '');
    const cleanLabel = rawLabel.trim() || `Key #${autoIndex}`;
    const fp = computeKeyFingerprint(cleanKey);
    const validation = validateGeminiKeyFormat(cleanKey);

    if (!validation.valid) {
      results.push({
        lineNumber,
        rawLine,
        label: cleanLabel,
        apiKey: cleanKey,
        tier,
        fingerprint: fp,
        status: 'invalid_format',
        reason: validation.error,
      });
      return;
    }

    if (existingFingerprints.has(fp)) {
      results.push({
        lineNumber,
        rawLine,
        label: cleanLabel,
        apiKey: cleanKey,
        tier,
        fingerprint: fp,
        status: 'duplicate_in_bank',
        reason: 'Sudah tersimpan di Bank API Key',
      });
      return;
    }

    if (seenInBatch.has(fp)) {
      results.push({
        lineNumber,
        rawLine,
        label: cleanLabel,
        apiKey: cleanKey,
        tier,
        fingerprint: fp,
        status: 'duplicate_in_batch',
        reason: 'Duplikat dalam daftar tempel ini',
      });
      return;
    }

    seenInBatch.add(fp);
    autoIndex += 1;
    results.push({
      lineNumber,
      rawLine,
      label: cleanLabel,
      apiKey: cleanKey,
      tier,
      fingerprint: fp,
      status: 'valid',
      reason: validation.warning,
    });
  };

  // Try JSON array shortcut first
  if (trimmed.startsWith('[')) {
    try {
      const arr = JSON.parse(trimmed) as unknown;
      if (Array.isArray(arr)) {
        arr.forEach((item, idx) => {
          if (typeof item === 'string') {
            pushCandidate(idx + 1, item, '', item, defaultTier);
          } else if (item && typeof item === 'object') {
            const obj = item as { label?: string; name?: string; apiKey?: string; key?: string; tier?: ApiKeyTier };
            const keyVal = obj.apiKey ?? obj.key ?? '';
            const labelVal = obj.label ?? obj.name ?? '';
            const tierVal: ApiKeyTier =
              obj.tier === 'paid' || obj.tier === 'free' || obj.tier === 'backup' || obj.tier === 'custom'
                ? obj.tier
                : defaultTier;
            pushCandidate(idx + 1, JSON.stringify(item), labelVal, keyVal, tierVal);
          }
        });
        return results;
      }
    } catch {
      // Fall through to line-by-line parser
    }
  }

  const lines = trimmed.split(/\r?\n/);
  lines.forEach((origLine, idx) => {
    const lineNum = idx + 1;
    const stripped = origLine.trim();
    if (!stripped || stripped.startsWith('#') || stripped.startsWith('//')) {
      return;
    }

    // Handle .env syntax: export GEMINI_KEY=AIza... or GEMINI_KEY=AIza...
    const envMatch = stripped.match(/^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.+)$/);
    if (envMatch) {
      const envName = envMatch[1].replace(/_/g, ' ');
      const envVal = envMatch[2].replace(/\s+#.*$/, '').trim();
      pushCandidate(lineNum, origLine, envName, envVal);
      return;
    }

    // Handle "Label: AQ...." / "Label: AIza..." or "Label | ..."
    const labeledMatch = stripped.match(/^([^:|]{1,48})\s*[:|]\s*(\S+)$/);
    if (
      labeledMatch &&
      !labeledMatch[1].startsWith('AIza') &&
      !labeledMatch[1].startsWith('AQ.')
    ) {
      pushCandidate(lineNum, origLine, labeledMatch[1], labeledMatch[2]);
      return;
    }

    // Handle comma or semicolon separated raw keys on one line
    const tokens = stripped
      .split(/[,;]+/)
      .map((t) => t.trim())
      .filter(Boolean);
    if (tokens.length > 1) {
      tokens.forEach((tok) => pushCandidate(lineNum, origLine, '', tok));
      return;
    }

    pushCandidate(lineNum, origLine, '', stripped);
  });

  return results;
}
