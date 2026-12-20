import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  Cpu,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  PlugZap,
  RotateCcw,
  ShieldCheck,
  Trash2,
  XCircle,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { AI_EFFORT_LEVELS, AI_MODELS, getEffortLabel, getModelLabel } from '../../constants/models';
import { testGeminiApiKey } from '../../services/geminiClient';
import type { AIEffortLevel, AIModelId } from '../../types/quiz';
import { SegmentedControl } from '../ui/SegmentedControl';

interface ApiSettingsCardProps {
  apiKey: string;
  onApiKeyChange: (key: string) => void;
  onClearApiKey: () => void;
  rememberKey: boolean;
  onRememberKeyChange: (remember: boolean) => void;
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
  rememberKey,
  onRememberKeyChange,
  model,
  onModelChange,
  effort,
  onEffortChange,
  focusSignal = 0,
}: ApiSettingsCardProps) {
  const hasKey = apiKey.trim().length > 0;
  const [expanded, setExpanded] = useState<boolean>(() => !hasKey);
  const [showKey, setShowKey] = useState(false);
  const [testState, setTestState] = useState<TestState>({ status: 'idle' });
  const [undoKeySnapshot, setUndoKeySnapshot] = useState<string | null>(null);

  const cardRef = useRef<HTMLElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const modelRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const undoTimerRef = useRef<number | null>(null);

  // Auto-expand if API key becomes empty
  useEffect(() => {
    if (!hasKey) {
      setExpanded(true);
    }
  }, [hasKey]);

  // Respond to parent shortcut request (e.g., mobile "Isi API Key" button)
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

  // Cancel any in-flight API key test and reset state whenever key or model changes
  useEffect(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setTestState({ status: 'idle' });
  }, [apiKey, model]);

  // Clean up timers and abort controllers on unmount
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
    trimmedKey.length > 0 && (/\s/.test(trimmedKey) || trimmedKey.length < 20);

  const handleTestKey = async () => {
    if (!trimmedKey || testState.status === 'testing') return;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setTestState({ status: 'testing' });
    const res = await testGeminiApiKey(trimmedKey, model, controller.signal);

    // Ignore stale response if aborted
    if (controller.signal.aborted) return;

    if (res.ok) {
      setTestState({ status: 'ok', message: res.message });
    } else {
      setTestState({ status: 'error', message: res.message });
    }
  };

  const handleClearWithUndo = () => {
    if (!trimmedKey) return;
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

  return (
    <section
      ref={cardRef}
      aria-labelledby="ai-engine-heading"
      className={`tactile-card relative overflow-hidden transition-colors ${
        !hasKey
          ? 'ring-2 ring-amber-400/50 dark:ring-amber-500/35'
          : ''
      }`}
    >
      {/* Compact Always-Visible Header / Collapsible Status Pod */}
      <div className="flex items-center justify-between gap-2.5 p-4 sm:px-5 sm:py-4">
        <div className="flex min-w-0 items-center gap-3">
          <div
            className={`relative flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl ${
              hasKey
                ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400'
                : 'bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400'
            }`}
          >
            <Cpu className="h-4.5 w-4.5" />
            <span
              aria-hidden="true"
              className={`absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full ring-2 ring-white dark:ring-zinc-900 ${
                hasKey ? 'bg-emerald-500' : 'bg-amber-500 animate-pulse'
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
              {hasKey ? (
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                  Siap
                </span>
              ) : (
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">
                  Perlu API Key
                </span>
              )}
            </div>
            <p className="truncate font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
              {getModelLabel(model)} · Effort {getEffortLabel(effort)}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          aria-expanded={expanded}
          aria-controls="ai-engine-panel"
          className="tactile-key inline-flex min-h-[36px] shrink-0 items-center gap-1 whitespace-nowrap rounded-xl border border-zinc-200 border-b-zinc-300 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-700 hover:border-indigo-300 hover:text-indigo-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-1 dark:border-zinc-700 dark:border-b-zinc-950 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:border-indigo-500/50 dark:hover:text-indigo-300 dark:focus-visible:ring-offset-zinc-900"
        >
          <span>{expanded ? 'Ringkas' : 'Atur'}</span>
          <ChevronDown
            className={`h-3.5 w-3.5 transition-transform duration-200 ${
              expanded ? 'rotate-180' : ''
            }`}
          />
        </button>
      </div>

      {/* Expandable Engine & Credential Controls */}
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
            <div className="space-y-4 border-t border-zinc-100 px-4 pb-4 pt-4 sm:px-5 sm:pb-5 dark:border-zinc-800/90">
              {/* API Key Input */}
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
                    {hasKey && (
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
                      className="inline-flex min-h-[28px] shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-zinc-200/90 bg-zinc-50 px-2.5 py-1 text-[11px] font-semibold text-zinc-600 transition-colors hover:border-indigo-300 hover:text-indigo-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:border-indigo-500/40 dark:hover:text-indigo-400"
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
                      placeholder="AIzaSy..."
                      autoComplete="off"
                      spellCheck={false}
                      className="h-[42px] w-full rounded-xl border border-zinc-200 bg-zinc-50/75 pl-3.5 pr-11 font-mono text-xs text-zinc-950 placeholder:text-zinc-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/12 sm:text-sm dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
                    />
                    <button
                      type="button"
                      onClick={() => setShowKey((prev) => !prev)}
                      aria-label={showKey ? 'Sembunyikan API Key' : 'Tampilkan API Key'}
                      className="absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
                    >
                      {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={!hasKey || testState.status === 'testing'}
                    onClick={handleTestKey}
                    className="tactile-key inline-flex h-[42px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-zinc-200 border-b-zinc-300 bg-white px-3 text-xs font-semibold text-zinc-700 hover:border-indigo-300 hover:bg-indigo-50/50 hover:text-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-40 dark:border-zinc-700 dark:border-b-zinc-950 dark:bg-zinc-950 dark:text-zinc-200 dark:hover:border-indigo-500/40 dark:hover:text-indigo-300 dark:focus-visible:ring-offset-zinc-900"
                  >
                    {testState.status === 'testing' ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-indigo-500" />
                    ) : (
                      <PlugZap className="h-3.5 w-3.5 text-indigo-500" />
                    )}
                    <span>Uji Key</span>
                  </button>
                </div>

                {/* Inline Undo Bar after accidental clear */}
                {undoKeySnapshot && !hasKey && (
                  <div
                    role="status"
                    aria-live="polite"
                    className="flex items-center justify-between gap-2 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-600 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300"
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
                  </div>
                )}

                {/* Gentle Format Hint */}
                {hasKeyFormatHint && testState.status === 'idle' && (
                  <p className="flex items-center gap-1.5 text-[11px] text-amber-600 dark:text-amber-400">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                    <span>Pastikan API Key utuh tanpa spasi berlebih, lalu klik &ldquo;Uji Key&rdquo;.</span>
                  </p>
                )}

                {/* Live API Test Result */}
                {testState.status === 'ok' && (
                  <div
                    role="status"
                    aria-live="polite"
                    className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50/75 px-3 py-2 text-xs text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300"
                  >
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                    <span>{testState.message}</span>
                  </div>
                )}
                {testState.status === 'error' && (
                  <div
                    role="alert"
                    aria-live="assertive"
                    className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50/75 px-3 py-2 text-xs text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
                  >
                    <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-500" />
                    <span>{testState.message}</span>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                  <label className="inline-flex min-h-[32px] cursor-pointer items-center gap-2 rounded-lg text-xs text-zinc-600 dark:text-zinc-400">
                    <input
                      type="checkbox"
                      checked={rememberKey}
                      onChange={(e) => onRememberKeyChange(e.target.checked)}
                      className="h-4 w-4 rounded border-zinc-300 accent-indigo-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-1"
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
              </div>

              {/* Model Selector */}
              <div className="space-y-2 border-t border-zinc-100 pt-3.5 dark:border-zinc-800/90">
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
                      <button
                        key={item.id}
                        ref={(el) => {
                          modelRefs.current[idx] = el;
                        }}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        aria-labelledby={`ai-model-${item.id}-label`}
                        aria-describedby={`ai-model-${item.id}-desc`}
                        tabIndex={selected ? 0 : -1}
                        onClick={() => onModelChange(item.id)}
                        onKeyDown={(e) => handleModelKeyDown(e, idx)}
                        className={`tactile-key flex items-start justify-between gap-3 rounded-2xl border p-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-1 dark:focus-visible:ring-offset-zinc-900 ${
                          selected
                            ? 'border-indigo-500 border-b-indigo-600 bg-indigo-50/55 ring-2 ring-indigo-500/15 dark:border-indigo-400 dark:border-b-indigo-500 dark:bg-indigo-500/12'
                            : 'border-zinc-200/90 border-b-zinc-300/80 bg-white hover:border-zinc-300 dark:border-zinc-800 dark:border-b-zinc-950 dark:bg-zinc-950/60 dark:hover:border-zinc-700'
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
                          className={`mt-1 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full border-2 ${
                            selected
                              ? 'border-indigo-600 bg-indigo-600 dark:border-indigo-400 dark:bg-indigo-400'
                              : 'border-zinc-300 dark:border-zinc-600'
                          }`}
                        >
                          {selected && (
                            <span className="h-1.5 w-1.5 rounded-full bg-white dark:bg-zinc-950" />
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Effort AI Selector */}
              <div className="space-y-2 border-t border-zinc-100 pt-3.5 dark:border-zinc-800/90">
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
