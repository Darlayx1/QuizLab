import { useEffect, useState } from 'react';

export interface PointerCapabilities {
  hasFinePointer: boolean;
  prefersReducedMotion: boolean;
}

function readCapabilities(): PointerCapabilities {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return { hasFinePointer: false, prefersReducedMotion: false };
  }
  return {
    hasFinePointer: window.matchMedia('(pointer: fine)').matches,
    prefersReducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  };
}

export function usePointerCapabilities(): PointerCapabilities {
  const [caps, setCaps] = useState<PointerCapabilities>(() => readCapabilities());

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;

    const pointerMq = window.matchMedia('(pointer: fine)');
    const motionMq = window.matchMedia('(prefers-reduced-motion: reduce)');

    const sync = () => {
      setCaps({
        hasFinePointer: pointerMq.matches,
        prefersReducedMotion: motionMq.matches,
      });
    };

    sync();

    const add = (mq: MediaQueryList) => {
      if (typeof mq.addEventListener === 'function') {
        mq.addEventListener('change', sync);
      } else if (typeof mq.addListener === 'function') {
        mq.addListener(sync);
      }
    };

    const remove = (mq: MediaQueryList) => {
      if (typeof mq.removeEventListener === 'function') {
        mq.removeEventListener('change', sync);
      } else if (typeof mq.removeListener === 'function') {
        mq.removeListener(sync);
      }
    };

    add(pointerMq);
    add(motionMq);
    return () => {
      remove(pointerMq);
      remove(motionMq);
    };
  }, []);

  return caps;
}
