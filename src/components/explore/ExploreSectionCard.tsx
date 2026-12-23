import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowUpRight,
  Check,
  ChevronDown,
  Compass,
  Copy,
  Layers,
  Plus,
} from 'lucide-react';
import { useState } from 'react';
import { getExploreDimensionMeta } from '../../constants/exploreAspects';
import { EASE_PREMIUM, SPRING_SNAPPY } from '../../constants/motion';
import type { ExploreDimensionMeta, ExploreSection, ExploreTopicItem } from '../../types/explore';
import {
  formatExploreItemForCopy,
  formatExploreSectionForCopy,
  getLevelLabel,
} from '../../utils/exploreClipboard';

interface ExploreSectionCardProps {
  section: ExploreSection;
  items: ExploreTopicItem[];
  selectedItemIds: ReadonlySet<string>;
  copiedKey: string | null;
  onCopyText: (key: string, text: string) => void;
  onUseAsQuizTopic: (quizTopic: string) => void;
  onToggleSelectItem: (item: ExploreTopicItem, sectionTitle: string) => void;
  onDrillDown: (nextQuery: string) => void;
}

const DIMENSION_BADGE_CLASSES: Record<ExploreDimensionMeta['accentTone'], string> = {
  indigo: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300',
  violet: 'bg-violet-50 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300',
  sky: 'bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300',
  emerald: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
  amber: 'bg-amber-50 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300',
  rose: 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300',
};

const DIMENSION_ACCENT_BAR: Record<ExploreDimensionMeta['accentTone'], string> = {
  indigo: 'bg-indigo-500',
  violet: 'bg-violet-500',
  sky: 'bg-sky-500',
  emerald: 'bg-emerald-500',
  amber: 'bg-amber-500',
  rose: 'bg-rose-500',
};

const LEVEL_BADGE_CLASSES = {
  basic: 'bg-emerald-50/90 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
  intermediate: 'bg-sky-50/90 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300',
  advanced: 'bg-amber-50/90 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300',
} as const;

export function ExploreSectionCard({
  section,
  items,
  selectedItemIds,
  copiedKey,
  onCopyText,
  onUseAsQuizTopic,
  onToggleSelectItem,
  onDrillDown,
}: ExploreSectionCardProps) {
  const [expanded, setExpanded] = useState(true);
  const dim = getExploreDimensionMeta(section.dimensionId);
  const sectionCopyKey = `sec-${section.id}`;
  const isSectionCopied = copiedKey === sectionCopyKey;

  const focusRing =
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-1 dark:focus-visible:ring-offset-zinc-900';

  return (
    <motion.section
      layout="position"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: EASE_PREMIUM }}
      className="surface-card overflow-hidden"
      aria-label={section.title}
    >
      {/* Subtle Top Dimension Accent Line */}
      <div className={`h-1 w-full ${DIMENSION_ACCENT_BAR[dim.accentTone]} opacity-80`} />

      {/* Section Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 px-4 py-4 sm:px-5">
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          aria-expanded={expanded}
          className={`group flex min-w-0 flex-1 items-start gap-2.5 rounded-xl text-left ${focusRing}`}
        >
          <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white text-zinc-500 transition-colors group-hover:text-zinc-900 dark:bg-zinc-950 dark:text-zinc-400 dark:group-hover:text-zinc-100">
            <ChevronDown
              className={`h-4 w-4 transition-transform duration-200 ${
                expanded ? 'rotate-0' : '-rotate-90'
              }`}
            />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${DIMENSION_BADGE_CLASSES[dim.accentTone]}`}
              >
                <Layers className="h-2.5 w-2.5" />
                {dim.shortLabel}
              </span>
              <h2 className="font-display text-base font-bold text-zinc-950 sm:text-[17px] dark:text-zinc-50">
                {section.title}
              </h2>
              <span className="rounded-md bg-zinc-200/75 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                {items.length}
              </span>
            </div>
            {section.description && (
              <p className="mt-1 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
                {section.description}
              </p>
            )}
          </div>
        </button>

        {/* Copy Whole Section Button */}
        <motion.button
          type="button"
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.94 }}
          transition={SPRING_SNAPPY}
          onClick={() =>
            onCopyText(sectionCopyKey, formatExploreSectionForCopy({ ...section, items }))
          }
          aria-label={`Salin kategori ${section.title}`}
          className={`inline-flex min-h-[34px] shrink-0 items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium transition-colors ${
            isSectionCopied
              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200'
              : 'bg-white text-zinc-600 hover:bg-zinc-200/70 hover:text-zinc-950 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-zinc-50'
          } ${focusRing}`}
        >
          {isSectionCopied ? (
            <>
              <Check className="h-3.5 w-3.5" />
              <span>Tersalin</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              <span>Salin Kategori</span>
            </>
          )}
        </motion.button>
      </div>

      {/* Section Items Grid */}
      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: EASE_PREMIUM }}
            className="overflow-hidden"
          >
            <div className="grid gap-2.5 px-4 pb-4 sm:grid-cols-2 sm:px-5 sm:pb-5">
              {items.map((item) => {
                const isSelected = selectedItemIds.has(item.id);
                const itemCopyKey = `item-${item.id}`;
                const isCopied = copiedKey === itemCopyKey;

                return (
                  <article
                    key={item.id}
                    className={`group relative flex flex-col justify-between rounded-2xl border p-3.5 transition-colors ${
                      isSelected
                        ? 'border-indigo-400 bg-indigo-50/70 dark:border-indigo-500/60 dark:bg-indigo-500/10'
                        : 'border-zinc-200/75 bg-white hover:border-zinc-300 dark:border-zinc-800/80 dark:bg-zinc-950/90 dark:hover:border-zinc-700'
                    }`}
                  >
                    <div>
                      {/* Top Meta Row: Lens Tag + Level + Multi-select toggle */}
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="inline-flex items-center rounded-lg bg-zinc-100 px-2 py-0.5 text-[11px] font-semibold text-zinc-700 dark:bg-zinc-800/90 dark:text-zinc-200">
                            {item.lensTag}
                          </span>
                          <span
                            className={`inline-flex items-center rounded-lg px-2 py-0.5 text-[10px] font-semibold ${LEVEL_BADGE_CLASSES[item.level]}`}
                          >
                            {getLevelLabel(item.level)}
                          </span>
                        </div>

                        <button
                          type="button"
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
                              : 'Kumpulkan beberapa item ke Konteks Materi'
                          }
                          className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border text-xs transition-colors ${
                            isSelected
                              ? 'border-indigo-600 bg-indigo-600 text-white dark:border-indigo-500 dark:bg-indigo-500'
                              : 'border-zinc-200 bg-zinc-50 text-zinc-500 hover:border-indigo-400 hover:text-indigo-600 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:border-indigo-400 dark:hover:text-indigo-300'
                          } ${focusRing}`}
                        >
                          {isSelected ? (
                            <Check className="h-3.5 w-3.5" />
                          ) : (
                            <Plus className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </div>

                      {/* Main Item Title / Question / Hook */}
                      <h3 className="text-sm font-semibold leading-snug text-zinc-950 dark:text-zinc-50">
                        {item.title}
                      </h3>

                      {/* Summary / Curiosity Angle */}
                      {item.summary && (
                        <p className="mt-1.5 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                          {item.summary}
                        </p>
                      )}

                      {/* Quiz Topic Preview if different from title */}
                      {item.quizTopic && item.quizTopic !== item.title && (
                        <p className="mt-2 truncate rounded-lg bg-zinc-100/80 px-2 py-1 text-[11px] text-zinc-600 dark:bg-zinc-900 dark:text-zinc-400">
                          <span className="font-semibold text-zinc-700 dark:text-zinc-300">
                            Topik kuis:{' '}
                          </span>
                          {item.quizTopic}
                        </p>
                      )}
                    </div>

                    {/* Action Row: Jadikan Topik (Primary) + Salin + Gali Lagi */}
                    <div className="mt-3.5 flex flex-wrap items-center gap-1.5 border-t border-zinc-100 pt-2.5 dark:border-zinc-800/70">
                      <motion.button
                        type="button"
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.96 }}
                        transition={SPRING_SNAPPY}
                        onClick={() => onUseAsQuizTopic(item.quizTopic || item.title)}
                        className={`inline-flex min-h-[32px] flex-1 items-center justify-center gap-1 rounded-xl bg-zinc-950 px-2.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-indigo-600 dark:bg-indigo-500 dark:hover:bg-indigo-400 ${focusRing}`}
                      >
                        <span>Jadikan Topik</span>
                        <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
                      </motion.button>

                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.94 }}
                        transition={SPRING_SNAPPY}
                        onClick={() =>
                          onCopyText(itemCopyKey, formatExploreItemForCopy(item, section.title))
                        }
                        aria-label={`Salin "${item.title}"`}
                        title="Salin item ini"
                        className={`inline-flex min-h-[32px] items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-medium transition-colors ${
                          isCopied
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200'
                            : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200/80 hover:text-zinc-950 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-zinc-50'
                        } ${focusRing}`}
                      >
                        {isCopied ? (
                          <>
                            <Check className="h-3.5 w-3.5" />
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
                        whileTap={{ scale: 0.94 }}
                        transition={SPRING_SNAPPY}
                        onClick={() => onDrillDown(item.quizTopic || item.title)}
                        aria-label={`Gali lebih dalam "${item.title}"`}
                        title="Eksplorasi item ini lebih dalam"
                        className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-zinc-100 text-zinc-600 transition-colors hover:bg-indigo-50 hover:text-indigo-600 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:bg-indigo-500/15 dark:hover:text-indigo-300 ${focusRing}`}
                      >
                        <Compass className="h-3.5 w-3.5" />
                      </motion.button>
                    </div>
                  </article>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.section>
  );
}
