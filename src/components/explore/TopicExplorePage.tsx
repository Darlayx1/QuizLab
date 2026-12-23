import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  ChevronDown,
  ChevronRight,
  ChevronsDownUp,
  ChevronsUpDown,
  Compass,
  Copy,
  Cpu,
  History,
  KeyRound,
  Layers,
  Loader2,
  Map as MapIcon,
  Plus,
  RefreshCw,
  Search,
  SlidersHorizontal,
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
import { getEffortLabel, getModelLabel } from '../../constants/models';
import {
  COLLAPSE_VARIANTS,
  SPRING_BOUNCY,
  SPRING_MICRO,
  SPRING_SNAPPY,
  STAGGER_FAST,
  STAGGER_ITEM,
  SUBVIEW_SLIDE_VARIANTS,
} from '../../constants/motion';
import { useDeviceProfile } from '../../hooks/useDeviceProfile';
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
import { AnimatedCheckSvg } from '../ui/AnimatedIcons';
import { RollingNumber } from '../ui/AnimatedNumber';
import { SegmentedControl } from '../ui/SegmentedControl';
import { SpotlightSurface } from '../ui/SpotlightSurface';
import { SwipeableSheet } from '../ui/SwipeableSheet';
import { ToastBanner, type ToastTone } from '../ui/ToastBanner';
import { ExploreAiEnginePanel } from './ExploreAiEnginePanel';
import { ExploreLoadingView } from './ExploreLoadingView';
import {
  DIMENSION_ICON_MAP,
  DIMENSION_TONE_STYLES,
  ExploreSectionCard,
} from './ExploreSectionCard';

interface TopicExplorePageProps {
  initialQuery?: string;
  config: QuizConfig;
  onConfigChange?: (patch: Partial<QuizConfig>) => void;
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

const DEPTH_OPTIONS = [
  { value: 'standard' as const, label: 'Standar' },
  { value: 'comprehensive' as const, label: 'Komprehensif' },
];

const LANG_OPTIONS = [
  { value: 'id' as const, label: 'ID' },
  { value: 'en' as const, label: 'EN' },
];

const LEVEL_FILTER_OPTIONS = [
  { value: 'all' as const, label: 'Semua' },
  { value: 'basic' as const, label: 'Dasar' },
  { value: 'intermediate' as const, label: 'Menengah' },
  { value: 'advanced' as const, label: 'Lanjut' },
];

function buildInitialExpandedMap(res: ExploreResult | null): Record<string, boolean> {
  if (!res) return {};
  const map: Record<string, boolean> = {};
  for (const sec of res.sections) {
    map[sec.id] = true;
  }
  return map;
}

export function TopicExplorePage({
  initialQuery = '',
  config,
  onConfigChange,
  apiBankSummary,
  apiKeyExecutor,
  onOpenApiBank,
  onSelectTopic,
  onBack,
  onExploreError,
}: TopicExplorePageProps) {
  const device = useDeviceProfile();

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

  // Composer sub-panels (mutually exclusive for visual calm)
  const [activeComposerPanel, setActiveComposerPanel] = useState<'none' | 'engine' | 'focus'>(
    'none'
  );

  // Loading & feedback state
  const [isExploring, setIsExploring] = useState(false);
  const [expandingAspectId, setExpandingAspectId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; tone: ToastTone } | null>(null);

  // Result browsing & filtering state
  const [activeDimension, setActiveDimension] = useState<'all' | ExploreDimensionId>('all');
  const [activeLensTag, setActiveLensTag] = useState<string>('all');
  const [activeLevel, setActiveLevel] = useState<'all' | ExploreItemLevel>('all');
  const [filterSearch, setFilterSearch] = useState('');
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>(() =>
    buildInitialExpandedMap(result)
  );
  const [highlightedSectionId, setHighlightedSectionId] = useState<string | null>(null);
  const [showFloatingDock, setShowFloatingDock] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  // Drill-down breadcrumb trail
  const [trail, setTrail] = useState<string[]>(() => (result ? [result.query] : []));

  // Multi-select collection
  const [selectedMap, setSelectedMap] = useState<Record<string, SelectedItemRecord>>({});

  // Sheets (History & Mobile/Tablet Map+Expand)
  const [historySheetOpen, setHistorySheetOpen] = useState(false);
  const [mapSheetOpen, setMapSheetOpen] = useState(false);

  // Clipboard feedback
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const filterSearchRef = useRef<HTMLInputElement | null>(null);
  const lastScrollYRef = useRef<number>(0);
  const copyTimerRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const highlightTimerRef = useRef<number | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const showToast = useCallback((message: string, tone: ToastTone = 'info', durationMs = 3400) => {
    setToast({ message, tone });
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, durationMs);
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return () => {
      abortRef.current?.abort();
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
      if (highlightTimerRef.current !== null) window.clearTimeout(highlightTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      const delta = y - lastScrollYRef.current;
      lastScrollYRef.current = y;

      if (y <= 320) {
        setShowFloatingDock(false);
      } else if (delta > 10) {
        // Scrolling down to read: hide floating dock so cards stay 100% unobstructed
        setShowFloatingDock(false);
      } else if (delta < -10) {
        // Scrolling up: reveal quick-action dock
        setShowFloatingDock(true);
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Keyboard shortcuts: Escape closes panels/sheets or exits; '/' focuses quick result search
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable);

      if (e.key === '/' && !isTyping && result && !isExploring) {
        e.preventDefault();
        setMobileFiltersOpen(true);
        window.requestAnimationFrame(() => filterSearchRef.current?.focus());
        return;
      }

      if (e.key === 'Escape' && !isExploring) {
        if (historySheetOpen) {
          e.preventDefault();
          setHistorySheetOpen(false);
        } else if (mapSheetOpen) {
          e.preventDefault();
          setMapSheetOpen(false);
        } else if (activeComposerPanel !== 'none') {
          e.preventDefault();
          setActiveComposerPanel('none');
        } else {
          e.preventDefault();
          onBack();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onBack, isExploring, historySheetOpen, mapSheetOpen, activeComposerPanel, result]);

  const handleCopyText = useCallback(
    async (key: string, text: string, successLabel?: string) => {
      const ok = await copyTextToClipboard(text);
      if (!ok) {
        showToast('Gagal menyalin ke clipboard.', 'error');
        return;
      }
      setCopiedKey(key);
      if (successLabel) {
        showToast(successLabel, 'success', 2400);
      }
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopiedKey(null);
      }, 2000);
    },
    [showToast]
  );

  const runExploration = useCallback(
    async (options: {
      targetQuery: string;
      excludeTitles?: string[];
      pushToTrail?: boolean;
      replaceTrail?: boolean;
      isVariation?: boolean;
    }) => {
      const trimmed = options.targetQuery.trim();
      if (!trimmed) return;

      if (!apiBankSummary.hasUsableKey) {
        showToast(
          'Tambahkan atau aktifkan Gemini API Key di Bank API Key untuk memulai eksplorasi.',
          'error',
          4800
        );
        setActiveComposerPanel('engine');
        return;
      }

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setToast(null);
      setActiveComposerPanel('none');
      setHistorySheetOpen(false);
      setMapSheetOpen(false);
      setIsExploring(true);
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
        setExpandedSections(buildInitialExpandedMap(explored));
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

        if (options.isVariation) {
          showToast('Variasi sudut pandang baru selesai dipetakan.', 'success', 2800);
        }
      } catch (err) {
        if (controller.signal.aborted) return;
        const msg =
          err instanceof Error
            ? err.message
            : 'Gagal mengeksplorasi topik. Silakan coba lagi.';
        showToast(msg, 'error', 5200);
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
      showToast,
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
      isVariation: true,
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
        showToast('Tambahkan atau aktifkan Gemini API Key di Bank API Key terlebih dahulu.', 'error');
        setActiveComposerPanel('engine');
        return;
      }

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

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
        setExpandedSections((prev) => ({ ...prev, [newSection.id]: true }));
        setHistoryEntries(saveExploreResultToHistory(updated));
        setActiveDimension('all');
        setActiveLensTag('all');
        setMapSheetOpen(false);
        showToast(`Aspek "${newSection.title}" ditambahkan ke peta eksplorasi.`, 'success', 3200);

        window.requestAnimationFrame(() => {
          const el = document.getElementById(`explore-section-${newSection.id}`);
          if (el) {
            el.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
            setHighlightedSectionId(newSection.id);
            if (highlightTimerRef.current !== null) {
              window.clearTimeout(highlightTimerRef.current);
            }
            highlightTimerRef.current = window.setTimeout(() => {
              setHighlightedSectionId(null);
            }, 1800);
          }
        });
      } catch (err) {
        if (controller.signal.aborted) return;
        const msg =
          err instanceof Error
            ? err.message
            : 'Gagal menambahkan aspek eksplorasi tambahan.';
        showToast(msg, 'error', 4800);
      } finally {
        if (!controller.signal.aborted) {
          setExpandingAspectId(null);
        }
      }
    },
    [
      result,
      isExploring,
      expandingAspectId,
      apiBankSummary.hasUsableKey,
      config,
      apiKeyExecutor,
      showToast,
    ]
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

  const scrollToSection = useCallback((sectionId: string) => {
    setActiveDimension('all');
    setActiveLensTag('all');
    setActiveLevel('all');
    setFilterSearch('');
    setExpandedSections((prev) => ({ ...prev, [sectionId]: true }));
    setMapSheetOpen(false);

    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        const el = document.getElementById(`explore-section-${sectionId}`);
        if (el) {
          el.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
          el.focus?.({ preventScroll: true });
          setHighlightedSectionId(sectionId);
          if (highlightTimerRef.current !== null) {
            window.clearTimeout(highlightTimerRef.current);
          }
          highlightTimerRef.current = window.setTimeout(() => {
            setHighlightedSectionId(null);
          }, 1800);
        }
      });
    });
  }, []);

  // Derived stats & filters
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

  const activeDimensionsRepresented = useMemo(
    () => EXPLORE_DIMENSIONS.filter((d) => (dimensionCounts[d.id] ?? 0) > 0).length,
    [dimensionCounts]
  );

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

  const allVisibleExpanded =
    filteredSections.length > 0 &&
    filteredSections.every(({ section }) => expandedSections[section.id] !== false);

  const toggleAllVisibleSections = () => {
    const nextState = !allVisibleExpanded;
    setExpandedSections((prev) => {
      const updated = { ...prev };
      for (const { section } of filteredSections) {
        updated[section.id] = nextState;
      }
      return updated;
    });
  };

  const remainingExpandableAspects = useMemo(() => {
    if (!result) return [];
    const usedIds = new Set(result.sections.map((s) => s.aspectId));
    return EXPLORE_ASPECTS.filter((aspect) => !usedIds.has(aspect.id));
  }, [result]);

  const bankDotTone =
    apiBankSummary.statusTone === 'ready'
      ? 'bg-emerald-500 dark:bg-emerald-400'
      : apiBankSummary.statusTone === 'locked'
        ? 'bg-indigo-500 dark:bg-indigo-400'
        : 'bg-amber-500 animate-pulse dark:bg-amber-400';

  const focusRing =
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-1 dark:focus-visible:ring-offset-zinc-900';

  const sheetMode = device.layoutMode === 'tablet-portrait' ? 'drawer' : 'sheet';
  const sheetPanelClass =
    sheetMode === 'drawer'
      ? 'ml-auto flex h-full w-full max-w-md flex-col bg-white p-5 dark:bg-zinc-950'
      : 'flex max-h-[84dvh] w-full flex-col rounded-t-3xl bg-white px-4 pb-safe pt-2 dark:bg-zinc-950';

  const renderSectionMapAndExpandContent = (compact: boolean) => {
    if (!result) return null;
    return (
      <div className={compact ? 'space-y-4' : 'space-y-4'}>
        {/* Quick Jump Category Map */}
        <div className={compact ? '' : 'surface-card p-4'}>
          <div className="mb-2.5 flex items-center justify-between gap-2">
            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Peta Kategori ({result.sections.length})
            </h3>
            <span className="font-mono text-[10px] font-semibold text-zinc-400 dark:text-zinc-500">
              Lompat cepat
            </span>
          </div>
          <div className="max-h-[34dvh] space-y-1 overflow-y-auto pr-0.5">
            {result.sections.map((sec) => {
              const dim = getExploreDimensionMeta(sec.dimensionId);
              const tone = DIMENSION_TONE_STYLES[dim.accentTone];
              const isHighlighted = highlightedSectionId === sec.id;
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => scrollToSection(sec.id)}
                  className={`flex min-h-[34px] w-full items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 text-left text-xs transition-colors ${
                    isHighlighted
                      ? 'bg-indigo-50 font-semibold text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-200'
                      : 'text-zinc-700 hover:bg-[var(--bg-inner)] hover:text-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-900 dark:hover:text-zinc-50'
                  } ${focusRing}`}
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <span
                      aria-hidden="true"
                      className={`h-2 w-2 shrink-0 rounded-full ${tone.dot}`}
                    />
                    <span className="truncate">{sec.title}</span>
                  </span>
                  <span className="shrink-0 rounded-md bg-zinc-200/70 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                    {sec.items.length}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Multi-Select Pod (Sidebar Desktop) */}
        {!compact && selectedRecords.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="surface-card space-y-3 p-4 ring-1 ring-indigo-500/35 dark:ring-indigo-400/35"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-zinc-950 dark:text-zinc-50">
                Pilihan Gabungan ({selectedRecords.length})
              </span>
              <button
                type="button"
                onClick={() => setSelectedMap({})}
                className="text-[11px] font-semibold text-zinc-500 hover:text-rose-600 dark:text-zinc-400 dark:hover:text-rose-400"
              >
                Bersihkan
              </button>
            </div>
            <p className="text-[11px] leading-relaxed text-zinc-500 dark:text-zinc-400">
              Topik utama &amp; item pilihan akan disusun otomatis ke halaman Materi.
            </p>
            <motion.button
              type="button"
              whileTap={{ scale: 0.96 }}
              transition={SPRING_SNAPPY}
              onClick={handleApplySelectedToIntake}
              className="cta-shimmer flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-3.5 py-2 text-xs font-semibold text-white dark:from-indigo-500 dark:to-violet-500"
            >
              <span>Bawa ke Materi ({selectedRecords.length})</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </motion.button>
          </motion.div>
        )}

        {/* On-Demand Expand Aspects Pod */}
        {remainingExpandableAspects.length > 0 && (
          <div className={compact ? 'border-t border-zinc-200/75 pt-4 dark:border-zinc-800/80' : 'surface-card p-4'}>
            <div className="mb-2.5">
              <h3 className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                Perluas Aspek ({remainingExpandableAspects.length})
              </h3>
              <p className="mt-0.5 text-[11px] leading-relaxed text-zinc-500 dark:text-zinc-400">
                Tambah sudut pandang baru langsung ke peta tanpa mengulang dari awal.
              </p>
            </div>
            <div className="flex max-h-[30dvh] flex-wrap gap-1.5 overflow-y-auto pr-0.5">
              {remainingExpandableAspects.map((aspect) => {
                const isLoadingThis = expandingAspectId === aspect.id;
                const dim = getExploreDimensionMeta(aspect.dimensionId);
                return (
                  <motion.button
                    key={aspect.id}
                    type="button"
                    disabled={Boolean(expandingAspectId)}
                    whileTap={!expandingAspectId ? { scale: 0.95 } : undefined}
                    transition={SPRING_MICRO}
                    onClick={() => void handleExpandAspect(aspect.id)}
                    title={`${dim.label}: ${aspect.description}`}
                    className={`inline-flex min-h-[32px] items-center gap-1.5 rounded-xl bg-[var(--bg-inner)] px-2.5 py-1 text-left text-[11px] font-medium text-zinc-700 transition-colors hover:bg-indigo-50 hover:text-indigo-700 disabled:opacity-50 dark:bg-zinc-950 dark:text-zinc-200 dark:hover:bg-indigo-500/15 dark:hover:text-indigo-200 ${focusRing}`}
                  >
                    {isLoadingThis ? (
                      <Loader2 className="h-3 w-3 shrink-0 animate-spin text-indigo-600 dark:text-indigo-400" />
                    ) : (
                      <Plus className="h-3 w-3 shrink-0 text-indigo-500" />
                    )}
                    <span>{aspect.label}</span>
                  </motion.button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <motion.section
      key="view-topic-explore"
      variants={SUBVIEW_SLIDE_VARIANTS}
      initial="initial"
      animate="animate"
      exit="exit"
      className="mx-auto w-full max-w-6xl overflow-x-clip px-4 pb-28 pt-4 sm:px-6 sm:pt-6 lg:pb-16"
    >
      {/* 1. Compact Top Navigation & Utility Bar */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 sm:mb-5">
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
          {result && !isExploring && (
            <motion.button
              type="button"
              whileTap={{ scale: 0.95 }}
              transition={SPRING_SNAPPY}
              onClick={() =>
                handleCopyText(
                  'copy-all',
                  activeDimension === 'all'
                    ? formatFullExploreResultForCopy(result)
                    : formatExploreDimensionForCopy(result, activeDimension),
                  activeDimension === 'all'
                    ? 'Seluruh peta eksplorasi tersalin'
                    : `Dimensi ${getExploreDimensionMeta(activeDimension).shortLabel} tersalin`
                )
              }
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                copiedKey === 'copy-all'
                  ? 'bg-emerald-100/90 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200'
                  : 'surface-control text-zinc-700 hover:bg-zinc-200/80 dark:text-zinc-200 dark:hover:bg-zinc-800'
              } ${focusRing}`}
            >
              {copiedKey === 'copy-all' ? (
                <>
                  <AnimatedCheckSvg className="h-3.5 w-3.5" strokeWidth={2.6} />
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
              onClick={() => setHistorySheetOpen(true)}
              aria-label={`Buka riwayat eksplorasi (${historyEntries.length})`}
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors surface-control text-zinc-700 hover:bg-zinc-200/80 dark:text-zinc-200 dark:hover:bg-zinc-800 ${focusRing}`}
            >
              <History className="h-3.5 w-3.5" />
              <span>Riwayat</span>
              <span className="rounded-md bg-zinc-200/80 px-1.5 py-0.5 font-mono text-[10px] text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                {historyEntries.length}
              </span>
            </motion.button>
          )}
        </div>
      </div>

      {/* 2. Clean Editorial Title */}
      <div className="mb-5 flex items-start gap-3 sm:mb-6">
        <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white sm:h-11 sm:w-11">
          <Compass className="h-5 w-5" />
        </div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-display text-2xl font-extrabold tracking-tight text-zinc-950 sm:text-[28px] dark:text-zinc-50">
              Eksplorasi Topik
            </h1>
            <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
              6 Dimensi · {EXPLORE_ASPECTS.length} Aspek
            </span>
          </div>
          <p className="mt-1 max-w-2xl text-xs leading-relaxed text-zinc-500 sm:text-sm dark:text-zinc-400">
            Petakan topik apa saja secara komprehensif—mulai dari sub-topik, pemantik, pertanyaan
            bertingkat, paradoks, hingga eksperimen mini. Setiap item siap dijadikan topik kuis
            atau disalin.
          </p>
        </div>
      </div>

      {/* Toast Feedback */}
      <ToastBanner
        message={toast?.message ?? null}
        tone={toast?.tone ?? 'info'}
        onDismiss={() => setToast(null)}
      />

      {/* 3. Unified Studio Exploration Composer */}
      <SpotlightSurface className="surface-card focus-aura relative mb-6 p-3.5 sm:p-4">
        <form onSubmit={handleSubmitExplore} className="relative z-10">
          {/* Primary Input Row */}
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
              <input
                id="explore-topic-input"
                type="text"
                value={queryInput}
                onChange={(e) => setQueryInput(e.target.value)}
                disabled={isExploring}
                placeholder="Ketik topik yang ingin dieksplorasi (mis. Termodinamika, Memori Manusia, Inflasi)..."
                aria-label="Topik untuk dieksplorasi"
                className="h-12 w-full rounded-2xl bg-[var(--bg-inner)] pl-10 pr-10 text-sm font-medium text-zinc-950 placeholder:font-normal placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 disabled:opacity-60 sm:text-[15px] dark:bg-zinc-950 dark:text-zinc-50 dark:placeholder:text-zinc-500"
              />
              {queryInput && !isExploring && (
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.08, rotate: 90 }}
                  whileTap={{ scale: 0.9 }}
                  transition={SPRING_SNAPPY}
                  onClick={() => setQueryInput('')}
                  aria-label="Bersihkan input eksplorasi"
                  className="absolute right-2.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
                >
                  <X className="h-3.5 w-3.5" />
                </motion.button>
              )}
            </div>

            {isExploring ? (
              <motion.button
                type="button"
                whileTap={{ scale: 0.95 }}
                transition={SPRING_SNAPPY}
                onClick={handleCancelExploration}
                className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-2xl bg-rose-100 px-5 text-sm font-semibold text-rose-700 transition-colors hover:bg-rose-200/80 dark:bg-rose-500/20 dark:text-rose-200"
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
                className="cta-shimmer inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-indigo-600 to-violet-600 px-6 text-sm font-semibold text-white transition-opacity disabled:cursor-not-allowed disabled:opacity-40 dark:from-indigo-500 dark:to-violet-500"
              >
                <Sparkles className="h-4 w-4" />
                <span>Eksplorasi</span>
              </motion.button>
            )}
          </div>

          {/* Sleek Single-Row Controls Footer */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 pt-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <SegmentedControl
                options={DEPTH_OPTIONS}
                value={depth}
                onChange={setDepth}
                layoutId="explore-depth-pill"
                size="sm"
                ariaLabel="Kedalaman eksplorasi"
              />

              <SegmentedControl
                options={LANG_OPTIONS}
                value={language}
                onChange={setLanguage}
                layoutId="explore-lang-pill"
                size="sm"
                ariaLabel="Bahasa hasil eksplorasi"
              />

              {/* AI Model & Effort Trigger Chip */}
              <motion.button
                type="button"
                whileTap={{ scale: 0.96 }}
                transition={SPRING_MICRO}
                onClick={() =>
                  setActiveComposerPanel((prev) => (prev === 'engine' ? 'none' : 'engine'))
                }
                aria-expanded={activeComposerPanel === 'engine'}
                aria-controls="explore-ai-engine-panel"
                data-testid="explore-ai-engine-toggle"
                className={`inline-flex min-h-[38px] items-center gap-2 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                  activeComposerPanel === 'engine'
                    ? 'bg-indigo-600 text-white dark:bg-indigo-500'
                    : 'bg-[var(--bg-inner)] text-zinc-700 hover:bg-zinc-200/75 hover:text-zinc-950 dark:bg-zinc-950 dark:text-zinc-200 dark:hover:bg-zinc-800'
                } ${focusRing}`}
              >
                <span className="relative flex h-4 w-4 items-center justify-center">
                  <Cpu className="h-3.5 w-3.5" />
                  <span
                    aria-hidden="true"
                    className={`absolute -right-0.5 -top-0.5 h-1.5 w-1.5 rounded-full ring-1 ring-white dark:ring-zinc-950 ${bankDotTone}`}
                  />
                </span>
                <span className="max-w-[175px] truncate sm:max-w-none">
                  {getModelLabel(config.model)} · {getEffortLabel(config.effort)}
                </span>
                <ChevronDown
                  className={`h-3.5 w-3.5 opacity-75 transition-transform duration-200 ${
                    activeComposerPanel === 'engine' ? 'rotate-180' : ''
                  }`}
                />
              </motion.button>

              {/* Optional Focus Dimension Trigger */}
              <motion.button
                type="button"
                whileTap={{ scale: 0.96 }}
                transition={SPRING_MICRO}
                onClick={() =>
                  setActiveComposerPanel((prev) => (prev === 'focus' ? 'none' : 'focus'))
                }
                aria-expanded={activeComposerPanel === 'focus'}
                aria-controls="explore-focus-panel"
                className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                  activeComposerPanel === 'focus' || focusDimensions.length > 0
                    ? 'bg-indigo-100/90 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-200'
                    : 'bg-[var(--bg-inner)] text-zinc-600 hover:bg-zinc-200/75 hover:text-zinc-950 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-800'
                } ${focusRing}`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                <span>
                  {focusDimensions.length > 0
                    ? `Fokus (${focusDimensions.length})`
                    : 'Fokus Dimensi'}
                </span>
              </motion.button>
            </div>

            {!apiBankSummary.hasUsableKey && (
              <motion.button
                type="button"
                whileTap={{ scale: 0.95 }}
                onClick={onOpenApiBank}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-amber-100/90 px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-200/80 dark:bg-amber-500/20 dark:text-amber-200"
              >
                <KeyRound className="h-3.5 w-3.5" />
                <span>Atur API Key</span>
              </motion.button>
            )}
          </div>

          {/* Expandable AI Engine Panel (Gemini 4 Helium / Hydrogen & Effort) */}
          <ExploreAiEnginePanel
            open={activeComposerPanel === 'engine'}
            model={config.model}
            effort={config.effort}
            apiBankSummary={apiBankSummary}
            onModelChange={(model) => onConfigChange?.({ model })}
            onEffortChange={(effort) => onConfigChange?.({ effort })}
            onOpenApiBank={onOpenApiBank}
          />

          {/* Expandable Focus Dimension Panel */}
          <AnimatePresence initial={false}>
            {activeComposerPanel === 'focus' && (
              <motion.div
                id="explore-focus-panel"
                variants={COLLAPSE_VARIANTS}
                initial="initial"
                animate="animate"
                exit="exit"
                className="overflow-hidden"
              >
                <div className="mt-3 rounded-2xl bg-[var(--bg-inner)] p-3.5 sm:p-4 dark:bg-zinc-950/90">
                  <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-200">
                      Opsional — beri penekanan ekstra pada dimensi tertentu:
                    </span>
                    {focusDimensions.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setFocusDimensions([])}
                        className="text-[11px] font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                      >
                        Reset (Semua 6 Dimensi)
                      </button>
                    )}
                  </div>
                  <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {EXPLORE_DIMENSIONS.map((dim) => {
                      const active = focusDimensions.includes(dim.id);
                      const DimIcon = DIMENSION_ICON_MAP[dim.id];
                      const tone = DIMENSION_TONE_STYLES[dim.accentTone];
                      return (
                        <button
                          key={dim.id}
                          type="button"
                          onClick={() => toggleFocusDimension(dim.id)}
                          aria-pressed={active}
                          className={`flex items-start gap-2.5 rounded-2xl p-2.5 text-left transition-colors ${
                            active
                              ? 'bg-indigo-50/90 ring-1 ring-indigo-500/45 dark:bg-indigo-500/15 dark:ring-indigo-400/45'
                              : 'bg-[var(--bg-surface)] hover:bg-zinc-200/70 dark:hover:bg-zinc-800/80'
                          } ${focusRing}`}
                        >
                          <span
                            className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-xl ${
                              active ? 'bg-indigo-600 text-white dark:bg-indigo-500' : tone.iconBox
                            }`}
                          >
                            {active ? (
                              <Check className="h-3.5 w-3.5" />
                            ) : (
                              <DimIcon className="h-3.5 w-3.5" />
                            )}
                          </span>
                          <span className="min-w-0">
                            <span className="block text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                              {dim.label}
                            </span>
                            <span className="mt-0.5 block line-clamp-1 text-[11px] text-zinc-500 dark:text-zinc-400">
                              {dim.description}
                            </span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </form>
      </SpotlightSurface>

      {/* 4. Curated Inspiration Empty State */}
      {!result && !isExploring && (
        <motion.div
          variants={STAGGER_FAST}
          initial="hidden"
          animate="visible"
          className="space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Inspirasi Eksplorasi Cepat
            </h2>
            <span className="text-[11px] text-zinc-400 dark:text-zinc-500">
              Klik untuk langsung memetakan
            </span>
          </div>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {EXPLORE_EXAMPLE_QUERIES.map((example, idx) => {
              const dim = EXPLORE_DIMENSIONS[idx % EXPLORE_DIMENSIONS.length];
              const DimIcon = DIMENSION_ICON_MAP[dim.id];
              const tone = DIMENSION_TONE_STYLES[dim.accentTone];
              return (
                <motion.button
                  key={example}
                  variants={STAGGER_ITEM}
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.97 }}
                  transition={SPRING_SNAPPY}
                  type="button"
                  onClick={() => {
                    setQueryInput(example);
                    if (apiBankSummary.hasUsableKey) {
                      void runExploration({ targetQuery: example, replaceTrail: true });
                    } else {
                      showToast(
                        'Topik terisi! Tambahkan API Key di Bank API Key lalu tekan Eksplorasi.',
                        'info'
                      );
                      setActiveComposerPanel('engine');
                    }
                  }}
                  className={`surface-card group flex min-w-0 items-center justify-between gap-3 p-4 text-left transition-colors hover:ring-1 hover:ring-indigo-500/30 ${focusRing}`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl ${tone.iconBox}`}
                    >
                      <DimIcon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate font-display text-sm font-bold text-zinc-900 dark:text-zinc-100">
                        {example}
                      </p>
                      <p className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                        Peta 6 dimensi siap kuis
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-zinc-400 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-indigo-600 dark:group-hover:text-indigo-300" />
                </motion.button>
              );
            })}
          </div>
        </motion.div>
      )}

      {/* 5. Studio Loading State */}
      <AnimatePresence mode="wait">
        {isExploring && (
          <ExploreLoadingView
            query={queryInput.trim()}
            model={config.model}
            effort={config.effort}
            depth={depth}
            onCancel={handleCancelExploration}
          />
        )}
      </AnimatePresence>

      {/* 6. Adaptive Multi-Device Results Workspace */}
      {!isExploring && result && (
        <div className="min-w-0 space-y-5">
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
                        className="rounded-lg px-2 py-0.5 transition-colors hover:bg-[var(--bg-surface)] hover:text-zinc-950 dark:hover:text-zinc-100"
                      >
                        {crumb}
                      </button>
                    )}
                  </span>
                );
              })}
            </nav>
          )}

          {/* Overview Hero Telemetry Card */}
          <div className="surface-card min-w-0 p-4 sm:p-5">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="break-words font-display text-lg font-extrabold tracking-tight text-zinc-950 sm:text-xl dark:text-zinc-50">
                    {result.query}
                  </h2>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[var(--bg-inner)] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-zinc-600 dark:bg-zinc-950 dark:text-zinc-300">
                    <RollingNumber value={result.sections.length} /> kategori ·{' '}
                    <RollingNumber value={totalItemsCount} /> topik ·{' '}
                    {activeDimensionsRepresented}/6 dimensi
                  </span>
                </div>
                {result.overview && (
                  <p className="mt-2 max-w-3xl break-words text-xs leading-relaxed text-zinc-600 sm:text-[13.5px] dark:text-zinc-300">
                    {result.overview}
                  </p>
                )}
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-2">
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.96 }}
                  transition={SPRING_SNAPPY}
                  onClick={() => onSelectTopic(result.query)}
                  className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-zinc-950 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-indigo-600 dark:bg-indigo-500 dark:hover:bg-indigo-400 ${focusRing}`}
                >
                  <span>Pakai Topik Utama</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </motion.button>

                <motion.button
                  type="button"
                  whileTap={{ scale: 0.95 }}
                  transition={SPRING_SNAPPY}
                  onClick={handleRegenerateVariation}
                  title="Hasilkan sudut pandang & item baru tanpa mengulang hasil sebelumnya"
                  className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[var(--bg-inner)] px-3 py-2 text-xs font-semibold text-zinc-700 transition-colors hover:bg-zinc-200/80 hover:text-zinc-950 dark:bg-zinc-950 dark:text-zinc-200 dark:hover:bg-zinc-800 ${focusRing}`}
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Variasi Baru</span>
                </motion.button>

                {!device.showRightSidebar && (
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.95 }}
                    transition={SPRING_SNAPPY}
                    onClick={() => setMapSheetOpen(true)}
                    className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-700 transition-colors hover:bg-indigo-100 dark:bg-indigo-500/15 dark:text-indigo-200 ${focusRing}`}
                  >
                    <MapIcon className="h-3.5 w-3.5" />
                    <span>Peta &amp; Tambah Aspek</span>
                  </motion.button>
                )}
              </div>
            </div>
          </div>

          {/* Adaptive 2-Column Workspace (Desktop/Tablet-Landscape) vs 1-Column (Mobile/Tablet-Portrait) */}
          <div
            className={
              device.showRightSidebar
                ? 'grid min-w-0 grid-cols-[minmax(0,1fr)_288px] items-start gap-6 xl:grid-cols-[minmax(0,1fr)_304px]'
                : 'min-w-0 space-y-4'
            }
          >
            {/* Main Column */}
            <div className="min-w-0">
              {/* In-Flow Filter & Search Panel (Non-Sticky to Keep Mobile & Desktop Viewports Unobstructed) */}
              {(() => {
                const activeExtraFilters =
                  (filterSearch.trim() ? 1 : 0) +
                  (activeLevel !== 'all' ? 1 : 0) +
                  (activeLensTag !== 'all' ? 1 : 0);
                const showAdvancedControls = !device.isMobile || mobileFiltersOpen;

                return (
                  <div
                    data-testid="explore-filter-bar"
                    className="mb-3 space-y-2.5 border-b border-zinc-200/80 pb-3 sm:mb-4 sm:rounded-2xl sm:border-0 sm:bg-[var(--bg-surface)] sm:p-3.5 dark:border-zinc-800/80"
                  >
                    {/* Row 1: 6 Dimension Horizontal Pill Rail + Compact Mobile Filter Toggle */}
                    <div className="flex min-w-0 items-center gap-2">
                      <div className="no-scrollbar flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto pb-0.5">
                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.95 }}
                          transition={SPRING_MICRO}
                          onClick={() => {
                            setActiveDimension('all');
                            setActiveLensTag('all');
                          }}
                          aria-pressed={activeDimension === 'all'}
                          className={`relative isolate z-0 inline-flex min-h-[34px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                            activeDimension === 'all'
                              ? 'text-white'
                              : 'surface-control text-zinc-700 hover:bg-zinc-200/80 dark:text-zinc-300 dark:hover:bg-zinc-800'
                          } ${focusRing}`}
                        >
                          {activeDimension === 'all' && (
                            <motion.span
                              layoutId="explore-dim-pill"
                              transition={SPRING_SNAPPY}
                              className="absolute inset-0 -z-10 rounded-xl bg-zinc-950 dark:bg-indigo-500"
                            />
                          )}
                          <span>Semua Dimensi</span>
                          <span className="font-mono text-[11px] opacity-80">{totalItemsCount}</span>
                        </motion.button>

                        {EXPLORE_DIMENSIONS.map((dim) => {
                          const count = dimensionCounts[dim.id] ?? 0;
                          if (count === 0) return null;
                          const active = activeDimension === dim.id;
                          return (
                            <motion.button
                              key={dim.id}
                              type="button"
                              whileTap={{ scale: 0.95 }}
                              transition={SPRING_MICRO}
                              onClick={() => {
                                setActiveDimension(dim.id);
                                setActiveLensTag('all');
                              }}
                              aria-pressed={active}
                              className={`relative isolate z-0 inline-flex min-h-[34px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                                active
                                  ? 'text-white'
                                  : 'surface-control text-zinc-700 hover:bg-zinc-200/80 dark:text-zinc-300 dark:hover:bg-zinc-800'
                              } ${focusRing}`}
                            >
                              {active && (
                                <motion.span
                                  layoutId="explore-dim-pill"
                                  transition={SPRING_SNAPPY}
                                  className="absolute inset-0 -z-10 rounded-xl bg-zinc-950 dark:bg-indigo-500"
                                />
                              )}
                              <span>{dim.shortLabel}</span>
                              <span className="font-mono text-[11px] opacity-75">{count}</span>
                            </motion.button>
                          );
                        })}
                      </div>

                      {device.isMobile && (
                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.94 }}
                          transition={SPRING_MICRO}
                          onClick={() => setMobileFiltersOpen((prev) => !prev)}
                          aria-expanded={mobileFiltersOpen}
                          data-testid="explore-mobile-filter-toggle"
                          className={`inline-flex min-h-[34px] shrink-0 items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                            mobileFiltersOpen || activeExtraFilters > 0
                              ? 'bg-indigo-600 text-white dark:bg-indigo-500'
                              : 'surface-control text-zinc-700 dark:text-zinc-200'
                          } ${focusRing}`}
                        >
                          <SlidersHorizontal className="h-3.5 w-3.5" />
                          <span>Filter</span>
                          {activeExtraFilters > 0 && (
                            <span className="rounded-md bg-white/20 px-1 font-mono text-[10px]">
                              {activeExtraFilters}
                            </span>
                          )}
                        </motion.button>
                      )}
                    </div>

                    {/* Row 2+: Search + Level + Lens (Always visible on sm+, collapsible on mobile) */}
                    <AnimatePresence initial={false}>
                      {showAdvancedControls && (
                        <motion.div
                          key="explore-advanced-filters"
                          variants={COLLAPSE_VARIANTS}
                          initial="initial"
                          animate="animate"
                          exit="exit"
                          className="space-y-2.5 overflow-hidden"
                        >
                          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                            <div className="relative min-w-0 flex-1">
                              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
                              <input
                                ref={filterSearchRef}
                                type="text"
                                value={filterSearch}
                                onChange={(e) => setFilterSearch(e.target.value)}
                                placeholder="Cari di dalam hasil eksplorasi..."
                                aria-label="Cari di dalam hasil eksplorasi"
                                className="surface-control h-9 w-full rounded-xl pl-8 pr-8 text-xs text-zinc-950 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 dark:text-zinc-100"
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

                            <div className="flex flex-wrap items-center gap-1.5">
                              <SegmentedControl
                                options={LEVEL_FILTER_OPTIONS}
                                value={activeLevel}
                                onChange={setActiveLevel}
                                layoutId="explore-level-pill"
                                size="sm"
                                ariaLabel="Filter level kedalaman"
                              />

                              {filteredSections.length > 1 && (
                                <button
                                  type="button"
                                  onClick={toggleAllVisibleSections}
                                  aria-label={
                                    allVisibleExpanded
                                      ? 'Lipat semua kategori'
                                      : 'Buka semua kategori'
                                  }
                                  title={
                                    allVisibleExpanded
                                      ? 'Lipat semua kategori'
                                      : 'Buka semua kategori'
                                  }
                                  className={`surface-control inline-flex h-[34px] items-center gap-1 rounded-xl px-2.5 text-xs font-semibold text-zinc-600 transition-colors hover:bg-zinc-200/80 hover:text-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-800 ${focusRing}`}
                                >
                                  {allVisibleExpanded ? (
                                    <ChevronsDownUp className="h-3.5 w-3.5" />
                                  ) : (
                                    <ChevronsUpDown className="h-3.5 w-3.5" />
                                  )}
                                </button>
                              )}
                            </div>
                          </div>

                          {/* Dynamic Lens Tags Ribbon */}
                          {availableLensTags.length > 0 && (
                            <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto border-t border-zinc-200/65 pt-2 dark:border-zinc-800/80">
                              <span className="shrink-0 text-[11px] font-semibold text-zinc-400 dark:text-zinc-500">
                                Lensa:
                              </span>
                              <button
                                type="button"
                                onClick={() => setActiveLensTag('all')}
                                className={`shrink-0 rounded-lg px-2 py-0.5 text-[11px] font-semibold transition-colors ${
                                  activeLensTag === 'all'
                                    ? 'bg-zinc-950 text-white dark:bg-zinc-100 dark:text-zinc-950'
                                    : 'surface-control text-zinc-600 hover:bg-zinc-200/70 dark:text-zinc-300 dark:hover:bg-zinc-800'
                                }`}
                              >
                                Semua
                              </button>
                              {availableLensTags.slice(0, 14).map(({ tag, count }) => (
                                <button
                                  key={tag}
                                  type="button"
                                  onClick={() =>
                                    setActiveLensTag((prev) => (prev === tag ? 'all' : tag))
                                  }
                                  className={`shrink-0 whitespace-nowrap rounded-lg px-2 py-0.5 text-[11px] font-medium transition-colors ${
                                    activeLensTag === tag
                                      ? 'bg-indigo-600 text-white dark:bg-indigo-500'
                                      : 'surface-control text-zinc-600 hover:bg-zinc-200/70 dark:text-zinc-300 dark:hover:bg-zinc-800'
                                  }`}
                                >
                                  {tag} <span className="opacity-65">({count})</span>
                                </button>
                              ))}
                            </div>
                          )}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })()}

              {/* Section Cards Stream */}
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
                    className="mt-3 inline-flex min-h-[36px] items-center rounded-xl bg-[var(--bg-surface)] px-4 py-2 text-xs font-semibold text-zinc-700 transition-colors hover:bg-zinc-200/80 dark:text-zinc-200 dark:hover:bg-zinc-800"
                  >
                    Reset Filter
                  </button>
                </div>
              ) : (
                <div className="sm:space-y-4">
                  {filteredSections.map(({ section, items }) => (
                    <ExploreSectionCard
                      key={section.id}
                      section={section}
                      items={items}
                      expanded={expandedSections[section.id] !== false}
                      isHighlighted={highlightedSectionId === section.id}
                      selectedItemIds={selectedIdSet}
                      copiedKey={copiedKey}
                      onToggleExpanded={() =>
                        setExpandedSections((prev) => ({
                          ...prev,
                          [section.id]: prev[section.id] === false,
                        }))
                      }
                      onCopyText={handleCopyText}
                      onUseAsQuizTopic={(quizTopic) => onSelectTopic(quizTopic)}
                      onToggleSelectItem={handleToggleSelectItem}
                      onDrillDown={handleDrillDown}
                    />
                  ))}
                </div>
              )}

              {/* Inline On-Demand Expansion Strip for Mobile / Portrait Tablet */}
              {!device.showRightSidebar && remainingExpandableAspects.length > 0 && (
                <div className="surface-section mt-4 sm:mt-5">
                  <div className="mb-3">
                    <h3 className="font-display text-sm font-bold text-zinc-950 dark:text-zinc-50">
                      Perluas Aspek Eksplorasi Lainnya
                    </h3>
                    <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                      Ketuk aspek berikut untuk langsung menambahkan sudut pandang baru ke peta ini.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {remainingExpandableAspects.map((aspect) => {
                      const isLoadingThis = expandingAspectId === aspect.id;
                      return (
                        <motion.button
                          key={aspect.id}
                          type="button"
                          disabled={Boolean(expandingAspectId)}
                          whileTap={!expandingAspectId ? { scale: 0.95 } : undefined}
                          transition={SPRING_MICRO}
                          onClick={() => void handleExpandAspect(aspect.id)}
                          className={`surface-control inline-flex min-h-[36px] items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium text-zinc-700 transition-colors hover:bg-indigo-50 hover:text-indigo-700 disabled:opacity-50 dark:text-zinc-200 dark:hover:bg-indigo-500/15 dark:hover:text-indigo-200 ${focusRing}`}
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

            {/* Sticky Desktop & Tablet-Landscape Sidebar */}
            {device.showRightSidebar && (
              <aside aria-label="Peta eksplorasi dan ekspansi aspek" className="sticky top-20 space-y-4">
                {renderSectionMapAndExpandContent(false)}
              </aside>
            )}
          </div>
        </div>
      )}

      {/* 7. Flat Mobile / Tablet-Portrait Floating Quick-Action Dock */}
      {!device.showRightSidebar && !isExploring && result && (
        <AnimatePresence>
          {(selectedRecords.length > 0 || showFloatingDock) && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
              transition={SPRING_BOUNCY}
              className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex justify-center px-4 pb-safe"
            >
              <div className="pointer-events-auto flex items-center gap-1.5 rounded-2xl border border-zinc-200/90 bg-white/95 p-1.5 backdrop-blur-xl dark:border-zinc-800 dark:bg-zinc-900/95">
                {selectedRecords.length > 0 ? (
                  <>
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.95 }}
                      onClick={handleApplySelectedToIntake}
                      className="cta-shimmer inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-3.5 py-2 text-xs font-semibold text-white dark:from-indigo-500 dark:to-violet-500"
                    >
                      <span>Bawa ke Materi ({selectedRecords.length})</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </motion.button>
                    <button
                      type="button"
                      onClick={() => setSelectedMap({})}
                      aria-label="Bersihkan item terpilih"
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--bg-surface)] text-zinc-600 hover:text-zinc-950 dark:text-zinc-300"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </>
                ) : (
                  <>
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.95 }}
                      onClick={() => setMapSheetOpen(true)}
                      className="inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-xl bg-zinc-950 px-3.5 py-2 text-xs font-semibold text-white dark:bg-indigo-500"
                    >
                      <MapIcon className="h-3.5 w-3.5" />
                      <span>Peta &amp; Aspek</span>
                    </motion.button>
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.92 }}
                      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                      aria-label="Kembali ke atas"
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--bg-surface)] text-zinc-700 dark:text-zinc-200"
                    >
                      <ArrowUp className="h-4 w-4" />
                    </motion.button>
                  </>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      )}

      {/* 8. SwipeableSheet: Local Exploration History */}
      <SwipeableSheet
        open={historySheetOpen}
        mode={sheetMode}
        onClose={() => setHistorySheetOpen(false)}
        ariaLabel="Riwayat Eksplorasi Lokal"
        panelClassName={sheetPanelClass}
      >
        <div className="mb-4 flex items-center justify-between gap-2 pt-2">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300">
              <History className="h-4 w-4" />
            </span>
            <div>
              <h2 className="font-display text-sm font-bold text-zinc-950 dark:text-zinc-50">
                Riwayat Eksplorasi
              </h2>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                Tersimpan lokal di browser Anda
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {historyEntries.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setHistoryEntries(clearExploreHistory());
                  setHistorySheetOpen(false);
                  showToast('Riwayat eksplorasi dibersihkan.', 'info');
                }}
                className="inline-flex min-h-[32px] items-center gap-1 rounded-xl px-2.5 py-1 text-[11px] font-semibold text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/10"
              >
                <Trash2 className="h-3 w-3" />
                <span>Hapus Semua</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setHistorySheetOpen(false)}
              aria-label="Tutup riwayat"
              className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--bg-surface)] text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 space-y-2 overflow-y-auto pb-2">
          {historyEntries.map((entry) => {
            const isCurrent = result?.id === entry.id;
            return (
              <div
                key={entry.id}
                className={`flex items-center justify-between gap-2 rounded-2xl p-3 text-xs transition-colors ${
                  isCurrent
                    ? 'bg-indigo-50/90 ring-1 ring-indigo-500/40 dark:bg-indigo-500/15 dark:ring-indigo-400/40'
                    : 'bg-[var(--bg-surface)]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    setResult(entry.result);
                    setExpandedSections(buildInitialExpandedMap(entry.result));
                    setQueryInput(entry.query);
                    setTrail([entry.query]);
                    setActiveDimension('all');
                    setActiveLensTag('all');
                    setActiveLevel('all');
                    setFilterSearch('');
                    setSelectedMap({});
                    setHistorySheetOpen(false);
                  }}
                  className="min-w-0 flex-1 text-left"
                >
                  <p className="truncate font-semibold text-zinc-950 dark:text-zinc-50">
                    {entry.query}
                  </p>
                  <p className="mt-0.5 font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                    {entry.sectionCount} kategori · {entry.itemCount} item ·{' '}
                    {entry.depth === 'comprehensive' ? 'Komprehensif' : 'Standar'}
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => setHistoryEntries(deleteExploreHistoryEntry(entry.id))}
                  aria-label={`Hapus riwayat ${entry.query}`}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-zinc-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10 dark:hover:text-rose-400"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      </SwipeableSheet>

      {/* 9. SwipeableSheet: Mobile / Tablet-Portrait Category Map & Aspect Expansion */}
      <SwipeableSheet
        open={mapSheetOpen}
        mode={sheetMode}
        onClose={() => setMapSheetOpen(false)}
        ariaLabel="Peta Kategori dan Tambah Aspek"
        panelClassName={sheetPanelClass}
      >
        <div className="mb-3 flex items-center justify-between gap-2 pt-2">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300">
              <Layers className="h-4 w-4" />
            </span>
            <h2 className="font-display text-sm font-bold text-zinc-950 dark:text-zinc-50">
              Peta Kategori &amp; Aspek
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setMapSheetOpen(false)}
            aria-label="Tutup peta kategori"
            className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--bg-surface)] text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto pb-3">
          {renderSectionMapAndExpandContent(true)}
        </div>
      </SwipeableSheet>
    </motion.section>
  );
}
