import { motion } from 'framer-motion';
import {
  CheckCircle2,
  Cpu,
  Gauge,
  GitBranch,
  Pin,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Zap,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { AI_MODELS } from '../../constants/models';
import { SPRING_SNAPPY } from '../../constants/motion';
import { maskApiKey } from '../../services/apiKeyCrypto';
import { getRoutingStrategyMeta, rankCandidateKeys } from '../../services/apiKeyRouter';
import type {
  ApiKeyBankSettings,
  ApiKeyEntry,
  ApiKeyRoutingStrategy,
} from '../../types/apiKeyBank';
import type { AIModelId } from '../../types/quiz';
import { SegmentedControl } from '../ui/SegmentedControl';

interface ApiBankStrategyPanelProps {
  entries: ApiKeyEntry[];
  settings: ApiKeyBankSettings;
  now: number;
  onUpdateSettings: (patch: Partial<ApiKeyBankSettings>) => void;
}

const STRATEGIES: Array<{
  id: ApiKeyRoutingStrategy;
  icon: typeof Sparkles;
  badge?: string;
}> = [
  { id: 'adaptive', icon: Sparkles, badge: 'Rekomendasi' },
  { id: 'round_robin', icon: RefreshCw },
  { id: 'priority', icon: GitBranch },
  { id: 'manual', icon: Pin },
];

export function ApiBankStrategyPanel({
  entries,
  settings,
  now,
  onUpdateSettings,
}: ApiBankStrategyPanelProps) {
  const [previewModel, setPreviewModel] = useState<AIModelId>('gemini-helium');

  const rankedPreview = useMemo(
    () =>
      rankCandidateKeys({
        entries,
        settings,
        model: previewModel,
        now,
      }),
    [entries, settings, previewModel, now]
  );

  return (
    <div className="space-y-5">
      {/* 1. Multi-Strategy Selection */}
      <section className="surface-section space-y-3.5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-sm font-bold text-zinc-950 sm:text-base dark:text-zinc-50">
              Metode Optimasi & Routing
            </h2>
            <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
              Pilih algoritma bagaimana QuizLab memilih API Key terbaik untuk setiap panggilan AI.
            </p>
          </div>
        </div>

        <div role="radiogroup" aria-label="Strategi routing API Key" className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {STRATEGIES.map((item) => {
            const meta = getRoutingStrategyMeta(item.id);
            const Icon = item.icon;
            const selected = settings.strategy === item.id;
            return (
              <motion.button
                key={item.id}
                whileTap={{ scale: 0.985 }}
                transition={SPRING_SNAPPY}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => onUpdateSettings({ strategy: item.id })}
                className={`flex items-start gap-3 rounded-2xl p-3.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                  selected
                    ? 'bg-indigo-50/90 ring-1 ring-indigo-500/45 dark:bg-indigo-500/15 dark:ring-indigo-400/45'
                    : 'surface-control hover:bg-zinc-200/60 dark:hover:bg-zinc-800'
                }`}
              >
                <div
                  className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                    selected
                      ? 'bg-indigo-600 text-white dark:bg-indigo-500'
                      : 'bg-zinc-200/75 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-display text-sm font-bold text-zinc-950 dark:text-zinc-50">
                      {meta.label}
                    </span>
                    {item.badge && (
                      <span className="rounded-md bg-zinc-950 px-1.5 py-0.5 text-[10px] font-semibold text-white dark:bg-white dark:text-zinc-950">
                        {item.badge}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
                    {meta.description}
                  </p>
                </div>
              </motion.button>
            );
          })}
        </div>

        {/* Manual Pin Target Selector */}
        {settings.strategy === 'manual' && entries.length > 0 && (
          <div className="surface-control rounded-2xl p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="manual-pin-select"
                className="text-xs font-semibold text-zinc-800 dark:text-zinc-200"
              >
                Key yang Di-pin
              </label>
              <select
                id="manual-pin-select"
                value={settings.pinnedKeyId ?? ''}
                onChange={(e) => onUpdateSettings({ pinnedKeyId: e.target.value || null })}
                className="h-9 rounded-xl bg-[var(--bg-surface)] px-3 text-xs font-semibold text-zinc-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/35 dark:text-zinc-100"
              >
                {entries.map((entry) => (
                  <option key={entry.id} value={entry.id}>
                    #{entry.priorityOrder + 1} · {entry.label} ({maskApiKey(entry.apiKey)})
                  </option>
                ))}
              </select>
            </div>
            <label className="mt-3 inline-flex cursor-pointer items-center gap-2 text-xs text-zinc-600 dark:text-zinc-300">
              <input
                type="checkbox"
                checked={settings.manualFallbackToHealthy}
                onChange={(e) =>
                  onUpdateSettings({ manualFallbackToHealthy: e.target.checked })
                }
                className="h-4 w-4 rounded accent-indigo-600"
              />
              <span>Fallback otomatis ke key sehat lain jika key yang di-pin terkena limit/error</span>
            </label>
          </div>
        )}
      </section>

      {/* 2. Failover & Guardrails */}
      <section className="surface-section space-y-4">
        <div className="flex items-center gap-2">
          <Zap className="h-4 w-4 text-indigo-500" />
          <h2 className="font-display text-sm font-bold text-zinc-950 sm:text-base dark:text-zinc-50">
            Resiliensi Auto-Failover & Batas Aman
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="surface-control flex cursor-pointer items-start justify-between gap-3 rounded-2xl p-3.5">
            <div>
              <span className="block text-xs font-bold text-zinc-900 dark:text-zinc-100">
                Auto-Failover & Circuit Breaker
              </span>
              <span className="mt-0.5 block text-[11px] leading-relaxed text-zinc-500 dark:text-zinc-400">
                Otomatis beralih ke key sehat berikutnya saat terjadi HTTP 429, 401/403, 404, atau 5xx.
              </span>
            </div>
            <input
              type="checkbox"
              checked={settings.autoFailover}
              onChange={(e) => onUpdateSettings({ autoFailover: e.target.checked })}
              className="mt-0.5 h-4.5 w-4.5 shrink-0 accent-indigo-600"
            />
          </label>

          <label className="surface-control flex cursor-pointer items-start justify-between gap-3 rounded-2xl p-3.5">
            <div>
              <span className="block text-xs font-bold text-zinc-900 dark:text-zinc-100">
                Patuhi Batas Aman Lokal (Soft Quota)
              </span>
              <span className="mt-0.5 block text-[11px] leading-relaxed text-zinc-500 dark:text-zinc-400">
                Menghindari key yang mencapai batas RPM/RPD lokal selama key sehat lain masih tersedia.
              </span>
            </div>
            <input
              type="checkbox"
              checked={settings.respectSoftLimits}
              onChange={(e) => onUpdateSettings({ respectSoftLimits: e.target.checked })}
              className="mt-0.5 h-4.5 w-4.5 shrink-0 accent-indigo-600"
            />
          </label>
        </div>

        <div className="surface-control flex flex-wrap items-center justify-between gap-3 rounded-2xl p-3.5">
          <div>
            <span className="block text-xs font-bold text-zinc-900 dark:text-zinc-100">
              Maksimal Percobaan Failover per Permintaan
            </span>
            <span className="mt-0.5 block text-[11px] text-zinc-500 dark:text-zinc-400">
              Jumlah maksimal kandidat key berbeda yang dicoba sebelum melaporkan error ke pengguna.
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={!settings.autoFailover || settings.maxFailoverAttempts <= 1}
              onClick={() =>
                onUpdateSettings({
                  maxFailoverAttempts: Math.max(1, settings.maxFailoverAttempts - 1),
                })
              }
              aria-label="Kurangi maksimal percobaan failover"
              className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--bg-surface)] font-mono text-sm font-bold text-zinc-700 disabled:opacity-40 dark:text-zinc-200"
            >
              −
            </button>
            <span className="w-8 text-center font-mono text-sm font-bold tabular-nums text-zinc-950 dark:text-zinc-50">
              {settings.maxFailoverAttempts}
            </span>
            <button
              type="button"
              disabled={!settings.autoFailover || settings.maxFailoverAttempts >= 10}
              onClick={() =>
                onUpdateSettings({
                  maxFailoverAttempts: Math.min(10, settings.maxFailoverAttempts + 1),
                })
              }
              aria-label="Tambah maksimal percobaan failover"
              className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--bg-surface)] font-mono text-sm font-bold text-zinc-700 disabled:opacity-40 dark:text-zinc-200"
            >
              +
            </button>
          </div>
        </div>
      </section>

      {/* 3. Live Routing Simulation Preview */}
      <section className="surface-section space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Cpu className="h-4 w-4 text-indigo-500" />
              <h2 className="font-display text-sm font-bold text-zinc-950 sm:text-base dark:text-zinc-50">
                Simulasi Urutan Pemilihan Key (Live)
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
              Urutan eksekusi aktual yang akan dipakai mesin AI pada permintaan berikutnya.
            </p>
          </div>

          <SegmentedControl
            options={AI_MODELS.map((m) => ({
              value: m.id,
              label: m.id === 'gemini-helium' ? 'Helium' : 'Hydrogen',
            }))}
            value={previewModel}
            onChange={setPreviewModel}
            layoutId="strategy-preview-model"
            size="sm"
          />
        </div>

        {rankedPreview.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-200 py-8 text-center text-xs text-zinc-500 dark:border-zinc-800 dark:text-zinc-400">
            Tambahkan minimal satu API Key untuk melihat simulasi routing.
          </div>
        ) : (
          <div className="space-y-2">
            {rankedPreview.map((item, idx) => {
              const withinFailoverCap =
                item.eligible &&
                idx < (settings.autoFailover ? settings.maxFailoverAttempts : 1);
              return (
                <div
                  key={item.entry.id}
                  className={`surface-control flex flex-wrap items-center justify-between gap-2 rounded-2xl px-3.5 py-2.5 ${
                    !item.eligible ? 'opacity-60' : ''
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg font-mono text-[11px] font-bold ${
                        idx === 0 && item.eligible
                          ? 'bg-indigo-600 text-white dark:bg-indigo-500'
                          : withinFailoverCap
                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
                            : 'bg-zinc-200/75 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400'
                      }`}
                    >
                      {item.eligible ? idx + 1 : '—'}
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="truncate text-xs font-bold text-zinc-900 dark:text-zinc-100">
                          {item.entry.label}
                        </span>
                        <span className="font-mono text-[10px] text-zinc-400">
                          {maskApiKey(item.entry.apiKey)}
                        </span>
                      </div>
                      <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                        {!item.eligible
                          ? `Dilewati · ${item.ineligibleReason}`
                          : idx === 0
                            ? 'Dipilih utama untuk permintaan berikutnya'
                            : withinFailoverCap
                              ? item.softLimited
                                ? `Cadangan darurat #${idx} (batas aman lokal tercapai)`
                                : `Failover cadangan #${idx}`
                              : 'Di luar batas percobaan failover saat ini'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-lg bg-[var(--bg-surface)] px-2 py-1 font-mono text-[11px] font-semibold text-zinc-700 dark:text-zinc-300">
                      <Gauge className="h-3 w-3 text-indigo-500" />
                      <span>{item.adaptiveScore}</span>
                    </span>
                    {item.eligible ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                    ) : (
                      <ShieldCheck className="h-4 w-4 text-zinc-400" />
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
