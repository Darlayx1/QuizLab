import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  ArrowLeft,
  CheckCircle2,
  FileSpreadsheet,
  KeyRound,
  Loader2,
  Lock,
  PlugZap,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Unlock,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { AI_MODELS } from '../../constants/models';
import {
  SPRING_BOUNCY,
  SPRING_SNAPPY,
  SUBVIEW_SLIDE_VARIANTS,
} from '../../constants/motion';
import type { UseApiKeyBankReturn } from '../../hooks/useApiKeyBank';
import { getRoutingStrategyMeta } from '../../services/apiKeyRouter';
import type {
  ApiKeyBankTab,
  ApiKeyEntry,
  ApiKeyTier,
  ParsedBulkKeyCandidate,
} from '../../types/apiKeyBank';
import type { AIModelId } from '../../types/quiz';
import { RollingNumber } from '../ui/AnimatedNumber';
import { ConfirmModal } from '../ui/ConfirmModal';
import { SegmentedControl } from '../ui/SegmentedControl';
import { SpotlightSurface } from '../ui/SpotlightSurface';
import { ToastBanner, type ToastTone } from '../ui/ToastBanner';
import { ApiBankActivityPanel } from './ApiBankActivityPanel';
import { ApiBankSecurityPanel } from './ApiBankSecurityPanel';
import { ApiBankStrategyPanel } from './ApiBankStrategyPanel';
import { ApiKeyFormModal } from './ApiKeyFormModal';
import { ApiKeyItemCard } from './ApiKeyItemCard';

interface ApiKeyBankPageProps {
  bank: UseApiKeyBankReturn;
  activeModel: AIModelId;
  backLabel: string;
  initialTab?: ApiKeyBankTab;
  onBack: () => void;
}

type KeyStatusFilter = 'all' | 'ready' | 'cooldown' | 'issue' | 'disabled';

export function ApiKeyBankPage({
  bank,
  activeModel,
  backLabel,
  initialTab = 'keys',
  onBack,
}: ApiKeyBankPageProps) {
  const [activeTab, setActiveTab] = useState<ApiKeyBankTab>(initialTab);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<KeyStatusFilter>('all');
  const [tierFilter, setTierFilter] = useState<'all' | ApiKeyTier>('all');

  const [formModalOpen, setFormModalOpen] = useState(false);
  const [formInitialMode, setFormInitialMode] = useState<'single' | 'bulk'>('single');
  const [editingEntry, setEditingEntry] = useState<ApiKeyEntry | null>(null);

  // Undo delete snapshot
  const [undoEntry, setUndoEntry] = useState<ApiKeyEntry | null>(null);
  const undoTimerRef = useRef<number | null>(null);

  // Locked vault unlock form
  const [unlockPassphrase, setUnlockPassphrase] = useState('');
  const [unlockError, setUnlockError] = useState<string | null>(null);
  const [unlockBusy, setUnlockBusy] = useState(false);
  const [confirmResetLocked, setConfirmResetLocked] = useState(false);

  // Toast banner
  const [toast, setToast] = useState<{ message: string; tone: ToastTone } | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = (message: string, tone: ToastTone = 'info') => {
    setToast({ message, tone });
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 4500);
  };

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    if (bank.vaultStatus === 'locked') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [bank.vaultStatus]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !formModalOpen && !confirmResetLocked) {
        e.preventDefault();
        onBack();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onBack, formModalOpen, confirmResetLocked]);

  useEffect(() => {
    return () => {
      if (undoTimerRef.current !== null) window.clearTimeout(undoTimerRef.current);
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const strategyMeta = getRoutingStrategyMeta(bank.summary.strategy);

  // Map rank info by entry id for fast lookup while keeping priority order in list view
  const rankById = useMemo(() => {
    const map = new Map(bank.rankedForActiveModel.map((item) => [item.entry.id, item]));
    return map;
  }, [bank.rankedForActiveModel]);

  const nextExecutableId = useMemo(
    () => bank.rankedForActiveModel.find((item) => item.eligible)?.entry.id ?? null,
    [bank.rankedForActiveModel]
  );

  const sortedByPriority = useMemo(
    () => [...bank.snapshot.entries].sort((a, b) => a.priorityOrder - b.priorityOrder),
    [bank.snapshot.entries]
  );

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return sortedByPriority.filter((entry) => {
      const rank = rankById.get(entry.id);
      if (!rank) return false;
      if (tierFilter !== 'all' && entry.tier !== tierFilter) return false;

      if (statusFilter === 'ready' && !rank.eligible) return false;
      if (
        statusFilter === 'cooldown' &&
        rank.effectiveStatus !== 'cooldown' &&
        rank.effectiveStatus !== 'quota_exceeded'
      ) {
        return false;
      }
      if (
        statusFilter === 'issue' &&
        rank.effectiveStatus !== 'invalid' &&
        rank.effectiveStatus !== 'degraded'
      ) {
        return false;
      }
      if (statusFilter === 'disabled' && entry.enabled) return false;

      if (!q) return true;
      return (
        entry.label.toLowerCase().includes(q) ||
        entry.notes.toLowerCase().includes(q) ||
        entry.tier.toLowerCase().includes(q)
      );
    });
  }, [sortedByPriority, rankById, searchQuery, statusFilter, tierFilter]);

  const handleOpenAddSingle = () => {
    setEditingEntry(null);
    setFormInitialMode('single');
    setFormModalOpen(true);
  };

  const handleOpenBulkImport = () => {
    setEditingEntry(null);
    setFormInitialMode('bulk');
    setFormModalOpen(true);
  };

  const handleOpenEdit = (entry: ApiKeyEntry) => {
    setEditingEntry(entry);
    setFormInitialMode('single');
    setFormModalOpen(true);
  };

  const handleDeleteWithUndo = (id: string) => {
    const removed = bank.deleteKey(id);
    if (!removed) return;
    setUndoEntry(removed);
    if (undoTimerRef.current !== null) window.clearTimeout(undoTimerRef.current);
    undoTimerRef.current = window.setTimeout(() => {
      setUndoEntry(null);
    }, 6500);
  };

  const handleUndoDelete = () => {
    if (!undoEntry) return;
    bank.restoreDeletedKey(undoEntry);
    setUndoEntry(null);
    if (undoTimerRef.current !== null) window.clearTimeout(undoTimerRef.current);
    showToast(`Key "${undoEntry.label}" berhasil dipulihkan.`, 'success');
  };

  const handleUnlockSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setUnlockError(null);
    setUnlockBusy(true);
    try {
      const res = await bank.unlockVault(unlockPassphrase);
      if (res.ok) {
        setUnlockPassphrase('');
        showToast('Brankas Bank API Key berhasil dibuka.', 'success');
      } else {
        setUnlockError(res.error ?? 'Passphrase salah.');
      }
    } finally {
      setUnlockBusy(false);
    }
  };

  const handleBulkImportSubmit = (
    candidates: ParsedBulkKeyCandidate[],
    testAfterImport: boolean
  ) => {
    const res = bank.bulkImportKeys(candidates);
    showToast(
      `Impor massal selesai: ${res.addedCount} key ditambahkan${res.skippedCount > 0 ? `, ${res.skippedCount} dilewati` : ''}.`,
      res.addedCount > 0 ? 'success' : 'info'
    );
    if (testAfterImport && res.addedEntries.length > 0) {
      void (async () => {
        for (const entry of res.addedEntries) {
          await bank.testSingleKey(entry.id, [activeModel]);
        }
      })();
    }
  };

  return (
    <motion.section
      key="dedicated-api-key-bank-page"
      variants={SUBVIEW_SLIDE_VARIANTS}
      initial="initial"
      animate="animate"
      exit="exit"
      aria-labelledby="api-bank-page-heading"
      className="mx-auto w-full max-w-5xl px-4 pb-16 pt-5 sm:px-6 sm:pt-8"
    >
      {/* Top Navigation & Primary Actions */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2.5">
        <motion.button
          whileHover={{ x: -2 }}
          whileTap={{ scale: 0.96 }}
          transition={SPRING_SNAPPY}
          type="button"
          onClick={onBack}
          className="group -ml-2 inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-zinc-600 transition-colors hover:bg-[var(--bg-surface)] hover:text-zinc-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:text-zinc-400 dark:hover:text-zinc-100"
        >
          <ArrowLeft className="h-4 w-4 transition-transform duration-200 group-hover:-translate-x-0.5" />
          <span>{backLabel}</span>
        </motion.button>

        {bank.vaultStatus !== 'locked' && (
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            {bank.vaultStatus === 'unlocked_encrypted' && (
              <motion.button
                whileTap={{ scale: 0.95 }}
                transition={SPRING_SNAPPY}
                type="button"
                onClick={() => {
                  bank.lockVault();
                  showToast('Brankas dikunci.', 'info');
                }}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-zinc-700 transition-colors hover:bg-zinc-200/80 dark:text-zinc-200 dark:hover:bg-zinc-800"
              >
                <Lock className="h-3.5 w-3.5 text-indigo-500" />
                <span className="hidden sm:inline">Kunci Brankas</span>
              </motion.button>
            )}

            {bank.snapshot.entries.length > 0 && (
              <motion.button
                whileTap={{ scale: 0.95 }}
                transition={SPRING_SNAPPY}
                type="button"
                onClick={() => {
                  if (bank.isTestingAll) {
                    bank.cancelTests();
                  } else {
                    void bank.testAllKeys(AI_MODELS.map((m) => m.id));
                  }
                }}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-zinc-700 transition-colors hover:bg-indigo-50 hover:text-indigo-700 dark:text-zinc-200 dark:hover:bg-indigo-500/15 dark:hover:text-indigo-300"
              >
                {bank.isTestingAll ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-indigo-500" />
                    <span>
                      Menguji {bank.testAllProgress?.done ?? 0}/{bank.testAllProgress?.total ?? 0} · Batal
                    </span>
                  </>
                ) : (
                  <>
                    <PlugZap className="h-3.5 w-3.5 text-indigo-500" />
                    <span>Uji Semua</span>
                  </>
                )}
              </motion.button>
            )}

            <motion.button
              whileTap={{ scale: 0.96 }}
              transition={SPRING_SNAPPY}
              type="button"
              onClick={handleOpenAddSingle}
              className="cta-shimmer inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-indigo-500 dark:bg-indigo-500 dark:hover:bg-indigo-400"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Tambah Key</span>
            </motion.button>
          </div>
        )}
      </div>

      {/* Page Heading */}
      <div className="mb-6 flex items-start gap-3.5">
        <motion.div
          initial={{ scale: 0.88 }}
          animate={{ scale: 1 }}
          transition={SPRING_BOUNCY}
          className={`mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${
            bank.vaultStatus === 'locked'
              ? 'bg-indigo-600 text-white dark:bg-indigo-500'
              : bank.summary.hasUsableKey
                ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400'
                : 'bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400'
          }`}
        >
          {bank.vaultStatus === 'locked' ? (
            <Lock className="h-5 w-5" />
          ) : (
            <KeyRound className="h-5 w-5" />
          )}
        </motion.div>

        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1
              id="api-bank-page-heading"
              className="font-display text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl dark:text-zinc-50"
            >
              Bank API Key
            </h1>
            <span className="rounded-full bg-[var(--bg-surface)] px-2.5 py-0.5 font-mono text-xs font-semibold text-zinc-600 dark:text-zinc-300">
              {bank.summary.readyKeys}/{bank.summary.totalKeys} Siap
            </span>
          </div>
          <p className="mt-1 text-xs text-zinc-500 sm:text-sm dark:text-zinc-400">
            Kelola banyak Gemini API Key dengan optimasi Smart Adaptive, Auto-Failover, Circuit Breaker, diagnostik model, dan enkripsi brankas lokal.
          </p>
        </div>
      </div>

      {/* Toast Feedback */}
      <ToastBanner
        message={toast?.message ?? null}
        tone={toast?.tone ?? 'info'}
        autoDismissMs={4500}
        onDismiss={() => setToast(null)}
      />

      {/* LOCKED VAULT STATE */}
      {bank.vaultStatus === 'locked' ? (
        <SpotlightSurface className="surface-section mx-auto max-w-lg rounded-3xl p-6 sm:p-8">
          <div className="relative z-10 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400">
              <Lock className="h-7 w-7" />
            </div>
            <h2 className="mt-4 font-display text-xl font-bold text-zinc-950 dark:text-zinc-50">
              Brankas API Key Terkunci
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-zinc-500 sm:text-sm dark:text-zinc-400">
              {bank.lockedMetadata
                ? `${bank.lockedMetadata.keyCount} API Key dilindungi enkripsi AES-256-GCM. Masukkan passphrase untuk membuka akses.`
                : 'Masukkan Master Passphrase untuk membuka kunci brankas Anda.'}
            </p>

            <form onSubmit={(e) => void handleUnlockSubmit(e)} className="mt-6 space-y-3 text-left">
              <input
                type="password"
                value={unlockPassphrase}
                onChange={(e) => {
                  setUnlockPassphrase(e.target.value);
                  setUnlockError(null);
                }}
                placeholder="Masukkan Master Passphrase..."
                aria-label="Master Passphrase brankas"
                autoFocus
                className="surface-control h-12 w-full rounded-2xl px-4 text-sm text-zinc-950 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 dark:text-zinc-100"
              />

              {unlockError && (
                <p
                  role="alert"
                  className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:bg-rose-500/15 dark:text-rose-300"
                >
                  {unlockError}
                </p>
              )}

              <motion.button
                whileTap={{ scale: 0.97 }}
                transition={SPRING_SNAPPY}
                type="submit"
                disabled={unlockBusy || !unlockPassphrase}
                className="cta-shimmer flex min-h-[44px] w-full items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-indigo-500 disabled:opacity-45"
              >
                <Unlock className="h-4 w-4" />
                <span>{unlockBusy ? 'Membuka Brankas...' : 'Buka Kunci Brankas'}</span>
              </motion.button>
            </form>

            <div className="mt-5 border-t border-zinc-200/70 pt-4 dark:border-zinc-800">
              <button
                type="button"
                onClick={() => setConfirmResetLocked(true)}
                className="text-xs font-semibold text-zinc-500 transition-colors hover:text-rose-600 dark:text-zinc-400 dark:hover:text-rose-400"
              >
                Lupa passphrase? Reset brankas lokal
              </button>
            </div>
          </div>

          <ConfirmModal
            open={confirmResetLocked}
            title="Reset Brankas Terkunci?"
            description="Data terenkripsi tidak dapat dipulihkan tanpa passphrase. Mereset brankas akan menghapus seluruh API Key tersimpan sehingga Anda dapat mulai baru."
            confirmLabel="Ya, Reset Brankas"
            tone="danger"
            onConfirm={() => {
              bank.resetLockedVault();
              setConfirmResetLocked(false);
              setUnlockPassphrase('');
              setUnlockError(null);
              showToast('Brankas telah direset dan siap digunakan kembali.', 'info');
            }}
            onCancel={() => setConfirmResetLocked(false)}
          />
        </SpotlightSurface>
      ) : (
        <>
          {/* 4-Card KPI Summary Strip */}
          <div className="mb-6 grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
            <div className="surface-card p-3.5 sm:p-4">
              <span className="flex items-center gap-1.5 text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                <span>Kesiapan Pool</span>
              </span>
              <p className="mt-2 font-display text-xl font-bold tabular-nums text-zinc-950 dark:text-zinc-50">
                <RollingNumber value={bank.summary.readyKeys} />
                <span className="text-sm font-medium text-zinc-400">
                  {' '}
                  / {bank.summary.totalKeys}
                </span>
              </p>
              <p className="mt-0.5 truncate text-[11px] text-zinc-500 dark:text-zinc-400">
                {bank.summary.cooldownKeys > 0
                  ? `${bank.summary.cooldownKeys} cooldown`
                  : bank.summary.invalidKeys > 0
                    ? `${bank.summary.invalidKeys} tidak valid`
                    : bank.summary.hasUsableKey
                      ? 'Siap menerima trafik'
                      : 'Belum ada key siap'}
              </p>
            </div>

            <div className="surface-card p-3.5 sm:p-4">
              <span className="flex items-center gap-1.5 text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">
                <Sparkles className="h-3.5 w-3.5 text-indigo-500" />
                <span>Strategi Aktif</span>
              </span>
              <p className="mt-2 truncate font-display text-base font-bold text-zinc-950 sm:text-lg dark:text-zinc-50">
                {strategyMeta.shortLabel}
              </p>
              <p className="mt-0.5 truncate text-[11px] text-zinc-500 dark:text-zinc-400">
                {bank.summary.autoFailover
                  ? `Auto-failover (maks ${bank.snapshot.settings.maxFailoverAttempts}x)`
                  : 'Failover nonaktif'}
              </p>
            </div>

            <div className="surface-card p-3.5 sm:p-4">
              <span className="flex items-center gap-1.5 text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">
                <Activity className="h-3.5 w-3.5 text-sky-500" />
                <span>Total & Sukses</span>
              </span>
              <p className="mt-2 font-display text-xl font-bold tabular-nums text-zinc-950 dark:text-zinc-50">
                {bank.summary.overallSuccessRate !== null
                  ? `${bank.summary.overallSuccessRate}%`
                  : '—'}
              </p>
              <p className="mt-0.5 truncate text-[11px] text-zinc-500 dark:text-zinc-400">
                {bank.summary.totalRequests} total panggilan AI
              </p>
            </div>

            <div className="surface-card p-3.5 sm:p-4">
              <span className="flex items-center gap-1.5 text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">
                <ShieldCheck className="h-3.5 w-3.5 text-violet-500" />
                <span>Latensi & Brankas</span>
              </span>
              <p className="mt-2 font-display text-xl font-bold tabular-nums text-zinc-950 dark:text-zinc-50">
                {bank.summary.averageLatencyMs !== null
                  ? `${bank.summary.averageLatencyMs} ms`
                  : '—'}
              </p>
              <p className="mt-0.5 truncate text-[11px] text-zinc-500 dark:text-zinc-400">
                {bank.summary.isEncrypted
                  ? 'AES-256-GCM aktif'
                  : bank.summary.persistToBrowser
                    ? 'Lokal standar'
                    : 'Mode sesi memori'}
              </p>
            </div>
          </div>

          {/* Main Tab Bar */}
          <div className="mb-5">
            <SegmentedControl
              options={[
                { value: 'keys' as const, label: `Daftar Key (${bank.snapshot.entries.length})` },
                { value: 'strategy' as const, label: 'Optimasi' },
                { value: 'security' as const, label: 'Keamanan & Backup' },
                { value: 'activity' as const, label: 'Log & Analitik' },
              ]}
              value={activeTab}
              onChange={setActiveTab}
              layoutId="api-bank-main-tabs"
              size="md"
              fullWidth
            />
          </div>

          {/* Undo Delete Banner */}
          <AnimatePresence initial={false}>
            {undoEntry && (
              <motion.div
                key="undo-deleted-key"
                role="status"
                aria-live="polite"
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={SPRING_SNAPPY}
                className="surface-card relative mb-4 flex items-center justify-between gap-3 overflow-hidden px-4 py-3 text-xs text-zinc-700 dark:text-zinc-200"
              >
                <span>
                  Key <strong>{undoEntry.label}</strong> telah dihapus.
                </span>
                <button
                  type="button"
                  onClick={handleUndoDelete}
                  className="inline-flex items-center gap-1 font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Urungkan</span>
                </button>
                <motion.span
                  aria-hidden="true"
                  initial={{ scaleX: 1 }}
                  animate={{ scaleX: 0 }}
                  transition={{ duration: 6.5, ease: 'linear' }}
                  style={{ transformOrigin: 'left' }}
                  className="absolute inset-x-0 bottom-0 h-[2px] bg-indigo-500/60"
                />
              </motion.div>
            )}
          </AnimatePresence>

          {/* TAB 1: KEYS LIST */}
          {activeTab === 'keys' && (
            <div className="space-y-4">
              {bank.snapshot.entries.length > 0 && (
                <div className="surface-section space-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative min-w-[200px] flex-1">
                      <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Cari nama key, catatan, atau tier..."
                        aria-label="Cari API Key"
                        className="surface-control h-10 w-full rounded-xl pl-10 pr-9 text-xs text-zinc-950 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/35 sm:text-sm dark:text-zinc-100"
                      />
                      {searchQuery && (
                        <button
                          type="button"
                          onClick={() => setSearchQuery('')}
                          aria-label="Hapus pencarian"
                          className="absolute right-2 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-md text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={handleOpenBulkImport}
                      className="surface-control inline-flex h-10 items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold text-zinc-700 transition-colors hover:bg-indigo-50 hover:text-indigo-700 dark:text-zinc-200 dark:hover:bg-indigo-500/15 dark:hover:text-indigo-300"
                    >
                      <FileSpreadsheet className="h-3.5 w-3.5 text-indigo-500" />
                      <span>Impor Massal</span>
                    </button>
                  </div>

                  {/* Status & Tier Filter Chips */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {(
                        [
                          ['all', 'Semua'],
                          ['ready', 'Siap'],
                          ['cooldown', 'Cooldown'],
                          ['issue', 'Bermasalah'],
                          ['disabled', 'Nonaktif'],
                        ] as const
                      ).map(([val, lbl]) => (
                        <button
                          key={val}
                          type="button"
                          onClick={() => setStatusFilter(val)}
                          className={`rounded-xl px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                            statusFilter === val
                              ? 'bg-zinc-950 text-white dark:bg-white dark:text-zinc-950'
                              : 'surface-control text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-100'
                          }`}
                        >
                          {lbl}
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <SlidersHorizontal className="h-3.5 w-3.5 text-zinc-400" />
                      <select
                        aria-label="Filter tier API Key"
                        value={tierFilter}
                        onChange={(e) => setTierFilter(e.target.value as 'all' | ApiKeyTier)}
                        className="surface-control h-8 rounded-xl px-2.5 text-[11px] font-semibold text-zinc-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/35 dark:text-zinc-200"
                      >
                        <option value="all">Semua Tier</option>
                        <option value="free">Gratis</option>
                        <option value="paid">Berbayar</option>
                        <option value="backup">Cadangan</option>
                        <option value="custom">Kustom</option>
                      </select>
                    </div>
                  </div>
                </div>
              )}

              {bank.snapshot.entries.length === 0 ? (
                <SpotlightSurface className="surface-section rounded-3xl px-6 py-12 text-center">
                  <div className="relative z-10 mx-auto max-w-md">
                    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400">
                      <KeyRound className="h-7 w-7" />
                    </div>
                    <h2 className="mt-4 font-display text-lg font-bold text-zinc-950 dark:text-zinc-50">
                      Bank API Key Masih Kosong
                    </h2>
                    <p className="mt-1.5 text-xs leading-relaxed text-zinc-500 sm:text-sm dark:text-zinc-400">
                      Tambahkan satu atau beberapa Gemini API Key agar QuizLab dapat melakukan rotasi otomatis, mencegah error kuota 429, dan menjaga proses pembuatan kuis tetap lancar.
                    </p>
                    <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
                      <motion.button
                        whileTap={{ scale: 0.96 }}
                        transition={SPRING_SNAPPY}
                        type="button"
                        onClick={handleOpenAddSingle}
                        className="cta-shimmer inline-flex min-h-[42px] items-center gap-2 rounded-2xl bg-indigo-600 px-5 py-2.5 text-xs font-bold text-white transition-colors hover:bg-indigo-500"
                      >
                        <Plus className="h-4 w-4" />
                        <span>Tambah Key Pertama</span>
                      </motion.button>
                      <motion.button
                        whileTap={{ scale: 0.96 }}
                        transition={SPRING_SNAPPY}
                        type="button"
                        onClick={handleOpenBulkImport}
                        className="surface-control inline-flex min-h-[42px] items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-bold text-zinc-700 transition-colors hover:bg-zinc-200/75 dark:text-zinc-200 dark:hover:bg-zinc-800"
                      >
                        <FileSpreadsheet className="h-4 w-4 text-indigo-500" />
                        <span>Impor Massal (.env / Banyak Key)</span>
                      </motion.button>
                    </div>
                  </div>
                </SpotlightSurface>
              ) : filteredEntries.length === 0 ? (
                <div className="rounded-3xl border border-dashed border-zinc-200 py-10 text-center text-xs text-zinc-500 dark:border-zinc-800 dark:text-zinc-400">
                  Tidak ada API Key yang cocok dengan filter saat ini.
                </div>
              ) : (
                <div className="space-y-3">
                  <AnimatePresence initial={false}>
                    {filteredEntries.map((entry, idx) => {
                      const rankItem = rankById.get(entry.id);
                      if (!rankItem) return null;
                      return (
                        <ApiKeyItemCard
                          key={entry.id}
                          rankItem={rankItem}
                          index={idx}
                          totalCount={filteredEntries.length}
                          isPinned={bank.snapshot.settings.pinnedKeyId === entry.id}
                          isNextCandidate={nextExecutableId === entry.id}
                          isTesting={bank.testingKeyIds.has(entry.id)}
                          now={bank.now}
                          onTest={(id) => void bank.testSingleKey(id, AI_MODELS.map((m) => m.id))}
                          onEdit={handleOpenEdit}
                          onToggleEnabled={bank.toggleKeyEnabled}
                          onPin={(id) => {
                            bank.setPinnedKey(
                              bank.snapshot.settings.pinnedKeyId === id ? null : id
                            );
                          }}
                          onMovePriority={bank.moveKeyPriority}
                          onResetHealth={(id) => {
                            bank.resetKeyHealth(id);
                            showToast('Status key berhasil direset.', 'info');
                          }}
                          onDelete={handleDeleteWithUndo}
                        />
                      );
                    })}
                  </AnimatePresence>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: OPTIMIZATION STRATEGY */}
          {activeTab === 'strategy' && (
            <ApiBankStrategyPanel
              entries={bank.snapshot.entries}
              settings={bank.snapshot.settings}
              now={bank.now}
              onUpdateSettings={bank.updateSettings}
            />
          )}

          {/* TAB 3: SECURITY & BACKUP */}
          {activeTab === 'security' && (
            <ApiBankSecurityPanel
              vaultStatus={bank.vaultStatus}
              settings={bank.snapshot.settings}
              keyCount={bank.snapshot.entries.length}
              onUpdateSettings={bank.updateSettings}
              onEnableEncryption={bank.enableVaultEncryption}
              onChangePassphrase={bank.changeVaultPassphrase}
              onDisableEncryption={bank.disableVaultEncryption}
              onLockNow={() => {
                bank.lockVault();
                showToast('Brankas dikunci.', 'info');
              }}
              onExportBackup={bank.exportBackup}
              onImportBackup={bank.importBackupPlain}
              onResetAllCooldowns={bank.resetAllCooldowns}
              onClearAllKeys={bank.clearAllKeys}
              onNotify={showToast}
            />
          )}

          {/* TAB 4: ACTIVITY & ANALYTICS */}
          {activeTab === 'activity' && (
            <ApiBankActivityPanel
              entries={bank.snapshot.entries}
              activityLog={bank.snapshot.activityLog}
              onClearLog={() => {
                bank.clearActivityLog();
                showToast('Log aktivitas dibersihkan.', 'info');
              }}
            />
          )}

          {/* Add / Edit / Bulk Import Modal */}
          <ApiKeyFormModal
            open={formModalOpen}
            initialMode={formInitialMode}
            editingEntry={editingEntry}
            existingEntries={bank.snapshot.entries}
            onClose={() => {
              setFormModalOpen(false);
              setEditingEntry(null);
            }}
            onAddSingle={(input, testAfterSave) => {
              const res = bank.addKey(input);
              if (res.ok && res.entry) {
                showToast(`Key "${res.entry.label}" ditambahkan ke Bank.`, 'success');
                if (testAfterSave) {
                  void bank.testSingleKey(res.entry.id, AI_MODELS.map((m) => m.id));
                }
              }
              return res;
            }}
            onUpdateSingle={(id, patch, testAfterSave) => {
              const res = bank.updateKey(id, patch);
              if (res.ok) {
                showToast('Perubahan key berhasil disimpan.', 'success');
                if (testAfterSave) {
                  void bank.testSingleKey(id, AI_MODELS.map((m) => m.id));
                }
              }
              return res;
            }}
            onBulkImport={handleBulkImportSubmit}
          />
        </>
      )}
    </motion.section>
  );
}
