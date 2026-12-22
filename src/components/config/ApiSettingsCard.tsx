import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowRight,
  ChevronDown,
  Cpu,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  PlugZap,
  Plus,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Trash2,
  XCircle,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { AI_EFFORT_LEVELS, AI_MODELS, getEffortLabel, getModelLabel } from '../../constants/models';
import { ERROR_SHAKE_ANIMATE, SPRING_BOUNCY, SPRING_SNAPPY } from '../../constants/motion';
import { getRoutingStrategyMeta } from '../../services/apiKeyRouter';
import { testGeminiApiKey } from '../../services/geminiClient';
import type { ApiKeyBankSummary, ApiKeyBankTab } from '../../types/apiKeyBank';
import type { AIEffortLevel, AIModelId } from '../../types/quiz';
import { AnimatedCheckSvg } from '../ui/AnimatedIcons';
import { SegmentedControl } from '../ui/SegmentedControl';

interface ApiSettingsCardProps {
  apiKey: string;
  onApiKeyChange: (key: string) => void;
  onClearApiKey?: () => void;
  rememberKey?: boolean;
  onRememberKeyChange?: (remember: boolean) => void;
  apiBankSummary?: ApiKeyBankSummary;
  onOpenApiBank?: (tab?: ApiKeyBankTab) => void;
  onPreloadApiBank?: () => void;
  onQuickAddApiKey?: (rawKey: string) => { ok: boolean; error?: string };
  model: AIModelId;
  onModelChange: (model: AIModelId) => void;
  effort: AIEffortLevel;
  onEffortChange: (effort: AIEffortLevel) => void;
  /** Incrementing signal from parent (e.g. mobile dock shortcut) to expand & focus API key input */
  focusSignal?: number;
}

type TestState =
  | { status: 'idle' }
  | { status: 'testing' }
  | { status: 'ok'; message: string }
  | { status: 'error'; message: string };

export function ApiSettingsCard({
  apiKey,
  onApiKeyChange,
  onClearApiKey,
  rememberKey = true,
  onRememberKeyChange,
  apiBankSummary,
  onOpenApiBank,
  onPreloadApiBank,
  onQuickAddApiKey,
  model,
  onModelChange,
  effort,
  onEffortChange,
  focusSignal = 0,
}: ApiSettingsCardProps) {
  const usesBank = Boolean(apiBankSummary && onOpenApiBank);
  const hasKey = usesBank
    ? Boolean(apiBankSummary?.hasUsableKey)
    : apiKey.trim().length > 0;
  const isVaultLocked = apiBankSummary?.vaultStatus === 'locked';

  const [expanded, setExpanded] = useState<boolean>(() => !hasKey);
  const [showKey, setShowKey] = useState(false);
  const [quickKeyDraft, setQuickKeyDraft] = useState('');
  const [quickAddError, setQuickAddError] = useState<string | null>(null);
  const [testState, setTestState] = useState<TestState>({ status: 'idle' });
  const [undoKeySnapshot, setUndoKeySnapshot] = useState<string | null>(null);

  const cardRef = useRef<HTMLElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const modelRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const undoTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!hasKey) {
      setExpanded(true);
    }
  }, [hasKey]);

  useEffect(() => {
    if (focusSignal <= 0) return;
    setExpanded(true);
    window.requestAnimationFrame(() => {
      cardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      window.setTimeout(() => {
        inputRef.current?.focus();
      }, 220);
    });
  }, [focusSignal]);

  useEffect(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setTestState({ status: 'idle' });
  }, [apiKey, model]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      if (undoTimerRef.current !== null) {
        window.clearTimeout(undoTimerRef.current);
      }
    };
  }, []);

  const selectedEffort =
    AI_EFFORT_LEVELS.find((item) => item.id === effort) ?? AI_EFFORT_LEVELS[1];

  const trimmedKey = apiKey.trim();
  const hasKeyFormatHint =
    !usesBank && trimmedKey.length > 0 && (/\s/.test(trimmedKey) || trimmedKey.length < 20);

  const handleTestKey = async () => {
    if (!trimmedKey || testState.status === 'testing') return;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setTestState({ status: 'testing' });
    const res = await testGeminiApiKey(trimmedKey, model, controller.signal);

    if (controller.signal.aborted) return;

    if (res.ok) {
      setTestState({ status: 'ok', message: res.message });
    } else {
      setTestState({ status: 'error', message: res.message });
    }
  };

  const handleClearWithUndo = () => {
    if (!trimmedKey || !onClearApiKey) return;
    setUndoKeySnapshot(apiKey);
    onClearApiKey();
    if (undoTimerRef.current !== null) {
      window.clearTimeout(undoTimerRef.current);
    }
    undoTimerRef.current = window.setTimeout(() => {
      setUndoKeySnapshot(null);
    }, 6500);
  };

  const handleUndoClear = () => {
    if (!undoKeySnapshot) return;
    onApiKeyChange(undoKeySnapshot);
    setUndoKeySnapshot(null);
    if (undoTimerRef.current !== null) {
      window.clearTimeout(undoTimerRef.current);
    }
  };

  const handleQuickAddSubmit = () => {
    if (!onQuickAddApiKey || !quickKeyDraft.trim()) return;
    setQuickAddError(null);
    const res = onQuickAddApiKey(quickKeyDraft.trim());
    if (res.ok) {
      setQuickKeyDraft('');
      setShowKey(false);
    } else {
      setQuickAddError(res.error ?? 'Format API Key tidak valid.');
    }
  };

  const handleModelKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, idx: number) => {
    let nextIdx: number | null = null;
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
      nextIdx = (idx + 1) % AI_MODELS.length;
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
      nextIdx = (idx - 1 + AI_MODELS.length) % AI_MODELS.length;
    }
    if (nextIdx !== null) {
      e.preventDefault();
      onModelChange(AI_MODELS[nextIdx].id);
      modelRefs.current[nextIdx]?.focus();
    }
  };

  const strategyShort = apiBankSummary
    ? getRoutingStrategyMeta(apiBankSummary.strategy).shortLabel
    : null;

  return (
    <section
      ref={cardRef}
      aria-labelledby="ai-engine-heading"
      className={`surface-section relative overflow-hidden transition-colors ${
        !hasKey
          ? isVaultLocked
            ? 'sm:ring-1 sm:ring-indigo-400/50 dark:sm:ring-indigo-500/40'
            : 'sm:ring-1 sm:ring-amber-400/50 dark:sm:ring-amber-500/35'
          : ''
      }`}
    >
      {/* Compact Header */}
      <div className="flex items-center justify-between gap-2.5">
        <div className="flex min-w-0 items-center gap-3">
          <div
            className={`relative flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl ${
              isVaultLocked
                ? 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400'
                : hasKey
                  ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400'
                  : 'bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400'
            }`}
          >
            {isVaultLocked ? <Lock className="h-4.5 w-4.5" /> : <Cpu className="h-4.5 w-4.5" />}
            <span
              aria-hidden="true"
              className={`absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full ring-2 ring-white sm:ring-[var(--bg-surface)] dark:ring-zinc-900 ${
                isVaultLocked
                  ? 'bg-indigo-500'
                  : hasKey
                    ? 'bg-emerald-500'
                    : 'bg-amber-500 animate-pulse'
              }`}
            />
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <h2
                id="ai-engine-heading"
                className="font-display text-sm font-bold text-zinc-950 dark:text-zinc-50"
              >
                Mesin AI & Kredensial
              </h2>
              {isVaultLocked ? (
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
                  Brankas Terkunci
                </span>
              ) : hasKey ? (
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                  {usesBank && apiBankSummary
                    ? `${apiBankSummary.readyKeys}/${apiBankSummary.totalKeys} Key Siap`
                    : 'Siap'}
                </span>
              ) : (
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">
                  {usesBank && apiBankSummary && apiBankSummary.totalKeys > 0
                    ? 'Perlu Perhatian'
                    : 'Perlu API Key'}
                </span>
              )}
            </div>
            <p className="truncate font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
              {getModelLabel(model)} · Effort {getEffortLabel(effort)}
            </p>
          </div>
        </div>

        <motion.button
          whileTap={{ scale: 0.96 }}
          transition={SPRING_SNAPPY}
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          aria-expanded={expanded}
          aria-controls="ai-engine-panel"
          className="surface-control inline-flex min-h-[36px] shrink-0 items-center gap-1 whitespace-nowrap rounded-xl px-3 py-1.5 text-xs font-semibold text-zinc-700 transition-colors hover:bg-zinc-200/75 hover:text-indigo-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:text-zinc-200 dark:hover:bg-zinc-800 dark:hover:text-indigo-300"
        >
          <span>{expanded ? 'Ringkas' : 'Atur'}</span>
          <ChevronDown
            className={`h-3.5 w-3.5 transition-transform duration-200 ${
              expanded ? 'rotate-180' : ''
            }`}
          />
        </motion.button>
      </div>

      {/* Expandable Controls */}
      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            id="ai-engine-panel"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            <div className="mt-4 space-y-4 border-t border-zinc-200/70 pt-4 dark:border-zinc-800/90">
              {/* BANK API KEY SUMMARY POD (Integrated Mode) */}
              {usesBank && apiBankSummary && onOpenApiBank ? (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                      <KeyRound className="h-3.5 w-3.5 text-indigo-500" />
                      <span>Bank API Key</span>
                    </span>

                    <a
                      href="https://aistudio.google.com/apikey"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="surface-control inline-flex min-h-[28px] shrink-0 items-center gap-1 whitespace-nowrap rounded-lg px-2.5 py-1 text-[11px] font-semibold text-zinc-600 transition-colors hover:text-indigo-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:text-zinc-300 dark:hover:text-indigo-400"
                    >
                      <span>Buat Key</span>
                      <ExternalLink className="h-3 w-3 shrink-0" />
                    </a>
                  </div>

                  {/* Pool Status Card */}
                  <div className="surface-control rounded-2xl p-3.5">
                    {isVaultLocked ? (
                      <div className="space-y-2.5">
                        <div className="flex items-start gap-2.5">
                          <Lock className="mt-0.5 h-4 w-4 shrink-0 text-indigo-500" />
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                              Brankas Terkunci ({apiBankSummary.totalKeys} Key Terenkripsi)
                            </p>
                            <p className="mt-0.5 text-[11px] leading-relaxed text-zinc-500 dark:text-zinc-400">
                              Masukkan Master Passphrase di halaman Bank API Key untuk mengaktifkan mesin AI.
                            </p>
                          </div>
                        </div>
                        <motion.button
                          whileTap={{ scale: 0.97 }}
                          transition={SPRING_SNAPPY}
                          type="button"
                          onClick={() => onOpenApiBank('keys')}
                          onMouseEnter={onPreloadApiBank}
                          onFocus={onPreloadApiBank}
                          className="cta-shimmer flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white transition-colors hover:bg-indigo-500"
                        >
                          <Lock className="h-3.5 w-3.5" />
                          <span>Buka Brankas</span>
                        </motion.button>
                      </div>
                    ) : apiBankSummary.totalKeys === 0 ? (
                      <div className="space-y-3">
                        <p className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-300">
                          Tempel cepat API Key pertama Anda atau buka tampilan khusus <strong>Bank API Key</strong> untuk impor massal & optimasi multi-key.
                        </p>

                        {onQuickAddApiKey && (
                          <div className="space-y-2">
                            <div className="flex items-stretch gap-1.5">
                              <div className="relative flex-1">
                                <input
                                  ref={inputRef}
                                  id="gemini-api-key"
                                  type={showKey ? 'text' : 'password'}
                                  value={quickKeyDraft}
                                  onChange={(e) => {
                                    setQuickKeyDraft(e.target.value);
                                    setQuickAddError(null);
                                  }}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter' && quickKeyDraft.trim()) {
                                      e.preventDefault();
                                      handleQuickAddSubmit();
                                    }
                                  }}
                                  placeholder="Tempel cepat AQ... atau AIzaSy..."
                                  autoComplete="off"
                                  spellCheck={false}
                                  className="h-10 w-full rounded-xl bg-[var(--bg-surface)] pl-3 pr-9 font-mono text-xs text-zinc-950 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/35 dark:text-zinc-100"
                                />
                                <button
                                  type="button"
                                  onClick={() => setShowKey((p) => !p)}
                                  aria-label={showKey ? 'Sembunyikan API Key' : 'Tampilkan API Key'}
                                  className="absolute right-1 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
                                >
                                  {showKey ? (
                                    <EyeOff className="h-3.5 w-3.5" />
                                  ) : (
                                    <Eye className="h-3.5 w-3.5" />
                                  )}
                                </button>
                              </div>
                              <motion.button
                                whileTap={{ scale: 0.96 }}
                                transition={SPRING_SNAPPY}
                                type="button"
                                disabled={!quickKeyDraft.trim()}
                                onClick={handleQuickAddSubmit}
                                className="inline-flex h-10 shrink-0 items-center gap-1 rounded-xl bg-zinc-950 px-3 text-xs font-semibold text-white transition-colors hover:bg-zinc-800 disabled:opacity-40 dark:bg-white dark:text-zinc-950"
                              >
                                <Plus className="h-3.5 w-3.5" />
                                <span>Simpan</span>
                              </motion.button>
                            </div>
                            {quickAddError && (
                              <p className="text-[11px] font-medium text-rose-600 dark:text-rose-400">
                                {quickAddError}
                              </p>
                            )}
                          </div>
                        )}

                        <motion.button
                          whileTap={{ scale: 0.97 }}
                          transition={SPRING_SNAPPY}
                          type="button"
                          onClick={() => onOpenApiBank('keys')}
                          onMouseEnter={onPreloadApiBank}
                          onFocus={onPreloadApiBank}
                          className="flex min-h-[38px] w-full items-center justify-between gap-2 rounded-xl bg-indigo-50 px-3.5 py-2 text-xs font-bold text-indigo-700 transition-colors hover:bg-indigo-100 dark:bg-indigo-500/15 dark:text-indigo-300 dark:hover:bg-indigo-500/25"
                        >
                          <span className="flex items-center gap-1.5">
                            <Sparkles className="h-3.5 w-3.5" />
                            <span>Buka Bank API Key (Impor Banyak & Optimasi)</span>
                          </span>
                          <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                        </motion.button>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="truncate text-xs font-bold text-zinc-900 dark:text-zinc-100">
                              {apiBankSummary.nextCandidateLabel
                                ? `Aktif Berikutnya: ${apiBankSummary.nextCandidateLabel}`
                                : 'Tidak ada key siap saat ini'}
                            </p>
                            <p className="mt-0.5 truncate font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                              {apiBankSummary.nextCandidateMasked
                                ? `${apiBankSummary.nextCandidateMasked} · ${strategyShort}`
                                : `${apiBankSummary.cooldownKeys} cooldown · ${apiBankSummary.invalidKeys} bermasalah`}
                            </p>
                          </div>
                          <span className="shrink-0 rounded-lg bg-[var(--bg-surface)] px-2 py-1 font-mono text-[10px] font-semibold text-zinc-600 dark:text-zinc-300">
                            {apiBankSummary.autoFailover ? 'Auto-Failover' : 'Manual'}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          <motion.button
                            whileTap={{ scale: 0.97 }}
                            transition={SPRING_SNAPPY}
                            type="button"
                            onClick={() => onOpenApiBank('keys')}
                            onMouseEnter={onPreloadApiBank}
                            onFocus={onPreloadApiBank}
                            className="inline-flex min-h-[36px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-zinc-950 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200"
                          >
                            <KeyRound className="h-3.5 w-3.5" />
                            <span>Buka Bank API Key</span>
                            <ArrowRight className="h-3.5 w-3.5" />
                          </motion.button>

                          <button
                            type="button"
                            onClick={() => onOpenApiBank('strategy')}
                            onMouseEnter={onPreloadApiBank}
                            className="inline-flex min-h-[36px] items-center justify-center rounded-xl bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-zinc-600 transition-colors hover:text-indigo-600 dark:text-zinc-300 dark:hover:text-indigo-300"
                          >
                            Optimasi
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-zinc-400 dark:text-zinc-500">
                    <span className="inline-flex items-center gap-1">
                      <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
                      <span>
                        {apiBankSummary.isEncrypted
                          ? 'Brankas AES-256-GCM aktif'
                          : apiBankSummary.persistToBrowser
                            ? 'Tersimpan lokal · Langsung ke Gemini'
                            : 'Mode sesi memori saja'}
                      </span>
                    </span>
                  </div>
                </div>
              ) : (
                /* LEGACY STANDALONE FALLBACK (preserves backwards compatibility for isolated tests) */
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label
                      htmlFor="gemini-api-key"
                      className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400"
                    >
                      <KeyRound className="h-3.5 w-3.5 text-indigo-500" />
                      <span>Gemini API Key</span>
                    </label>

                    <div className="flex items-center gap-2">
                      {hasKey && onClearApiKey && (
                        <button
                          type="button"
                          onClick={handleClearWithUndo}
                          className="inline-flex min-h-[28px] shrink-0 items-center gap-1 whitespace-nowrap rounded-lg px-2 py-1 text-[11px] font-medium text-zinc-500 transition-colors hover:bg-rose-50 hover:text-rose-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 dark:text-zinc-400 dark:hover:bg-rose-500/10 dark:hover:text-rose-400"
                        >
                          <Trash2 className="h-3 w-3" />
                          <span>Hapus</span>
                        </button>
                      )}

                      <a
                        href="https://aistudio.google.com/apikey"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="surface-control inline-flex min-h-[28px] shrink-0 items-center gap-1 whitespace-nowrap rounded-lg px-2.5 py-1 text-[11px] font-semibold text-zinc-600 transition-colors hover:text-indigo-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:text-zinc-300 dark:hover:text-indigo-400"
                      >
                        <span>Buat Key</span>
                        <ExternalLink className="h-3 w-3 shrink-0" />
                      </a>
                    </div>
                  </div>

                  <div className="flex items-stretch gap-2">
                    <div className="relative flex-1">
                      <input
                        ref={inputRef}
                        id="gemini-api-key"
                        type={showKey ? 'text' : 'password'}
                        value={apiKey}
                        onChange={(e) => {
                          setUndoKeySnapshot(null);
                          onApiKeyChange(e.target.value);
                        }}
                        placeholder="AQ... atau AIzaSy..."
                        autoComplete="off"
                        spellCheck={false}
                        className="surface-control h-[42px] w-full rounded-xl pl-3.5 pr-11 font-mono text-xs text-zinc-950 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/35 sm:text-sm dark:text-zinc-100"
                      />
                      <motion.button
                        whileTap={{ scale: 0.9 }}
                        transition={SPRING_SNAPPY}
                        type="button"
                        onClick={() => setShowKey((prev) => !prev)}
                        aria-label={showKey ? 'Sembunyikan API Key' : 'Tampilkan API Key'}
                        className="absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-zinc-200/70 hover:text-zinc-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
                      >
                        {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </motion.button>
                    </div>

                    <motion.button
                      whileTap={{ scale: 0.96 }}
                      transition={SPRING_SNAPPY}
                      type="button"
                      disabled={!hasKey || testState.status === 'testing'}
                      onClick={handleTestKey}
                      className="surface-control inline-flex h-[42px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 text-xs font-semibold text-zinc-700 transition-colors hover:bg-indigo-50 hover:text-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:cursor-not-allowed disabled:opacity-40 dark:text-zinc-200 dark:hover:bg-indigo-500/15 dark:hover:text-indigo-300"
                    >
                      {testState.status === 'testing' ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin text-indigo-500" />
                      ) : (
                        <PlugZap className="h-3.5 w-3.5 text-indigo-500" />
                      )}
                      <span>Uji Key</span>
                    </motion.button>
                  </div>

                  <AnimatePresence initial={false}>
                    {undoKeySnapshot && !hasKey && (
                      <motion.div
                        key="undo-api-key"
                        role="status"
                        aria-live="polite"
                        initial={{ opacity: 0, y: -6, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -6, scale: 0.98 }}
                        transition={SPRING_SNAPPY}
                        className="surface-control relative flex items-center justify-between gap-2 overflow-hidden rounded-xl px-3 py-2 text-xs text-zinc-600 dark:text-zinc-300"
                      >
                        <span>API Key telah dihapus.</span>
                        <button
                          type="button"
                          onClick={handleUndoClear}
                          className="inline-flex items-center gap-1 font-semibold text-indigo-600 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:text-indigo-400"
                        >
                          <RotateCcw className="h-3 w-3" />
                          <span>Urungkan</span>
                        </button>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {hasKeyFormatHint && testState.status === 'idle' && (
                    <p className="flex items-center gap-1.5 text-[11px] text-amber-600 dark:text-amber-400">
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                      <span>Pastikan API Key utuh tanpa spasi berlebih, lalu klik &ldquo;Uji Key&rdquo;.</span>
                    </p>
                  )}

                  <AnimatePresence mode="wait" initial={false}>
                    {testState.status === 'ok' && (
                      <motion.div
                        key="test-ok"
                        role="status"
                        aria-live="polite"
                        initial={{ opacity: 0, y: -4, scale: 0.97 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -4 }}
                        transition={SPRING_SNAPPY}
                        className="flex items-start gap-2 rounded-xl bg-emerald-50/85 px-3 py-2 text-xs text-emerald-800 dark:bg-emerald-500/12 dark:text-emerald-300"
                      >
                        <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-white">
                          <AnimatedCheckSvg className="h-2.5 w-2.5" strokeWidth={3} />
                        </span>
                        <span>{testState.message}</span>
                      </motion.div>
                    )}
                    {testState.status === 'error' && (
                      <motion.div
                        key="test-error"
                        role="alert"
                        aria-live="assertive"
                        initial={{ opacity: 0, y: -4 }}
                        animate={{ ...ERROR_SHAKE_ANIMATE, opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        className="flex items-start gap-2 rounded-xl bg-rose-50/85 px-3 py-2 text-xs text-rose-700 dark:bg-rose-500/12 dark:text-rose-300"
                      >
                        <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-500" />
                        <span>{testState.message}</span>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {onRememberKeyChange && (
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                      <label className="inline-flex min-h-[32px] cursor-pointer items-center gap-2 rounded-lg text-xs text-zinc-600 dark:text-zinc-400">
                        <input
                          type="checkbox"
                          checked={rememberKey}
                          onChange={(e) => onRememberKeyChange(e.target.checked)}
                          className="h-4 w-4 rounded border-zinc-300 accent-indigo-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                        />
                        <span>Simpan lokal di browser</span>
                      </label>
                      <span
                        title="API Key dikirim langsung dari browser ke Google Gemini API. Hindari menyimpan di perangkat publik."
                        className="inline-flex items-center gap-1 text-[11px] text-zinc-400 dark:text-zinc-500"
                      >
                        <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
                        <span>Langsung · Hindari perangkat publik</span>
                      </span>
                    </div>
                  )}
                </div>
              )}

              {/* Model Selector */}
              <div className="space-y-2 border-t border-zinc-200/70 pt-3.5 dark:border-zinc-800/90">
                <h3
                  id="ai-model-heading"
                  className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400"
                >
                  Model AI
                </h3>
                <div
                  role="radiogroup"
                  aria-labelledby="ai-model-heading"
                  className="grid grid-cols-1 gap-2"
                >
                  {AI_MODELS.map((item, idx) => {
                    const selected = model === item.id;
                    return (
                      <motion.button
                        key={item.id}
                        ref={(el) => {
                          modelRefs.current[idx] = el;
                        }}
                        whileHover={{ scale: 1.008 }}
                        whileTap={{ scale: 0.985 }}
                        transition={SPRING_SNAPPY}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        aria-labelledby={`ai-model-${item.id}-label`}
                        aria-describedby={`ai-model-${item.id}-desc`}
                        tabIndex={selected ? 0 : -1}
                        onClick={() => onModelChange(item.id)}
                        onKeyDown={(e) => handleModelKeyDown(e, idx)}
                        className={`flex items-start justify-between gap-3 rounded-2xl p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                          selected
                            ? 'bg-indigo-50/90 ring-1 ring-indigo-500/40 dark:bg-indigo-500/15 dark:ring-indigo-400/40'
                            : 'surface-control hover:bg-zinc-200/65 dark:hover:bg-zinc-800'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span
                              id={`ai-model-${item.id}-label`}
                              className="font-display text-sm font-bold text-zinc-950 dark:text-zinc-50"
                            >
                              {item.label}
                            </span>
                            {item.badge && (
                              <span className="rounded-md bg-zinc-900 px-1.5 py-0.5 text-[10px] font-semibold text-white dark:bg-zinc-100 dark:text-zinc-950">
                                {item.badge}
                              </span>
                            )}
                          </div>
                          <p
                            id={`ai-model-${item.id}-desc`}
                            className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400"
                          >
                            {item.tagline}
                          </p>
                        </div>
                        <span
                          aria-hidden="true"
                          className={`mt-1 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full border-2 transition-colors ${
                            selected
                              ? 'border-indigo-600 bg-indigo-600 dark:border-indigo-400 dark:bg-indigo-400'
                              : 'border-zinc-300 dark:border-zinc-600'
                          }`}
                        >
                          <AnimatePresence>
                            {selected && (
                              <motion.span
                                initial={{ scale: 0 }}
                                animate={{ scale: 1 }}
                                exit={{ scale: 0 }}
                                transition={SPRING_BOUNCY}
                                className="h-1.5 w-1.5 rounded-full bg-white dark:bg-zinc-950"
                              />
                            )}
                          </AnimatePresence>
                        </span>
                      </motion.button>
                    );
                  })}
                </div>
              </div>

              {/* Effort AI Selector */}
              <div className="space-y-2 border-t border-zinc-200/70 pt-3.5 dark:border-zinc-800/90">
                <div className="flex items-center justify-between">
                  <h3
                    id="ai-effort-heading"
                    className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400"
                  >
                    Effort AI
                  </h3>
                  <span className="font-mono text-[11px] font-semibold text-indigo-600 dark:text-indigo-400">
                    {selectedEffort.label}
                  </span>
                </div>

                <SegmentedControl
                  options={AI_EFFORT_LEVELS.map((e) => ({ value: e.id, label: e.label }))}
                  value={effort}
                  onChange={onEffortChange}
                  layoutId="ai-effort-pill"
                  size="sm"
                  fullWidth
                  ariaLabelledBy="ai-effort-heading"
                />
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  {selectedEffort.description}
                </p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
