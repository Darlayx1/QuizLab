import { motion } from 'framer-motion';
import { useRef } from 'react';

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  badge?: string;
}

interface SegmentedControlProps<T extends string> {
  options: readonly SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  layoutId: string;
  size?: 'sm' | 'md';
  fullWidth?: boolean;
  /** Stretches full width on mobile (< sm), sizes naturally to content on sm+ so labels never truncate */
  fullWidthMobile?: boolean;
  ariaLabel?: string;
  ariaLabelledBy?: string;
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  layoutId,
  size = 'md',
  fullWidth = false,
  fullWidthMobile = false,
  ariaLabel,
  ariaLabelledBy,
}: SegmentedControlProps<T>) {
  const buttonRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, currentIndex: number) => {
    if (options.length <= 1) return;
    let nextIndex: number | null = null;

    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      nextIndex = (currentIndex + 1) % options.length;
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      nextIndex = (currentIndex - 1 + options.length) % options.length;
    } else if (e.key === 'Home') {
      nextIndex = 0;
    } else if (e.key === 'End') {
      nextIndex = options.length - 1;
    }

    if (nextIndex !== null) {
      e.preventDefault();
      onChange(options[nextIndex].value);
      buttonRefs.current[nextIndex]?.focus();
    }
  };

  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy}
      className={`inline-flex rounded-xl border border-zinc-200/90 bg-zinc-100/85 p-1 shadow-[inset_0_1px_2px_rgba(9,9,11,0.05)] dark:border-zinc-800 dark:bg-zinc-950/90 dark:shadow-[inset_0_1px_2px_rgba(0,0,0,0.35)] ${
        fullWidth ? 'w-full' : fullWidthMobile ? 'w-full sm:w-auto' : ''
      }`}
    >
      {options.map((opt, index) => {
        const isSelected = opt.value === value;
        return (
          <button
            key={opt.value}
            ref={(el) => {
              buttonRefs.current[index] = el;
            }}
            type="button"
            role="radio"
            aria-checked={isSelected}
            tabIndex={isSelected ? 0 : -1}
            onClick={() => onChange(opt.value)}
            onKeyDown={(e) => handleKeyDown(e, index)}
            className={`relative z-0 flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-1 dark:focus-visible:ring-offset-zinc-900 ${
              fullWidth
                ? 'min-w-0 flex-1'
                : fullWidthMobile
                  ? 'min-w-0 flex-1 sm:flex-none'
                  : ''
            } ${
              size === 'sm'
                ? 'min-h-[34px] px-2.5 py-1.5 text-xs'
                : 'min-h-[38px] px-3.5 py-2 text-xs sm:text-sm'
            } ${
              isSelected
                ? 'font-semibold text-zinc-950 dark:text-zinc-50'
                : 'text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200'
            }`}
          >
            {isSelected && (
              <motion.span
                layoutId={layoutId}
                transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                className="absolute inset-0 -z-10 rounded-lg border-b-2 border-zinc-200/90 bg-white shadow-xs ring-1 ring-zinc-200/80 dark:border-zinc-950/80 dark:bg-zinc-800 dark:ring-zinc-700/80"
              />
            )}
            <span className={fullWidth ? 'truncate' : 'truncate sm:overflow-visible sm:text-clip'}>
              {opt.label}
            </span>
            {opt.badge && (
              <span
                className={`shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-semibold ${
                  isSelected
                    ? 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-300'
                    : 'bg-zinc-200/70 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400'
                }`}
              >
                {opt.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
