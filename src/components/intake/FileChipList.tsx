import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Eye,
  FileCode2,
  FileSpreadsheet,
  FileText,
  Film,
  Image as ImageIcon,
  Loader2,
  Music,
  Presentation,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  MAX_EXTRACTED_CHARS,
  formatFileSize,
  getCategoryLabel,
} from '../../services/fileProcessor';
import type { MaterialCategory, UploadedMaterial } from '../../types/quiz';

interface FileChipListProps {
  materials: UploadedMaterial[];
  onRemove: (id: string) => void;
  onClearAll?: () => void;
}

function getCategoryVisual(category: MaterialCategory) {
  switch (category) {
    case 'image':
      return {
        icon: ImageIcon,
        iconBg: 'bg-sky-100/90 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300',
        pill: 'bg-sky-50 text-sky-700 ring-sky-200/80 dark:bg-sky-500/15 dark:text-sky-300 dark:ring-sky-500/30',
        borderHover: 'hover:border-sky-300 dark:hover:border-sky-500/40',
      };
    case 'video':
      return {
        icon: Film,
        iconBg: 'bg-rose-100/90 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300',
        pill: 'bg-rose-50 text-rose-700 ring-rose-200/80 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-500/30',
        borderHover: 'hover:border-rose-300 dark:hover:border-rose-500/40',
      };
    case 'audio':
      return {
        icon: Music,
        iconBg: 'bg-violet-100/90 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300',
        pill: 'bg-violet-50 text-violet-700 ring-violet-200/80 dark:bg-violet-500/15 dark:text-violet-300 dark:ring-violet-500/30',
        borderHover: 'hover:border-violet-300 dark:hover:border-violet-500/40',
      };
    case 'pdf':
      return {
        icon: FileText,
        iconBg: 'bg-indigo-100/90 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300',
        pill: 'bg-indigo-50 text-indigo-700 ring-indigo-200/80 dark:bg-indigo-500/15 dark:text-indigo-300 dark:ring-indigo-500/30',
        borderHover: 'hover:border-indigo-300 dark:hover:border-indigo-500/40',
      };
    case 'presentation':
      return {
        icon: Presentation,
        iconBg: 'bg-amber-100/90 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300',
        pill: 'bg-amber-50 text-amber-800 ring-amber-200/80 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-500/30',
        borderHover: 'hover:border-amber-300 dark:hover:border-amber-500/40',
      };
    case 'spreadsheet':
      return {
        icon: FileSpreadsheet,
        iconBg: 'bg-emerald-100/90 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300',
        pill: 'bg-emerald-50 text-emerald-700 ring-emerald-200/80 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-500/30',
        borderHover: 'hover:border-emerald-300 dark:hover:border-emerald-500/40',
      };
    case 'code':
      return {
        icon: FileCode2,
        iconBg: 'bg-teal-100/90 text-teal-700 dark:bg-teal-500/20 dark:text-teal-300',
        pill: 'bg-teal-50 text-teal-700 ring-teal-200/80 dark:bg-teal-500/15 dark:text-teal-300 dark:ring-teal-500/30',
        borderHover: 'hover:border-teal-300 dark:hover:border-teal-500/40',
      };
    default:
      return {
        icon: FileText,
        iconBg: 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300',
        pill: 'bg-zinc-100 text-zinc-700 ring-zinc-200/80 dark:bg-zinc-800 dark:text-zinc-300 dark:ring-zinc-700',
        borderHover: 'hover:border-zinc-300 dark:hover:border-zinc-700',
      };
  }
}

export function FileChipList({ materials, onRemove, onClearAll }: FileChipListProps) {
  const [previewItem, setPreviewItem] = useState<UploadedMaterial | null>(null);

  useEffect(() => {
    if (!previewItem) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPreviewItem(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [previewItem]);

  if (materials.length === 0) return null;

  const totalBytes = materials.reduce((sum, item) => sum + item.size, 0);
  const readyCount = materials.filter((m) => m.status === 'ready').length;
  const errorCount = materials.filter((m) => m.status === 'error').length;

  return (
    <div className="mt-4 space-y-2.5">
      {/* Inventory Header Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-display font-bold text-zinc-800 dark:text-zinc-200">
            Inventaris File ({materials.length})
          </span>
          <span className="rounded-md bg-zinc-100 px-2 py-0.5 font-mono text-[11px] font-medium text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
            {formatFileSize(totalBytes)}
          </span>
          {readyCount > 0 && (
            <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 ring-1 ring-emerald-200/80 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-500/30">
              <CheckCircle2 className="h-3 w-3" />
              {readyCount} siap
            </span>
          )}
          {errorCount > 0 && (
            <span className="inline-flex items-center gap-1 rounded-md bg-rose-50 px-2 py-0.5 text-[10px] font-semibold text-rose-700 ring-1 ring-rose-200/80 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-500/30">
              <AlertCircle className="h-3 w-3" />
              {errorCount} gagal
            </span>
          )}
        </div>

        {onClearAll && materials.length >= 2 && (
          <button
            type="button"
            onClick={onClearAll}
            className="inline-flex min-h-[32px] items-center gap-1 rounded-xl px-2.5 py-1 text-[11px] font-semibold text-zinc-500 transition-colors hover:bg-rose-50 hover:text-rose-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 dark:text-zinc-400 dark:hover:bg-rose-500/10 dark:hover:text-rose-400"
          >
            <Trash2 className="h-3 w-3" />
            <span>Hapus Semua</span>
          </button>
        )}
      </div>

      {/* Equipped File Inventory Grid */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <AnimatePresence initial={false}>
          {materials.map((item) => {
            const visual = getCategoryVisual(item.category);
            const Icon = visual.icon;

            return (
              <motion.div
                key={item.id}
                layout
                initial={{ opacity: 0, scale: 0.95, y: 8 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.94, y: -4 }}
                transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                className={`group flex items-start gap-3 rounded-2xl border border-b-[3px] p-3 transition-all ${
                  item.status === 'error'
                    ? 'border-rose-300/90 border-b-rose-400/90 bg-rose-50/75 dark:border-rose-500/40 dark:border-b-rose-700/80 dark:bg-rose-950/30'
                    : item.wasTruncated
                      ? 'border-amber-300/90 border-b-amber-400/90 bg-amber-50/55 dark:border-amber-500/35 dark:border-b-amber-700/70 dark:bg-amber-950/20'
                      : `border-zinc-200/90 border-b-zinc-300/85 bg-white shadow-2xs dark:border-zinc-800 dark:border-b-zinc-950 dark:bg-zinc-950/70 ${visual.borderHover}`
                }`}
              >
                {/* Thumbnail (clickable preview) or Color-Coded Category Emblem */}
                {item.previewUrl ? (
                  <button
                    type="button"
                    onClick={() => setPreviewItem(item)}
                    aria-label={`Pratinjau gambar ${item.name}`}
                    className="group/thumb relative h-11 w-11 shrink-0 overflow-hidden rounded-xl border border-zinc-200/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:border-zinc-700"
                  >
                    <img
                      src={item.previewUrl}
                      alt={item.name}
                      className="h-full w-full object-cover transition-transform duration-200 group-hover/thumb:scale-110"
                    />
                    <span
                      aria-hidden="true"
                      className="absolute inset-0 flex items-center justify-center bg-zinc-950/45 text-white opacity-0 transition-opacity group-hover/thumb:opacity-100"
                    >
                      <Eye className="h-4 w-4" />
                    </span>
                  </button>
                ) : (
                  <div
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                      item.status === 'error'
                        ? 'bg-rose-100 text-rose-600 dark:bg-rose-500/20 dark:text-rose-300'
                        : visual.iconBg
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                )}

                {/* Metadata & Touch-Friendly Status */}
                <div className="min-w-0 flex-1">
                  <p
                    title={item.name}
                    className="truncate text-xs font-bold text-zinc-950 dark:text-zinc-50"
                  >
                    {item.name}
                  </p>

                  <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                    <span className={`rounded-md px-1.5 py-0.5 text-[10px] font-semibold ring-1 ${visual.pill}`}>
                      {getCategoryLabel(item.category)}
                    </span>
                    <span className="font-mono text-[10px]">{formatFileSize(item.size)}</span>

                    {item.status === 'ready' && (
                      <span className="inline-flex items-center gap-0.5 rounded-md bg-zinc-100 px-1.5 py-0.5 text-[10px] font-medium text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                        {item.isNativeMultimodal && (
                          <Sparkles className="h-2.5 w-2.5 text-indigo-500" />
                        )}
                        {item.isNativeMultimodal ? 'Media AI' : 'Teks'}
                      </span>
                    )}

                    {item.status === 'processing' && (
                      <span className="inline-flex items-center gap-1 font-medium text-indigo-600 dark:text-indigo-400">
                        <Loader2 className="h-3 w-3 animate-spin" />
                        <span>Memproses</span>
                      </span>
                    )}

                    {item.status === 'ready' && !item.wasTruncated && (
                      <CheckCircle2
                        aria-label="Siap diproses"
                        className="h-3.5 w-3.5 text-emerald-500"
                      />
                    )}
                  </div>

                  {/* Readable truncation notice (touch-accessible, not hidden in hover title) */}
                  {item.status === 'ready' && item.wasTruncated && (
                    <p className="mt-1.5 flex items-start gap-1 text-[11px] leading-snug text-amber-800 dark:text-amber-300">
                      <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0" />
                      <span>
                        Sebagian dipotong ({MAX_EXTRACTED_CHARS.toLocaleString('id-ID')} dari{' '}
                        {item.originalCharCount?.toLocaleString('id-ID')} karakter pertama dipakai).
                      </span>
                    </p>
                  )}

                  {/* Full readable error message (never truncated on mobile) */}
                  {item.status === 'error' && item.errorMessage && (
                    <p
                      role="alert"
                      className="mt-1.5 flex items-start gap-1 break-words text-[11px] leading-snug text-rose-700 dark:text-rose-300"
                    >
                      <AlertCircle className="mt-0.5 h-3 w-3 shrink-0" />
                      <span>{item.errorMessage}</span>
                    </p>
                  )}
                </div>

                {/* Ergonomic Remove Button (>= 36x36px) */}
                <button
                  type="button"
                  onClick={() => onRemove(item.id)}
                  aria-label={`Hapus ${item.name}`}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-zinc-400 transition-colors hover:bg-rose-50 hover:text-rose-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 dark:hover:bg-rose-500/15 dark:hover:text-rose-400"
                >
                  <X className="h-4 w-4" />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      {/* Quick Image Lightbox Preview Modal */}
      <AnimatePresence>
        {previewItem?.previewUrl && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Pratinjau ${previewItem.name}`}
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setPreviewItem(null)}
              className="fixed inset-0 bg-zinc-950/75 backdrop-blur-xs"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ type: 'spring', stiffness: 420, damping: 32 }}
              className="relative z-10 flex max-h-[85dvh] max-w-3xl flex-col overflow-hidden rounded-3xl border border-zinc-200 bg-white shadow-2xl dark:border-zinc-800 dark:bg-zinc-900"
            >
              <div className="flex items-center justify-between gap-3 border-b border-zinc-100 px-4 py-3 dark:border-zinc-800">
                <div className="min-w-0">
                  <p className="truncate font-display text-sm font-bold text-zinc-950 dark:text-zinc-50">
                    {previewItem.name}
                  </p>
                  <p className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                    {getCategoryLabel(previewItem.category)} · {formatFileSize(previewItem.size)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPreviewItem(null)}
                  aria-label="Tutup pratinjau gambar"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-zinc-200 text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:border-zinc-800 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="flex items-center justify-center overflow-auto bg-zinc-100/70 p-4 dark:bg-zinc-950">
                <img
                  src={previewItem.previewUrl}
                  alt={previewItem.name}
                  className="max-h-[68dvh] w-auto rounded-xl object-contain shadow-sm"
                />
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
