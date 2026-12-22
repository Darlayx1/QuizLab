import { motion } from 'framer-motion';
import {
  AlertTriangle,
  Download,
  KeyRound,
  Lock,
  RotateCcw,
  Shield,
  ShieldCheck,
  ShieldOff,
  Trash2,
  Unlock,
  Upload,
} from 'lucide-react';
import { useRef, useState } from 'react';
import { SPRING_SNAPPY } from '../../constants/motion';
import {
  MIN_VAULT_PASSPHRASE_LENGTH,
  decryptBackupFile,
  isWebCryptoAvailable,
  parseBackupFileEnvelope,
} from '../../services/apiKeyCrypto';
import type {
  ApiKeyBackupFile,
  ApiKeyBackupFilePlain,
  ApiKeyBankSettings,
  VaultLockStatus,
} from '../../types/apiKeyBank';
import { ConfirmModal } from '../ui/ConfirmModal';
import { SegmentedControl } from '../ui/SegmentedControl';

interface ApiBankSecurityPanelProps {
  vaultStatus: VaultLockStatus;
  settings: ApiKeyBankSettings;
  keyCount: number;
  onUpdateSettings: (patch: Partial<ApiKeyBankSettings>) => void;
  onEnableEncryption: (passphrase: string) => Promise<{ ok: boolean; error?: string }>;
  onChangePassphrase: (
    currentPassphrase: string,
    newPassphrase: string
  ) => Promise<{ ok: boolean; error?: string }>;
  onDisableEncryption: (passphrase: string) => Promise<{ ok: boolean; error?: string }>;
  onLockNow: () => void;
  onExportBackup: (options: {
    encrypted: boolean;
    passphrase?: string;
  }) => Promise<{ jsonText: string; filename: string }>;
  onImportBackup: (
    backup: ApiKeyBackupFilePlain,
    mode: 'merge' | 'replace'
  ) => { addedCount: number; skippedCount: number };
  onResetAllCooldowns: () => void;
  onClearAllKeys: () => void;
  onNotify: (message: string, tone: 'success' | 'error' | 'info') => void;
}

const AUTO_LOCK_OPTIONS: Array<{ value: string; label: string }> = [
  { value: 'off', label: 'Nonaktif' },
  { value: '5', label: '5 mnt' },
  { value: '15', label: '15 mnt' },
  { value: '30', label: '30 mnt' },
  { value: '60', label: '60 mnt' },
];

export function ApiBankSecurityPanel({
  vaultStatus,
  settings,
  keyCount,
  onUpdateSettings,
  onEnableEncryption,
  onChangePassphrase,
  onDisableEncryption,
  onLockNow,
  onExportBackup,
  onImportBackup,
  onResetAllCooldowns,
  onClearAllKeys,
  onNotify,
}: ApiBankSecurityPanelProps) {
  const webCryptoSupported = isWebCryptoAvailable();
  const isEncrypted = vaultStatus === 'unlocked_encrypted';

  // Enable / Change / Disable Vault Encryption form states
  const [vaultAction, setVaultAction] = useState<'none' | 'enable' | 'change' | 'disable'>('none');
  const [currentPass, setCurrentPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [vaultBusy, setVaultBusy] = useState(false);

  // Backup Export states
  const [exportEncrypted, setExportEncrypted] = useState(true);
  const [exportPass, setExportPass] = useState('');
  const [exportBusy, setExportBusy] = useState(false);

  // Backup Import states
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [pendingImportFile, setPendingImportFile] = useState<ApiKeyBackupFile | null>(null);
  const [importPass, setImportPass] = useState('');
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const [importBusy, setImportBusy] = useState(false);

  // Confirm clear all modal
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  const resetVaultForm = () => {
    setVaultAction('none');
    setCurrentPass('');
    setNewPass('');
    setConfirmPass('');
  };

  const handleVaultSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setVaultBusy(true);
    try {
      if (vaultAction === 'enable') {
        if (newPass.length < MIN_VAULT_PASSPHRASE_LENGTH) {
          onNotify(`Passphrase minimal ${MIN_VAULT_PASSPHRASE_LENGTH} karakter.`, 'error');
          return;
        }
        if (newPass !== confirmPass) {
          onNotify('Konfirmasi passphrase tidak cocok.', 'error');
          return;
        }
        const res = await onEnableEncryption(newPass);
        if (res.ok) {
          onNotify('Kunci Brankas AES-256-GCM berhasil diaktifkan.', 'success');
          resetVaultForm();
        } else {
          onNotify(res.error ?? 'Gagal mengaktifkan enkripsi.', 'error');
        }
      } else if (vaultAction === 'change') {
        if (newPass.length < MIN_VAULT_PASSPHRASE_LENGTH) {
          onNotify(`Passphrase baru minimal ${MIN_VAULT_PASSPHRASE_LENGTH} karakter.`, 'error');
          return;
        }
        if (newPass !== confirmPass) {
          onNotify('Konfirmasi passphrase baru tidak cocok.', 'error');
          return;
        }
        const res = await onChangePassphrase(currentPass, newPass);
        if (res.ok) {
          onNotify('Passphrase Brankas berhasil diperbarui.', 'success');
          resetVaultForm();
        } else {
          onNotify(res.error ?? 'Gagal mengubah passphrase.', 'error');
        }
      } else if (vaultAction === 'disable') {
        const res = await onDisableEncryption(currentPass);
        if (res.ok) {
          onNotify('Enkripsi Brankas dinonaktifkan.', 'info');
          resetVaultForm();
        } else {
          onNotify(res.error ?? 'Passphrase salah.', 'error');
        }
      }
    } finally {
      setVaultBusy(false);
    }
  };

  const handleExportDownload = async () => {
    if (keyCount === 0) {
      onNotify('Belum ada API Key untuk diekspor.', 'error');
      return;
    }
    if (exportEncrypted && exportPass.length < MIN_VAULT_PASSPHRASE_LENGTH) {
      onNotify(
        `Masukkan passphrase backup minimal ${MIN_VAULT_PASSPHRASE_LENGTH} karakter.`,
        'error'
      );
      return;
    }
    setExportBusy(true);
    try {
      const { jsonText, filename } = await onExportBackup({
        encrypted: exportEncrypted,
        passphrase: exportEncrypted ? exportPass : undefined,
      });
      const blob = new Blob([jsonText], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setExportPass('');
      onNotify(
        exportEncrypted
          ? `Backup terenkripsi berhasil diunduh (${filename}).`
          : `Backup JSON berhasil diunduh (${filename}).`,
        'success'
      );
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal mengekspor backup.', 'error');
    } finally {
      setExportBusy(false);
    }
  };

  const handleBackupFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const envelope = parseBackupFileEnvelope(text);
      setPendingImportFile(envelope);
      setImportPass('');
      onNotify(
        envelope.encrypted
          ? 'File backup terenkripsi terdeteksi. Masukkan passphrase untuk mendekripsi.'
          : `File backup terbaca (${envelope.entries.length} key). Klik Impor Backup untuk melanjutkan.`,
        'info'
      );
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal membaca file backup.', 'error');
    }
  };

  const handleConfirmImport = async () => {
    if (!pendingImportFile) return;
    setImportBusy(true);
    try {
      let plain: ApiKeyBackupFilePlain;
      if (pendingImportFile.encrypted) {
        if (!importPass) {
          onNotify('Masukkan passphrase file backup terlebih dahulu.', 'error');
          return;
        }
        plain = await decryptBackupFile(pendingImportFile, importPass);
      } else {
        plain = pendingImportFile;
      }

      const res = onImportBackup(plain, importMode);
      setPendingImportFile(null);
      setImportPass('');
      onNotify(
        `Impor backup selesai: ${res.addedCount} key ditambahkan${res.skippedCount > 0 ? `, ${res.skippedCount} dilewati` : ''}.`,
        'success'
      );
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal mengimpor backup.', 'error');
    } finally {
      setImportBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* 1. Local Storage & Vault Encryption */}
      <section className="surface-section space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${
                isEncrypted
                  ? 'bg-indigo-600 text-white dark:bg-indigo-500'
                  : 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400'
              }`}
            >
              {isEncrypted ? <Lock className="h-5 w-5" /> : <ShieldCheck className="h-5 w-5" />}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-sm font-bold text-zinc-950 sm:text-base dark:text-zinc-50">
                  Penyimpanan Lokal & Kunci Brankas
                </h2>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                    isEncrypted
                      ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300'
                      : settings.persistToBrowser
                        ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
                        : 'bg-amber-50 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300'
                  }`}
                >
                  {isEncrypted
                    ? 'Terenkripsi AES-256-GCM'
                    : settings.persistToBrowser
                      ? 'Lokal Standar'
                      : 'Sesi Memori Saja'}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                Semua API Key tetap 100% di browser Anda dan dikirim langsung ke Google Gemini API tanpa server perantara.
              </p>
            </div>
          </div>

          {isEncrypted && (
            <motion.button
              whileTap={{ scale: 0.96 }}
              transition={SPRING_SNAPPY}
              type="button"
              onClick={onLockNow}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-indigo-500 dark:bg-indigo-500"
            >
              <Lock className="h-3.5 w-3.5" />
              <span>Kunci Sekarang</span>
            </motion.button>
          )}
        </div>

        {/* Persistence Mode Toggle (when plain mode) */}
        {!isEncrypted && (
          <label className="surface-control flex cursor-pointer items-start justify-between gap-3 rounded-2xl p-3.5">
            <div>
              <span className="block text-xs font-bold text-zinc-900 dark:text-zinc-100">
                Simpan Bank API Key secara lokal di browser
              </span>
              <span className="mt-0.5 block text-[11px] leading-relaxed text-zinc-500 dark:text-zinc-400">
                Jika dimatikan, key hanya bertahan di memori tab ini dan otomatis terhapus saat browser ditutup (aman untuk perangkat publik).
              </span>
            </div>
            <input
              type="checkbox"
              checked={settings.persistToBrowser}
              onChange={(e) => onUpdateSettings({ persistToBrowser: e.target.checked })}
              className="mt-0.5 h-4.5 w-4.5 shrink-0 accent-indigo-600"
            />
          </label>
        )}

        {/* Vault AES-256-GCM Controls */}
        <div className="surface-control space-y-3 rounded-2xl p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="flex items-center gap-1.5 text-xs font-bold text-zinc-900 dark:text-zinc-100">
                <Shield className="h-3.5 w-3.5 text-indigo-500" />
                <span>Enkripsi Brankas Lokal (AES-256-GCM + PBKDF2)</span>
              </span>
              <p className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                {isEncrypted
                  ? 'Brankas tersimpan dalam bentuk terenkripsi. Passphrase diperlukan saat membuka tab baru.'
                  : 'Opsional: lindungi seluruh key di localStorage dengan Master Passphrase lokal.'}
              </p>
            </div>

            {webCryptoSupported ? (
              <div className="flex flex-wrap items-center gap-1.5">
                {!isEncrypted ? (
                  <button
                    type="button"
                    onClick={() =>
                      setVaultAction((prev) => (prev === 'enable' ? 'none' : 'enable'))
                    }
                    className="inline-flex min-h-[34px] items-center gap-1.5 rounded-xl bg-zinc-950 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-zinc-800 dark:bg-white dark:text-zinc-950"
                  >
                    <Lock className="h-3.5 w-3.5" />
                    <span>Aktifkan Kunci Brankas</span>
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        setVaultAction((prev) => (prev === 'change' ? 'none' : 'change'))
                      }
                      className="inline-flex min-h-[34px] items-center gap-1.5 rounded-xl bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-zinc-700 transition-colors hover:bg-zinc-200/80 dark:text-zinc-200 dark:hover:bg-zinc-800"
                    >
                      <KeyRound className="h-3.5 w-3.5" />
                      <span>Ubah Passphrase</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setVaultAction((prev) => (prev === 'disable' ? 'none' : 'disable'))
                      }
                      className="inline-flex min-h-[34px] items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold text-rose-600 transition-colors hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/10"
                    >
                      <ShieldOff className="h-3.5 w-3.5" />
                      <span>Matikan Enkripsi</span>
                    </button>
                  </>
                )}
              </div>
            ) : (
              <span className="text-[11px] font-medium text-amber-600 dark:text-amber-400">
                Web Crypto tidak tersedia di konteks ini
              </span>
            )}
          </div>

          {/* Auto-lock timer when encrypted */}
          {isEncrypted && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-200/70 pt-3 dark:border-zinc-800">
              <span className="text-xs font-medium text-zinc-600 dark:text-zinc-300">
                Kunci Otomatis Saat Tidak Aktif
              </span>
              <SegmentedControl
                options={AUTO_LOCK_OPTIONS}
                value={settings.autoLockMinutes ? String(settings.autoLockMinutes) : 'off'}
                onChange={(val) =>
                  onUpdateSettings({
                    autoLockMinutes: val === 'off' ? null : Number(val),
                  })
                }
                layoutId="vault-autolock-pill"
                size="sm"
              />
            </div>
          )}

          {/* Passphrase Action Form */}
          {vaultAction !== 'none' && (
            <form
              onSubmit={(e) => void handleVaultSubmit(e)}
              className="space-y-3 border-t border-zinc-200/70 pt-3 dark:border-zinc-800"
            >
              {(vaultAction === 'change' || vaultAction === 'disable') && (
                <div className="space-y-1">
                  <label
                    htmlFor="vault-current-pass"
                    className="text-[11px] font-semibold text-zinc-600 dark:text-zinc-400"
                  >
                    Passphrase Saat Ini
                  </label>
                  <input
                    id="vault-current-pass"
                    type="password"
                    value={currentPass}
                    onChange={(e) => setCurrentPass(e.target.value)}
                    placeholder="Masukkan passphrase saat ini"
                    required
                    className="h-10 w-full rounded-xl bg-[var(--bg-surface)] px-3 text-xs text-zinc-950 focus:outline-none focus:ring-2 focus:ring-indigo-500/35 dark:text-zinc-100"
                  />
                </div>
              )}

              {(vaultAction === 'enable' || vaultAction === 'change') && (
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <div className="space-y-1">
                    <label
                      htmlFor="vault-new-pass"
                      className="text-[11px] font-semibold text-zinc-600 dark:text-zinc-400"
                    >
                      {vaultAction === 'enable' ? 'Passphrase Baru' : 'Passphrase Baru'} (min. {MIN_VAULT_PASSPHRASE_LENGTH} karakter)
                    </label>
                    <input
                      id="vault-new-pass"
                      type="password"
                      value={newPass}
                      onChange={(e) => setNewPass(e.target.value)}
                      placeholder="Buat passphrase kuat"
                      required
                      className="h-10 w-full rounded-xl bg-[var(--bg-surface)] px-3 text-xs text-zinc-950 focus:outline-none focus:ring-2 focus:ring-indigo-500/35 dark:text-zinc-100"
                    />
                  </div>
                  <div className="space-y-1">
                    <label
                      htmlFor="vault-confirm-pass"
                      className="text-[11px] font-semibold text-zinc-600 dark:text-zinc-400"
                    >
                      Konfirmasi Passphrase
                    </label>
                    <input
                      id="vault-confirm-pass"
                      type="password"
                      value={confirmPass}
                      onChange={(e) => setConfirmPass(e.target.value)}
                      placeholder="Ulangi passphrase"
                      required
                      className="h-10 w-full rounded-xl bg-[var(--bg-surface)] px-3 text-xs text-zinc-950 focus:outline-none focus:ring-2 focus:ring-indigo-500/35 dark:text-zinc-100"
                    />
                  </div>
                </div>
              )}

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={resetVaultForm}
                  className="rounded-xl px-3 py-1.5 text-xs font-semibold text-zinc-500 hover:text-zinc-800 dark:text-zinc-400"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={vaultBusy}
                  className="inline-flex min-h-[34px] items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-indigo-500 disabled:opacity-50"
                >
                  {vaultAction === 'disable' ? (
                    <Unlock className="h-3.5 w-3.5" />
                  ) : (
                    <Lock className="h-3.5 w-3.5" />
                  )}
                  <span>
                    {vaultBusy
                      ? 'Memproses...'
                      : vaultAction === 'enable'
                        ? 'Enkripsi Sekarang'
                        : vaultAction === 'change'
                          ? 'Simpan Passphrase'
                          : 'Nonaktifkan Enkripsi'}
                  </span>
                </button>
              </div>
            </form>
          )}
        </div>
      </section>

      {/* 2. Backup Export & Import */}
      <section className="surface-section space-y-4">
        <div>
          <h2 className="font-display text-sm font-bold text-zinc-950 sm:text-base dark:text-zinc-50">
            Ekspor & Impor Backup Bank API Key
          </h2>
          <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
            Pindahkan koleksi key dan pengaturan antar perangkat secara aman menggunakan file JSON terenkripsi atau standar.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-2">
          {/* Export Card */}
          <div className="surface-control flex flex-col justify-between space-y-3 rounded-2xl p-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-xs font-bold text-zinc-900 dark:text-zinc-100">
                  <Download className="h-3.5 w-3.5 text-indigo-500" />
                  <span>Ekspor Backup</span>
                </span>
                <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-medium text-zinc-600 dark:text-zinc-300">
                  <input
                    type="checkbox"
                    checked={exportEncrypted}
                    disabled={!webCryptoSupported}
                    onChange={(e) => setExportEncrypted(e.target.checked)}
                    className="h-3.5 w-3.5 accent-indigo-600"
                  />
                  <span>Terenkripsi (AES-256)</span>
                </label>
              </div>

              {exportEncrypted && (
                <input
                  type="password"
                  value={exportPass}
                  onChange={(e) => setExportPass(e.target.value)}
                  placeholder="Passphrase file backup (min. 6 karakter)"
                  aria-label="Passphrase file backup"
                  className="h-10 w-full rounded-xl bg-[var(--bg-surface)] px-3 text-xs text-zinc-950 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/35 dark:text-zinc-100"
                />
              )}
            </div>

            <motion.button
              whileTap={{ scale: 0.97 }}
              transition={SPRING_SNAPPY}
              type="button"
              disabled={exportBusy || keyCount === 0}
              onClick={() => void handleExportDownload()}
              className="inline-flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-xl bg-zinc-950 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-zinc-800 disabled:opacity-40 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200"
            >
              <Download className="h-3.5 w-3.5" />
              <span>{exportBusy ? 'Menyiapkan...' : `Unduh Backup (${keyCount} Key)`}</span>
            </motion.button>
          </div>

          {/* Import Card */}
          <div className="surface-control flex flex-col justify-between space-y-3 rounded-2xl p-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-xs font-bold text-zinc-900 dark:text-zinc-100">
                  <Upload className="h-3.5 w-3.5 text-indigo-500" />
                  <span>Impor Backup (.json)</span>
                </span>
                <SegmentedControl
                  options={[
                    { value: 'merge' as const, label: 'Gabung' },
                    { value: 'replace' as const, label: 'Ganti Semua' },
                  ]}
                  value={importMode}
                  onChange={setImportMode}
                  layoutId="backup-import-mode"
                  size="sm"
                />
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                onChange={(e) => void handleBackupFileSelected(e)}
                className="hidden"
              />

              {pendingImportFile ? (
                <div className="space-y-2 rounded-xl bg-[var(--bg-surface)] p-3 text-xs">
                  <p className="font-semibold text-zinc-800 dark:text-zinc-100">
                    {pendingImportFile.encrypted
                      ? 'File Backup Terenkripsi Siap Didekripsi'
                      : `Siap Impor ${pendingImportFile.entries.length} API Key`}
                  </p>
                  {pendingImportFile.encrypted && (
                    <input
                      type="password"
                      value={importPass}
                      onChange={(e) => setImportPass(e.target.value)}
                      placeholder="Masukkan passphrase backup"
                      aria-label="Passphrase dekripsi backup"
                      className="h-9 w-full rounded-lg bg-white px-3 text-xs text-zinc-950 focus:outline-none focus:ring-2 focus:ring-indigo-500/35 dark:bg-zinc-900 dark:text-zinc-100"
                    />
                  )}
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={importBusy}
                      onClick={() => void handleConfirmImport()}
                      className="flex-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
                    >
                      {importBusy ? 'Memproses...' : 'Terapkan Backup'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPendingImportFile(null);
                        setImportPass('');
                      }}
                      className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-zinc-500 hover:text-zinc-800"
                    >
                      Batal
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl border border-dashed border-zinc-300 px-3 py-2 text-xs font-semibold text-zinc-600 transition-colors hover:border-indigo-400 hover:text-indigo-600 dark:border-zinc-700 dark:text-zinc-300 dark:hover:border-indigo-500 dark:hover:text-indigo-400"
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span>Pilih File Backup JSON</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 3. Maintenance & Danger Zone */}
      <section className="surface-section space-y-3">
        <div className="flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 text-rose-500" />
          <h2 className="font-display text-sm font-bold text-zinc-950 dark:text-zinc-50">
            Pemeliharaan & Reset
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={keyCount === 0}
            onClick={() => {
              onResetAllCooldowns();
              onNotify('Seluruh status cooldown & circuit breaker telah direset.', 'info');
            }}
            className="surface-control inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-zinc-700 transition-colors hover:bg-zinc-200/75 disabled:opacity-40 dark:text-zinc-200 dark:hover:bg-zinc-800"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset Semua Cooldown & Circuit</span>
          </button>

          <button
            type="button"
            disabled={keyCount === 0}
            onClick={() => setConfirmClearAll(true)}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-100 disabled:opacity-40 dark:bg-rose-500/15 dark:text-rose-300 dark:hover:bg-rose-500/25"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Hapus Semua Key</span>
          </button>
        </div>
      </section>

      <ConfirmModal
        open={confirmClearAll}
        title="Hapus Seluruh API Key?"
        description={`Tindakan ini akan menghapus semua ${keyCount} API Key yang tersimpan dari Bank API Key. Pastikan Anda sudah membuat backup jika diperlukan.`}
        confirmLabel="Ya, Hapus Semua"
        tone="danger"
        onConfirm={() => {
          onClearAllKeys();
          setConfirmClearAll(false);
          onNotify('Seluruh API Key telah dihapus dari Bank.', 'info');
        }}
        onCancel={() => setConfirmClearAll(false)}
      />
    </div>
  );
}
