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
  SlidersHorizontal,
  Sparkles,
  Wand2,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  PAGE_VARIANTS,
  SPRING_BOUNCY,
  SPRING_SNAPPY,
  STAGGER_CONTAINER,
  STAGGER_ITEM,
} from '../../constants/motion';
import {
  DEFAULT_QUIZ_CONFIG,
  MAX_PER_QUESTION_SECONDS,
  MAX_TOTAL_DURATION_MINUTES,
  MIN_PER_QUESTION_SECONDS,
  MIN_TOTAL_DURATION_MINUTES,
  QUESTION_COUNT_PRESETS,
  QUIZ_TYPES,
  SOURCE_STRICTNESS_OPTIONS,
  WRITING_STYLE_PRESETS,
  WRITING_STYLE_SUGGESTIONS,
  computeChallengeTelemetry,
  formatPerQuestionSeconds,
  getQuizTypeMeta,
  getSmartPerQuestionSeconds,
  getSmartTotalDurationMinutes,
  getSourceStrictnessMeta,
  isDeterministicQuizType,
} from '../../constants/presets';
import type { ApiKeyBankSummary, ApiKeyBankTab } from '../../types/apiKeyBank';
import type { QuizConfig, QuizType, UploadedMaterial } from '../../types/quiz';
import { AnimatedCheckSvg } from '../ui/AnimatedIcons';
import { RollingNumber } from '../ui/AnimatedNumber';
import { SegmentedControl } from '../ui/SegmentedControl';
import { SpotlightSurface } from '../ui/SpotlightSurface';
import { ApiSettingsCard } from './ApiSettingsCard';
import { DifficultySelector } from './DifficultySelector';
import { DurationSelector } from './DurationSelector';
import {
  QuizTypeMiniPreview,
  QuizTypePickerModal,
  getQuizTypeVisual,
} from './QuizTypePickerModal';
import { WritingStylePresetPage } from './WritingStylePresetPage';

interface ConfigPageProps {
  topic: string;
  materialContext: string;
  materials: UploadedMaterial[];
  config: QuizConfig;
  onConfigChange: (patch: Partial<QuizConfig>) => void;
  onResetConfig?: () => void;
  rememberKey?: boolean;
  onRememberKeyChange?: (remember: boolean) => void;
  onClearApiKey?: () => void;
  apiBankSummary?: ApiKeyBankSummary;
  onOpenApiBank?: (tab?: ApiKeyBankTab) => void;
  onPreloadApiBank?: () => void;
  onQuickAddApiKey?: (rawKey: string) => { ok: boolean; error?: string };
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

function getTelemetryToneClasses(tone: 'emerald' | 'sky' | 'indigo' | 'amber' | 'rose') {
  switch (tone) {
    case 'emerald':
      return {
        badge: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
        bar: 'bg-emerald-500 dark:bg-emerald-400',
      };
    case 'sky':
      return {
        badge: 'bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300',
        bar: 'bg-sky-500 dark:bg-sky-400',
      };
    case 'indigo':
      return {
        badge: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300',
        bar: 'bg-indigo-500 dark:bg-indigo-400',
      };
    case 'amber':
      return {
        badge: 'bg-amber-50 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300',
        bar: 'bg-amber-500 dark:bg-amber-400',
      };
    case 'rose':
      return {
        badge: 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300',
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
  rememberKey = true,
  onRememberKeyChange,
  onClearApiKey,
  apiBankSummary,
  onOpenApiBank,
  onPreloadApiBank,
  onQuickAddApiKey,
  onBack,
  onGenerate,
}: ConfigPageProps) {
  const [subView, setSubView] = useState<'main' | 'style-presets'>('main');
  const [typePickerOpen, setTypePickerOpen] = useState(false);
  const [countDraft, setCountDraft] = useState(String(config.questionCount));
  const [countPulse, setCountPulse] = useState<{ key: number; dir: number }>({ key: 0, dir: 1 });
  const [navResetNotice, setNavResetNotice] = useState(false);
  const [apiFocusSignal, setApiFocusSignal] = useState(0);
  const [isDurationAutoSynced, setIsDurationAutoSynced] = useState<boolean>(() => {
    if (config.durationMode === 'unlimited') return true;
    if (config.durationScope === 'per_question') {
      return config.perQuestionSeconds === getSmartPerQuestionSeconds(config.quizType);
    }
    return (
      config.durationMinutes ===
      getSmartTotalDurationMinutes(config.quizType, config.questionCount)
    );
  });

  const activeCustomCount = [
    config.writingStyle.trim(),
    config.additionalInstructions.trim(),
    config.restrictions.trim(),
  ].filter(Boolean).length;

  const [advancedOpen, setAdvancedOpen] = useState<boolean>(() => activeCustomCount > 0);

  const studyModeRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const instructionsRef = useRef<HTMLTextAreaElement | null>(null);
  const restrictionsRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    setCountDraft(String(config.questionCount));
  }, [config.questionCount]);

  useEffect(() => {
    if (!advancedOpen || subView !== 'main') return;
    const resize = (el: HTMLTextAreaElement | null) => {
      if (!el) return;
      el.style.height = 'auto';
      el.style.height = `${Math.min(180, Math.max(68, el.scrollHeight))}px`;
    };
    resize(instructionsRef.current);
    resize(restrictionsRef.current);
  }, [config.additionalInstructions, config.restrictions, advancedOpen, subView]);

  const readyFileCount = materials.filter((m) => m.status === 'ready').length;
  const errorFileCount = materials.filter((m) => m.status === 'error').length;
  const hasContext = materialContext.trim().length > 0;
  const hasSources = hasContext || readyFileCount > 0;
  const showContextStrip = topic.trim().length > 0 || hasSources || errorFileCount > 0;

  const activeTypeMeta = getQuizTypeMeta(config.quizType);
  const activeTypeVisual = getQuizTypeVisual(config.quizType);
  const ActiveTypeIcon = activeTypeVisual.icon;
  const sourcePolicyMeta = getSourceStrictnessMeta(config.sourceStrictness);

  const telemetry = useMemo(() => computeChallengeTelemetry(config), [config]);
  const telemetryTone = getTelemetryToneClasses(telemetry.intensityTone);

  const hasApiKey = apiBankSummary
    ? apiBankSummary.hasUsableKey
    : config.apiKey.trim().length > 0;
  const isVaultLocked = apiBankSummary?.vaultStatus === 'locked';
  const isPerQuestionMode =
    config.durationMode !== 'unlimited' &&
    config.navigationMode === 'sequential' &&
    config.durationScope === 'per_question';

  const validDuration = isPerQuestionMode
    ? config.perQuestionSeconds !== null &&
      config.perQuestionSeconds >= MIN_PER_QUESTION_SECONDS &&
      config.perQuestionSeconds <= MAX_PER_QUESTION_SECONDS
    : config.durationMode === 'unlimited' ||
      (config.durationMinutes !== null &&
        config.durationMinutes >= MIN_TOTAL_DURATION_MINUTES &&
        config.durationMinutes <= MAX_TOTAL_DURATION_MINUTES);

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
    if (subView !== 'main') return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && !typePickerOpen && canGenerate) {
        e.preventDefault();
        onGenerate();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [subView, typePickerOpen, canGenerate, onGenerate]);

  const durationSummaryText = isPerQuestionMode
    ? `${formatPerQuestionSeconds(config.perQuestionSeconds ?? getSmartPerQuestionSeconds(config.quizType))}/soal`
    : config.durationMode !== 'unlimited' && config.durationMinutes
      ? `${config.durationMinutes} mnt`
      : 'Tanpa batas';

  const blockerReason = !hasApiKey
    ? isVaultLocked
      ? 'Brankas Bank API Key terkunci. Buka kunci terlebih dahulu.'
      : apiBankSummary && apiBankSummary.totalKeys > 0
        ? 'Belum ada API Key yang siap (cooldown/nonaktif). Periksa Bank API Key.'
        : 'Masukkan Gemini API Key di Bank API Key untuk mengaktifkan pembuatan kuis.'
    : !validCount
      ? 'Periksa jumlah pertanyaan (rentang 1–50 soal).'
      : !validDuration
        ? isPerQuestionMode
          ? `Periksa durasi kustom per soal (${MIN_PER_QUESTION_SECONDS}–${MAX_PER_QUESTION_SECONDS} detik).`
          : `Periksa durasi kustom total kuis (${MIN_TOTAL_DURATION_MINUTES}–${MAX_TOTAL_DURATION_MINUTES} menit).`
        : null;

  const isNonDefaultConfig =
    config.quizType !== DEFAULT_QUIZ_CONFIG.quizType ||
    config.questionCount !== DEFAULT_QUIZ_CONFIG.questionCount ||
    config.difficulty !== DEFAULT_QUIZ_CONFIG.difficulty ||
    config.studyMode !== DEFAULT_QUIZ_CONFIG.studyMode ||
    config.navigationMode !== DEFAULT_QUIZ_CONFIG.navigationMode ||
    config.durationMode !== DEFAULT_QUIZ_CONFIG.durationMode ||
    config.durationScope !== DEFAULT_QUIZ_CONFIG.durationScope ||
    config.language !== DEFAULT_QUIZ_CONFIG.language ||
    activeCustomCount > 0;

  // Smart quizType change: automatically adapts active duration to the new question type!
  const handleSelectQuizType = (quizType: QuizType) => {
    setIsDurationAutoSynced(true);
    const patch: Partial<QuizConfig> = { quizType };

    if (config.durationMode !== 'unlimited') {
      if (config.navigationMode === 'sequential' && config.durationScope === 'per_question') {
        patch.perQuestionSeconds = getSmartPerQuestionSeconds(quizType);
      } else {
        patch.durationMinutes = getSmartTotalDurationMinutes(quizType, config.questionCount);
      }
    }
    onConfigChange(patch);
  };

  // Smart questionCount change: recalculates total duration automatically when auto-synced
  const applyQuestionCountChange = (nextCount: number) => {
    const patch: Partial<QuizConfig> = { questionCount: nextCount };
    if (
      isDurationAutoSynced &&
      config.durationMode !== 'unlimited' &&
      config.durationScope === 'total'
    ) {
      patch.durationMinutes = getSmartTotalDurationMinutes(config.quizType, nextCount);
    }
    onConfigChange(patch);
  };

  const handleNavigationModeChange = (navigationMode: QuizConfig['navigationMode']) => {
    if (navigationMode === 'free' && config.durationScope === 'per_question') {
      setNavResetNotice(true);
      onConfigChange({
        navigationMode,
        durationScope: 'total',
        durationMode: 'unlimited',
        durationMinutes: null,
        perQuestionSeconds: null,
      });
      setIsDurationAutoSynced(true);
    } else {
      setNavResetNotice(false);
      onConfigChange({ navigationMode });
    }
  };

  const handleResetAutoDuration = () => {
    setIsDurationAutoSynced(true);
    if (isPerQuestionMode) {
      onConfigChange({
        durationScope: 'per_question',
        durationMode: 'custom',
        perQuestionSeconds: getSmartPerQuestionSeconds(config.quizType),
      });
    } else {
      onConfigChange({
        durationScope: 'total',
        durationMode: 'custom',
        durationMinutes: getSmartTotalDurationMinutes(config.quizType, config.questionCount),
      });
    }
  };

  const handleCycleSourceStrictness = () => {
    const idx = SOURCE_STRICTNESS_OPTIONS.findIndex((o) => o.id === config.sourceStrictness);
    const next = SOURCE_STRICTNESS_OPTIONS[(idx + 1) % SOURCE_STRICTNESS_OPTIONS.length];
    onConfigChange({ sourceStrictness: next.id });
  };

  const handleReset = () => {
    setNavResetNotice(false);
    setIsDurationAutoSynced(true);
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
    setCountPulse((prev) => ({ key: prev.key + 1, dir: delta >= 0 ? 1 : -1 }));
    applyQuestionCountChange(next);
  };

  const handleStudyModeKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, idx: number) => {
    if (
      e.key === 'ArrowRight' ||
      e.key === 'ArrowDown' ||
      e.key === 'ArrowLeft' ||
      e.key === 'ArrowUp'
    ) {
      e.preventDefault();
      const nextIdx = idx === 0 ? 1 : 0;
      onConfigChange({ studyMode: nextIdx === 0 ? 'exam' : 'learning' });
      studyModeRefs.current[nextIdx]?.focus();
    }
  };

  const handleJumpToApiKey = () => {
    if (onOpenApiBank && (isVaultLocked || (apiBankSummary && apiBankSummary.totalKeys > 0))) {
      onOpenApiBank('keys');
      return;
    }
    setApiFocusSignal((prev) => prev + 1);
  };

  const isOpenEndedType = !isDeterministicQuizType(config.quizType);

  return (
    <AnimatePresence mode="wait" initial={false}>
      {subView === 'style-presets' ? (
        <WritingStylePresetPage
          key="config-style-presets"
          value={config.writingStyle}
          onSelect={(writingStyle) => onConfigChange({ writingStyle })}
          onBack={() => setSubView('main')}
        />
      ) : (
        <motion.section
          key="config-main"
          variants={PAGE_VARIANTS}
          initial="initial"
          animate="animate"
          exit="exit"
          className="relative mx-auto w-full max-w-6xl px-4 pb-28 pt-5 sm:px-6 sm:pt-7 lg:pb-14"
        >
          {/* Top Studio Header & Context Strip */}
          <div className="mb-4 flex flex-col gap-3.5 border-b border-zinc-200/80 pb-4 sm:mb-6 sm:border-0 sm:pb-0 lg:flex-row lg:items-end lg:justify-between dark:border-zinc-800/80">
            <div>
              <motion.button
                whileHover={{ x: -2 }}
                whileTap={{ scale: 0.96 }}
                transition={SPRING_SNAPPY}
                type="button"
                onClick={onBack}
                className="group -ml-2 inline-flex min-h-[34px] items-center gap-1.5 rounded-xl px-2 py-1 text-xs font-medium text-zinc-500 transition-colors hover:bg-[var(--bg-surface)] hover:text-zinc-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:text-zinc-400 dark:hover:text-zinc-100"
              >
                <ArrowLeft className="h-3.5 w-3.5 transition-transform duration-200 group-hover:-translate-x-0.5" />
                <span>Kembali ke Materi</span>
              </motion.button>

              <div className="mt-1 flex flex-wrap items-center gap-2.5">
                <h1 className="font-display text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl dark:text-zinc-50">
                  Konfigurasi Kuis
                </h1>
                <AnimatePresence>
                  {isNonDefaultConfig && (
                    <motion.button
                      initial={{ opacity: 0, scale: 0.88 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.88 }}
                      whileHover={{ scale: 1.03 }}
                      whileTap={{ scale: 0.94 }}
                      transition={SPRING_SNAPPY}
                      type="button"
                      onClick={handleReset}
                      className="group inline-flex min-h-[30px] items-center gap-1 rounded-xl bg-[var(--bg-surface)] px-2.5 py-1 text-[11px] font-semibold text-zinc-600 transition-colors hover:bg-zinc-200/80 hover:text-zinc-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:text-zinc-300 dark:hover:bg-zinc-800"
                    >
                      <RotateCcw className="h-3 w-3 transition-transform duration-300 group-hover:-rotate-90" />
                      <span>Reset Default</span>
                    </motion.button>
                  )}
                </AnimatePresence>
              </div>
              <p className="mt-1 text-xs text-zinc-500 sm:text-sm dark:text-zinc-400">
                Sesuaikan format, tempo, dan tingkat tantangan sesi Anda.
              </p>
            </div>

            {/* Context Summary Strip (Flat Light-Gray) */}
            {showContextStrip && (
              <div className="flex flex-wrap items-center gap-1.5 rounded-2xl bg-[var(--bg-surface)] px-3 py-2 text-xs text-zinc-600 dark:text-zinc-300">
                {topic.trim() && (
                  <span
                    title={topic.trim()}
                    className="max-w-[210px] truncate font-semibold text-zinc-900 dark:text-zinc-100"
                  >
                    &ldquo;{topic.trim()}&rdquo;
                  </span>
                )}
                {hasContext && (
                  <span className="inline-flex items-center gap-1 rounded-lg bg-white px-2 py-0.5 text-[11px] font-medium text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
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
                    className="inline-flex items-center gap-1 rounded-lg bg-white px-2 py-0.5 text-[11px] font-semibold text-indigo-600 transition-colors hover:bg-indigo-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:bg-zinc-950 dark:text-indigo-300"
                  >
                    <ShieldCheck className="h-3 w-3" />
                    <span>{sourcePolicyMeta.shortLabel}</span>
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Mobile & Tablet Shortcut Banner when API Key is Missing */}
          {!hasApiKey && (
            <div className="mb-3 flex items-center justify-between gap-3 rounded-2xl bg-amber-50/90 px-4 py-3 sm:mb-5 lg:hidden dark:bg-amber-500/12">
              <div className="flex min-w-0 items-center gap-2.5">
                <KeyRound className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                <p className="text-xs font-medium text-amber-900 dark:text-amber-200">
                  {isVaultLocked
                    ? 'Brankas API Key sedang terkunci. Buka untuk memulai kuis.'
                    : apiBankSummary && apiBankSummary.totalKeys > 0
                      ? 'Belum ada key siap di Bank API Key (cooldown/nonaktif).'
                      : 'Tambahkan Gemini API Key terlebih dahulu agar kuis dapat dibuat.'}
                </p>
              </div>
              <button
                type="button"
                onClick={handleJumpToApiKey}
                className="inline-flex min-h-[34px] shrink-0 items-center gap-1 whitespace-nowrap rounded-xl bg-white px-3 py-1.5 text-xs font-semibold text-amber-800 transition-colors hover:bg-amber-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 dark:bg-zinc-900 dark:text-amber-300"
              >
                <span>
                  {isVaultLocked
                    ? 'Buka Brankas'
                    : apiBankSummary && apiBankSummary.totalKeys > 0
                      ? 'Bank Key'
                      : 'Isi Key'}
                </span>
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {/* Main 2-Column Layout (Unboxed Divider-Separated on Mobile, Light-Gray Containers on sm+) */}
          <div className="grid grid-cols-1 sm:gap-5 lg:grid-cols-12 lg:items-start">
            {/* LEFT COLUMN */}
            <motion.div
              variants={STAGGER_CONTAINER}
              initial="hidden"
              animate="visible"
              className="sm:space-y-5 lg:col-span-7"
            >
              {/* 1. Tipe Pertanyaan */}
              <motion.section
                variants={STAGGER_ITEM}
                aria-labelledby="quiz-type-heading"
                className="surface-section"
              >
                <div className="mb-3 flex items-center justify-between gap-2">
                  <h2
                    id="quiz-type-heading"
                    className="font-display text-sm font-bold text-zinc-950 sm:text-[15px] dark:text-zinc-50"
                  >
                    Tipe Pertanyaan
                  </h2>
                  <span className="text-[11px] font-medium text-zinc-400 dark:text-zinc-500">
                    {QUIZ_TYPES.length} format interaktif
                  </span>
                </div>

                <motion.button
                  whileHover={{ scale: 1.006 }}
                  whileTap={{ scale: 0.99 }}
                  transition={SPRING_SNAPPY}
                  type="button"
                  onClick={() => setTypePickerOpen(true)}
                  aria-label={`Ubah tipe pertanyaan, saat ini ${activeTypeMeta.label}`}
                  className={`surface-control group relative flex w-full items-center justify-between gap-4 overflow-hidden rounded-2xl p-4 text-left transition-colors hover:bg-zinc-200/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:hover:bg-zinc-800/70 ${activeTypeVisual.heroBg}`}
                >
                  <div className="flex min-w-0 items-start gap-3.5">
                    <div
                      className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl transition-transform duration-200 group-hover:scale-105 ${activeTypeVisual.iconBg}`}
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
                    <div className="hidden opacity-95 transition-transform duration-200 group-hover:scale-105 sm:block">
                      <QuizTypeMiniPreview type={config.quizType} animated />
                    </div>

                    <div className="flex items-center gap-1 rounded-xl bg-white px-2.5 py-2 text-xs font-semibold text-zinc-700 transition-colors group-hover:text-indigo-600 dark:bg-zinc-900 dark:text-zinc-200 dark:group-hover:text-indigo-400">
                      <span className="hidden sm:inline">Ganti</span>
                      <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                    </div>
                  </div>
                </motion.button>
              </motion.section>

              {/* 2. Mode Sesi */}
              <motion.section
                variants={STAGGER_ITEM}
                aria-labelledby="study-mode-heading"
                className="surface-section"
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
                  className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-3"
                >
                  {[
                    {
                      id: 'exam' as const,
                      label: 'Mode Ujian',
                      desc: 'Fokus penuh tanpa bocoran; skor dan pembahasan lengkap tampil setelah selesai.',
                      perks: ['Tanpa bocoran', 'Evaluasi akhir'],
                      icon: GraduationCap,
                      activeClass:
                        'bg-indigo-50/90 ring-1 ring-indigo-500/40 dark:bg-indigo-500/15 dark:ring-indigo-400/40',
                      iconActive: 'bg-indigo-600 text-white dark:bg-indigo-500',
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
                        'bg-emerald-50/90 ring-1 ring-emerald-500/40 dark:bg-emerald-500/15 dark:ring-emerald-400/40',
                      iconActive: 'bg-emerald-600 text-white dark:bg-emerald-500',
                      perkActive:
                        'bg-emerald-100/80 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300',
                    },
                  ].map((item, idx) => {
                    const selected = config.studyMode === item.id;
                    const Icon = item.icon;
                    return (
                      <motion.button
                        key={item.id}
                        ref={(el) => {
                          studyModeRefs.current[idx] = el;
                        }}
                        whileHover={{ scale: 1.01 }}
                        whileTap={{ scale: 0.985 }}
                        transition={SPRING_SNAPPY}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        aria-labelledby={`study-mode-${item.id}-label`}
                        aria-describedby={`study-mode-${item.id}-desc`}
                        tabIndex={selected ? 0 : -1}
                        onClick={() => onConfigChange({ studyMode: item.id })}
                        onKeyDown={(e) => handleStudyModeKeyDown(e, idx)}
                        className={`flex flex-col justify-between rounded-2xl p-4 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                          selected
                            ? item.activeClass
                            : 'surface-control hover:bg-zinc-200/65 dark:hover:bg-zinc-800/80'
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <motion.div
                            animate={selected ? { scale: [0.92, 1.06, 1] } : { scale: 1 }}
                            transition={SPRING_BOUNCY}
                            className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-colors ${
                              selected
                                ? item.iconActive
                                : 'bg-zinc-200/70 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400'
                            }`}
                          >
                            <Icon className="h-4.5 w-4.5" />
                          </motion.div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <span
                                id={`study-mode-${item.id}-label`}
                                className="block font-display text-sm font-bold text-zinc-950 dark:text-zinc-50"
                              >
                                {item.label}
                              </span>
                              {selected && (
                                <AnimatedCheckSvg
                                  className={`h-4 w-4 shrink-0 ${
                                    item.id === 'learning'
                                      ? 'text-emerald-600 dark:text-emerald-400'
                                      : 'text-indigo-600 dark:text-indigo-400'
                                  }`}
                                />
                              )}
                            </div>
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
                                  : 'bg-zinc-200/60 text-zinc-500 dark:bg-zinc-800/90 dark:text-zinc-400'
                              }`}
                            >
                              <Check className="h-2.5 w-2.5" />
                              <span>{perk}</span>
                            </span>
                          ))}
                        </div>
                      </motion.button>
                    );
                  })}
                </div>

                <AnimatePresence initial={false}>
                  {config.studyMode === 'learning' && isPerQuestionMode && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="overflow-hidden"
                    >
                      <div className="mt-3 flex items-start gap-2 rounded-xl bg-amber-50/85 px-3 py-2 text-xs text-amber-800 dark:bg-amber-500/12 dark:text-amber-300">
                        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        <span>
                          Tip: Pada Mode Belajar dengan timer per soal, soal akan otomatis berpindah saat waktu habis sebelum pembahasan selesai dibaca.
                        </span>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.section>

              {/* 3. Tingkat Kesulitan (Panah Kiri/Kanan + 9 Titik Poin) */}
              <motion.div variants={STAGGER_ITEM}>
                <DifficultySelector
                  value={config.difficulty}
                  onChange={(difficulty) => onConfigChange({ difficulty })}
                />
              </motion.div>

              {/* 4. Grid Pengaturan Sesi: Jumlah Soal, Alur & Bahasa, Durasi */}
              <div className="grid grid-cols-1 sm:grid-cols-2 sm:gap-4">
                {/* Tile A: Jumlah Pertanyaan */}
                <motion.section
                  variants={STAGGER_ITEM}
                  aria-labelledby="question-count-heading"
                  className="surface-section flex flex-col justify-between"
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

                  {/* Flat Stepper */}
                  <div className="surface-control my-4 flex items-center justify-between gap-2 rounded-2xl p-2">
                    <motion.button
                      whileTap={{ scale: 0.9 }}
                      transition={SPRING_SNAPPY}
                      type="button"
                      onClick={() => handleAdjustCount(-1)}
                      disabled={config.questionCount <= 1}
                      aria-label="Kurangi 1 pertanyaan"
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--bg-surface)] text-zinc-700 transition-colors hover:bg-zinc-200/80 hover:text-indigo-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:cursor-not-allowed disabled:opacity-35 dark:bg-zinc-800 dark:text-zinc-200"
                    >
                      <Minus className="h-4 w-4" />
                    </motion.button>

                    <motion.div
                      key={`count-pop-${countPulse.key}`}
                      initial={
                        countPulse.key > 0
                          ? { scale: 0.92, y: countPulse.dir >= 0 ? -4 : 4 }
                          : false
                      }
                      animate={{ scale: 1, y: 0 }}
                      transition={SPRING_BOUNCY}
                      className="flex items-baseline justify-center gap-1.5"
                    >
                      <input
                        type="text"
                        inputMode="numeric"
                        value={countDraft}
                        onChange={(e) => {
                          const raw = e.target.value.replace(/[^\d]/g, '').slice(0, 3);
                          setCountDraft(raw);
                          const n = parseInt(raw, 10);
                          if (!Number.isNaN(n) && n >= 1 && n <= 50) {
                            applyQuestionCountChange(n);
                          }
                        }}
                        onBlur={() => {
                          const n = parseInt(countDraft, 10);
                          const clamped = Number.isNaN(n) ? 10 : Math.min(50, Math.max(1, n));
                          setCountDraft(String(clamped));
                          applyQuestionCountChange(clamped);
                        }}
                        aria-label="Jumlah soal kustom"
                        aria-invalid={Boolean(countDraftError)}
                        className={`w-16 rounded-xl bg-transparent py-1 text-center font-mono text-2xl font-extrabold tabular-nums text-zinc-950 focus:outline-none focus:ring-2 dark:text-zinc-50 ${
                          countDraftError
                            ? 'text-rose-600 focus:ring-rose-500/35'
                            : 'focus:ring-indigo-500/35'
                        }`}
                      />
                      <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                        soal
                      </span>
                    </motion.div>

                    <motion.button
                      whileTap={{ scale: 0.9 }}
                      transition={SPRING_SNAPPY}
                      type="button"
                      onClick={() => handleAdjustCount(1)}
                      disabled={config.questionCount >= 50}
                      aria-label="Tambah 1 pertanyaan"
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700 transition-colors hover:bg-indigo-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:cursor-not-allowed disabled:opacity-35 dark:bg-indigo-500/15 dark:text-indigo-300"
                    >
                      <Plus className="h-4 w-4" />
                    </motion.button>
                  </div>

                  {countDraftError && (
                    <p
                      role="alert"
                      className="mb-2 text-xs font-medium text-rose-600 dark:text-rose-400"
                    >
                      {countDraftError}
                    </p>
                  )}

                  {/* Quick Count Chips with Sliding Active Pill */}
                  <div className="grid grid-cols-4 gap-1.5">
                    {QUESTION_COUNT_PRESETS.map((num) => {
                      const selected = config.questionCount === num && !countDraftError;
                      return (
                        <motion.button
                          key={num}
                          whileTap={{ scale: 0.93 }}
                          transition={SPRING_SNAPPY}
                          type="button"
                          aria-pressed={selected}
                          aria-label={`${num} pertanyaan`}
                          onClick={() => {
                            const dir = num >= config.questionCount ? 1 : -1;
                            setCountDraft(String(num));
                            setCountPulse((prev) => ({ key: prev.key + 1, dir }));
                            applyQuestionCountChange(num);
                          }}
                          className={`relative isolate z-0 min-h-[36px] rounded-xl py-1.5 font-mono text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                            selected
                              ? 'text-white'
                              : 'surface-control text-zinc-700 hover:bg-zinc-200/75 hover:text-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-800'
                          }`}
                        >
                          {selected && (
                            <motion.span
                              layoutId="question-count-chip-bg"
                              transition={SPRING_SNAPPY}
                              className="absolute inset-0 -z-10 rounded-xl bg-indigo-600 dark:bg-indigo-500"
                            />
                          )}
                          <span>{num}</span>
                        </motion.button>
                      );
                    })}
                  </div>
                </motion.section>

                {/* Tile B: Alur Pengerjaan & Bahasa */}
                <motion.section
                  variants={STAGGER_ITEM}
                  aria-labelledby="flow-language-heading"
                  className="surface-section flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-white text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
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
                        className="surface-control rounded-lg px-2.5 py-1.5 text-[11px] font-medium text-zinc-600 dark:text-zinc-300"
                      >
                        Durasi per soal dinonaktifkan karena alur diubah ke Bebas.
                      </p>
                    )}
                  </div>

                  <div className="h-px bg-zinc-200/75 dark:bg-zinc-800/90" />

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
                </motion.section>

                {/* Tile C (Full Span): Interactive Smart Durasi Pengerjaan */}
                <motion.section
                  variants={STAGGER_ITEM}
                  aria-label="Pengaturan durasi pengerjaan"
                  className="surface-section sm:col-span-2"
                >
                  <DurationSelector
                    quizType={config.quizType}
                    questionCount={config.questionCount}
                    navigationMode={config.navigationMode}
                    scope={config.durationScope}
                    mode={config.durationMode}
                    minutes={config.durationMinutes}
                    perQuestionSeconds={config.perQuestionSeconds}
                    isAutoSynced={isDurationAutoSynced}
                    onResetAutoDuration={handleResetAutoDuration}
                    onChange={(patch, options) => {
                      if (patch.navigationMode === 'sequential') {
                        setNavResetNotice(false);
                      }
                      if (options?.manual !== undefined) {
                        setIsDurationAutoSynced(!options.manual);
                      }
                      onConfigChange(patch);
                    }}
                  />
                </motion.section>
              </div>

              {/* 5. Kustomisasi Lanjutan + Tombol 50 Preset Gaya Bahasa */}
              <motion.section
                variants={STAGGER_ITEM}
                aria-labelledby="advanced-custom-heading"
                className="surface-section overflow-hidden"
              >
                <div className="flex items-center justify-between gap-2">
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
                            : 'bg-white text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300'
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
                            <span className="rounded-full bg-indigo-50 px-2 py-0.5 font-mono text-[10px] font-semibold text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300">
                              {activeCustomCount} aktif
                            </span>
                          ) : (
                            <span className="rounded-md bg-white px-2 py-0.5 text-[10px] font-medium text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400">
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
                      className="surface-control flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-zinc-500 dark:text-zinc-400"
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
                      <div className="mt-4 space-y-4 border-t border-zinc-200/70 pt-4 dark:border-zinc-800/90">
                        {/* Gaya Bahasa + Tombol Buka Halaman 50 Preset */}
                        <div>
                          <div className="mb-1.5 flex items-center justify-between gap-2">
                            <label
                              htmlFor="writing-style-input"
                              className="text-xs font-semibold text-zinc-700 dark:text-zinc-300"
                            >
                              Gaya Bahasa
                            </label>

                            <motion.button
                              whileHover={{ scale: 1.02 }}
                              whileTap={{ scale: 0.96 }}
                              transition={SPRING_SNAPPY}
                              type="button"
                              onClick={() => setSubView('style-presets')}
                              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold text-indigo-700 transition-colors hover:bg-indigo-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:bg-indigo-500/15 dark:text-indigo-300 dark:hover:bg-indigo-500/25"
                            >
                              <Wand2 className="h-3 w-3" />
                              <span>Pilih {WRITING_STYLE_PRESETS.length} Preset</span>
                              <ChevronRight className="h-3 w-3" />
                            </motion.button>
                          </div>

                          <input
                            id="writing-style-input"
                            type="text"
                            value={config.writingStyle}
                            onChange={(e) => onConfigChange({ writingStyle: e.target.value })}
                            placeholder="Mis. Formal akademis, santai, bergaya studi kasus UTBK..."
                            className="surface-control w-full rounded-xl px-3.5 py-2.5 text-xs text-zinc-950 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/35 sm:text-sm dark:text-zinc-100"
                          />

                          <div className="mt-2.5 flex flex-wrap gap-1.5">
                            {WRITING_STYLE_SUGGESTIONS.map((style) => {
                              const selected = config.writingStyle === style;
                              return (
                                <motion.button
                                  key={style}
                                  whileTap={{ scale: 0.95 }}
                                  transition={SPRING_SNAPPY}
                                  type="button"
                                  aria-pressed={selected}
                                  onClick={() =>
                                    onConfigChange({
                                      writingStyle: selected ? '' : style,
                                    })
                                  }
                                  className={`min-h-[32px] rounded-xl px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                                    selected
                                      ? 'bg-indigo-600 font-semibold text-white dark:bg-indigo-500'
                                      : 'surface-control text-zinc-600 hover:bg-zinc-200/75 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-200'
                                  }`}
                                >
                                  {style}
                                </motion.button>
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
                            onChange={(e) =>
                              onConfigChange({ additionalInstructions: e.target.value })
                            }
                            placeholder="Mis. Sertakan studi kasus nyata atau fokuskan pada bab tertentu..."
                            className="surface-control w-full resize-none rounded-xl px-3.5 py-2.5 text-xs leading-relaxed text-zinc-950 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/35 sm:text-sm dark:text-zinc-100"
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
                            className="surface-control w-full resize-none rounded-xl px-3.5 py-2.5 text-xs leading-relaxed text-zinc-950 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/35 sm:text-sm dark:text-zinc-100"
                          />
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.section>
            </motion.div>

            {/* RIGHT STICKY COLUMN */}
            <motion.div
              variants={STAGGER_CONTAINER}
              initial="hidden"
              animate="visible"
              className="sm:space-y-4 lg:sticky lg:top-20 lg:col-span-5 lg:max-h-[calc(100dvh-5.75rem)] lg:overflow-y-auto lg:pb-1 lg:pr-0.5"
            >
              {/* 1. AI Engine Pod */}
              <motion.div variants={STAGGER_ITEM}>
                <ApiSettingsCard
                  apiKey={config.apiKey}
                  onApiKeyChange={(apiKey) => onConfigChange({ apiKey })}
                  onClearApiKey={onClearApiKey}
                  rememberKey={rememberKey}
                  onRememberKeyChange={onRememberKeyChange}
                  apiBankSummary={apiBankSummary}
                  onOpenApiBank={onOpenApiBank}
                  onPreloadApiBank={onPreloadApiBank}
                  onQuickAddApiKey={onQuickAddApiKey}
                  model={config.model}
                  onModelChange={(model) => onConfigChange({ model })}
                  effort={config.effort}
                  onEffortChange={(effort) => onConfigChange({ effort })}
                  focusSignal={apiFocusSignal}
                />
              </motion.div>

              {/* 2. Ringkasan Sesi & Telemetry */}
              <motion.section
                variants={STAGGER_ITEM}
                aria-labelledby="session-summary-heading"
                className="surface-section relative overflow-hidden border-b-0 sm:p-0"
              >
                <SpotlightSurface className="rounded-[inherit]">
                <div
                  aria-hidden="true"
                  className={`progress-shimmer hidden h-1.5 w-full bg-gradient-to-r transition-all duration-500 sm:block ${activeTypeVisual.accentBar}`}
                />

                <div className="relative z-10 sm:p-5">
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

                    <AnimatePresence mode="wait" initial={false}>
                      <motion.span
                        key={telemetry.intensityLabel}
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.9 }}
                        transition={SPRING_SNAPPY}
                        className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ${telemetryTone.badge}`}
                      >
                        <Gauge className="h-3 w-3" />
                        <span>{telemetry.intensityLabel}</span>
                      </motion.span>
                    </AnimatePresence>
                  </div>

                  {/* 3-Column Live Telemetry */}
                  <div className="mt-4 grid grid-cols-3 gap-2">
                    <div className="surface-control rounded-2xl p-2.5">
                      <span className="block text-[10px] font-medium text-zinc-500 dark:text-zinc-400">
                        Intensitas
                      </span>
                      <div
                        className="mt-2 flex items-center gap-1"
                        aria-label={`Intensitas ${telemetry.intensityLevel} dari 5 (${telemetry.intensityLabel})`}
                      >
                        {[1, 2, 3, 4, 5].map((bar) => (
                          <motion.span
                            key={bar}
                            initial={false}
                            animate={{
                              scaleY: bar <= telemetry.intensityLevel ? 1 : 0.72,
                              opacity: bar <= telemetry.intensityLevel ? 1 : 0.4,
                            }}
                            transition={{ ...SPRING_BOUNCY, delay: bar * 0.025 }}
                            className={`h-2 flex-1 rounded-full transition-colors duration-300 ${
                              bar <= telemetry.intensityLevel
                                ? telemetryTone.bar
                                : 'bg-zinc-200 dark:bg-zinc-800'
                            }`}
                          />
                        ))}
                      </div>
                    </div>

                    <div className="surface-control rounded-2xl p-2.5">
                      <span className="flex items-center gap-1 text-[10px] font-medium text-zinc-500 dark:text-zinc-400">
                        <Clock className="h-3 w-3" />
                        <span>Tempo</span>
                      </span>
                      <AnimatePresence mode="wait" initial={false}>
                        <motion.span
                          key={telemetry.estimatedTimeText}
                          initial={{ opacity: 0, y: 4 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -4 }}
                          transition={SPRING_SNAPPY}
                          className="mt-1.5 block truncate font-mono text-xs font-bold text-zinc-900 dark:text-zinc-100"
                        >
                          {telemetry.estimatedTimeText}
                        </motion.span>
                      </AnimatePresence>
                    </div>

                    <div className="surface-control rounded-2xl p-2.5">
                      <span className="block text-[10px] font-medium text-zinc-500 dark:text-zinc-400">
                        Bantuan
                      </span>
                      <AnimatePresence mode="wait" initial={false}>
                        <motion.span
                          key={telemetry.assistLabel}
                          initial={{ opacity: 0, y: 4 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -4 }}
                          transition={SPRING_SNAPPY}
                          className="mt-1.5 block truncate text-xs font-bold text-zinc-900 dark:text-zinc-100"
                        >
                          {telemetry.assistLabel}
                        </motion.span>
                      </AnimatePresence>
                    </div>
                  </div>

                  {/* Equipped Chips */}
                  <div className="mt-4 flex flex-wrap items-center gap-1.5 text-[11px]">
                    <motion.span
                      layout
                      transition={SPRING_SNAPPY}
                      className={`rounded-lg px-2.5 py-1 font-semibold ${activeTypeVisual.pill}`}
                    >
                      {activeTypeMeta.shortLabel}
                    </motion.span>
                    <motion.span
                      layout
                      transition={SPRING_SNAPPY}
                      className="surface-control rounded-lg px-2.5 py-1 font-mono font-semibold text-zinc-900 dark:text-zinc-100"
                    >
                      <RollingNumber value={config.questionCount} /> soal
                    </motion.span>
                    <motion.span
                      layout
                      transition={SPRING_SNAPPY}
                      className="surface-control rounded-lg px-2.5 py-1 font-medium text-zinc-700 dark:text-zinc-300"
                    >
                      {config.studyMode === 'learning' ? 'Mode Belajar' : 'Mode Ujian'}
                    </motion.span>
                    <motion.span
                      layout
                      transition={SPRING_SNAPPY}
                      className="surface-control rounded-lg px-2.5 py-1 font-medium text-zinc-700 dark:text-zinc-300"
                    >
                      {config.difficulty !== null ? `Level ${config.difficulty}/9` : 'Adaptif'}
                    </motion.span>
                    <motion.span
                      layout
                      transition={SPRING_SNAPPY}
                      className="surface-control rounded-lg px-2.5 py-1 font-medium text-zinc-700 dark:text-zinc-300"
                    >
                      {durationSummaryText}
                    </motion.span>
                    <AnimatePresence mode="popLayout" initial={false}>
                      {config.navigationMode === 'sequential' && (
                        <motion.span
                          key="chip-sequential"
                          layout
                          initial={{ opacity: 0, scale: 0.85 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.85 }}
                          transition={SPRING_SNAPPY}
                          className="rounded-lg bg-amber-50 px-2.5 py-1 font-semibold text-amber-800 dark:bg-amber-500/15 dark:text-amber-300"
                        >
                          Sekuensial
                        </motion.span>
                      )}
                    </AnimatePresence>
                    <motion.span
                      layout
                      transition={SPRING_SNAPPY}
                      className="surface-control rounded-lg px-2.5 py-1 font-mono font-semibold uppercase text-zinc-700 dark:text-zinc-300"
                    >
                      {config.language}
                    </motion.span>
                    <AnimatePresence mode="popLayout" initial={false}>
                      {activeCustomCount > 0 && (
                        <motion.span
                          key="chip-custom"
                          layout
                          initial={{ opacity: 0, scale: 0.85 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.85 }}
                          transition={SPRING_SNAPPY}
                          className="rounded-lg bg-violet-50 px-2.5 py-1 font-semibold text-violet-700 dark:bg-violet-500/15 dark:text-violet-300"
                        >
                          +{activeCustomCount} Kustom
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </div>

                  {/* Desktop Launch CTA (Flat Shimmer) */}
                  <div className="mt-5 hidden lg:block">
                    <motion.button
                      whileHover={canGenerate ? { scale: 1.018 } : undefined}
                      whileTap={canGenerate ? { scale: 0.965 } : undefined}
                      transition={SPRING_SNAPPY}
                      type="button"
                      disabled={!canGenerate}
                      onClick={onGenerate}
                      className="cta-shimmer group flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-3.5 text-sm font-bold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:cursor-not-allowed disabled:opacity-45 dark:from-indigo-500 dark:to-violet-500"
                    >
                      <Sparkles className="h-4 w-4 transition-transform duration-300 group-hover:rotate-12 group-hover:scale-110" />
                      <span>Mulai Kuis</span>
                      {canGenerate && (
                        <kbd className="ml-1 hidden rounded-md bg-white/15 px-1.5 py-0.5 font-mono text-[10px] font-medium text-white/90 xl:inline-block">
                          Ctrl+↵
                        </kbd>
                      )}
                    </motion.button>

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
                </SpotlightSurface>
              </motion.section>
            </motion.div>
          </div>

          {/* Mobile & Tablet Sticky Launch Dock (Flat, Zero Shadow) */}
          <div className="fixed inset-x-0 bottom-0 z-20 border-t border-zinc-200/80 bg-white/92 px-4 pt-3 pb-safe backdrop-blur-xl lg:hidden dark:border-zinc-800/90 dark:bg-zinc-950/92">
            <div className="mx-auto flex max-w-3xl items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate text-xs font-bold text-zinc-900 dark:text-zinc-100">
                  {activeTypeMeta.shortLabel} · {config.questionCount} soal ·{' '}
                  {telemetry.intensityLabel}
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
                <motion.button
                  whileTap={{ scale: 0.96 }}
                  transition={SPRING_SNAPPY}
                  type="button"
                  onClick={handleJumpToApiKey}
                  className={`inline-flex min-h-[42px] shrink-0 items-center justify-center gap-1.5 rounded-2xl px-4 py-2.5 text-sm font-bold text-white focus-visible:outline-none focus-visible:ring-2 ${
                    isVaultLocked
                      ? 'bg-indigo-600 focus-visible:ring-indigo-500'
                      : 'bg-amber-500 focus-visible:ring-amber-500'
                  }`}
                >
                  <KeyRound className="h-4 w-4" />
                  <span>
                    {isVaultLocked
                      ? 'Buka Brankas'
                      : apiBankSummary && apiBankSummary.totalKeys > 0
                        ? 'Bank Key'
                        : 'Isi API Key'}
                  </span>
                </motion.button>
              ) : (
                <motion.button
                  whileTap={{ scale: 0.96 }}
                  transition={SPRING_SNAPPY}
                  type="button"
                  disabled={!canGenerate}
                  onClick={onGenerate}
                  className="cta-shimmer inline-flex min-h-[42px] shrink-0 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-2.5 text-sm font-bold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:cursor-not-allowed disabled:opacity-45 dark:from-indigo-500 dark:to-violet-500"
                >
                  <Sparkles className="h-4 w-4" />
                  <span>Mulai Kuis</span>
                </motion.button>
              )}
            </div>
          </div>

          {/* 1-Column Quiz Type Picker Modal */}
          <QuizTypePickerModal
            open={typePickerOpen}
            value={config.quizType}
            onSelect={handleSelectQuizType}
            onClose={() => setTypePickerOpen(false)}
          />
        </motion.section>
      )}
    </AnimatePresence>
  );
}
