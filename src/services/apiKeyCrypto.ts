import type {
  ApiKeyBackupFile,
  ApiKeyBackupFileEncrypted,
  ApiKeyBackupFilePlain,
  EncryptedVaultPayload,
} from '../types/apiKeyBank';

export const VAULT_PBKDF2_ITERATIONS = 210_000;
export const MIN_VAULT_PASSPHRASE_LENGTH = 6;

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

export function isWebCryptoAvailable(): boolean {
  return (
    typeof globalThis !== 'undefined' &&
    typeof globalThis.crypto !== 'undefined' &&
    typeof globalThis.crypto.subtle !== 'undefined' &&
    typeof globalThis.crypto.getRandomValues === 'function'
  );
}

/**
 * Masks an API key safely for UI display and logs (never exposes full secret).
 */
export function maskApiKey(rawKey: string): string {
  const trimmed = rawKey.trim();
  if (!trimmed) return '••••••••';
  if (trimmed.length <= 8) {
    return `${trimmed.slice(0, 2)}••••${trimmed.slice(-2)}`;
  }
  const prefix = trimmed.slice(0, Math.min(6, Math.floor(trimmed.length / 4)));
  const suffix = trimmed.slice(-4);
  return `${prefix}••••${suffix}`;
}

/**
 * Deterministic fast non-reversible fingerprint (FNV-1a 64-bit split) for duplicate detection
 * without exposing the raw key string in logs or metadata.
 */
export function computeKeyFingerprint(rawKey: string): string {
  const normalized = rawKey.trim();
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < normalized.length; i++) {
    const ch = normalized.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= ch + ((i + 1) * 31);
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  const p1 = (h1 >>> 0).toString(16).padStart(8, '0');
  const p2 = (h2 >>> 0).toString(16).padStart(8, '0');
  return `fp_${p1}${p2}`;
}

export interface KeyFormatValidation {
  valid: boolean;
  warning?: string;
  error?: string;
}

/**
 * Validates Gemini API key syntax cleanly before saving or importing.
 */
export function validateGeminiKeyFormat(rawKey: string): KeyFormatValidation {
  const trimmed = rawKey.trim();
  if (!trimmed) {
    return { valid: false, error: 'API Key tidak boleh kosong.' };
  }
  if (/\s/.test(trimmed)) {
    return { valid: false, error: 'API Key mengandung spasi atau baris baru.' };
  }
  if (trimmed.length < 20) {
    return { valid: false, error: 'API Key terlalu pendek (minimal 20 karakter).' };
  }
  if (trimmed.length > 512) {
    return { valid: false, error: 'API Key terlalu panjang.' };
  }
  if (/[\u200B-\u200D\uFEFF]/.test(trimmed)) {
    return {
      valid: false,
      error: 'API Key mengandung karakter tak terlihat. Salin ulang langsung dari Google AI Studio.',
    };
  }
  if (trimmed.includes('=')) {
    return {
      valid: false,
      error: 'API Key mengandung tanda "=". Tempel nilainya saja (tanpa nama variabel .env), atau gunakan tab Impor Massal.',
    };
  }
  if (/["'`“”‘’]/.test(trimmed)) {
    return {
      valid: false,
      error: 'API Key mengandung tanda kutip. Hapus tanda kutip di awal/akhir key.',
    };
  }
  if (!/^[A-Za-z0-9._-]+$/.test(trimmed)) {
    return {
      valid: false,
      error: 'API Key mengandung karakter tidak valid (hanya huruf, angka, titik, "-", dan "_").',
    };
  }
  if (!trimmed.startsWith('AQ.') && !trimmed.startsWith('AIza')) {
    return {
      valid: true,
      warning: 'Format tidak diawali "AQ." atau "AIza". Pastikan key sesuai standar Google Gemini API.',
    };
  }
  return { valid: true };
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToBytes(base64: string): Uint8Array<ArrayBuffer> {
  const binary = atob(base64);
  const buffer = new ArrayBuffer(binary.length);
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const copy = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(copy).set(bytes);
  return copy;
}

export function generateRandomBytes(length: number): Uint8Array<ArrayBuffer> {
  const buffer = new ArrayBuffer(length);
  const bytes = new Uint8Array(buffer);
  globalThis.crypto.getRandomValues(bytes);
  return bytes;
}

export async function deriveVaultCryptoKey(
  passphrase: string,
  salt: Uint8Array,
  iterations: number = VAULT_PBKDF2_ITERATIONS
): Promise<CryptoKey> {
  if (!isWebCryptoAvailable()) {
    throw new Error('Enkripsi Web Crypto API tidak tersedia pada browser ini.');
  }

  const baseKey = await globalThis.crypto.subtle.importKey(
    'raw',
    textEncoder.encode(passphrase),
    { name: 'PBKDF2' },
    false,
    ['deriveKey']
  );

  return globalThis.crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: toArrayBuffer(salt),
      iterations,
      hash: 'SHA-256',
    },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

export async function encryptObjectWithCryptoKey<T>(
  data: T,
  cryptoKey: CryptoKey,
  salt: Uint8Array,
  iterations: number = VAULT_PBKDF2_ITERATIONS
): Promise<EncryptedVaultPayload> {
  if (!isWebCryptoAvailable()) {
    throw new Error('Enkripsi Web Crypto API tidak tersedia pada browser ini.');
  }

  const iv = generateRandomBytes(12);
  const plaintext = textEncoder.encode(JSON.stringify(data));
  const encryptedBuffer = await globalThis.crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    cryptoKey,
    plaintext
  );

  return {
    algorithm: 'AES-GCM',
    kdf: 'PBKDF2-SHA256',
    iterations,
    salt: bytesToBase64(salt),
    iv: bytesToBase64(iv),
    ciphertext: bytesToBase64(new Uint8Array(encryptedBuffer)),
  };
}

export async function encryptObjectWithPassphrase<T>(
  data: T,
  passphrase: string,
  iterations: number = VAULT_PBKDF2_ITERATIONS
): Promise<{ payload: EncryptedVaultPayload; cryptoKey: CryptoKey; salt: Uint8Array<ArrayBuffer> }> {
  const salt = generateRandomBytes(16);
  const cryptoKey = await deriveVaultCryptoKey(passphrase, salt, iterations);
  const payload = await encryptObjectWithCryptoKey(data, cryptoKey, salt, iterations);
  return { payload, cryptoKey, salt };
}

export async function decryptObjectWithPassphrase<T>(
  payload: EncryptedVaultPayload,
  passphrase: string
): Promise<{ data: T; cryptoKey: CryptoKey; salt: Uint8Array<ArrayBuffer> }> {
  if (!isWebCryptoAvailable()) {
    throw new Error('Enkripsi Web Crypto API tidak tersedia pada browser ini.');
  }

  const salt = base64ToBytes(payload.salt);
  const iv = base64ToBytes(payload.iv);
  const ciphertext = base64ToBytes(payload.ciphertext);
  const cryptoKey = await deriveVaultCryptoKey(passphrase, salt, payload.iterations);

  try {
    const decryptedBuffer = await globalThis.crypto.subtle.decrypt(
      { name: 'AES-GCM', iv },
      cryptoKey,
      ciphertext
    );
    const json = textDecoder.decode(decryptedBuffer);
    const data = JSON.parse(json) as T;
    return { data, cryptoKey, salt };
  } catch {
    throw new Error('Passphrase salah atau data brankas rusak.');
  }
}

export async function createEncryptedBackupFile(
  plainBackup: ApiKeyBackupFilePlain,
  passphrase: string
): Promise<ApiKeyBackupFileEncrypted> {
  const { payload } = await encryptObjectWithPassphrase(plainBackup, passphrase);
  return {
    format: 'quizlab-api-key-bank-backup',
    version: 2,
    encrypted: true,
    exportedAt: plainBackup.exportedAt,
    payload,
  };
}

export function parseBackupFileEnvelope(rawText: string): ApiKeyBackupFile {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error('File backup tidak berformat JSON valid.');
  }

  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Struktur file backup tidak dikenali.');
  }

  const obj = parsed as Partial<ApiKeyBackupFile>;
  if (obj.format !== 'quizlab-api-key-bank-backup' || obj.version !== 2) {
    throw new Error('Format file backup bukan ekspor Bank API Key QuizLab v2.');
  }

  if (obj.encrypted === true) {
    const enc = obj as Partial<ApiKeyBackupFileEncrypted>;
    if (!enc.payload?.ciphertext || !enc.payload?.salt || !enc.payload?.iv) {
      throw new Error('Payload backup terenkripsi tidak lengkap.');
    }
    return enc as ApiKeyBackupFileEncrypted;
  }

  const plain = obj as Partial<ApiKeyBackupFilePlain>;
  if (!Array.isArray(plain.entries)) {
    throw new Error('Daftar API key di dalam file backup tidak valid.');
  }
  return plain as ApiKeyBackupFilePlain;
}

export async function decryptBackupFile(
  file: ApiKeyBackupFileEncrypted,
  passphrase: string
): Promise<ApiKeyBackupFilePlain> {
  const { data } = await decryptObjectWithPassphrase<ApiKeyBackupFilePlain>(
    file.payload,
    passphrase
  );
  if (data.format !== 'quizlab-api-key-bank-backup' || !Array.isArray(data.entries)) {
    throw new Error('Isi backup terenkripsi tidak valid.');
  }
  return data;
}
