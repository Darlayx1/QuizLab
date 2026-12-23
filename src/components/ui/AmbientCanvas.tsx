import { motion, useMotionValue, useSpring } from 'framer-motion';
import { useEffect } from 'react';
import { usePointerCapabilities } from '../../hooks/usePointerCapabilities';
import type { ScoreTone } from '../../services/gradingService';
import type { AppStep, DifficultyLevel, QuizType, StudyMode } from '../../types/quiz';

interface AmbientCanvasProps {
  step: AppStep;
  quizType: QuizType;
  difficulty: DifficultyLevel | null;
  studyMode: StudyMode;
  resultScoreTone?: ScoreTone | null;
  timerUrgency?: 'normal' | 'warning' | 'critical';
  overlayView?: 'api-bank' | 'explore' | null;
}

interface AmbientPalette {
  primary: string;
  secondary: string;
  accent: string;
}

function resolvePalette({
  step,
  quizType,
  difficulty,
  studyMode,
  resultScoreTone,
  overlayView,
}: AmbientCanvasProps): AmbientPalette {
  if (overlayView === 'explore') {
    return {
      primary: 'bg-violet-400/[0.09] dark:bg-violet-500/[0.15]',
      secondary: 'bg-indigo-400/[0.08] dark:bg-indigo-500/[0.14]',
      accent: 'bg-sky-300/[0.07] dark:bg-sky-500/[0.11]',
    };
  }
  if (overlayView === 'api-bank') {
    return {
      primary: 'bg-indigo-400/[0.08] dark:bg-indigo-500/[0.15]',
      secondary: 'bg-emerald-400/[0.07] dark:bg-emerald-500/[0.13]',
      accent: 'bg-sky-300/[0.06] dark:bg-sky-500/[0.10]',
    };
  }
  if (step === 'generating') {
    return {
      primary: 'bg-indigo-400/[0.09] dark:bg-sky-500/[0.13]',
      secondary: 'bg-sky-400/[0.08] dark:bg-indigo-500/[0.13]',
      accent: 'bg-sky-300/[0.065] dark:bg-cyan-500/[0.09]',
    };
  }
  if (step === 'ready') {
    return {
      primary: 'bg-indigo-300/[0.07] dark:bg-sky-500/[0.10]',
      secondary: 'bg-emerald-300/[0.055] dark:bg-emerald-500/[0.08]',
      accent: 'bg-sky-300/[0.05] dark:bg-indigo-500/[0.08]',
    };
  }
  if (step === 'evaluating') {
    return {
      primary: 'bg-emerald-400/[0.08] dark:bg-emerald-500/[0.15]',
      secondary: 'bg-indigo-400/[0.075] dark:bg-indigo-500/[0.13]',
      accent: 'bg-teal-300/[0.065] dark:bg-teal-500/[0.10]',
    };
  }
  if (step === 'results') {
    if (resultScoreTone === 'emerald') {
      return {
        primary: 'bg-emerald-400/[0.085] dark:bg-emerald-500/[0.15]',
        secondary: 'bg-amber-300/[0.065] dark:bg-amber-400/[0.10]',
        accent: 'bg-indigo-300/[0.06] dark:bg-indigo-500/[0.10]',
      };
    }
    if (resultScoreTone === 'indigo' || resultScoreTone === 'sky') {
      return {
        primary: 'bg-indigo-400/[0.075] dark:bg-indigo-500/[0.14]',
        secondary: 'bg-sky-400/[0.065] dark:bg-sky-500/[0.11]',
        accent: 'bg-emerald-300/[0.05] dark:bg-emerald-500/[0.09]',
      };
    }
    if (resultScoreTone === 'amber') {
      return {
        primary: 'bg-amber-400/[0.075] dark:bg-amber-500/[0.13]',
        secondary: 'bg-orange-300/[0.055] dark:bg-orange-500/[0.10]',
        accent: 'bg-indigo-300/[0.05] dark:bg-indigo-500/[0.09]',
      };
    }
    if (resultScoreTone === 'rose') {
      return {
        primary: 'bg-rose-400/[0.07] dark:bg-rose-500/[0.13]',
        secondary: 'bg-amber-300/[0.055] dark:bg-amber-500/[0.09]',
        accent: 'bg-indigo-300/[0.05] dark:bg-indigo-500/[0.08]',
      };
    }
    return {
      primary: 'bg-emerald-400/[0.065] dark:bg-emerald-500/[0.12]',
      secondary: 'bg-indigo-400/[0.065] dark:bg-indigo-500/[0.12]',
      accent: 'bg-sky-300/[0.05] dark:bg-sky-500/[0.08]',
    };
  }
  if (step === 'config' || step === 'taking') {
    if (difficulty !== null && difficulty >= 9) {
      return {
        primary: 'bg-rose-400/[0.075] dark:bg-rose-500/[0.15]',
        secondary: 'bg-amber-400/[0.065] dark:bg-amber-500/[0.11]',
        accent: 'bg-fuchsia-300/[0.055] dark:bg-fuchsia-500/[0.09]',
      };
    }
    if (difficulty !== null && difficulty >= 7) {
      return {
        primary: 'bg-amber-400/[0.075] dark:bg-amber-500/[0.14]',
        secondary: 'bg-orange-300/[0.055] dark:bg-orange-500/[0.10]',
        accent: 'bg-indigo-300/[0.05] dark:bg-indigo-500/[0.09]',
      };
    }
    if (studyMode === 'learning') {
      return {
        primary: 'bg-emerald-400/[0.07] dark:bg-emerald-500/[0.13]',
        secondary: 'bg-teal-300/[0.06] dark:bg-teal-500/[0.10]',
        accent: 'bg-indigo-300/[0.05] dark:bg-indigo-500/[0.09]',
      };
    }
    if (quizType === 'true_false') {
      return {
        primary: 'bg-sky-400/[0.07] dark:bg-sky-500/[0.13]',
        secondary: 'bg-cyan-300/[0.055] dark:bg-cyan-500/[0.10]',
        accent: 'bg-indigo-300/[0.05] dark:bg-indigo-500/[0.09]',
      };
    }
    if (quizType === 'ordering') {
      return {
        primary: 'bg-amber-400/[0.07] dark:bg-amber-500/[0.13]',
        secondary: 'bg-orange-300/[0.055] dark:bg-orange-500/[0.09]',
        accent: 'bg-rose-300/[0.045] dark:bg-rose-500/[0.08]',
      };
    }
    if (quizType === 'matching') {
      return {
        primary: 'bg-emerald-400/[0.07] dark:bg-emerald-500/[0.13]',
        secondary: 'bg-sky-300/[0.055] dark:bg-sky-500/[0.09]',
        accent: 'bg-teal-300/[0.05] dark:bg-teal-500/[0.09]',
      };
    }
    if (quizType === 'odd_one_out') {
      return {
        primary: 'bg-rose-400/[0.07] dark:bg-rose-500/[0.13]',
        secondary: 'bg-pink-300/[0.055] dark:bg-pink-500/[0.10]',
        accent: 'bg-indigo-300/[0.05] dark:bg-indigo-500/[0.09]',
      };
    }
    if (quizType === 'categorization') {
      return {
        primary: 'bg-teal-400/[0.07] dark:bg-teal-500/[0.13]',
        secondary: 'bg-emerald-300/[0.055] dark:bg-emerald-500/[0.10]',
        accent: 'bg-indigo-300/[0.05] dark:bg-indigo-500/[0.09]',
      };
    }
    if (quizType === 'cloze') {
      return {
        primary: 'bg-cyan-400/[0.07] dark:bg-cyan-500/[0.13]',
        secondary: 'bg-sky-300/[0.055] dark:bg-sky-500/[0.10]',
        accent: 'bg-indigo-300/[0.05] dark:bg-indigo-500/[0.09]',
      };
    }
    if (quizType === 'assertion_reason') {
      return {
        primary: 'bg-blue-400/[0.07] dark:bg-blue-500/[0.13]',
        secondary: 'bg-indigo-300/[0.055] dark:bg-indigo-500/[0.10]',
        accent: 'bg-sky-300/[0.05] dark:bg-sky-500/[0.09]',
      };
    }
    if (quizType === 'scale_estimation') {
      return {
        primary: 'bg-orange-400/[0.07] dark:bg-orange-500/[0.13]',
        secondary: 'bg-amber-300/[0.055] dark:bg-amber-500/[0.10]',
        accent: 'bg-emerald-300/[0.045] dark:bg-emerald-500/[0.08]',
      };
    }
    if (quizType === 'essay' || quizType === 'short_answer') {
      return {
        primary: 'bg-violet-400/[0.075] dark:bg-violet-500/[0.14]',
        secondary: 'bg-fuchsia-300/[0.06] dark:bg-fuchsia-500/[0.10]',
        accent: 'bg-indigo-300/[0.05] dark:bg-indigo-500/[0.09]',
      };
    }
  }

  return {
    primary: 'bg-indigo-400/[0.07] dark:bg-indigo-500/[0.14]',
    secondary: 'bg-violet-400/[0.06] dark:bg-violet-500/[0.11]',
    accent: 'bg-sky-300/[0.05] dark:bg-sky-500/[0.09]',
  };
}

export function AmbientCanvas(props: AmbientCanvasProps) {
  const palette = resolvePalette(props);
  const { hasFinePointer, prefersReducedMotion } = usePointerCapabilities();
  const enableParallax = hasFinePointer && !prefersReducedMotion;

  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const parallaxX = useSpring(rawX, { stiffness: 45, damping: 24, mass: 1.2 });
  const parallaxY = useSpring(rawY, { stiffness: 45, damping: 24, mass: 1.2 });

  useEffect(() => {
    if (!enableParallax || typeof window === 'undefined') {
      rawX.set(0);
      rawY.set(0);
      return;
    }

    const onPointerMove = (e: PointerEvent) => {
      const nx = e.clientX / Math.max(1, window.innerWidth) - 0.5;
      const ny = e.clientY / Math.max(1, window.innerHeight) - 0.5;
      rawX.set(nx * 22);
      rawY.set(ny * 16);
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    return () => window.removeEventListener('pointermove', onPointerMove);
  }, [enableParallax, rawX, rawY]);

  const isCriticalTaking = props.step === 'taking' && props.timerUrgency === 'critical';

  return (
    <div
      aria-hidden="true"
      data-testid="ambient-canvas"
      data-score-tone={props.resultScoreTone ?? ''}
      data-timer-urgency={props.timerUrgency ?? 'normal'}
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden select-none"
    >
      {/* Ultra-Subtle Studio Dot-Grid Texture */}
      <div className="studio-dot-grid absolute inset-0 opacity-60 dark:opacity-50" />

      {/* Organic Living Aurora Blobs with Gentle Desktop Pointer Parallax */}
      <motion.div
        style={enableParallax ? { x: parallaxX, y: parallaxY } : undefined}
        className="absolute inset-0"
      >
        {/* Top-Center Soft Aurora Wash */}
        <div
          className={`animate-ambient-1 absolute -top-36 left-1/2 h-[440px] w-[min(96vw,880px)] -translate-x-1/2 rounded-full blur-3xl transition-colors duration-1000 ${palette.primary}`}
        />

        {/* Right Mid-Lower Organic Glow */}
        <div
          className={`animate-ambient-2 absolute -right-28 top-[30%] h-[380px] w-[380px] rounded-full blur-3xl transition-colors duration-1000 ${palette.secondary}`}
        />

        {/* Left Lower Soft Accent Glow */}
        <div
          className={`animate-ambient-3 absolute -bottom-32 -left-24 h-[350px] w-[350px] rounded-full blur-3xl transition-colors duration-1000 ${palette.accent}`}
        />
      </motion.div>

      {/* Critical Countdown Soft Breathing Vignette */}
      {isCriticalTaking && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: [0.18, 0.45, 0.18] }}
          exit={{ opacity: 0 }}
          transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_58%,rgba(244,63,94,0.16)_100%)] dark:bg-[radial-gradient(ellipse_at_center,transparent_55%,rgba(244,63,94,0.22)_100%)]"
        />
      )}
    </div>
  );
}
