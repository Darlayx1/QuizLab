import {
  CheckCircle2,
  Cpu,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  PlugZap,
  ShieldCheck,
  Trash2,
  XCircle,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { AI_EFFORT_LEVELS, AI_MODELS } from '../../constants/models';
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
}: ApiSettingsCardProps) {
  const [showKey, setShowKey] = useState(false);
  const [testState, setTestState] = useState<TestState>({ status: 'idle' });

  // Reset test status whenever key or model changes
  useEffect(() => {
    setTestState({ status: 'idle' });
  }, [apiKey, model]);

  const selectedEffort =
    AI_EFFORT_LEVELS.find((item) => item.id === effort) ?? AI_EFFORT_LEVELS[1];

  const handleTestKey = async () => {
    if (!apiKey.trim() || testState.status === 'testing') return;
    setTestState({ status: 'testing' });
    const res = await testGeminiApiKey(apiKey, model);
    if (res.ok) {
      setTestState({ status: 'ok', message: res.message });
    } else {
      setTestState({ status: 'error', message: res.message });
    }
  };

  return (
    <div className="rounded-3xl border border-zinc-200/90 bg-white p-4 shadow-[0_6px_26px_rgba(9,9,11,0.03)] sm:p-5 dark:border-zinc-800/90 dark:bg-zinc-900/80 dark:shadow-none">
      <div className="mb-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400">
            <Cpu className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
              Mesin AI & Kredensial
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Langsung ke Google Gemini API
            </p>
          </div>
        </div>

        <a
          href="https://aistudio.google.com/apikey"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 rounded-lg border border-zinc-200/80 bg-zinc-50 px-2 py-1 text-[11px] font-medium text-zinc-600 transition-colors hover:border-indigo-300 hover:text-indigo-600 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400 dark:hover:text-indigo-400"
        >
          <span>Buat Key</span>
          <ExternalLink className="h-3 w-3" />
        </a>
      </div>

      {/* API Key Input */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label
            htmlFor="gemini-api-key"
            className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400"
          >
            <KeyRound className="h-3.5 w-3.5" />
            <span>Gemini API Key</span>
          </label>
          {apiKey.trim().length > 0 && (
            <button
              type="button"
              onClick={onClearApiKey}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-zinc-400 transition-colors hover:text-rose-500"
            >
              <Trash2 className="h-3 w-3" />
              Hapus
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <input
              id="gemini-api-key"
              type={showKey ? 'text' : 'password'}
              value={apiKey}
              onChange={(e) => onApiKeyChange(e.target.value)}
              placeholder="AIzaSy..."
              autoComplete="off"
              spellCheck={false}
              className="w-full rounded-xl border border-zinc-200 bg-zinc-50/70 py-2.5 pl-3.5 pr-10 font-mono text-xs text-zinc-950 placeholder:text-zinc-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10 sm:text-sm dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
            />
            <button
              type="button"
              onClick={() => setShowKey((prev) => !prev)}
              aria-label={showKey ? 'Sembunyikan API Key' : 'Tampilkan API Key'}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-zinc-400 transition-colors hover:text-zinc-700 dark:hover:text-zinc-200"
            >
              {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>

          <button
            type="button"
            disabled={!apiKey.trim() || testState.status === 'testing'}
            onClick={handleTestKey}
            className="inline-flex h-[42px] shrink-0 items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 text-xs font-semibold text-zinc-700 transition-all hover:border-indigo-300 hover:bg-indigo-50/50 hover:text-indigo-700 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200 dark:hover:border-indigo-500/40 dark:hover:text-indigo-300"
          >
            {testState.status === 'testing' ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin text-indigo-500" />
            ) : (
              <PlugZap className="h-3.5 w-3.5 text-indigo-500" />
            )}
            <span>Uji Key</span>
          </button>
        </div>

        {/* Live API Test Result */}
        {testState.status === 'ok' && (
          <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-xs text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300">
            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
            <span>{testState.message}</span>
          </div>
        )}
        {testState.status === 'error' && (
          <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50/70 px-3 py-2 text-xs text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
            <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-500" />
            <span>{testState.message}</span>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-zinc-600 dark:text-zinc-400">
            <input
              type="checkbox"
              checked={rememberKey}
              onChange={(e) => onRememberKeyChange(e.target.checked)}
              className="h-3.5 w-3.5 rounded border-zinc-300 accent-indigo-600"
            />
            <span>Simpan lokal di browser</span>
          </label>
          <span className="inline-flex items-center gap-1 text-[11px] text-zinc-400 dark:text-zinc-500">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
            Tanpa server perantara
          </span>
        </div>
      </div>

      {/* Model Selector */}
      <div className="mt-4 space-y-2 border-t border-zinc-100 pt-4 dark:border-zinc-800">
        <span className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
          Model AI
        </span>
        <div className="grid grid-cols-1 gap-2">
          {AI_MODELS.map((item) => {
            const selected = model === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onModelChange(item.id)}
                className={`flex items-start justify-between gap-3 rounded-xl border p-3 text-left transition-all ${
                  selected
                    ? 'border-indigo-500 bg-indigo-50/50 ring-2 ring-indigo-500/15 dark:border-indigo-400 dark:bg-indigo-500/10'
                    : 'border-zinc-200/90 bg-white hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-950/60 dark:hover:border-zinc-700'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
                      {item.label}
                    </span>
                    {item.badge && (
                      <span className="rounded-md bg-zinc-900 px-1.5 py-0.5 text-[10px] font-semibold text-white dark:bg-zinc-100 dark:text-zinc-950">
                        {item.badge}
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">{item.tagline}</p>
                </div>
                <span
                  className={`mt-1 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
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
      <div className="mt-4 space-y-2 border-t border-zinc-100 pt-4 dark:border-zinc-800">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            Effort AI
          </span>
          <span className="font-mono text-[11px] font-medium text-indigo-600 dark:text-indigo-400">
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
        />
        <p className="text-xs text-zinc-500 dark:text-zinc-400">{selectedEffort.description}</p>
      </div>
    </div>
  );
}
