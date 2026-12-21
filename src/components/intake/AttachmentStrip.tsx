import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, AlertTriangle, Loader2, X } from 'lucide-react';
import { ERROR_SHAKE_ANIMATE, SPRING_SNAPPY } from '../../constants/motion';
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
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
      className="overflow-hidden border-b border-zinc-200/75 dark:border-zinc-800/80"
    >
      <div
        aria-label="Daftar lampiran terunggah"
        className="flex items-center gap-2 overflow-x-auto px-3.5 pb-3 pt-3.5 sm:flex-wrap sm:overflow-visible sm:px-4"
      >
        <AnimatePresence mode="popLayout" initial={false}>
          {materials.map((item) => {
            const visual = getAttachmentCategoryVisual(item.category);
            const Icon = visual.icon;
            const isError = item.status === 'error';
            const isProcessing = item.status === 'processing';

            return (
              <motion.div
                key={item.id}
                layout
                initial={{ opacity: 0, scale: 0.88, y: 6 }}
                animate={
                  isError
                    ? { ...ERROR_SHAKE_ANIMATE, opacity: 1, scale: 1, y: 0 }
                    : { opacity: 1, scale: 1, y: 0 }
                }
                exit={{ opacity: 0, scale: 0.84, y: -4 }}
                whileHover={{ y: -1 }}
                transition={SPRING_SNAPPY}
                className={`group relative flex shrink-0 items-center overflow-hidden rounded-2xl transition-colors ${
                  isProcessing ? 'shimmer-skeleton' : ''
                } ${
                  isError
                    ? 'bg-rose-50 ring-1 ring-rose-200/80 dark:bg-rose-950/40 dark:ring-rose-500/35'
                    : item.wasTruncated
                      ? 'bg-amber-50 ring-1 ring-amber-200/80 dark:bg-amber-950/30 dark:ring-amber-500/35'
                      : 'bg-white hover:bg-zinc-50 dark:bg-zinc-950 dark:hover:bg-zinc-900'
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
                    <span className="h-9 w-9 shrink-0 overflow-hidden rounded-xl">
                      <img
                        src={item.previewUrl}
                        alt={item.name}
                        className="h-9 w-9 object-cover transition-transform duration-300 group-hover:scale-110"
                      />
                    </span>
                  ) : (
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-transform duration-200 group-hover:-rotate-3 group-hover:scale-105 ${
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

                {/* Remove button */}
                <motion.button
                  whileHover={{ scale: 1.08, rotate: 90 }}
                  whileTap={{ scale: 0.86 }}
                  transition={SPRING_SNAPPY}
                  type="button"
                  onClick={() => onRemove(item.id)}
                  aria-label={`Hapus ${item.name}`}
                  className="mr-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-xl text-zinc-400 transition-colors hover:bg-rose-50 hover:text-rose-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 dark:hover:bg-rose-500/15 dark:hover:text-rose-400"
                >
                  <X className="h-3.5 w-3.5" />
                </motion.button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}
