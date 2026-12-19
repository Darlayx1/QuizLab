import { motion } from 'framer-motion';
import { ArrowRight, Sparkles } from 'lucide-react';
import { useEffect, useRef } from 'react';
import type { UploadedMaterial } from '../../types/quiz';
import { FileChipList } from './FileChipList';
import { FileDropzone } from './FileDropzone';

interface IntakePageProps {
  topic: string;
  onTopicChange: (value: string) => void;
  materials: UploadedMaterial[];
  onAddFiles: (files: File[]) => void;
  onRemoveMaterial: (id: string) => void;
  onContinue: () => void;
}

export function IntakePage({
  topic,
  onTopicChange,
  materials,
  onAddFiles,
  onRemoveMaterial,
  onContinue,
}: IntakePageProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Auto-resize topic textarea smoothly
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(260, Math.max(108, el.scrollHeight))}px`;
  }, [topic]);

  // Support direct image/file paste via Ctrl+V anywhere on intake page
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.files;
      if (items && items.length > 0) {
        onAddFiles(Array.from(items));
      }
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [onAddFiles]);

  const readyFiles = materials.filter((m) => m.status === 'ready');
  const isProcessingFiles = materials.some((m) => m.status === 'processing');
  const hasTopic = topic.trim().length > 0;
  const canContinue = (hasTopic || readyFiles.length > 0) && !isProcessingFiles;

  const statusParts: string[] = [];
  if (hasTopic) statusParts.push('Topik siap');
  if (readyFiles.length > 0) statusParts.push(`${readyFiles.length} file siap`);

  return (
    <motion.section
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      className="mx-auto flex w-full max-w-3xl flex-col px-4 pb-12 pt-8 sm:px-6 sm:pt-14"
    >
      {/* Focused Minimal Header */}
      <div className="mb-7 text-center sm:mb-9">
        <div className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-zinc-200/90 bg-white/90 px-3 py-1 text-xs font-medium text-zinc-600 shadow-2xs dark:border-zinc-800 dark:bg-zinc-900/90 dark:text-zinc-300">
          <Sparkles className="h-3.5 w-3.5 text-indigo-500" />
          <span>AI Quiz Generator</span>
        </div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-zinc-950 sm:text-4xl dark:text-zinc-50">
          Ubah materi apa pun menjadi kuis presisi
        </h1>
        <p className="mx-auto mt-2.5 max-w-xl text-sm leading-relaxed text-zinc-500 sm:text-base dark:text-zinc-400">
          Tulis topik, tempel catatan, atau unggah gambar, video, audio, hingga dokumen. Anda bebas
          menggunakan salah satu atau menggabungkan keduanya.
        </p>
      </div>

      {/* Main Unified Studio Card */}
      <div className="rounded-3xl border border-zinc-200/90 bg-white p-4 shadow-[0_8px_30px_rgba(9,9,11,0.04)] sm:p-6 dark:border-zinc-800/90 dark:bg-zinc-900/80 dark:shadow-none">
        {/* Topic Textarea */}
        <div>
          <div className="mb-2 flex items-center justify-between">
            <label
              htmlFor="quiz-topic-input"
              className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400"
            >
              Topik atau Materi
            </label>
            {hasTopic && (
              <span className="font-mono text-[11px] text-zinc-400 dark:text-zinc-500">
                {topic.trim().length.toLocaleString('id-ID')} karakter
              </span>
            )}
          </div>

          <textarea
            ref={textareaRef}
            id="quiz-topic-input"
            value={topic}
            onChange={(e) => onTopicChange(e.target.value)}
            placeholder="Contoh: Termodinamika Hukum I & II, Arsitektur Microservices, Perang Diponegoro, atau tempel ringkasan materi Anda di sini..."
            className="w-full resize-none rounded-2xl border border-zinc-200/90 bg-zinc-50/50 px-4 py-3.5 text-sm leading-relaxed text-zinc-950 placeholder:text-zinc-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10 sm:text-[15px] dark:border-zinc-800 dark:bg-zinc-950/60 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-indigo-400 dark:focus:bg-zinc-950"
          />
        </div>

        {/* Minimal Divider */}
        <div className="my-5 flex items-center gap-3">
          <span className="h-px flex-1 bg-zinc-200/80 dark:bg-zinc-800" />
          <span className="text-[11px] font-medium uppercase tracking-widest text-zinc-400 dark:text-zinc-500">
            Lampiran Multimodal
          </span>
          <span className="h-px flex-1 bg-zinc-200/80 dark:bg-zinc-800" />
        </div>

        {/* Multi-Format File Upload */}
        <FileDropzone onFilesSelected={onAddFiles} />
        <FileChipList materials={materials} onRemove={onRemoveMaterial} />

        {/* Action Footer */}
        <div className="mt-6 flex flex-col items-stretch justify-between gap-3 border-t border-zinc-100 pt-5 sm:flex-row sm:items-center dark:border-zinc-800/80">
          <div className="text-xs text-zinc-500 dark:text-zinc-400">
            {isProcessingFiles ? (
              <span>Memproses file yang diunggah...</span>
            ) : statusParts.length > 0 ? (
              <span className="font-medium text-zinc-700 dark:text-zinc-300">
                {statusParts.join(' · ')}
              </span>
            ) : (
              <span>Masukkan topik atau unggah minimal satu file untuk lanjut</span>
            )}
          </div>

          <button
            type="button"
            disabled={!canContinue}
            onClick={onContinue}
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-zinc-950 px-6 py-3 text-sm font-semibold text-white shadow-sm transition-all hover:bg-zinc-800 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200"
          >
            <span>Lanjut ke Konfigurasi</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </motion.section>
  );
}
