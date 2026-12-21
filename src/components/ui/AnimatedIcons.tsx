import { motion } from 'framer-motion';
import { EASE_PREMIUM } from '../../constants/motion';

interface AnimatedIconProps {
  className?: string;
  strokeWidth?: number;
}

export function AnimatedCheckSvg({
  className = 'h-4 w-4',
  strokeWidth = 2.4,
}: AnimatedIconProps) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <motion.path
        d="M3.2 8.4L6.5 11.7L12.8 4.8"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: 0, opacity: 0 }}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{ duration: 0.26, ease: EASE_PREMIUM }}
      />
    </svg>
  );
}

export function AnimatedCrossSvg({
  className = 'h-4 w-4',
  strokeWidth = 2.4,
}: AnimatedIconProps) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <motion.path
        d="M4.2 4.2L11.8 11.8"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        initial={{ pathLength: 0, opacity: 0 }}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{ duration: 0.16, ease: EASE_PREMIUM }}
      />
      <motion.path
        d="M11.8 4.2L4.2 11.8"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        initial={{ pathLength: 0, opacity: 0 }}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{ duration: 0.16, delay: 0.1, ease: EASE_PREMIUM }}
      />
    </svg>
  );
}

interface AnimatedPulseDotProps {
  colorClass?: string;
  pingClass?: string;
  sizeClass?: string;
  className?: string;
}

export function AnimatedPulseDot({
  colorClass = 'bg-indigo-500',
  pingClass = 'bg-indigo-400',
  sizeClass = 'h-2 w-2',
  className = '',
}: AnimatedPulseDotProps) {
  return (
    <span
      aria-hidden="true"
      className={`relative inline-flex ${sizeClass} ${className}`}
    >
      <span
        className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-70 ${pingClass}`}
      />
      <span className={`relative inline-flex rounded-full ${sizeClass} ${colorClass}`} />
    </span>
  );
}
