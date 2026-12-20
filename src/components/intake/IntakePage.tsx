import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowRight,
  BookText,
  Check,
  CheckCircle2,
  Compass,
  Dices,
  Gauge,
  Info,
  Layers,
  Lock,
  Maximize2,
  Minimize2,
  Paperclip,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  UploadCloud,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  SOURCE_STRICTNESS_OPTIONS,
  STARTER_TOPIC_QUESTS,
  computeMaterialReadiness,
  getSourceStrictnessMeta,
  type StarterTopicQuest,
} from '../../constants/presets';
import { formatFileSize } from '../../services/fileProcessor';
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
  onClearMaterials?: () => void;
  onContinue: () => void;
}

const FEATURED_QUESTS = STARTER_TOPIC_QUESTS.filter((q) => q.featured);

function getQuestToneClasses(tone: StarterTopicQuest['tone'], active: boolean) {
  if (active) {
    switch (tone) {
      case 'sky':
        return 'border-sky-500 border-b-sky-700 bg-sky-50 text-sky-800 dark:border-sky-400 dark:border-b-sky-600 dark:bg-sky-500/20 dark:text-sky-200';
      case 'indigo':
        return 'border-indigo-500 border-b-indigo-700 bg-indigo-50 text-indigo-800 dark:border-indigo-400 dark:border-b-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-200';
      case 'emerald':
        return 'border-emerald-500 border-b-emerald-700 bg-emerald-50 text-emerald-800 dark:border-emerald-400 dark:border-b-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-200';
      case 'amber':
        return 'border-amber-500 border-b-amber-700 bg-amber-50 text-amber-900 dark:border-amber-400 dark:border-b-amber-600 dark:bg-amber-500/20 dark:text-amber-200';
      case 'violet':
        return 'border-violet-500 border-b-violet-700 bg-violet-50 text-violet-800 dark:border-violet-400 dark:border-b-violet-600 dark:bg-violet-500/20 dark:text-violet-200';
      case 'fuchsia':
        return 'border-fuchsia-500 border-b-fuchsia-700 bg-fuchsia-50 text-fuchsia-800 dark:border-fuchsia-400 dark:border-b-fuchsia-600 dark:bg-fuchsia-500/20 dark:text-fuchsia-200';
    }
  }
  return 'border-zinc-200/90 border-b-zinc-300/85 bg-white text-zinc-700 hover:border-indigo-300 hover:text-zinc-950 dark:border-zinc-800 dark:border-b-zinc-950 dark:bg-zinc-950/70 dark:text-zinc-300 dark:hover:border-indigo-500/45 dark:hover:text-zinc-50';
}

function getQuestDotClass(tone: StarterTopicQuest['tone']) {
  switch (tone) {
    case 'sky':
      return 'bg-sky-500';
    case 'indigo':
      return 'bg-indigo-500';
    case 'emerald':
      return 'bg-emerald-500';
    case 'amber':
      return 'bg-amber-500';
    case 'violet':
      return 'bg-violet-500';
    case 'fuchsia':
      return 'bg-fuchsia-500';
  }
}

function getReadinessToneStyles(tone: 'zinc' | 'sky' | 'indigo' | 'emerald' | 'violet') {
  switch (tone) {
    case 'sky':
      return {
        badge:
          'bg-sky-50 text-sky-700 ring-1 ring-sky-200/80 dark:bg-sky-500/15 dark:text-sky-300 dark:ring-sky-500/30',
        bar: 'bg-sky-500 dark:bg-sky-400',
        accentStrip: 'from-sky-500 via-indigo-500 to-indigo-500',
        ticketGlow:
          'from-sky-500/12 via-indigo-500/6 to-transparent dark:from-sky-500/20 dark:via-indigo-500/10',
        ambient: 'bg-sky-500/[0.07] dark:bg-sky-500/[0.13]',
      };
    case 'indigo':
      return {
        badge:
          'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200/80 dark:bg-indigo-500/15 dark:text-indigo-300 dark:ring-indigo-500/30',
        bar: 'bg-indigo-600 dark:bg-indigo-400',
        accentStrip: 'from-indigo-500 via-indigo-500 to-violet-500',
        ticketGlow:
          'from-indigo-500/14 via-violet-500/8 to-transparent dark:from-indigo-500/22 dark:via-violet-500/12',
        ambient: 'bg-indigo-500/[0.07] dark:bg-indigo-500/[0.14]',
      };
    case 'emerald':
      return {
        badge:
          'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-500/30',
        bar: 'bg-emerald-500 dark:bg-emerald-400',
        accentStrip: 'from-emerald-500 via-teal-500 to-indigo-500',
        ticketGlow:
          'from-emerald-500/14 via-teal-500/8 to-transparent dark:from-emerald-500/22 dark:via-teal-500/12',
        ambient: 'bg-emerald-500/[0.07] dark:bg-emerald-500/[0.14]',
      };
    case 'violet':
      return {
        badge:
          'bg-violet-50 text-violet-700 ring-1 ring-violet-200/80 dark:bg-violet-500/15 dark:text-violet-300 dark:ring-violet-500/30',
        bar: 'bg-violet-600 dark:bg-violet-400',
        accentStrip: 'from-indigo-500 via-violet-500 to-fuchsia-500',
        ticketGlow:
          'from-violet-500/16 via-fuchsia-500/8 to-transparent dark:from-violet-500/24 dark:via-fuchsia-500/12',
        ambient: 'bg-violet-500/[0.08] dark:bg-violet-500/[0.16]',
      };
    default:
      return {
        badge:
          'bg-zinc-100 text-zinc-600 ring-1 ring-zinc-200/80 dark:bg-zinc-800 dark:text-zinc-300 dark:ring-zinc-700',
        bar: 'bg-zinc-400 dark:bg-zinc-600',
        accentStrip: 'from-zinc-300 via-indigo-400/70 to-zinc-300 dark:from-zinc-700 dark:via-indigo-500/50 dark:to-zinc-700',
        ticketGlow:
          'from-indigo-500/8 via-transparent to-transparent dark:from-indigo-500/12',
        ambient: 'bg-indigo-500/[0.05] dark:bg-indigo-500/[0.10]',
      };
  }
}

function getStrictnessVisual(id: SourceStrictness) {
  switch (id) {
    case 'supporting':
      return {
        icon: Sparkles,
        perk: 'Wawasan luas',
        activeCard:
          'border-sky-500 border-b-sky-700 bg-gradient-to-br from-sky-50/85 via-white to-cyan-50/40 ring-2 ring-sky-500/15 dark:border-sky-400 dark:border-b-sky-600 dark:from-sky-500/15 dark:via-zinc-900 dark:to-cyan-500/10',
        activeIcon: 'bg-sky-600 text-white dark:bg-sky-500',
        activePerk: 'bg-sky-100/85 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300',
        checkColor: 'text-sky-600 dark:text-sky-400',
      };
    case 'prioritized':
      return {
        icon: Layers,
        perk: 'Utama dari materi',
        activeCard:
          'border-indigo-500 border-b-indigo-700 bg-gradient-to-br from-indigo-50/85 via-white to-violet-50/40 ring-2 ring-indigo-500/15 dark:border-indigo-400 dark:border-b-indigo-600 dark:from-indigo-500/15 dark:via-zinc-900 dark:to-violet-500/10',
        activeIcon: 'bg-indigo-600 text-white dark:bg-indigo-500',
        activePerk: 'bg-indigo-100/85 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300',
        checkColor: 'text-indigo-600 dark:text-indigo-400',
      };
    case 'strict_only':
      return {
        icon: Lock,
        perk: '100% ketat sumber',
        activeCard:
          'border-amber-500 border-b-amber-700 bg-gradient-to-br from-amber-50/85 via-white to-orange-50/40 ring-2 ring-amber-500/15 dark:border-amber-400 dark:border-b-amber-600 dark:from-amber-500/15 dark:via-zinc-900 dark:to-orange-500/10',
        activeIcon: 'bg-amber-600 text-white dark:bg-amber-500',
        activePerk: 'bg-amber-100/90 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300',
        checkColor: 'text-amber-600 dark:text-amber-400',
      };
  }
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
  onClearMaterials,
  onContinue,
}: IntakePageProps) {
  const contextRef = useRef<HTMLTextAreaElement>(null);
  const strictnessRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const windowDragDepthRef = useRef(0);
  const pasteTimerRef = useRef<number | null>(null);

  const [contextExpanded, setContextExpanded] = useState(false);
  const [windowDragging, setWindowDragging] = useState(false);
  const [pasteFeedback, setPasteFeedback] = useState<string | null>(null);
  const [diceSpinKey, setDiceSpinKey] = useState(0);

  const readyFiles = useMemo(
    () => materials.filter((m) => m.status === 'ready'),
    [materials]
  );
  const errorFiles = useMemo(
    () => materials.filter((m) => m.status === 'error'),
    [materials]
  );
  const isProcessingFiles = materials.some((m) => m.status === 'processing');
  const nativeMultimodalCount = useMemo(
    () => readyFiles.filter((m) => m.isNativeMultimodal).length,
    [readyFiles]
  );
  const totalFileBytes = useMemo(
    () => materials.reduce((sum, item) => sum + item.size, 0),
    [materials]
  );

  const hasTopic = topic.trim().length > 0;
  const hasMaterialContext = materialContext.trim().length > 0;
  const hasSourceMaterial = hasMaterialContext || readyFiles.length > 0;
  const hasAnyContent = hasTopic || hasMaterialContext || materials.length > 0;
  const canContinue = (hasTopic || hasSourceMaterial) && !isProcessingFiles;

  const contextWords = useMemo(
    () => (hasMaterialContext ? materialContext.trim().split(/\s+/).length : 0),
    [hasMaterialContext, materialContext]
  );

  const readiness = useMemo(
    () =>
      computeMaterialReadiness({
        hasTopic,
        contextWords,
        readyFileCount: readyFiles.length,
        nativeMultimodalCount,
      }),
    [hasTopic, contextWords, readyFiles.length, nativeMultimodalCount]
  );

  const readinessStyles = getReadinessToneStyles(readiness.tone);
  const sourcePolicyMeta = getSourceStrictnessMeta(sourceStrictness);

  // Accurate dynamic source detection badge
  const sourceDetectionBadge =
    hasMaterialContext && readyFiles.length > 0
      ? `Catatan & ${readyFiles.length} File`
      : hasMaterialContext
        ? 'Catatan Terdeteksi'
        : `${readyFiles.length} File Terdeteksi`;

  // Auto-resize material context textarea smoothly
  useEffect(() => {
    const el = contextRef.current;
    if (!el) return;
    const maxHeight = contextExpanded ? 440 : 210;
    el.style.height = 'auto';
    el.style.height = `${Math.min(maxHeight, Math.max(104, el.scrollHeight))}px`;
  }, [materialContext, contextExpanded]);

  // Support reliable Ctrl+V file/image paste (checks both .files and .items) with visual feedback
  useEffect(() => {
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
        setPasteFeedback(
          collected.length === 1
            ? `1 file dari clipboard ("${collected[0].name || 'gambar'}") ditambahkan.`
            : `${collected.length} file dari clipboard ditambahkan ke inventaris.`
        );
        if (pasteTimerRef.current !== null) {
          window.clearTimeout(pasteTimerRef.current);
        }
        pasteTimerRef.current = window.setTimeout(() => {
          setPasteFeedback(null);
        }, 3800);
      }
    };

    window.addEventListener('paste', handlePaste);
    return () => {
      window.removeEventListener('paste', handlePaste);
      if (pasteTimerRef.current !== null) {
        window.clearTimeout(pasteTimerRef.current);
      }
    };
  }, [onAddFiles]);

  // Full-window drag-and-drop portal overlay so users never miss the drop target
  useEffect(() => {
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
  }, [onAddFiles]);

  // Power-user keyboard shortcut: Ctrl/Cmd + Enter advances to ConfigPage when ready
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && canContinue) {
        e.preventDefault();
        onContinue();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [canContinue, onContinue]);

  const handleRandomQuest = () => {
    setDiceSpinKey((prev) => prev + 1);
    const candidates = STARTER_TOPIC_QUESTS.filter((q) => q.topic !== topic.trim());
    const pool = candidates.length > 0 ? candidates : STARTER_TOPIC_QUESTS;
    const picked = pool[Math.floor(Math.random() * pool.length)];
    onTopicChange(picked.topic);
  };

  const handleResetAll = () => {
    onTopicChange('');
    onMaterialContextChange('');
    if (onClearMaterials) {
      onClearMaterials();
    } else {
      materials.forEach((m) => onRemoveMaterial(m.id));
    }
  };

  const handleStrictnessKeyDown = (
    e: React.KeyboardEvent<HTMLButtonElement>,
    idx: number
  ) => {
    let nextIdx: number | null = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      nextIdx = (idx + 1) % SOURCE_STRICTNESS_OPTIONS.length;
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      nextIdx =
        (idx - 1 + SOURCE_STRICTNESS_OPTIONS.length) % SOURCE_STRICTNESS_OPTIONS.length;
    } else if (e.key === 'Home') {
      nextIdx = 0;
    } else if (e.key === 'End') {
      nextIdx = SOURCE_STRICTNESS_OPTIONS.length - 1;
    }

    if (nextIdx !== null) {
      e.preventDefault();
      onSourceStrictnessChange(SOURCE_STRICTNESS_OPTIONS[nextIdx].id);
      strictnessRefs.current[nextIdx]?.focus();
    }
  };

  // Clear contextual blocker / status text
  const blockerMessage = isProcessingFiles
    ? 'Sedang memproses file yang diunggah...'
    : !canContinue && errorFiles.length > 0
      ? `${errorFiles.length} file gagal dibaca. Hapus atau unggah file valid, atau isi topik.`
      : !canContinue
        ? 'Isi topik, tempel catatan, atau unggah minimal 1 file valid.'
        : null;

  const mobileStatusSummary = useMemo(() => {
    const parts: string[] = [];
    if (hasTopic) parts.push('Topik');
    if (hasMaterialContext) parts.push(`${contextWords} kata`);
    if (readyFiles.length > 0) parts.push(`${readyFiles.length} file`);
    if (errorFiles.length > 0) parts.push(`${errorFiles.length} gagal`);
    return parts.join(' · ');
  }, [hasTopic, hasMaterialContext, contextWords, readyFiles.length, errorFiles.length]);

  return (
    <motion.section
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      className="relative mx-auto w-full max-w-6xl px-4 pb-28 pt-5 sm:px-6 sm:pt-7 lg:pb-14"
    >
      {/* Subtle Mood-Reactive Ambient Halo (Cohesive with ConfigPage) */}
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed left-1/2 top-10 -z-10 h-[360px] w-[min(92vw,780px)] -translate-x-1/2 rounded-full blur-3xl transition-colors duration-700 ${readinessStyles.ambient}`}
      />

      {/* Full-Window Drag-and-Drop Portal Overlay */}
      <AnimatePresence>
        {windowDragging && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="pointer-events-none fixed inset-0 z-40 flex items-center justify-center bg-indigo-950/30 p-6 backdrop-blur-xs dark:bg-zinc-950/65"
          >
            <motion.div
              initial={{ scale: 0.94 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.95 }}
              className="flex max-w-md flex-col items-center rounded-3xl border-2 border-dashed border-indigo-400 bg-white/95 px-8 py-10 text-center shadow-2xl dark:border-indigo-400/80 dark:bg-zinc-900/95"
            >
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-lg">
                <UploadCloud className="h-7 w-7" />
              </div>
              <p className="mt-4 font-display text-lg font-bold text-zinc-950 dark:text-zinc-50">
                Lepaskan file di sini
              </p>
              <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                Gambar, video, audio, PDF, slide, spreadsheet, hingga kode sumber langsung masuk ke deck materi Anda.
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Compact Editorial Studio Header (Matches ConfigPage rhythm — zero dead above-the-fold space) */}
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-display text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl dark:text-zinc-50">
              Siapkan Materi Kuis
            </h1>
            {hasAnyContent && (
              <button
                type="button"
                onClick={handleResetAll}
                className="inline-flex min-h-[32px] items-center gap-1 rounded-xl border border-zinc-200/90 bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-zinc-600 transition-colors hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:border-rose-500/40 dark:hover:bg-rose-500/10 dark:hover:text-rose-400"
              >
                <RotateCcw className="h-3 w-3" />
                <span>Reset Materi</span>
              </button>
            )}
          </div>
          <p className="mt-1 text-xs text-zinc-500 sm:text-sm dark:text-zinc-400">
            Tentukan topik, tempel catatan, atau jatuhkan media multimodal — bebas gunakan salah satu atau kombinasikan.
          </p>
        </div>

        {/* Live Readiness Pill on Mobile/Tablet Header */}
        <div className="flex items-center gap-2 lg:hidden">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold ${readinessStyles.badge}`}
          >
            <Gauge className="h-3.5 w-3.5" />
            <span>{readiness.tierLabel}</span>
          </span>
          <span className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
            {readiness.activeSlotCount}/3 slot aktif
          </span>
        </div>
      </div>

      {/* Paste Confirmation Micro-Toast */}
      <AnimatePresence>
        {pasteFeedback && (
          <motion.div
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="mb-4 flex items-center justify-between gap-3 rounded-2xl border border-indigo-200/90 bg-indigo-50/90 px-4 py-2.5 text-xs font-medium text-indigo-800 shadow-xs dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-200"
          >
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400" />
              <span>{pasteFeedback}</span>
            </div>
            <button
              type="button"
              onClick={() => setPasteFeedback(null)}
              aria-label="Tutup notifikasi tempel"
              className="rounded-lg p-1 text-indigo-600 hover:bg-indigo-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:text-indigo-300 dark:hover:bg-indigo-500/20"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main 2-Column Tactile Arcade Architecture */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
        {/* LEFT COLUMN (7/12): Modular Source Forge Deck */}
        <div className="space-y-5 lg:col-span-7">
          {/* CARD 1: Target Topik + Starter Quest Keycaps */}
          <section
            aria-labelledby="topic-card-heading"
            className="tactile-card p-4 sm:p-5"
          >
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl transition-colors ${
                    hasTopic
                      ? 'bg-indigo-600 text-white shadow-xs dark:bg-indigo-500'
                      : 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300'
                  }`}
                >
                  <Compass className="h-4.5 w-4.5" />
                </div>
                <div>
                  <h2
                    id="topic-card-heading"
                    className="font-display text-sm font-bold text-zinc-950 sm:text-[15px] dark:text-zinc-50"
                  >
                    Topik Kuis
                  </h2>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                    Fokus utama sesi atau judul materi yang ingin diuji
                  </p>
                </div>
              </div>

              {hasTopic ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700 ring-1 ring-emerald-200/80 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-500/30">
                  <Check className="h-3 w-3" />
                  <span>Terisi</span>
                </span>
              ) : (
                <span className="rounded-md bg-zinc-100 px-2 py-0.5 text-[10px] font-medium text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400">
                  Opsional jika ada bahan
                </span>
              )}
            </div>

            <div className="relative">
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
                aria-labelledby="topic-card-heading"
                placeholder="Mis. Termodinamika Hukum I & II, Arsitektur Microservices, Perang Diponegoro..."
                className="w-full rounded-2xl border border-zinc-200/90 bg-zinc-50/70 py-3 pl-4 pr-11 text-sm font-medium text-zinc-950 placeholder:font-normal placeholder:text-zinc-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/12 sm:text-[15px] dark:border-zinc-800 dark:bg-zinc-950/75 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-indigo-400 dark:focus:bg-zinc-950"
              />
              {hasTopic && (
                <button
                  type="button"
                  onClick={() => onTopicChange('')}
                  aria-label="Bersihkan topik"
                  className="absolute right-1.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-xl text-zinc-400 transition-colors hover:bg-zinc-200/70 hover:text-zinc-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            {/* Starter Quest Chips + Randomize Dice Keycap */}
            <div className="mt-3">
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">
                  <Sparkles className="h-3 w-3 text-indigo-500" />
                  <span>Inspirasi cepat</span>
                </span>
                <button
                  type="button"
                  onClick={handleRandomQuest}
                  className="tactile-key inline-flex min-h-[30px] items-center gap-1.5 rounded-xl border border-zinc-200/90 border-b-zinc-300/90 bg-white px-2.5 py-1 text-[11px] font-semibold text-zinc-700 hover:border-indigo-300 hover:text-indigo-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:border-zinc-800 dark:border-b-zinc-950 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:border-indigo-500/50 dark:hover:text-indigo-300"
                >
                  <motion.span
                    key={diceSpinKey}
                    initial={{ rotate: -140 }}
                    animate={{ rotate: 0 }}
                    transition={{ type: 'spring', stiffness: 420, damping: 20 }}
                    className="inline-flex"
                  >
                    <Dices className="h-3.5 w-3.5 text-indigo-500" />
                  </motion.span>
                  <span>Acak Topik</span>
                </button>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {FEATURED_QUESTS.map((quest) => {
                  const selected = topic.trim() === quest.topic;
                  return (
                    <button
                      key={quest.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => onTopicChange(selected ? '' : quest.topic)}
                      className={`tactile-key inline-flex min-h-[34px] items-center gap-1.5 rounded-xl border px-3 py-1 text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-1 dark:focus-visible:ring-offset-zinc-900 ${getQuestToneClasses(
                        quest.tone,
                        selected
                      )}`}
                    >
                      <span
                        aria-hidden="true"
                        className={`h-1.5 w-1.5 shrink-0 rounded-full ${getQuestDotClass(quest.tone)}`}
                      />
                      <span>{quest.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* CARD 2: Konteks Materi / Catatan */}
          <section
            aria-labelledby="context-card-heading"
            className="tactile-card p-4 sm:p-5"
          >
            <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2.5">
                <div
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl transition-colors ${
                    hasMaterialContext
                      ? 'bg-emerald-600 text-white shadow-xs dark:bg-emerald-500'
                      : 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300'
                  }`}
                >
                  <BookText className="h-4.5 w-4.5" />
                </div>
                <div>
                  <h2
                    id="context-card-heading"
                    className="font-display text-sm font-bold text-zinc-950 sm:text-[15px] dark:text-zinc-50"
                  >
                    Konteks Materi / Catatan
                  </h2>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                    Tempel ringkasan, catatan kuliah, artikel, atau poin belajar
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {hasMaterialContext ? (
                  <>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        readiness.densityLabel === 'Kaya Materi'
                          ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-500/30'
                          : readiness.densityLabel === 'Ideal'
                            ? 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200/80 dark:bg-indigo-500/15 dark:text-indigo-300 dark:ring-indigo-500/30'
                            : 'bg-sky-50 text-sky-700 ring-1 ring-sky-200/80 dark:bg-sky-500/15 dark:text-sky-300 dark:ring-sky-500/30'
                      }`}
                    >
                      {readiness.densityLabel}
                    </span>
                    <span className="rounded-md bg-zinc-100 px-2 py-0.5 font-mono text-[11px] font-medium text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                      {contextWords.toLocaleString('id-ID')} kata
                    </span>
                    {materialContext.length > 260 && (
                      <button
                        type="button"
                        onClick={() => setContextExpanded((prev) => !prev)}
                        aria-label={contextExpanded ? 'Ringkas kotak catatan' : 'Perluas kotak catatan'}
                        className="inline-flex min-h-[30px] items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2 py-1 text-[11px] font-semibold text-zinc-600 transition-colors hover:border-zinc-300 hover:text-zinc-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300"
                      >
                        {contextExpanded ? (
                          <Minimize2 className="h-3 w-3" />
                        ) : (
                          <Maximize2 className="h-3 w-3" />
                        )}
                        <span>{contextExpanded ? 'Ringkas' : 'Perluas'}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        onMaterialContextChange('');
                        setContextExpanded(false);
                      }}
                      className="inline-flex min-h-[30px] items-center rounded-lg px-2 py-1 text-[11px] font-semibold text-zinc-500 transition-colors hover:bg-rose-50 hover:text-rose-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 dark:text-zinc-400 dark:hover:bg-rose-500/10 dark:hover:text-rose-400"
                    >
                      Bersihkan
                    </button>
                  </>
                ) : (
                  <span className="rounded-md bg-zinc-100 px-2 py-0.5 text-[10px] font-medium text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400">
                    Opsional
                  </span>
                )}
              </div>
            </div>

            <textarea
              ref={contextRef}
              id="quiz-material-context-input"
              aria-labelledby="context-card-heading"
              value={materialContext}
              onChange={(e) => onMaterialContextChange(e.target.value)}
              placeholder="Tempel ringkasan materi, catatan kuliah, potongan modul, artikel, atau poin-poin penting yang ingin diujikan di sini..."
              className="w-full resize-none rounded-2xl border border-zinc-200/90 bg-zinc-50/70 px-4 py-3 text-sm leading-relaxed text-zinc-950 placeholder:text-zinc-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/12 sm:text-[15px] dark:border-zinc-800 dark:bg-zinc-950/75 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-indigo-400 dark:focus:bg-zinc-950"
            />
          </section>

          {/* CARD 3: Portal Lampiran Multimodal */}
          <section
            aria-labelledby="attachments-card-heading"
            className="tactile-card p-4 sm:p-5"
          >
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl transition-colors ${
                    readyFiles.length > 0
                      ? 'bg-violet-600 text-white shadow-xs dark:bg-violet-500'
                      : 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300'
                  }`}
                >
                  <Paperclip className="h-4.5 w-4.5" />
                </div>
                <div>
                  <h2
                    id="attachments-card-heading"
                    className="font-display text-sm font-bold text-zinc-950 sm:text-[15px] dark:text-zinc-50"
                  >
                    Lampiran Multimodal
                  </h2>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                    Gambar, video, audio, PDF, slide, tabel, atau berkas kode
                  </p>
                </div>
              </div>

              {readyFiles.length > 0 ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-violet-50 px-2.5 py-0.5 font-mono text-[10px] font-bold text-violet-700 ring-1 ring-violet-200/80 dark:bg-violet-500/15 dark:text-violet-300 dark:ring-violet-500/30">
                  <Sparkles className="h-3 w-3" />
                  <span>{readyFiles.length} file siap</span>
                </span>
              ) : (
                <span className="rounded-md bg-zinc-100 px-2 py-0.5 text-[10px] font-medium text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400">
                  Multi-format AI
                </span>
              )}
            </div>

            <FileDropzone
              onFilesSelected={onAddFiles}
              hasFiles={materials.length > 0}
            />
            <FileChipList
              materials={materials}
              onRemove={onRemoveMaterial}
              onClearAll={
                onClearMaterials ??
                (() => materials.forEach((m) => onRemoveMaterial(m.id)))
              }
            />
          </section>

          {/* CARD 4 (Dynamic): Perisai Sumber Materi (Source Grounding Policy) */}
          <AnimatePresence initial={false}>
            {hasSourceMaterial && (
              <motion.section
                aria-labelledby="source-policy-heading"
                initial={{ opacity: 0, height: 0, y: 8 }}
                animate={{ opacity: 1, height: 'auto', y: 0 }}
                exit={{ opacity: 0, height: 0, y: -6 }}
                transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                className="overflow-hidden"
              >
                <div className="tactile-card p-4 sm:p-5">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300">
                        <ShieldCheck className="h-4.5 w-4.5" />
                      </div>
                      <div>
                        <h2
                          id="source-policy-heading"
                          className="font-display text-sm font-bold text-zinc-950 sm:text-[15px] dark:text-zinc-50"
                        >
                          Cakupan Penggunaan Sumber Materi
                        </h2>
                        <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                          Atur seberapa ketat AI mengacu pada bahan yang Anda berikan
                        </p>
                      </div>
                    </div>

                    <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[10px] font-bold text-indigo-700 ring-1 ring-indigo-200/80 dark:bg-indigo-500/15 dark:text-indigo-300 dark:ring-indigo-500/30">
                      {sourceDetectionBadge}
                    </span>
                  </div>

                  <div
                    role="radiogroup"
                    aria-labelledby="source-policy-heading"
                    className="grid grid-cols-1 gap-2.5 sm:grid-cols-3"
                  >
                    {SOURCE_STRICTNESS_OPTIONS.map((opt, idx) => {
                      const selected = sourceStrictness === opt.id;
                      const visual = getStrictnessVisual(opt.id);
                      const Icon = visual.icon;

                      return (
                        <button
                          key={opt.id}
                          ref={(el) => {
                            strictnessRefs.current[idx] = el;
                          }}
                          type="button"
                          role="radio"
                          aria-checked={selected}
                          aria-labelledby={`strictness-${opt.id}-label`}
                          aria-describedby={`strictness-${opt.id}-desc`}
                          tabIndex={selected ? 0 : -1}
                          onClick={() => onSourceStrictnessChange(opt.id)}
                          onKeyDown={(e) => handleStrictnessKeyDown(e, idx)}
                          className={`tactile-key flex flex-col justify-between rounded-2xl border p-3.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-1 dark:focus-visible:ring-offset-zinc-900 ${
                            selected
                              ? visual.activeCard
                              : 'border-zinc-200/90 border-b-zinc-300/85 bg-zinc-50/55 hover:border-zinc-300 hover:bg-white dark:border-zinc-800 dark:border-b-zinc-950 dark:bg-zinc-950/60 dark:hover:border-zinc-700'
                          }`}
                        >
                          <div>
                            <div className="flex items-start justify-between gap-2">
                              <span
                                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl transition-colors ${
                                  selected
                                    ? visual.activeIcon
                                    : 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400'
                                }`}
                              >
                                <Icon className="h-4 w-4" />
                              </span>
                              {selected && (
                                <CheckCircle2
                                  aria-hidden="true"
                                  className={`h-4 w-4 shrink-0 ${visual.checkColor}`}
                                />
                              )}
                            </div>

                            <span
                              id={`strictness-${opt.id}-label`}
                              className="mt-2.5 block font-display text-xs font-bold text-zinc-950 sm:text-[13px] dark:text-zinc-50"
                            >
                              {opt.label}
                            </span>
                            <p
                              id={`strictness-${opt.id}-desc`}
                              className="mt-1 text-[11px] leading-relaxed text-zinc-500 dark:text-zinc-400"
                            >
                              {opt.description}
                            </p>
                          </div>

                          <div className="mt-3 pt-1">
                            <span
                              className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[10px] font-semibold transition-colors ${
                                selected
                                  ? visual.activePerk
                                  : 'bg-zinc-100 text-zinc-500 dark:bg-zinc-800/90 dark:text-zinc-400'
                              }`}
                            >
                              <Check className="h-2.5 w-2.5" />
                              <span>{visual.perk}</span>
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </motion.section>
            )}
          </AnimatePresence>
        </div>

        {/* RIGHT STICKY COLUMN (5/12): Live Mission Briefing Cockpit */}
        <aside
          aria-labelledby="material-briefing-heading"
          className="lg:sticky lg:top-20 lg:col-span-5"
        >
          <div className="tactile-card relative overflow-hidden">
            {/* Dynamic Top Accent Strip */}
            <div
              aria-hidden="true"
              className={`h-1.5 w-full bg-gradient-to-r transition-all duration-500 ${readinessStyles.accentStrip}`}
            />

            {/* Reactive Ambient Top Glow */}
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute inset-x-0 top-0 h-36 bg-gradient-to-b transition-all duration-500 ${readinessStyles.ticketGlow}`}
            />

            <div className="relative p-5">
              {/* Cockpit Header */}
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h2
                    id="material-briefing-heading"
                    className="font-display text-sm font-bold text-zinc-950 sm:text-[15px] dark:text-zinc-50"
                  >
                    Ringkasan Materi
                  </h2>
                  <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                    Radar kesiapan bahan sebelum masuk konfigurasi
                  </p>
                </div>

                <span
                  className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ${readinessStyles.badge}`}
                >
                  <Gauge className="h-3 w-3" />
                  <span>{readiness.tierLabel}</span>
                </span>
              </div>

              {/* Stepped Material Readiness Power Gauge */}
              <div className="mt-4 rounded-2xl border border-zinc-200/80 bg-white/85 p-3.5 dark:border-zinc-800 dark:bg-zinc-950/75">
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-semibold text-zinc-600 dark:text-zinc-300">
                    Daya Materi
                  </span>
                  <span className="font-mono font-bold text-zinc-800 dark:text-zinc-200">
                    {readiness.level}/4
                  </span>
                </div>

                <div
                  role="progressbar"
                  aria-valuenow={readiness.level}
                  aria-valuemin={0}
                  aria-valuemax={4}
                  aria-label={`Kesiapan materi ${readiness.level} dari 4 (${readiness.tierLabel})`}
                  className="mt-2 flex items-center gap-1.5"
                >
                  {[1, 2, 3, 4].map((bar) => (
                    <motion.span
                      key={bar}
                      animate={{
                        scaleY: bar <= readiness.level ? 1 : 0.85,
                      }}
                      transition={{ duration: 0.2 }}
                      className={`h-2.5 flex-1 rounded-full transition-colors duration-300 ${
                        bar <= readiness.level
                          ? readinessStyles.bar
                          : 'bg-zinc-200/90 dark:bg-zinc-800'
                      }`}
                    />
                  ))}
                </div>

                <p className="mt-2.5 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
                  {readiness.summaryHint}
                </p>
              </div>

              {/* 3 Interactive Loadout Slots */}
              <div className="mt-4 space-y-2">
                {/* Slot 1: Topik */}
                <div
                  className={`flex items-center justify-between gap-3 rounded-2xl border px-3.5 py-2.5 transition-colors ${
                    hasTopic
                      ? 'border-indigo-200/90 bg-indigo-50/40 dark:border-indigo-500/30 dark:bg-indigo-500/10'
                      : 'border-zinc-200/75 bg-zinc-50/60 dark:border-zinc-800/80 dark:bg-zinc-950/55'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-xl ${
                        hasTopic
                          ? 'bg-indigo-600 text-white dark:bg-indigo-500'
                          : 'bg-zinc-200/80 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400'
                      }`}
                    >
                      <Compass className="h-3.5 w-3.5" />
                    </span>
                    <div className="min-w-0">
                      <span className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
                        Slot 01 · Topik
                      </span>
                      <p className="truncate text-xs font-bold text-zinc-900 dark:text-zinc-100">
                        {hasTopic
                          ? topic.trim()
                          : hasSourceMaterial
                            ? 'Otomatis dari bahan terlampir'
                            : 'Belum diisi'}
                      </p>
                    </div>
                  </div>
                  {hasTopic && (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400" />
                  )}
                </div>

                {/* Slot 2: Catatan */}
                <div
                  className={`flex items-center justify-between gap-3 rounded-2xl border px-3.5 py-2.5 transition-colors ${
                    hasMaterialContext
                      ? 'border-emerald-200/90 bg-emerald-50/40 dark:border-emerald-500/30 dark:bg-emerald-500/10'
                      : 'border-zinc-200/75 bg-zinc-50/60 dark:border-zinc-800/80 dark:bg-zinc-950/55'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-xl ${
                        hasMaterialContext
                          ? 'bg-emerald-600 text-white dark:bg-emerald-500'
                          : 'bg-zinc-200/80 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400'
                      }`}
                    >
                      <BookText className="h-3.5 w-3.5" />
                    </span>
                    <div className="min-w-0">
                      <span className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
                        Slot 02 · Catatan
                      </span>
                      <p className="truncate text-xs font-bold text-zinc-900 dark:text-zinc-100">
                        {hasMaterialContext
                          ? `${contextWords.toLocaleString('id-ID')} kata · ${readiness.densityLabel}`
                          : 'Belum ada catatan'}
                      </p>
                    </div>
                  </div>
                  {hasMaterialContext && (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  )}
                </div>

                {/* Slot 3: Lampiran File */}
                <div
                  className={`flex items-center justify-between gap-3 rounded-2xl border px-3.5 py-2.5 transition-colors ${
                    errorFiles.length > 0 && readyFiles.length === 0
                      ? 'border-rose-300/90 bg-rose-50/50 dark:border-rose-500/35 dark:bg-rose-500/10'
                      : readyFiles.length > 0
                        ? 'border-violet-200/90 bg-violet-50/40 dark:border-violet-500/30 dark:bg-violet-500/10'
                        : 'border-zinc-200/75 bg-zinc-50/60 dark:border-zinc-800/80 dark:bg-zinc-950/55'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-xl ${
                        errorFiles.length > 0 && readyFiles.length === 0
                          ? 'bg-rose-600 text-white dark:bg-rose-500'
                          : readyFiles.length > 0
                            ? 'bg-violet-600 text-white dark:bg-violet-500'
                            : 'bg-zinc-200/80 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400'
                      }`}
                    >
                      <Paperclip className="h-3.5 w-3.5" />
                    </span>
                    <div className="min-w-0">
                      <span className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
                        Slot 03 · Lampiran
                      </span>
                      <p className="truncate text-xs font-bold text-zinc-900 dark:text-zinc-100">
                        {readyFiles.length > 0
                          ? `${readyFiles.length} file siap (${formatFileSize(totalFileBytes)})`
                          : errorFiles.length > 0
                            ? `${errorFiles.length} file gagal diproses`
                            : 'Belum ada file'}
                      </p>
                    </div>
                  </div>
                  {errorFiles.length > 0 ? (
                    <AlertCircle className="h-4 w-4 shrink-0 text-rose-500" />
                  ) : readyFiles.length > 0 ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-violet-600 dark:text-violet-400" />
                  ) : null}
                </div>
              </div>

              {/* Active Policy & Memory Transparency Chips */}
              {(hasSourceMaterial || materials.length > 0 || errorFiles.length > 0) && (
                <div className="mt-3.5 space-y-2 border-t border-zinc-100 pt-3.5 dark:border-zinc-800/90">
                  {hasSourceMaterial && (
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="inline-flex items-center gap-1.5 text-zinc-500 dark:text-zinc-400">
                        <ShieldCheck className="h-3.5 w-3.5 text-indigo-500" />
                        <span>Kebijakan sumber</span>
                      </span>
                      <span className="rounded-lg bg-indigo-50 px-2 py-0.5 text-[11px] font-bold text-indigo-700 ring-1 ring-indigo-200/80 dark:bg-indigo-500/15 dark:text-indigo-300 dark:ring-indigo-500/30">
                        {sourcePolicyMeta.shortLabel}
                      </span>
                    </div>
                  )}

                  {errorFiles.length > 0 && readyFiles.length > 0 && (
                    <p className="flex items-start gap-1.5 rounded-xl border border-amber-200/80 bg-amber-50/75 px-3 py-2 text-[11px] leading-snug text-amber-800 dark:border-amber-500/25 dark:bg-amber-500/10 dark:text-amber-300">
                      <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      <span>
                        {errorFiles.length} file gagal dibaca akan dilewati saat kuis dibuat.
                      </span>
                    </p>
                  )}

                  {materials.length > 0 && (
                    <p className="flex items-start gap-1.5 text-[11px] leading-snug text-zinc-400 dark:text-zinc-500">
                      <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      <span>
                        Lampiran file disimpan di memori sesi aktif (tidak tersimpan ulang jika halaman di-refresh).
                      </span>
                    </p>
                  )}
                </div>
              )}

              {/* Desktop Hero Tactile CTA (Zero bottom-dock occlusion on desktop!) */}
              <div className="mt-5 hidden lg:block">
                <button
                  type="button"
                  disabled={!canContinue}
                  onClick={onContinue}
                  className="tactile-cta flex w-full items-center justify-center gap-2 rounded-2xl border border-indigo-600 border-b-indigo-800 bg-gradient-to-r from-indigo-600 via-indigo-600 to-violet-600 px-5 py-3.5 text-sm font-bold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-45 dark:border-indigo-400 dark:border-b-indigo-700 dark:from-indigo-500 dark:via-indigo-500 dark:to-violet-500 dark:focus-visible:ring-offset-zinc-950"
                >
                  <span>Lanjut ke Konfigurasi</span>
                  <ArrowRight className="h-4 w-4" />
                  {canContinue && (
                    <kbd className="ml-1 hidden rounded-md bg-white/15 px-1.5 py-0.5 font-mono text-[10px] font-medium text-white/90 xl:inline-block">
                      Ctrl+↵
                    </kbd>
                  )}
                </button>

                {blockerMessage && (
                  <p
                    role="status"
                    aria-live="polite"
                    className={`mt-2.5 text-center text-xs font-medium ${
                      errorFiles.length > 0 && !canContinue
                        ? 'text-rose-600 dark:text-rose-400'
                        : 'text-zinc-500 dark:text-zinc-400'
                    }`}
                  >
                    {blockerMessage}
                  </p>
                )}
              </div>
            </div>
          </div>
        </aside>
      </div>

      {/* Mobile & Tablet Single Always-Reachable Sticky Launch Dock (Cohesive with ConfigPage) */}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-zinc-200/85 bg-white/92 px-4 pt-3 pb-safe backdrop-blur-xl lg:hidden dark:border-zinc-800/90 dark:bg-zinc-950/92">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-xs font-bold text-zinc-900 dark:text-zinc-100">
              {canContinue ? readiness.tierLabel : 'Belum siap lanjut'}
            </p>
            <p
              className={`truncate text-[11px] ${
                errorFiles.length > 0 && !canContinue
                  ? 'font-medium text-rose-600 dark:text-rose-400'
                  : 'text-zinc-500 dark:text-zinc-400'
              }`}
            >
              {blockerMessage ?? (mobileStatusSummary || 'Materi siap dikonfigurasi')}
            </p>
          </div>

          <button
            type="button"
            disabled={!canContinue}
            onClick={onContinue}
            className="tactile-cta inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-2xl border border-indigo-600 border-b-indigo-800 bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-2.5 text-sm font-bold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-45 dark:border-indigo-400 dark:border-b-indigo-700 dark:from-indigo-500 dark:to-violet-500"
          >
            <span>Konfigurasi</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </motion.section>
  );
}
