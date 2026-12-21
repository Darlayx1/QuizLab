import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, Layers, Lock, Sparkles } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { SPRING_SNAPPY } from '../../constants/motion';
import {
  SOURCE_STRICTNESS_OPTIONS,
  getSourceStrictnessMeta,
} from '../../constants/presets';
import type { SourceStrictness } from '../../types/quiz';
import { AnimatedCheckSvg } from '../ui/AnimatedIcons';

interface SourceStrictnessDropdownProps {
  value: SourceStrictness;
  onChange: (value: SourceStrictness) => void;
}

function getStrictnessAccent(id: SourceStrictness) {
  switch (id) {
    case 'supporting':
      return {
        icon: Sparkles,
        triggerActive:
          'bg-sky-100/90 text-sky-800 hover:bg-sky-200/75 dark:bg-sky-500/20 dark:text-sky-200 dark:hover:bg-sky-500/30',
        iconBox: 'bg-sky-100 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300',
        iconColor: 'text-sky-600 dark:text-sky-400',
        checkColor: 'text-sky-600 dark:text-sky-400',
      };
    case 'prioritized':
      return {
        icon: Layers,
        triggerActive:
          'bg-indigo-100/90 text-indigo-800 hover:bg-indigo-200/75 dark:bg-indigo-500/20 dark:text-indigo-200 dark:hover:bg-indigo-500/30',
        iconBox: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300',
        iconColor: 'text-indigo-600 dark:text-indigo-400',
        checkColor: 'text-indigo-600 dark:text-indigo-400',
      };
    case 'strict_only':
      return {
        icon: Lock,
        triggerActive:
          'bg-amber-100/90 text-amber-900 hover:bg-amber-200/75 dark:bg-amber-500/20 dark:text-amber-200 dark:hover:bg-amber-500/30',
        iconBox: 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300',
        iconColor: 'text-amber-600 dark:text-amber-400',
        checkColor: 'text-amber-600 dark:text-amber-400',
      };
  }
}

export function SourceStrictnessDropdown({
  value,
  onChange,
}: SourceStrictnessDropdownProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const activeMeta = getSourceStrictnessMeta(value);
  const activeAccent = getStrictnessAccent(value);
  const ActiveIcon = activeAccent.icon;

  // Click outside & Escape close
  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  // Focus selected option when opened
  useEffect(() => {
    if (!open) return;
    const selectedIdx = SOURCE_STRICTNESS_OPTIONS.findIndex((opt) => opt.id === value);
    const rafId = window.requestAnimationFrame(() => {
      optionRefs.current[selectedIdx >= 0 ? selectedIdx : 0]?.focus();
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [open, value]);

  const handleOptionKeyDown = (
    e: React.KeyboardEvent<HTMLButtonElement>,
    idx: number
  ) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      optionRefs.current[(idx + 1) % SOURCE_STRICTNESS_OPTIONS.length]?.focus();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      optionRefs.current[
        (idx - 1 + SOURCE_STRICTNESS_OPTIONS.length) % SOURCE_STRICTNESS_OPTIONS.length
      ]?.focus();
    } else if (e.key === 'Home') {
      e.preventDefault();
      optionRefs.current[0]?.focus();
    } else if (e.key === 'End') {
      e.preventDefault();
      optionRefs.current[SOURCE_STRICTNESS_OPTIONS.length - 1]?.focus();
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <motion.button
        ref={triggerRef}
        type="button"
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.96 }}
        transition={SPRING_SNAPPY}
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`Cakupan penggunaan sumber: ${activeMeta.label}`}
        title={`Cakupan penggunaan: ${activeMeta.label}`}
        className={`inline-flex h-10 max-w-[152px] items-center gap-1.5 rounded-xl px-3 text-[11px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 sm:max-w-none sm:text-xs ${activeAccent.triggerActive}`}
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={value}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={SPRING_SNAPPY}
            className="inline-flex min-w-0 items-center gap-1.5"
          >
            <ActiveIcon className={`h-3.5 w-3.5 shrink-0 ${activeAccent.iconColor}`} />
            <span className="truncate">{activeMeta.shortLabel}</span>
          </motion.span>
        </AnimatePresence>
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 opacity-70 transition-transform duration-200 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </motion.button>

      <AnimatePresence>
        {open && (
          <motion.div
            role="listbox"
            aria-label="Cakupan penggunaan sumber materi"
            initial={{ opacity: 0, y: 6, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.96 }}
            transition={SPRING_SNAPPY}
            className="absolute left-0 top-full z-30 mt-2 w-[276px] max-w-[calc(100vw-2rem)] origin-top-left overflow-hidden rounded-2xl border border-zinc-200 bg-white p-1.5 sm:w-[304px] dark:border-zinc-800 dark:bg-zinc-900"
          >
            <div className="px-2.5 pb-1.5 pt-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
              Cakupan Penggunaan Sumber
            </div>

            <div className="space-y-0.5">
              {SOURCE_STRICTNESS_OPTIONS.map((opt, idx) => {
                const selected = value === opt.id;
                const accent = getStrictnessAccent(opt.id);
                const Icon = accent.icon;

                return (
                  <motion.button
                    key={opt.id}
                    ref={(el) => {
                      optionRefs.current[idx] = el;
                    }}
                    initial={{ opacity: 0, x: -6 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ ...SPRING_SNAPPY, delay: idx * 0.025 }}
                    whileTap={{ scale: 0.985 }}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    onClick={() => {
                      onChange(opt.id);
                      setOpen(false);
                      triggerRef.current?.focus();
                    }}
                    onKeyDown={(e) => handleOptionKeyDown(e, idx)}
                    className={`relative z-0 flex w-full items-start gap-2.5 rounded-xl p-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                      selected
                        ? ''
                        : 'hover:bg-zinc-50 dark:hover:bg-zinc-800/50'
                    }`}
                  >
                    {selected && (
                      <motion.span
                        layoutId="strictness-active-bg"
                        transition={SPRING_SNAPPY}
                        className="absolute inset-0 -z-10 rounded-xl bg-[var(--bg-surface)] dark:bg-zinc-800/85"
                      />
                    )}
                    <span
                      className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${accent.iconBox}`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display text-xs font-bold text-zinc-950 dark:text-zinc-50">
                          {opt.label}
                        </span>
                        {selected && (
                          <AnimatedCheckSvg className={`h-3.5 w-3.5 shrink-0 ${accent.checkColor}`} />
                        )}
                      </div>
                      <p className="mt-0.5 text-[11px] leading-snug text-zinc-500 dark:text-zinc-400">
                        {opt.description}
                      </p>
                    </div>
                  </motion.button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
