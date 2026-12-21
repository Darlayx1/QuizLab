import { AnimatePresence, motion } from 'framer-motion';
import {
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
import { EASE_PREMIUM, SPRING_SNAPPY } from '../../constants/motion';
import { QUIZ_TYPES, getQuizTypeMeta } from '../../constants/presets';
import { useDeviceProfile } from '../../hooks/useDeviceProfile';
import { formatDurationClock } from '../../hooks/useQuizTimer';
import {
  getScorePredicate,
  getScoreToneBadgeClass,
} from '../../services/gradingService';
import type { QuizHistoryEntry, QuizType } from '../../types/quiz';
import { SwipeableSheet } from '../ui/SwipeableSheet';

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
  const device = useDeviceProfile();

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
    <SwipeableSheet
      open={open}
      mode={device.isMobile ? 'sheet' : 'modal'}
      onClose={onClose}
      ariaLabel="Riwayat kuis lokal"
      panelClassName="flex max-h-[88dvh] w-full max-w-3xl flex-col overflow-hidden rounded-t-3xl border border-zinc-200 bg-white sm:rounded-3xl dark:border-zinc-800 dark:bg-zinc-900"
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-zinc-100 px-5 py-4 sm:px-6 dark:border-zinc-800">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400">
            <History className="h-4.5 w-4.5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-display text-base font-bold text-zinc-950 sm:text-lg dark:text-zinc-50">
                Riwayat Kuis
              </h2>
              {entries.length > 0 && (
                <span className="rounded-full bg-[var(--bg-surface)] px-2 py-0.5 font-mono text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                  {entries.length} kuis
                </span>
              )}
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Tersimpan lokal di browser · Kerjakan ulang kapan saja tanpa kuota API
            </p>
          </div>
        </div>

        <motion.button
          whileHover={{ scale: 1.06, rotate: 90 }}
          whileTap={{ scale: 0.9 }}
          transition={SPRING_SNAPPY}
          type="button"
          onClick={onClose}
          aria-label="Tutup riwayat"
          className="rounded-xl bg-[var(--bg-surface)] p-2 text-zinc-500 transition-colors hover:bg-zinc-200/80 hover:text-zinc-900 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
        >
          <X className="h-4 w-4" />
        </motion.button>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-5 sm:p-6">
        {entries.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-200 bg-[var(--bg-surface)] px-6 py-12 text-center dark:border-zinc-800">
            <motion.div
              animate={{ y: [0, -4, 0] }}
              transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
              className="mx-auto inline-flex"
            >
              <History className="h-8 w-8 text-zinc-300 dark:text-zinc-700" />
            </motion.div>
            <p className="mt-3 font-display text-sm font-semibold text-zinc-800 dark:text-zinc-200">
              Belum ada riwayat kuis
            </p>
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
              Setiap kuis yang selesai dikerjakan akan otomatis diarsipkan di sini.
            </p>
          </div>
        ) : (
          <>
            {/* Search & Filter */}
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Cari judul atau topik kuis..."
                  className="w-full rounded-xl bg-[var(--bg-surface)] py-2 pl-9 pr-3 text-xs text-zinc-950 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 dark:text-zinc-100"
                />
              </div>
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value as 'all' | QuizType)}
                aria-label="Filter tipe soal riwayat"
                className="rounded-xl bg-[var(--bg-surface)] px-3 py-2 text-xs font-medium text-zinc-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 dark:text-zinc-300"
              >
                <option value="all">Semua Tipe Soal</option>
                {QUIZ_TYPES.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Entries List with PopLayout Delete Reflow */}
            <div className="mt-4 space-y-2.5">
              {filteredEntries.length === 0 ? (
                <p className="py-8 text-center text-xs text-zinc-500 dark:text-zinc-400">
                  Tidak ada kuis yang cocok dengan filter pencarian.
                </p>
              ) : (
                <AnimatePresence mode="popLayout" initial={false}>
                  {filteredEntries.map((entry, idx) => {
                    const typeMeta = getQuizTypeMeta(entry.quiz.quizType);
                    const last = entry.lastResult;
                    const wrongCount =
                      last.incorrectCount + last.partialCount + last.unansweredCount;
                    const scoreColor = getScoreToneBadgeClass(
                      getScorePredicate(last.finalScore).tone
                    );

                    return (
                      <motion.div
                        key={entry.id}
                        layout
                        initial={{ opacity: 0, y: 8, scale: 0.985 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.94, x: -16 }}
                        whileHover={{ y: -1.5 }}
                        transition={{
                          layout: SPRING_SNAPPY,
                          duration: 0.24,
                          delay: Math.min(idx, 6) * 0.025,
                          ease: EASE_PREMIUM,
                        }}
                        className="rounded-2xl bg-[var(--bg-surface)] p-4 transition-colors"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0 flex-1">
                            <h3 className="truncate font-display text-sm font-bold text-zinc-950 dark:text-zinc-50">
                              {entry.quiz.title}
                            </h3>
                            <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                              <span className="rounded-md bg-white px-1.5 py-0.5 font-medium text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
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

                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-zinc-200/75 pt-2.5 dark:border-zinc-800/80">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <motion.button
                              whileHover={{ scale: 1.02 }}
                              whileTap={{ scale: 0.95 }}
                              transition={SPRING_SNAPPY}
                              type="button"
                              onClick={() => onOpenResult(entry)}
                              className="inline-flex items-center gap-1 rounded-xl bg-white px-2.5 py-1.5 text-[11px] font-medium text-zinc-700 transition-colors hover:bg-zinc-200/75 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
                            >
                              <Eye className="h-3 w-3" />
                              Lihat Hasil
                            </motion.button>
                            <motion.button
                              whileHover={{ scale: 1.02 }}
                              whileTap={{ scale: 0.95 }}
                              transition={SPRING_SNAPPY}
                              type="button"
                              onClick={() => onRetakeEntry(entry)}
                              className="inline-flex items-center gap-1 rounded-xl bg-zinc-950 px-2.5 py-1.5 text-[11px] font-semibold text-white transition-colors hover:bg-zinc-800 dark:bg-indigo-500 dark:hover:bg-indigo-400"
                            >
                              <RotateCcw className="h-3 w-3" />
                              Kerjakan Ulang
                            </motion.button>
                            {wrongCount > 0 && (
                              <motion.button
                                whileHover={{ scale: 1.02 }}
                                whileTap={{ scale: 0.95 }}
                                transition={SPRING_SNAPPY}
                                type="button"
                                onClick={() => onDrillWrongEntry(entry)}
                                className="inline-flex items-center gap-1 rounded-xl bg-amber-100/90 px-2.5 py-1.5 text-[11px] font-semibold text-amber-900 transition-colors hover:bg-amber-200/80 dark:bg-amber-500/18 dark:text-amber-300"
                              >
                                <Target className="h-3 w-3" />
                                Ulangi Salah ({wrongCount})
                              </motion.button>
                            )}
                          </div>

                          <motion.button
                            whileHover={{ scale: 1.1 }}
                            whileTap={{ scale: 0.88 }}
                            transition={SPRING_SNAPPY}
                            type="button"
                            onClick={() => onDeleteEntry(entry.id)}
                            aria-label={`Hapus riwayat ${entry.quiz.title}`}
                            className="rounded-lg p-1.5 text-zinc-400 transition-colors hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </motion.button>
                        </div>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              )}
            </div>
          </>
        )}
      </div>

      {/* Footer */}
      {entries.length > 0 && (
        <div className="flex items-center justify-between border-t border-zinc-100 bg-[var(--bg-surface)] px-5 py-3 sm:px-6 dark:border-zinc-800">
          <AnimatePresence mode="wait" initial={false}>
            {confirmClear ? (
              <motion.div
                key="confirm-clear"
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -8 }}
                transition={SPRING_SNAPPY}
                className="flex items-center gap-2 text-xs"
              >
                <span className="font-medium text-rose-600 dark:text-rose-400">
                  Hapus semua {entries.length} riwayat?
                </span>
                <motion.button
                  whileTap={{ scale: 0.94 }}
                  transition={SPRING_SNAPPY}
                  type="button"
                  onClick={() => {
                    onClearAll();
                    setConfirmClear(false);
                  }}
                  className="rounded-lg bg-rose-600 px-2.5 py-1 font-semibold text-white hover:bg-rose-700"
                >
                  Ya, Hapus
                </motion.button>
                <motion.button
                  whileTap={{ scale: 0.94 }}
                  transition={SPRING_SNAPPY}
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="rounded-lg bg-white px-2.5 py-1 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300"
                >
                  Batal
                </motion.button>
              </motion.div>
            ) : (
              <motion.button
                key="btn-clear"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                whileTap={{ scale: 0.95 }}
                transition={SPRING_SNAPPY}
                type="button"
                onClick={() => setConfirmClear(true)}
                className="inline-flex items-center gap-1 text-xs font-medium text-zinc-500 transition-colors hover:text-rose-600"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Bersihkan Riwayat
              </motion.button>
            )}
          </AnimatePresence>

          <motion.button
            whileTap={{ scale: 0.95 }}
            transition={SPRING_SNAPPY}
            type="button"
            onClick={onClose}
            className="rounded-xl bg-white px-3.5 py-1.5 text-xs font-semibold text-zinc-700 transition-colors hover:bg-zinc-200/75 dark:bg-zinc-800 dark:text-zinc-200"
          >
            Tutup
          </motion.button>
        </div>
      )}
    </SwipeableSheet>
  );
}
