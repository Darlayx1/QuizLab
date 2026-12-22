import type {
  ApiKeyActivityEvent,
  ApiKeyBankSettings,
  ApiKeyBankSnapshot,
  ApiKeyEntry,
  EncryptedVaultPayload,
  PersistedApiKeyBankEnvelope,
  VaultPublicMetadata,
} from '../types/apiKeyBank';
import {
  DEFAULT_BANK_SETTINGS,
  createApiKeyEntry,
  createInitialUsageStats,
  getLocalDateKey,
} from './apiKeyRouter';

export const API_KEY_BANK_STORAGE_KEY = 'quizlab_api_key_bank_v2';
export const LEGACY_API_KEY_STORAGE_KEY = 'quizlab_gemini_api_key';
export const LEGACY_REMEMBER_STORAGE_KEY = 'quizlab_remember_api_key';

const MAX_ACTIVITY_EVENTS = 80;
const ONE_MINUTE_MS = 60_000;

export function createEmptyBankSnapshot(
  overrides: Partial<ApiKeyBankSettings> = {},
  now: number = Date.now()
): ApiKeyBankSnapshot {
  return {
    version: 2,
    entries: [],
    settings: {
      ...DEFAULT_BANK_SETTINGS,
      ...overrides,
    },
    activityLog: [],
    updatedAt: now,
  };
}

export function buildVaultPublicMetadata(snapshot: ApiKeyBankSnapshot): VaultPublicMetadata {
  return {
    keyCount: snapshot.entries.length,
    enabledCount: snapshot.entries.filter((e) => e.enabled).length,
    strategy: snapshot.settings.strategy,
    autoLockMinutes: snapshot.settings.autoLockMinutes,
    updatedAt: snapshot.updatedAt,
  };
}

export function sanitizeSnapshot(
  raw: Partial<ApiKeyBankSnapshot> | null | undefined,
  now: number = Date.now()
): ApiKeyBankSnapshot {
  const settings: ApiKeyBankSettings = {
    ...DEFAULT_BANK_SETTINGS,
    ...(raw?.settings ?? {}),
    maxFailoverAttempts: Math.min(
      10,
      Math.max(1, Math.round(raw?.settings?.maxFailoverAttempts ?? DEFAULT_BANK_SETTINGS.maxFailoverAttempts))
    ),
    roundRobinCursor: Math.max(0, Math.round(raw?.settings?.roundRobinCursor ?? 0)),
  };

  const todayKey = getLocalDateKey(now);
  const rawEntries = Array.isArray(raw?.entries) ? raw.entries : [];

  const entries: ApiKeyEntry[] = rawEntries
    .filter((item): item is ApiKeyEntry => Boolean(item && typeof item === 'object' && typeof item.apiKey === 'string'))
    .map((item, idx) => {
      const base = createApiKeyEntry({
        id: item.id,
        label: item.label || `Key #${idx + 1}`,
        apiKey: item.apiKey,
        tier: item.tier ?? 'free',
        notes: item.notes ?? '',
        enabled: item.enabled ?? true,
        priorityOrder: typeof item.priorityOrder === 'number' ? item.priorityOrder : idx,
        weight: item.weight ?? 3,
        softLimits: {
          rpmLimit:
            typeof item.softLimits?.rpmLimit === 'number' && item.softLimits.rpmLimit > 0
              ? Math.round(item.softLimits.rpmLimit)
              : null,
          rpdLimit:
            typeof item.softLimits?.rpdLimit === 'number' && item.softLimits.rpdLimit > 0
              ? Math.round(item.softLimits.rpdLimit)
              : null,
        },
        now: item.createdAt ?? now,
      });

      const stats = item.stats ?? createInitialUsageStats(now);
      const prunedTimestamps = Array.isArray(stats.recentRequestTimestamps)
        ? stats.recentRequestTimestamps.filter((ts) => typeof ts === 'number' && now - ts < ONE_MINUTE_MS)
        : [];

      const sameDay = stats.dailyDateKey === todayKey;

      return {
        ...base,
        healthStatus: item.healthStatus ?? 'unknown',
        cooldownUntil: typeof item.cooldownUntil === 'number' ? item.cooldownUntil : null,
        cooldownReason: item.cooldownReason ?? null,
        modelSupport: item.modelSupport ?? {},
        updatedAt: item.updatedAt ?? now,
        stats: {
          ...createInitialUsageStats(now),
          ...stats,
          dailyDateKey: todayKey,
          dailyRequestCount: sameDay ? Math.max(0, Number(stats.dailyRequestCount) || 0) : 0,
          recentRequestTimestamps: prunedTimestamps,
        },
      };
    })
    .sort((a, b) => a.priorityOrder - b.priorityOrder)
    .map((entry, idx) => ({ ...entry, priorityOrder: idx }));

  const validPinned =
    settings.pinnedKeyId && entries.some((e) => e.id === settings.pinnedKeyId)
      ? settings.pinnedKeyId
      : entries[0]?.id ?? null;

  const activityLog: ApiKeyActivityEvent[] = Array.isArray(raw?.activityLog)
    ? raw.activityLog
        .filter((ev): ev is ApiKeyActivityEvent => Boolean(ev && typeof ev.message === 'string'))
        .slice(0, MAX_ACTIVITY_EVENTS)
    : [];

  return {
    version: 2,
    entries,
    settings: {
      ...settings,
      pinnedKeyId: validPinned,
    },
    activityLog,
    updatedAt: raw?.updatedAt ?? now,
  };
}

export function appendActivityEvent(
  log: ApiKeyActivityEvent[],
  event: Omit<ApiKeyActivityEvent, 'id' | 'timestamp'> & { timestamp?: number }
): ApiKeyActivityEvent[] {
  const ts = event.timestamp ?? Date.now();
  const nextEvent: ApiKeyActivityEvent = {
    ...event,
    id: `evt-${ts}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: ts,
  };
  return [nextEvent, ...log].slice(0, MAX_ACTIVITY_EVENTS);
}

export type LoadedBankStorageState =
  | {
      kind: 'plain';
      snapshot: ApiKeyBankSnapshot;
      migratedFromLegacy: boolean;
    }
  | {
      kind: 'encrypted_locked';
      metadata: VaultPublicMetadata;
      encrypted: EncryptedVaultPayload;
    };

/**
 * Loads the persisted Bank API Key envelope from localStorage.
 * Automatically migrates legacy single-key storage (`quizlab_gemini_api_key`) on first boot.
 */
export function loadApiKeyBankFromStorage(now: number = Date.now()): LoadedBankStorageState {
  try {
    const raw = localStorage.getItem(API_KEY_BANK_STORAGE_KEY);
    if (raw) {
      const envelope = JSON.parse(raw) as Partial<PersistedApiKeyBankEnvelope>;
      if (envelope && envelope.version === 2) {
        if (envelope.mode === 'encrypted' && envelope.encrypted && envelope.metadata) {
          return {
            kind: 'encrypted_locked',
            metadata: envelope.metadata,
            encrypted: envelope.encrypted,
          };
        }
        if (envelope.mode === 'plain' && envelope.snapshot) {
          return {
            kind: 'plain',
            snapshot: sanitizeSnapshot(envelope.snapshot, now),
            migratedFromLegacy: false,
          };
        }
      }
    }

    // Check legacy single API key migration
    const legacyKey = localStorage.getItem(LEGACY_API_KEY_STORAGE_KEY)?.trim() ?? '';
    const legacyRememberRaw = localStorage.getItem(LEGACY_REMEMBER_STORAGE_KEY);
    const persistToBrowser = legacyRememberRaw === null ? true : legacyRememberRaw === 'true';

    if (legacyKey) {
      const migratedEntry = createApiKeyEntry({
        label: 'Key Utama',
        apiKey: legacyKey,
        tier: 'free',
        notes: 'Dimigrasikan otomatis dari pengaturan API Key sebelumnya.',
        priorityOrder: 0,
        weight: 4,
        now,
      });

      const snapshot: ApiKeyBankSnapshot = {
        version: 2,
        entries: [migratedEntry],
        settings: {
          ...DEFAULT_BANK_SETTINGS,
          persistToBrowser,
          pinnedKeyId: migratedEntry.id,
        },
        activityLog: appendActivityEvent([], {
          type: 'bank_change',
          keyId: migratedEntry.id,
          keyLabel: migratedEntry.label,
          message: 'API Key lama otomatis dimigrasikan ke Bank API Key.',
          timestamp: now,
        }),
        updatedAt: now,
      };

      if (persistToBrowser) {
        savePlainBankToStorage(snapshot);
      }
      // Clean up legacy raw key to avoid duplicate secrets in localStorage
      localStorage.removeItem(LEGACY_API_KEY_STORAGE_KEY);
      localStorage.removeItem(LEGACY_REMEMBER_STORAGE_KEY);

      return {
        kind: 'plain',
        snapshot,
        migratedFromLegacy: true,
      };
    }

    return {
      kind: 'plain',
      snapshot: createEmptyBankSnapshot({ persistToBrowser }, now),
      migratedFromLegacy: false,
    };
  } catch {
    return {
      kind: 'plain',
      snapshot: createEmptyBankSnapshot({}, now),
      migratedFromLegacy: false,
    };
  }
}

export function savePlainBankToStorage(snapshot: ApiKeyBankSnapshot): void {
  try {
    if (!snapshot.settings.persistToBrowser) {
      localStorage.removeItem(API_KEY_BANK_STORAGE_KEY);
      return;
    }
    const envelope: PersistedApiKeyBankEnvelope = {
      version: 2,
      mode: 'plain',
      snapshot: sanitizeSnapshot(snapshot),
    };
    localStorage.setItem(API_KEY_BANK_STORAGE_KEY, JSON.stringify(envelope));
  } catch {
    // Ignore storage quota or private mode restrictions
  }
}

export function saveEncryptedBankToStorage(
  encrypted: EncryptedVaultPayload,
  metadata: VaultPublicMetadata
): void {
  try {
    const envelope: PersistedApiKeyBankEnvelope = {
      version: 2,
      mode: 'encrypted',
      metadata,
      encrypted,
    };
    localStorage.setItem(API_KEY_BANK_STORAGE_KEY, JSON.stringify(envelope));
    localStorage.removeItem(LEGACY_API_KEY_STORAGE_KEY);
  } catch {
    // Ignore storage quota or private mode restrictions
  }
}

export function clearBankStorage(): void {
  try {
    localStorage.removeItem(API_KEY_BANK_STORAGE_KEY);
    localStorage.removeItem(LEGACY_API_KEY_STORAGE_KEY);
    localStorage.removeItem(LEGACY_REMEMBER_STORAGE_KEY);
  } catch {
    // Ignore
  }
}
