import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  AlertTriangle,
  Check,
  Copy,
  ExternalLink,
  FileCode2,
  FileSpreadsheet,
  FileText,
  Film,
  Image as ImageIcon,
  Loader2,
  Music,
  Presentation,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { EASE_PREMIUM, SPRING_SNAPPY } from '../../constants/motion';
import { useDeviceProfile } from '../../hooks/useDeviceProfile';
import {
  MAX_EXTRACTED_CHARS,
  formatFileSize,
  getCategoryLabel,
} from '../../services/fileProcessor';
import type { MaterialCategory, UploadedMaterial } from '../../types/quiz';
import { SwipeableSheet } from '../ui/SwipeableSheet';

interface AttachmentViewerModalProps {
  material: UploadedMaterial | null;
  onClose: () => void;
  onRemove?: (id: string) => void;
}

export function getAttachmentCategoryVisual(category: MaterialCategory) {
  switch (category) {
    case 'image':
      return {
        icon: ImageIcon,
        iconBg: 'bg-sky-100/90 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300',
        pill: 'bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300',
      };
    case 'video':
      return {
        icon: Film,
        iconBg: 'bg-rose-100/90 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300',
        pill: 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300',
      };
    case 'audio':
      return {
        icon: Music,
        iconBg: 'bg-violet-100/90 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300',
        pill: 'bg-violet-50 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300',
      };
    case 'pdf':
      return {
        icon: FileText,
        iconBg: 'bg-indigo-100/90 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300',
        pill: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300',
      };
    case 'presentation':
      return {
        icon: Presentation,
        iconBg: 'bg-amber-100/90 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300',
        pill: 'bg-amber-50 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300',
      };
    case 'spreadsheet':
      return {
        icon: FileSpreadsheet,
        iconBg: 'bg-emerald-100/90 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300',
        pill: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
      };
    case 'code':
      return {
        icon: FileCode2,
        iconBg: 'bg-teal-100/90 text-teal-700 dark:bg-teal-500/20 dark:text-teal-300',
        pill: 'bg-teal-50 text-teal-700 dark:bg-teal-500/15 dark:text-teal-300',
      };
    default:
      return {
        icon: FileText,
        iconBg: 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300',
        pill: 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300',
      };
  }
}

export function AttachmentViewerModal({
  material,
  onClose,
  onRemove,
}: AttachmentViewerModalProps) {
  const [objectUrl, setObjectUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const device = useDeviceProfile();

  // Create on-demand object URL for video/audio/pdf when modal opens; revoke on close
  useEffect(() => {
    setCopied(false);
    if (!material || material.status !== 'ready') {
      setObjectUrl(null);
      return;
    }

    if (material.previewUrl) {
      setObjectUrl(material.previewUrl);
      return;
    }

    if (
      material.category === 'video' ||
      material.category === 'audio' ||
      material.category === 'pdf'
    ) {
      if (typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
        const created = URL.createObjectURL(material.file);
        setObjectUrl(created);
        return () => {
          URL.revokeObjectURL(created);
        };
      }
    }

    setObjectUrl(null);
  }, [material]);

  // Escape close & body scroll lock
  useEffect(() => {
    if (!material) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [material, onClose]);

  const handleCopyText = async () => {
    if (!material?.extractedText) return;
    try {
      await navigator.clipboard.writeText(material.extractedText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard write restrictions
    }
  };

  const visual = material ? getAttachmentCategoryVisual(material.category) : null;
  const Icon = visual?.icon ?? FileText;
  const isMonospaceDoc =
    material?.category === 'code' || material?.category === 'spreadsheet';

  return (
    <SwipeableSheet
      open={Boolean(material && visual)}
      mode={device.isMobile ? 'sheet' : 'modal'}
      onClose={onClose}
      ariaLabelledBy="attachment-viewer-title"
      backdropClassName="bg-zinc-950/50 backdrop-blur-sm"
      panelClassName="flex max-h-[88dvh] w-full max-w-3xl flex-col overflow-hidden rounded-t-3xl border border-zinc-200 bg-white sm:rounded-3xl dark:border-zinc-800 dark:bg-zinc-900"
    >
      {material && visual && (
        <>
          {/* Header */}
            <div className="flex items-center justify-between gap-3 border-b border-zinc-100 px-5 py-3.5 dark:border-zinc-800">
              <div className="flex min-w-0 items-center gap-3">
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                    material.status === 'error'
                      ? 'bg-rose-100 text-rose-600 dark:bg-rose-500/20 dark:text-rose-300'
                      : visual.iconBg
                  }`}
                >
                  <Icon className="h-4.5 w-4.5" />
                </span>
                <div className="min-w-0">
                  <h2
                    id="attachment-viewer-title"
                    title={material.name}
                    className="truncate font-display text-sm font-bold text-zinc-950 sm:text-base dark:text-zinc-50"
                  >
                    {material.name}
                  </h2>
                  <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                    <span className={`rounded-md px-1.5 py-0.5 text-[10px] font-semibold ${visual.pill}`}>
                      {getCategoryLabel(material.category)}
                    </span>
                    <span className="font-mono">{formatFileSize(material.size)}</span>
                    {material.status === 'ready' && (
                      <>
                        <span>·</span>
                        <span>{material.isNativeMultimodal ? 'Media AI' : 'Teks diekstrak'}</span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                {objectUrl && (
                  <motion.a
                    whileTap={{ scale: 0.95 }}
                    transition={SPRING_SNAPPY}
                    href={objectUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[var(--bg-surface)] px-2.5 text-xs font-semibold text-zinc-700 transition-colors hover:bg-zinc-200/80 hover:text-indigo-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-indigo-300"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Buka</span>
                  </motion.a>
                )}

                {material.extractedText && (
                  <motion.button
                    whileTap={{ scale: 0.94 }}
                    transition={SPRING_SNAPPY}
                    type="button"
                    onClick={handleCopyText}
                    className={`inline-flex h-9 items-center gap-1.5 rounded-xl px-2.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                      copied
                        ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
                        : 'bg-[var(--bg-surface)] text-zinc-700 hover:bg-zinc-200/80 hover:text-indigo-600 dark:text-zinc-300 dark:hover:bg-zinc-800'
                    }`}
                  >
                    <AnimatePresence mode="wait" initial={false}>
                      {copied ? (
                        <motion.span
                          key="copied"
                          initial={{ scale: 0.7, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          exit={{ scale: 0.7, opacity: 0 }}
                          transition={SPRING_SNAPPY}
                          className="inline-flex items-center gap-1.5"
                        >
                          <Check className="h-3.5 w-3.5 text-emerald-500" />
                          <span className="hidden sm:inline">Tersalin</span>
                        </motion.span>
                      ) : (
                        <motion.span
                          key="copy"
                          initial={{ scale: 0.7, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          exit={{ scale: 0.7, opacity: 0 }}
                          transition={SPRING_SNAPPY}
                          className="inline-flex items-center gap-1.5"
                        >
                          <Copy className="h-3.5 w-3.5" />
                          <span className="hidden sm:inline">Salin</span>
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </motion.button>
                )}

                {onRemove && (
                  <motion.button
                    whileHover={{ scale: 1.06 }}
                    whileTap={{ scale: 0.92 }}
                    transition={SPRING_SNAPPY}
                    type="button"
                    onClick={() => {
                      onRemove(material.id);
                      onClose();
                    }}
                    aria-label={`Hapus ${material.name}`}
                    className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--bg-surface)] text-zinc-500 transition-colors hover:bg-rose-50 hover:text-rose-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 dark:hover:bg-rose-500/15 dark:hover:text-rose-400"
                  >
                    <Trash2 className="h-4 w-4" />
                  </motion.button>
                )}

                <motion.button
                  whileHover={{ scale: 1.06, rotate: 90 }}
                  whileTap={{ scale: 0.92 }}
                  transition={SPRING_SNAPPY}
                  type="button"
                  onClick={onClose}
                  aria-label="Tutup pratinjau lampiran"
                  className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--bg-surface)] text-zinc-500 transition-colors hover:bg-zinc-200/80 hover:text-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                >
                  <X className="h-4 w-4" />
                </motion.button>
              </div>
            </div>

            {/* Viewer Body */}
            <div className="flex-1 overflow-y-auto bg-[var(--bg-surface)] p-4 sm:p-5">
              {material.status === 'processing' && (
                <div className="flex flex-col items-center justify-center py-14 text-center">
                  <Loader2 className="h-7 w-7 animate-spin text-indigo-500" />
                  <p className="mt-3 text-sm font-medium text-zinc-700 dark:text-zinc-300">
                    Sedang memproses isi file...
                  </p>
                </div>
              )}

              {material.status === 'error' && (
                <div className="rounded-2xl border border-rose-200 bg-rose-50/80 p-5 dark:border-rose-500/30 dark:bg-rose-950/35">
                  <div className="flex items-start gap-3">
                    <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-500" />
                    <div>
                      <p className="text-sm font-bold text-rose-900 dark:text-rose-200">
                        File tidak dapat diproses
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-rose-700 dark:text-rose-300">
                        {material.errorMessage ?? 'Terjadi kesalahan saat membaca file ini.'}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {material.status === 'ready' && material.category === 'image' && objectUrl && (
                <div className="flex items-center justify-center">
                  <motion.img
                    initial={{ opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.28, ease: EASE_PREMIUM }}
                    src={objectUrl}
                    alt={material.name}
                    className="max-h-[66dvh] w-auto rounded-2xl object-contain"
                  />
                </div>
              )}

              {material.status === 'ready' && material.category === 'video' && objectUrl && (
                <div className="flex items-center justify-center">
                  <video
                    controls
                    playsInline
                    src={objectUrl}
                    className="max-h-[64dvh] w-full rounded-2xl bg-black"
                  />
                </div>
              )}

              {material.status === 'ready' && material.category === 'audio' && objectUrl && (
                <div className="mx-auto flex max-w-lg flex-col items-center rounded-2xl bg-white p-6 text-center dark:bg-zinc-900">
                  <div className="flex items-end gap-2">
                    <div aria-hidden="true" className="flex h-10 items-end gap-1 pb-1">
                      {[0.45, 0.9, 0.6].map((h, i) => (
                        <motion.span
                          key={`eq-l-${i}`}
                          animate={{ scaleY: [0.35, h, 0.4] }}
                          transition={{
                            duration: 1.2 + i * 0.2,
                            repeat: Infinity,
                            ease: 'easeInOut',
                            delay: i * 0.14,
                          }}
                          style={{ transformOrigin: 'bottom' }}
                          className="h-8 w-1 rounded-full bg-violet-400/70 dark:bg-violet-400/60"
                        />
                      ))}
                    </div>
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-100 text-violet-600 dark:bg-violet-500/20 dark:text-violet-300">
                      <Music className="h-7 w-7" />
                    </div>
                    <div aria-hidden="true" className="flex h-10 items-end gap-1 pb-1">
                      {[0.65, 0.95, 0.4].map((h, i) => (
                        <motion.span
                          key={`eq-r-${i}`}
                          animate={{ scaleY: [0.35, h, 0.4] }}
                          transition={{
                            duration: 1.15 + i * 0.22,
                            repeat: Infinity,
                            ease: 'easeInOut',
                            delay: i * 0.16,
                          }}
                          style={{ transformOrigin: 'bottom' }}
                          className="h-8 w-1 rounded-full bg-violet-400/70 dark:bg-violet-400/60"
                        />
                      ))}
                    </div>
                  </div>
                  <p className="mt-3 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                    {material.name}
                  </p>
                  <audio controls src={objectUrl} className="mt-4 w-full" />
                </div>
              )}

              {material.status === 'ready' && material.category === 'pdf' && objectUrl && (
                <div className="overflow-hidden rounded-2xl bg-white dark:bg-zinc-900">
                  <iframe
                    src={objectUrl}
                    title={material.name}
                    className="h-[64dvh] w-full"
                  />
                </div>
              )}

              {material.status === 'ready' && material.extractedText && (
                <div className="space-y-3">
                  {material.wasTruncated && (
                    <div className="flex items-start gap-2 rounded-xl border border-amber-200/90 bg-amber-50/85 px-3.5 py-2.5 text-xs text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300">
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>
                        Sebagian isi dipotong untuk menjaga batas konteks optimal (
                        {MAX_EXTRACTED_CHARS.toLocaleString('id-ID')} dari{' '}
                        {material.originalCharCount?.toLocaleString('id-ID')} karakter pertama
                        digunakan).
                      </span>
                    </div>
                  )}

                  <div className="rounded-2xl bg-white p-4 dark:bg-zinc-950">
                    <pre
                      className={`max-h-[56dvh] overflow-auto whitespace-pre-wrap break-words text-xs leading-relaxed text-zinc-800 sm:text-[13px] dark:text-zinc-200 ${
                        isMonospaceDoc ? 'font-mono' : 'font-sans'
                      }`}
                    >
                      {material.extractedText}
                    </pre>
                  </div>
                </div>
              )}
            </div>
        </>
      )}
    </SwipeableSheet>
  );
}
