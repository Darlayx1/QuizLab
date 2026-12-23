import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronRight,
  Compass,
  Copy,
  History,
  KeyRound,
  Layers,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  EXPLORE_ASPECTS,
  EXPLORE_DIMENSIONS,
  EXPLORE_EXAMPLE_QUERIES,
  getExploreDimensionMeta,
} from '../../constants/exploreAspects';
import {
  EASE_PREMIUM,
  SPRING_BOUNCY,
  SPRING_SNAPPY,
  SUBVIEW_SLIDE_VARIANTS,
} from '../../constants/motion';
import { expandExploreAspectWithAI, exploreTopicsWithAI } from '../../services/geminiClient';
import {
  clearExploreHistory,
  deleteExploreHistoryEntry,
  loadExploreHistory,
  saveExploreResultToHistory,
} from '../../services/storageService';
import type { ApiKeyBankSummary, ApiKeyExecutor } from '../../types/apiKeyBank';
import type {
  ExploreDepth,
  ExploreDimensionId,
  ExploreHistoryEntry,
  ExploreItemLevel,
  ExploreResult,
  ExploreTopicItem,
} from '../../types/explore';
import type { QuizConfig, QuizLanguage } from '../../types/quiz';
import {
  buildMaterialContextFromSelection,
  copyTextToClipboard,
  formatExploreDimensionForCopy,
  formatFullExploreResultForCopy,
} from '../../utils/exploreClipboard';
import { SpotlightSurface } from '../ui/SpotlightSurface';
import { ExploreSectionCard } from './ExploreSectionCard';

interface TopicExplorePageProps {
  initialQuery?: string;
  config: QuizConfig;
  apiBankSummary: ApiKeyBankSummary;
  apiKeyExecutor: ApiKeyExecutor;
  onOpenApiBank: () => void;
  onSelectTopic: (quizTopic: string, optionalMaterialContext?: string) => void;
  onBack: () => void;
  onExploreError?: (message: string, retryFn: () => void) => void;
}

interface SelectedItemRecord {
  sectionTitle: string;
  item: ExploreTopicItem;
}

export function TopicExplorePage({
  initialQuery = '',
  config,
  apiBankSummary,
  apiKeyExecutor,
  onOpenApiBank,
  onSelectTopic,
  onBack,
  onExploreError,
}: TopicExplorePageProps) {
  const [historyEntries, setHistoryEntries] = useState<ExploreHistoryEntry[]>(() =>
    loadExploreHistory()
  );
  const [result, setResult] = useState<ExploreResult | null>(() => {
    const initial = loadExploreHistory();
    return initial[0]?.result ?? null;
  });

  const [queryInput, setQueryInput] = useState(() => initialQuery.trim() || result?.query || '');
  const [depth, setDepth] = useState<ExploreDepth>('comprehensive');
  const [language, setLanguage] = useState<QuizLanguage>(config.language);
  const [focusDimensions, setFocusDimensions] = useState<ExploreDimensionId[]>([]);
  const [showFocusPicker, setShowFocusPicker] = useState(false);

  const [isExploring, setIsExploring] = useState(false);
  const [expandingAspectId, setExpandingAspectId] = useState<string | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);

  // Result browsing state
  const [activeDimension, setActiveDimension] = useState<'all' | ExploreDimensionId>('all');
  const [activeLensTag, setActiveLensTag] = useState<string>('all');
  const [activeLevel, setActiveLevel] = useState<'all' | ExploreItemLevel>('all');
  const [filterSearch, setFilterSearch] = useState('');

  // Drill-down breadcrumb trail
  const [trail, setTrail] = useState<string[]>(() => (result ? [result.query] : []));

  // Multi-select collection
  const [selectedMap, setSelectedMap] = useState<Record<string, SelectedItemRecord>>({});

  // History panel toggle
  const [historyOpen, setHistoryOpen] = useState(false);

  // Clipboard feedback
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const copyTimerRef = useRef<number | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return () => {
      abortRef.current?.abort();
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isExploring) {
        if (historyOpen) {
          setHistoryOpen(false);
        } else {
          e.preventDefault();
          onBack();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onBack, isExploring, historyOpen]);

  const handleCopyText = useCallback(async (key: string, text: string) => {
    const ok = await copyTextToClipboard(text);
    if (!ok) return;
    setCopiedKey(key);
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = window.setTimeout(() => {
      setCopiedKey(null);
    }, 2000);
  }, []);

  const runExploration = useCallback(
    async (options: {
      targetQuery: string;
      excludeTitles?: string[];
      pushToTrail?: boolean;
      replaceTrail?: boolean;
    }) => {
      const trimmed = options.targetQuery.trim();
      if (!trimmed) return;

      if (!apiBankSummary.hasUsableKey) {
        setLocalError('Tambahkan atau aktifkan Gemini API Key di Bank API Key untuk memulai eksplorasi.');
        return;
      }

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setLocalError(null);
      setIsExploring(true);
      setHistoryOpen(false);
      setQueryInput(trimmed);

      try {
        const explored = await exploreTopicsWithAI({
          query: trimmed,
          language,
          depth,
          focusDimensions: focusDimensions.length > 0 ? focusDimensions : undefined,
          excludeTitles: options.excludeTitles,
          config,
          apiKeyExecutor,
          signal: controller.signal,
        });

        setResult(explored);
        setHistoryEntries(saveExploreResultToHistory(explored));
        setActiveDimension('all');
        setActiveLensTag('all');
        setActiveLevel('all');
        setFilterSearch('');
        setSelectedMap({});

        if (options.replaceTrail) {
          setTrail([trimmed]);
        } else if (options.pushToTrail) {
          setTrail((prev) => {
            const idx = prev.findIndex((t) => t.toLowerCase() === trimmed.toLowerCase());
            if (idx >= 0) return prev.slice(0, idx + 1);
            return [...prev.slice(-5), trimmed];
          });
        } else {
          setTrail((prev) => (prev.length === 0 ? [trimmed] : prev));
        }
      } catch (err) {
        if (controller.signal.aborted) return;
        const msg =
          err instanceof Error
            ? err.message
            : 'Gagal mengeksplorasi topik. Silakan coba lagi.';
        setLocalError(msg);
        onExploreError?.(msg, () => {
          void runExploration(options);
        });
      } finally {
        if (!controller.signal.aborted) {
          setIsExploring(false);
        }
      }
    },
    [
      apiBankSummary.hasUsableKey,
      language,
      depth,
      focusDimensions,
      config,
      apiKeyExecutor,
      onExploreError,
    ]
  );

  const handleCancelExploration = useCallback(() => {
    abortRef.current?.abort();
    setIsExploring(false);
    setExpandingAspectId(null);
  }, []);

  const handleSubmitExplore = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!queryInput.trim() || isExploring) return;
    void runExploration({ targetQuery: queryInput, replaceTrail: true });
  };

  const handleRegenerateVariation = () => {
    if (!result || isExploring) return;
    const existingTitles = result.sections.flatMap((s) => s.items.map((i) => i.title));
    void runExploration({
      targetQuery: result.query,
      excludeTitles: existingTitles,
      replaceTrail: false,
    });
  };

  const handleDrillDown = useCallback(
    (nextQuery: string) => {
      if (isExploring) return;
      window.scrollTo({ top: 0, behavior: 'smooth' });
      void runExploration({ targetQuery: nextQuery, pushToTrail: true });
    },
    [isExploring, runExploration]
  );

  const handleExpandAspect = useCallback(
    async (aspectId: string) => {
      if (!result || isExploring || expandingAspectId) return;
      if (!apiBankSummary.hasUsableKey) {
        setLocalError('Tambahkan atau aktifkan Gemini API Key di Bank API Key terlebih dahulu.');
        return;
      }

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setLocalError(null);
      setExpandingAspectId(aspectId);

      try {
        const existingTitles = result.sections.flatMap((s) => s.items.map((i) => i.title));
        const newSection = await expandExploreAspectWithAI({
          query: result.query,
          aspectId,
          language: result.language,
          existingTitles,
          config,
          apiKeyExecutor,
          signal: controller.signal,
        });

        const updated: ExploreResult = {
          ...result,
          sections: [...result.sections, newSection],
        };
        setResult(updated);
        setHistoryEntries(saveExploreResultToHistory(updated));
        setActiveDimension('all');
        setActiveLensTag('all');
      } catch (err) {
        if (controller.signal.aborted) return;
        const msg =
          err instanceof Error
            ? err.message
            : 'Gagal menambahkan aspek eksplorasi tambahan.';
        setLocalError(msg);
      } finally {
        if (!controller.signal.aborted) {
          setExpandingAspectId(null);
        }
      }
    },
    [result, isExploring, expandingAspectId, apiBankSummary.hasUsableKey, config, apiKeyExecutor]
  );

  const toggleFocusDimension = (dimId: ExploreDimensionId) => {
    setFocusDimensions((prev) =>
      prev.includes(dimId) ? prev.filter((id) => id !== dimId) : [...prev, dimId]
    );
  };

  const handleToggleSelectItem = useCallback((item: ExploreTopicItem, sectionTitle: string) => {
    setSelectedMap((prev) => {
      const next = { ...prev };
      if (next[item.id]) {
        delete next[item.id];
      } else {
        next[item.id] = { sectionTitle, item };
      }
      return next;
    });
  }, []);

  const selectedRecords = useMemo(() => Object.values(selectedMap), [selectedMap]);
  const selectedIdSet = useMemo(() => new Set(Object.keys(selectedMap)), [selectedMap]);

  const handleApplySelectedToIntake = () => {
    if (!result || selectedRecords.length === 0) return;
    const built = buildMaterialContextFromSelection(result.query, selectedRecords);
    onSelectTopic(built.topic, built.materialContext);
  };

  // Derived stats & filters from active result
  const totalItemsCount = useMemo(
    () => (result ? result.sections.reduce((acc, s) => acc + s.items.length, 0) : 0),
    [result]
  );

  const dimensionCounts = useMemo(() => {
    const counts: Record<ExploreDimensionId, number> = {
      structure: 0,
      inquiry: 0,
      mechanism: 0,
      context: 0,
      intuition: 0,
      action: 0,
    };
    if (!result) return counts;
    for (const sec of result.sections) {
      counts[sec.dimensionId] = (counts[sec.dimensionId] ?? 0) + sec.items.length;
    }
    return counts;
  }, [result]);

  const availableLensTags = useMemo(() => {
    if (!result) return [];
    const map = new Map<string, number>();
    for (const sec of result.sections) {
      if (activeDimension !== 'all' && sec.dimensionId !== activeDimension) continue;
      for (const item of sec.items) {
        map.set(item.lensTag, (map.get(item.lensTag) ?? 0) + 1);
      }
    }
    return Array.from(map.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([tag, count]) => ({ tag, count }));
  }, [result, activeDimension]);

  const filteredSections = useMemo(() => {
    if (!result) return [];
    const needle = filterSearch.trim().toLowerCase();
    return result.sections
      .filter((sec) => activeDimension === 'all' || sec.dimensionId === activeDimension)
      .map((sec) => {
        const items = sec.items.filter((item) => {
          if (activeLensTag !== 'all' && item.lensTag !== activeLensTag) return false;
          if (activeLevel !== 'all' && item.level !== activeLevel) return false;
          if (!needle) return true;
          return (
            item.title.toLowerCase().includes(needle) ||
            item.quizTopic.toLowerCase().includes(needle) ||
            item.summary.toLowerCase().includes(needle) ||
            item.lensTag.toLowerCase().includes(needle) ||
            sec.title.toLowerCase().includes(needle)
          );
        });
        return { section: sec, items };
      })
      .filter((entry) => entry.items.length > 0);
  }, [result, activeDimension, activeLensTag, activeLevel, filterSearch]);

  const remainingExpandableAspects = useMemo(() => {
    if (!result) return [];
    const usedIds = new Set(result.sections.map((s) => s.aspectId));
    return EXPLORE_ASPECTS.filter((aspect) => !usedIds.has(aspect.id));
  }, [result]);

  const focusRing =
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-1 dark:focus-visible:ring-offset-zinc-900';

  return (
    <motion.section
      key="view-topic-explore"
      variants={SUBVIEW_SLIDE_VARIANTS}
      initial="initial"
      animate="animate"
      exit="exit"
      className="mx-auto w-full max-w-5xl px-4 pb-28 pt-5 sm:px-6 sm:pt-7"
    >
      {/* Top Action Bar */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2.5">
        <motion.button
          type="button"
          whileHover={{ x: -2 }}
          whileTap={{ scale: 0.96 }}
          transition={SPRING_SNAPPY}
          onClick={onBack}
          className={`group -ml-2 inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-zinc-600 transition-colors hover:bg-[var(--bg-surface)] hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-100 ${focusRing}`}
        >
          <ArrowLeft className="h-4 w-4 transition-transform duration-200 group-hover:-translate-x-0.5" />
          <span>Kembali ke Materi</span>
        </motion.button>

        <div className="flex flex-wrap items-center gap-1.5">
          {result && (
            <motion.button
              type="button"
              whileTap={{ scale: 0.95 }}
              transition={SPRING_SNAPPY}
              onClick={() =>
                handleCopyText(
                  'copy-all',
                  activeDimension === 'all'
                    ? formatFullExploreResultForCopy(result)
                    : formatExploreDimensionForCopy(result, activeDimension)
                )
              }
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                copiedKey === 'copy-all'
                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200'
                  : 'surface-control text-zinc-700 hover:bg-zinc-200/80 dark:text-zinc-200 dark:hover:bg-zinc-800'
              } ${focusRing}`}
            >
              {copiedKey === 'copy-all' ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  <span>Tersalin</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>
                    {activeDimension === 'all'
                      ? 'Salin Semua'
                      : `Salin ${getExploreDimensionMeta(activeDimension).shortLabel}`}
                  </span>
                </>
              )}
            </motion.button>
          )}

          {historyEntries.length > 0 && (
            <motion.button
              type="button"
              whileTap={{ scale: 0.95 }}
              transition={SPRING_SNAPPY}
              onClick={() => setHistoryOpen((prev) => !prev)}
              aria-expanded={historyOpen}
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                historyOpen
                  ? 'bg-indigo-600 text-white dark:bg-indigo-500'
                  : 'surface-control text-zinc-700 hover:bg-zinc-200/80 dark:text-zinc-200 dark:hover:bg-zinc-800'
              } ${focusRing}`}
            >
              <History className="h-3.5 w-3.5" />
              <span>Riwayat ({historyEntries.length})</span>
            </motion.button>
          )}
        </div>
      </div>

      {/* Editorial Header */}
      <div className="mb-6 flex items-start gap-3">
        <div className="mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white">
          <Compass className="h-5 w-5" />
        </div>
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-display text-2xl font-extrabold tracking-tight text-zinc-950 sm:text-3xl dark:text-zinc-50">
              Eksplorasi Topik
            </h1>
            <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
              6 Dimensi · {EXPLORE_ASPECTS.length} Aspek
            </span>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-zinc-500 sm:text-sm dark:text-zinc-400">
            Masukkan topik apa saja untuk memetakan sub-topik, pemantik rasa ingin tahu, pertanyaan
            bertingkat, paradoks, hingga eksperimen mini — semua item siap dijadikan topik kuis atau
            disalin.
          </p>
        </div>
      </div>

      {/* Collapsible Exploration History Drawer */}
      <AnimatePresence>
        {historyOpen && historyEntries.length > 0 && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.22, ease: EASE_PREMIUM }}
            className="mb-5 overflow-hidden"
          >
            <div className="surface-card p-4">
              <div className="mb-3 flex items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-300">
                  Riwayat Eksplorasi Lokal
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setHistoryEntries(clearExploreHistory());
                    setHistoryOpen(false);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/10"
                >
                  <Trash2 className="h-3 w-3" />
                  <span>Hapus Semua</span>
                </button>
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                {historyEntries.map((entry) => {
                  const isCurrent = result?.id === entry.id;
                  return (
                    <div
                      key={entry.id}
                      className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs transition-colors ${
                        isCurrent
                          ? 'border-indigo-400 bg-indigo-50/70 dark:border-indigo-500/50 dark:bg-indigo-500/10'
                          : 'border-zinc-200/75 bg-white dark:border-zinc-800 dark:bg-zinc-950'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setResult(entry.result);
                          setQueryInput(entry.query);
                          setTrail([entry.query]);
                          setActiveDimension('all');
                          setActiveLensTag('all');
                          setActiveLevel('all');
                          setFilterSearch('');
                          setSelectedMap({});
                          setHistoryOpen(false);
                        }}
                        className="min-w-0 flex-1 text-left"
                      >
                        <p className="truncate font-semibold text-zinc-900 dark:text-zinc-100">
                          {entry.query}
                        </p>
                        <p className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                          {entry.sectionCount} kategori · {entry.itemCount} item ·{' '}
                          {entry.depth === 'comprehensive' ? 'Komprehensif' : 'Standar'}
                        </p>
                      </button>
                      <button
                        type="button"
                        onClick={() => setHistoryEntries(deleteExploreHistoryEntry(entry.id))}
                        aria-label={`Hapus riwayat ${entry.query}`}
                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-zinc-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10 dark:hover:text-rose-400"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Exploration Composer */}
      <SpotlightSurface className="surface-card focus-aura mb-5 p-3.5 sm:p-4">
        <form onSubmit={handleSubmitExplore} className="space-y-3">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
              <input
                id="explore-topic-input"
                type="text"
                value={queryInput}
                onChange={(e) => setQueryInput(e.target.value)}
                disabled={isExploring}
                placeholder="Ketik topik yang ingin dieksplorasi (mis. Termodinamika, Kopi, Inflasi, Memori Otak)..."
                aria-label="Topik untuk dieksplorasi"
                className="h-11 w-full rounded-2xl bg-white pl-10 pr-9 text-sm font-medium text-zinc-950 placeholder:font-normal placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/35 disabled:opacity-60 dark:bg-zinc-950 dark:text-zinc-50 dark:placeholder:text-zinc-500"
              />
              {queryInput && !isExploring && (
                <button
                  type="button"
                  onClick={() => setQueryInput('')}
                  aria-label="Bersihkan input eksplorasi"
                  className="absolute right-2.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {isExploring ? (
              <motion.button
                type="button"
                whileTap={{ scale: 0.95 }}
                onClick={handleCancelExploration}
                className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-2xl bg-rose-100 px-5 text-sm font-semibold text-rose-700 transition-colors hover:bg-rose-200/80 dark:bg-rose-500/20 dark:text-rose-200"
              >
                <X className="h-4 w-4" />
                <span>Batalkan</span>
              </motion.button>
            ) : (
              <motion.button
                type="submit"
                disabled={!queryInput.trim()}
                whileHover={queryInput.trim() ? { scale: 1.02 } : undefined}
                whileTap={queryInput.trim() ? { scale: 0.96 } : undefined}
                transition={SPRING_SNAPPY}
                className="cta-shimmer inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 text-sm font-semibold text-white transition-opacity disabled:cursor-not-allowed disabled:opacity-45 dark:from-indigo-500 dark:to-violet-500"
              >
                <Sparkles className="h-4 w-4" />
                <span>Eksplorasi</span>
              </motion.button>
            )}
          </div>

          {/* Compact Controls Row: Depth, Language, Focus Dimensions */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-xs">
            <div className="flex flex-wrap items-center gap-1.5">
              {/* Depth Toggle */}
              <div
                role="group"
                aria-label="Kedalaman eksplorasi"
                className="inline-flex rounded-xl bg-white p-0.5 dark:bg-zinc-950"
              >
                <button
                  type="button"
                  onClick={() => setDepth('standard')}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                    depth === 'standard'
                      ? 'bg-zinc-950 text-white dark:bg-indigo-500'
                      : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-100'
                  }`}
                >
                  Standar
                </button>
                <button
                  type="button"
                  onClick={() => setDepth('comprehensive')}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                    depth === 'comprehensive'
                      ? 'bg-zinc-950 text-white dark:bg-indigo-500'
                      : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-100'
                  }`}
                >
                  Komprehensif
                </button>
              </div>

              {/* Language Toggle */}
              <div
                role="group"
                aria-label="Bahasa hasil eksplorasi"
                className="inline-flex rounded-xl bg-white p-0.5 dark:bg-zinc-950"
              >
                <button
                  type="button"
                  onClick={() => setLanguage('id')}
                  className={`rounded-lg px-2 py-1 text-xs font-semibold transition-colors ${
                    language === 'id'
                      ? 'bg-zinc-950 text-white dark:bg-indigo-500'
                      : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-100'
                  }`}
                >
                  ID
                </button>
                <button
                  type="button"
                  onClick={() => setLanguage('en')}
                  className={`rounded-lg px-2 py-1 text-xs font-semibold transition-colors ${
                    language === 'en'
                      ? 'bg-zinc-950 text-white dark:bg-indigo-500'
                      : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-100'
                  }`}
                >
                  EN
                </button>
              </div>

              {/* Optional Focus Dimension Picker Toggle */}
              <button
                type="button"
                onClick={() => setShowFocusPicker((prev) => !prev)}
                aria-expanded={showFocusPicker}
                className={`inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                  focusDimensions.length > 0 || showFocusPicker
                    ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-200'
                    : 'bg-white text-zinc-600 hover:text-zinc-950 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:text-zinc-50'
                }`}
              >
                <Layers className="h-3.5 w-3.5" />
                <span>
                  {focusDimensions.length > 0
                    ? `Fokus Dimensi (${focusDimensions.length})`
                    : 'Fokus Dimensi'}
                </span>
              </button>
            </div>

            {!apiBankSummary.hasUsableKey && (
              <button
                type="button"
                onClick={onOpenApiBank}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-100/90 px-2.5 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-200/80 dark:bg-amber-500/20 dark:text-amber-200"
              >
                <KeyRound className="h-3.5 w-3.5" />
                <span>Atur API Key</span>
              </button>
            )}
          </div>

          {/* Expandable Focus Dimension Selector */}
          <AnimatePresence>
            {showFocusPicker && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.2, ease: EASE_PREMIUM }}
                className="overflow-hidden"
              >
                <div className="rounded-2xl bg-white/85 p-3 dark:bg-zinc-950/80">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-zinc-600 dark:text-zinc-300">
                      Opsional — pilih dimensi yang ingin diperdalam lebih banyak:
                    </span>
                    {focusDimensions.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setFocusDimensions([])}
                        className="text-[11px] font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                      >
                        Reset (Semua Dimensi)
                      </button>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {EXPLORE_DIMENSIONS.map((dim) => {
                      const active = focusDimensions.includes(dim.id);
                      return (
                        <button
                          key={dim.id}
                          type="button"
                          onClick={() => toggleFocusDimension(dim.id)}
                          aria-pressed={active}
                          className={`inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium transition-colors ${
                            active
                              ? 'bg-indigo-600 text-white dark:bg-indigo-500'
                              : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200/80 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800'
                          }`}
                        >
                          {active && <Check className="h-3 w-3" />}
                          <span>{dim.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Example Topic Chips when idle and no result yet */}
          {!result && !isExploring && (
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                Coba eksplorasi:
              </span>
              {EXPLORE_EXAMPLE_QUERIES.map((example) => (
                <button
                  key={example}
                  type="button"
                  onClick={() => {
                    setQueryInput(example);
                    if (apiBankSummary.hasUsableKey) {
                      void runExploration({ targetQuery: example, replaceTrail: true });
                    }
                  }}
                  className="rounded-xl bg-white px-2.5 py-1 text-xs font-medium text-zinc-600 transition-colors hover:bg-indigo-50 hover:text-indigo-700 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:bg-indigo-500/15 dark:hover:text-indigo-300"
                >
                  {example}
                </button>
              ))}
            </div>
          )}
        </form>
      </SpotlightSurface>

      {/* Inline Error Banner */}
      <AnimatePresence>
        {localError && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            role="alert"
            className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50/90 px-4 py-3 text-xs text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200"
          >
            <span className="font-medium">{localError}</span>
            <div className="flex items-center gap-2">
              {!apiBankSummary.hasUsableKey && (
                <button
                  type="button"
                  onClick={onOpenApiBank}
                  className="rounded-lg bg-rose-600 px-2.5 py-1 font-semibold text-white hover:bg-rose-700"
                >
                  Buka Bank API Key
                </button>
              )}
              <button
                type="button"
                onClick={() => setLocalError(null)}
                aria-label="Tutup pesan error"
                className="rounded-lg p-1 hover:bg-rose-200/60 dark:hover:bg-rose-500/20"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Loading State */}
      <AnimatePresence mode="wait">
        {isExploring && (
          <motion.div
            key="explore-loading"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="surface-card mb-6 flex flex-col items-center px-6 py-12 text-center"
          >
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 3.2, repeat: Infinity, ease: 'linear' }}
              className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white"
            >
              <Compass className="h-7 w-7" />
            </motion.div>
            <h2 className="mt-4 font-display text-lg font-bold text-zinc-950 dark:text-zinc-50">
              Memetakan &ldquo;{queryInput.trim()}&rdquo; lintas 6 Dimensi...
            </h2>
            <p className="mt-1.5 max-w-md text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
              Menyusun sub-topik, pemantik rasa ingin tahu, pertanyaan dasar hingga kritis,
              paradoks, analogi, studi kasus, dan tantangan belajar aktif.
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Exploration Results */}
      {!isExploring && result && (
        <div className="space-y-5">
          {/* Drill-down Breadcrumb Trail */}
          {trail.length > 1 && (
            <nav
              aria-label="Jejak eksplorasi"
              className="flex flex-wrap items-center gap-1 text-xs text-zinc-500 dark:text-zinc-400"
            >
              <span className="font-semibold text-zinc-700 dark:text-zinc-300">Jejak:</span>
              {trail.map((crumb, idx) => {
                const isLast = idx === trail.length - 1;
                return (
                  <span key={`${crumb}-${idx}`} className="inline-flex items-center gap-1">
                    {idx > 0 && <ChevronRight className="h-3 w-3 opacity-60" />}
                    {isLast ? (
                      <span className="rounded-lg bg-indigo-50 px-2 py-0.5 font-semibold text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
                        {crumb}
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleDrillDown(crumb)}
                        className="rounded-lg px-2 py-0.5 hover:bg-zinc-100 hover:text-zinc-900 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                      >
                        {crumb}
                      </button>
                    )}
                  </span>
                );
              })}
            </nav>
          )}

          {/* Overview Hero Summary */}
          <div className="surface-card p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-display text-lg font-bold text-zinc-950 sm:text-xl dark:text-zinc-50">
                    {result.query}
                  </h2>
                  <span className="rounded-full bg-zinc-200/75 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                    {result.sections.length} kategori · {totalItemsCount} topik siap kuis
                  </span>
                </div>
                {result.overview && (
                  <p className="mt-2 text-xs leading-relaxed text-zinc-600 sm:text-sm dark:text-zinc-300">
                    {result.overview}
                  </p>
                )}
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.95 }}
                  transition={SPRING_SNAPPY}
                  onClick={() => onSelectTopic(result.query)}
                  className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-zinc-950 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-indigo-600 dark:bg-indigo-500 dark:hover:bg-indigo-400 ${focusRing}`}
                >
                  <span>Pakai Topik Utama</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </motion.button>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.95 }}
                  transition={SPRING_SNAPPY}
                  onClick={handleRegenerateVariation}
                  title="Hasilkan sudut pandang dan daftar eksplorasi baru tanpa duplikasi"
                  className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-white px-3 py-1.5 text-xs font-semibold text-zinc-700 transition-colors hover:bg-zinc-200/80 hover:text-zinc-950 dark:bg-zinc-950 dark:text-zinc-200 dark:hover:bg-zinc-800 ${focusRing}`}
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Variasi Baru</span>
                </motion.button>
              </div>
            </div>
          </div>

          {/* Sticky Filter & Search Bar */}
          <div className="space-y-3 rounded-2xl bg-[var(--bg-surface)] p-3 sm:p-4">
            {/* 6 Dimension Filter Tabs */}
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setActiveDimension('all');
                  setActiveLensTag('all');
                }}
                aria-pressed={activeDimension === 'all'}
                className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                  activeDimension === 'all'
                    ? 'bg-zinc-950 text-white dark:bg-indigo-500'
                    : 'bg-white text-zinc-700 hover:bg-zinc-200/80 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-800'
                } ${focusRing}`}
              >
                <span>Semua Dimensi</span>
                <span className="font-mono text-[11px] opacity-80">{totalItemsCount}</span>
              </button>

              {EXPLORE_DIMENSIONS.map((dim) => {
                const count = dimensionCounts[dim.id] ?? 0;
                if (count === 0) return null;
                const active = activeDimension === dim.id;
                return (
                  <button
                    key={dim.id}
                    type="button"
                    onClick={() => {
                      setActiveDimension(dim.id);
                      setActiveLensTag('all');
                    }}
                    aria-pressed={active}
                    className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                      active
                        ? 'bg-zinc-950 text-white dark:bg-indigo-500'
                        : 'bg-white text-zinc-700 hover:bg-zinc-200/80 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-800'
                    } ${focusRing}`}
                  >
                    <span>{dim.shortLabel}</span>
                    <span className="font-mono text-[11px] opacity-75">{count}</span>
                  </button>
                );
              })}
            </div>

            {/* Dynamic Lens Tags + Level + Quick Search */}
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
                <input
                  type="text"
                  value={filterSearch}
                  onChange={(e) => setFilterSearch(e.target.value)}
                  placeholder="Cari di dalam hasil eksplorasi..."
                  aria-label="Cari di dalam hasil eksplorasi"
                  className="h-9 w-full rounded-xl bg-white pl-8 pr-8 text-xs text-zinc-950 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 dark:bg-zinc-950 dark:text-zinc-100"
                />
                {filterSearch && (
                  <button
                    type="button"
                    onClick={() => setFilterSearch('')}
                    aria-label="Hapus filter pencarian"
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-0.5 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-1">
                {(
                  [
                    ['all', 'Semua Level'],
                    ['basic', 'Dasar'],
                    ['intermediate', 'Menengah'],
                    ['advanced', 'Lanjut'],
                  ] as const
                ).map(([lvl, label]) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setActiveLevel(lvl)}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                      activeLevel === lvl
                        ? 'bg-indigo-600 text-white dark:bg-indigo-500'
                        : 'bg-white text-zinc-600 hover:text-zinc-950 dark:bg-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-100'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {availableLensTags.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 border-t border-zinc-200/70 pt-2.5 dark:border-zinc-800/80">
                <span className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">
                  Lensa:
                </span>
                <button
                  type="button"
                  onClick={() => setActiveLensTag('all')}
                  className={`rounded-lg px-2 py-0.5 text-[11px] font-medium transition-colors ${
                    activeLensTag === 'all'
                      ? 'bg-zinc-950 text-white dark:bg-zinc-100 dark:text-zinc-950'
                      : 'bg-white text-zinc-600 hover:bg-zinc-200/70 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-800'
                  }`}
                >
                  Semua
                </button>
                {availableLensTags.slice(0, 14).map(({ tag, count }) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => setActiveLensTag((prev) => (prev === tag ? 'all' : tag))}
                    className={`rounded-lg px-2 py-0.5 text-[11px] font-medium transition-colors ${
                      activeLensTag === tag
                        ? 'bg-indigo-600 text-white dark:bg-indigo-500'
                        : 'bg-white text-zinc-600 hover:bg-zinc-200/70 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-800'
                    }`}
                  >
                    {tag} <span className="opacity-65">({count})</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Filtered Sections List */}
          {filteredSections.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-zinc-200 p-10 text-center dark:border-zinc-800">
              <p className="text-sm text-zinc-600 dark:text-zinc-400">
                Tidak ada item yang cocok dengan filter saat ini.
              </p>
              <button
                type="button"
                onClick={() => {
                  setActiveDimension('all');
                  setActiveLensTag('all');
                  setActiveLevel('all');
                  setFilterSearch('');
                }}
                className="mt-3 inline-flex rounded-xl bg-[var(--bg-surface)] px-4 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-200/80 dark:text-zinc-200 dark:hover:bg-zinc-800"
              >
                Reset Filter
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredSections.map(({ section, items }) => (
                <ExploreSectionCard
                  key={section.id}
                  section={section}
                  items={items}
                  selectedItemIds={selectedIdSet}
                  copiedKey={copiedKey}
                  onCopyText={handleCopyText}
                  onUseAsQuizTopic={(quizTopic) => onSelectTopic(quizTopic)}
                  onToggleSelectItem={handleToggleSelectItem}
                  onDrillDown={handleDrillDown}
                />
              ))}
            </div>
          )}

          {/* On-Demand Aspect Expansion Panel */}
          {remainingExpandableAspects.length > 0 && (
            <div className="surface-card p-4 sm:p-5">
              <div className="mb-3">
                <h3 className="font-display text-sm font-bold text-zinc-950 dark:text-zinc-50">
                  Perluas Aspek Eksplorasi Lainnya
                </h3>
                <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                  Klik salah satu aspek berikut untuk menambahkan sudut pandang baru langsung ke
                  peta eksplorasi ini tanpa mengulang dari awal.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {remainingExpandableAspects.map((aspect) => {
                  const isLoadingThis = expandingAspectId === aspect.id;
                  const dim = getExploreDimensionMeta(aspect.dimensionId);
                  return (
                    <motion.button
                      key={aspect.id}
                      type="button"
                      disabled={Boolean(expandingAspectId)}
                      whileHover={!expandingAspectId ? { scale: 1.02 } : undefined}
                      whileTap={!expandingAspectId ? { scale: 0.96 } : undefined}
                      transition={SPRING_SNAPPY}
                      onClick={() => void handleExpandAspect(aspect.id)}
                      title={`${dim.label}: ${aspect.description}`}
                      className={`inline-flex items-center gap-1.5 rounded-xl border border-zinc-200/80 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 transition-colors hover:border-indigo-400 hover:bg-indigo-50/70 hover:text-indigo-700 disabled:opacity-50 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-200 dark:hover:border-indigo-500/60 dark:hover:bg-indigo-500/15 dark:hover:text-indigo-200 ${focusRing}`}
                    >
                      {isLoadingThis ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin text-indigo-600 dark:text-indigo-400" />
                      ) : (
                        <Plus className="h-3.5 w-3.5 text-indigo-500" />
                      )}
                      <span>{aspect.label}</span>
                    </motion.button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Multi-Select Floating Dock */}
      <AnimatePresence>
        {selectedRecords.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 24 }}
            transition={SPRING_BOUNCY}
            className="pointer-events-none fixed inset-x-0 bottom-4 z-30 flex justify-center px-4"
          >
            <div className="pointer-events-auto flex items-center gap-2 rounded-2xl border border-zinc-200 bg-white/95 p-2 shadow-lg backdrop-blur-xl dark:border-zinc-800 dark:bg-zinc-900/95">
              <span className="px-2 text-xs font-semibold text-zinc-700 dark:text-zinc-200">
                {selectedRecords.length} item dipilih
              </span>
              <button
                type="button"
                onClick={handleApplySelectedToIntake}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:opacity-95"
              >
                <span>Bawa ke Materi</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setSelectedMap({})}
                aria-label="Bersihkan item terpilih"
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-zinc-100 text-zinc-600 hover:bg-zinc-200/80 dark:bg-zinc-800 dark:text-zinc-300"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.section>
  );
}
