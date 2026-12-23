import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Cpu, KeyRound, Lock, ShieldCheck } from 'lucide-react';
import { useRef } from 'react';
import { AI_EFFORT_LEVELS, AI_MODELS } from '../../constants/models';
import { COLLAPSE_VARIANTS, SPRING_BOUNCY, SPRING_SNAPPY } from '../../constants/motion';
import type { ApiKeyBankSummary } from '../../types/apiKeyBank';
import type { AIEffortLevel, AIModelId } from '../../types/quiz';
import { SegmentedControl } from '../ui/SegmentedControl';

interface ExploreAiEnginePanelProps {
  open: boolean;
  model: AIModelId;
  effort: AIEffortLevel;
  apiBankSummary: ApiKeyBankSummary;
  onModelChange: (model: AIModelId) => void;
  onEffortChange: (effort: AIEffortLevel) => void;
  onOpenApiBank: () => void;
}

export function ExploreAiEnginePanel({
  open,
  model,
  effort,
  apiBankSummary,
  onModelChange,
  onEffortChange,
  onOpenApiBank,
}: ExploreAiEnginePanelProps) {
  const modelRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const selectedEffort =
    AI_EFFORT_LEVELS.find((item) => item.id === effort) ?? AI_EFFORT_LEVELS[1];

  const isLocked = apiBankSummary.vaultStatus === 'locked';
  const hasUsableKey = apiBankSummary.hasUsableKey;

  const handleModelKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, idx: number) => {
    let nextIdx: number | null = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      nextIdx = (idx + 1) % AI_MODELS.length;
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      nextIdx = (idx - 1 + AI_MODELS.length) % AI_MODELS.length;
    }
    if (nextIdx !== null) {
      e.preventDefault();
      onModelChange(AI_MODELS[nextIdx].id);
      modelRefs.current[nextIdx]?.focus();
    }
  };

  return (
    <AnimatePresence initial={false}>
      {open && (
        <motion.div
          id="explore-ai-engine-panel"
          variants={COLLAPSE_VARIANTS}
          initial="initial"
          animate="animate"
          exit="exit"
          className="overflow-hidden"
        >
          <div className="mt-3 space-y-4 rounded-2xl bg-[var(--bg-inner)] p-3.5 sm:p-4 dark:bg-zinc-950/90">
            {/* Header & Bank Status */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300">
                  <Cpu className="h-3.5 w-3.5" />
                </span>
                <div>
                  <p className="font-display text-xs font-bold text-zinc-950 dark:text-zinc-50">
                    Mesin AI Eksplorasi
                  </p>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                    Tersinkron otomatis dengan pengaturan Mesin AI &amp; Bank API Key
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onOpenApiBank}
                className={`inline-flex min-h-[32px] items-center gap-1.5 rounded-xl px-2.5 py-1 text-[11px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                  isLocked
                    ? 'bg-indigo-50 text-indigo-700 hover:bg-indigo-100 dark:bg-indigo-500/15 dark:text-indigo-300'
                    : hasUsableKey
                      ? 'bg-[var(--bg-surface)] text-zinc-700 hover:text-indigo-600 dark:text-zinc-200 dark:hover:text-indigo-300'
                      : 'bg-amber-50 text-amber-800 hover:bg-amber-100 dark:bg-amber-500/15 dark:text-amber-200'
                }`}
              >
                {isLocked ? (
                  <Lock className="h-3 w-3" />
                ) : hasUsableKey ? (
                  <ShieldCheck className="h-3 w-3 text-emerald-500" />
                ) : (
                  <KeyRound className="h-3 w-3" />
                )}
                <span>
                  {isLocked
                    ? 'Buka Brankas'
                    : hasUsableKey
                      ? `${apiBankSummary.readyKeys}/${apiBankSummary.totalKeys} Key Siap`
                      : 'Atur API Key'}
                </span>
                <ArrowRight className="h-3 w-3 opacity-70" />
              </button>
            </div>

            {/* Model AI Radio Group */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span
                  id="explore-ai-model-heading"
                  className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400"
                >
                  Model AI
                </span>
              </div>

              <div
                role="radiogroup"
                aria-labelledby="explore-ai-model-heading"
                className="grid grid-cols-1 gap-2 sm:grid-cols-2"
              >
                {AI_MODELS.map((item, idx) => {
                  const selected = model === item.id;
                  return (
                    <motion.button
                      key={item.id}
                      ref={(el) => {
                        modelRefs.current[idx] = el;
                      }}
                      whileHover={{ scale: 1.008 }}
                      whileTap={{ scale: 0.985 }}
                      transition={SPRING_SNAPPY}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      aria-labelledby={`explore-model-${item.id}-label`}
                      aria-describedby={`explore-model-${item.id}-desc`}
                      tabIndex={selected ? 0 : -1}
                      onClick={() => onModelChange(item.id)}
                      onKeyDown={(e) => handleModelKeyDown(e, idx)}
                      className={`flex items-start justify-between gap-3 rounded-2xl p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                        selected
                          ? 'bg-indigo-50/90 ring-1 ring-indigo-500/40 dark:bg-indigo-500/15 dark:ring-indigo-400/40'
                          : 'bg-[var(--bg-surface)] hover:bg-zinc-200/70 dark:hover:bg-zinc-800/80'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            id={`explore-model-${item.id}-label`}
                            className="font-display text-xs font-bold text-zinc-950 sm:text-sm dark:text-zinc-50"
                          >
                            {item.label}
                          </span>
                          {item.badge && (
                            <span className="rounded-md bg-zinc-900 px-1.5 py-0.5 text-[10px] font-semibold text-white dark:bg-zinc-100 dark:text-zinc-950">
                              {item.badge}
                            </span>
                          )}
                        </div>
                        <p
                          id={`explore-model-${item.id}-desc`}
                          className="mt-0.5 text-[11px] leading-relaxed text-zinc-500 dark:text-zinc-400"
                        >
                          {item.tagline}
                        </p>
                      </div>

                      <span
                        aria-hidden="true"
                        className={`mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full border-2 transition-colors ${
                          selected
                            ? 'border-indigo-600 bg-indigo-600 dark:border-indigo-400 dark:bg-indigo-400'
                            : 'border-zinc-300 dark:border-zinc-600'
                        }`}
                      >
                        <AnimatePresence>
                          {selected && (
                            <motion.span
                              initial={{ scale: 0 }}
                              animate={{ scale: 1 }}
                              exit={{ scale: 0 }}
                              transition={SPRING_BOUNCY}
                              className="h-1.5 w-1.5 rounded-full bg-white dark:bg-zinc-950"
                            />
                          )}
                        </AnimatePresence>
                      </span>
                    </motion.button>
                  );
                })}
              </div>
            </div>

            {/* Effort AI Selector */}
            <div className="space-y-2 border-t border-zinc-200/70 pt-3 dark:border-zinc-800/80">
              <div className="flex items-center justify-between gap-2">
                <span
                  id="explore-ai-effort-heading"
                  className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400"
                >
                  Effort AI
                </span>
                <span className="font-mono text-[11px] font-semibold text-indigo-600 dark:text-indigo-400">
                  {selectedEffort.label}
                </span>
              </div>

              <SegmentedControl
                options={AI_EFFORT_LEVELS.map((e) => ({ value: e.id, label: e.label }))}
                value={effort}
                onChange={onEffortChange}
                layoutId="explore-ai-effort-pill"
                size="sm"
                fullWidth
                ariaLabelledBy="explore-ai-effort-heading"
              />
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                {selectedEffort.description}
              </p>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
