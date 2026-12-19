import { motion } from 'framer-motion';
import {
  ArrowLeft,
  BookOpenCheck,
  BookText,
  ChevronRight,
  Compass,
  Globe,
  GraduationCap,
  Hash,
  Paperclip,
  ShieldCheck,
  Shuffle,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { getEffortLabel, getModelLabel } from '../../constants/models';
import {
  QUESTION_COUNT_PRESETS,
  WRITING_STYLE_SUGGESTIONS,
  getQuizTypeMeta,
  getSourceStrictnessMeta,
} from '../../constants/presets';
import type { QuizConfig, UploadedMaterial } from '../../types/quiz';
import { SegmentedControl } from '../ui/SegmentedControl';
import { ToastBanner } from '../ui/ToastBanner';
import { ApiSettingsCard } from './ApiSettingsCard';
import { DifficultySelector } from './DifficultySelector';
import { DurationSelector } from './DurationSelector';
import { QuizTypePickerModal, getQuizTypeVisual } from './QuizTypePickerModal';

interface ConfigPageProps {
  topic: string;
  materialContext: string;
  materials: UploadedMaterial[];
  config: QuizConfig;
  onConfigChange: (patch: Partial<QuizConfig>) => void;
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
  { value: 'id' as const, label: 'Bahasa Indonesia' },
  { value: 'en' as const, label: 'English' },
];

export function ConfigPage({
  topic,
  materialContext,
  materials,
  config,
  onConfigChange,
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

  useEffect(() => {
    setCountDraft(String(config.questionCount));
  }, [config.questionCount]);

  const readyFileCount = materials.filter((m) => m.status === 'ready').length;
  const hasContext = materialContext.trim().length > 0;
  const hasSources = hasContext || readyFileCount > 0;
  const activeTypeMeta = getQuizTypeMeta(config.quizType);
  const activeTypeVisual = getQuizTypeVisual(config.quizType);
  const ActiveTypeIcon = activeTypeVisual.icon;
  const sourcePolicyMeta = getSourceStrictnessMeta(config.sourceStrictness);

  const hasApiKey = config.apiKey.trim().length > 0;
  const isPerQuestionMode =
    config.navigationMode === 'sequential' && config.durationScope === 'per_question';
  const validDuration = isPerQuestionMode
    ? config.perQuestionSeconds !== null && config.perQuestionSeconds >= 5
    : config.durationMode === 'unlimited' ||
      (config.durationMinutes !== null && config.durationMinutes >= 1);
  const validCount = config.questionCount >= 1 && config.questionCount <= 50;
  const canGenerate = hasApiKey && validDuration && validCount;

  const durationSummaryText = isPerQuestionMode
    ? `${config.perQuestionSeconds ?? 45} dtk/soal`
    : config.durationMinutes
      ? `${config.durationMinutes} mnt`
      : 'Tak terbatas';

  const handleNavigationModeChange = (navigationMode: QuizConfig['navigationMode']) => {
    if (navigationMode === 'free' && config.durationScope === 'per_question') {
      onConfigChange({
        navigationMode,
        durationScope: 'total',
        durationMode: 'unlimited',
        durationMinutes: null,
      });
    } else {
      onConfigChange({ navigationMode });
    }
  };

  return (
    <motion.section
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      className="mx-auto w-full max-w-6xl px-4 pb-28 pt-6 sm:px-6 sm:pt-8 lg:pb-16"
    >
      {/* Top Studio Header & Rich Source Context Strip */}
      <div className="mb-6 flex flex-col gap-3.5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 transition-colors hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-100"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Kembali ke Materi</span>
          </button>
          <h1 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl dark:text-zinc-50">
            Konfigurasi Studio Kuis
          </h1>
        </div>

        {/* Rich Context Summary Bar */}
        <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-zinc-200/90 bg-white/90 px-3.5 py-2 text-xs text-zinc-600 shadow-2xs dark:border-zinc-800 dark:bg-zinc-900/80 dark:text-zinc-300">
          {topic.trim() && (
            <span className="max-w-[200px] truncate font-semibold text-zinc-900 dark:text-zinc-100">
              “{topic.trim()}”
            </span>
          )}
          {hasContext && (
            <span className="inline-flex items-center gap-1 rounded-md bg-zinc-100 px-2 py-0.5 text-[11px] font-medium text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
              <BookText className="h-3 w-3 text-indigo-500" />
              Konteks
            </span>
          )}
          {readyFileCount > 0 && (
            <span className="inline-flex items-center gap-1 rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
              <Paperclip className="h-3 w-3" />
              {readyFileCount} file
            </span>
          )}
          {hasSources && (
            <span className="inline-flex items-center gap-1 rounded-md border border-indigo-200/80 bg-white px-2 py-0.5 text-[11px] font-medium text-indigo-600 dark:border-indigo-500/30 dark:bg-zinc-950 dark:text-indigo-300">
              <ShieldCheck className="h-3 w-3" />
              {sourcePolicyMeta.shortLabel}
            </span>
          )}
        </div>
      </div>

      <ToastBanner message={error} onDismiss={onDismissError} />

      {/* Main 2-Column Premium Configuration Architecture */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
        {/* LEFT COLUMN: Quiz Blueprint & Behavior */}
        <div className="space-y-5 lg:col-span-7">
          {/* 1. Compact Interactive Active Quiz Type Card (Click to open full 6-type picker) */}
          <div className="rounded-3xl border border-zinc-200/90 bg-white p-4 shadow-[0_6px_26px_rgba(9,9,11,0.03)] sm:p-5 dark:border-zinc-800/90 dark:bg-zinc-900/80 dark:shadow-none">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                Tipe Pertanyaan Aktif
              </span>
              <span className="text-[11px] text-zinc-400 dark:text-zinc-500">
                Klik kartu untuk ganti (6 format)
              </span>
            </div>

            <button
              type="button"
              onClick={() => setTypePickerOpen(true)}
              aria-label={`Ubah tipe pertanyaan, saat ini ${activeTypeMeta.label}`}
              className="group relative flex w-full items-center justify-between gap-4 overflow-hidden rounded-2xl border border-zinc-200/90 bg-gradient-to-br from-zinc-50/90 via-white to-indigo-50/40 p-4 text-left transition-all duration-200 hover:border-indigo-300 hover:shadow-sm active:scale-[0.995] dark:border-zinc-800 dark:from-zinc-950 dark:via-zinc-900/90 dark:to-indigo-950/20 dark:hover:border-indigo-500/50"
            >
              <div className="flex min-w-0 items-start gap-3.5">
                <div
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl shadow-2xs transition-transform duration-200 group-hover:scale-105 ${activeTypeVisual.iconBg}`}
                >
                  <ActiveTypeIcon className="h-5 w-5" />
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
                  <p className="mt-1 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
                    {activeTypeMeta.description}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1 rounded-xl border border-zinc-200/90 bg-white px-2.5 py-1.5 text-xs font-semibold text-zinc-700 shadow-2xs transition-all group-hover:border-indigo-300 group-hover:text-indigo-600 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:group-hover:border-indigo-500/40 dark:group-hover:text-indigo-400">
                <span className="hidden sm:inline">Ganti</span>
                <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </div>
            </button>
          </div>

          {/* 2. Study Mode (Exam vs Learning) */}
          <div className="rounded-3xl border border-zinc-200/90 bg-white p-4 shadow-[0_6px_26px_rgba(9,9,11,0.03)] sm:p-5 dark:border-zinc-800/90 dark:bg-zinc-900/80 dark:shadow-none">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                Mode Sesi
              </span>
              <span className="text-[11px] text-zinc-400 dark:text-zinc-500">
                Pilih gaya evaluasi saat mengerjakan
              </span>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {[
                {
                  id: 'exam' as const,
                  label: 'Mode Ujian',
                  desc: 'Fokus penuh tanpa bocoran; nilai & pembahasan tampil setelah selesai.',
                  icon: GraduationCap,
                },
                {
                  id: 'learning' as const,
                  label: 'Mode Belajar',
                  desc: 'Periksa jawaban instan per soal lengkap dengan Petunjuk (Hint) & pembahasan.',
                  icon: BookOpenCheck,
                },
              ].map((item) => {
                const selected = config.studyMode === item.id;
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onConfigChange({ studyMode: item.id })}
                    className={`flex items-start gap-3 rounded-2xl border p-3.5 text-left transition-all active:scale-[0.99] ${
                      selected
                        ? 'border-indigo-500 bg-indigo-50/50 ring-2 ring-indigo-500/15 dark:border-indigo-400 dark:bg-indigo-500/10'
                        : 'border-zinc-200/90 bg-zinc-50/40 hover:border-zinc-300 hover:bg-white dark:border-zinc-800 dark:bg-zinc-950/50 dark:hover:border-zinc-700'
                    }`}
                  >
                    <div
                      className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                        selected
                          ? 'bg-indigo-600 text-white dark:bg-indigo-500'
                          : 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <span className="block font-display text-sm font-bold text-zinc-950 dark:text-zinc-50">
                        {item.label}
                      </span>
                      <p className="mt-0.5 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
                        {item.desc}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. Difficulty Calibration (9 Levels, Default Ignored) */}
          <DifficultySelector
            value={config.difficulty}
            onChange={(difficulty) => onConfigChange({ difficulty })}
          />

          {/* 4. Execution Controls: Count, Navigation Mode, Duration (Total / Per Question), Shuffle, Language */}
          <div className="space-y-5 rounded-3xl border border-zinc-200/90 bg-white p-4 shadow-[0_6px_26px_rgba(9,9,11,0.03)] sm:p-5 dark:border-zinc-800/90 dark:bg-zinc-900/80 dark:shadow-none">
            {/* Question Count */}
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2">
                <Hash className="h-4 w-4 text-zinc-400" />
                <span className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                  Jumlah Pertanyaan
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {QUESTION_COUNT_PRESETS.map((num) => {
                  const selected = config.questionCount === num;
                  return (
                    <button
                      key={num}
                      type="button"
                      onClick={() => onConfigChange({ questionCount: num })}
                      className={`rounded-xl border px-3 py-1.5 font-mono text-xs font-medium transition-all active:scale-95 ${
                        selected
                          ? 'border-zinc-950 bg-zinc-950 text-white dark:border-white dark:bg-white dark:text-zinc-950'
                          : 'border-zinc-200 bg-white text-zinc-600 hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-950/60 dark:text-zinc-400'
                      }`}
                    >
                      {num}
                    </button>
                  );
                })}
                <input
                  type="text"
                  inputMode="numeric"
                  value={countDraft}
                  onChange={(e) => {
                    const raw = e.target.value.replace(/[^\d]/g, '');
                    setCountDraft(raw);
                    const n = parseInt(raw, 10);
                    if (!Number.isNaN(n) && n >= 1) {
                      onConfigChange({ questionCount: Math.min(50, n) });
                    }
                  }}
                  onBlur={() => {
                    const n = parseInt(countDraft, 10);
                    const clamped = Number.isNaN(n) ? 10 : Math.min(50, Math.max(1, n));
                    setCountDraft(String(clamped));
                    onConfigChange({ questionCount: clamped });
                  }}
                  aria-label="Jumlah soal kustom"
                  placeholder="1-50"
                  className="w-16 rounded-xl border border-zinc-200 bg-zinc-50/70 px-2.5 py-1.5 text-center font-mono text-xs font-medium text-zinc-950 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
                />
              </div>
            </div>

            <div className="h-px bg-zinc-100 dark:bg-zinc-800" />

            {/* Navigation Mode */}
            <div className="space-y-1.5">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-2">
                  <Compass className="h-4 w-4 text-zinc-400" />
                  <span className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                    Cara Mengerjakan
                  </span>
                </div>
                <SegmentedControl
                  options={NAV_MODE_OPTIONS}
                  value={config.navigationMode}
                  onChange={handleNavigationModeChange}
                  layoutId="nav-mode-pill"
                  size="sm"
                />
              </div>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                {config.navigationMode === 'free'
                  ? 'Bebas berpindah antar nomor soal, menandai ragu-ragu, dan meninjau ulang sebelum dikumpulkan.'
                  : 'Mengerjakan berurutan satu arah; soal yang telah dilewati terkunci dan mendukung durasi per soal.'}
              </p>
            </div>

            <div className="h-px bg-zinc-100 dark:bg-zinc-800" />

            {/* Duration (Dynamic Total vs Per Question for Sequential) */}
            <DurationSelector
              navigationMode={config.navigationMode}
              scope={config.durationScope}
              mode={config.durationMode}
              minutes={config.durationMinutes}
              perQuestionSeconds={config.perQuestionSeconds}
              onChange={(patch) => onConfigChange(patch)}
            />

            <div className="h-px bg-zinc-100 dark:bg-zinc-800" />

            {/* Shuffle Controls */}
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2">
                <Shuffle className="h-4 w-4 text-zinc-400" />
                <div>
                  <span className="block text-sm font-medium text-zinc-900 dark:text-zinc-100">
                    Pengacakan (Shuffle)
                  </span>
                  <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
                    Mencegah bias urutan soal & posisi kunci jawaban
                  </span>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  role="switch"
                  aria-checked={config.shuffleQuestions}
                  onClick={() => onConfigChange({ shuffleQuestions: !config.shuffleQuestions })}
                  className={`rounded-xl border px-3 py-1.5 text-xs font-medium transition-all active:scale-95 ${
                    config.shuffleQuestions
                      ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:border-indigo-400 dark:bg-indigo-500/15 dark:text-indigo-300'
                      : 'border-zinc-200 bg-white text-zinc-600 hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-950/60 dark:text-zinc-400'
                  }`}
                >
                  Acak Soal
                </button>
                {config.quizType === 'multiple_choice' && (
                  <button
                    type="button"
                    role="switch"
                    aria-checked={config.shuffleOptions}
                    onClick={() => onConfigChange({ shuffleOptions: !config.shuffleOptions })}
                    className={`rounded-xl border px-3 py-1.5 text-xs font-medium transition-all active:scale-95 ${
                      config.shuffleOptions
                        ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:border-indigo-400 dark:bg-indigo-500/15 dark:text-indigo-300'
                        : 'border-zinc-200 bg-white text-zinc-600 hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-950/60 dark:text-zinc-400'
                    }`}
                  >
                    Acak Opsi A–E
                  </button>
                )}
              </div>
            </div>

            <div className="h-px bg-zinc-100 dark:bg-zinc-800" />

            {/* Language */}
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2">
                <Globe className="h-4 w-4 text-zinc-400" />
                <span className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                  Bahasa Pertanyaan
                </span>
              </div>
              <SegmentedControl
                options={LANGUAGE_OPTIONS}
                value={config.language}
                onChange={(language) => onConfigChange({ language })}
                layoutId="quiz-language-pill"
                size="sm"
              />
            </div>
          </div>

          {/* 5. Optional Prompt Customizations (Omitted if Empty) */}
          <div className="rounded-3xl border border-zinc-200/90 bg-white p-4 shadow-[0_6px_26px_rgba(9,9,11,0.03)] sm:p-5 dark:border-zinc-800/90 dark:bg-zinc-900/80 dark:shadow-none">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="h-4 w-4 text-zinc-400" />
                <h3 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
                  Kustomisasi Lanjutan
                </h3>
              </div>
              <span className="shrink-0 whitespace-nowrap rounded-md bg-zinc-100 px-2 py-0.5 text-[10px] font-medium text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400">
                Opsional · Kosong = Diabaikan
              </span>
            </div>

            <div className="space-y-3.5">
              <div>
                <label
                  htmlFor="writing-style-input"
                  className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
                >
                  Gaya Bahasa
                </label>
                <input
                  id="writing-style-input"
                  type="text"
                  value={config.writingStyle}
                  onChange={(e) => onConfigChange({ writingStyle: e.target.value })}
                  placeholder="Mis. Formal akademis, santai, bergaya studi kasus UTBK..."
                  className="w-full rounded-xl border border-zinc-200 bg-zinc-50/70 px-3.5 py-2.5 text-xs text-zinc-950 placeholder:text-zinc-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10 sm:text-sm dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
                />
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {WRITING_STYLE_SUGGESTIONS.map((style) => (
                    <button
                      key={style}
                      type="button"
                      onClick={() =>
                        onConfigChange({
                          writingStyle: config.writingStyle === style ? '' : style,
                        })
                      }
                      className={`rounded-lg border px-2 py-0.5 text-[11px] transition-colors ${
                        config.writingStyle === style
                          ? 'border-indigo-400 bg-indigo-50 font-medium text-indigo-700 dark:border-indigo-500/50 dark:bg-indigo-500/15 dark:text-indigo-300'
                          : 'border-zinc-200/80 bg-zinc-50 text-zinc-500 hover:border-zinc-300 hover:text-zinc-800 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400'
                      }`}
                    >
                      {style}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label
                  htmlFor="additional-instructions-input"
                  className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
                >
                  Instruksi Tambahan
                </label>
                <textarea
                  id="additional-instructions-input"
                  rows={2}
                  value={config.additionalInstructions}
                  onChange={(e) => onConfigChange({ additionalInstructions: e.target.value })}
                  placeholder="Mis. Sertakan studi kasus nyata atau fokuskan pada bab tertentu..."
                  className="w-full resize-none rounded-xl border border-zinc-200 bg-zinc-50/70 px-3.5 py-2.5 text-xs leading-relaxed text-zinc-950 placeholder:text-zinc-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10 sm:text-sm dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
                />
              </div>

              <div>
                <label
                  htmlFor="restrictions-input"
                  className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
                >
                  Larangan & Pencegahan
                </label>
                <textarea
                  id="restrictions-input"
                  rows={2}
                  value={config.restrictions}
                  onChange={(e) => onConfigChange({ restrictions: e.target.value })}
                  placeholder="Mis. Jangan buat soal hafalan tahun, hindari opsi 'semua benar'..."
                  className="w-full resize-none rounded-xl border border-zinc-200 bg-zinc-50/70 px-3.5 py-2.5 text-xs leading-relaxed text-zinc-950 placeholder:text-zinc-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10 sm:text-sm dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
                />
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT STICKY COLUMN: AI Engine + Launch Blueprint Card */}
        <div className="space-y-5 lg:sticky lg:top-20 lg:col-span-5">
          {/* API Key, Model, Effort */}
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
          />

          {/* Primary Studio Launch Card (Desktop/Large) */}
          <div className="rounded-3xl border border-zinc-200/90 bg-gradient-to-b from-white to-zinc-50/80 p-5 shadow-[0_12px_34px_rgba(9,9,11,0.05)] dark:border-zinc-800 dark:from-zinc-900 dark:to-zinc-950 dark:shadow-none">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                Ringkasan Sesi
              </span>
              <span className="font-mono text-[11px] font-medium text-indigo-600 dark:text-indigo-400">
                {getModelLabel(config.model)} · {getEffortLabel(config.effort)}
              </span>
            </div>

            <div className="mb-4 flex flex-wrap items-center gap-1.5 text-[11px] text-zinc-500 dark:text-zinc-400">
              <span className="rounded-lg bg-white px-2.5 py-1 font-semibold text-zinc-800 ring-1 ring-zinc-200/80 dark:bg-zinc-900 dark:text-zinc-200 dark:ring-zinc-800">
                {activeTypeMeta.shortLabel}
              </span>
              <span className="rounded-lg bg-white px-2.5 py-1 font-mono font-semibold text-zinc-800 ring-1 ring-zinc-200/80 dark:bg-zinc-900 dark:text-zinc-200 dark:ring-zinc-800">
                {config.questionCount} soal
              </span>
              <span className="rounded-lg bg-white px-2.5 py-1 font-medium text-zinc-700 ring-1 ring-zinc-200/80 dark:bg-zinc-900 dark:text-zinc-300 dark:ring-zinc-800">
                {config.studyMode === 'learning' ? 'Mode Belajar' : 'Mode Ujian'}
              </span>
              <span className="rounded-lg bg-white px-2.5 py-1 font-medium text-zinc-700 ring-1 ring-zinc-200/80 dark:bg-zinc-900 dark:text-zinc-300 dark:ring-zinc-800">
                {config.difficulty !== null ? `Level ${config.difficulty}/9` : 'Kesulitan Alami'}
              </span>
              <span className="rounded-lg bg-white px-2.5 py-1 font-medium text-zinc-700 ring-1 ring-zinc-200/80 dark:bg-zinc-900 dark:text-zinc-300 dark:ring-zinc-800">
                {durationSummaryText}
              </span>
            </div>

            <button
              type="button"
              disabled={!canGenerate}
              onClick={onGenerate}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-zinc-950 px-5 py-3.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-zinc-800 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40 dark:bg-indigo-500 dark:hover:bg-indigo-400"
            >
              <Sparkles className="h-4 w-4" />
              <span>Generate Kuis Sekarang</span>
            </button>

            {!hasApiKey && (
              <p className="mt-2.5 text-center text-xs text-amber-600 dark:text-amber-400">
                Masukkan Gemini API Key Anda di atas untuk memulai.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Mobile & Tablet Always-Reachable Sticky Launch Dock */}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-zinc-200/85 bg-white/92 px-4 pt-3 pb-safe backdrop-blur-xl lg:hidden dark:border-zinc-800/90 dark:bg-zinc-950/92">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-zinc-900 dark:text-zinc-100">
              {activeTypeMeta.shortLabel} · {config.questionCount} soal
            </p>
            <p className="truncate text-[11px] text-zinc-500 dark:text-zinc-400">
              {!hasApiKey
                ? 'Isi Gemini API Key untuk mulai'
                : `${config.studyMode === 'learning' ? 'Mode Belajar' : 'Mode Ujian'} · ${durationSummaryText}`}
            </p>
          </div>

          <button
            type="button"
            disabled={!canGenerate}
            onClick={onGenerate}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl bg-zinc-950 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-all active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 dark:bg-indigo-500"
          >
            <Sparkles className="h-4 w-4" />
            <span>Mulai Kuis</span>
          </button>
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
