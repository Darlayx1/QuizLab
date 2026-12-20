import { AnimatePresence, motion } from 'framer-motion';
import { Check, ChevronDown, Info, Layers, Lock, Sparkles } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import {
  SOURCE_STRICTNESS_OPTIONS,
  getSourceStrictnessMeta,
} from '../../constants/presets';
import type { SourceStrictness } from '../../types/quiz';

interface SourceStrictnessDropdownProps {
  value: SourceStrictness;
  onChange: (value: SourceStrictness) => void;
  hasSourceMaterial: boolean;
}

function getStrictnessAccent(id: SourceStrictness) {
  switch (id) {
    case 'supporting':
      return {
        icon: Sparkles,
        triggerActive:
          'border-sky-300/90 border-b-sky-400/80 bg-sky-50/75 text-sky-800 hover:border-sky-400 dark:border-sky-500/40 dark:border-b-sky-600/80 dark:bg-sky-500/15 dark:text-sky-200',
        iconBox: 'bg-sky-100/90 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300',
        iconColor: 'text-sky-600 dark:text-sky-400',
        checkColor: 'text-sky-600 dark:text-sky-400',
      };
    case 'prioritized':
      return {
        icon: Layers,
        triggerActive:
          'border-indigo-300/90 border-b-indigo-400/80 bg-indigo-50/75 text-indigo-800 hover:border-indigo-400 dark:border-indigo-500/40 dark:border-b-indigo-600/80 dark:bg-indigo-500/15 dark:text-indigo-200',
        iconBox: 'bg-indigo-100/90 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300',
        iconColor: 'text-indigo-600 dark:text-indigo-400',
        checkColor: 'text-indigo-600 dark:text-indigo-400',
      };
    case 'strict_only':
      return {
        icon: Lock,
        triggerActive:
          'border-amber-300/90 border-b-amber-400/80 bg-amber-50/80 text-amber-900 hover:border-amber-400 dark:border-amber-500/40 dark:border-b-amber-600/80 dark:bg-amber-500/15 dark:text-amber-200',
        iconBox: 'bg-amber-100/90 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300',
        iconColor: 'text-amber-600 dark:text-amber-400',
        checkColor: 'text-amber-600 dark:text-amber-400',
      };
  }
}

export function SourceStrictnessDropdown({
  value,
  onChange,
  hasSourceMaterial,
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
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`Cakupan penggunaan sumber: ${activeMeta.label}`}
        title={`Cakupan penggunaan: ${activeMeta.label}`}
        className={`tactile-key inline-flex h-10 max-w-[152px] items-center gap-1.5 rounded-xl border px-2.5 text-[11px] font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-1 sm:max-w-none sm:px-3 sm:text-xs dark:focus-visible:ring-offset-zinc-900 ${
          hasSourceMaterial
            ? activeAccent.triggerActive
            : 'border-zinc-200/90 border-b-zinc-300/85 bg-zinc-50/85 text-zinc-600 hover:border-zinc-300 hover:bg-white hover:text-zinc-900 dark:border-zinc-800 dark:border-b-zinc-950 dark:bg-zinc-950/75 dark:text-zinc-300 dark:hover:border-zinc-700 dark:hover:text-zinc-100'
        }`}
      >
        <ActiveIcon
          className={`h-3.5 w-3.5 shrink-0 ${
            hasSourceMaterial ? activeAccent.iconColor : 'text-zinc-500 dark:text-zinc-400'
          }`}
        />
        <span className="truncate">{activeMeta.shortLabel}</span>
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 opacity-70 transition-transform duration-200 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            role="listbox"
            aria-label="Cakupan penggunaan sumber materi"
            initial={{ opacity: 0, y: 6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 460, damping: 32 }}
            className="absolute left-0 top-full z-30 mt-1.5 w-[276px] max-w-[calc(100vw-2rem)] origin-top-left overflow-hidden rounded-2xl border border-zinc-200/95 bg-white/98 p-1.5 shadow-[0_16px_40px_-10px_rgba(9,9,11,0.16)] backdrop-blur-xl sm:w-[300px] dark:border-zinc-800 dark:bg-zinc-900/98 dark:shadow-[0_20px_48px_-12px_rgba(0,0,0,0.65)]"
          >
            <div className="px-2.5 pb-1 pt-0.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
              Cakupan Penggunaan Sumber
            </div>

            <div className="space-y-0.5">
              {SOURCE_STRICTNESS_OPTIONS.map((opt, idx) => {
                const selected = value === opt.id;
                const accent = getStrictnessAccent(opt.id);
                const Icon = accent.icon;

                return (
                  <button
                    key={opt.id}
                    ref={(el) => {
                      optionRefs.current[idx] = el;
                    }}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    onClick={() => {
                      onChange(opt.id);
                      setOpen(false);
                      triggerRef.current?.focus();
                    }}
                    onKeyDown={(e) => handleOptionKeyDown(e, idx)}
                    className={`flex w-full items-start gap-2.5 rounded-xl p-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                      selected
                        ? 'bg-zinc-100/90 dark:bg-zinc-800/85'
                        : 'hover:bg-zinc-50 dark:hover:bg-zinc-800/50'
                    }`}
                  >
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
                          <Check className={`h-3.5 w-3.5 shrink-0 ${accent.checkColor}`} />
                        )}
                      </div>
                      <p className="mt-0.5 text-[11px] leading-snug text-zinc-500 dark:text-zinc-400">
                        {opt.description}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            {!hasSourceMaterial && (
              <div className="mt-1.5 flex items-center gap-1.5 border-t border-zinc-100 px-2.5 pb-1 pt-2 text-[10px] text-zinc-400 dark:border-zinc-800 dark:text-zinc-500">
                <Info className="h-3 w-3 shrink-0" />
                <span>Diterapkan saat konteks materi atau lampiran tersedia.</span>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
