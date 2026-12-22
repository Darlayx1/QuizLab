import { useEffect, useRef } from 'react';
import { usePointerCapabilities } from '../../../hooks/usePointerCapabilities';
import { clamp, lerp } from './math3d';
import { renderStudio3DScene, type Studio3DSceneMode } from './scenes';

interface Studio3DMotionStageProps {
  mode: Studio3DSceneMode;
  className?: string;
}

function readIsDark(): boolean {
  if (typeof document === 'undefined') return false;
  return document.documentElement.classList.contains('dark');
}

/**
 * Responsive HiDPI Canvas stage hosting QuizLab's procedural 3D motion graphics.
 * - Zero external WebGL/3D bundle overhead
 * - Automatic Light/Dark theme synchronization
 * - Pauses when tab is hidden; renders crisp static hero frame on prefers-reduced-motion
 * - Graceful no-op fallback in jsdom / environments without Canvas 2D
 */
export function Studio3DMotionStage({ mode, className = '' }: Studio3DMotionStageProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { hasFinePointer, prefersReducedMotion } = usePointerCapabilities();

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    let ctx: CanvasRenderingContext2D | null = null;
    try {
      ctx = canvas.getContext('2d');
    } catch {
      ctx = null;
    }
    if (!ctx) return;

    let width = container.clientWidth || 280;
    let height = container.clientHeight || 220;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let isDark = readIsDark();

    // Smooth damped pointer micro-tilt for poised 'ready' stage on desktop
    let targetPtrX = 0;
    let targetPtrY = 0;
    let currentPtrX = 0;
    let currentPtrY = 0;

    const resizeCanvas = () => {
      const rect = container.getBoundingClientRect();
      width = Math.max(120, Math.round(rect.width || container.clientWidth || 280));
      height = Math.max(120, Math.round(rect.height || container.clientHeight || 220));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
    };

    resizeCanvas();

    const drawFrame = (timeSec: number) => {
      if (!ctx) return;
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);
      renderStudio3DScene(mode, {
        ctx,
        width,
        height,
        timeSec,
        isDark,
        pointerX: currentPtrX,
        pointerY: currentPtrY,
      });
      ctx.restore();
    };

    // Observe theme class changes on <html> for instant light/dark adaptation
    const themeObserver =
      typeof MutationObserver !== 'undefined'
        ? new MutationObserver(() => {
            isDark = readIsDark();
            if (prefersReducedMotion) {
              drawFrame(1.4);
            }
          })
        : null;
    themeObserver?.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });

    // Observe container dimension changes cleanly across responsive breakpoints
    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            resizeCanvas();
            if (prefersReducedMotion) {
              drawFrame(1.4);
            }
          })
        : null;
    resizeObserver?.observe(container);

    const handlePointerMove = (e: PointerEvent) => {
      if (mode !== 'ready' || !hasFinePointer) return;
      const nx = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      const ny = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
      targetPtrX = clamp(nx, -1, 1);
      targetPtrY = clamp(ny, -1, 1);
    };

    const handlePointerLeave = () => {
      targetPtrX = 0;
      targetPtrY = 0;
    };

    if (mode === 'ready' && hasFinePointer && !prefersReducedMotion) {
      window.addEventListener('pointermove', handlePointerMove, { passive: true });
      window.addEventListener('pointerleave', handlePointerLeave);
    }

    // Reduced motion: render one sculpted static hero frame
    if (prefersReducedMotion) {
      drawFrame(mode === 'evaluating' ? 0.72 : 1.35);
      return () => {
        themeObserver?.disconnect();
        resizeObserver?.disconnect();
      };
    }

    let rafId = 0;
    let lastNow = performance.now();
    let elapsedSec = mode === 'ready' ? 0.4 : 0.8;

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - lastNow) / 1000));
      lastNow = now;

      if (!document.hidden) {
        elapsedSec += dt;
        const smoothing = 1 - Math.exp(-dt * 5.5);
        currentPtrX = lerp(currentPtrX, targetPtrX, smoothing);
        currentPtrY = lerp(currentPtrY, targetPtrY, smoothing);
        drawFrame(elapsedSec);
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      themeObserver?.disconnect();
      resizeObserver?.disconnect();
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerleave', handlePointerLeave);
    };
  }, [mode, hasFinePointer, prefersReducedMotion]);

  return (
    <div
      ref={containerRef}
      data-testid={`studio-3d-stage-${mode}`}
      aria-hidden="true"
      className={`relative mx-auto w-full select-none ${className}`}
    >
      <canvas ref={canvasRef} className="block h-full w-full" />
    </div>
  );
}
