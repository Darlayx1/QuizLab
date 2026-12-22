import { motion } from 'framer-motion';
import {
  Activity,
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Check,
  Clock,
  Copy,
  Edit3,
  Eye,
  EyeOff,
  Gauge,
  Loader2,
  Pin,
  PlugZap,
  Power,
  RotateCcw,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import { AI_MODELS } from '../../constants/models';
import { SPRING_SNAPPY } from '../../constants/motion';
import { maskApiKey } from '../../services/apiKeyCrypto';
import {
  formatCooldownShort,
  getTierMeta,
} from '../../services/apiKeyRouter';
import type { ApiKeyEntry, ApiKeyHealthStatus, CandidateRankItem } from '../../types/apiKeyBank';

interface ApiKeyItemCardProps {
  rankItem: CandidateRankItem;
  index: number;
  totalCount: number;
  isPinned: boolean;
  isNextCandidate: boolean;
  isTesting: boolean;
  now: number;
  onTest: (id: string) => void;
  onEdit: (entry: ApiKeyEntry) => void;
  onToggleEnabled: (id: string) => void;
  onPin: (id: string) => void;
  onMovePriority: (id: string, direction: 'up' | 'down') => void;
  onResetHealth: (id: string) => void;
  onDelete: (id: string) => void;
}

function getStatusBadge(status: ApiKeyHealthStatus, cooldownSec: number | null) {
  switch (status) {
    case 'healthy':
      return {
        label: 'Sehat',
        className: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
        dotClass: 'bg-emerald-500',
      };
    case 'degraded':
      return {
        label: 'Terdegradasi',
        className: 'bg-amber-50 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300',
        dotClass: 'bg-amber-500',
      };
    case 'cooldown':
      return {
        label: cooldownSec ? `Cooldown ${formatCooldownShort(cooldownSec)}` : 'Cooldown',
        className: 'bg-amber-50 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300',
        dotClass: 'bg-amber-500 animate-pulse',
      };
    case 'quota_exceeded':
      return {
        label: cooldownSec ? `Kuota Habis (${formatCooldownShort(cooldownSec)})` : 'Kuota Habis',
        className: 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300',
        dotClass: 'bg-rose-500 animate-pulse',
      };
    case 'invalid':
      return {
        label: 'Tidak Valid',
        className: 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300',
        dotClass: 'bg-rose-500',
      };
    case 'disabled':
      return {
        label: 'Nonaktif',
        className: 'bg-zinc-200/75 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400',
        dotClass: 'bg-zinc-400',
      };
    default:
      return {
        label: 'Belum Diuji',
        className: 'bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300',
        dotClass: 'bg-sky-500',
      };
  }
}

export function ApiKeyItemCard({
  rankItem,
  index,
  totalCount,
  isPinned,
  isNextCandidate,
  isTesting,
  now,
  onTest,
  onEdit,
  onToggleEnabled,
  onPin,
  onMovePriority,
  onResetHealth,
  onDelete,
}: ApiKeyItemCardProps) {
  const { entry, adaptiveScore, quotaStatus, effectiveStatus, softLimited } = rankItem;
  const [revealKey, setRevealKey] = useState(false);
  const [copied, setCopied] = useState(false);

  const tierMeta = getTierMeta(entry.tier);
  const cooldownSec =
    entry.cooldownUntil && entry.cooldownUntil > now
      ? Math.max(1, Math.ceil((entry.cooldownUntil - now) / 1000))
      : null;
  const statusBadge = getStatusBadge(effectiveStatus, cooldownSec);

  const successRate =
    entry.stats.totalRequests > 0
      ? Math.round((entry.stats.successCount / entry.stats.totalRequests) * 100)
      : null;

  const needsReset =
    effectiveStatus === 'cooldown' ||
    effectiveStatus === 'quota_exceeded' ||
    effectiveStatus === 'invalid' ||
    effectiveStatus === 'degraded';

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(entry.apiKey);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures in restricted contexts
    }
  };

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.98 }}
      transition={SPRING_SNAPPY}
      className={`surface-section relative transition-opacity ${
        !entry.enabled ? 'opacity-65' : ''
      } ${
        isNextCandidate && entry.enabled
          ? 'sm:ring-1 sm:ring-indigo-500/35 dark:sm:ring-indigo-400/35'
          : ''
      }`}
    >
      {/* Top Row: Priority + Label + Badges + Score */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          {/* Priority Rank & Reorder Controls */}
          <div className="flex shrink-0 flex-col items-center gap-0.5">
            <span
              className="surface-control flex h-8 w-8 items-center justify-center rounded-xl font-mono text-xs font-bold text-zinc-700 dark:text-zinc-200"
              title={`Urutan Prioritas #${entry.priorityOrder + 1}`}
            >
              #{entry.priorityOrder + 1}
            </span>
            {totalCount > 1 && (
              <div className="flex items-center gap-0.5">
                <button
                  type="button"
                  disabled={index === 0}
                  onClick={() => onMovePriority(entry.id, 'up')}
                  aria-label={`Naikkan prioritas ${entry.label}`}
                  className="flex h-5 w-5 items-center justify-center rounded-md text-zinc-400 transition-colors hover:bg-zinc-200/70 hover:text-zinc-800 disabled:opacity-30 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                >
                  <ArrowUp className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  disabled={index === totalCount - 1}
                  onClick={() => onMovePriority(entry.id, 'down')}
                  aria-label={`Turunkan prioritas ${entry.label}`}
                  className="flex h-5 w-5 items-center justify-center rounded-md text-zinc-400 transition-colors hover:bg-zinc-200/70 hover:text-zinc-800 disabled:opacity-30 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                >
                  <ArrowDown className="h-3 w-3" />
                </button>
              </div>
            )}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <h3 className="truncate font-display text-sm font-bold text-zinc-950 sm:text-[15px] dark:text-zinc-50">
                {entry.label}
              </h3>

              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-semibold ${statusBadge.className}`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${statusBadge.dotClass}`} />
                <span>{statusBadge.label}</span>
              </span>

              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${tierMeta.badgeClass}`}
              >
                {tierMeta.label}
              </span>

              {isPinned && (
                <span className="inline-flex items-center gap-1 rounded-full bg-indigo-600 px-2 py-0.5 text-[10px] font-semibold text-white dark:bg-indigo-500">
                  <Pin className="h-2.5 w-2.5" />
                  <span>Pin</span>
                </span>
              )}

              {isNextCandidate && entry.enabled && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                  <span>Prioritas Berikutnya</span>
                </span>
              )}

              {softLimited && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800 dark:bg-amber-500/15 dark:text-amber-300">
                  <AlertTriangle className="h-2.5 w-2.5" />
                  <span>Batas Aman Tercapai</span>
                </span>
              )}
            </div>

            {/* Masked Key + Quick Peek & Copy */}
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              <code className="surface-control max-w-full truncate rounded-lg px-2 py-0.5 font-mono text-[11px] text-zinc-600 dark:text-zinc-300">
                {revealKey ? entry.apiKey : maskApiKey(entry.apiKey)}
              </code>
              <button
                type="button"
                onClick={() => setRevealKey((prev) => !prev)}
                aria-label={revealKey ? `Sembunyikan kunci ${entry.label}` : `Intip kunci ${entry.label}`}
                title={revealKey ? 'Sembunyikan' : 'Intip Key'}
                className="inline-flex h-6 w-6 items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-zinc-200/70 hover:text-zinc-800 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
              >
                {revealKey ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              </button>
              <button
                type="button"
                onClick={() => void handleCopy()}
                aria-label={`Salin API Key ${entry.label}`}
                title="Salin API Key"
                className="inline-flex h-6 w-6 items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-zinc-200/70 hover:text-zinc-800 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
              >
                {copied ? (
                  <Check className="h-3.5 w-3.5 text-emerald-500" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
              </button>
              <span className="font-mono text-[10px] text-zinc-400 dark:text-zinc-500">
                Bobot {entry.weight}/5
              </span>
            </div>

            {entry.notes && (
              <p className="mt-1.5 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
                {entry.notes}
              </p>
            )}
          </div>
        </div>

        {/* Adaptive Score Pill */}
        <div
          className="surface-control flex shrink-0 items-center gap-2 rounded-2xl px-3 py-1.5"
          title="Skor Kesiapan Smart Adaptive (0–100) berdasarkan kesehatan, tingkat sukses, latensi, prioritas, dan sisa kuota"
        >
          <Gauge className="h-3.5 w-3.5 text-indigo-500" />
          <div className="leading-tight">
            <span className="block text-[9px] font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
              Skor
            </span>
            <span className="font-mono text-xs font-bold tabular-nums text-zinc-950 dark:text-zinc-50">
              {adaptiveScore}
              <span className="text-[10px] font-normal text-zinc-400">/100</span>
            </span>
          </div>
        </div>
      </div>

      {/* Cooldown / Error Reason Alert */}
      {(entry.cooldownReason || (effectiveStatus === 'invalid' && entry.stats.lastErrorMessage)) && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-rose-50/75 px-3 py-2 text-xs text-rose-800 dark:bg-rose-500/12 dark:text-rose-200">
          <div className="flex min-w-0 items-start gap-2">
            <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-500" />
            <span className="leading-relaxed">
              {entry.cooldownReason ?? entry.stats.lastErrorMessage}
            </span>
          </div>
          {needsReset && (
            <button
              type="button"
              onClick={() => onResetHealth(entry.id)}
              className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-white/80 px-2.5 py-1 text-[11px] font-semibold text-rose-700 transition-colors hover:bg-white dark:bg-zinc-900/70 dark:text-rose-300 dark:hover:bg-zinc-900"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Reset Status</span>
            </button>
          )}
        </div>
      )}

      {/* Telemetry Grid + Model Compatibility */}
      <div className="mt-3.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <div className="surface-control rounded-2xl px-3 py-2">
          <span className="flex items-center gap-1 text-[10px] font-medium text-zinc-500 dark:text-zinc-400">
            <Activity className="h-3 w-3" />
            <span>Request</span>
          </span>
          <p className="mt-1 font-mono text-xs font-bold tabular-nums text-zinc-900 dark:text-zinc-100">
            {entry.stats.dailyRequestCount} hr ini{' '}
            <span className="font-normal text-zinc-400">/ {entry.stats.totalRequests}</span>
          </p>
        </div>

        <div className="surface-control rounded-2xl px-3 py-2">
          <span className="block text-[10px] font-medium text-zinc-500 dark:text-zinc-400">
            Tingkat Sukses
          </span>
          <p className="mt-1 font-mono text-xs font-bold tabular-nums text-zinc-900 dark:text-zinc-100">
            {successRate !== null ? `${successRate}%` : '—'}
          </p>
        </div>

        <div className="surface-control rounded-2xl px-3 py-2">
          <span className="flex items-center gap-1 text-[10px] font-medium text-zinc-500 dark:text-zinc-400">
            <Clock className="h-3 w-3" />
            <span>Latensi Avg</span>
          </span>
          <p className="mt-1 font-mono text-xs font-bold tabular-nums text-zinc-900 dark:text-zinc-100">
            {entry.stats.avgLatencyMs !== null ? `${entry.stats.avgLatencyMs} ms` : '—'}
          </p>
        </div>

        <div className="surface-control rounded-2xl px-3 py-2">
          <span className="block text-[10px] font-medium text-zinc-500 dark:text-zinc-400">
            Model Terverifikasi
          </span>
          <div className="mt-1 flex flex-wrap items-center gap-1">
            {AI_MODELS.map((m) => {
              const rec = entry.modelSupport[m.id];
              const short = m.id === 'gemini-helium' ? 'Helium' : 'Hydrogen';
              const tone = !rec
                ? 'bg-zinc-200/75 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400'
                : rec.supported
                  ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
                  : 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300';
              return (
                <span
                  key={m.id}
                  title={
                    rec
                      ? rec.supported
                        ? `${m.label} siap${rec.latencyMs ? ` (${rec.latencyMs} ms)` : ''}`
                        : rec.errorMessage ?? `${m.label} tidak tersedia`
                      : `${m.label} belum diuji`
                  }
                  className={`rounded-md px-1.5 py-0.5 font-mono text-[10px] font-semibold ${tone}`}
                >
                  {short}
                  {rec?.supported && rec.latencyMs ? ` ${rec.latencyMs}ms` : ''}
                </span>
              );
            })}
          </div>
        </div>
      </div>

      {/* Soft Quota Progress Bars (only shown if RPM or RPD configured) */}
      {(quotaStatus.rpmLimit || quotaStatus.rpdLimit) && (
        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
          {quotaStatus.rpmLimit && (
            <div className="surface-control rounded-xl px-3 py-2">
              <div className="flex items-center justify-between text-[10px] font-semibold">
                <span className="text-zinc-500 dark:text-zinc-400">Batas Aman RPM (1 mnt)</span>
                <span
                  className={`font-mono tabular-nums ${
                    quotaStatus.rpmState === 'exceeded'
                      ? 'text-rose-600 dark:text-rose-400'
                      : quotaStatus.rpmState === 'warning'
                        ? 'text-amber-600 dark:text-amber-400'
                        : 'text-zinc-700 dark:text-zinc-300'
                  }`}
                >
                  {quotaStatus.rpmUsed}/{quotaStatus.rpmLimit}
                </span>
              </div>
              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
                <div
                  style={{
                    width: `${Math.min(100, Math.round((quotaStatus.rpmUsed / quotaStatus.rpmLimit) * 100))}%`,
                  }}
                  className={`h-full rounded-full transition-all ${
                    quotaStatus.rpmState === 'exceeded'
                      ? 'bg-rose-500'
                      : quotaStatus.rpmState === 'warning'
                        ? 'bg-amber-500'
                        : 'bg-indigo-500'
                  }`}
                />
              </div>
            </div>
          )}

          {quotaStatus.rpdLimit && (
            <div className="surface-control rounded-xl px-3 py-2">
              <div className="flex items-center justify-between text-[10px] font-semibold">
                <span className="text-zinc-500 dark:text-zinc-400">Batas Aman RPD (Harian)</span>
                <span
                  className={`font-mono tabular-nums ${
                    quotaStatus.rpdState === 'exceeded'
                      ? 'text-rose-600 dark:text-rose-400'
                      : quotaStatus.rpdState === 'warning'
                        ? 'text-amber-600 dark:text-amber-400'
                        : 'text-zinc-700 dark:text-zinc-300'
                  }`}
                >
                  {quotaStatus.rpdUsed}/{quotaStatus.rpdLimit}
                </span>
              </div>
              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
                <div
                  style={{
                    width: `${Math.min(100, Math.round((quotaStatus.rpdUsed / quotaStatus.rpdLimit) * 100))}%`,
                  }}
                  className={`h-full rounded-full transition-all ${
                    quotaStatus.rpdState === 'exceeded'
                      ? 'bg-rose-500'
                      : quotaStatus.rpdState === 'warning'
                        ? 'bg-amber-500'
                        : 'bg-emerald-500'
                  }`}
                />
              </div>
            </div>
          )}
        </div>
      )}

      {/* Bottom Action Bar */}
      <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-zinc-200/70 pt-3 dark:border-zinc-800/90">
        <div className="flex flex-wrap items-center gap-1.5">
          <motion.button
            whileTap={{ scale: 0.95 }}
            transition={SPRING_SNAPPY}
            type="button"
            disabled={isTesting}
            onClick={() => onTest(entry.id)}
            className="surface-control inline-flex min-h-[32px] items-center gap-1.5 rounded-xl px-2.5 py-1 text-xs font-semibold text-zinc-700 transition-colors hover:bg-indigo-50 hover:text-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-50 dark:text-zinc-200 dark:hover:bg-indigo-500/15 dark:hover:text-indigo-300"
          >
            {isTesting ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin text-indigo-500" />
            ) : (
              <PlugZap className="h-3.5 w-3.5 text-indigo-500" />
            )}
            <span>{isTesting ? 'Menguji...' : 'Uji Key'}</span>
          </motion.button>

          <motion.button
            whileTap={{ scale: 0.95 }}
            transition={SPRING_SNAPPY}
            type="button"
            onClick={() => onEdit(entry)}
            className="surface-control inline-flex min-h-[32px] items-center gap-1.5 rounded-xl px-2.5 py-1 text-xs font-semibold text-zinc-700 transition-colors hover:bg-zinc-200/70 dark:text-zinc-200 dark:hover:bg-zinc-800"
          >
            <Edit3 className="h-3.5 w-3.5" />
            <span>Edit</span>
          </motion.button>

          <motion.button
            whileTap={{ scale: 0.95 }}
            transition={SPRING_SNAPPY}
            type="button"
            onClick={() => onPin(entry.id)}
            aria-pressed={isPinned}
            className={`inline-flex min-h-[32px] items-center gap-1.5 rounded-xl px-2.5 py-1 text-xs font-semibold transition-colors ${
              isPinned
                ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300'
                : 'surface-control text-zinc-600 hover:bg-zinc-200/70 dark:text-zinc-300 dark:hover:bg-zinc-800'
            }`}
          >
            <Pin className="h-3.5 w-3.5" />
            <span>{isPinned ? 'Ter-pin' : 'Pin'}</span>
          </motion.button>
        </div>

        <div className="flex items-center gap-1.5">
          <motion.button
            whileTap={{ scale: 0.95 }}
            transition={SPRING_SNAPPY}
            type="button"
            onClick={() => onToggleEnabled(entry.id)}
            aria-pressed={entry.enabled}
            className={`inline-flex min-h-[32px] items-center gap-1.5 rounded-xl px-2.5 py-1 text-xs font-semibold transition-colors ${
              entry.enabled
                ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100/80 dark:bg-emerald-500/15 dark:text-emerald-300'
                : 'surface-control text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200'
            }`}
          >
            <Power className="h-3.5 w-3.5" />
            <span>{entry.enabled ? 'Aktif' : 'Nonaktif'}</span>
          </motion.button>

          <motion.button
            whileTap={{ scale: 0.92 }}
            transition={SPRING_SNAPPY}
            type="button"
            onClick={() => onDelete(entry.id)}
            aria-label={`Hapus key ${entry.label}`}
            className="inline-flex h-8 w-8 items-center justify-center rounded-xl text-zinc-400 transition-colors hover:bg-rose-50 hover:text-rose-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 dark:hover:bg-rose-500/10 dark:hover:text-rose-400"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </motion.button>
        </div>
      </div>
    </motion.article>
  );
}
