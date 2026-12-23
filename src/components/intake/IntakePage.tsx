import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowRight,
  ArrowUpRight,
  BookText,
  CheckCircle2,
  Compass,
  Loader2,
  Paperclip,
  UploadCloud,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  EASE_PREMIUM,
  PAGE_VARIANTS,
  SPRING_BOUNCY,
  SPRING_SMOOTH,
  SPRING_SNAPPY,
  STAGGER_CONTAINER,
  STAGGER_ITEM,
} from '../../constants/motion';
import { ACCEPTED_FILE_EXTENSIONS } from '../../constants/presets';
import type { SourceStrictness, UploadedMaterial } from '../../types/quiz';
import { SpotlightSurface } from '../ui/SpotlightSurface';
import { AttachmentStrip } from './AttachmentStrip';
import { AttachmentViewerModal } from './AttachmentViewerModal';
import { MaterialContextPage } from './MaterialContextPage';
import { SourceStrictnessDropdown } from './SourceStrictnessDropdown';

const EXAMPLE_TOPIC_HINTS = [
  'Termodinamika & Hukum Entropi...',
  'Arsitektur Sistem Terdistribusi...',
  'Biologi Molekuler & Sintesis Protein...',
  'Sejarah Ekonomi & Kebijakan Moneter...',
  'Kalkulus Multivariabel & Optimasi...',
] as const;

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
  onOpenExplore?: () => void;
  onPreloadExplore?: () => void;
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
  onOpenExplore,
  onPreloadExplore,
  onContinue,
}: IntakePageProps) {
  const [subView, setSubView] = useState<'composer' | 'context'>('composer');
  const [activeAttachmentId, setActiveAttachmentId] = useState<string | null>(null);
  const [windowDragging, setWindowDragging] = useState(false);
  const [pasteNotice, setPasteNotice] = useState<string | null>(null);
  const [topicFocused, setTopicFocused] = useState(false);
  const [hintIdx, setHintIdx] = useState(0);
  const [readyPulseKey, setReadyPulseKey] = useState(0);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const windowDragDepthRef = useRef(0);
  const pasteTimerRef = useRef<number | null>(null);
  const prevCanContinueRef = useRef(false);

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

  // Cycle subtle inspiring topic hints while composer is idle and empty
  useEffect(() => {
    if (subView !== 'composer' || hasTopic || topicFocused) return;
    const timer = window.setInterval(() => {
      setHintIdx((prev) => (prev + 1) % EXAMPLE_TOPIC_HINTS.length);
    }, 3600);
    return () => window.clearInterval(timer);
  }, [subView, hasTopic, topicFocused]);

  // Subtle spring readiness pop when CTA transitions from disabled -> enabled
  useEffect(() => {
    if (canContinue && !prevCanContinueRef.current) {
      setReadyPulseKey((k) => k + 1);
    }
    prevCanContinueRef.current = canContinue;
  }, [canContinue]);

  const contextWords = useMemo(
    () => (hasMaterialContext ? materialContext.trim().split(/\s+/).length : 0),
    [hasMaterialContext, materialContext]
  );

  const activeAttachment = useMemo(
    () => materials.find((m) => m.id === activeAttachmentId) ?? null,
    [materials, activeAttachmentId]
  );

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
          variants={PAGE_VARIANTS}
          initial="initial"
          animate="animate"
          exit="exit"
          className="relative mx-auto flex min-h-[calc(100dvh-4.5rem)] w-full max-w-2xl flex-col justify-center px-4 pb-16 pt-6 sm:px-6"
        >
          {/* Full-Window Drag-and-Drop Overlay (Flat, Zero Shadow) */}
          <AnimatePresence>
            {windowDragging && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="pointer-events-none fixed inset-0 z-40 flex items-center justify-center bg-zinc-950/25 p-6 backdrop-blur-sm dark:bg-zinc-950/65"
              >
                <motion.div
                  initial={{ scale: 0.9, y: 14 }}
                  animate={{ scale: 1, y: 0 }}
                  exit={{ scale: 0.93, y: 8 }}
                  transition={SPRING_SMOOTH}
                  className="relative flex max-w-sm flex-col items-center rounded-3xl bg-white px-8 py-9 text-center dark:bg-zinc-900"
                >
                  {/* Animated Marching-Ants Dashed SVG Border */}
                  <svg
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 h-full w-full"
                  >
                    <rect
                      x="2"
                      y="2"
                      width="calc(100% - 4px)"
                      height="calc(100% - 4px)"
                      rx="22"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeDasharray="7 5"
                      className="drag-ants text-indigo-500/80 dark:text-indigo-400/80"
                    />
                  </svg>

                  <div className="relative flex h-14 w-14 items-center justify-center">
                    <motion.span
                      aria-hidden="true"
                      animate={{ scale: [1, 1.55], opacity: [0.55, 0] }}
                      transition={{ duration: 1.7, repeat: Infinity, ease: 'easeOut' }}
                      className="absolute inset-0 rounded-2xl bg-indigo-500/25"
                    />
                    <motion.span
                      aria-hidden="true"
                      animate={{ scale: [1, 1.85], opacity: [0.35, 0] }}
                      transition={{ duration: 1.7, delay: 0.5, repeat: Infinity, ease: 'easeOut' }}
                      className="absolute inset-0 rounded-2xl bg-violet-500/20"
                    />
                    <motion.div
                      animate={{ y: [0, -5, 0] }}
                      transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
                      className="relative flex h-13 w-13 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white"
                    >
                      <UploadCloud className="h-6 w-6" />
                    </motion.div>
                  </div>
                  <p className="mt-4 font-display text-base font-bold text-zinc-950 dark:text-zinc-50">
                    Lepaskan file untuk melampirkan
                  </p>
                  <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                    Gambar, video, audio, PDF, slide, tabel, atau dokumen teks.
                  </p>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>

          <motion.div
            variants={STAGGER_CONTAINER}
            initial="hidden"
            animate="visible"
            className="w-full"
          >
            {/* Clean Editorial Title & 1-Line Description */}
            <motion.div variants={STAGGER_ITEM} className="mb-7 text-center sm:mb-8">
              <h1 className="font-display text-3xl font-extrabold tracking-tight text-zinc-950 sm:text-4xl dark:text-zinc-50">
                Siapkan Materi Kuis
              </h1>
              <p className="mx-auto mt-2.5 max-w-xl text-sm text-zinc-500 sm:text-[15px] dark:text-zinc-400">
                Masukkan topik, lampirkan file, atau tambahkan konteks materi.
              </p>
            </motion.div>

            {/* Unified Modern Flat Composer (Light-Gray Surface on Pure White Canvas) */}
            <motion.div variants={STAGGER_ITEM}>
              <SpotlightSurface className="surface-card focus-aura relative">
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

              {/* 1. Chatbot-Style Attachments Above Topic Input */}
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

              {/* 2. Seamless Topic Input with Living Cycling Placeholder */}
              <div className="relative z-10 flex items-center">
                <input
                  id="quiz-topic-input"
                  type="text"
                  value={topic}
                  onFocus={() => setTopicFocused(true)}
                  onBlur={() => setTopicFocused(false)}
                  onChange={(e) => onTopicChange(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey && canContinue) {
                      e.preventDefault();
                      onContinue();
                    }
                  }}
                  aria-label="Topik kuis"
                  placeholder={topicFocused ? 'Tulis topik kuis...' : ''}
                  className="w-full bg-transparent py-4 pl-4 pr-11 text-[15px] font-medium text-zinc-950 placeholder:font-normal placeholder:text-zinc-400 focus:outline-none sm:py-5 sm:pl-5 sm:text-base dark:text-zinc-50 dark:placeholder:text-zinc-500"
                />

                {!hasTopic && !topicFocused && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 left-4 right-11 flex items-center overflow-hidden sm:left-5"
                  >
                    <AnimatePresence mode="wait" initial={false}>
                      <motion.span
                        key={hintIdx}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                        transition={{ duration: 0.28, ease: EASE_PREMIUM }}
                        className="truncate text-[15px] font-normal text-zinc-400 sm:text-base dark:text-zinc-500"
                      >
                        {EXAMPLE_TOPIC_HINTS[hintIdx]}
                      </motion.span>
                    </AnimatePresence>
                  </div>
                )}

                <AnimatePresence>
                  {hasTopic && (
                    <motion.button
                      initial={{ opacity: 0, scale: 0.7 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.7 }}
                      whileHover={{ scale: 1.08, rotate: 90 }}
                      whileTap={{ scale: 0.9 }}
                      transition={SPRING_SNAPPY}
                      type="button"
                      onClick={() => onTopicChange('')}
                      aria-label="Bersihkan topik"
                      className="absolute right-3 flex h-8 w-8 items-center justify-center rounded-xl text-zinc-400 transition-colors hover:bg-zinc-200/75 hover:text-zinc-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
                    >
                      <X className="h-4 w-4" />
                    </motion.button>
                  )}
                </AnimatePresence>
              </div>

              {/* 3. Single-Row Flat Action Toolbar */}
              <div className="relative z-10 flex items-center justify-between gap-2 px-3 pb-3 pt-1 sm:px-3.5 sm:pb-3.5">
                <div className="flex min-w-0 items-center gap-1.5">
                  {/* Upload Lampiran (Icon) */}
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.04 }}
                    whileTap={{ scale: 0.94 }}
                    transition={SPRING_SNAPPY}
                    onClick={() => fileInputRef.current?.click()}
                    aria-label={
                      readyFiles.length > 0
                        ? `Unggah lampiran (${readyFiles.length} file siap)`
                        : 'Unggah lampiran'
                    }
                    title="Unggah lampiran (atau seret & tempel Ctrl+V)"
                    className={`relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                      readyFiles.length > 0
                        ? 'bg-violet-100 text-violet-700 hover:bg-violet-200/80 dark:bg-violet-500/20 dark:text-violet-300'
                        : 'bg-white text-zinc-600 hover:bg-zinc-200/70 hover:text-zinc-950 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-zinc-100'
                    }`}
                  >
                    <Paperclip className="h-4 w-4" />
                    <AnimatePresence>
                      {readyFiles.length > 0 && (
                        <motion.span
                          key={readyFiles.length}
                          initial={{ scale: 0 }}
                          animate={{ scale: 1 }}
                          exit={{ scale: 0 }}
                          transition={SPRING_BOUNCY}
                          aria-hidden="true"
                          className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-violet-600 px-1 font-mono text-[9px] font-bold text-white ring-2 ring-[var(--bg-surface)] dark:bg-violet-500"
                        >
                          {readyFiles.length}
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </motion.button>

                  {/* Konteks Materi (Icon) */}
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.04 }}
                    whileTap={{ scale: 0.94 }}
                    transition={SPRING_SNAPPY}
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
                    className={`relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                      hasMaterialContext
                        ? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200/80 dark:bg-emerald-500/20 dark:text-emerald-300'
                        : 'bg-white text-zinc-600 hover:bg-zinc-200/70 hover:text-zinc-950 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-zinc-100'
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
                        <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-[var(--bg-surface)]" />
                      </span>
                    )}
                  </motion.button>

                  {/* Cakupan Sumber: Hanya muncul jika ada konteks materi atau lampiran */}
                  <AnimatePresence initial={false}>
                    {hasSourceMaterial && (
                      <motion.div
                        key="source-scope-wrapper"
                        initial={{ opacity: 0, scale: 0.88, x: -8 }}
                        animate={{ opacity: 1, scale: 1, x: 0 }}
                        exit={{ opacity: 0, scale: 0.88, x: -8 }}
                        transition={SPRING_SNAPPY}
                      >
                        <SourceStrictnessDropdown
                          value={sourceStrictness}
                          onChange={onSourceStrictnessChange}
                        />
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Tombol Lanjut (Flat Shimmer CTA with Readiness Pop) */}
                <motion.div
                  key={`cta-ready-${readyPulseKey}`}
                  initial={readyPulseKey > 0 ? { scale: 0.94 } : false}
                  animate={{ scale: 1 }}
                  transition={SPRING_BOUNCY}
                  className="shrink-0"
                >
                  <motion.button
                    type="button"
                    disabled={!canContinue}
                    whileHover={canContinue ? { scale: 1.025 } : undefined}
                    whileTap={canContinue ? { scale: 0.95 } : undefined}
                    transition={SPRING_SNAPPY}
                    onClick={onContinue}
                    aria-label="Lanjut ke konfigurasi"
                    className="cta-shimmer group inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 text-xs font-semibold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:cursor-not-allowed disabled:opacity-40 sm:px-5 sm:text-sm dark:from-indigo-500 dark:to-violet-500"
                  >
                    <span>Lanjut</span>
                    <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                  </motion.button>
                </motion.div>
              </div>
              </SpotlightSurface>
            </motion.div>

            {/* Conditional Micro-Feedback Line */}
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
            {/* Bottom Subtle Dynamic Explore Trigger */}
            {onOpenExplore && (
              <motion.div variants={STAGGER_ITEM} className="mt-4 flex justify-center">
                <motion.button
                  type="button"
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.96 }}
                  transition={SPRING_SNAPPY}
                  onClick={onOpenExplore}
                  onMouseEnter={onPreloadExplore}
                  onFocus={onPreloadExplore}
                  data-testid="open-topic-explore-btn"
                  aria-label="Buka Eksplorasi Topik"
                  className="group relative inline-flex min-h-[36px] items-center gap-2 rounded-full bg-transparent px-3.5 py-1.5 text-xs font-medium text-zinc-500 transition-all duration-200 hover:bg-[var(--bg-surface)] hover:text-zinc-900 hover:ring-1 hover:ring-indigo-500/20 focus-visible:bg-[var(--bg-surface)] focus-visible:text-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:text-zinc-400 dark:hover:text-zinc-100 dark:hover:ring-indigo-400/25 dark:focus-visible:text-zinc-100"
                >
                  <span
                    aria-hidden="true"
                    className="flex h-5 w-5 items-center justify-center rounded-full bg-zinc-100/90 text-zinc-500 transition-all duration-300 group-hover:rotate-45 group-hover:bg-indigo-500/12 group-hover:text-indigo-600 dark:bg-zinc-900 dark:text-zinc-400 dark:group-hover:bg-indigo-400/15 dark:group-hover:text-indigo-300"
                  >
                    <Compass className="h-3.5 w-3.5" />
                  </span>
                  <span className="tracking-[-0.01em]">
                    {hasTopic ? 'Eksplorasi topik ini' : 'Eksplorasi Topik'}
                  </span>
                  <span
                    aria-hidden="true"
                    className="h-1 w-1 rounded-full bg-zinc-300 transition-colors duration-200 group-hover:bg-indigo-500 dark:bg-zinc-700 dark:group-hover:bg-indigo-400"
                  />
                  <ArrowUpRight
                    aria-hidden="true"
                    className="h-3.5 w-3.5 text-zinc-400 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-indigo-600 dark:text-zinc-500 dark:group-hover:text-indigo-300"
                  />
                </motion.button>
              </motion.div>
            )}
          </motion.div>

          {/* Universal Attachment Viewer Modal */}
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
