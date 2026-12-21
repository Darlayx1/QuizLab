import { useEffect, useRef } from 'react';
import { usePointerCapabilities } from '../../hooks/usePointerCapabilities';

interface CelebrationCanvasProps {
  active: boolean;
  mode?: 'hero' | 'micro';
  intensity?: 'standard' | 'grand';
  className?: string;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  w: number;
  h: number;
  color: string;
  rotation: number;
  vr: number;
  alpha: number;
  decay: number;
  shape: 'ribbon' | 'circle' | 'diamond';
}

const STANDARD_COLORS = ['#6366F1', '#10B981', '#8B5CF6', '#38BDF8', '#34D399'];
const GRAND_COLORS = ['#10B981', '#6366F1', '#F59E0B', '#A855F7', '#38BDF8', '#FBBF24'];
const MICRO_COLORS = ['#10B981', '#34D399', '#6366F1', '#818CF8'];

/**
 * Lightweight HiDPI Canvas 2D celebration particle & ribbon burst.
 * Automatically skips when prefers-reduced-motion is enabled or canvas context is unavailable.
 */
export function CelebrationCanvas({
  active,
  mode = 'hero',
  intensity = 'standard',
  className = '',
}: CelebrationCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { prefersReducedMotion } = usePointerCapabilities();

  useEffect(() => {
    if (!active || prefersReducedMotion) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    let ctx: CanvasRenderingContext2D | null = null;
    try {
      ctx = canvas.getContext('2d');
    } catch {
      ctx = null;
    }
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = canvas.clientWidth || 480;
    const height = canvas.clientHeight || 220;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.scale(dpr, dpr);

    const palette =
      mode === 'micro'
        ? MICRO_COLORS
        : intensity === 'grand'
          ? GRAND_COLORS
          : STANDARD_COLORS;

    const particles: Particle[] = [];

    const spawnBurst = (originX: number, originY: number, count: number, power: number) => {
      const shapes: Particle['shape'][] = ['ribbon', 'circle', 'diamond'];
      for (let i = 0; i < count; i++) {
        const angle =
          mode === 'micro'
            ? (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45
            : -Math.PI * 0.85 + Math.random() * Math.PI * 0.7;
        const speed = (0.45 + Math.random() * 0.85) * power;
        const size = mode === 'micro' ? 2.5 + Math.random() * 2.5 : 3.5 + Math.random() * 4;
        particles.push({
          x: originX,
          y: originY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - (mode === 'hero' ? 1.4 : 0.4),
          size,
          w: size * (1.4 + Math.random() * 0.9),
          h: size * 0.55,
          color: palette[i % palette.length],
          rotation: Math.random() * Math.PI * 2,
          vr: (Math.random() - 0.5) * 0.22,
          alpha: 0.95,
          decay: mode === 'micro' ? 0.028 + Math.random() * 0.015 : 0.008 + Math.random() * 0.006,
          shape: shapes[i % shapes.length],
        });
      }
    };

    let secondWaveTimer: number | null = null;
    if (mode === 'micro') {
      spawnBurst(width * 0.5, height * 0.5, 16, 3.6);
    } else if (intensity === 'grand') {
      spawnBurst(width * 0.22, height * 0.42, 26, 6.2);
      spawnBurst(width * 0.78, height * 0.42, 26, 6.2);
      secondWaveTimer = window.setTimeout(() => {
        spawnBurst(width * 0.5, height * 0.34, 24, 5.4);
      }, 360);
    } else {
      spawnBurst(width * 0.72, height * 0.36, 26, 5.2);
      spawnBurst(width * 0.35, height * 0.44, 16, 4.6);
    }

    const gravity = mode === 'micro' ? 0.08 : 0.13;
    const drag = mode === 'micro' ? 0.93 : 0.975;
    let rafId = 0;

    const frame = () => {
      if (!ctx) return;
      ctx.clearRect(0, 0, width, height);

      let alive = 0;
      for (const p of particles) {
        if (p.alpha <= 0.01) continue;
        alive += 1;
        p.vx *= drag;
        p.vy = p.vy * drag + gravity;
        p.x += p.vx;
        p.y += p.vy;
        p.rotation += p.vr;
        p.alpha = Math.max(0, p.alpha - p.decay);

        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.fillStyle = p.color;

        if (p.shape === 'ribbon') {
          ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        } else if (p.shape === 'circle') {
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.5, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.moveTo(0, -p.size * 0.65);
          ctx.lineTo(p.size * 0.5, 0);
          ctx.lineTo(0, p.size * 0.65);
          ctx.lineTo(-p.size * 0.5, 0);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }

      if (alive > 0) {
        rafId = window.requestAnimationFrame(frame);
      } else {
        ctx.clearRect(0, 0, width, height);
      }
    };

    rafId = window.requestAnimationFrame(frame);

    return () => {
      window.cancelAnimationFrame(rafId);
      if (secondWaveTimer !== null) window.clearTimeout(secondWaveTimer);
    };
  }, [active, mode, intensity, prefersReducedMotion]);

  if (!active || prefersReducedMotion) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      data-testid="celebration-canvas"
      className={`pointer-events-none absolute inset-0 h-full w-full ${className}`}
    />
  );
}
