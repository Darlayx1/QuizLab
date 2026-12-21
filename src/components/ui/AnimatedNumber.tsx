import { AnimatePresence, animate, motion, useReducedMotion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { EASE_EMPHASIS, SPRING_SNAPPY } from '../../constants/motion';

interface RollingNumberProps {
  value: string | number;
  className?: string;
  direction?: number;
}

export function RollingNumber({
  value,
  className = '',
  direction = 1,
}: RollingNumberProps) {
  const strVal = String(value);
  const offset = direction >= 0 ? 10 : -10;
  return (
    <span className={`inline-flex overflow-hidden align-baseline ${className}`}>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={strVal}
          initial={{ y: offset, opacity: 0, scale: 0.94 }}
          animate={{ y: 0, opacity: 1, scale: 1 }}
          exit={{ y: -offset, opacity: 0, scale: 0.94 }}
          transition={SPRING_SNAPPY}
          className="inline-block tabular-nums"
        >
          {strVal}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

interface OdometerNumberProps {
  value: string | number;
  className?: string;
  direction?: number;
}

/**
 * Per-character mechanical odometer rolling so only changing digits animate.
 */
export function OdometerNumber({
  value,
  className = '',
  direction = 1,
}: OdometerNumberProps) {
  const strVal = String(value);
  const chars = strVal.split('');
  const offset = direction >= 0 ? 11 : -11;

  return (
    <span className={`inline-flex items-baseline tabular-nums ${className}`}>
      {chars.map((char, idx) => {
        const isDigit = /\d/.test(char);
        const slotKey = `slot-${chars.length - idx}`;
        if (!isDigit) {
          return (
            <span key={`${slotKey}-${char}`} className="inline-block">
              {char}
            </span>
          );
        }
        return (
          <span
            key={slotKey}
            className="relative inline-flex overflow-hidden align-baseline"
          >
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={char}
                initial={{ y: offset, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: -offset, opacity: 0 }}
                transition={SPRING_SNAPPY}
                className="inline-block"
              >
                {char}
              </motion.span>
            </AnimatePresence>
          </span>
        );
      })}
    </span>
  );
}

interface CountUpNumberProps {
  value: number;
  className?: string;
  duration?: number;
  delay?: number;
}

export function CountUpNumber({
  value,
  className = '',
  duration = 0.85,
  delay = 0,
}: CountUpNumberProps) {
  const prefersReducedMotion = useReducedMotion();
  // Start at 0 on initial mount (when motion is allowed) to eliminate 1-frame flash of final value
  const [display, setDisplay] = useState<number>(() => (prefersReducedMotion ? value : 0));
  const prevRef = useRef<number | null>(null);

  useEffect(() => {
    if (prefersReducedMotion) {
      prevRef.current = value;
      setDisplay(value);
      return;
    }

    const startVal = prevRef.current === null ? 0 : prevRef.current;
    prevRef.current = value;

    if (startVal === value) {
      setDisplay(value);
      return;
    }

    let controls: ReturnType<typeof animate> | null = null;
    let delayTimer: number | null = null;

    const runAnimation = () => {
      controls = animate(startVal, value, {
        duration,
        ease: EASE_EMPHASIS,
        onUpdate: (latest) => {
          setDisplay(
            Number.isInteger(value) ? Math.round(latest) : Math.round(latest * 10) / 10
          );
        },
        onComplete: () => {
          setDisplay(value);
        },
      });
    };

    if (delay > 0) {
      delayTimer = window.setTimeout(runAnimation, delay * 1000);
    } else {
      runAnimation();
    }

    return () => {
      if (delayTimer !== null) window.clearTimeout(delayTimer);
      controls?.stop();
    };
  }, [value, duration, delay, prefersReducedMotion]);

  const formatted = Number.isInteger(value)
    ? String(Math.round(display))
    : display.toFixed(1);

  return <span className={`tabular-nums ${className}`}>{formatted}</span>;
}
