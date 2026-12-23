import type { AIModelId } from './quiz';

export type ApiKeyRoutingStrategy = 'adaptive' | 'round_robin' | 'priority' | 'manual';

export type ApiKeyTier = 'free' | 'paid' | 'backup' | 'custom';

export type ApiKeyHealthStatus =
  | 'unknown'
  | 'healthy'
  | 'degraded'
  | 'cooldown'
  | 'quota_exceeded'
  | 'invalid'
  | 'disabled';

export type ApiKeyErrorKind =
  | 'auth'
  | 'rate_limit'
  | 'quota_daily'
  | 'model_not_found'
  | 'server'
  | 'network'
  | 'bad_request'
  | 'unknown';

export type ApiKeyOperationType = 'generate' | 'remedial' | 'evaluate' | 'evaluate_single' | 'explore';

export type ApiKeyBankTab = 'keys' | 'strategy' | 'security' | 'activity';

export interface ApiKeySoftLimits {
  /** Soft Requests Per Minute limit (null = unlimited) */
  rpmLimit: number | null;
  /** Soft Requests Per Day limit (null = unlimited) */
  rpdLimit: number | null;
}

export interface ApiKeyModelSupport {
  supported: boolean;
  checkedAt: number;
  latencyMs?: number;
  displayName?: string;
  errorMessage?: string;
}

export interface ApiKeyUsageStats {
  totalRequests: number;
  successCount: number;
  failureCount: number;
  consecutiveFailures: number;
  /** Exponential weighted moving average latency in milliseconds */
  avgLatencyMs: number | null;
  lastLatencyMs: number | null;
  lastUsedAt: number | null;
  lastSuccessAt: number | null;
  lastErrorAt: number | null;
  lastErrorMessage: string | null;
  lastErrorKind: ApiKeyErrorKind | null;
  /** Local calendar date key YYYY-MM-DD for daily counter reset */
  dailyDateKey: string;
  dailyRequestCount: number;
  /** Timestamps (epoch ms) within rolling 60s window for RPM calculation */
  recentRequestTimestamps: number[];
}

export interface ApiKeyEntry {
  id: string;
  label: string;
  apiKey: string;
  fingerprint: string;
  tier: ApiKeyTier;
  notes: string;
  enabled: boolean;
  /** Lower number = higher priority (0-based order) */
  priorityOrder: number;
  /** Weight multiplier 1..5 influencing Adaptive scoring */
  weight: number;
  healthStatus: ApiKeyHealthStatus;
  /** Epoch ms until which key is cooling down */
  cooldownUntil: number | null;
  cooldownReason: string | null;
  softLimits: ApiKeySoftLimits;
  modelSupport: Partial<Record<AIModelId, ApiKeyModelSupport>>;
  stats: ApiKeyUsageStats;
  createdAt: number;
  updatedAt: number;
}

export type ApiKeyActivityType =
  | 'request_ok'
  | 'request_error'
  | 'failover'
  | 'cooldown'
  | 'circuit_open'
  | 'test_ok'
  | 'test_error'
  | 'vault'
  | 'bank_change';

export interface ApiKeyActivityEvent {
  id: string;
  timestamp: number;
  type: ApiKeyActivityType;
  keyId?: string;
  keyLabel?: string;
  model?: AIModelId;
  operation?: ApiKeyOperationType;
  latencyMs?: number;
  httpStatus?: number;
  message: string;
}

export interface ApiKeyBankSettings {
  strategy: ApiKeyRoutingStrategy;
  autoFailover: boolean;
  /** Max candidate keys to attempt per AI request (1..10) */
  maxFailoverAttempts: number;
  /** In manual mode, fallback to healthy keys if pinned key fails or is cooling down */
  manualFallbackToHealthy: boolean;
  /** Avoid keys that hit local soft quota unless no other healthy key exists */
  respectSoftLimits: boolean;
  /** Persist bank in browser localStorage (false = memory-only session) */
  persistToBrowser: boolean;
  /** Auto-lock encrypted vault after N minutes of inactivity (null = disabled) */
  autoLockMinutes: number | null;
  /** Active pinned key id (used in 'manual' strategy, optional quick pin) */
  pinnedKeyId: string | null;
  /** Rotating cursor index for Round-Robin strategy */
  roundRobinCursor: number;
}

export interface ApiKeyBankSnapshot {
  version: 2;
  entries: ApiKeyEntry[];
  settings: ApiKeyBankSettings;
  activityLog: ApiKeyActivityEvent[];
  updatedAt: number;
}

export type VaultLockStatus = 'unlocked_plain' | 'unlocked_encrypted' | 'locked';

export interface EncryptedVaultPayload {
  algorithm: 'AES-GCM';
  kdf: 'PBKDF2-SHA256';
  iterations: number;
  /** Base64 16-byte salt */
  salt: string;
  /** Base64 12-byte IV */
  iv: string;
  /** Base64 ciphertext */
  ciphertext: string;
}

export interface VaultPublicMetadata {
  keyCount: number;
  enabledCount: number;
  strategy: ApiKeyRoutingStrategy;
  autoLockMinutes: number | null;
  updatedAt: number;
}

export type PersistedApiKeyBankEnvelope =
  | {
      version: 2;
      mode: 'plain';
      snapshot: ApiKeyBankSnapshot;
    }
  | {
      version: 2;
      mode: 'encrypted';
      metadata: VaultPublicMetadata;
      encrypted: EncryptedVaultPayload;
    };

export interface SelectedApiKeyContext {
  entryId: string;
  label: string;
  maskedKey: string;
  apiKey: string;
  attemptIndex: number;
  totalCandidates: number;
}

export interface ApiKeyFailoverNotice {
  fromKeyLabel: string;
  toKeyLabel: string;
  reason: string;
  attempt: number;
  maxAttempts: number;
}

export type ApiKeyExecutor = <T>(params: {
  model: AIModelId;
  operation: ApiKeyOperationType;
  signal?: AbortSignal;
  onAttemptStart?: (ctx: SelectedApiKeyContext) => void;
  onFailover?: (notice: ApiKeyFailoverNotice) => void;
  task: (ctx: SelectedApiKeyContext) => Promise<T>;
}) => Promise<{ result: T; usedKey: SelectedApiKeyContext; failedOver: boolean }>;

export interface ApiKeyQuotaStatus {
  rpmUsed: number;
  rpmLimit: number | null;
  rpdUsed: number;
  rpdLimit: number | null;
  rpmState: 'ok' | 'warning' | 'exceeded';
  rpdState: 'ok' | 'warning' | 'exceeded';
  isExceeded: boolean;
  isWarning: boolean;
}

export interface CandidateRankItem {
  entry: ApiKeyEntry;
  adaptiveScore: number;
  quotaStatus: ApiKeyQuotaStatus;
  effectiveStatus: ApiKeyHealthStatus;
  eligible: boolean;
  ineligibleReason?: string;
  softLimited: boolean;
}

export interface ApiKeyBankSummary {
  vaultStatus: VaultLockStatus;
  isEncrypted: boolean;
  persistToBrowser: boolean;
  totalKeys: number;
  enabledKeys: number;
  readyKeys: number;
  cooldownKeys: number;
  invalidKeys: number;
  strategy: ApiKeyRoutingStrategy;
  autoFailover: boolean;
  hasUsableKey: boolean;
  nextCandidateLabel: string | null;
  nextCandidateMasked: string | null;
  totalRequests: number;
  overallSuccessRate: number | null;
  averageLatencyMs: number | null;
  statusTone: 'ready' | 'warning' | 'empty' | 'locked';
}

export interface ParsedBulkKeyCandidate {
  lineNumber: number;
  rawLine: string;
  label: string;
  apiKey: string;
  tier: ApiKeyTier;
  fingerprint: string;
  status: 'valid' | 'duplicate_in_bank' | 'duplicate_in_batch' | 'invalid_format';
  reason?: string;
}

export interface ApiKeyTestSingleResult {
  keyId: string;
  model: AIModelId;
  ok: boolean;
  latencyMs: number;
  message: string;
  displayName?: string;
  httpStatus?: number;
  errorKind?: ApiKeyErrorKind;
}

export interface ApiKeyBackupFilePlain {
  format: 'quizlab-api-key-bank-backup';
  version: 2;
  encrypted: false;
  exportedAt: number;
  entries: Array<{
    label: string;
    apiKey: string;
    tier: ApiKeyTier;
    notes: string;
    enabled: boolean;
    priorityOrder: number;
    weight: number;
    softLimits: ApiKeySoftLimits;
  }>;
  settings: Pick<
    ApiKeyBankSettings,
    | 'strategy'
    | 'autoFailover'
    | 'maxFailoverAttempts'
    | 'manualFallbackToHealthy'
    | 'respectSoftLimits'
  >;
}

export interface ApiKeyBackupFileEncrypted {
  format: 'quizlab-api-key-bank-backup';
  version: 2;
  encrypted: true;
  exportedAt: number;
  payload: EncryptedVaultPayload;
}

export type ApiKeyBackupFile = ApiKeyBackupFilePlain | ApiKeyBackupFileEncrypted;
