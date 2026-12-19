import { motion } from 'framer-motion';
import {
  ArrowLeft,
  CheckCircle2,
  Compass,
  Globe,
  Hash,
  ListChecks,
  Paperclip,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import {
  QUESTION_COUNT_PRESETS,
  QUIZ_TYPES,
  getQuizTypeMeta,
} from '../../constants/presets';
import type { QuizConfig, UploadedMaterial } from '../../types/quiz';
import { SegmentedControl } from '../ui/SegmentedControl';
import { ToastBanner } from '../ui/ToastBanner';
import { ApiSettingsCard } from './ApiSettingsCard';
import { DifficultySelector } from './DifficultySelector';
import { DurationSelector } from './DurationSelector';

interface ConfigPageProps {
  topic: string;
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
  const readyFileCount = materials.filter((m) => m.status === 'ready').length;
  const activeTypeMeta = getQuizTypeMeta(config.quizType);
  const hasApiKey = config.apiKey.trim().length > 0;
  const validDuration =
    config.durationMode === 'unlimited' ||
    (config.durationMinutes !== null && config.durationMinutes >= 1);
  const validCount = config.questionCount >= 1 && config.questionCount <= 50;
  const canGenerate = hasApiKey && validDuration && validCount;

  return (
    <motion.section
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      className="mx-auto w-full max-w-6xl px-4 pb-16 pt-6 sm:px-6 sm:pt-8"
    >
      {/* Top Bar: Back & Source Context */}
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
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
            Konfigurasi Kuis
          </h1>
        </div>

        {/* Compact Source Context Pill */}
        <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-zinc-200/90 bg-white/90 px-3.5 py-2 text-xs text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900/80 dark:text-zinc-300">
          {topic.trim() && (
            <span className="max-w-[220px] truncate font-medium text-zinc-900 dark:text-zinc-100">
              “{topic.trim()}”
            </span>
          )}
          {topic.trim() && readyFileCount > 0 && <span className="text-zinc-300 dark:text-zinc-700">|</span>}
          {readyFileCount > 0 && (
            <span className="inline-flex items-center gap-1 font-medium text-indigo-600 dark:text-indigo-400">
              <Paperclip className="h-3.5 w-3.5" />
              {readyFileCount} file terlampir
            </span>
          )}
        </div>
      </div>

      <ToastBanner message={error} onDismiss={onDismissError} />

      {/* Main 2-Column Structured Configuration Grid */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
        {/* LEFT COLUMN: Quiz Structure & Rules */}
        <div className="space-y-5 lg:col-span-7">
          {/* 1. Quiz Type Selector */}
          <div className="rounded-2xl border border-zinc-200/90 bg-white p-4 sm:p-5 dark:border-zinc-800/90 dark:bg-zinc-900/75">
            <div className="mb-3.5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ListChecks className="h-4 w-4 text-indigo-500" />
                <h2 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
                  Tipe Soal
                </h2>
              </div>
              <span className="text-[11px] font-medium text-zinc-400 dark:text-zinc-500">
                Pilih satu format
              </span>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {QUIZ_TYPES.map((item) => {
                const selected = config.quizType === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onConfigChange({ quizType: item.id })}
                    className={`group relative flex flex-col justify-between rounded-2xl border p-3.5 text-left transition-all active:scale-[0.99] ${
                      selected
                        ? 'border-indigo-500 bg-indigo-50/50 ring-2 ring-indigo-500/15 dark:border-indigo-400 dark:bg-indigo-500/10'
                        : 'border-zinc-200/90 bg-white hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-950/60 dark:hover:border-zinc-700'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-display text-sm font-semibold text-zinc-950 dark:text-zinc-50">
                        {item.label}
                      </span>
                      {selected && (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400" />
                      )}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
                      {item.description}
                    </p>
                    <div className="mt-2.5 flex items-center gap-1.5">
                      <span
                        className={`rounded-md px-2 py-0.5 text-[10px] font-semibold ${
                          item.id === 'short_answer' || item.id === 'essay'
                            ? 'bg-violet-50 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300'
                            : 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300'
                        }`}
                      >
                        {item.evaluationLabel}
                      </span>
                      {item.id === 'multiple_choice' && (
                        <span className="rounded-md bg-indigo-50 px-2 py-0.5 font-mono text-[10px] font-semibold text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300">
                          A–E (5 Opsi)
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Difficulty Calibration (9 Levels, Default Ignored) */}
          <DifficultySelector
            value={config.difficulty}
            onChange={(difficulty) => onConfigChange({ difficulty })}
          />

          {/* 3. Execution Controls: Count, Navigation Mode, Language, Duration */}
          <div className="space-y-5 rounded-2xl border border-zinc-200/90 bg-white p-4 sm:p-5 dark:border-zinc-800/90 dark:bg-zinc-900/75">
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
                  type="number"
                  min={1}
                  max={50}
                  value={config.questionCount}
                  onChange={(e) => {
                    const n = parseInt(e.target.value, 10);
                    if (!Number.isNaN(n)) {
                      onConfigChange({ questionCount: Math.min(50, Math.max(1, n)) });
                    }
                  }}
                  aria-label="Jumlah soal kustom"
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
                  onChange={(navigationMode) => onConfigChange({ navigationMode })}
                  layoutId="nav-mode-pill"
                  size="sm"
                />
              </div>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                {config.navigationMode === 'free'
                  ? 'Bebas berpindah antar nomor soal, menandai ragu-ragu, dan meninjau ulang sebelum dikumpulkan.'
                  : 'Mengerjakan berurutan satu arah dari nomor pertama hingga akhir; soal yang telah dilewati terkunci.'}
              </p>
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

            <div className="h-px bg-zinc-100 dark:bg-zinc-800" />

            {/* Duration */}
            <DurationSelector
              mode={config.durationMode}
              minutes={config.durationMinutes}
              onChange={(durationMode, durationMinutes) =>
                onConfigChange({ durationMode, durationMinutes })
              }
            />
          </div>
        </div>

        {/* RIGHT COLUMN: AI Engine & Optional Controls */}
        <div className="space-y-5 lg:col-span-5">
          {/* 4. API Key, Model, Effort */}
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

          {/* 5. Optional Prompt Customizations (Omitted if Empty) */}
          <div className="rounded-2xl border border-zinc-200/90 bg-white p-4 sm:p-5 dark:border-zinc-800/90 dark:bg-zinc-900/75">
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

          {/* Primary Generate Action Card */}
          <div className="rounded-2xl border border-zinc-200/90 bg-white p-4 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
            <div className="mb-3 flex flex-wrap items-center gap-1.5 text-[11px] text-zinc-500 dark:text-zinc-400">
              <span className="rounded-md bg-zinc-100 px-2 py-0.5 font-medium text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                {activeTypeMeta.shortLabel}
              </span>
              <span className="rounded-md bg-zinc-100 px-2 py-0.5 font-mono font-medium text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                {config.questionCount} soal
              </span>
              <span className="rounded-md bg-zinc-100 px-2 py-0.5 font-medium text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                {config.difficulty !== null ? `Level ${config.difficulty}/9` : 'Kesulitan: Alami'}
              </span>
              <span className="rounded-md bg-zinc-100 px-2 py-0.5 font-medium text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                {config.durationMinutes ? `${config.durationMinutes} mnt` : 'Tak terbatas'}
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
    </motion.section>
  );
}
