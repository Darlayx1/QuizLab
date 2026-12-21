import { type HTMLAttributes, type PointerEvent, useRef } from 'react';
import { usePointerCapabilities } from '../../hooks/usePointerCapabilities';

interface SpotlightSurfaceProps extends HTMLAttributes<HTMLDivElement> {
  disabled?: boolean;
}

/**
 * Zero-re-render flat luminous spotlight surface that subtly follows a fine pointer on desktop.
 * Automatically disabled on touch devices and prefers-reduced-motion.
 */
export function SpotlightSurface({
  className = '',
  disabled = false,
  onPointerMove,
  onPointerLeave,
  children,
  ...rest
}: SpotlightSurfaceProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const { hasFinePointer, prefersReducedMotion } = usePointerCapabilities();
  const active = !disabled && hasFinePointer && !prefersReducedMotion;

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (active && containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      containerRef.current.style.setProperty('--spot-x', `${x}px`);
      containerRef.current.style.setProperty('--spot-y', `${y}px`);
      containerRef.current.style.setProperty('--spot-opacity', '1');
    }
    onPointerMove?.(e);
  };

  const handlePointerLeave = (e: PointerEvent<HTMLDivElement>) => {
    if (containerRef.current) {
      containerRef.current.style.setProperty('--spot-opacity', '0');
    }
    onPointerLeave?.(e);
  };

  return (
    <div
      ref={containerRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={`${active ? 'spotlight-surface' : ''} ${className}`}
      {...rest}
    >
      {children}
    </div>
  );
}
