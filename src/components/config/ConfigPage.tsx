import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowLeft,
  BookOpenCheck,
  BookText,
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  Compass,
  Flame,
  Gauge,
  Globe,
  GraduationCap,
  Hash,
  Info,
  KeyRound,
  Minus,
  Paperclip,
  Plus,
  RotateCcw,
  ShieldCheck,
  Shuffle,
  SlidersHorizontal,
  Sparkles,
  Zap,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  DEFAULT_QUIZ_CONFIG,
  QUESTION_COUNT_PRESETS,
  QUICK_SCENARIO_PRESETS,
  SOURCE_STRICTNESS_OPTIONS,
  WRITING_STYLE_SUGGESTIONS,
  computeChallengeTelemetry,
  formatPerQuestionSeconds,
  getQuizTypeMeta,
  getSourceStrictnessMeta,
  matchQuickScenarioPreset,
  type QuickScenarioPreset,
} from '../../constants/presets';
import type { QuizConfig, UploadedMaterial } from '../../types/quiz';
import { SegmentedControl } from '../ui/SegmentedControl';
import { ToastBanner } from '../ui/ToastBanner';
import { ApiSettingsCard } from './ApiSettingsCard';
import { DifficultySelector } from './DifficultySelector';
import { DurationSelector } from './DurationSelector';
import {
  QuizTypeMiniPreview,
  QuizTypePickerModal,
  getQuizTypeVisual,
} from './QuizTypePickerModal';

interface ConfigPageProps {
  topic: string;
  materialContext: string;
  materials: UploadedMaterial[];
  config: QuizConfig;
  onConfigChange: (patch: Partial<QuizConfig>) => void;
  onResetConfig?: () => void;
  rememberKey: boolean;
  onRememberKeyChange: (remember: boolean) => void;
  onClearApiKey: () => void;
  error: string | null;
  onDismissError: () => void;
  onBack: () => void;
  onGenerate: () => void;
}

const NAV_MODE_OPTIONS = [
  { value: 'free' as const, label: 'Bebas' },
  { value: 'sequential' as const, label: 'Sekuensial' },
];

const LANGUAGE_OPTIONS = [
  { value: 'id' as const, label: 'Indonesia' },
  { value: 'en' as const, label: 'English' },
];

function getPresetVisual(tone: QuickScenarioPreset['tone']) {
  switch (tone) {
    case 'emerald':
      return {
        icon: BookOpenCheck,
        iconBox: 'bg-emerald-100/90 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300',
        activeBorder:
          'border-emerald-500 border-b-emerald-700 bg-emerald-50/70 ring-2 ring-emerald-500/15 dark:border-emerald-400 dark:border-b-emerald-600 dark:bg-emerald-500/12',
      };
    case 'amber':
      return {
        icon: Zap,
        iconBox: 'bg-amber-100/90 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300',
        activeBorder:
          'border-amber-500 border-b-amber-700 bg-amber-50/70 ring-2 ring-amber-500/15 dark:border-amber-400 dark:border-b-amber-600 dark:bg-amber-500/12',
      };
    case 'indigo':
      return {
        icon: GraduationCap,
        iconBox: 'bg-indigo-100/90 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300',
        activeBorder:
          'border-indigo-500 border-b-indigo-700 bg-indigo-50/70 ring-2 ring-indigo-500/15 dark:border-indigo-400 dark:border-b-indigo-600 dark:bg-indigo-500/12',
      };
    case 'rose':
      return {
        icon: Flame,
        iconBox: 'bg-rose-100/90 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300',
        activeBorder:
          'border-rose-500 border-b-rose-700 bg-rose-50/70 ring-2 ring-rose-500/15 dark:border-rose-400 dark:border-b-rose-600 dark:bg-rose-500/12',
      };
  }
}

function getTelemetryToneClasses(tone: 'emerald' | 'sky' | 'indigo' | 'amber' | 'rose') {
  switch (tone) {
    case 'emerald':
      return {
        badge:
          'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-500/30',
        bar: 'bg-emerald-500 dark:bg-emerald-400',
      };
    case 'sky':
      return {
        badge:
          'bg-sky-50 text-sky-700 ring-1 ring-sky-200/80 dark:bg-sky-500/15 dark:text-sky-300 dark:ring-sky-500/30',
        bar: 'bg-sky-500 dark:bg-sky-400',
      };
    case 'indigo':
      return {
        badge:
          'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200/80 dark:bg-indigo-500/15 dark:text-indigo-300 dark:ring-indigo-500/30',
        bar: 'bg-indigo-500 dark:bg-indigo-400',
      };
    case 'amber':
      return {
        badge:
          'bg-amber-50 text-amber-800 ring-1 ring-amber-200/80 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-500/30',
        bar: 'bg-amber-500 dark:bg-amber-400',
      };
    case 'rose':
      return {
        badge:
          'bg-rose-50 text-rose-700 ring-1 ring-rose-200/80 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-500/30',
        bar: 'bg-rose-500 dark:bg-rose-400',
      };
  }
}

export function ConfigPage({
  topic,
  materialContext,
  materials,
  config,
  onConfigChange,
  onResetConfig,
  rememberKey,
  onRememberKeyChange,
  onClearApiKey,
  error,
  onDismissError,
  onBack,
  onGenerate,
}: ConfigPageProps) {
  const [typePickerOpen, setTypePickerOpen] = useState(false);
  const [countDraft, setCountDraft] = useState(String(config.questionCount));
  const [navResetNotice, setNavResetNotice] = useState(false);
  const [apiFocusSignal, setApiFocusSignal] = useState(0);

  const activeCustomCount = [
    config.writingStyle.trim(),
    config.additionalInstructions.trim(),
    config.restrictions.trim(),
  ].filter(Boolean).length;

  const [advancedOpen, setAdvancedOpen] = useState<boolean>(() => activeCustomCount > 0);

  const studyModeRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const instructionsRef = useRef<HTMLTextAreaElement | null>(null);
  const restrictionsRef = useRef<HTMLTextAreaElement | null>(null);

  // Sync questionCount draft when changed externally (presets, stepper, reset)
  useEffect(() => {
    setCountDraft(String(config.questionCount));
  }, [config.questionCount]);

  // Auto-resize custom instruction textareas smoothly
  useEffect(() => {
    if (!advancedOpen) return;
    const resize = (el: HTMLTextAreaElement | null) => {
      if (!el) return;
      el.style.height = 'auto';
      el.style.height = `${Math.min(180, Math.max(68, el.scrollHeight))}px`;
    };
    resize(instructionsRef.current);
    resize(restrictionsRef.current);
  }, [config.additionalInstructions, config.restrictions, advancedOpen]);

  const readyFileCount = materials.filter((m) => m.status === 'ready').length;
  const errorFileCount = materials.filter((m) => m.status === 'error').length;
  const hasContext = materialContext.trim().length > 0;
  const hasSources = hasContext || readyFileCount > 0;
  const showContextStrip = topic.trim().length > 0 || hasSources || errorFileCount > 0;

  const activeTypeMeta = getQuizTypeMeta(config.quizType);
  const activeTypeVisual = getQuizTypeVisual(config.quizType);
  const ActiveTypeIcon = activeTypeVisual.icon;
  const sourcePolicyMeta = getSourceStrictnessMeta(config.sourceStrictness);

  const activePresetId = useMemo(() => matchQuickScenarioPreset(config), [config]);
  const telemetry = useMemo(() => computeChallengeTelemetry(config), [config]);
  const telemetryTone = getTelemetryToneClasses(telemetry.intensityTone);

  const hasApiKey = config.apiKey.trim().length > 0;
  const isPerQuestionMode =
    config.navigationMode === 'sequential' && config.durationScope === 'per_question';
  const validDuration = isPerQuestionMode
    ? config.perQuestionSeconds !== null &&
      config.perQuestionSeconds >= 5 &&
      config.perQuestionSeconds <= 600
    : config.durationMode === 'unlimited' ||
      (config.durationMinutes !== null &&
        config.durationMinutes >= 1 &&
        config.durationMinutes <= 300);

  const parsedCountDraft = parseInt(countDraft, 10);
  const countDraftError =
    countDraft === ''
      ? 'Isi jumlah soal (1–50).'
      : Number.isNaN(parsedCountDraft) || parsedCountDraft < 1
        ? 'Minimal 1 pertanyaan.'
        : parsedCountDraft > 50
          ? 'Maksimal 50 pertanyaan.'
          : null;

  const validCount =
    !countDraftError && config.questionCount >= 1 && config.questionCount <= 50;
  const canGenerate = hasApiKey && validDuration && validCount;

  // Power-user shortcut: Ctrl/Cmd + Enter starts quiz when ready
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && !typePickerOpen && canGenerate) {
        e.preventDefault();
        onGenerate();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [typePickerOpen, canGenerate, onGenerate]);

  const durationSummaryText = isPerQuestionMode
    ? `${formatPerQuestionSeconds(config.perQuestionSeconds ?? 45)}/soal`
    : config.durationMode !== 'unlimited' && config.durationMinutes
      ? `${config.durationMinutes} mnt`
      : 'Tak terbatas';

  const blockerReason = !hasApiKey
    ? 'Masukkan Gemini API Key untuk mengaktifkan pembuatan kuis.'
    : !validCount
      ? 'Periksa jumlah pertanyaan (rentang 1–50 soal).'
      : !validDuration
        ? isPerQuestionMode
          ? 'Periksa durasi kustom per soal (5–600 detik).'
          : 'Periksa durasi kustom total kuis (1–300 menit).'
        : null;

  const isNonDefaultConfig =
    config.quizType !== DEFAULT_QUIZ_CONFIG.quizType ||
    config.questionCount !== DEFAULT_QUIZ_CONFIG.questionCount ||
    config.difficulty !== DEFAULT_QUIZ_CONFIG.difficulty ||
    config.studyMode !== DEFAULT_QUIZ_CONFIG.studyMode ||
    config.navigationMode !== DEFAULT_QUIZ_CONFIG.navigationMode ||
    config.durationMode !== DEFAULT_QUIZ_CONFIG.durationMode ||
    config.durationScope !== DEFAULT_QUIZ_CONFIG.durationScope ||
    config.shuffleQuestions !== DEFAULT_QUIZ_CONFIG.shuffleQuestions ||
    config.shuffleOptions !== DEFAULT_QUIZ_CONFIG.shuffleOptions ||
    config.language !== DEFAULT_QUIZ_CONFIG.language ||
    activeCustomCount > 0;

  // Mood-reactive ambient tint (escalates to amber/rose at L7-L9, else matches quiz type)
  const ambientBlobClass =
    config.difficulty !== null && config.difficulty >= 9
      ? 'bg-rose-500/[0.08] dark:bg-rose-500/[0.15]'
      : config.difficulty !== null && config.difficulty >= 7
        ? 'bg-amber-500/[0.08] dark:bg-amber-500/[0.14]'
        : activeTypeVisual.ambientClass;

  const handleNavigationModeChange = (navigationMode: QuizConfig['navigationMode']) => {
    if (navigationMode === 'free' && config.durationScope === 'per_question') {
      setNavResetNotice(true);
      onConfigChange({
        navigationMode,
        durationScope: 'total',
        durationMode: 'unlimited',
        durationMinutes: null,
      });
    } else {
      setNavResetNotice(false);
      onConfigChange({ navigationMode });
    }
  };

  const handleCycleSourceStrictness = () => {
    const idx = SOURCE_STRICTNESS_OPTIONS.findIndex((o) => o.id === config.sourceStrictness);
    const next = SOURCE_STRICTNESS_OPTIONS[(idx + 1) % SOURCE_STRICTNESS_OPTIONS.length];
    onConfigChange({ sourceStrictness: next.id });
  };

  const handleReset = () => {
    setNavResetNotice(false);
    if (onResetConfig) {
      onResetConfig();
    } else {
      onConfigChange({
        ...DEFAULT_QUIZ_CONFIG,
        apiKey: config.apiKey,
        model: config.model,
        effort: config.effort,
        sourceStrictness: config.sourceStrictness,
      });
    }
  };

  const handleAdjustCount = (delta: number) => {
    const next = Math.min(50, Math.max(1, config.questionCount + delta));
    setCountDraft(String(next));
    onConfigChange({ questionCount: next });
  };

  const handleStudyModeKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, idx: number) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown' || e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      const nextIdx = idx === 0 ? 1 : 0;
      onConfigChange({ studyMode: nextIdx === 0 ? 'exam' : 'learning' });
      studyModeRefs.current[nextIdx]?.focus();
    }
  };

  const handleJumpToApiKey = () => {
    setApiFocusSignal((prev) => prev + 1);
  };

  const isOpenEndedType = config.quizType === 'essay' || config.quizType === 'short_answer';

  return (
    <motion.section
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      className="relative mx-auto w-full max-w-6xl px-4 pb-28 pt-5 sm:px-6 sm:pt-7 lg:pb-14"
    >
      {/* Subtle Mood-Reactive Ambient Halo */}
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed left-1/2 top-10 -z-10 h-[360px] w-[min(92vw,760px)] -translate-x-1/2 rounded-full blur-3xl transition-colors duration-700 ${ambientBlobClass}`}
      />

      {/* Top Studio Header & Interactive Context Strip */}
      <div className="mb-5 flex flex-col gap-3.5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <button
            type="button"
            onClick={onBack}
            className="-ml-2 inline-flex min-h-[34px] items-center gap-1.5 rounded-xl px-2 py-1 text-xs font-medium text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-100"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Kembali ke Materi</span>
          </button>

          <div className="mt-1 flex flex-wrap items-center gap-2.5">
            <h1 className="font-display text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl dark:text-zinc-50">
              Konfigurasi Kuis
            </h1>
            {isNonDefaultConfig && (
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex min-h-[30px] items-center gap-1 rounded-xl border border-zinc-200/90 bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-zinc-600 transition-colors hover:border-zinc-300 hover:text-zinc-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:border-zinc-700 dark:hover:text-zinc-100"
              >
                <RotateCcw className="h-3 w-3" />
                <span>Reset Default</span>
              </button>
            )}
          </div>
          <p className="mt-1 text-xs text-zinc-500 sm:text-sm dark:text-zinc-400">
            Pilih skenario cepat atau sesuaikan format, tempo, dan tingkat tantangan sesi Anda.
          </p>
        </div>

        {/* Rich Context Summary Bar (Guarded against empty render; interactive source policy pill) */}
        {showContextStrip && (
          <div className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-zinc-200/90 bg-white/92 px-3 py-2 text-xs text-zinc-600 shadow-2xs backdrop-blur-sm dark:border-zinc-800 dark:bg-zinc-900/85 dark:text-zinc-300">
            {topic.trim() && (
              <span
                title={topic.trim()}
                className="max-w-[210px] truncate font-semibold text-zinc-900 dark:text-zinc-100"
              >
                &ldquo;{topic.trim()}&rdquo;
              </span>
            )}
            {hasContext && (
              <span className="inline-flex items-center gap-1 rounded-lg bg-zinc-100 px-2 py-0.5 text-[11px] font-medium text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                <BookText className="h-3 w-3 text-indigo-500" />
                Konteks
              </span>
            )}
            {readyFileCount > 0 && (
              <span className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
                <Paperclip className="h-3 w-3" />
                {readyFileCount} file
              </span>
            )}
            {errorFileCount > 0 && (
              <span className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">
                <AlertTriangle className="h-3 w-3" />
                {errorFileCount} gagal
              </span>
            )}
            {hasSources && (
              <button
                type="button"
                onClick={handleCycleSourceStrictness}
                title={`Kebijakan sumber: ${sourcePolicyMeta.label}. Klik untuk mengganti.`}
                aria-label={`Ubah cakupan sumber materi, saat ini ${sourcePolicyMeta.label}`}
                className="inline-flex items-center gap-1 rounded-lg border border-indigo-200/90 bg-white px-2 py-0.5 text-[11px] font-semibold text-indigo-600 transition-colors hover:border-indigo-400 hover:bg-indigo-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:border-indigo-500/30 dark:bg-zinc-950 dark:text-indigo-300 dark:hover:border-indigo-400"
              >
                <ShieldCheck className="h-3 w-3" />
                <span>{sourcePolicyMeta.shortLabel}</span>
              </button>
            )}
          </div>
        )}
      </div>

      <ToastBanner message={error} onDismiss={onDismissError} />

      {/* Quick Scenario Presets Strip (1-Click Game-Style Loadouts) */}
      <div className="mb-5">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            Skenario Cepat
          </span>
          <span className="text-[11px] text-zinc-400 dark:text-zinc-500">
            {activePresetId ? 'Preset aktif' : 'Konfigurasi kustom'}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
          {QUICK_SCENARIO_PRESETS.map((preset) => {
            const selected = activePresetId === preset.id;
            const visual = getPresetVisual(preset.tone);
            const Icon = visual.icon;
            return (
              <button
                key={preset.id}
                type="button"
                aria-pressed={selected}
                onClick={() => {
                  setNavResetNotice(false);
                  onConfigChange(preset.patch);
                }}
                className={`tactile-key group flex items-start gap-2.5 rounded-2xl border p-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-1 dark:focus-visible:ring-offset-zinc-950 ${
                  selected
                    ? visual.activeBorder
                    : 'border-zinc-200/90 border-b-zinc-300/80 bg-white/95 hover:border-zinc-300 hover:bg-white dark:border-zinc-800 dark:border-b-zinc-950 dark:bg-zinc-900/80 dark:hover:border-zinc-700'
                }`}
              >
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-105 ${visual.iconBox}`}
                >
                  <Icon className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <span className="block font-display text-xs font-bold leading-snug text-zinc-950 sm:text-[13px] dark:text-zinc-50">
                    {preset.label}
                  </span>
                  <span className="mt-0.5 block line-clamp-2 text-[11px] leading-snug text-zinc-500 sm:truncate dark:text-zinc-400">
                    {preset.tagline}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Mobile & Tablet Quick Shortcut Banner when API Key is Missing */}
      {!hasApiKey && (
        <div className="mb-5 flex items-center justify-between gap-3 rounded-2xl border border-amber-200/90 bg-amber-50/85 px-4 py-3 lg:hidden dark:border-amber-500/30 dark:bg-amber-500/10">
          <div className="flex min-w-0 items-center gap-2.5">
            <KeyRound className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
            <p className="text-xs font-medium text-amber-900 dark:text-amber-200">
              Isi Gemini API Key terlebih dahulu agar kuis dapat dibuat.
            </p>
          </div>
          <button
            type="button"
            onClick={handleJumpToApiKey}
            className="tactile-key inline-flex min-h-[34px] shrink-0 items-center gap-1 whitespace-nowrap rounded-xl border border-amber-400 border-b-amber-500 bg-white px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 dark:border-amber-500/50 dark:border-b-amber-700 dark:bg-zinc-900 dark:text-amber-300"
          >
            <span>Isi Key</span>
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Main 2-Column Tactile Arcade Architecture */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
        {/* LEFT COLUMN: Interactive Bento Loadout */}
        <div className="space-y-5 lg:col-span-7">
          {/* 1. Format Pertanyaan Showcase Card with Live Mini Mechanic Preview */}
          <section
            aria-labelledby="quiz-type-heading"
            className="tactile-card p-4 sm:p-5"
          >
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2
                id="quiz-type-heading"
                className="font-display text-sm font-bold text-zinc-950 sm:text-[15px] dark:text-zinc-50"
              >
                Tipe Pertanyaan
              </h2>
              <span className="text-[11px] font-medium text-zinc-400 dark:text-zinc-500">
                6 format interaktif
              </span>
            </div>

            <button
              type="button"
              onClick={() => setTypePickerOpen(true)}
              aria-label={`Ubah tipe pertanyaan, saat ini ${activeTypeMeta.label}`}
              className={`tactile-key group relative flex w-full items-center justify-between gap-4 overflow-hidden rounded-2xl border border-zinc-200/90 border-b-zinc-300/90 bg-gradient-to-br p-4 text-left hover:border-indigo-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 dark:border-zinc-800 dark:border-b-zinc-950 dark:hover:border-indigo-500/50 dark:focus-visible:ring-offset-zinc-900 ${activeTypeVisual.heroGradient}`}
            >
              <div className="flex min-w-0 items-start gap-3.5">
                <div
                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl shadow-xs transition-transform duration-200 group-hover:scale-105 ${activeTypeVisual.iconBg}`}
                >
                  <ActiveTypeIcon className="h-5.5 w-5.5" />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display text-base font-bold text-zinc-950 dark:text-zinc-50">
                      {activeTypeMeta.label}
                    </span>
                    <span
                      className={`rounded-md px-2 py-0.5 text-[10px] font-semibold ${activeTypeVisual.pill}`}
                    >
                      {activeTypeMeta.evaluationLabel}
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                    {activeTypeMeta.description}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-3">
                {/* Miniature visual mechanic preview on sm+ */}
                <div className="hidden opacity-90 transition-transform duration-200 group-hover:scale-105 sm:block">
                  <QuizTypeMiniPreview type={config.quizType} />
                </div>

                <div className="flex items-center gap-1 rounded-xl border border-zinc-200/90 bg-white/95 px-2.5 py-2 text-xs font-semibold text-zinc-700 shadow-2xs transition-all group-hover:border-indigo-300 group-hover:text-indigo-600 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:group-hover:border-indigo-500/50 dark:group-hover:text-indigo-400">
                  <span className="hidden sm:inline">Ganti</span>
                  <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </div>
              </div>
            </button>
          </section>

          {/* 2. Mode Sesi — Visual Duel Cards */}
          <section
            aria-labelledby="study-mode-heading"
            className="tactile-card p-4 sm:p-5"
          >
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2
                id="study-mode-heading"
                className="font-display text-sm font-bold text-zinc-950 sm:text-[15px] dark:text-zinc-50"
              >
                Mode Sesi
              </h2>
              <span className="text-[11px] text-zinc-400 dark:text-zinc-500">
                Gaya evaluasi saat mengerjakan
              </span>
            </div>

            <div
              role="radiogroup"
              aria-labelledby="study-mode-heading"
              className="grid grid-cols-1 gap-3 sm:grid-cols-2"
            >
              {[
                {
                  id: 'exam' as const,
                  label: 'Mode Ujian',
                  desc: 'Fokus penuh tanpa bocoran; skor dan pembahasan lengkap tampil setelah selesai.',
                  perks: ['Tanpa bocoran', 'Evaluasi akhir'],
                  icon: GraduationCap,
                  activeClass:
                    'border-indigo-500 border-b-indigo-700 bg-gradient-to-br from-indigo-50/80 via-white to-violet-50/40 ring-2 ring-indigo-500/15 dark:border-indigo-400 dark:border-b-indigo-600 dark:from-indigo-500/15 dark:via-zinc-900 dark:to-violet-500/10',
                  iconActive: 'bg-indigo-600 text-white shadow-xs dark:bg-indigo-500',
                  perkActive:
                    'bg-indigo-100/80 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300',
                },
                {
                  id: 'learning' as const,
                  label: 'Mode Belajar',
                  desc: isOpenEndedType
                    ? 'Tersedia Petunjuk (Hint) dan penilaian AI per soal beserta pembahasan.'
                    : 'Periksa jawaban instan per soal lengkap dengan Petunjuk (Hint) & pembahasan.',
                  perks: [
                    'Petunjuk bertahap',
                    isOpenEndedType ? 'Cek AI per soal' : 'Pembahasan instan',
                  ],
                  icon: BookOpenCheck,
                  activeClass:
                    'border-emerald-500 border-b-emerald-700 bg-gradient-to-br from-emerald-50/80 via-white to-teal-50/40 ring-2 ring-emerald-500/15 dark:border-emerald-400 dark:border-b-emerald-600 dark:from-emerald-500/15 dark:via-zinc-900 dark:to-teal-500/10',
                  iconActive: 'bg-emerald-600 text-white shadow-xs dark:bg-emerald-500',
                  perkActive:
                    'bg-emerald-100/80 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300',
                },
              ].map((item, idx) => {
                const selected = config.studyMode === item.id;
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    ref={(el) => {
                      studyModeRefs.current[idx] = el;
                    }}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    aria-labelledby={`study-mode-${item.id}-label`}
                    aria-describedby={`study-mode-${item.id}-desc`}
                    tabIndex={selected ? 0 : -1}
                    onClick={() => onConfigChange({ studyMode: item.id })}
                    onKeyDown={(e) => handleStudyModeKeyDown(e, idx)}
                    className={`tactile-key flex flex-col justify-between rounded-2xl border p-4 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-1 dark:focus-visible:ring-offset-zinc-900 ${
                      selected
                        ? item.activeClass
                        : 'border-zinc-200/90 border-b-zinc-300/85 bg-zinc-50/50 hover:border-zinc-300 hover:bg-white dark:border-zinc-800 dark:border-b-zinc-950 dark:bg-zinc-950/55 dark:hover:border-zinc-700'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div
                        className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-colors ${
                          selected
                            ? item.iconActive
                            : 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400'
                        }`}
                      >
                        <Icon className="h-4.5 w-4.5" />
                      </div>
                      <div className="min-w-0">
                        <span
                          id={`study-mode-${item.id}-label`}
                          className="block font-display text-sm font-bold text-zinc-950 dark:text-zinc-50"
                        >
                          {item.label}
                        </span>
                        <p
                          id={`study-mode-${item.id}-desc`}
                          className="mt-1 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400"
                        >
                          {item.desc}
                        </p>
                      </div>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-1.5 pt-1">
                      {item.perks.map((perk) => (
                        <span
                          key={perk}
                          className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[10px] font-semibold transition-colors ${
                            selected
                              ? item.perkActive
                              : 'bg-zinc-100 text-zinc-500 dark:bg-zinc-800/90 dark:text-zinc-400'
                          }`}
                        >
                          <Check className="h-2.5 w-2.5" />
                          <span>{perk}</span>
                        </span>
                      ))}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Subtle contextual notice when Learning Mode meets strict Per-Question Timer */}
            <AnimatePresence initial={false}>
              {config.studyMode === 'learning' && isPerQuestionMode && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden"
                >
                  <div className="mt-3 flex items-start gap-2 rounded-xl border border-amber-200/80 bg-amber-50/70 px-3 py-2 text-xs text-amber-800 dark:border-amber-500/25 dark:bg-amber-500/10 dark:text-amber-300">
                    <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <span>
                      Tip: Pada Mode Belajar dengan timer per soal, soal akan otomatis berpindah saat waktu habis sebelum pembahasan selesai dibaca.
                    </span>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </section>

          {/* 3. Power Calibration Difficulty Gauge */}
          <DifficultySelector
            value={config.difficulty}
            onChange={(difficulty) => onConfigChange({ difficulty })}
          />

          {/* 4. Bento Grid — Pengaturan Sesi (Replaces Flat Lined Form Table) */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {/* Tile A: Tactile Question Count Stepper */}
            <section
              aria-labelledby="question-count-heading"
              className="tactile-card flex flex-col justify-between p-4 sm:p-5"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300">
                    <Hash className="h-4 w-4" />
                  </div>
                  <h2
                    id="question-count-heading"
                    className="font-display text-sm font-bold text-zinc-950 dark:text-zinc-50"
                  >
                    Jumlah Pertanyaan
                  </h2>
                </div>
                <span className="font-mono text-[11px] text-zinc-400 dark:text-zinc-500">
                  1–50
                </span>
              </div>

              {/* Tactile Stepper Counter */}
              <div className="my-4 flex items-center justify-between gap-2 rounded-2xl border border-zinc-200/80 bg-zinc-50/80 p-2 dark:border-zinc-800 dark:bg-zinc-950/70">
                <button
                  type="button"
                  onClick={() => handleAdjustCount(-1)}
                  disabled={config.questionCount <= 1}
                  aria-label="Kurangi 1 pertanyaan"
                  className="tactile-key flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-zinc-200 border-b-zinc-300 bg-white text-zinc-700 hover:border-indigo-300 hover:text-indigo-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:cursor-not-allowed disabled:opacity-40 dark:border-zinc-700 dark:border-b-zinc-950 dark:bg-zinc-900 dark:text-zinc-200"
                >
                  <Minus className="h-4 w-4" />
                </button>

                <div className="flex items-baseline justify-center gap-1.5">
                  <input
                    type="text"
                    inputMode="numeric"
                    value={countDraft}
                    onChange={(e) => {
                      const raw = e.target.value.replace(/[^\d]/g, '').slice(0, 3);
                      setCountDraft(raw);
                      const n = parseInt(raw, 10);
                      if (!Number.isNaN(n) && n >= 1 && n <= 50) {
                        onConfigChange({ questionCount: n });
                      }
                    }}
                    onBlur={() => {
                      const n = parseInt(countDraft, 10);
                      const clamped = Number.isNaN(n) ? 10 : Math.min(50, Math.max(1, n));
                      setCountDraft(String(clamped));
                      onConfigChange({ questionCount: clamped });
                    }}
                    aria-label="Jumlah soal kustom"
                    aria-invalid={Boolean(countDraftError)}
                    className={`w-16 rounded-xl border bg-white py-1 text-center font-mono text-2xl font-bold tabular-nums text-zinc-950 focus:outline-none focus:ring-4 dark:bg-zinc-900 dark:text-zinc-50 ${
                      countDraftError
                        ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/15'
                        : 'border-transparent focus:border-indigo-500 focus:ring-indigo-500/15'
                    }`}
                  />
                  <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">soal</span>
                </div>

                <button
                  type="button"
                  onClick={() => handleAdjustCount(1)}
                  disabled={config.questionCount >= 50}
                  aria-label="Tambah 1 pertanyaan"
                  className="tactile-key flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-zinc-200 border-b-zinc-300 bg-white text-zinc-700 hover:border-indigo-300 hover:text-indigo-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:cursor-not-allowed disabled:opacity-40 dark:border-zinc-700 dark:border-b-zinc-950 dark:bg-zinc-900 dark:text-zinc-200"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>

              {countDraftError && (
                <p role="alert" className="mb-2 text-xs font-medium text-rose-600 dark:text-rose-400">
                  {countDraftError}
                </p>
              )}

              {/* Quick Count Preset Chips */}
              <div className="grid grid-cols-4 gap-1.5">
                {QUESTION_COUNT_PRESETS.map((num) => {
                  const selected = config.questionCount === num && !countDraftError;
                  return (
                    <button
                      key={num}
                      type="button"
                      aria-pressed={selected}
                      aria-label={`${num} pertanyaan`}
                      onClick={() => {
                        setCountDraft(String(num));
                        onConfigChange({ questionCount: num });
                      }}
                      className={`tactile-key min-h-[36px] rounded-xl border py-1.5 font-mono text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-1 dark:focus-visible:ring-offset-zinc-900 ${
                        selected
                          ? 'border-indigo-600 border-b-indigo-800 bg-indigo-600 text-white shadow-xs dark:border-indigo-400 dark:border-b-indigo-700 dark:bg-indigo-500'
                          : 'border-zinc-200 border-b-zinc-300 bg-white text-zinc-700 hover:border-zinc-300 hover:text-zinc-950 dark:border-zinc-800 dark:border-b-zinc-950 dark:bg-zinc-950/70 dark:text-zinc-300 dark:hover:border-zinc-700'
                      }`}
                    >
                      {num}
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Tile B: Alur Pengerjaan & Bahasa */}
            <section
              aria-labelledby="flow-language-heading"
              className="tactile-card flex flex-col justify-between gap-4 p-4 sm:p-5"
            >
              {/* Navigation Mode */}
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                    <Compass className="h-4 w-4" />
                  </div>
                  <h2
                    id="flow-language-heading"
                    className="font-display text-sm font-bold text-zinc-950 dark:text-zinc-50"
                  >
                    Alur & Bahasa
                  </h2>
                </div>

                <SegmentedControl
                  options={NAV_MODE_OPTIONS}
                  value={config.navigationMode}
                  onChange={handleNavigationModeChange}
                  layoutId="nav-mode-pill"
                  size="sm"
                  fullWidth
                  ariaLabel="Pilih cara mengerjakan soal"
                />
                <p className="text-[11px] leading-relaxed text-zinc-500 dark:text-zinc-400">
                  {config.navigationMode === 'free'
                    ? 'Bebas loncat nomor, tandai ragu-ragu & tinjau ulang.'
                    : 'Satu arah berurutan; soal dilewati terkunci otomatis.'}
                </p>

                {navResetNotice && (
                  <p
                    role="status"
                    aria-live="polite"
                    className="rounded-lg bg-zinc-100 px-2.5 py-1.5 text-[11px] font-medium text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300"
                  >
                    Durasi per soal dinonaktifkan karena alur diubah ke Bebas.
                  </p>
                )}
              </div>

              <div className="h-px bg-zinc-100 dark:bg-zinc-800/90" />

              {/* Language */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                    <Globe className="h-3.5 w-3.5 text-indigo-500" />
                    <span>Bahasa Kuis</span>
                  </span>
                  <span className="text-[10px] text-zinc-400 dark:text-zinc-500">
                    Soal & tampilan
                  </span>
                </div>
                <SegmentedControl
                  options={LANGUAGE_OPTIONS}
                  value={config.language}
                  onChange={(language) => onConfigChange({ language })}
                  layoutId="quiz-language-pill"
                  size="sm"
                  fullWidth
                  ariaLabel="Pilih bahasa pertanyaan dan sesi kuis"
                />
              </div>
            </section>

            {/* Tile C (Full Span): Durasi Pengerjaan */}
            <section
              aria-label="Pengaturan durasi pengerjaan"
              className="tactile-card p-4 sm:col-span-2 sm:p-5"
            >
              <DurationSelector
                navigationMode={config.navigationMode}
                scope={config.durationScope}
                mode={config.durationMode}
                minutes={config.durationMinutes}
                perQuestionSeconds={config.perQuestionSeconds}
                onChange={(patch) => {
                  if (patch.navigationMode === 'sequential') {
                    setNavResetNotice(false);
                  }
                  onConfigChange(patch);
                }}
              />
            </section>

            {/* Tile D (Full Span): Tactile Shuffle Modifier Tiles */}
            <section
              aria-labelledby="shuffle-heading"
              className="tactile-card p-4 sm:col-span-2 sm:p-5"
            >
              <div className="mb-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                    <Shuffle className="h-4 w-4" />
                  </div>
                  <div>
                    <h2
                      id="shuffle-heading"
                      className="font-display text-sm font-bold text-zinc-950 dark:text-zinc-50"
                    >
                      Pengacakan
                    </h2>
                    <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                      Cegah pola urutan soal dan posisi kunci jawaban
                    </p>
                  </div>
                </div>
              </div>

              <div
                className={`grid grid-cols-1 gap-2.5 ${
                  config.quizType === 'multiple_choice' ? 'sm:grid-cols-2' : ''
                }`}
              >
                <button
                  type="button"
                  role="switch"
                  aria-checked={config.shuffleQuestions}
                  onClick={() => onConfigChange({ shuffleQuestions: !config.shuffleQuestions })}
                  className={`tactile-key flex min-h-[48px] items-center justify-between gap-3 rounded-2xl border px-3.5 py-2.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-1 dark:focus-visible:ring-offset-zinc-900 ${
                    config.shuffleQuestions
                      ? 'border-indigo-500 border-b-indigo-700 bg-indigo-50/65 text-indigo-950 dark:border-indigo-400 dark:border-b-indigo-600 dark:bg-indigo-500/12 dark:text-indigo-100'
                      : 'border-zinc-200/90 border-b-zinc-300/85 bg-zinc-50/60 text-zinc-700 hover:border-zinc-300 hover:bg-white dark:border-zinc-800 dark:border-b-zinc-950 dark:bg-zinc-950/60 dark:text-zinc-300'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      aria-hidden="true"
                      className={`h-2.5 w-2.5 rounded-full transition-colors ${
                        config.shuffleQuestions
                          ? 'bg-indigo-600 shadow-[0_0_8px_rgba(79,70,229,0.7)] dark:bg-indigo-400'
                          : 'bg-zinc-300 dark:bg-zinc-700'
                      }`}
                    />
                    <span className="text-xs font-semibold">Acak Urutan Soal</span>
                  </div>
                  <span
                    className={`rounded-lg px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${
                      config.shuffleQuestions
                        ? 'bg-indigo-600 text-white dark:bg-indigo-500'
                        : 'bg-zinc-200/80 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400'
                    }`}
                  >
                    {config.shuffleQuestions ? 'Aktif' : 'Mati'}
                  </span>
                </button>

                {config.quizType === 'multiple_choice' && (
                  <button
                    type="button"
                    role="switch"
                    aria-checked={config.shuffleOptions}
                    onClick={() => onConfigChange({ shuffleOptions: !config.shuffleOptions })}
                    className={`tactile-key flex min-h-[48px] items-center justify-between gap-3 rounded-2xl border px-3.5 py-2.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-1 dark:focus-visible:ring-offset-zinc-900 ${
                      config.shuffleOptions
                        ? 'border-indigo-500 border-b-indigo-700 bg-indigo-50/65 text-indigo-950 dark:border-indigo-400 dark:border-b-indigo-600 dark:bg-indigo-500/12 dark:text-indigo-100'
                        : 'border-zinc-200/90 border-b-zinc-300/85 bg-zinc-50/60 text-zinc-700 hover:border-zinc-300 hover:bg-white dark:border-zinc-800 dark:border-b-zinc-950 dark:bg-zinc-950/60 dark:text-zinc-300'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        aria-hidden="true"
                        className={`h-2.5 w-2.5 rounded-full transition-colors ${
                          config.shuffleOptions
                            ? 'bg-indigo-600 shadow-[0_0_8px_rgba(79,70,229,0.7)] dark:bg-indigo-400'
                            : 'bg-zinc-300 dark:bg-zinc-700'
                        }`}
                      />
                      <span className="text-xs font-semibold">Acak Opsi A–E</span>
                    </div>
                    <span
                      className={`rounded-lg px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${
                        config.shuffleOptions
                          ? 'bg-indigo-600 text-white dark:bg-indigo-500'
                          : 'bg-zinc-200/80 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400'
                      }`}
                    >
                      {config.shuffleOptions ? 'Aktif' : 'Mati'}
                    </span>
                  </button>
                )}
              </div>
            </section>
          </div>

          {/* 5. Collapsible Kustomisasi Lanjutan Accordion (Progressive Disclosure) */}
          <section aria-labelledby="advanced-custom-heading" className="tactile-card overflow-hidden">
            <div className="flex items-center justify-between gap-2 p-4 sm:p-5">
              <button
                type="button"
                onClick={() => setAdvancedOpen((prev) => !prev)}
                aria-expanded={advancedOpen}
                aria-controls="advanced-custom-panel"
                className="flex min-w-0 flex-1 items-center justify-between gap-3 rounded-xl text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl transition-colors ${
                      activeCustomCount > 0
                        ? 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300'
                        : 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300'
                    }`}
                  >
                    <SlidersHorizontal className="h-4.5 w-4.5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2
                        id="advanced-custom-heading"
                        className="font-display text-sm font-bold text-zinc-950 sm:text-[15px] dark:text-zinc-50"
                      >
                        Kustomisasi Lanjutan
                      </h2>
                      {activeCustomCount > 0 ? (
                        <span className="rounded-full bg-indigo-50 px-2 py-0.5 font-mono text-[10px] font-semibold text-indigo-600 ring-1 ring-indigo-200/80 dark:bg-indigo-500/15 dark:text-indigo-300 dark:ring-indigo-500/30">
                          {activeCustomCount} aktif
                        </span>
                      ) : (
                        <span className="rounded-md bg-zinc-100 px-2 py-0.5 text-[10px] font-medium text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400">
                          Opsional
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 truncate text-xs text-zinc-500 dark:text-zinc-400">
                      Gaya bahasa, instruksi tambahan, dan batasan penyusunan soal
                    </p>
                  </div>
                </div>

                <span
                  aria-hidden="true"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-zinc-200/90 bg-zinc-50 text-zinc-500 transition-colors dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400"
                >
                  <ChevronDown
                    className={`h-4 w-4 transition-transform duration-200 ${
                      advancedOpen ? 'rotate-180' : ''
                    }`}
                  />
                </span>
              </button>

              {activeCustomCount > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    onConfigChange({
                      writingStyle: '',
                      additionalInstructions: '',
                      restrictions: '',
                    })
                  }
                  className="inline-flex min-h-[34px] shrink-0 items-center rounded-xl px-2.5 py-1 text-[11px] font-semibold text-zinc-500 transition-colors hover:bg-rose-50 hover:text-rose-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 dark:text-zinc-400 dark:hover:bg-rose-500/10 dark:hover:text-rose-400"
                >
                  Bersihkan
                </button>
              )}
            </div>

            <AnimatePresence initial={false}>
              {advancedOpen && (
                <motion.div
                  id="advanced-custom-panel"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                  className="overflow-hidden"
                >
                  <div className="space-y-4 border-t border-zinc-100 px-4 pb-5 pt-4 sm:px-5 dark:border-zinc-800/90">
                    <div>
                      <label
                        htmlFor="writing-style-input"
                        className="mb-1.5 block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
                      >
                        Gaya Bahasa
                      </label>
                      <input
                        id="writing-style-input"
                        type="text"
                        value={config.writingStyle}
                        onChange={(e) => onConfigChange({ writingStyle: e.target.value })}
                        placeholder="Mis. Formal akademis, santai, bergaya studi kasus UTBK..."
                        className="w-full rounded-xl border border-zinc-200 bg-zinc-50/75 px-3.5 py-2.5 text-xs text-zinc-950 placeholder:text-zinc-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/12 sm:text-sm dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
                      />
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {WRITING_STYLE_SUGGESTIONS.map((style) => {
                          const selected = config.writingStyle === style;
                          return (
                            <button
                              key={style}
                              type="button"
                              aria-pressed={selected}
                              onClick={() =>
                                onConfigChange({
                                  writingStyle: selected ? '' : style,
                                })
                              }
                              className={`tactile-key min-h-[32px] rounded-xl border px-2.5 py-1 text-xs font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-1 dark:focus-visible:ring-offset-zinc-900 ${
                                selected
                                  ? 'border-indigo-500 border-b-indigo-700 bg-indigo-50 font-semibold text-indigo-700 dark:border-indigo-400 dark:border-b-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300'
                                  : 'border-zinc-200/90 border-b-zinc-300/80 bg-white text-zinc-600 hover:border-zinc-300 hover:text-zinc-900 dark:border-zinc-800 dark:border-b-zinc-950 dark:bg-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-200'
                              }`}
                            >
                              {style}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="additional-instructions-input"
                        className="mb-1.5 block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
                      >
                        Instruksi Tambahan
                      </label>
                      <textarea
                        ref={instructionsRef}
                        id="additional-instructions-input"
                        rows={2}
                        value={config.additionalInstructions}
                        onChange={(e) => onConfigChange({ additionalInstructions: e.target.value })}
                        placeholder="Mis. Sertakan studi kasus nyata atau fokuskan pada bab tertentu..."
                        className="w-full resize-none rounded-xl border border-zinc-200 bg-zinc-50/75 px-3.5 py-2.5 text-xs leading-relaxed text-zinc-950 placeholder:text-zinc-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/12 sm:text-sm dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="restrictions-input"
                        className="mb-1.5 block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
                      >
                        Larangan & Batasan Soal
                      </label>
                      <textarea
                        ref={restrictionsRef}
                        id="restrictions-input"
                        rows={2}
                        value={config.restrictions}
                        onChange={(e) => onConfigChange({ restrictions: e.target.value })}
                        placeholder="Mis. Jangan buat soal hafalan tahun, hindari opsi 'semua benar'..."
                        className="w-full resize-none rounded-xl border border-zinc-200 bg-zinc-50/75 px-3.5 py-2.5 text-xs leading-relaxed text-zinc-950 placeholder:text-zinc-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/12 sm:text-sm dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
                      />
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </section>
        </div>

        {/* RIGHT STICKY COLUMN: Compact AI Engine Pod + Live Match Ticket */}
        <div className="space-y-4 lg:sticky lg:top-20 lg:col-span-5 lg:max-h-[calc(100dvh-5.75rem)] lg:overflow-y-auto lg:pb-1 lg:pr-0.5">
          {/* 1. Compact AI Engine Pod (Expands automatically if API Key is missing) */}
          <ApiSettingsCard
            apiKey={config.apiKey}
            onApiKeyChange={(apiKey) => onConfigChange({ apiKey })}
            onClearApiKey={onClearApiKey}
            rememberKey={rememberKey}
            onRememberKeyChange={onRememberKeyChange}
            model={config.model}
            onModelChange={(model) => onConfigChange({ model })}
            effort={config.effort}
            onEffortChange={(effort) => onConfigChange({ effort })}
            focusSignal={apiFocusSignal}
          />

          {/* 2. Live Match Ticket — Ringkasan Sesi & Telemetry */}
          <section
            aria-labelledby="session-summary-heading"
            className="tactile-card relative overflow-hidden"
          >
            {/* Dynamic Top Accent Strip */}
            <div
              aria-hidden="true"
              className={`h-1.5 w-full bg-gradient-to-r ${activeTypeVisual.accentBar}`}
            />

            {/* Reactive Ambient Top Glow */}
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b ${activeTypeVisual.ticketGlow}`}
            />

            <div className="relative p-5">
              {/* Ticket Header */}
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h2
                    id="session-summary-heading"
                    className="font-display text-sm font-bold text-zinc-950 sm:text-[15px] dark:text-zinc-50"
                  >
                    Ringkasan Sesi
                  </h2>
                  {topic.trim() && (
                    <p
                      title={topic.trim()}
                      className="mt-0.5 truncate text-xs text-zinc-500 dark:text-zinc-400"
                    >
                      {topic.trim()}
                    </p>
                  )}
                </div>

                <span
                  className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ${telemetryTone.badge}`}
                >
                  <Gauge className="h-3 w-3" />
                  <span>{telemetry.intensityLabel}</span>
                </span>
              </div>

              {/* Live 3-Column Telemetry HUD */}
              <div className="mt-4 grid grid-cols-3 gap-2">
                {/* Intensity Bar Meter */}
                <div className="rounded-2xl border border-zinc-200/80 bg-white/85 p-2.5 dark:border-zinc-800 dark:bg-zinc-950/75">
                  <span className="block text-[10px] font-medium text-zinc-500 dark:text-zinc-400">
                    Intensitas
                  </span>
                  <div
                    className="mt-2 flex items-center gap-1"
                    aria-label={`Intensitas ${telemetry.intensityLevel} dari 5 (${telemetry.intensityLabel})`}
                  >
                    {[1, 2, 3, 4, 5].map((bar) => (
                      <span
                        key={bar}
                        className={`h-2 flex-1 rounded-full transition-colors duration-300 ${
                          bar <= telemetry.intensityLevel
                            ? telemetryTone.bar
                            : 'bg-zinc-200/90 dark:bg-zinc-800'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                {/* Dynamic Time Readout */}
                <div className="rounded-2xl border border-zinc-200/80 bg-white/85 p-2.5 dark:border-zinc-800 dark:bg-zinc-950/75">
                  <span className="flex items-center gap-1 text-[10px] font-medium text-zinc-500 dark:text-zinc-400">
                    <Clock className="h-3 w-3" />
                    <span>Tempo</span>
                  </span>
                  <span className="mt-1.5 block truncate font-mono text-xs font-bold text-zinc-900 dark:text-zinc-100">
                    {telemetry.estimatedTimeText}
                  </span>
                </div>

                {/* Assistance Mode Readout */}
                <div className="rounded-2xl border border-zinc-200/80 bg-white/85 p-2.5 dark:border-zinc-800 dark:bg-zinc-950/75">
                  <span className="block text-[10px] font-medium text-zinc-500 dark:text-zinc-400">
                    Bantuan
                  </span>
                  <span className="mt-1.5 block truncate text-xs font-bold text-zinc-900 dark:text-zinc-100">
                    {telemetry.assistLabel}
                  </span>
                </div>
              </div>

              {/* Equipped Configuration Chips (Complete State Reflection) */}
              <div className="mt-4 flex flex-wrap items-center gap-1.5 text-[11px]">
                <span className={`rounded-lg px-2.5 py-1 font-semibold ${activeTypeVisual.pill}`}>
                  {activeTypeMeta.shortLabel}
                </span>
                <motion.span
                  key={config.questionCount}
                  initial={{ scale: 0.92 }}
                  animate={{ scale: 1 }}
                  className="rounded-lg bg-white px-2.5 py-1 font-mono font-semibold text-zinc-900 ring-1 ring-zinc-200/90 dark:bg-zinc-900 dark:text-zinc-100 dark:ring-zinc-800"
                >
                  {config.questionCount} soal
                </motion.span>
                <span className="rounded-lg bg-white px-2.5 py-1 font-medium text-zinc-700 ring-1 ring-zinc-200/90 dark:bg-zinc-900 dark:text-zinc-300 dark:ring-zinc-800">
                  {config.studyMode === 'learning' ? 'Mode Belajar' : 'Mode Ujian'}
                </span>
                <span className="rounded-lg bg-white px-2.5 py-1 font-medium text-zinc-700 ring-1 ring-zinc-200/90 dark:bg-zinc-900 dark:text-zinc-300 dark:ring-zinc-800">
                  {config.difficulty !== null ? `Level ${config.difficulty}/9` : 'Adaptif'}
                </span>
                <span className="rounded-lg bg-white px-2.5 py-1 font-medium text-zinc-700 ring-1 ring-zinc-200/90 dark:bg-zinc-900 dark:text-zinc-300 dark:ring-zinc-800">
                  {durationSummaryText}
                </span>
                {config.navigationMode === 'sequential' && (
                  <span className="rounded-lg bg-amber-50 px-2.5 py-1 font-semibold text-amber-800 ring-1 ring-amber-200/80 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-500/30">
                    Sekuensial
                  </span>
                )}
                <span className="rounded-lg bg-white px-2.5 py-1 font-mono font-semibold uppercase text-zinc-700 ring-1 ring-zinc-200/90 dark:bg-zinc-900 dark:text-zinc-300 dark:ring-zinc-800">
                  {config.language}
                </span>
                {(config.shuffleQuestions ||
                  (config.quizType === 'multiple_choice' && config.shuffleOptions)) && (
                  <span className="rounded-lg bg-indigo-50 px-2.5 py-1 font-semibold text-indigo-700 ring-1 ring-indigo-200/80 dark:bg-indigo-500/15 dark:text-indigo-300 dark:ring-indigo-500/30">
                    {config.shuffleQuestions &&
                    config.quizType === 'multiple_choice' &&
                    config.shuffleOptions
                      ? 'Acak Soal & Opsi'
                      : config.shuffleQuestions
                        ? 'Acak Soal'
                        : 'Acak Opsi'}
                  </span>
                )}
                {activeCustomCount > 0 && (
                  <span className="rounded-lg bg-violet-50 px-2.5 py-1 font-semibold text-violet-700 ring-1 ring-violet-200/80 dark:bg-violet-500/15 dark:text-violet-300 dark:ring-violet-500/30">
                    +{activeCustomCount} Kustom
                  </span>
                )}
              </div>

              {/* Desktop Hero Tactile Launch Button (Hidden on < lg to prevent duplicate CTA with bottom dock) */}
              <div className="mt-5 hidden lg:block">
                <button
                  type="button"
                  disabled={!canGenerate}
                  onClick={onGenerate}
                  className="tactile-cta flex w-full items-center justify-center gap-2 rounded-2xl border border-indigo-600 border-b-indigo-800 bg-gradient-to-r from-indigo-600 via-indigo-600 to-violet-600 px-5 py-3.5 text-sm font-bold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-45 dark:border-indigo-400 dark:border-b-indigo-700 dark:from-indigo-500 dark:via-indigo-500 dark:to-violet-500 dark:focus-visible:ring-offset-zinc-950"
                >
                  <Sparkles className="h-4 w-4" />
                  <span>Mulai Kuis</span>
                  {canGenerate && (
                    <kbd className="ml-1 hidden rounded-md bg-white/15 px-1.5 py-0.5 font-mono text-[10px] font-medium text-white/90 xl:inline-block">
                      Ctrl+↵
                    </kbd>
                  )}
                </button>

                {blockerReason && (
                  <p
                    role="status"
                    aria-live="polite"
                    className="mt-2.5 text-center text-xs font-medium text-amber-700 dark:text-amber-400"
                  >
                    {blockerReason}
                  </p>
                )}
              </div>
            </div>
          </section>
        </div>
      </div>

      {/* Mobile & Tablet Single Always-Reachable Sticky Launch Dock */}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-zinc-200/85 bg-white/92 px-4 pt-3 pb-safe backdrop-blur-xl lg:hidden dark:border-zinc-800/90 dark:bg-zinc-950/92">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-xs font-bold text-zinc-900 dark:text-zinc-100">
              {activeTypeMeta.shortLabel} · {config.questionCount} soal · {telemetry.intensityLabel}
            </p>
            <p
              className={`truncate text-[11px] ${
                blockerReason
                  ? 'font-medium text-amber-700 dark:text-amber-400'
                  : 'text-zinc-500 dark:text-zinc-400'
              }`}
            >
              {blockerReason ??
                `${config.studyMode === 'learning' ? 'Mode Belajar' : 'Mode Ujian'} · ${durationSummaryText}`}
            </p>
          </div>

          {!hasApiKey ? (
            <button
              type="button"
              onClick={handleJumpToApiKey}
              className="tactile-key inline-flex min-h-[42px] shrink-0 items-center justify-center gap-1.5 rounded-2xl border border-amber-500 border-b-amber-700 bg-amber-500 px-4 py-2.5 text-sm font-bold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-1"
            >
              <KeyRound className="h-4 w-4" />
              <span>Isi API Key</span>
            </button>
          ) : (
            <button
              type="button"
              disabled={!canGenerate}
              onClick={onGenerate}
              className="tactile-cta inline-flex min-h-[42px] shrink-0 items-center justify-center gap-2 rounded-2xl border border-indigo-600 border-b-indigo-800 bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-2.5 text-sm font-bold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-45 dark:border-indigo-400 dark:border-b-indigo-700 dark:from-indigo-500 dark:to-violet-500"
            >
              <Sparkles className="h-4 w-4" />
              <span>Mulai Kuis</span>
            </button>
          )}
        </div>
      </div>

      {/* Dedicated Quiz Type Picker Modal / Sheet */}
      <QuizTypePickerModal
        open={typePickerOpen}
        value={config.quizType}
        onSelect={(quizType) => onConfigChange({ quizType })}
        onClose={() => setTypePickerOpen(false)}
      />
    </motion.section>
  );
}
