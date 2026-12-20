import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, AlertTriangle, Loader2, X } from 'lucide-react';
import { formatFileSize, getCategoryLabel } from '../../services/fileProcessor';
import type { UploadedMaterial } from '../../types/quiz';
import { getAttachmentCategoryVisual } from './AttachmentViewerModal';

interface AttachmentStripProps {
  materials: UploadedMaterial[];
  onSelect: (item: UploadedMaterial) => void;
  onRemove: (id: string) => void;
}

export function AttachmentStrip({
  materials,
  onSelect,
  onRemove,
}: AttachmentStripProps) {
  if (materials.length === 0) return null;

  return (
    <motion.div
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: 'auto' }}
      exit={{ opacity: 0, height: 0 }}
      transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
      className="overflow-hidden border-b border-zinc-100/90 dark:border-zinc-800/80"
    >
      <div
        aria-label="Daftar lampiran terunggah"
        className="flex items-center gap-2 overflow-x-auto px-3.5 pb-3 pt-3.5 sm:flex-wrap sm:overflow-visible sm:px-4"
      >
        <AnimatePresence initial={false}>
          {materials.map((item) => {
            const visual = getAttachmentCategoryVisual(item.category);
            const Icon = visual.icon;
            const isError = item.status === 'error';

            return (
              <motion.div
                key={item.id}
                layout
                initial={{ opacity: 0, scale: 0.92, y: 4 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9, y: -4 }}
                transition={{ type: 'spring', stiffness: 440, damping: 30 }}
                className={`group relative flex shrink-0 items-center rounded-2xl border border-b-2 transition-all ${
                  isError
                    ? 'border-rose-300/90 border-b-rose-400/90 bg-rose-50/80 dark:border-rose-500/40 dark:border-b-rose-700/80 dark:bg-rose-950/35'
                    : item.wasTruncated
                      ? 'border-amber-300/90 border-b-amber-400/90 bg-amber-50/60 dark:border-amber-500/35 dark:border-b-amber-700/80 dark:bg-amber-950/25'
                      : 'border-zinc-200/90 border-b-zinc-300/80 bg-zinc-50/80 hover:border-indigo-300 hover:bg-white dark:border-zinc-800 dark:border-b-zinc-950 dark:bg-zinc-950/80 dark:hover:border-indigo-500/45 dark:hover:bg-zinc-900'
                }`}
              >
                {/* Clickable preview trigger */}
                <button
                  type="button"
                  onClick={() => onSelect(item)}
                  aria-label={`Buka pratinjau ${item.name}`}
                  className="flex min-w-0 items-center gap-2.5 rounded-l-2xl py-1.5 pl-2 pr-1.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-500"
                >
                  {item.previewUrl ? (
                    <img
                      src={item.previewUrl}
                      alt={item.name}
                      className="h-9 w-9 shrink-0 rounded-xl border border-zinc-200/80 object-cover dark:border-zinc-700"
                    />
                  ) : (
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                        isError
                          ? 'bg-rose-100 text-rose-600 dark:bg-rose-500/20 dark:text-rose-300'
                          : visual.iconBg
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                  )}

                  <div className="min-w-0 max-w-[136px] sm:max-w-[164px]">
                    <p className="truncate text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                      {item.name}
                    </p>
                    <div className="mt-0.5 flex items-center gap-1 text-[10px] text-zinc-500 dark:text-zinc-400">
                      {item.status === 'processing' ? (
                        <>
                          <Loader2 className="h-2.5 w-2.5 animate-spin text-indigo-500" />
                          <span>Memproses...</span>
                        </>
                      ) : isError ? (
                        <>
                          <AlertCircle className="h-2.5 w-2.5 shrink-0 text-rose-500" />
                          <span className="truncate font-medium text-rose-600 dark:text-rose-400">
                            Gagal dibaca
                          </span>
                        </>
                      ) : (
                        <>
                          <span className="truncate">{getCategoryLabel(item.category)}</span>
                          <span>·</span>
                          <span className="shrink-0 font-mono">{formatFileSize(item.size)}</span>
                          {item.wasTruncated && (
                            <AlertTriangle
                              aria-label="Sebagian isi dipotong"
                              className="h-2.5 w-2.5 shrink-0 text-amber-500"
                            />
                          )}
                        </>
                      )}
                    </div>
                  </div>
                </button>

                {/* Remove button (sibling button, valid HTML5) */}
                <button
                  type="button"
                  onClick={() => onRemove(item.id)}
                  aria-label={`Hapus ${item.name}`}
                  className="mr-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-xl text-zinc-400 transition-colors hover:bg-rose-50 hover:text-rose-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 dark:hover:bg-rose-500/15 dark:hover:text-rose-400"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}
