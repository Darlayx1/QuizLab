import { AnimatePresence, animate, motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { SPRING_SNAPPY } from '../../constants/motion';

interface RollingNumberProps {
  value: string | number;
  className?: string;
}

export function RollingNumber({ value, className = '' }: RollingNumberProps) {
  const strVal = String(value);
  return (
    <span className={`inline-flex overflow-hidden align-baseline ${className}`}>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={strVal}
          initial={{ y: 10, opacity: 0, scale: 0.94 }}
          animate={{ y: 0, opacity: 1, scale: 1 }}
          exit={{ y: -10, opacity: 0, scale: 0.94 }}
          transition={SPRING_SNAPPY}
          className="inline-block tabular-nums"
        >
          {strVal}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

interface CountUpNumberProps {
  value: number;
  className?: string;
  duration?: number;
}

export function CountUpNumber({
  value,
  className = '',
  duration = 0.85,
}: CountUpNumberProps) {
  const [display, setDisplay] = useState(value);
  const prevRef = useRef<number | null>(null);

  useEffect(() => {
    const startVal = prevRef.current === null ? 0 : prevRef.current;
    prevRef.current = value;

    if (startVal === value) {
      setDisplay(value);
      return;
    }

    const controls = animate(startVal, value, {
      duration,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (latest) => {
        setDisplay(Number.isInteger(value) ? Math.round(latest) : Math.round(latest * 10) / 10);
      },
      onComplete: () => {
        setDisplay(value);
      },
    });

    return () => controls.stop();
  }, [value, duration]);

  const formatted = Number.isInteger(value)
    ? String(Math.round(display))
    : display.toFixed(1);

  return <span className={`tabular-nums ${className}`}>{formatted}</span>;
}
