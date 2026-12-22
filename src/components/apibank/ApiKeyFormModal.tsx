import { motion } from 'framer-motion';
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  FileSpreadsheet,
  KeyRound,
  PlugZap,
  Plus,
  X,
  XCircle,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { SPRING_SNAPPY } from '../../constants/motion';
import { useDeviceProfile } from '../../hooks/useDeviceProfile';
import type { AddApiKeyInput, UpdateApiKeyPatch } from '../../hooks/useApiKeyBank';
import { maskApiKey, validateGeminiKeyFormat } from '../../services/apiKeyCrypto';
import { parseBulkApiKeys } from '../../services/apiKeyRouter';
import type {
  ApiKeyEntry,
  ApiKeyTier,
  ParsedBulkKeyCandidate,
} from '../../types/apiKeyBank';
import { SegmentedControl } from '../ui/SegmentedControl';
import { SwipeableSheet } from '../ui/SwipeableSheet';

interface ApiKeyFormModalProps {
  open: boolean;
  initialMode?: 'single' | 'bulk';
  editingEntry: ApiKeyEntry | null;
  existingEntries: ApiKeyEntry[];
  onClose: () => void;
  onAddSingle: (input: AddApiKeyInput, testAfterSave: boolean) => { ok: boolean; error?: string };
  onUpdateSingle: (
    id: string,
    patch: UpdateApiKeyPatch,
    testAfterSave: boolean
  ) => { ok: boolean; error?: string };
  onBulkImport: (candidates: ParsedBulkKeyCandidate[], testAfterImport: boolean) => void;
}

const TIER_OPTIONS: Array<{ value: ApiKeyTier; label: string }> = [
  { value: 'free', label: 'Gratis' },
  { value: 'paid', label: 'Berbayar' },
  { value: 'backup', label: 'Cadangan' },
  { value: 'custom', label: 'Kustom' },
];

export function ApiKeyFormModal({
  open,
  initialMode = 'single',
  editingEntry,
  existingEntries,
  onClose,
  onAddSingle,
  onUpdateSingle,
  onBulkImport,
}: ApiKeyFormModalProps) {
  const device = useDeviceProfile();
  const isEditing = Boolean(editingEntry);

  const [mode, setMode] = useState<'single' | 'bulk'>(initialMode);
  const [label, setLabel] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [tier, setTier] = useState<ApiKeyTier>('free');
  const [weight, setWeight] = useState(3);
  const [rpmLimit, setRpmLimit] = useState('');
  const [rpdLimit, setRpdLimit] = useState('');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  // Bulk state
  const [bulkRaw, setBulkRaw] = useState('');
  const [bulkTier, setBulkTier] = useState<ApiKeyTier>('free');
  const [testAfterBulk, setTestAfterBulk] = useState(true);

  useEffect(() => {
    if (!open) return;
    setFormError(null);
    setShowKey(false);
    if (editingEntry) {
      setMode('single');
      setLabel(editingEntry.label);
      setApiKey(editingEntry.apiKey);
      setTier(editingEntry.tier);
      setWeight(editingEntry.weight);
      setRpmLimit(editingEntry.softLimits.rpmLimit ? String(editingEntry.softLimits.rpmLimit) : '');
      setRpdLimit(editingEntry.softLimits.rpdLimit ? String(editingEntry.softLimits.rpdLimit) : '');
      setNotes(editingEntry.notes);
    } else {
      setMode(initialMode);
      setLabel('');
      setApiKey('');
      setTier('free');
      setWeight(3);
      setRpmLimit('');
      setRpdLimit('');
      setNotes('');
      setBulkRaw('');
      setBulkTier('free');
    }
  }, [open, editingEntry, initialMode]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const existingFingerprints = useMemo(
    () => new Set(existingEntries.map((e) => e.fingerprint)),
    [existingEntries]
  );

  const keyFormatCheck = useMemo(() => {
    if (!apiKey.trim()) return null;
    return validateGeminiKeyFormat(apiKey);
  }, [apiKey]);

  const bulkCandidates = useMemo(
    () => parseBulkApiKeys(bulkRaw, existingFingerprints, bulkTier, existingEntries.length),
    [bulkRaw, existingFingerprints, bulkTier, existingEntries.length]
  );

  const bulkValidCount = useMemo(
    () => bulkCandidates.filter((c) => c.status === 'valid').length,
    [bulkCandidates]
  );
  const bulkDuplicateCount = useMemo(
    () =>
      bulkCandidates.filter(
        (c) => c.status === 'duplicate_in_bank' || c.status === 'duplicate_in_batch'
      ).length,
    [bulkCandidates]
  );
  const bulkInvalidCount = useMemo(
    () => bulkCandidates.filter((c) => c.status === 'invalid_format').length,
    [bulkCandidates]
  );

  const parseOptionalPositiveInt = (val: string): number | null => {
    const trimmed = val.trim();
    if (!trimmed) return null;
    const num = parseInt(trimmed, 10);
    return Number.isFinite(num) && num > 0 ? num : null;
  };

  const handleSubmitSingle = (testAfterSave: boolean) => {
    setFormError(null);
    const softLimits = {
      rpmLimit: parseOptionalPositiveInt(rpmLimit),
      rpdLimit: parseOptionalPositiveInt(rpdLimit),
    };

    if (editingEntry) {
      const res = onUpdateSingle(
        editingEntry.id,
        {
          label: label.trim() || editingEntry.label,
          apiKey,
          tier,
          weight,
          notes,
          softLimits,
        },
        testAfterSave
      );
      if (!res.ok) {
        setFormError(res.error ?? 'Gagal memperbarui API Key.');
        return;
      }
      onClose();
      return;
    }

    const res = onAddSingle(
      {
        label: label.trim() || `Key #${existingEntries.length + 1}`,
        apiKey,
        tier,
        weight,
        notes,
        softLimits,
      },
      testAfterSave
    );
    if (!res.ok) {
      setFormError(res.error ?? 'Gagal menambahkan API Key.');
      return;
    }
    onClose();
  };

  const handleSubmitBulk = () => {
    if (bulkValidCount === 0) return;
    onBulkImport(bulkCandidates, testAfterBulk);
    onClose();
  };

  return (
    <SwipeableSheet
      open={open}
      mode={device.isMobile ? 'sheet' : 'modal'}
      onClose={onClose}
      ariaLabel={isEditing ? 'Edit API Key' : 'Tambah API Key ke Bank'}
      panelClassName="flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl border border-zinc-200 bg-white sm:rounded-3xl dark:border-zinc-800 dark:bg-zinc-900"
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-zinc-100 px-5 py-4 sm:px-6 dark:border-zinc-800">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400">
            {mode === 'bulk' && !isEditing ? (
              <FileSpreadsheet className="h-4.5 w-4.5" />
            ) : (
              <KeyRound className="h-4.5 w-4.5" />
            )}
          </div>
          <div>
            <h2 className="font-display text-base font-bold text-zinc-950 sm:text-lg dark:text-zinc-50">
              {isEditing ? `Edit Key · ${editingEntry?.label}` : 'Tambah API Key'}
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              {isEditing
                ? 'Perbarui identitas, bobot prioritas, tier, dan batas aman kuota.'
                : 'Tambahkan satu kunci secara terperinci atau impor banyak kunci sekaligus.'}
            </p>
          </div>
        </div>

        <motion.button
          whileHover={{ scale: 1.06, rotate: 90 }}
          whileTap={{ scale: 0.9 }}
          transition={SPRING_SNAPPY}
          type="button"
          onClick={onClose}
          aria-label="Tutup form API Key"
          className="flex h-8 w-8 items-center justify-center rounded-xl text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-800 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
        >
          <X className="h-4 w-4" />
        </motion.button>
      </div>

      {/* Mode Switcher (only when adding new) */}
      {!isEditing && (
        <div className="border-b border-zinc-100 px-5 py-3 sm:px-6 dark:border-zinc-800">
          <SegmentedControl
            options={[
              { value: 'single' as const, label: 'Tambah Satu Key' },
              { value: 'bulk' as const, label: 'Impor Massal (Bulk / .env)' },
            ]}
            value={mode}
            onChange={(val) => {
              setMode(val);
              setFormError(null);
            }}
            layoutId="api-key-form-mode"
            size="sm"
            fullWidth
          />
        </div>
      )}

      {/* Body */}
      <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6">
        {mode === 'single' ? (
          <div className="space-y-4">
            {/* Label */}
            <div className="space-y-1.5">
              <label
                htmlFor="bank-key-label"
                className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400"
              >
                Nama / Alias Key
              </label>
              <input
                id="bank-key-label"
                type="text"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder={`Mis. Akun Utama, Cadangan Kampus, Tier Berbayar`}
                className="h-11 w-full rounded-xl bg-[var(--bg-surface)] px-3.5 text-sm text-zinc-950 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/35 dark:text-zinc-100"
              />
            </div>

            {/* API Key Input */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="bank-key-secret"
                  className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400"
                >
                  Gemini API Key
                </label>
                <a
                  href="https://aistudio.google.com/apikey"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                >
                  <span>Buka Google AI Studio</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
              <div className="relative">
                <input
                  id="bank-key-secret"
                  type={showKey ? 'text' : 'password'}
                  value={apiKey}
                  onChange={(e) => {
                    setApiKey(e.target.value);
                    setFormError(null);
                  }}
                  placeholder="AQ... atau AIzaSy..."
                  autoComplete="off"
                  spellCheck={false}
                  className="h-11 w-full rounded-xl bg-[var(--bg-surface)] pl-3.5 pr-11 font-mono text-xs text-zinc-950 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/35 sm:text-sm dark:text-zinc-100"
                />
                <button
                  type="button"
                  onClick={() => setShowKey((prev) => !prev)}
                  aria-label={showKey ? 'Sembunyikan API Key' : 'Tampilkan API Key'}
                  className="absolute right-1.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-zinc-400 hover:bg-zinc-200/70 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
                >
                  {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {keyFormatCheck?.error && (
                <p className="flex items-center gap-1.5 text-xs text-rose-600 dark:text-rose-400">
                  <XCircle className="h-3.5 w-3.5 shrink-0" />
                  <span>{keyFormatCheck.error}</span>
                </p>
              )}
              {keyFormatCheck?.warning && (
                <p className="flex items-center gap-1.5 text-xs text-amber-600 dark:text-amber-400">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                  <span>{keyFormatCheck.warning}</span>
                </p>
              )}
            </div>

            {/* Tier & Weight */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <span className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  Kategori Tier
                </span>
                <SegmentedControl
                  options={TIER_OPTIONS}
                  value={tier}
                  onChange={setTier}
                  layoutId="bank-key-tier"
                  size="sm"
                  fullWidth
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="bank-key-weight"
                    className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400"
                  >
                    Bobot Prioritas Adaptive
                  </label>
                  <span className="font-mono text-xs font-bold text-indigo-600 dark:text-indigo-400">
                    {weight}/5
                  </span>
                </div>
                <input
                  id="bank-key-weight"
                  type="range"
                  min={1}
                  max={5}
                  step={1}
                  value={weight}
                  onChange={(e) => setWeight(Number(e.target.value))}
                  className="mt-2 h-2 w-full cursor-pointer accent-indigo-600"
                />
                <div className="flex justify-between text-[10px] text-zinc-400">
                  <span>Cadangan (1)</span>
                  <span>Seimbang (3)</span>
                  <span>Utama (5)</span>
                </div>
              </div>
            </div>

            {/* Soft Quota Guardrails */}
            <div className="rounded-2xl bg-[var(--bg-surface)] p-3.5">
              <span className="block text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                Batas Aman Lokal (Opsional)
              </span>
              <p className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                Router akan memprioritaskan key lain saat batas aman tercapai agar terhindar dari HTTP 429.
              </p>
              <div className="mt-3 grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label
                    htmlFor="bank-key-rpm"
                    className="text-[11px] font-medium text-zinc-600 dark:text-zinc-400"
                  >
                    Maks. Request / Menit (RPM)
                  </label>
                  <input
                    id="bank-key-rpm"
                    type="number"
                    min={1}
                    max={10000}
                    value={rpmLimit}
                    onChange={(e) => setRpmLimit(e.target.value)}
                    placeholder="Mis. 10"
                    className="h-10 w-full rounded-xl bg-white px-3 font-mono text-xs text-zinc-950 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/35 dark:bg-zinc-900 dark:text-zinc-100"
                  />
                </div>
                <div className="space-y-1">
                  <label
                    htmlFor="bank-key-rpd"
                    className="text-[11px] font-medium text-zinc-600 dark:text-zinc-400"
                  >
                    Maks. Request / Hari (RPD)
                  </label>
                  <input
                    id="bank-key-rpd"
                    type="number"
                    min={1}
                    max={1000000}
                    value={rpdLimit}
                    onChange={(e) => setRpdLimit(e.target.value)}
                    placeholder="Mis. 250"
                    className="h-10 w-full rounded-xl bg-white px-3 font-mono text-xs text-zinc-950 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/35 dark:bg-zinc-900 dark:text-zinc-100"
                  />
                </div>
              </div>
            </div>

            {/* Notes */}
            <div className="space-y-1.5">
              <label
                htmlFor="bank-key-notes"
                className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400"
              >
                Catatan (Opsional)
              </label>
              <textarea
                id="bank-key-notes"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Mis. Project GCP Pribadi · Billing aktif..."
                className="w-full resize-none rounded-xl bg-[var(--bg-surface)] px-3.5 py-2.5 text-xs text-zinc-950 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/35 sm:text-sm dark:text-zinc-100"
              />
            </div>

            {formError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-2xl bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700 dark:bg-rose-500/15 dark:text-rose-300"
              >
                <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
                <span>{formError}</span>
              </div>
            )}
          </div>
        ) : (
          /* Bulk Import Mode */
          <div className="space-y-4">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="bank-bulk-textarea"
                  className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400"
                >
                  Tempel Daftar API Key
                </label>
                <span className="text-[11px] text-zinc-400">
                  Mendukung multi-baris, Label: Key, .env, atau array JSON
                </span>
              </div>
              <textarea
                id="bank-bulk-textarea"
                rows={6}
                value={bulkRaw}
                onChange={(e) => setBulkRaw(e.target.value)}
                placeholder={`Akun Utama: AQ.Ab...\nGEMINI_API_KEY_2=AIzaSy...\nAQ.Ab...`}
                spellCheck={false}
                className="w-full rounded-2xl bg-[var(--bg-surface)] p-3.5 font-mono text-xs leading-relaxed text-zinc-950 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/35 dark:text-zinc-100"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1">
                <span className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  Tier Default Impor
                </span>
                <SegmentedControl
                  options={TIER_OPTIONS}
                  value={bulkTier}
                  onChange={setBulkTier}
                  layoutId="bank-bulk-tier"
                  size="sm"
                />
              </div>

              <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-zinc-600 dark:text-zinc-300">
                <input
                  type="checkbox"
                  checked={testAfterBulk}
                  onChange={(e) => setTestAfterBulk(e.target.checked)}
                  className="h-4 w-4 rounded accent-indigo-600"
                />
                <span>Langsung uji koneksi setelah impor</span>
              </label>
            </div>

            {/* Live Parse Preview */}
            {bulkCandidates.length > 0 && (
              <div className="rounded-2xl bg-[var(--bg-surface)] p-3.5">
                <div className="mb-2.5 flex flex-wrap items-center gap-2 text-xs font-semibold">
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>{bulkValidCount} Valid</span>
                  </span>
                  {bulkDuplicateCount > 0 && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300">
                      <AlertTriangle className="h-3.5 w-3.5" />
                      <span>{bulkDuplicateCount} Duplikat</span>
                    </span>
                  )}
                  {bulkInvalidCount > 0 && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300">
                      <XCircle className="h-3.5 w-3.5" />
                      <span>{bulkInvalidCount} Tidak Valid</span>
                    </span>
                  )}
                </div>

                <div className="max-h-44 space-y-1.5 overflow-y-auto pr-1">
                  {bulkCandidates.map((item, idx) => (
                    <div
                      key={`${item.lineNumber}-${idx}`}
                      className="flex items-center justify-between gap-2 rounded-xl bg-white px-3 py-2 text-xs dark:bg-zinc-900"
                    >
                      <div className="min-w-0">
                        <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                          {item.label}
                        </span>
                        <span className="ml-2 font-mono text-[11px] text-zinc-500">
                          {maskApiKey(item.apiKey)}
                        </span>
                      </div>
                      <span
                        className={`shrink-0 rounded-md px-2 py-0.5 text-[10px] font-semibold ${
                          item.status === 'valid'
                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
                            : item.status === 'invalid_format'
                              ? 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300'
                              : 'bg-amber-50 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300'
                        }`}
                      >
                        {item.status === 'valid'
                          ? 'Siap Impor'
                          : item.reason ?? 'Dilewati'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="flex flex-wrap items-center justify-end gap-2 border-t border-zinc-100 px-5 py-3.5 sm:px-6 dark:border-zinc-800">
        <button
          type="button"
          onClick={onClose}
          className="min-h-[40px] rounded-xl bg-[var(--bg-surface)] px-4 py-2 text-xs font-semibold text-zinc-700 transition-colors hover:bg-zinc-200/80 dark:text-zinc-200 dark:hover:bg-zinc-800"
        >
          Batal
        </button>

        {mode === 'single' ? (
          <>
            <motion.button
              whileTap={{ scale: 0.96 }}
              transition={SPRING_SNAPPY}
              type="button"
              disabled={!apiKey.trim()}
              onClick={() => handleSubmitSingle(false)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-zinc-950 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-zinc-800 disabled:opacity-40 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{isEditing ? 'Simpan Perubahan' : 'Simpan Key'}</span>
            </motion.button>

            <motion.button
              whileTap={{ scale: 0.96 }}
              transition={SPRING_SNAPPY}
              type="button"
              disabled={!apiKey.trim()}
              onClick={() => handleSubmitSingle(true)}
              className="cta-shimmer inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-indigo-500 disabled:opacity-40 dark:bg-indigo-500 dark:hover:bg-indigo-400"
            >
              <PlugZap className="h-3.5 w-3.5" />
              <span>Simpan & Uji</span>
            </motion.button>
          </>
        ) : (
          <motion.button
            whileTap={{ scale: 0.96 }}
            transition={SPRING_SNAPPY}
            type="button"
            disabled={bulkValidCount === 0}
            onClick={handleSubmitBulk}
            className="cta-shimmer inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-indigo-500 disabled:opacity-40 dark:bg-indigo-500 dark:hover:bg-indigo-400"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Impor {bulkValidCount} Key Valid</span>
          </motion.button>
        )}
      </div>
    </SwipeableSheet>
  );
}
