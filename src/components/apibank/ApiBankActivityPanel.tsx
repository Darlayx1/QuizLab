import {
  Activity,
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Clock,
  Lock,
  PlugZap,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import type {
  ApiKeyActivityEvent,
  ApiKeyActivityType,
  ApiKeyEntry,
} from '../../types/apiKeyBank';
import { SegmentedControl } from '../ui/SegmentedControl';

interface ApiBankActivityPanelProps {
  entries: ApiKeyEntry[];
  activityLog: ApiKeyActivityEvent[];
  onClearLog: () => void;
}

type LogFilter = 'all' | 'failover' | 'errors' | 'tests' | 'requests';

function formatEventTime(ts: number): string {
  try {
    return new Intl.DateTimeFormat('id-ID', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }).format(new Date(ts));
  } catch {
    return '';
  }
}

function getEventVisual(type: ApiKeyActivityType) {
  switch (type) {
    case 'request_ok':
      return {
        icon: CheckCircle2,
        badge: 'Sukses',
        tone: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
      };
    case 'failover':
      return {
        icon: RefreshCw,
        badge: 'Failover',
        tone: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300',
      };
    case 'cooldown':
    case 'circuit_open':
    case 'request_error':
      return {
        icon: AlertTriangle,
        badge: type === 'circuit_open' ? 'Circuit Open' : type === 'cooldown' ? 'Cooldown' : 'Error',
        tone: 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300',
      };
    case 'test_ok':
      return {
        icon: PlugZap,
        badge: 'Uji OK',
        tone: 'bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300',
      };
    case 'test_error':
      return {
        icon: PlugZap,
        badge: 'Uji Gagal',
        tone: 'bg-amber-50 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300',
      };
    case 'vault':
      return {
        icon: Lock,
        badge: 'Brankas',
        tone: 'bg-violet-50 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300',
      };
    default:
      return {
        icon: Activity,
        badge: 'Bank',
        tone: 'bg-zinc-200/75 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300',
      };
  }
}

export function ApiBankActivityPanel({
  entries,
  activityLog,
  onClearLog,
}: ApiBankActivityPanelProps) {
  const [filter, setFilter] = useState<LogFilter>('all');

  const maxRequests = useMemo(
    () => Math.max(1, ...entries.map((e) => e.stats.totalRequests)),
    [entries]
  );

  const filteredLog = useMemo(() => {
    return activityLog.filter((ev) => {
      if (filter === 'all') return true;
      if (filter === 'failover') return ev.type === 'failover';
      if (filter === 'errors') {
        return (
          ev.type === 'request_error' ||
          ev.type === 'cooldown' ||
          ev.type === 'circuit_open' ||
          ev.type === 'test_error'
        );
      }
      if (filter === 'tests') return ev.type === 'test_ok' || ev.type === 'test_error';
      return ev.type === 'request_ok' || ev.type === 'request_error';
    });
  }, [activityLog, filter]);

  return (
    <div className="space-y-5">
      {/* 1. Per-Key Usage & Reliability Distribution */}
      <section className="surface-section space-y-3.5">
        <div className="flex items-center gap-2">
          <BarChart3 className="h-4 w-4 text-indigo-500" />
          <h2 className="font-display text-sm font-bold text-zinc-950 sm:text-base dark:text-zinc-50">
            Distribusi Beban & Keandalan per Key
          </h2>
        </div>

        {entries.length === 0 ? (
          <p className="py-4 text-center text-xs text-zinc-500 dark:text-zinc-400">
            Belum ada data telemetri. Tambahkan key dan jalankan kuis untuk melihat statistik.
          </p>
        ) : (
          <div className="space-y-2.5">
            {entries.map((entry) => {
              const rate =
                entry.stats.totalRequests > 0
                  ? Math.round((entry.stats.successCount / entry.stats.totalRequests) * 100)
                  : null;
              const barPct =
                entry.stats.totalRequests > 0
                  ? Math.max(6, Math.round((entry.stats.totalRequests / maxRequests) * 100))
                  : 0;
              return (
                <div key={entry.id} className="surface-control rounded-2xl p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-zinc-900 dark:text-zinc-100">
                      {entry.label}
                    </span>
                    <div className="flex items-center gap-3 font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                      <span>{entry.stats.totalRequests} req</span>
                      <span>{rate !== null ? `${rate}% sukses` : '—'}</span>
                      <span>
                        {entry.stats.avgLatencyMs !== null ? `${entry.stats.avgLatencyMs} ms` : '—'}
                      </span>
                    </div>
                  </div>
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
                    <div
                      style={{ width: `${barPct}%` }}
                      className={`h-full rounded-full transition-all ${
                        rate !== null && rate < 60
                          ? 'bg-rose-500'
                          : rate !== null && rate < 85
                            ? 'bg-amber-500'
                            : 'bg-indigo-500'
                      }`}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 2. Activity & Failover Timeline */}
      <section className="surface-section space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div>
            <h2 className="font-display text-sm font-bold text-zinc-950 sm:text-base dark:text-zinc-50">
              Log Aktivitas & Failover
            </h2>
            <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
              Menyimpan hingga 80 peristiwa terakhir (tanpa API Key mentah).
            </p>
          </div>

          {activityLog.length > 0 && (
            <button
              type="button"
              onClick={onClearLog}
              className="inline-flex min-h-[32px] items-center gap-1.5 rounded-xl px-3 py-1 text-xs font-semibold text-zinc-500 transition-colors hover:bg-rose-50 hover:text-rose-600 dark:text-zinc-400 dark:hover:bg-rose-500/10 dark:hover:text-rose-400"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Bersihkan Log</span>
            </button>
          )}
        </div>

        <SegmentedControl
          options={[
            { value: 'all' as const, label: 'Semua' },
            { value: 'failover' as const, label: 'Failover' },
            { value: 'errors' as const, label: 'Error & Limit' },
            { value: 'tests' as const, label: 'Diagnostik' },
            { value: 'requests' as const, label: 'Request' },
          ]}
          value={filter}
          onChange={setFilter}
          layoutId="activity-log-filter"
          size="sm"
        />

        {filteredLog.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-200 py-10 text-center text-xs text-zinc-500 dark:border-zinc-800 dark:text-zinc-400">
            Belum ada catatan aktivitas pada kategori ini.
          </div>
        ) : (
          <div className="space-y-2">
            {filteredLog.map((ev) => {
              const visual = getEventVisual(ev.type);
              const Icon = visual.icon;
              return (
                <div
                  key={ev.id}
                  className="surface-control flex items-start justify-between gap-3 rounded-2xl px-3.5 py-2.5 text-xs"
                >
                  <div className="flex min-w-0 items-start gap-2.5">
                    <span
                      className={`mt-0.5 inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-0.5 text-[10px] font-semibold ${visual.tone}`}
                    >
                      <Icon className="h-3 w-3" />
                      <span>{visual.badge}</span>
                    </span>
                    <div className="min-w-0">
                      <p className="leading-relaxed text-zinc-800 dark:text-zinc-200">
                        {ev.message}
                      </p>
                      <div className="mt-0.5 flex flex-wrap items-center gap-2 font-mono text-[10px] text-zinc-400">
                        {ev.model && <span>{ev.model}</span>}
                        {ev.latencyMs !== undefined && <span>{ev.latencyMs} ms</span>}
                        {ev.httpStatus !== undefined && <span>HTTP {ev.httpStatus}</span>}
                      </div>
                    </div>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1 font-mono text-[10px] text-zinc-400">
                    <Clock className="h-2.5 w-2.5" />
                    <span>{formatEventTime(ev.timestamp)}</span>
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
