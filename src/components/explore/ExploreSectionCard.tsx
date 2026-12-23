import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowUpRight,
  ChevronDown,
  Compass,
  Copy,
  Flame,
  Globe2,
  HelpCircle,
  Layers,
  Lightbulb,
  Plus,
  Wrench,
} from 'lucide-react';
import { getExploreDimensionMeta } from '../../constants/exploreAspects';
import { EASE_PREMIUM, SPRING_MICRO, SPRING_SNAPPY } from '../../constants/motion';
import type {
  ExploreDimensionId,
  ExploreDimensionMeta,
  ExploreSection,
  ExploreTopicItem,
} from '../../types/explore';
import {
  formatExploreItemForCopy,
  formatExploreSectionForCopy,
  getLevelLabel,
} from '../../utils/exploreClipboard';
import { AnimatedCheckSvg } from '../ui/AnimatedIcons';

interface ExploreSectionCardProps {
  section: ExploreSection;
  items: ExploreTopicItem[];
  expanded: boolean;
  isHighlighted?: boolean;
  selectedItemIds: ReadonlySet<string>;
  copiedKey: string | null;
  onToggleExpanded: () => void;
  onCopyText: (key: string, text: string, label?: string) => void;
  onUseAsQuizTopic: (quizTopic: string) => void;
  onToggleSelectItem: (item: ExploreTopicItem, sectionTitle: string) => void;
  onDrillDown: (nextQuery: string) => void;
}

export const DIMENSION_ICON_MAP: Record<ExploreDimensionId, typeof Layers> = {
  structure: Layers,
  inquiry: HelpCircle,
  mechanism: Wrench,
  context: Globe2,
  intuition: Lightbulb,
  action: Flame,
};

export const DIMENSION_TONE_STYLES: Record<
  ExploreDimensionMeta['accentTone'],
  { iconBox: string; badge: string; dot: string }
> = {
  indigo: {
    iconBox: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300',
    badge: 'bg-indigo-50/90 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300',
    dot: 'bg-indigo-500 dark:bg-indigo-400',
  },
  violet: {
    iconBox: 'bg-violet-50 text-violet-600 dark:bg-violet-500/15 dark:text-violet-300',
    badge: 'bg-violet-50/90 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300',
    dot: 'bg-violet-500 dark:bg-violet-400',
  },
  sky: {
    iconBox: 'bg-sky-50 text-sky-600 dark:bg-sky-500/15 dark:text-sky-300',
    badge: 'bg-sky-50/90 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300',
    dot: 'bg-sky-500 dark:bg-sky-400',
  },
  emerald: {
    iconBox: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300',
    badge: 'bg-emerald-50/90 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
    dot: 'bg-emerald-500 dark:bg-emerald-400',
  },
  amber: {
    iconBox: 'bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300',
    badge: 'bg-amber-50/90 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300',
    dot: 'bg-amber-500 dark:bg-amber-400',
  },
  rose: {
    iconBox: 'bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300',
    badge: 'bg-rose-50/90 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300',
    dot: 'bg-rose-500 dark:bg-rose-400',
  },
};

const LEVEL_STYLES = {
  basic: {
    dot: 'bg-emerald-500 dark:bg-emerald-400',
    text: 'text-emerald-700 dark:text-emerald-300',
  },
  intermediate: {
    dot: 'bg-sky-500 dark:bg-sky-400',
    text: 'text-sky-700 dark:text-sky-300',
  },
  advanced: {
    dot: 'bg-amber-500 dark:bg-amber-400',
    text: 'text-amber-800 dark:text-amber-300',
  },
} as const;

export function ExploreSectionCard({
  section,
  items,
  expanded,
  isHighlighted = false,
  selectedItemIds,
  copiedKey,
  onToggleExpanded,
  onCopyText,
  onUseAsQuizTopic,
  onToggleSelectItem,
  onDrillDown,
}: ExploreSectionCardProps) {
  const dim = getExploreDimensionMeta(section.dimensionId);
  const DimIcon = DIMENSION_ICON_MAP[section.dimensionId];
  const tone = DIMENSION_TONE_STYLES[dim.accentTone];
  const sectionCopyKey = `sec-${section.id}`;
  const isSectionCopied = copiedKey === sectionCopyKey;

  const focusRing =
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-1 dark:focus-visible:ring-offset-zinc-900';

  return (
    <motion.section
      id={`explore-section-${section.id}`}
      tabIndex={-1}
      layout="position"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: EASE_PREMIUM }}
      aria-label={section.title}
      className={`surface-section w-full min-w-0 max-w-full scroll-mt-20 transition-shadow duration-300 focus:outline-none lg:scroll-mt-28 ${
        isHighlighted
          ? 'animate-sonar-highlight sm:ring-2 sm:ring-indigo-500/60 dark:sm:ring-indigo-400/60'
          : ''
      }`}
    >
      {/* Clean Editorial Section Header */}
      <div className="flex min-w-0 flex-wrap items-start justify-between gap-2.5 sm:gap-3">
        <button
          type="button"
          onClick={onToggleExpanded}
          aria-expanded={expanded}
          className={`group flex min-w-0 flex-1 items-start gap-2.5 rounded-2xl text-left sm:gap-3 ${focusRing}`}
        >
          <span
            className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl transition-transform duration-200 group-hover:scale-105 ${tone.iconBox}`}
          >
            <DimIcon className="h-4.5 w-4.5" />
          </span>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              <h2 className="break-words font-display text-[15px] font-bold tracking-tight text-zinc-950 sm:text-base dark:text-zinc-50">
                {section.title}
              </h2>
              <span
                className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${tone.badge}`}
              >
                {dim.shortLabel}
              </span>
              <span className="shrink-0 rounded-md bg-zinc-200/75 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                {items.length}
              </span>
            </div>
            {section.description && (
              <p className="mt-1 break-words text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
                {section.description}
              </p>
            )}
          </div>

          <span
            aria-hidden="true"
            className="surface-control mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-xl text-zinc-400 transition-colors group-hover:text-zinc-700 dark:group-hover:text-zinc-200"
          >
            <ChevronDown
              className={`h-4 w-4 transition-transform duration-200 ${
                expanded ? 'rotate-0' : '-rotate-90'
              }`}
            />
          </span>
        </button>

        {/* Copy Whole Section Button */}
        <motion.button
          type="button"
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.94 }}
          transition={SPRING_MICRO}
          onClick={() =>
            onCopyText(
              sectionCopyKey,
              formatExploreSectionForCopy({ ...section, items }),
              `Kategori "${section.title}" tersalin`
            )
          }
          aria-label={`Salin kategori ${section.title}`}
          className={`inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
            isSectionCopied
              ? 'bg-emerald-100/90 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200'
              : 'surface-control text-zinc-600 hover:bg-zinc-200/75 hover:text-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-zinc-50'
          } ${focusRing}`}
        >
          {isSectionCopied ? (
            <>
              <AnimatedCheckSvg className="h-3.5 w-3.5" strokeWidth={2.6} />
              <span>Tersalin</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Salin Kategori</span>
              <span className="sm:hidden">Salin</span>
            </>
          )}
        </motion.button>
      </div>

      {/* Expandable Item Cards Grid */}
      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.24, ease: EASE_PREMIUM }}
            className="w-full min-w-0 overflow-hidden"
          >
            <div
              data-testid="explore-items-grid"
              className="mt-4 grid w-full min-w-0 grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-3"
            >
              {items.map((item) => {
                const isSelected = selectedItemIds.has(item.id);
                const itemCopyKey = `item-${item.id}`;
                const isCopied = copiedKey === itemCopyKey;
                const lvlStyle = LEVEL_STYLES[item.level];

                return (
                  <motion.article
                    key={item.id}
                    whileHover={{ y: -1.5 }}
                    transition={SPRING_SNAPPY}
                    className={`group relative flex w-full min-w-0 max-w-full flex-col justify-between overflow-hidden rounded-2xl p-3.5 transition-colors sm:p-4 ${
                      isSelected
                        ? 'bg-indigo-50/85 ring-1 ring-indigo-500/45 dark:bg-indigo-500/14 dark:ring-indigo-400/45'
                        : 'surface-control hover:ring-1 hover:ring-zinc-300/80 dark:hover:ring-zinc-700/80'
                    }`}
                  >
                    <div className="min-w-0">
                      {/* Top Meta Row: Lens Tag + Level Indicator + Multi-Select Pin */}
                      <div className="mb-2.5 flex min-w-0 items-center justify-between gap-2">
                        <div className="flex min-w-0 flex-wrap items-center gap-1.5 sm:gap-2">
                          <span className="inline-flex max-w-full items-center truncate rounded-lg bg-white px-2 py-0.5 text-[11px] font-semibold text-zinc-700 sm:bg-zinc-100 dark:bg-zinc-900 dark:text-zinc-200">
                            {item.lensTag}
                          </span>
                          <span
                            className={`inline-flex shrink-0 items-center gap-1 text-[11px] font-medium ${lvlStyle.text}`}
                          >
                            <span
                              aria-hidden="true"
                              className={`h-1.5 w-1.5 rounded-full ${lvlStyle.dot}`}
                            />
                            <span>{getLevelLabel(item.level)}</span>
                          </span>
                        </div>

                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.9 }}
                          transition={SPRING_MICRO}
                          onClick={() => onToggleSelectItem(item, section.title)}
                          aria-pressed={isSelected}
                          aria-label={
                            isSelected
                              ? `Hapus "${item.title}" dari pilihan gabungan`
                              : `Tambahkan "${item.title}" ke pilihan gabungan`
                          }
                          title={
                            isSelected
                              ? 'Terpilih untuk dibawa ke Konteks Materi'
                              : 'Kumpulkan item ini ke Konteks Materi'
                          }
                          className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl transition-colors ${
                            isSelected
                              ? 'bg-indigo-600 text-white dark:bg-indigo-500'
                              : 'bg-white text-zinc-400 hover:bg-indigo-50 hover:text-indigo-600 sm:bg-zinc-100/90 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:bg-indigo-500/15 dark:hover:text-indigo-300'
                          } ${focusRing}`}
                        >
                          {isSelected ? (
                            <AnimatedCheckSvg className="h-3.5 w-3.5" strokeWidth={2.7} />
                          ) : (
                            <Plus className="h-3.5 w-3.5" />
                          )}
                        </motion.button>
                      </div>

                      {/* Title / Hook / Question */}
                      <h3 className="break-words text-[14px] font-semibold leading-snug tracking-[-0.01em] text-zinc-950 sm:text-[14.5px] dark:text-zinc-50">
                        {item.title}
                      </h3>

                      {/* Concise Curiosity / Learning Note */}
                      {item.summary && (
                        <p className="mt-1.5 break-words text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                          {item.summary}
                        </p>
                      )}

                      {/* Quiz Topic Preview when distinct */}
                      {item.quizTopic && item.quizTopic !== item.title && (
                        <div className="mt-2.5 flex min-w-0 items-start gap-1.5 rounded-xl bg-white/85 px-2.5 py-1.5 text-[11px] leading-snug text-zinc-600 sm:bg-zinc-100/75 dark:bg-zinc-900/90 dark:text-zinc-400">
                          <span className="shrink-0 font-semibold text-zinc-500 dark:text-zinc-400">
                            Topik:
                          </span>
                          <span className="min-w-0 flex-1 break-words line-clamp-2 font-medium text-zinc-800 dark:text-zinc-200">
                            {item.quizTopic}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Clean Tactile Action Footer */}
                    <div className="mt-3.5 flex min-w-0 items-center gap-1.5 border-t border-zinc-200/60 pt-3 dark:border-zinc-800/70">
                      <motion.button
                        type="button"
                        whileHover={{ scale: 1.015 }}
                        whileTap={{ scale: 0.96 }}
                        transition={SPRING_MICRO}
                        onClick={() => onUseAsQuizTopic(item.quizTopic || item.title)}
                        className={`group/cta inline-flex min-h-[36px] min-w-0 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-zinc-950 px-2.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-indigo-600 sm:px-3 dark:bg-indigo-500 dark:hover:bg-indigo-400 ${focusRing}`}
                      >
                        <span className="truncate">Jadikan Topik</span>
                        <ArrowUpRight className="h-3.5 w-3.5 shrink-0 transition-transform duration-200 group-hover/cta:-translate-y-0.5 group-hover/cta:translate-x-0.5" />
                      </motion.button>

                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.93 }}
                        transition={SPRING_MICRO}
                        onClick={() =>
                          onCopyText(
                            itemCopyKey,
                            formatExploreItemForCopy(item, section.title),
                            'Item tersalin ke clipboard'
                          )
                        }
                        aria-label={`Salin "${item.title}"`}
                        title="Salin item ini"
                        className={`inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-medium transition-colors ${
                          isCopied
                            ? 'bg-emerald-100/90 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200'
                            : 'bg-white text-zinc-700 hover:bg-zinc-200/80 hover:text-zinc-950 sm:bg-zinc-100/90 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-zinc-50'
                        } ${focusRing}`}
                      >
                        {isCopied ? (
                          <>
                            <AnimatedCheckSvg className="h-3.5 w-3.5" strokeWidth={2.6} />
                            <span>Tersalin</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            <span>Salin</span>
                          </>
                        )}
                      </motion.button>

                      <motion.button
                        type="button"
                        whileHover={{ rotate: 18 }}
                        whileTap={{ scale: 0.92 }}
                        transition={SPRING_MICRO}
                        onClick={() => onDrillDown(item.quizTopic || item.title)}
                        aria-label={`Gali lebih dalam "${item.title}"`}
                        title="Eksplorasi item ini lebih dalam"
                        className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-zinc-600 transition-colors hover:bg-indigo-50 hover:text-indigo-600 sm:bg-zinc-100/90 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:bg-indigo-500/15 dark:hover:text-indigo-300 ${focusRing}`}
                      >
                        <Compass className="h-4 w-4" />
                      </motion.button>
                    </div>
                  </motion.article>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.section>
  );
}
