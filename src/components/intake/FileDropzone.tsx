import { motion } from 'framer-motion';
import {
  FileCode2,
  FileSpreadsheet,
  FileText,
  Film,
  Image as ImageIcon,
  Music,
  Sparkles,
  UploadCloud,
} from 'lucide-react';
import { useRef, useState } from 'react';
import { ACCEPTED_FILE_EXTENSIONS } from '../../constants/presets';

interface FileDropzoneProps {
  onFilesSelected: (files: File[]) => void;
  disabled?: boolean;
  hasFiles?: boolean;
}

const FORMAT_BADGES = [
  {
    icon: ImageIcon,
    label: 'Gambar',
    pill: 'bg-sky-50/90 text-sky-700 ring-sky-200/80 dark:bg-sky-500/12 dark:text-sky-300 dark:ring-sky-500/25',
  },
  {
    icon: Film,
    label: 'Video',
    pill: 'bg-rose-50/90 text-rose-700 ring-rose-200/80 dark:bg-rose-500/12 dark:text-rose-300 dark:ring-rose-500/25',
  },
  {
    icon: Music,
    label: 'Audio',
    pill: 'bg-violet-50/90 text-violet-700 ring-violet-200/80 dark:bg-violet-500/12 dark:text-violet-300 dark:ring-violet-500/25',
  },
  {
    icon: FileText,
    label: 'PDF & Dokumen',
    pill: 'bg-indigo-50/90 text-indigo-700 ring-indigo-200/80 dark:bg-indigo-500/12 dark:text-indigo-300 dark:ring-indigo-500/25',
  },
  {
    icon: FileSpreadsheet,
    label: 'Slide & Tabel',
    pill: 'bg-amber-50/90 text-amber-800 ring-amber-200/80 dark:bg-amber-500/12 dark:text-amber-300 dark:ring-amber-500/25',
  },
  {
    icon: FileCode2,
    label: 'Kode & Teks',
    pill: 'bg-emerald-50/90 text-emerald-700 ring-emerald-200/80 dark:bg-emerald-500/12 dark:text-emerald-300 dark:ring-emerald-500/25',
  },
] as const;

export function FileDropzone({
  onFilesSelected,
  disabled = false,
  hasFiles = false,
}: FileDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const dragDepthRef = useRef(0);
  const [isDragging, setIsDragging] = useState(false);

  const handleDragEnter = (e: React.DragEvent) => {
    e.preventDefault();
    if (disabled) return;
    dragDepthRef.current += 1;
    setIsDragging(true);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    if (!disabled && !isDragging) {
      setIsDragging(true);
    }
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
    if (dragDepthRef.current === 0) {
      setIsDragging(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    dragDepthRef.current = 0;
    setIsDragging(false);
    if (disabled) return;
    const dropped = Array.from(e.dataTransfer.files);
    if (dropped.length > 0) {
      onFilesSelected(dropped);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = e.target.files ? Array.from(e.target.files) : [];
    if (picked.length > 0) {
      onFilesSelected(picked);
    }
    e.target.value = '';
  };

  return (
    <div
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      onClick={() => !disabled && inputRef.current?.click()}
      role="button"
      tabIndex={disabled ? -1 : 0}
      aria-disabled={disabled}
      aria-label="Unggah atau seret file materi multimodal"
      onKeyDown={(e) => {
        if ((e.key === 'Enter' || e.key === ' ') && !disabled) {
          e.preventDefault();
          inputRef.current?.click();
        }
      }}
      className={`group relative cursor-pointer overflow-hidden rounded-2xl border-2 border-dashed transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-zinc-900 ${
        hasFiles ? 'px-4 py-4 sm:px-5 sm:py-4' : 'px-4 py-5 sm:px-6 sm:py-6'
      } ${
        isDragging
          ? 'scale-[1.01] border-indigo-500 bg-gradient-to-br from-indigo-50 via-violet-50/60 to-sky-50/50 shadow-[0_12px_30px_-10px_rgba(79,70,229,0.28)] ring-4 ring-indigo-500/15 dark:border-indigo-400 dark:from-indigo-500/18 dark:via-violet-500/12 dark:to-sky-500/10'
          : 'border-zinc-300/90 bg-gradient-to-b from-zinc-50/80 to-white hover:border-indigo-400/80 hover:from-indigo-50/35 hover:to-white dark:border-zinc-700/85 dark:from-zinc-950/75 dark:to-zinc-900/50 dark:hover:border-indigo-500/55 dark:hover:from-indigo-950/25'
      } ${disabled ? 'pointer-events-none opacity-50' : ''}`}
    >
      {/* Subtle corner glow accent */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -right-12 -top-12 h-32 w-32 rounded-full blur-2xl transition-opacity duration-300 ${
          isDragging
            ? 'bg-indigo-500/25 opacity-100'
            : 'bg-indigo-500/10 opacity-0 group-hover:opacity-100 dark:bg-indigo-400/15'
        }`}
      />

      <input
        ref={inputRef}
        type="file"
        multiple
        accept={ACCEPTED_FILE_EXTENSIONS}
        onChange={handleInputChange}
        disabled={disabled}
        className="hidden"
        aria-label="Unggah file materi"
      />

      {hasFiles ? (
        /* Sleek Compact Arena when files are already equipped */
        <div className="relative flex flex-col items-center justify-between gap-3 text-center sm:flex-row sm:text-left">
          <div className="flex items-center gap-3">
            <motion.div
              animate={isDragging ? { y: -3, scale: 1.08 } : { y: 0, scale: 1 }}
              transition={{ type: 'spring', stiffness: 420, damping: 24 }}
              className={`tactile-key flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${
                isDragging
                  ? 'border-indigo-600 border-b-indigo-800 bg-indigo-600 text-white'
                  : 'border-zinc-200 border-b-zinc-300 bg-white text-indigo-600 group-hover:border-indigo-300 dark:border-zinc-700 dark:border-b-zinc-950 dark:bg-zinc-900 dark:text-indigo-400'
              }`}
            >
              <UploadCloud className="h-4.5 w-4.5" />
            </motion.div>
            <div>
              <p className="font-display text-sm font-bold text-zinc-900 dark:text-zinc-100">
                {isDragging ? 'Lepaskan untuk menambahkan file' : 'Tambah file materi lainnya'}
              </p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Tarik & lepas atau klik untuk memilih
                <span className="hidden sm:inline">
                  {' '}
                  · Tempel cepat dengan{' '}
                  <kbd className="rounded-md border border-zinc-200 bg-white px-1.5 py-0.5 font-mono text-[10px] font-semibold text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200">
                    Ctrl+V
                  </kbd>
                </span>
              </p>
            </div>
          </div>

          <span className="tactile-key inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-xl border border-zinc-200 border-b-zinc-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-zinc-700 transition-colors group-hover:border-indigo-300 group-hover:text-indigo-600 dark:border-zinc-700 dark:border-b-zinc-950 dark:bg-zinc-900 dark:text-zinc-200 dark:group-hover:border-indigo-500/50 dark:group-hover:text-indigo-300">
            <Sparkles className="h-3.5 w-3.5 text-indigo-500" />
            <span>Pilih File</span>
          </span>
        </div>
      ) : (
        /* Full Interactive Multimodal Portal */
        <div className="relative mx-auto flex flex-col items-center text-center">
          <motion.div
            animate={isDragging ? { y: -4, scale: 1.08 } : { y: 0, scale: 1 }}
            transition={{ type: 'spring', stiffness: 420, damping: 24 }}
            className={`tactile-key flex h-12 w-12 items-center justify-center rounded-2xl border transition-all duration-200 ${
              isDragging
                ? 'border-indigo-600 border-b-indigo-800 bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-[0_8px_20px_-4px_rgba(79,70,229,0.55)]'
                : 'border-indigo-200/90 border-b-indigo-300/90 bg-white text-indigo-600 shadow-xs group-hover:-translate-y-0.5 group-hover:border-indigo-400 group-hover:bg-indigo-50/40 dark:border-indigo-500/35 dark:border-b-zinc-950 dark:bg-zinc-900 dark:text-indigo-400'
            }`}
          >
            <UploadCloud className="h-5.5 w-5.5" />
          </motion.div>

          <p className="mt-3 font-display text-sm font-bold text-zinc-950 sm:text-[15px] dark:text-zinc-50">
            {isDragging
              ? 'Lepaskan file untuk masuk ke deck materi!'
              : 'Jatuhkan file ke sini, atau klik untuk memilih'}
          </p>

          <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
            Mendukung banyak file sekaligus (maks 100 MB/file)
            <span className="hidden sm:inline">
              {' '}
              · Bisa tempel gambar dengan{' '}
              <kbd className="rounded-md border border-zinc-200/90 bg-white px-1.5 py-0.5 font-mono text-[10px] font-semibold text-zinc-700 shadow-2xs dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200">
                Ctrl+V
              </kbd>
            </span>
          </p>

          {/* Symmetrical 6-Chip Color-Coded Format Matrix (2x3 mobile, 3x2 / 6-row desktop — zero orphans) */}
          <div className="mt-4 grid w-full max-w-lg grid-cols-2 gap-1.5 sm:grid-cols-3">
            {FORMAT_BADGES.map(({ icon: Icon, label, pill }) => (
              <span
                key={label}
                className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[11px] font-semibold ring-1 transition-transform duration-150 group-hover:scale-[1.01] ${pill}`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{label}</span>
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
