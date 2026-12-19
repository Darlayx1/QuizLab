import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, BookText, CheckCircle2, ShieldCheck, Sparkles } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { SOURCE_STRICTNESS_OPTIONS } from '../../constants/presets';
import type { SourceStrictness, UploadedMaterial } from '../../types/quiz';
import { FileChipList } from './FileChipList';
import { FileDropzone } from './FileDropzone';

interface IntakePageProps {
  topic: string;
  onTopicChange: (value: string) => void;
  materialContext: string;
  onMaterialContextChange: (value: string) => void;
  sourceStrictness: SourceStrictness;
  onSourceStrictnessChange: (value: SourceStrictness) => void;
  materials: UploadedMaterial[];
  onAddFiles: (files: File[]) => void;
  onRemoveMaterial: (id: string) => void;
  onContinue: () => void;
}

export function IntakePage({
  topic,
  onTopicChange,
  materialContext,
  onMaterialContextChange,
  sourceStrictness,
  onSourceStrictnessChange,
  materials,
  onAddFiles,
  onRemoveMaterial,
  onContinue,
}: IntakePageProps) {
  const contextRef = useRef<HTMLTextAreaElement>(null);

  // Auto-resize material context textarea smoothly
  useEffect(() => {
    const el = contextRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(300, Math.max(108, el.scrollHeight))}px`;
  }, [materialContext]);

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
  const hasMaterialContext = materialContext.trim().length > 0;
  const hasSourceMaterial = hasMaterialContext || readyFiles.length > 0;
  const canContinue = (hasTopic || hasSourceMaterial) && !isProcessingFiles;

  const contextWords = hasMaterialContext
    ? materialContext.trim().split(/\s+/).length
    : 0;

  const statusParts: string[] = [];
  if (hasTopic) statusParts.push('Topik siap');
  if (hasMaterialContext) statusParts.push(`Konteks ${contextWords} kata`);
  if (readyFiles.length > 0) statusParts.push(`${readyFiles.length} file siap`);

  return (
    <motion.section
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      className="mx-auto flex w-full max-w-3xl flex-col px-4 pb-28 pt-7 sm:px-6 sm:pb-24 sm:pt-12"
    >
      {/* Focused Minimal Header */}
      <div className="mb-7 text-center sm:mb-9">
        <div className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-zinc-200/90 bg-white/90 px-3 py-1 text-xs font-medium text-zinc-600 shadow-2xs dark:border-zinc-800 dark:bg-zinc-900/90 dark:text-zinc-300">
          <Sparkles className="h-3.5 w-3.5 text-indigo-500" />
          <span>AI Quiz Studio</span>
        </div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-zinc-950 sm:text-4xl dark:text-zinc-50">
          Ubah materi apa pun menjadi kuis presisi
        </h1>
        <p className="mx-auto mt-2.5 max-w-xl text-sm leading-relaxed text-zinc-500 sm:text-base dark:text-zinc-400">
          Tentukan topik, tempel konteks materi/catatan, atau unggah gambar, video, audio, hingga
          dokumen. Bebas gunakan salah satu atau kombinasikan semuanya.
        </p>
      </div>

      {/* Main Unified Studio Card */}
      <div className="rounded-3xl border border-zinc-200/90 bg-white p-4 shadow-[0_8px_30px_rgba(9,9,11,0.04)] sm:p-6 dark:border-zinc-800/90 dark:bg-zinc-900/80 dark:shadow-none">
        {/* 1. Topic Input */}
        <div>
          <div className="mb-2 flex items-center justify-between">
            <label
              htmlFor="quiz-topic-input"
              className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400"
            >
              Topik Kuis
            </label>
            <span className="text-[11px] text-zinc-400 dark:text-zinc-500">
              Opsional jika ada konteks / file
            </span>
          </div>

          <input
            id="quiz-topic-input"
            type="text"
            value={topic}
            onChange={(e) => onTopicChange(e.target.value)}
            placeholder="Contoh: Termodinamika Hukum I & II, Arsitektur Microservices, Perang Diponegoro..."
            className="w-full rounded-2xl border border-zinc-200/90 bg-zinc-50/50 px-4 py-3 text-sm font-medium text-zinc-950 placeholder:font-normal placeholder:text-zinc-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10 sm:text-[15px] dark:border-zinc-800 dark:bg-zinc-950/60 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-indigo-400 dark:focus:bg-zinc-950"
          />
        </div>

        {/* 2. Material Context Textarea */}
        <div className="mt-5">
          <div className="mb-2 flex items-center justify-between gap-2">
            <label
              htmlFor="quiz-material-context-input"
              className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400"
            >
              <BookText className="h-3.5 w-3.5 text-indigo-500" />
              <span>Konteks Materi / Catatan</span>
            </label>
            {hasMaterialContext ? (
              <span className="font-mono text-[11px] text-zinc-400 dark:text-zinc-500">
                {contextWords.toLocaleString('id-ID')} kata ·{' '}
                {materialContext.trim().length.toLocaleString('id-ID')} karakter
              </span>
            ) : (
              <span className="text-[11px] text-zinc-400 dark:text-zinc-500">Opsional</span>
            )}
          </div>

          <textarea
            ref={contextRef}
            id="quiz-material-context-input"
            value={materialContext}
            onChange={(e) => onMaterialContextChange(e.target.value)}
            placeholder="Tempel ringkasan materi, catatan kuliah, potongan modul, artikel, atau poin-poin penting yang ingin diujikan di sini..."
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

        {/* 3. Multi-Format File Upload */}
        <FileDropzone onFilesSelected={onAddFiles} />
        <FileChipList materials={materials} onRemove={onRemoveMaterial} />

        {/* 4. Dynamic Source Grounding Policy (Appears when Material Context or Ready Files exist) */}
        <AnimatePresence initial={false}>
          {hasSourceMaterial && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="overflow-hidden"
            >
              <div className="mt-5 rounded-2xl border border-indigo-200/70 bg-indigo-50/40 p-4 dark:border-indigo-500/25 dark:bg-indigo-500/5">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                    <span className="text-xs font-semibold uppercase tracking-wider text-zinc-800 dark:text-zinc-200">
                      Cakupan Penggunaan Sumber Materi
                    </span>
                  </div>
                  <span className="rounded-md bg-white/90 px-2 py-0.5 text-[10px] font-medium text-indigo-600 ring-1 ring-indigo-200/70 dark:bg-zinc-900 dark:text-indigo-300 dark:ring-indigo-500/30">
                    Konteks & File Terdeteksi
                  </span>
                </div>

                <div
                  role="radiogroup"
                  aria-label="Cakupan penggunaan sumber materi"
                  className="grid grid-cols-1 gap-2 sm:grid-cols-3"
                >
                  {SOURCE_STRICTNESS_OPTIONS.map((opt) => {
                    const selected = sourceStrictness === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => onSourceStrictnessChange(opt.id)}
                        className={`flex flex-col justify-between rounded-xl border p-3 text-left transition-all active:scale-[0.99] ${
                          selected
                            ? 'border-indigo-500 bg-white shadow-xs ring-2 ring-indigo-500/15 dark:border-indigo-400 dark:bg-zinc-900'
                            : 'border-zinc-200/80 bg-white/70 hover:border-zinc-300 hover:bg-white dark:border-zinc-800 dark:bg-zinc-950/60 dark:hover:border-zinc-700'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-xs font-semibold text-zinc-950 dark:text-zinc-50">
                            {opt.label}
                          </span>
                          {selected && (
                            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-indigo-600 dark:text-indigo-400" />
                          )}
                        </div>
                        <p className="mt-1 text-[11px] leading-relaxed text-zinc-500 dark:text-zinc-400">
                          {opt.description}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Comfortable Always-Reachable Sticky Action Dock */}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-zinc-200/80 bg-white/90 px-4 pt-3 pb-safe backdrop-blur-xl sm:sticky sm:bottom-4 sm:mt-5 sm:rounded-2xl sm:border sm:border-zinc-200/90 sm:p-3.5 sm:shadow-[0_12px_36px_rgba(9,9,11,0.08)] dark:border-zinc-800/90 dark:bg-zinc-900/92 dark:shadow-none">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3">
          <div className="min-w-0 text-xs text-zinc-500 dark:text-zinc-400">
            {isProcessingFiles ? (
              <span>Memproses file yang diunggah...</span>
            ) : statusParts.length > 0 ? (
              <span className="block truncate font-medium text-zinc-700 dark:text-zinc-300">
                {statusParts.join(' · ')}
              </span>
            ) : (
              <span className="block truncate">
                Isi topik, konteks, atau unggah minimal satu file
              </span>
            )}
          </div>

          <button
            type="button"
            disabled={!canContinue}
            onClick={onContinue}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl bg-zinc-950 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-zinc-800 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 sm:px-6 sm:py-3 dark:bg-indigo-500 dark:hover:bg-indigo-400"
          >
            <span>Lanjut ke Konfigurasi</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </motion.section>
  );
}
