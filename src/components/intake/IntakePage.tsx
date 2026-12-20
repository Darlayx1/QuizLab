import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowRight,
  BookText,
  CheckCircle2,
  Loader2,
  Paperclip,
  UploadCloud,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ACCEPTED_FILE_EXTENSIONS } from '../../constants/presets';
import type { SourceStrictness, UploadedMaterial } from '../../types/quiz';
import { AttachmentStrip } from './AttachmentStrip';
import { AttachmentViewerModal } from './AttachmentViewerModal';
import { MaterialContextPage } from './MaterialContextPage';
import { SourceStrictnessDropdown } from './SourceStrictnessDropdown';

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
  onClearMaterials?: () => void;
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
  const [subView, setSubView] = useState<'composer' | 'context'>('composer');
  const [activeAttachmentId, setActiveAttachmentId] = useState<string | null>(null);
  const [windowDragging, setWindowDragging] = useState(false);
  const [pasteNotice, setPasteNotice] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const windowDragDepthRef = useRef(0);
  const pasteTimerRef = useRef<number | null>(null);

  const readyFiles = useMemo(
    () => materials.filter((m) => m.status === 'ready'),
    [materials]
  );
  const errorFiles = useMemo(
    () => materials.filter((m) => m.status === 'error'),
    [materials]
  );
  const isProcessingFiles = materials.some((m) => m.status === 'processing');

  const hasTopic = topic.trim().length > 0;
  const hasMaterialContext = materialContext.trim().length > 0;
  const hasSourceMaterial = hasMaterialContext || readyFiles.length > 0;
  const canContinue = (hasTopic || hasSourceMaterial) && !isProcessingFiles;

  const contextWords = useMemo(
    () => (hasMaterialContext ? materialContext.trim().split(/\s+/).length : 0),
    [hasMaterialContext, materialContext]
  );

  const activeAttachment = useMemo(
    () => materials.find((m) => m.id === activeAttachmentId) ?? null,
    [materials, activeAttachmentId]
  );

  // Dynamic ambient halo tint reacting softly to active inputs
  const ambientClass =
    readyFiles.length > 0
      ? 'bg-violet-500/[0.08] dark:bg-violet-500/[0.16]'
      : hasMaterialContext
        ? 'bg-emerald-500/[0.07] dark:bg-emerald-500/[0.14]'
        : hasTopic
          ? 'bg-indigo-500/[0.08] dark:bg-indigo-500/[0.15]'
          : 'bg-indigo-500/[0.05] dark:bg-indigo-500/[0.11]';

  // Global Ctrl+V file/image paste when on main composer view
  useEffect(() => {
    if (subView !== 'composer') return;

    const handlePaste = (e: ClipboardEvent) => {
      const clipboard = e.clipboardData;
      if (!clipboard) return;

      const collected: File[] = [];
      if (clipboard.files && clipboard.files.length > 0) {
        collected.push(...Array.from(clipboard.files));
      } else if (clipboard.items && clipboard.items.length > 0) {
        for (const item of Array.from(clipboard.items)) {
          if (item.kind === 'file') {
            const file = item.getAsFile();
            if (file) collected.push(file);
          }
        }
      }

      if (collected.length > 0) {
        e.preventDefault();
        onAddFiles(collected);
        setPasteNotice(
          collected.length === 1
            ? `Lampiran "${collected[0].name || 'gambar'}" ditambahkan.`
            : `${collected.length} lampiran ditambahkan dari clipboard.`
        );
        if (pasteTimerRef.current !== null) {
          window.clearTimeout(pasteTimerRef.current);
        }
        pasteTimerRef.current = window.setTimeout(() => {
          setPasteNotice(null);
        }, 3200);
      }
    };

    window.addEventListener('paste', handlePaste);
    return () => {
      window.removeEventListener('paste', handlePaste);
      if (pasteTimerRef.current !== null) {
        window.clearTimeout(pasteTimerRef.current);
      }
    };
  }, [subView, onAddFiles]);

  // Full-window drag-and-drop portal when on main composer view
  useEffect(() => {
    if (subView !== 'composer') {
      windowDragDepthRef.current = 0;
      setWindowDragging(false);
      return;
    }

    const hasFilesPayload = (e: DragEvent) =>
      Array.from(e.dataTransfer?.types ?? []).includes('Files');

    const onDragEnter = (e: DragEvent) => {
      if (!hasFilesPayload(e)) return;
      e.preventDefault();
      windowDragDepthRef.current += 1;
      setWindowDragging(true);
    };

    const onDragOver = (e: DragEvent) => {
      if (!hasFilesPayload(e)) return;
      e.preventDefault();
    };

    const onDragLeave = (e: DragEvent) => {
      if (!hasFilesPayload(e)) return;
      windowDragDepthRef.current = Math.max(0, windowDragDepthRef.current - 1);
      if (windowDragDepthRef.current === 0) {
        setWindowDragging(false);
      }
    };

    const onDrop = (e: DragEvent) => {
      if (!hasFilesPayload(e)) return;
      e.preventDefault();
      windowDragDepthRef.current = 0;
      setWindowDragging(false);
      const dropped = Array.from(e.dataTransfer?.files ?? []);
      if (dropped.length > 0) {
        onAddFiles(dropped);
      }
    };

    window.addEventListener('dragenter', onDragEnter);
    window.addEventListener('dragover', onDragOver);
    window.addEventListener('dragleave', onDragLeave);
    window.addEventListener('drop', onDrop);
    return () => {
      window.removeEventListener('dragenter', onDragEnter);
      window.removeEventListener('dragover', onDragOver);
      window.removeEventListener('dragleave', onDragLeave);
      window.removeEventListener('drop', onDrop);
    };
  }, [subView, onAddFiles]);

  // Power-user shortcut: Ctrl/Cmd + Enter advances to ConfigPage when on main composer
  useEffect(() => {
    if (subView !== 'composer' || activeAttachment) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && canContinue) {
        e.preventDefault();
        onContinue();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [subView, activeAttachment, canContinue, onContinue]);

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = e.target.files ? Array.from(e.target.files) : [];
    if (picked.length > 0) {
      onAddFiles(picked);
    }
    e.target.value = '';
  };

  return (
    <AnimatePresence mode="wait" initial={false}>
      {subView === 'context' ? (
        <MaterialContextPage
          key="subview-context"
          value={materialContext}
          onChange={onMaterialContextChange}
          onBack={() => setSubView('composer')}
        />
      ) : (
        <motion.section
          key="subview-composer"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
          className="relative mx-auto flex min-h-[calc(100dvh-4.5rem)] w-full max-w-2xl flex-col justify-center px-4 pb-16 pt-8 sm:px-6"
        >
          {/* Reactive Ambient Halo */}
          <div
            aria-hidden="true"
            className={`pointer-events-none fixed left-1/2 top-1/3 -z-10 h-[340px] w-[min(92vw,680px)] -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl transition-colors duration-700 ${ambientClass}`}
          />

          {/* Full-Window Drag-and-Drop Overlay */}
          <AnimatePresence>
            {windowDragging && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="pointer-events-none fixed inset-0 z-40 flex items-center justify-center bg-indigo-950/25 p-6 backdrop-blur-xs dark:bg-zinc-950/65"
              >
                <motion.div
                  initial={{ scale: 0.94 }}
                  animate={{ scale: 1 }}
                  exit={{ scale: 0.95 }}
                  className="flex max-w-sm flex-col items-center rounded-3xl border-2 border-dashed border-indigo-400 bg-white/95 px-8 py-9 text-center shadow-2xl dark:border-indigo-400/80 dark:bg-zinc-900/95"
                >
                  <div className="flex h-13 w-13 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-lg">
                    <UploadCloud className="h-6 w-6" />
                  </div>
                  <p className="mt-3.5 font-display text-base font-bold text-zinc-950 dark:text-zinc-50">
                    Lepaskan file untuk melampirkan
                  </p>
                  <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                    Gambar, video, audio, PDF, slide, tabel, atau dokumen teks.
                  </p>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Clean, To-the-Point Title & 1-Line Description */}
          <div className="mb-7 text-center sm:mb-8">
            <h1 className="font-display text-3xl font-extrabold tracking-tight text-zinc-950 sm:text-4xl dark:text-zinc-50">
              Siapkan Materi Kuis
            </h1>
            <p className="mx-auto mt-2 max-w-xl text-sm text-zinc-500 sm:text-[15px] dark:text-zinc-400">
              Masukkan topik, lampirkan file, atau tambahkan konteks materi.
            </p>
          </div>

          {/* Unified Floating Chatbot-Style Composer Card */}
          <div className="tactile-card relative transition-all duration-200 focus-within:border-indigo-400/80 focus-within:ring-4 focus-within:ring-indigo-500/10 dark:focus-within:border-indigo-400/60 dark:focus-within:ring-indigo-500/15">
            {/* Hidden Multi-Format File Input */}
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept={ACCEPTED_FILE_EXTENSIONS}
              onChange={handleFileInputChange}
              className="hidden"
              aria-label="Pilih file lampiran"
            />

            {/* 1. Chatbot-Style Attachments Above Topic Input (Clickable & Accessible) */}
            <AnimatePresence initial={false}>
              {materials.length > 0 && (
                <AttachmentStrip
                  materials={materials}
                  onSelect={(item) => setActiveAttachmentId(item.id)}
                  onRemove={(id) => {
                    if (activeAttachmentId === id) setActiveAttachmentId(null);
                    onRemoveMaterial(id);
                  }}
                />
              )}
            </AnimatePresence>

            {/* 2. Seamless Topic Input */}
            <div className="relative flex items-center">
              <input
                id="quiz-topic-input"
                type="text"
                value={topic}
                onChange={(e) => onTopicChange(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey && canContinue) {
                    e.preventDefault();
                    onContinue();
                  }
                }}
                aria-label="Topik kuis"
                placeholder="Tulis topik kuis..."
                className="w-full bg-transparent py-4 pl-4 pr-11 text-[15px] font-medium text-zinc-950 placeholder:font-normal placeholder:text-zinc-400 focus:outline-none sm:py-4.5 sm:pl-5 sm:text-base dark:text-zinc-50 dark:placeholder:text-zinc-500"
              />

              {hasTopic && (
                <button
                  type="button"
                  onClick={() => onTopicChange('')}
                  aria-label="Bersihkan topik"
                  className="absolute right-2.5 flex h-8 w-8 items-center justify-center rounded-xl text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            {/* 3. Single-Row Action Toolbar (Upload Icon · Context Icon · Scope Dropdown · Continue CTA) */}
            <div className="flex items-center justify-between gap-2 px-3 pb-3 pt-1 sm:px-3.5 sm:pb-3.5">
              <div className="flex min-w-0 items-center gap-1.5">
                {/* Upload Lampiran (Icon) */}
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  aria-label={
                    readyFiles.length > 0
                      ? `Unggah lampiran (${readyFiles.length} file siap)`
                      : 'Unggah lampiran'
                  }
                  title="Unggah lampiran (atau seret & tempel Ctrl+V)"
                  className={`tactile-key relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-1 dark:focus-visible:ring-offset-zinc-900 ${
                    readyFiles.length > 0
                      ? 'border-violet-300/90 border-b-violet-400/85 bg-violet-50/85 text-violet-700 hover:border-violet-400 dark:border-violet-500/45 dark:border-b-violet-600/80 dark:bg-violet-500/15 dark:text-violet-300'
                      : 'border-zinc-200/90 border-b-zinc-300/85 bg-zinc-50/85 text-zinc-600 hover:border-zinc-300 hover:bg-white hover:text-zinc-950 dark:border-zinc-800 dark:border-b-zinc-950 dark:bg-zinc-950/75 dark:text-zinc-300 dark:hover:border-zinc-700 dark:hover:text-zinc-100'
                  }`}
                >
                  <Paperclip className="h-4 w-4" />
                  {readyFiles.length > 0 && (
                    <span
                      aria-hidden="true"
                      className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-violet-600 px-1 font-mono text-[9px] font-bold text-white ring-2 ring-white dark:bg-violet-500 dark:ring-zinc-900"
                    >
                      {readyFiles.length}
                    </span>
                  )}
                </button>

                {/* Konteks Materi (Icon — opens dedicated page & shows active indicator when filled) */}
                <button
                  type="button"
                  onClick={() => setSubView('context')}
                  aria-label={
                    hasMaterialContext
                      ? `Konteks materi aktif (${contextWords} kata)`
                      : 'Tambah konteks materi'
                  }
                  title={
                    hasMaterialContext
                      ? `Konteks materi aktif (${contextWords.toLocaleString('id-ID')} kata) — klik untuk edit`
                      : 'Tambah konteks materi'
                  }
                  className={`tactile-key relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-1 dark:focus-visible:ring-offset-zinc-900 ${
                    hasMaterialContext
                      ? 'border-emerald-300/95 border-b-emerald-400/90 bg-emerald-50/90 text-emerald-700 hover:border-emerald-400 dark:border-emerald-500/45 dark:border-b-emerald-600/80 dark:bg-emerald-500/15 dark:text-emerald-300'
                      : 'border-zinc-200/90 border-b-zinc-300/85 bg-zinc-50/85 text-zinc-600 hover:border-zinc-300 hover:bg-white hover:text-zinc-950 dark:border-zinc-800 dark:border-b-zinc-950 dark:bg-zinc-950/75 dark:text-zinc-300 dark:hover:border-zinc-700 dark:hover:text-zinc-100'
                  }`}
                >
                  <BookText className="h-4 w-4" />
                  {hasMaterialContext && (
                    <span
                      data-testid="context-active-indicator"
                      aria-hidden="true"
                      className="absolute -right-0.5 -top-0.5 flex h-2.5 w-2.5"
                    >
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                      <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-zinc-900" />
                    </span>
                  )}
                </button>

                {/* Cakupan Penggunaan (Dropdown) */}
                <SourceStrictnessDropdown
                  value={sourceStrictness}
                  onChange={onSourceStrictnessChange}
                  hasSourceMaterial={hasSourceMaterial}
                />
              </div>

              {/* Tombol Lanjut */}
              <button
                type="button"
                disabled={!canContinue}
                onClick={onContinue}
                aria-label="Lanjut ke konfigurasi"
                className="tactile-cta inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-indigo-600 border-b-indigo-800 bg-gradient-to-r from-indigo-600 to-violet-600 px-3.5 text-xs font-bold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-40 sm:px-4.5 sm:text-sm dark:border-indigo-400 dark:border-b-indigo-700 dark:from-indigo-500 dark:to-violet-500 dark:focus-visible:ring-offset-zinc-900"
              >
                <span>Lanjut</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Conditional Micro-Feedback Line (Only appears when needed — zero clutter at rest) */}
          <div className="mt-3 min-h-[24px] text-center">
            <AnimatePresence mode="wait">
              {pasteNotice ? (
                <motion.p
                  key="paste-notice"
                  role="status"
                  aria-live="polite"
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-600 dark:text-indigo-400"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>{pasteNotice}</span>
                </motion.p>
              ) : isProcessingFiles ? (
                <motion.p
                  key="processing-notice"
                  role="status"
                  aria-live="polite"
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 dark:text-zinc-400"
                >
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-indigo-500" />
                  <span>Memproses lampiran...</span>
                </motion.p>
              ) : errorFiles.length > 0 ? (
                <motion.p
                  key="error-notice"
                  role="alert"
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400"
                >
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  <span>
                    {errorFiles.length} lampiran gagal dibaca. Klik lampiran merah untuk melihat detail.
                  </span>
                </motion.p>
              ) : null}
            </AnimatePresence>
          </div>

          {/* Universal Attachment Viewer Modal (Images, Video, Audio, PDF, Extracted Text & Errors) */}
          <AttachmentViewerModal
            material={activeAttachment}
            onClose={() => setActiveAttachmentId(null)}
            onRemove={onRemoveMaterial}
          />
        </motion.section>
      )}
    </AnimatePresence>
  );
}
