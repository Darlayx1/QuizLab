import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AI_MODELS } from '../constants/models';
import {
  appendActivityEvent,
  buildVaultPublicMetadata,
  clearBankStorage,
  createEmptyBankSnapshot,
  loadApiKeyBankFromStorage,
  sanitizeSnapshot,
  saveEncryptedBankToStorage,
  savePlainBankToStorage,
} from '../services/apiKeyBankStore';
import {
  MIN_VAULT_PASSPHRASE_LENGTH,
  computeKeyFingerprint,
  createEncryptedBackupFile,
  decryptObjectWithPassphrase,
  encryptObjectWithCryptoKey,
  encryptObjectWithPassphrase,
  isWebCryptoAvailable,
  maskApiKey,
  validateGeminiKeyFormat,
} from '../services/apiKeyCrypto';
import {
  GeminiApiError,
  applyRequestFailure,
  applyRequestSuccess,
  classifyGeminiHttpError,
  createApiKeyEntry,
  getEffectiveHealthStatus,
  rankCandidateKeys,
  selectExecutableCandidates,
} from '../services/apiKeyRouter';
import { testGeminiApiKey } from '../services/geminiClient';
import type {
  ApiKeyBackupFilePlain,
  ApiKeyBankSettings,
  ApiKeyBankSnapshot,
  ApiKeyBankSummary,
  ApiKeyEntry,
  ApiKeyExecutor,
  ApiKeySoftLimits,
  ApiKeyTestSingleResult,
  ApiKeyTier,
  EncryptedVaultPayload,
  ParsedBulkKeyCandidate,
  SelectedApiKeyContext,
  VaultLockStatus,
  VaultPublicMetadata,
} from '../types/apiKeyBank';
import type { AIModelId } from '../types/quiz';

interface CryptoVaultSession {
  cryptoKey: CryptoKey;
  salt: Uint8Array<ArrayBuffer>;
  iterations: number;
}

interface LockedEnvelopeState {
  metadata: VaultPublicMetadata;
  encrypted: EncryptedVaultPayload;
}

export interface AddApiKeyInput {
  label: string;
  apiKey: string;
  tier?: ApiKeyTier;
  notes?: string;
  weight?: number;
  enabled?: boolean;
  softLimits?: ApiKeySoftLimits;
}

export interface UpdateApiKeyPatch {
  label?: string;
  apiKey?: string;
  tier?: ApiKeyTier;
  notes?: string;
  weight?: number;
  enabled?: boolean;
  softLimits?: ApiKeySoftLimits;
}

function nowPerfMs(): number {
  return typeof performance !== 'undefined' && typeof performance.now === 'function'
    ? performance.now()
    : Date.now();
}

export function useApiKeyBank(activeModel: AIModelId) {
  const initialLoadedRef = useRef(loadApiKeyBankFromStorage());
  const initial = initialLoadedRef.current;

  const [vaultStatus, setVaultStatus] = useState<VaultLockStatus>(() =>
    initial.kind === 'encrypted_locked' ? 'locked' : 'unlocked_plain'
  );
  const [lockedEnvelope, setLockedEnvelope] = useState<LockedEnvelopeState | null>(() =>
    initial.kind === 'encrypted_locked'
      ? { metadata: initial.metadata, encrypted: initial.encrypted }
      : null
  );
  const [snapshot, setSnapshot] = useState<ApiKeyBankSnapshot>(() =>
    initial.kind === 'plain' ? initial.snapshot : createEmptyBankSnapshot()
  );
  const [now, setNow] = useState<number>(() => Date.now());

  const [testingKeyIds, setTestingKeyIds] = useState<Set<string>>(() => new Set());
  const [isTestingAll, setIsTestingAll] = useState(false);
  const [testAllProgress, setTestAllProgress] = useState<{ done: number; total: number } | null>(
    null
  );

  const snapshotRef = useRef<ApiKeyBankSnapshot>(snapshot);
  snapshotRef.current = snapshot;

  const vaultStatusRef = useRef<VaultLockStatus>(vaultStatus);
  vaultStatusRef.current = vaultStatus;

  const lockedEnvelopeRef = useRef<LockedEnvelopeState | null>(lockedEnvelope);
  lockedEnvelopeRef.current = lockedEnvelope;

  const cryptoSessionRef = useRef<CryptoVaultSession | null>(null);
  const persistChainRef = useRef<Promise<void>>(Promise.resolve());
  const testAbortRef = useRef<AbortController | null>(null);
  const lastActivityRef = useRef<number>(Date.now());

  const touchActivity = useCallback(() => {
    lastActivityRef.current = Date.now();
  }, []);

  const persistSnapshot = useCallback((next: ApiKeyBankSnapshot, modeOverride?: VaultLockStatus) => {
    const mode = modeOverride ?? vaultStatusRef.current;
    if (mode === 'locked') return;

    if (mode === 'unlocked_encrypted') {
      const session = cryptoSessionRef.current;
      if (!session) return;
      const meta = buildVaultPublicMetadata(next);
      persistChainRef.current = persistChainRef.current
        .then(async () => {
          if (vaultStatusRef.current !== 'unlocked_encrypted' || !cryptoSessionRef.current) {
            return;
          }
          const activeSession = cryptoSessionRef.current;
          const encrypted = await encryptObjectWithCryptoKey(
            next,
            activeSession.cryptoKey,
            activeSession.salt,
            activeSession.iterations
          );
          saveEncryptedBankToStorage(encrypted, meta);
          setLockedEnvelope({ metadata: meta, encrypted });
        })
        .catch(() => {
          // Ignore transient encryption storage failures
        });
      return;
    }

    savePlainBankToStorage(next);
  }, []);

  const commitSnapshot = useCallback(
    (updater: (prev: ApiKeyBankSnapshot) => ApiKeyBankSnapshot): ApiKeyBankSnapshot => {
      touchActivity();
      const next = sanitizeSnapshot(updater(snapshotRef.current), Date.now());
      snapshotRef.current = next;
      setSnapshot(next);
      persistSnapshot(next);
      return next;
    },
    [persistSnapshot, touchActivity]
  );

  // Cooldown 1-second live tick (active ONLY when at least one key has an active cooldown)
  const hasActiveCooldown = useMemo(
    () => snapshot.entries.some((e) => e.cooldownUntil !== null && e.cooldownUntil > now),
    [snapshot.entries, now]
  );

  useEffect(() => {
    if (!hasActiveCooldown) return;
    const timer = window.setInterval(() => {
      const currentNow = Date.now();
      setNow(currentNow);
      const anyExpired = snapshotRef.current.entries.some(
        (e) => e.cooldownUntil !== null && e.cooldownUntil <= currentNow
      );
      if (anyExpired) {
        commitSnapshot((prev) => ({
          ...prev,
          entries: prev.entries.map((entry) => {
            if (entry.cooldownUntil !== null && entry.cooldownUntil <= currentNow) {
              return {
                ...entry,
                cooldownUntil: null,
                cooldownReason: null,
                healthStatus: entry.stats.consecutiveFailures >= 2 ? 'degraded' : 'healthy',
              };
            }
            return entry;
          }),
          updatedAt: currentNow,
        }));
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [hasActiveCooldown, commitSnapshot]);

  // Auto-lock encrypted vault after configured inactivity period
  const lockVault = useCallback(() => {
    if (vaultStatusRef.current !== 'unlocked_encrypted') return;
    testAbortRef.current?.abort();
    const currentSnap = snapshotRef.current;
    const meta = buildVaultPublicMetadata(currentSnap);
    const prevEnv = lockedEnvelopeRef.current;

    const finalizeLock = (encryptedPayload: EncryptedVaultPayload | null) => {
      cryptoSessionRef.current = null;
      vaultStatusRef.current = 'locked';
      setVaultStatus('locked');
      if (encryptedPayload) {
        setLockedEnvelope({ metadata: meta, encrypted: encryptedPayload });
      }
      const empty = createEmptyBankSnapshot({
        strategy: currentSnap.settings.strategy,
        autoLockMinutes: currentSnap.settings.autoLockMinutes,
      });
      snapshotRef.current = empty;
      setSnapshot(empty);
    };

    if (cryptoSessionRef.current) {
      const session = cryptoSessionRef.current;
      void encryptObjectWithCryptoKey(
        currentSnap,
        session.cryptoKey,
        session.salt,
        session.iterations
      )
        .then((encrypted) => {
          saveEncryptedBankToStorage(encrypted, meta);
          finalizeLock(encrypted);
        })
        .catch(() => {
          finalizeLock(prevEnv?.encrypted ?? null);
        });
    } else {
      finalizeLock(prevEnv?.encrypted ?? null);
    }
  }, []);

  useEffect(() => {
    const minutes = snapshot.settings.autoLockMinutes;
    if (vaultStatus !== 'unlocked_encrypted' || !minutes || minutes <= 0) return;

    const onUserInteract = () => {
      lastActivityRef.current = Date.now();
    };
    window.addEventListener('pointerdown', onUserInteract, { passive: true });
    window.addEventListener('keydown', onUserInteract, { passive: true });

    const interval = window.setInterval(() => {
      const idleMs = Date.now() - lastActivityRef.current;
      if (idleMs >= minutes * 60_000) {
        lockVault();
      }
    }, 15_000);

    return () => {
      window.removeEventListener('pointerdown', onUserInteract);
      window.removeEventListener('keydown', onUserInteract);
      window.clearInterval(interval);
    };
  }, [vaultStatus, snapshot.settings.autoLockMinutes, lockVault]);

  useEffect(() => {
    return () => {
      testAbortRef.current?.abort();
    };
  }, []);

  // --- CRUD & Organization ---

  const addKey = useCallback(
    (input: AddApiKeyInput): { ok: boolean; entry?: ApiKeyEntry; error?: string } => {
      const trimmedKey = input.apiKey.trim();
      const formatCheck = validateGeminiKeyFormat(trimmedKey);
      if (!formatCheck.valid) {
        return { ok: false, error: formatCheck.error ?? 'Format API Key tidak valid.' };
      }

      const fp = computeKeyFingerprint(trimmedKey);
      const duplicate = snapshotRef.current.entries.find((e) => e.fingerprint === fp);
      if (duplicate) {
        return {
          ok: false,
          error: `API Key ini sudah tersimpan dengan nama "${duplicate.label}".`,
        };
      }

      const nextOrder = snapshotRef.current.entries.length;
      const entry = createApiKeyEntry({
        label: input.label.trim() || `Key #${nextOrder + 1}`,
        apiKey: trimmedKey,
        tier: input.tier ?? 'free',
        notes: input.notes ?? '',
        enabled: input.enabled ?? true,
        priorityOrder: nextOrder,
        weight: input.weight ?? 3,
        softLimits: input.softLimits,
      });

      commitSnapshot((prev) => ({
        ...prev,
        entries: [...prev.entries, entry],
        settings: {
          ...prev.settings,
          pinnedKeyId: prev.settings.pinnedKeyId ?? entry.id,
        },
        activityLog: appendActivityEvent(prev.activityLog, {
          type: 'bank_change',
          keyId: entry.id,
          keyLabel: entry.label,
          message: `Menambahkan key "${entry.label}" (${maskApiKey(entry.apiKey)}).`,
        }),
        updatedAt: Date.now(),
      }));

      return { ok: true, entry };
    },
    [commitSnapshot]
  );

  const bulkImportKeys = useCallback(
    (
      candidates: ParsedBulkKeyCandidate[]
    ): { addedCount: number; skippedCount: number; addedEntries: ApiKeyEntry[] } => {
      const validItems = candidates.filter((c) => c.status === 'valid');
      if (validItems.length === 0) {
        return { addedCount: 0, skippedCount: candidates.length, addedEntries: [] };
      }

      const existingFps = new Set(snapshotRef.current.entries.map((e) => e.fingerprint));
      const created: ApiKeyEntry[] = [];
      let order = snapshotRef.current.entries.length;

      for (const item of validItems) {
        if (existingFps.has(item.fingerprint)) continue;
        existingFps.add(item.fingerprint);
        created.push(
          createApiKeyEntry({
            label: item.label,
            apiKey: item.apiKey,
            tier: item.tier,
            priorityOrder: order,
            weight: item.tier === 'paid' ? 4 : 3,
          })
        );
        order += 1;
      }

      if (created.length > 0) {
        commitSnapshot((prev) => ({
          ...prev,
          entries: [...prev.entries, ...created],
          settings: {
            ...prev.settings,
            pinnedKeyId: prev.settings.pinnedKeyId ?? created[0].id,
          },
          activityLog: appendActivityEvent(prev.activityLog, {
            type: 'bank_change',
            message: `Impor massal berhasil menambahkan ${created.length} API Key baru.`,
          }),
          updatedAt: Date.now(),
        }));
      }

      return {
        addedCount: created.length,
        skippedCount: candidates.length - created.length,
        addedEntries: created,
      };
    },
    [commitSnapshot]
  );

  const updateKey = useCallback(
    (id: string, patch: UpdateApiKeyPatch): { ok: boolean; error?: string } => {
      const target = snapshotRef.current.entries.find((e) => e.id === id);
      if (!target) return { ok: false, error: 'Key tidak ditemukan.' };

      let nextApiKey = target.apiKey;
      let nextFingerprint = target.fingerprint;
      let keySecretChanged = false;

      if (typeof patch.apiKey === 'string' && patch.apiKey.trim() !== target.apiKey) {
        const trimmed = patch.apiKey.trim();
        const check = validateGeminiKeyFormat(trimmed);
        if (!check.valid) {
          return { ok: false, error: check.error ?? 'Format API Key tidak valid.' };
        }
        const fp = computeKeyFingerprint(trimmed);
        const duplicate = snapshotRef.current.entries.find(
          (e) => e.id !== id && e.fingerprint === fp
        );
        if (duplicate) {
          return {
            ok: false,
            error: `API Key ini sudah digunakan oleh "${duplicate.label}".`,
          };
        }
        nextApiKey = trimmed;
        nextFingerprint = fp;
        keySecretChanged = true;
      }

      commitSnapshot((prev) => ({
        ...prev,
        entries: prev.entries.map((entry) => {
          if (entry.id !== id) return entry;
          return {
            ...entry,
            label: patch.label !== undefined ? patch.label.trim() || entry.label : entry.label,
            apiKey: nextApiKey,
            fingerprint: nextFingerprint,
            tier: patch.tier ?? entry.tier,
            notes: patch.notes !== undefined ? patch.notes.trim() : entry.notes,
            weight:
              patch.weight !== undefined
                ? Math.min(5, Math.max(1, Math.round(patch.weight)))
                : entry.weight,
            enabled: patch.enabled ?? entry.enabled,
            softLimits: patch.softLimits ?? entry.softLimits,
            healthStatus: keySecretChanged ? 'unknown' : entry.healthStatus,
            cooldownUntil: keySecretChanged ? null : entry.cooldownUntil,
            cooldownReason: keySecretChanged ? null : entry.cooldownReason,
            modelSupport: keySecretChanged ? {} : entry.modelSupport,
            updatedAt: Date.now(),
          };
        }),
        activityLog: appendActivityEvent(prev.activityLog, {
          type: 'bank_change',
          keyId: id,
          keyLabel: patch.label?.trim() || target.label,
          message: `Memperbarui pengaturan key "${patch.label?.trim() || target.label}".`,
        }),
        updatedAt: Date.now(),
      }));

      return { ok: true };
    },
    [commitSnapshot]
  );

  const deleteKey = useCallback(
    (id: string): ApiKeyEntry | null => {
      const removed = snapshotRef.current.entries.find((e) => e.id === id) ?? null;
      if (!removed) return null;

      commitSnapshot((prev) => {
        const remaining = prev.entries
          .filter((e) => e.id !== id)
          .map((e, idx) => ({ ...e, priorityOrder: idx }));
        return {
          ...prev,
          entries: remaining,
          settings: {
            ...prev.settings,
            pinnedKeyId:
              prev.settings.pinnedKeyId === id ? remaining[0]?.id ?? null : prev.settings.pinnedKeyId,
          },
          activityLog: appendActivityEvent(prev.activityLog, {
            type: 'bank_change',
            keyId: removed.id,
            keyLabel: removed.label,
            message: `Menghapus key "${removed.label}" dari Bank API Key.`,
          }),
          updatedAt: Date.now(),
        };
      });

      return removed;
    },
    [commitSnapshot]
  );

  const restoreDeletedKey = useCallback(
    (entry: ApiKeyEntry) => {
      commitSnapshot((prev) => {
        if (prev.entries.some((e) => e.fingerprint === entry.fingerprint)) {
          return prev;
        }
        const inserted = [...prev.entries];
        const insertIdx = Math.min(inserted.length, Math.max(0, entry.priorityOrder));
        inserted.splice(insertIdx, 0, entry);
        return {
          ...prev,
          entries: inserted.map((item, idx) => ({ ...item, priorityOrder: idx })),
          activityLog: appendActivityEvent(prev.activityLog, {
            type: 'bank_change',
            keyId: entry.id,
            keyLabel: entry.label,
            message: `Memulihkan key "${entry.label}".`,
          }),
          updatedAt: Date.now(),
        };
      });
    },
    [commitSnapshot]
  );

  const toggleKeyEnabled = useCallback(
    (id: string) => {
      commitSnapshot((prev) => ({
        ...prev,
        entries: prev.entries.map((entry) =>
          entry.id === id ? { ...entry, enabled: !entry.enabled, updatedAt: Date.now() } : entry
        ),
        updatedAt: Date.now(),
      }));
    },
    [commitSnapshot]
  );

  const setPinnedKey = useCallback(
    (id: string | null) => {
      commitSnapshot((prev) => ({
        ...prev,
        settings: {
          ...prev.settings,
          pinnedKeyId: id,
        },
        updatedAt: Date.now(),
      }));
    },
    [commitSnapshot]
  );

  const moveKeyPriority = useCallback(
    (id: string, direction: 'up' | 'down') => {
      commitSnapshot((prev) => {
        const ordered = [...prev.entries].sort((a, b) => a.priorityOrder - b.priorityOrder);
        const index = ordered.findIndex((e) => e.id === id);
        if (index < 0) return prev;
        const swapIndex = direction === 'up' ? index - 1 : index + 1;
        if (swapIndex < 0 || swapIndex >= ordered.length) return prev;
        [ordered[index], ordered[swapIndex]] = [ordered[swapIndex], ordered[index]];
        return {
          ...prev,
          entries: ordered.map((item, idx) => ({ ...item, priorityOrder: idx })),
          updatedAt: Date.now(),
        };
      });
    },
    [commitSnapshot]
  );

  const resetKeyHealth = useCallback(
    (id: string) => {
      commitSnapshot((prev) => ({
        ...prev,
        entries: prev.entries.map((entry) =>
          entry.id === id
            ? {
                ...entry,
                healthStatus: 'unknown',
                cooldownUntil: null,
                cooldownReason: null,
                modelSupport: {},
                stats: {
                  ...entry.stats,
                  consecutiveFailures: 0,
                  lastErrorMessage: null,
                  lastErrorKind: null,
                },
                updatedAt: Date.now(),
              }
            : entry
        ),
        activityLog: appendActivityEvent(prev.activityLog, {
          type: 'bank_change',
          keyId: id,
          keyLabel: prev.entries.find((e) => e.id === id)?.label,
          message: `Status cooldown/circuit key direset secara manual.`,
        }),
        updatedAt: Date.now(),
      }));
    },
    [commitSnapshot]
  );

  const resetAllCooldowns = useCallback(() => {
    commitSnapshot((prev) => ({
      ...prev,
      entries: prev.entries.map((entry) => ({
        ...entry,
        healthStatus: entry.healthStatus === 'invalid' ? 'unknown' : entry.healthStatus === 'cooldown' || entry.healthStatus === 'quota_exceeded' || entry.healthStatus === 'degraded' ? 'unknown' : entry.healthStatus,
        cooldownUntil: null,
        cooldownReason: null,
        modelSupport: {},
        stats: {
          ...entry.stats,
          consecutiveFailures: 0,
        },
        updatedAt: Date.now(),
      })),
      activityLog: appendActivityEvent(prev.activityLog, {
        type: 'bank_change',
        message: 'Seluruh status cooldown dan circuit breaker telah direset.',
      }),
      updatedAt: Date.now(),
    }));
  }, [commitSnapshot]);

  const clearAllKeys = useCallback(() => {
    commitSnapshot((prev) => ({
      ...prev,
      entries: [],
      settings: {
        ...prev.settings,
        pinnedKeyId: null,
        roundRobinCursor: 0,
      },
      activityLog: appendActivityEvent(prev.activityLog, {
        type: 'bank_change',
        message: 'Seluruh API Key telah dihapus dari Bank.',
      }),
      updatedAt: Date.now(),
    }));
  }, [commitSnapshot]);

  const updateSettings = useCallback(
    (patch: Partial<ApiKeyBankSettings>) => {
      commitSnapshot((prev) => ({
        ...prev,
        settings: {
          ...prev.settings,
          ...patch,
        },
        updatedAt: Date.now(),
      }));
    },
    [commitSnapshot]
  );

  const clearActivityLog = useCallback(() => {
    commitSnapshot((prev) => ({
      ...prev,
      activityLog: [],
      updatedAt: Date.now(),
    }));
  }, [commitSnapshot]);

  // --- Diagnostics ---

  const testSingleKey = useCallback(
    async (
      keyId: string,
      modelsToTest: AIModelId[] = AI_MODELS.map((m) => m.id),
      externalSignal?: AbortSignal
    ): Promise<ApiKeyTestSingleResult[]> => {
      const target = snapshotRef.current.entries.find((e) => e.id === keyId);
      if (!target) return [];

      setTestingKeyIds((prev) => new Set(prev).add(keyId));
      const results: ApiKeyTestSingleResult[] = [];

      try {
        for (const model of modelsToTest) {
          if (externalSignal?.aborted) break;
          const res = await testGeminiApiKey(target.apiKey, model, externalSignal);
          const item: ApiKeyTestSingleResult = {
            keyId,
            model,
            ok: res.ok,
            latencyMs: res.latencyMs ?? 0,
            message: res.message,
            displayName: res.modelDisplayName,
            httpStatus: res.httpStatus,
            errorKind: res.errorKind,
          };
          results.push(item);

          commitSnapshot((prev) => ({
            ...prev,
            entries: prev.entries.map((entry) => {
              if (entry.id !== keyId) return entry;
              const testedAt = Date.now();
              const nextModelSupport = {
                ...entry.modelSupport,
                [model]: {
                  supported: res.ok,
                  checkedAt: testedAt,
                  latencyMs: res.latencyMs,
                  displayName: res.modelDisplayName,
                  errorMessage: res.ok ? undefined : res.message,
                },
              };

              let nextHealth = entry.healthStatus;
              let nextCooldownUntil = entry.cooldownUntil;
              let nextCooldownReason = entry.cooldownReason;

              if (res.ok) {
                if (entry.healthStatus === 'unknown' || entry.healthStatus === 'invalid' || entry.healthStatus === 'degraded') {
                  nextHealth = 'healthy';
                }
                nextCooldownUntil = null;
                nextCooldownReason = null;
              } else if (res.errorKind === 'auth') {
                nextHealth = 'invalid';
                nextCooldownUntil = null;
                nextCooldownReason = res.message;
              } else if (res.errorKind === 'rate_limit') {
                nextHealth = 'cooldown';
                nextCooldownUntil = testedAt + 60_000;
                nextCooldownReason = 'Rate limit saat pengujian koneksi (60d).';
              }

              const prevAvg = entry.stats.avgLatencyMs;
              const nextAvg =
                res.ok && res.latencyMs
                  ? prevAvg === null
                    ? res.latencyMs
                    : Math.round(prevAvg * 0.7 + res.latencyMs * 0.3)
                  : prevAvg;

              return {
                ...entry,
                healthStatus: nextHealth,
                cooldownUntil: nextCooldownUntil,
                cooldownReason: nextCooldownReason,
                modelSupport: nextModelSupport,
                stats: {
                  ...entry.stats,
                  avgLatencyMs: nextAvg,
                  lastLatencyMs: res.latencyMs ?? entry.stats.lastLatencyMs,
                  lastErrorMessage: res.ok ? entry.stats.lastErrorMessage : res.message,
                  lastErrorKind: res.ok ? entry.stats.lastErrorKind : res.errorKind ?? null,
                },
                updatedAt: testedAt,
              };
            }),
            activityLog: appendActivityEvent(prev.activityLog, {
              type: res.ok ? 'test_ok' : 'test_error',
              keyId,
              keyLabel: target.label,
              model,
              latencyMs: res.latencyMs,
              httpStatus: res.httpStatus,
              message: res.ok
                ? `Uji ${target.label} (${model}) berhasil · ${res.latencyMs ?? 0} ms`
                : `Uji ${target.label} (${model}) gagal: ${res.message}`,
            }),
            updatedAt: Date.now(),
          }));
        }
      } finally {
        setTestingKeyIds((prev) => {
          const next = new Set(prev);
          next.delete(keyId);
          return next;
        });
      }

      return results;
    },
    [commitSnapshot]
  );

  const testAllKeys = useCallback(
    async (modelsToTest: AIModelId[] = AI_MODELS.map((m) => m.id)) => {
      const targets = snapshotRef.current.entries.filter((e) => e.enabled);
      if (targets.length === 0) return;

      testAbortRef.current?.abort();
      const controller = new AbortController();
      testAbortRef.current = controller;

      setIsTestingAll(true);
      setTestAllProgress({ done: 0, total: targets.length });

      let doneCount = 0;
      const concurrency = 3;
      const queue = [...targets];

      const worker = async () => {
        while (queue.length > 0 && !controller.signal.aborted) {
          const nextKey = queue.shift();
          if (!nextKey) break;
          await testSingleKey(nextKey.id, modelsToTest, controller.signal);
          doneCount += 1;
          setTestAllProgress({ done: doneCount, total: targets.length });
        }
      };

      try {
        await Promise.all(
          Array.from({ length: Math.min(concurrency, targets.length) }, () => worker())
        );
      } finally {
        setIsTestingAll(false);
        setTestAllProgress(null);
      }
    },
    [testSingleKey]
  );

  const cancelTests = useCallback(() => {
    testAbortRef.current?.abort();
    setIsTestingAll(false);
    setTestAllProgress(null);
  }, []);

  // --- Vault Encryption & Backup ---

  const enableVaultEncryption = useCallback(
    async (passphrase: string): Promise<{ ok: boolean; error?: string }> => {
      if (!isWebCryptoAvailable()) {
        return { ok: false, error: 'Web Crypto API tidak didukung di browser ini.' };
      }
      if (passphrase.length < MIN_VAULT_PASSPHRASE_LENGTH) {
        return {
          ok: false,
          error: `Passphrase minimal ${MIN_VAULT_PASSPHRASE_LENGTH} karakter.`,
        };
      }

      try {
        const nextSnap = sanitizeSnapshot(
          {
            ...snapshotRef.current,
            settings: {
              ...snapshotRef.current.settings,
              persistToBrowser: true,
            },
            activityLog: appendActivityEvent(snapshotRef.current.activityLog, {
              type: 'vault',
              message: 'Kunci Brankas AES-256-GCM diaktifkan untuk penyimpanan lokal.',
            }),
            updatedAt: Date.now(),
          },
          Date.now()
        );

        const { payload, cryptoKey, salt } = await encryptObjectWithPassphrase(
          nextSnap,
          passphrase
        );
        const meta = buildVaultPublicMetadata(nextSnap);
        saveEncryptedBankToStorage(payload, meta);

        cryptoSessionRef.current = {
          cryptoKey,
          salt,
          iterations: payload.iterations,
        };
        snapshotRef.current = nextSnap;
        vaultStatusRef.current = 'unlocked_encrypted';
        setSnapshot(nextSnap);
        setVaultStatus('unlocked_encrypted');
        setLockedEnvelope({ metadata: meta, encrypted: payload });
        touchActivity();
        return { ok: true };
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : 'Gagal mengenkripsi brankas.',
        };
      }
    },
    [touchActivity]
  );

  const unlockVault = useCallback(
    async (passphrase: string): Promise<{ ok: boolean; error?: string }> => {
      const env = lockedEnvelopeRef.current;
      if (!env) return { ok: false, error: 'Data brankas terenkripsi tidak ditemukan.' };
      if (!passphrase) return { ok: false, error: 'Masukkan passphrase terlebih dahulu.' };

      try {
        const { data, cryptoKey, salt } = await decryptObjectWithPassphrase<ApiKeyBankSnapshot>(
          env.encrypted,
          passphrase
        );
        const clean = sanitizeSnapshot(data, Date.now());
        cryptoSessionRef.current = {
          cryptoKey,
          salt,
          iterations: env.encrypted.iterations,
        };
        snapshotRef.current = clean;
        vaultStatusRef.current = 'unlocked_encrypted';
        setSnapshot(clean);
        setVaultStatus('unlocked_encrypted');
        touchActivity();
        return { ok: true };
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : 'Passphrase tidak cocok.',
        };
      }
    },
    [touchActivity]
  );

  const changeVaultPassphrase = useCallback(
    async (
      currentPassphrase: string,
      newPassphrase: string
    ): Promise<{ ok: boolean; error?: string }> => {
      const env = lockedEnvelopeRef.current;
      if (!env || vaultStatusRef.current !== 'unlocked_encrypted') {
        return { ok: false, error: 'Brankas belum dalam mode terenkripsi.' };
      }
      if (newPassphrase.length < MIN_VAULT_PASSPHRASE_LENGTH) {
        return {
          ok: false,
          error: `Passphrase baru minimal ${MIN_VAULT_PASSPHRASE_LENGTH} karakter.`,
        };
      }
      try {
        // Verify current passphrase first
        await decryptObjectWithPassphrase<ApiKeyBankSnapshot>(env.encrypted, currentPassphrase);
        const nextSnap = sanitizeSnapshot(
          {
            ...snapshotRef.current,
            activityLog: appendActivityEvent(snapshotRef.current.activityLog, {
              type: 'vault',
              message: 'Passphrase Kunci Brankas AES-256-GCM berhasil diperbarui.',
            }),
            updatedAt: Date.now(),
          },
          Date.now()
        );
        const { payload, cryptoKey, salt } = await encryptObjectWithPassphrase(
          nextSnap,
          newPassphrase
        );
        const meta = buildVaultPublicMetadata(nextSnap);
        saveEncryptedBankToStorage(payload, meta);
        cryptoSessionRef.current = { cryptoKey, salt, iterations: payload.iterations };
        snapshotRef.current = nextSnap;
        setSnapshot(nextSnap);
        setLockedEnvelope({ metadata: meta, encrypted: payload });
        touchActivity();
        return { ok: true };
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : 'Passphrase lama tidak cocok.',
        };
      }
    },
    [touchActivity]
  );

  const disableVaultEncryption = useCallback(
    async (currentPassphrase: string): Promise<{ ok: boolean; error?: string }> => {
      const env = lockedEnvelopeRef.current;
      if (!env || vaultStatusRef.current !== 'unlocked_encrypted') {
        return { ok: false, error: 'Enkripsi brankas tidak sedang aktif.' };
      }
      try {
        await decryptObjectWithPassphrase<ApiKeyBankSnapshot>(env.encrypted, currentPassphrase);
        const nextSnap = sanitizeSnapshot(
          {
            ...snapshotRef.current,
            activityLog: appendActivityEvent(snapshotRef.current.activityLog, {
              type: 'vault',
              message: 'Kunci Brankas AES-256-GCM dinonaktifkan (kembali ke mode standar).',
            }),
            updatedAt: Date.now(),
          },
          Date.now()
        );
        cryptoSessionRef.current = null;
        vaultStatusRef.current = 'unlocked_plain';
        setVaultStatus('unlocked_plain');
        setLockedEnvelope(null);
        snapshotRef.current = nextSnap;
        setSnapshot(nextSnap);
        savePlainBankToStorage(nextSnap);
        return { ok: true };
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : 'Passphrase tidak cocok.',
        };
      }
    },
    []
  );

  const resetLockedVault = useCallback(() => {
    clearBankStorage();
    cryptoSessionRef.current = null;
    const empty = createEmptyBankSnapshot();
    snapshotRef.current = empty;
    vaultStatusRef.current = 'unlocked_plain';
    setSnapshot(empty);
    setVaultStatus('unlocked_plain');
    setLockedEnvelope(null);
  }, []);

  const exportBackup = useCallback(
    async (options: {
      encrypted: boolean;
      passphrase?: string;
    }): Promise<{ jsonText: string; filename: string }> => {
      const snap = snapshotRef.current;
      const exportedAt = Date.now();
      const plainBackup: ApiKeyBackupFilePlain = {
        format: 'quizlab-api-key-bank-backup',
        version: 2,
        encrypted: false,
        exportedAt,
        entries: snap.entries.map((e) => ({
          label: e.label,
          apiKey: e.apiKey,
          tier: e.tier,
          notes: e.notes,
          enabled: e.enabled,
          priorityOrder: e.priorityOrder,
          weight: e.weight,
          softLimits: e.softLimits,
        })),
        settings: {
          strategy: snap.settings.strategy,
          autoFailover: snap.settings.autoFailover,
          maxFailoverAttempts: snap.settings.maxFailoverAttempts,
          manualFallbackToHealthy: snap.settings.manualFallbackToHealthy,
          respectSoftLimits: snap.settings.respectSoftLimits,
        },
      };

      const dateTag = new Date(exportedAt).toISOString().slice(0, 10);
      if (options.encrypted) {
        if (!options.passphrase || options.passphrase.length < MIN_VAULT_PASSPHRASE_LENGTH) {
          throw new Error(
            `Passphrase backup minimal ${MIN_VAULT_PASSPHRASE_LENGTH} karakter.`
          );
        }
        const encryptedFile = await createEncryptedBackupFile(plainBackup, options.passphrase);
        return {
          jsonText: JSON.stringify(encryptedFile, null, 2),
          filename: `quizlab-api-bank-encrypted-${dateTag}.json`,
        };
      }

      return {
        jsonText: JSON.stringify(plainBackup, null, 2),
        filename: `quizlab-api-bank-${dateTag}.json`,
      };
    },
    []
  );

  const importBackupPlain = useCallback(
    (
      backup: ApiKeyBackupFilePlain,
      mode: 'merge' | 'replace'
    ): { addedCount: number; skippedCount: number } => {
      const existingFps =
        mode === 'replace'
          ? new Set<string>()
          : new Set(snapshotRef.current.entries.map((e) => e.fingerprint));

      const imported: ApiKeyEntry[] = [];
      let skippedCount = 0;
      let order = mode === 'replace' ? 0 : snapshotRef.current.entries.length;

      for (const raw of backup.entries) {
        const cleanKey = String(raw.apiKey ?? '').trim();
        if (!validateGeminiKeyFormat(cleanKey).valid) {
          skippedCount += 1;
          continue;
        }
        const fp = computeKeyFingerprint(cleanKey);
        if (existingFps.has(fp)) {
          skippedCount += 1;
          continue;
        }
        existingFps.add(fp);
        imported.push(
          createApiKeyEntry({
            label: raw.label || `Key #${order + 1}`,
            apiKey: cleanKey,
            tier: raw.tier ?? 'free',
            notes: raw.notes ?? '',
            enabled: raw.enabled ?? true,
            priorityOrder: order,
            weight: raw.weight ?? 3,
            softLimits: raw.softLimits,
          })
        );
        order += 1;
      }

      commitSnapshot((prev) => {
        const nextEntries = mode === 'replace' ? imported : [...prev.entries, ...imported];
        return {
          ...prev,
          entries: nextEntries.map((item, idx) => ({ ...item, priorityOrder: idx })),
          settings: {
            ...prev.settings,
            ...(mode === 'replace' && backup.settings ? backup.settings : {}),
            pinnedKeyId:
              mode === 'replace'
                ? nextEntries[0]?.id ?? null
                : prev.settings.pinnedKeyId ?? nextEntries[0]?.id ?? null,
          },
          activityLog: appendActivityEvent(prev.activityLog, {
            type: 'vault',
            message: `Impor backup (${mode === 'replace' ? 'ganti semua' : 'gabung'}): ${imported.length} key ditambahkan, ${skippedCount} dilewati.`,
          }),
          updatedAt: Date.now(),
        };
      });

      return { addedCount: imported.length, skippedCount };
    },
    [commitSnapshot]
  );

  // --- Execution Engine with Auto-Failover & Circuit Breaker ---

  const executeWithBank: ApiKeyExecutor = useCallback(
    async ({ model, operation, signal, onAttemptStart, onFailover, task }) => {
      if (vaultStatusRef.current === 'locked') {
        throw new Error(
          'Brankas Bank API Key sedang terkunci. Buka kunci brankas terlebih dahulu untuk menjalankan proses AI.'
        );
      }

      const currentSnap = snapshotRef.current;
      if (currentSnap.entries.length === 0) {
        throw new Error(
          'Belum ada Gemini API Key di Bank API Key. Tambahkan minimal satu key terlebih dahulu.'
        );
      }

      const candidates = selectExecutableCandidates({
        entries: currentSnap.entries,
        settings: currentSnap.settings,
        model,
        now: Date.now(),
      });

      if (candidates.length === 0) {
        const anyEnabled = currentSnap.entries.some((e) => e.enabled);
        if (!anyEnabled) {
          throw new Error(
            'Semua API Key di Bank sedang dinonaktifkan. Aktifkan minimal satu key di Bank API Key.'
          );
        }
        throw new Error(
          `Tidak ada API Key yang siap untuk model ${model} saat ini (semua sedang cooldown, tidak valid, atau tidak mendukung model). Buka Bank API Key untuk memeriksa atau mereset status.`
        );
      }

      // Advance round-robin cursor immediately so parallel calls spread cleanly
      if (currentSnap.settings.strategy === 'round_robin') {
        commitSnapshot((prev) => ({
          ...prev,
          settings: {
            ...prev.settings,
            roundRobinCursor: (prev.settings.roundRobinCursor + 1) % Math.max(1, candidates.length),
          },
        }));
      }

      let lastError: unknown = null;

      for (let idx = 0; idx < candidates.length; idx++) {
        if (signal?.aborted) {
          const abortErr = new Error('Proses dibatalkan oleh pengguna.');
          abortErr.name = 'AbortError';
          throw abortErr;
        }

        const candidate = candidates[idx];
        const ctx: SelectedApiKeyContext = {
          entryId: candidate.entry.id,
          label: candidate.entry.label,
          maskedKey: maskApiKey(candidate.entry.apiKey),
          apiKey: candidate.entry.apiKey,
          attemptIndex: idx,
          totalCandidates: candidates.length,
        };

        onAttemptStart?.(ctx);
        const startedAt = nowPerfMs();

        try {
          const result = await task(ctx);
          const latencyMs = Math.max(1, Math.round(nowPerfMs() - startedAt));

          commitSnapshot((prev) => ({
            ...prev,
            entries: prev.entries.map((entry) =>
              entry.id === ctx.entryId
                ? applyRequestSuccess(entry, model, latencyMs, Date.now())
                : entry
            ),
            activityLog: appendActivityEvent(prev.activityLog, {
              type: 'request_ok',
              keyId: ctx.entryId,
              keyLabel: ctx.label,
              model,
              operation,
              latencyMs,
              message: `${operation === 'generate' ? 'Generate kuis' : operation === 'remedial' ? 'Remedial AI' : 'Evaluasi AI'} sukses dengan "${ctx.label}" (${latencyMs} ms).`,
            }),
            updatedAt: Date.now(),
          }));

          return {
            result,
            usedKey: ctx,
            failedOver: idx > 0,
          };
        } catch (err) {
          lastError = err;
          if (
            signal?.aborted ||
            (err instanceof Error && err.name === 'AbortError') ||
            (err instanceof DOMException && err.name === 'AbortError')
          ) {
            throw err;
          }

          const latestEntry =
            snapshotRef.current.entries.find((e) => e.id === ctx.entryId) ?? candidate.entry;

          const classified =
            err instanceof GeminiApiError
              ? classifyGeminiHttpError(
                  err.status,
                  err.rawMessage,
                  model,
                  err.retryAfterSeconds,
                  latestEntry.stats.consecutiveFailures
                )
              : null;

          if (classified) {
            commitSnapshot((prev) => {
              let nextLog = appendActivityEvent(prev.activityLog, {
                type: classified.openCircuit
                  ? 'circuit_open'
                  : classified.cooldownMs !== null
                    ? 'cooldown'
                    : 'request_error',
                keyId: ctx.entryId,
                keyLabel: ctx.label,
                model,
                operation,
                httpStatus: classified.status,
                message: `"${ctx.label}" gagal (HTTP ${classified.status}): ${classified.cooldownReason ?? classified.userMessage}`,
              });

              const nextCandidate = candidates[idx + 1];
              if (
                prev.settings.autoFailover &&
                classified.retryableWithAnotherKey &&
                nextCandidate
              ) {
                nextLog = appendActivityEvent(nextLog, {
                  type: 'failover',
                  keyId: nextCandidate.entry.id,
                  keyLabel: nextCandidate.entry.label,
                  model,
                  operation,
                  httpStatus: classified.status,
                  message: `Auto-failover: beralih dari "${ctx.label}" → "${nextCandidate.entry.label}" (HTTP ${classified.status}).`,
                });
              }

              return {
                ...prev,
                entries: prev.entries.map((entry) =>
                  entry.id === ctx.entryId
                    ? applyRequestFailure(entry, model, classified, Date.now())
                    : entry
                ),
                activityLog: nextLog,
                updatedAt: Date.now(),
              };
            });

            const nextCandidate = candidates[idx + 1];
            if (
              snapshotRef.current.settings.autoFailover &&
              classified.retryableWithAnotherKey &&
              nextCandidate
            ) {
              onFailover?.({
                fromKeyLabel: ctx.label,
                toKeyLabel: nextCandidate.entry.label,
                reason:
                  classified.status === 429
                    ? 'HTTP 429 Kuota/Rate Limit'
                    : classified.status === 401 || classified.status === 403
                      ? `HTTP ${classified.status} Key Tidak Valid`
                      : classified.status === 404
                        ? 'Model Tidak Tersedia'
                        : `HTTP ${classified.status} Gangguan Sementara`,
                attempt: idx + 2,
                maxAttempts: candidates.length,
              });
              continue;
            }
          }

          throw err;
        }
      }

      throw lastError instanceof Error
        ? lastError
        : new Error('Seluruh kandidat API Key gagal memproses permintaan.');
    },
    [commitSnapshot]
  );

  // --- Computed Telemetry & Summary ---

  const rankedForActiveModel = useMemo(
    () =>
      rankCandidateKeys({
        entries: snapshot.entries,
        settings: snapshot.settings,
        model: activeModel,
        now,
      }),
    [snapshot.entries, snapshot.settings, activeModel, now]
  );

  const summary: ApiKeyBankSummary = useMemo(() => {
    if (vaultStatus === 'locked') {
      const meta = lockedEnvelope?.metadata;
      return {
        vaultStatus: 'locked',
        isEncrypted: true,
        persistToBrowser: true,
        totalKeys: meta?.keyCount ?? 0,
        enabledKeys: meta?.enabledCount ?? 0,
        readyKeys: 0,
        cooldownKeys: 0,
        invalidKeys: 0,
        strategy: meta?.strategy ?? 'adaptive',
        autoFailover: true,
        hasUsableKey: false,
        nextCandidateLabel: null,
        nextCandidateMasked: null,
        totalRequests: 0,
        overallSuccessRate: null,
        averageLatencyMs: null,
        statusTone: 'locked',
      };
    }

    const entries = snapshot.entries;
    const totalKeys = entries.length;
    const enabledKeys = entries.filter((e) => e.enabled).length;
    let cooldownKeys = 0;
    let invalidKeys = 0;
    let totalRequests = 0;
    let totalSuccess = 0;
    let latencySum = 0;
    let latencyCount = 0;

    for (const entry of entries) {
      const st = getEffectiveHealthStatus(entry, now);
      if (st === 'cooldown' || st === 'quota_exceeded') cooldownKeys += 1;
      if (st === 'invalid') invalidKeys += 1;
      totalRequests += entry.stats.totalRequests;
      totalSuccess += entry.stats.successCount;
      if (entry.stats.avgLatencyMs !== null) {
        latencySum += entry.stats.avgLatencyMs;
        latencyCount += 1;
      }
    }

    const executable = rankedForActiveModel.filter((item) => item.eligible);
    const readyKeys = executable.length;
    const nextCandidate = executable[0]?.entry ?? null;
    const hasUsableKey = readyKeys > 0;

    const statusTone: ApiKeyBankSummary['statusTone'] =
      totalKeys === 0 ? 'empty' : hasUsableKey ? 'ready' : 'warning';

    return {
      vaultStatus,
      isEncrypted: vaultStatus === 'unlocked_encrypted',
      persistToBrowser: snapshot.settings.persistToBrowser,
      totalKeys,
      enabledKeys,
      readyKeys,
      cooldownKeys,
      invalidKeys,
      strategy: snapshot.settings.strategy,
      autoFailover: snapshot.settings.autoFailover,
      hasUsableKey,
      nextCandidateLabel: nextCandidate?.label ?? null,
      nextCandidateMasked: nextCandidate ? maskApiKey(nextCandidate.apiKey) : null,
      totalRequests,
      overallSuccessRate:
        totalRequests > 0 ? Math.round((totalSuccess / totalRequests) * 100) : null,
      averageLatencyMs: latencyCount > 0 ? Math.round(latencySum / latencyCount) : null,
      statusTone,
    };
  }, [vaultStatus, lockedEnvelope, snapshot, rankedForActiveModel, now]);

  return {
    snapshot,
    vaultStatus,
    lockedMetadata: lockedEnvelope?.metadata ?? null,
    now,
    summary,
    rankedForActiveModel,
    testingKeyIds,
    isTestingAll,
    testAllProgress,
    addKey,
    bulkImportKeys,
    updateKey,
    deleteKey,
    restoreDeletedKey,
    toggleKeyEnabled,
    setPinnedKey,
    moveKeyPriority,
    resetKeyHealth,
    resetAllCooldowns,
    clearAllKeys,
    updateSettings,
    clearActivityLog,
    testSingleKey,
    testAllKeys,
    cancelTests,
    enableVaultEncryption,
    unlockVault,
    lockVault,
    changeVaultPassphrase,
    disableVaultEncryption,
    resetLockedVault,
    exportBackup,
    importBackupPlain,
    executeWithBank,
  };
}

export type UseApiKeyBankReturn = ReturnType<typeof useApiKeyBank>;
