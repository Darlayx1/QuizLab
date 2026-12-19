import { AnimatePresence, motion } from 'framer-motion';
import {
  Award,
  BarChart3,
  Clock,
  Eye,
  History,
  RotateCcw,
  Search,
  Target,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { QUIZ_TYPES, getQuizTypeMeta } from '../../constants/presets';
import { formatDurationClock } from '../../hooks/useQuizTimer';
import { computeHistoryAnalytics } from '../../services/storageService';
import type { QuizHistoryEntry, QuizType } from '../../types/quiz';

interface HistoryModalProps {
  open: boolean;
  entries: QuizHistoryEntry[];
  onClose: () => void;
  onOpenResult: (entry: QuizHistoryEntry) => void;
  onRetakeEntry: (entry: QuizHistoryEntry) => void;
  onDrillWrongEntry: (entry: QuizHistoryEntry) => void;
  onDeleteEntry: (id: string) => void;
  onClearAll: () => void;
}

function formatDateTime(ts: number): string {
  try {
    return new Intl.DateTimeFormat('id-ID', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(ts));
  } catch {
    return '';
  }
}

export function HistoryModal({
  open,
  entries,
  onClose,
  onOpenResult,
  onRetakeEntry,
  onDrillWrongEntry,
  onDeleteEntry,
  onClearAll,
}: HistoryModalProps) {
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | QuizType>('all');
  const [confirmClear, setConfirmClear] = useState(false);

  useEffect(() => {
    if (!open) {
      setConfirmClear(false);
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const analytics = useMemo(() => computeHistoryAnalytics(entries), [entries]);

  const filteredEntries = useMemo(() => {
    const q = query.trim().toLowerCase();
    return entries.filter((entry) => {
      if (typeFilter !== 'all' && entry.quiz.quizType !== typeFilter) return false;
      if (!q) return true;
      return (
        entry.quiz.title.toLowerCase().includes(q) ||
        entry.quiz.summary.toLowerCase().includes(q)
      );
    });
  }, [entries, query, typeFilter]);

  return (
    <AnimatePresence>
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Riwayat kuis lokal"
          className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-zinc-950/50 backdrop-blur-xs"
          />

          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 380, damping: 34 }}
            className="relative z-10 flex max-h-[88dvh] w-full max-w-3xl flex-col overflow-hidden rounded-t-3xl border border-zinc-200 bg-white shadow-2xl sm:rounded-3xl dark:border-zinc-800 dark:bg-zinc-900"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-zinc-100 px-5 py-4 sm:px-6 dark:border-zinc-800">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400">
                  <History className="h-4.5 w-4.5" />
                </div>
                <div>
                  <h2 className="font-display text-base font-bold text-zinc-950 sm:text-lg dark:text-zinc-50">
                    Riwayat Kuis & Statistik Belajar
                  </h2>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    Tersimpan lokal di browser · Kerjakan ulang kapan saja tanpa kuota API
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup riwayat"
                className="rounded-xl border border-zinc-200 p-2 text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:border-zinc-800 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-5 sm:p-6">
              {entries.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-zinc-200 bg-zinc-50/60 px-6 py-12 text-center dark:border-zinc-800 dark:bg-zinc-950/50">
                  <History className="mx-auto h-8 w-8 text-zinc-300 dark:text-zinc-700" />
                  <p className="mt-3 font-display text-sm font-semibold text-zinc-800 dark:text-zinc-200">
                    Belum ada riwayat kuis
                  </p>
                  <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                    Setiap kuis yang selesai dikerjakan akan otomatis diarsipkan di sini beserta
                    statistik skornya.
                  </p>
                </div>
              ) : (
                <>
                  {/* Analytics Summary Strip */}
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                    <div className="rounded-2xl border border-zinc-200/80 bg-zinc-50/70 p-3 dark:border-zinc-800 dark:bg-zinc-950/60">
                      <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
                        Total Kuis
                      </span>
                      <p className="mt-1 font-mono text-xl font-bold text-zinc-950 dark:text-zinc-50">
                        {analytics.totalQuizzes}
                      </p>
                    </div>
                    <div className="rounded-2xl border border-zinc-200/80 bg-zinc-50/70 p-3 dark:border-zinc-800 dark:bg-zinc-950/60">
                      <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
                        Rata-rata Skor
                      </span>
                      <p className="mt-1 font-mono text-xl font-bold text-indigo-600 dark:text-indigo-400">
                        {analytics.averageScore}
                      </p>
                    </div>
                    <div className="rounded-2xl border border-zinc-200/80 bg-zinc-50/70 p-3 dark:border-zinc-800 dark:bg-zinc-950/60">
                      <span className="flex items-center gap-1 text-[11px] text-zinc-500 dark:text-zinc-400">
                        <Award className="h-3 w-3 text-emerald-500" />
                        Skor Terbaik
                      </span>
                      <p className="mt-1 font-mono text-xl font-bold text-emerald-600 dark:text-emerald-400">
                        {analytics.bestScore}
                      </p>
                    </div>
                    <div className="rounded-2xl border border-zinc-200/80 bg-zinc-50/70 p-3 dark:border-zinc-800 dark:bg-zinc-950/60">
                      <div className="flex items-center justify-between text-[11px] text-zinc-500 dark:text-zinc-400">
                        <span>Tren ({analytics.totalAttempts}x)</span>
                        <BarChart3 className="h-3 w-3 text-indigo-500" />
                      </div>
                      <div className="mt-2 flex h-7 items-end gap-1">
                        {analytics.recentScores.map((s, idx) => (
                          <div
                            key={idx}
                            title={`Skor: ${s}`}
                            style={{ height: `${Math.max(15, Math.min(100, s))}%` }}
                            className={`flex-1 rounded-xs transition-all ${
                              s >= 80
                                ? 'bg-emerald-500'
                                : s >= 55
                                  ? 'bg-indigo-500'
                                  : 'bg-amber-500'
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Search & Filter */}
                  <div className="mt-5 flex flex-col gap-2.5 sm:flex-row sm:items-center">
                    <div className="relative flex-1">
                      <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
                      <input
                        type="text"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Cari judul atau topik kuis..."
                        className="w-full rounded-xl border border-zinc-200 bg-zinc-50/70 py-2 pl-9 pr-3 text-xs text-zinc-950 placeholder:text-zinc-400 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
                      />
                    </div>
                    <select
                      value={typeFilter}
                      onChange={(e) => setTypeFilter(e.target.value as 'all' | QuizType)}
                      aria-label="Filter tipe soal riwayat"
                      className="rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs font-medium text-zinc-700 focus:border-indigo-500 focus:outline-none dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300"
                    >
                      <option value="all">Semua Tipe Soal</option>
                      {QUIZ_TYPES.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Entries List */}
                  <div className="mt-4 space-y-2.5">
                    {filteredEntries.length === 0 ? (
                      <p className="py-8 text-center text-xs text-zinc-500 dark:text-zinc-400">
                        Tidak ada kuis yang cocok dengan filter pencarian.
                      </p>
                    ) : (
                      filteredEntries.map((entry) => {
                        const typeMeta = getQuizTypeMeta(entry.quiz.quizType);
                        const last = entry.lastResult;
                        const wrongCount =
                          last.incorrectCount + last.partialCount + last.unansweredCount;
                        const scoreColor =
                          last.finalScore >= 80
                            ? 'text-emerald-600 bg-emerald-50 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30'
                            : last.finalScore >= 55
                              ? 'text-indigo-600 bg-indigo-50 border-indigo-200 dark:bg-indigo-500/15 dark:text-indigo-300 dark:border-indigo-500/30'
                              : 'text-amber-700 bg-amber-50 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30';

                        return (
                          <div
                            key={entry.id}
                            className="rounded-2xl border border-zinc-200/90 bg-white p-3.5 transition-colors hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-950/60 dark:hover:border-zinc-700"
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0 flex-1">
                                <h3 className="truncate font-display text-sm font-bold text-zinc-950 dark:text-zinc-50">
                                  {entry.quiz.title}
                                </h3>
                                <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                                  <span className="rounded-md bg-zinc-100 px-1.5 py-0.5 font-medium text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                                    {typeMeta.shortLabel}
                                  </span>
                                  <span>{entry.quiz.questions.length} soal</span>
                                  <span>·</span>
                                  <span className="inline-flex items-center gap-0.5 font-mono">
                                    <Clock className="h-3 w-3" />
                                    {formatDurationClock(last.elapsedSeconds)}
                                  </span>
                                  <span>·</span>
                                  <span>{entry.attempts.length}x percobaan</span>
                                  <span>·</span>
                                  <span>{formatDateTime(entry.updatedAt)}</span>
                                </div>
                              </div>

                              <span
                                className={`shrink-0 rounded-xl border px-2.5 py-1 font-mono text-sm font-bold ${scoreColor}`}
                              >
                                {last.finalScore}
                              </span>
                            </div>

                            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-zinc-100 pt-2.5 dark:border-zinc-800/80">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => onOpenResult(entry)}
                                  className="inline-flex items-center gap-1 rounded-xl border border-zinc-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-zinc-700 transition-colors hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
                                >
                                  <Eye className="h-3 w-3" />
                                  Lihat Hasil
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onRetakeEntry(entry)}
                                  className="inline-flex items-center gap-1 rounded-xl bg-zinc-950 px-2.5 py-1.5 text-[11px] font-semibold text-white transition-colors hover:bg-zinc-800 dark:bg-indigo-500 dark:hover:bg-indigo-400"
                                >
                                  <RotateCcw className="h-3 w-3" />
                                  Kerjakan Ulang
                                </button>
                                {wrongCount > 0 && (
                                  <button
                                    type="button"
                                    onClick={() => onDrillWrongEntry(entry)}
                                    className="inline-flex items-center gap-1 rounded-xl border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-[11px] font-semibold text-amber-800 transition-colors hover:bg-amber-100 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300"
                                  >
                                    <Target className="h-3 w-3" />
                                    Ulangi Salah ({wrongCount})
                                  </button>
                                )}
                              </div>

                              <button
                                type="button"
                                onClick={() => onDeleteEntry(entry.id)}
                                aria-label={`Hapus riwayat ${entry.quiz.title}`}
                                className="rounded-lg p-1.5 text-zinc-400 transition-colors hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </>
              )}
            </div>

            {/* Footer */}
            {entries.length > 0 && (
              <div className="flex items-center justify-between border-t border-zinc-100 bg-zinc-50/70 px-5 py-3 sm:px-6 dark:border-zinc-800 dark:bg-zinc-950/60">
                {confirmClear ? (
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-medium text-rose-600 dark:text-rose-400">
                      Hapus semua {entries.length} riwayat?
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        onClearAll();
                        setConfirmClear(false);
                      }}
                      className="rounded-lg bg-rose-600 px-2.5 py-1 font-semibold text-white hover:bg-rose-700"
                    >
                      Ya, Hapus
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmClear(false)}
                      className="rounded-lg border border-zinc-200 px-2.5 py-1 text-zinc-600 dark:border-zinc-700 dark:text-zinc-300"
                    >
                      Batal
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmClear(true)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-zinc-400 transition-colors hover:text-rose-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Bersihkan Riwayat
                  </button>
                )}

                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl border border-zinc-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
                >
                  Tutup
                </button>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
