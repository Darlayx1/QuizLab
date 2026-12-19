import { Cpu, Eye, EyeOff, KeyRound, ShieldCheck, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { AI_EFFORT_LEVELS, AI_MODELS } from '../../constants/models';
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

  const selectedEffort =
    AI_EFFORT_LEVELS.find((item) => item.id === effort) ?? AI_EFFORT_LEVELS[1];

  return (
    <div className="rounded-2xl border border-zinc-200/90 bg-white p-4 sm:p-5 dark:border-zinc-800/90 dark:bg-zinc-900/75">
      <div className="mb-4 flex items-center gap-2.5">
        <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400">
          <Cpu className="h-4 w-4" />
        </div>
        <div>
          <h3 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
            Mesin AI & Kredensial
          </h3>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Terhubung langsung ke Google Gemini API
          </p>
        </div>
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

        <div className="relative">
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
            className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-zinc-400 transition-colors hover:text-zinc-700 dark:hover:text-zinc-200"
          >
            {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-zinc-600 dark:text-zinc-400">
            <input
              type="checkbox"
              checked={rememberKey}
              onChange={(e) => onRememberKeyChange(e.target.checked)}
              className="h-3.5 w-3.5 rounded border-zinc-300 accent-indigo-600"
            />
            <span>Simpan lokal di browser ini</span>
          </label>
          <span className="inline-flex items-center gap-1 text-[11px] text-zinc-400 dark:text-zinc-500">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
            Tanpa server perantara
          </span>
        </div>
      </div>

      {/* Model Selector */}
      <div className="mt-5 space-y-2 border-t border-zinc-100 pt-4 dark:border-zinc-800">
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
                  {selected && <span className="h-1.5 w-1.5 rounded-full bg-white dark:bg-zinc-950" />}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Effort AI Selector */}
      <div className="mt-5 space-y-2 border-t border-zinc-100 pt-4 dark:border-zinc-800">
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
