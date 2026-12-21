import { motion } from 'framer-motion';
import { ArrowLeft, Check, Search, Sparkles, Trash2, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  PAGE_VARIANTS,
  SPRING_BOUNCY,
  SPRING_SNAPPY,
} from '../../constants/motion';
import {
  WRITING_STYLE_CATEGORIES,
  WRITING_STYLE_PRESETS,
  type WritingStyleCategory,
} from '../../constants/presets';

interface WritingStylePresetPageProps {
  value: string;
  onSelect: (phrase: string) => void;
  onBack: () => void;
}

export function WritingStylePresetPage({
  value,
  onSelect,
  onBack,
}: WritingStylePresetPageProps) {
  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<'Semua' | WritingStyleCategory>('Semua');

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onBack();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onBack]);

  const filteredPresets = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return WRITING_STYLE_PRESETS.filter((item) => {
      if (activeCategory !== 'Semua' && item.category !== activeCategory) return false;
      if (!needle) return true;
      return (
        item.phrase.toLowerCase().includes(needle) ||
        item.category.toLowerCase().includes(needle)
      );
    });
  }, [query, activeCategory]);

  const handleChoose = (phrase: string) => {
    onSelect(phrase);
    onBack();
  };

  return (
    <motion.section
      key="writing-style-presets-page"
      variants={PAGE_VARIANTS}
      initial="initial"
      animate="animate"
      exit="exit"
      className="mx-auto w-full max-w-4xl px-4 pb-16 pt-5 sm:px-6 sm:pt-8"
    >
      {/* Top Bar */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2.5">
        <button
          type="button"
          onClick={onBack}
          className="-ml-2 inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-zinc-600 transition-colors hover:bg-[var(--bg-surface)] hover:text-zinc-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:text-zinc-400 dark:hover:text-zinc-100"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Kembali ke Konfigurasi</span>
        </button>

        {value.trim() && (
          <button
            type="button"
            onClick={() => {
              onSelect('');
              onBack();
            }}
            className="inline-flex min-h-[34px] items-center gap-1.5 rounded-xl px-3 py-1 text-xs font-semibold text-zinc-500 transition-colors hover:bg-rose-50 hover:text-rose-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 dark:text-zinc-400 dark:hover:bg-rose-500/10 dark:hover:text-rose-400"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Hapus Gaya Aktif</span>
          </button>
        )}
      </div>

      {/* Heading */}
      <div className="mb-6 flex items-start gap-3">
        <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300">
          <Sparkles className="h-5 w-5" />
        </div>
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-display text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl dark:text-zinc-50">
              Preset Gaya Bahasa
            </h1>
            <span className="rounded-full bg-[var(--bg-surface)] px-2.5 py-0.5 font-mono text-xs font-semibold text-zinc-600 dark:text-zinc-300">
              {WRITING_STYLE_PRESETS.length} gaya
            </span>
          </div>
          <p className="mt-1 text-xs text-zinc-500 sm:text-sm dark:text-zinc-400">
            Pilih satu frasa gaya bahasa untuk langsung diterapkan pada penyusunan soal AI.
          </p>
        </div>
      </div>

      {/* Search & Category Filter */}
      <div className="surface-section mb-5 space-y-3 sm:mb-6">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari gaya bahasa..."
            aria-label="Cari preset gaya bahasa"
            className="surface-control h-11 w-full rounded-2xl pl-10 pr-10 text-sm text-zinc-950 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 dark:text-zinc-100"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Hapus pencarian"
              className="absolute right-2.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-zinc-400 hover:bg-zinc-200/70 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(['Semua', ...WRITING_STYLE_CATEGORIES] as const).map((cat) => {
            const active = activeCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategory(cat)}
                className={`relative isolate z-0 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                  active
                    ? 'text-white dark:text-zinc-950'
                    : 'surface-control text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-100'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="style-category-pill"
                    transition={SPRING_SNAPPY}
                    className="absolute inset-0 -z-10 rounded-xl bg-zinc-950 dark:bg-white"
                  />
                )}
                <span className="relative z-10">{cat}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 50 Single-Phrase Presets Grid */}
      {filteredPresets.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-zinc-200 py-12 text-center dark:border-zinc-800">
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            Tidak ada gaya bahasa yang cocok dengan &ldquo;{query}&rdquo;.
          </p>
        </div>
      ) : (
        <div
          key={`${activeCategory}-${query}`}
          className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3"
        >
          {filteredPresets.map((item, idx) => {
            const selected = value.trim().toLowerCase() === item.phrase.toLowerCase();
            return (
              <motion.button
                key={item.phrase}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.22,
                  delay: Math.min(idx, 15) * 0.014,
                  ease: [0.22, 1, 0.36, 1],
                }}
                whileHover={{ scale: 1.015 }}
                whileTap={{ scale: 0.97 }}
                type="button"
                aria-pressed={selected}
                onClick={() => handleChoose(item.phrase)}
                className={`flex min-h-[48px] items-center justify-between gap-2.5 rounded-2xl px-4 py-3 text-left text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                  selected
                    ? 'bg-indigo-600 font-semibold text-white dark:bg-indigo-500'
                    : 'bg-[var(--bg-surface)] font-medium text-zinc-800 hover:bg-zinc-200/75 hover:text-zinc-950 dark:text-zinc-200 dark:hover:bg-zinc-800 dark:hover:text-zinc-50'
                }`}
              >
                <span className="truncate">{item.phrase}</span>
                {selected && (
                  <motion.span
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={SPRING_BOUNCY}
                    className="shrink-0"
                  >
                    <Check className="h-4 w-4" />
                  </motion.span>
                )}
              </motion.button>
            );
          })}
        </div>
      )}
    </motion.section>
  );
}
