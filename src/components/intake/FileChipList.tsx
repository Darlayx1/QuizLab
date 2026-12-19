import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  FileCode2,
  FileSpreadsheet,
  FileText,
  Film,
  Image as ImageIcon,
  Loader2,
  Music,
  Presentation,
  X,
} from 'lucide-react';
import { formatFileSize, getCategoryLabel, MAX_EXTRACTED_CHARS } from '../../services/fileProcessor';
import type { MaterialCategory, UploadedMaterial } from '../../types/quiz';

interface FileChipListProps {
  materials: UploadedMaterial[];
  onRemove: (id: string) => void;
}

function getCategoryIcon(category: MaterialCategory) {
  switch (category) {
    case 'image':
      return ImageIcon;
    case 'video':
      return Film;
    case 'audio':
      return Music;
    case 'presentation':
      return Presentation;
    case 'spreadsheet':
      return FileSpreadsheet;
    case 'code':
      return FileCode2;
    default:
      return FileText;
  }
}

export function FileChipList({ materials, onRemove }: FileChipListProps) {
  if (materials.length === 0) return null;

  return (
    <div className="mt-4 space-y-2">
      <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
        <span className="font-medium">File terlampir ({materials.length})</span>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <AnimatePresence initial={false}>
          {materials.map((item) => {
            const Icon = getCategoryIcon(item.category);
            return (
              <motion.div
                key={item.id}
                layout
                initial={{ opacity: 0, scale: 0.96, y: 6 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: -4 }}
                transition={{ duration: 0.18 }}
                className={`group flex items-center gap-3 rounded-xl border p-2.5 transition-colors ${
                  item.status === 'error'
                    ? 'border-rose-200 bg-rose-50/70 dark:border-rose-500/30 dark:bg-rose-950/30'
                    : item.wasTruncated
                      ? 'border-amber-200 bg-amber-50/50 dark:border-amber-500/30 dark:bg-amber-950/20'
                      : 'border-zinc-200/90 bg-white dark:border-zinc-800 dark:bg-zinc-900/80'
                }`}
              >
                {/* Thumbnail or Category Icon */}
                {item.previewUrl ? (
                  <img
                    src={item.previewUrl}
                    alt={item.name}
                    className="h-10 w-10 shrink-0 rounded-lg border border-zinc-200/80 object-cover dark:border-zinc-700"
                  />
                ) : (
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                    <Icon className="h-4.5 w-4.5" />
                  </div>
                )}

                {/* Metadata */}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-medium text-zinc-900 dark:text-zinc-100">
                    {item.name}
                  </p>
                  <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                    <span>{getCategoryLabel(item.category)}</span>
                    <span>·</span>
                    <span className="font-mono">{formatFileSize(item.size)}</span>
                    {item.status === 'processing' && (
                      <Loader2 className="h-3 w-3 animate-spin text-indigo-500" />
                    )}
                    {item.status === 'ready' && !item.wasTruncated && (
                      <CheckCircle2 className="h-3 w-3 text-emerald-500" />
                    )}
                    {item.status === 'ready' && item.wasTruncated && (
                      <span
                        title={`Teks asli ${item.originalCharCount?.toLocaleString('id-ID')} karakter dipotong menjadi ${MAX_EXTRACTED_CHARS.toLocaleString('id-ID')} karakter pertama agar sesuai batas konteks optimal.`}
                        className="inline-flex items-center gap-1 rounded-md bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800 dark:bg-amber-500/20 dark:text-amber-300"
                      >
                        <AlertTriangle className="h-2.5 w-2.5" />
                        Sebagian dipotong
                      </span>
                    )}
                    {item.status === 'error' && (
                      <AlertCircle className="h-3 w-3 text-rose-500" />
                    )}
                  </div>
                  {item.errorMessage && (
                    <p className="mt-0.5 truncate text-[11px] text-rose-600 dark:text-rose-400">
                      {item.errorMessage}
                    </p>
                  )}
                </div>

                {/* Remove button */}
                <button
                  type="button"
                  onClick={() => onRemove(item.id)}
                  aria-label={`Hapus ${item.name}`}
                  className="rounded-lg p-1.5 text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </div>
  );
}
