import {
  FileCode2,
  FileSpreadsheet,
  FileText,
  Film,
  Image as ImageIcon,
  Music,
  Presentation,
  UploadCloud,
} from 'lucide-react';
import { useRef, useState } from 'react';
import { ACCEPTED_FILE_EXTENSIONS } from '../../constants/presets';

interface FileDropzoneProps {
  onFilesSelected: (files: File[]) => void;
  disabled?: boolean;
}

const FORMAT_BADGES = [
  { icon: ImageIcon, label: 'Gambar' },
  { icon: Film, label: 'Video' },
  { icon: Music, label: 'Audio' },
  { icon: FileText, label: 'PDF & DOCX' },
  { icon: Presentation, label: 'PPTX' },
  { icon: FileSpreadsheet, label: 'XLSX & CSV' },
  { icon: FileCode2, label: 'Kode & Teks' },
] as const;

export function FileDropzone({ onFilesSelected, disabled }: FileDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    if (!disabled) setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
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
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      onClick={() => !disabled && inputRef.current?.click()}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if ((e.key === 'Enter' || e.key === ' ') && !disabled) {
          e.preventDefault();
          inputRef.current?.click();
        }
      }}
      className={`group relative cursor-pointer rounded-2xl border border-dashed p-5 text-center transition-all duration-200 sm:p-6 ${
        isDragging
          ? 'border-indigo-500 bg-indigo-50/70 shadow-sm ring-4 ring-indigo-500/10 dark:border-indigo-400 dark:bg-indigo-500/10'
          : 'border-zinc-300/90 bg-zinc-50/60 hover:border-zinc-400 hover:bg-zinc-100/60 dark:border-zinc-700/90 dark:bg-zinc-900/40 dark:hover:border-zinc-600 dark:hover:bg-zinc-900/80'
      }`}
    >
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

      <div className="mx-auto flex flex-col items-center">
        <div
          className={`flex h-11 w-11 items-center justify-center rounded-2xl border transition-all duration-200 ${
            isDragging
              ? 'scale-105 border-indigo-400 bg-indigo-500 text-white'
              : 'border-zinc-200/90 bg-white text-zinc-700 shadow-2xs group-hover:scale-105 group-hover:border-zinc-300 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200'
          }`}
        >
          <UploadCloud className="h-5 w-5" />
        </div>

        <p className="mt-3 text-sm font-medium text-zinc-900 dark:text-zinc-100">
          {isDragging ? 'Lepaskan file di sini' : 'Tarik & lepas file, atau klik untuk memilih'}
        </p>
        <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
          Mendukung banyak file sekaligus · Bisa juga tempel gambar dengan{' '}
          <kbd className="rounded border border-zinc-200 bg-white px-1.5 py-0.5 font-mono text-[10px] text-zinc-600 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
            Ctrl+V
          </kbd>
        </p>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-1.5">
          {FORMAT_BADGES.map(({ icon: Icon, label }) => (
            <span
              key={label}
              className="inline-flex items-center gap-1 rounded-full border border-zinc-200/80 bg-white/90 px-2.5 py-1 text-[11px] font-medium text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900/90 dark:text-zinc-400"
            >
              <Icon className="h-3 w-3 text-zinc-400 dark:text-zinc-500" />
              {label}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
