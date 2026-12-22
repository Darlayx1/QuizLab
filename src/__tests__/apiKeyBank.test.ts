import { renderHook, act } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_QUIZ_CONFIG } from '../constants/presets';
import { useApiKeyBank } from '../hooks/useApiKeyBank';
import {
  API_KEY_BANK_STORAGE_KEY,
  LEGACY_API_KEY_STORAGE_KEY,
  LEGACY_REMEMBER_STORAGE_KEY,
  clearBankStorage,
  loadApiKeyBankFromStorage,
} from '../services/apiKeyBankStore';
import {
  computeKeyFingerprint,
  createEncryptedBackupFile,
  decryptBackupFile,
  decryptObjectWithPassphrase,
  encryptObjectWithPassphrase,
  maskApiKey,
  parseBackupFileEnvelope,
  validateGeminiKeyFormat,
} from '../services/apiKeyCrypto';
import {
  DEFAULT_BANK_SETTINGS,
  applyRequestFailure,
  applyRequestSuccess,
  classifyGeminiHttpError,
  computeAdaptiveScore,
  createApiKeyEntry,
  getEffectiveHealthStatus,
  getKeyQuotaStatus,
  parseBulkApiKeys,
  rankCandidateKeys,
  selectExecutableCandidates,
} from '../services/apiKeyRouter';
import { generateQuizWithAI } from '../services/geminiClient';
import { loadActiveSession, saveActiveSession } from '../services/storageService';
import type { ApiKeyBackupFilePlain } from '../types/apiKeyBank';
import type { UploadedMaterial } from '../types/quiz';

const KEY_A = 'AIzaSyAlphaKey111111111111111111111';
const KEY_B = 'AIzaSyBravoKey222222222222222222222';
const KEY_C = 'AIzaSyCharlieKey3333333333333333333';

describe('API Key Bank — Crypto, Routing Engine, Storage Migration & Auto-Failover', () => {
  beforeEach(() => {
    localStorage.clear();
    clearBankStorage();
    vi.restoreAllMocks();
  });

  it('masks keys safely, validates format, and performs AES-256-GCM encryption/decryption roundtrip', async () => {
    expect(maskApiKey(KEY_A)).toBe('AIzaSy••••1111');
    expect(computeKeyFingerprint(KEY_A)).toBe(computeKeyFingerprint(`  ${KEY_A}  `));
    expect(computeKeyFingerprint(KEY_A)).not.toBe(computeKeyFingerprint(KEY_B));

    expect(validateGeminiKeyFormat(KEY_A)).toEqual({ valid: true });
    expect(validateGeminiKeyFormat('AQ.Ab8RN6TestAuthKey_1234567890-abcdef')).toEqual({
      valid: true,
    });
    expect(maskApiKey('AQ.Ab8RN6TestAuthKey_1234567890-abcdef')).toBe('AQ.Ab8••••cdef');

    const unknownPrefix = validateGeminiKeyFormat('sk-proj-12345678901234567890');
    expect(unknownPrefix.valid).toBe(true);
    expect(unknownPrefix.warning).toMatch(/AQ\./);
    expect(unknownPrefix.warning).toMatch(/AIza/);

    expect(validateGeminiKeyFormat('short').valid).toBe(false);
    expect(validateGeminiKeyFormat('AIzaSy has space 1234567890').valid).toBe(false);
    expect(validateGeminiKeyFormat(`AQ.Ab8RN6TestAuthKey\u200B1234567890`).error).toMatch(
      /tak terlihat/i
    );
    expect(validateGeminiKeyFormat(`GEMINI_API_KEY=${KEY_A}`).error).toMatch(/"="/);
    expect(validateGeminiKeyFormat(`"${KEY_A}"`).error).toMatch(/tanda kutip/i);
    expect(validateGeminiKeyFormat('AQ.Ab8RN6TestAuthKey!@#$%1234567890').error).toMatch(
      /titik/i
    );

    const secretData = { entries: [{ label: 'Utama', apiKey: KEY_A }] };
    const { payload } = await encryptObjectWithPassphrase(secretData, 'rahasia-kuat-2026', 10_000);

    expect(payload.algorithm).toBe('AES-GCM');
    expect(payload.ciphertext).not.toContain(KEY_A);

    const decrypted = await decryptObjectWithPassphrase<typeof secretData>(
      payload,
      'rahasia-kuat-2026'
    );
    expect(decrypted.data.entries[0].apiKey).toBe(KEY_A);

    await expect(
      decryptObjectWithPassphrase(payload, 'passphrase-salah')
    ).rejects.toThrow(/passphrase salah/i);

    const plainBackup: ApiKeyBackupFilePlain = {
      format: 'quizlab-api-key-bank-backup',
      version: 2,
      encrypted: false,
      exportedAt: Date.now(),
      entries: [
        {
          label: 'Backup Utama',
          apiKey: KEY_A,
          tier: 'paid',
          notes: '',
          enabled: true,
          priorityOrder: 0,
          weight: 5,
          softLimits: { rpmLimit: 10, rpdLimit: 200 },
        },
      ],
      settings: {
        strategy: 'adaptive',
        autoFailover: true,
        maxFailoverAttempts: 4,
        manualFallbackToHealthy: true,
        respectSoftLimits: true,
      },
    };

    const encFile = await createEncryptedBackupFile(plainBackup, 'backup-pass-99');
    const parsedEnv = parseBackupFileEnvelope(JSON.stringify(encFile));
    expect(parsedEnv.encrypted).toBe(true);
    if (parsedEnv.encrypted) {
      const recovered = await decryptBackupFile(parsedEnv, 'backup-pass-99');
      expect(recovered.entries).toHaveLength(1);
      expect(recovered.entries[0].apiKey).toBe(KEY_A);
    }
  });

  it('classifies HTTP errors accurately and updates circuit breaker & cooldown states', () => {
    const now = 1_700_000_000_000;
    const entry = createApiKeyEntry({ label: 'Primary', apiKey: KEY_A, priorityOrder: 0, now });

    // 401 opens circuit breaker
    const authErr = classifyGeminiHttpError(401, 'API key not valid', 'gemini-helium');
    expect(authErr.openCircuit).toBe(true);
    expect(authErr.retryableWithAnotherKey).toBe(true);
    const invalidated = applyRequestFailure(entry, 'gemini-helium', authErr, now);
    expect(getEffectiveHealthStatus(invalidated, now)).toBe('invalid');

    // 429 respects Retry-After and auto-recovers once expired
    const rateErr = classifyGeminiHttpError(429, 'Resource exhausted', 'gemini-helium', 45, 0);
    expect(rateErr.cooldownMs).toBe(45_000);
    const cooling = applyRequestFailure(entry, 'gemini-helium', rateErr, now);
    expect(getEffectiveHealthStatus(cooling, now + 10_000)).toBe('cooldown');
    expect(getEffectiveHealthStatus(cooling, now + 50_000)).toBe('healthy');

    // 404 marks model unsupported without invalidating key globally
    const modelErr = classifyGeminiHttpError(404, 'Model not found', 'gemini-4-hydrogen');
    const modelUnsupported = applyRequestFailure(entry, 'gemini-4-hydrogen', modelErr, now);
    expect(modelUnsupported.modelSupport['gemini-4-hydrogen']?.supported).toBe(false);
    expect(getEffectiveHealthStatus(modelUnsupported, now)).toBe('unknown');

    // 400 does not penalize key or trigger failover
    const badReq = classifyGeminiHttpError(400, 'Invalid argument', 'gemini-helium');
    expect(badReq.retryableWithAnotherKey).toBe(false);
    expect(badReq.penalizeKey).toBe(false);
  });

  it('ranks candidates accurately across Adaptive, Round-Robin, Priority, Manual, and Soft Quotas', () => {
    const now = 1_700_000_000_000;
    let k1 = createApiKeyEntry({
      id: 'k1',
      label: 'Free Slow',
      apiKey: KEY_A,
      tier: 'free',
      priorityOrder: 0,
      weight: 2,
      softLimits: { rpmLimit: 2, rpdLimit: 10 },
      now,
    });
    k1 = applyRequestSuccess(k1, 'gemini-helium', 4200, now - 5_000);
    k1 = applyRequestSuccess(k1, 'gemini-helium', 4100, now - 2_000); // hits RPM=2

    let k2 = createApiKeyEntry({
      id: 'k2',
      label: 'Paid Fast',
      apiKey: KEY_B,
      tier: 'paid',
      priorityOrder: 1,
      weight: 5,
      now,
    });
    k2 = applyRequestSuccess(k2, 'gemini-helium', 350, now - 60_000);

    const k3 = createApiKeyEntry({
      id: 'k3',
      label: 'Backup Fresh',
      apiKey: KEY_C,
      tier: 'backup',
      priorityOrder: 2,
      weight: 3,
      now,
    });

    // Soft quota check on k1
    const q1 = getKeyQuotaStatus(k1, now);
    expect(q1.rpmUsed).toBe(2);
    expect(q1.isExceeded).toBe(true);
    expect(computeAdaptiveScore(k2, 3, now)).toBeGreaterThan(computeAdaptiveScore(k1, 3, now));

    // Adaptive prioritizes fast healthy k2 over soft-limited k1
    const adaptiveOrder = selectExecutableCandidates({
      entries: [k1, k2, k3],
      settings: { ...DEFAULT_BANK_SETTINGS, strategy: 'adaptive', respectSoftLimits: true },
      model: 'gemini-helium',
      now,
    });
    expect(adaptiveOrder[0].entry.id).toBe('k2');
    expect(adaptiveOrder[adaptiveOrder.length - 1].entry.id).toBe('k1'); // soft-limited moved last

    // Priority chain respects priorityOrder (excluding soft-limited k1 first when respectSoftLimits=true)
    const priorityOrderNoSoft = selectExecutableCandidates({
      entries: [k1, k2, k3],
      settings: { ...DEFAULT_BANK_SETTINGS, strategy: 'priority', respectSoftLimits: false },
      model: 'gemini-helium',
      now,
    });
    expect(priorityOrderNoSoft.map((x) => x.entry.id)).toEqual(['k1', 'k2', 'k3']);

    // Round-robin rotates based on cursor
    const rrOrder = selectExecutableCandidates({
      entries: [k1, k2, k3],
      settings: {
        ...DEFAULT_BANK_SETTINGS,
        strategy: 'round_robin',
        respectSoftLimits: false,
        roundRobinCursor: 1,
      },
      model: 'gemini-helium',
      now,
    });
    expect(rrOrder.map((x) => x.entry.id)).toEqual(['k2', 'k3', 'k1']);

    // Manual pin with fallback disabled only returns pinned key
    const manualStrict = rankCandidateKeys({
      entries: [k1, k2, k3],
      settings: {
        ...DEFAULT_BANK_SETTINGS,
        strategy: 'manual',
        pinnedKeyId: 'k3',
        manualFallbackToHealthy: false,
      },
      model: 'gemini-helium',
      now,
    });
    expect(manualStrict.filter((x) => x.eligible).map((x) => x.entry.id)).toEqual(['k3']);
  });

  it('parses multi-format bulk keys (.env, labeled, plain) and detects duplicates', () => {
    const KEY_AQ = 'AQ.Ab8RN6TestAuthKey_1234567890-abcdef';
    const KEY_AQ_ENV = 'AQ.Ab8RN6EnvAuthKey_9876543210-zyxwv';
    const existing = new Set([computeKeyFingerprint(KEY_A)]);
    const raw = `
      # Comment line
      GEMINI_MAIN=${KEY_A}
      Akun Kampus: ${KEY_B}
      ${KEY_B}
      ${KEY_C}
      Akun Baru: ${KEY_AQ}
      GEMINI_AUTH_2=${KEY_AQ_ENV}
      invalid_short
    `;

    const parsed = parseBulkApiKeys(raw, existing, 'free', 1);
    expect(parsed.find((p) => p.apiKey === KEY_A)?.status).toBe('duplicate_in_bank');
    expect(parsed.filter((p) => p.apiKey === KEY_B).map((p) => p.status)).toEqual([
      'valid',
      'duplicate_in_batch',
    ]);
    expect(parsed.find((p) => p.apiKey === KEY_C)?.status).toBe('valid');
    expect(parsed.find((p) => p.apiKey === KEY_AQ)?.status).toBe('valid');
    expect(parsed.find((p) => p.apiKey === KEY_AQ)?.label).toBe('Akun Baru');
    expect(parsed.find((p) => p.apiKey === KEY_AQ_ENV)?.status).toBe('valid');
    expect(parsed.find((p) => p.apiKey === 'invalid_short')?.status).toBe('invalid_format');
  });

  it('migrates legacy single localStorage key automatically and strips apiKey from saved active session', () => {
    localStorage.setItem(LEGACY_API_KEY_STORAGE_KEY, KEY_A);
    localStorage.setItem(LEGACY_REMEMBER_STORAGE_KEY, 'true');

    const loaded = loadApiKeyBankFromStorage();
    expect(loaded.kind).toBe('plain');
    if (loaded.kind === 'plain') {
      expect(loaded.migratedFromLegacy).toBe(true);
      expect(loaded.snapshot.entries).toHaveLength(1);
      expect(loaded.snapshot.entries[0].apiKey).toBe(KEY_A);
      expect(loaded.snapshot.entries[0].label).toBe('Key Utama');
    }
    expect(localStorage.getItem(LEGACY_API_KEY_STORAGE_KEY)).toBeNull();
    expect(localStorage.getItem(API_KEY_BANK_STORAGE_KEY)).not.toBeNull();

    saveActiveSession({
      version: 1,
      savedAt: Date.now(),
      step: 'results',
      topic: 'Fisika',
      materialContext: '',
      quiz: null,
      answers: {},
      flaggedIds: [],
      checkedQuestionIds: [],
      instantEvaluations: {},
      currentIndex: 0,
      elapsedSeconds: 10,
      questionElapsedSeconds: 5,
      awaitingEvalRetry: false,
      pendingEvalTimedOut: false,
      result: {
        quiz: {
          title: 'Fisika',
          summary: '',
          quizType: 'multiple_choice',
          language: 'id',
          questions: [],
          createdAt: 1,
        },
        config: { ...DEFAULT_QUIZ_CONFIG, apiKey: KEY_A },
        answers: {},
        evaluations: [],
        finalScore: 100,
        correctCount: 1,
        partialCount: 0,
        incorrectCount: 0,
        unansweredCount: 0,
        elapsedSeconds: 10,
        timedOut: false,
        completedAt: 2,
      },
    });

    const restored = loadActiveSession();
    expect(restored?.result?.config.apiKey).toBe('');
  });

  it('executes automatic failover from Key #1 (HTTP 429) to Key #2 during quiz generation and media upload', async () => {
    const { result } = renderHook(() => useApiKeyBank('gemini-helium'));

    act(() => {
      result.current.updateSettings({ strategy: 'priority', autoFailover: true });
      result.current.addKey({ label: 'Key Utama', apiKey: KEY_A, tier: 'free' });
      result.current.addKey({ label: 'Key Cadangan', apiKey: KEY_B, tier: 'paid' });
    });

    const quizPayload = JSON.stringify({
      title: 'Kuis Failover',
      summary: 'Berhasil lewat failover.',
      questions: [
        {
          id: 1,
          question: 'Berapa 2 + 2?',
          options: ['1', '2', '3', '4', '5'],
          correctOptionIndex: 3,
          explanation: '2 + 2 = 4.',
        },
      ],
    });

    const calledKeys: string[] = [];
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = String(input);
      const headers = (init?.headers ?? {}) as Record<string, string>;
      const usedKey = headers['x-goog-api-key'] ?? '';
      calledKeys.push(`${init?.method ?? 'GET'}:${usedKey}:${url.includes('upload') ? 'upload' : 'gen'}`);

      // First key triggers 429 on upload
      if (usedKey === KEY_A && url.includes('upload')) {
        return new Response(
          JSON.stringify({ error: { code: 429, message: 'Rate limit exceeded' } }),
          { status: 429, headers: { 'Content-Type': 'application/json', 'Retry-After': '30' } }
        );
      }

      // Second key uploads cleanly
      if (usedKey === KEY_B && url.includes('upload')) {
        return new Response(
          JSON.stringify({
            file: {
              name: 'files/abc123',
              uri: 'https://generativelanguage.googleapis.com/v1beta/files/abc123',
              mimeType: 'video/mp4',
              state: 'ACTIVE',
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }

      // Cleanup delete
      if (init?.method === 'DELETE') {
        return new Response('{}', { status: 200 });
      }

      // Stream generation succeeds on Key #2 (valid Gemini SSE chunk)
      const sseBody = `data: ${JSON.stringify({
        candidates: [
          {
            content: { parts: [{ text: quizPayload }] },
            finishReason: 'STOP',
          },
        ],
      })}\n\n`;
      return new Response(sseBody, {
        status: 200,
        headers: { 'Content-Type': 'text/event-stream' },
      });
    });

    const videoMat: UploadedMaterial = {
      id: 'vid-1',
      file: new File(['fake-video'], 'kuliah.mp4', { type: 'video/mp4' }),
      name: 'kuliah.mp4',
      size: 1024,
      mimeType: 'video/mp4',
      category: 'video',
      isNativeMultimodal: true,
      status: 'ready',
    };

    const progressEvents: string[] = [];
    let generated!: Awaited<ReturnType<typeof generateQuizWithAI>>;
    await act(async () => {
      generated = await generateQuizWithAI({
        topic: 'Matematika Dasar',
        materials: [videoMat],
        config: { ...DEFAULT_QUIZ_CONFIG, questionCount: 1 },
        apiKeyExecutor: result.current.executeWithBank,
        onProgress: (p) => {
          if (p.failoverNotice) progressEvents.push(p.failoverNotice);
        },
      });
    });

    expect(fetchMock).toHaveBeenCalled();
    expect(generated.title).toBe('Kuis Failover');
    expect(calledKeys.some((c) => c.includes(KEY_A) && c.includes('upload'))).toBe(true);
    expect(calledKeys.some((c) => c.includes(KEY_B) && c.includes('upload'))).toBe(true);
    expect(progressEvents.some((msg) => msg.includes('Key Cadangan'))).toBe(true);

    // Key #1 should now be in cooldown and Key #2 should have 1 successful request
    const keyAState = result.current.snapshot.entries.find((e) => e.apiKey === KEY_A);
    const keyBState = result.current.snapshot.entries.find((e) => e.apiKey === KEY_B);
    expect(keyAState?.healthStatus).toBe('cooldown');
    expect(keyBState?.healthStatus).toBe('healthy');
    expect(keyBState?.stats.successCount).toBe(1);
    expect(result.current.snapshot.activityLog.some((e) => e.type === 'failover')).toBe(true);
  });
});
