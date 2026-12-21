import { useCallback, useEffect, useState } from 'react';
import { flushSync } from 'react-dom';

export type ThemeMode = 'light' | 'dark';

export interface ThemeToggleOrigin {
  x: number;
  y: number;
}

const THEME_KEY = 'quizlab_theme_mode';

interface ViewTransitionLike {
  ready: Promise<void>;
}

type DocumentWithViewTransition = Document & {
  startViewTransition?: (updateCallback: () => void) => ViewTransitionLike;
};

function applyThemeToDocument(theme: ThemeMode) {
  const root = document.documentElement;
  if (theme === 'dark') {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Ignore storage errors
  }
}

export function useTheme() {
  const [theme, setTheme] = useState<ThemeMode>(() => {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      if (saved === 'light' || saved === 'dark') return saved;
    } catch {
      // Ignore
    }
    return 'light';
  });

  useEffect(() => {
    applyThemeToDocument(theme);
  }, [theme]);

  const toggleTheme = useCallback((origin?: ThemeToggleOrigin) => {
    const nextTheme: ThemeMode = theme === 'light' ? 'dark' : 'light';

    const prefersReduced =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const doc = typeof document !== 'undefined' ? (document as DocumentWithViewTransition) : null;
    const canAnimateViewTransition =
      Boolean(doc?.startViewTransition) &&
      !prefersReduced &&
      typeof document.documentElement.animate === 'function' &&
      typeof window !== 'undefined';

    if (!canAnimateViewTransition || !doc?.startViewTransition) {
      setTheme(nextTheme);
      return;
    }

    const x = origin?.x ?? window.innerWidth - 36;
    const y = origin?.y ?? 28;
    const maxRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );

    try {
      const transition = doc.startViewTransition(() => {
        flushSync(() => {
          setTheme(nextTheme);
        });
        applyThemeToDocument(nextTheme);
      });

      transition.ready
        .then(() => {
          document.documentElement.animate(
            {
              clipPath: [
                `circle(0px at ${x}px ${y}px)`,
                `circle(${maxRadius}px at ${x}px ${y}px)`,
              ],
            },
            {
              duration: 480,
              easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
              pseudoElement: '::view-transition-new(root)',
            }
          );
        })
        .catch(() => {
          // Gracefully ignore interrupted transitions
        });
    } catch {
      setTheme(nextTheme);
    }
  }, [theme]);

  return { theme, toggleTheme };
}
