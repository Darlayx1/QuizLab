import type { AppStep, DifficultyLevel, QuizType, StudyMode } from '../../types/quiz';

interface AmbientCanvasProps {
  step: AppStep;
  quizType: QuizType;
  difficulty: DifficultyLevel | null;
  studyMode: StudyMode;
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
}: AmbientCanvasProps): AmbientPalette {
  if (step === 'generating') {
    return {
      primary: 'bg-indigo-400/[0.08] dark:bg-indigo-500/[0.14]',
      secondary: 'bg-violet-400/[0.07] dark:bg-violet-500/[0.12]',
      accent: 'bg-sky-300/[0.06] dark:bg-sky-500/[0.09]',
    };
  }
  if (step === 'evaluating') {
    return {
      primary: 'bg-emerald-400/[0.07] dark:bg-emerald-500/[0.13]',
      secondary: 'bg-indigo-400/[0.07] dark:bg-indigo-500/[0.12]',
      accent: 'bg-teal-300/[0.06] dark:bg-teal-500/[0.09]',
    };
  }
  if (step === 'results') {
    return {
      primary: 'bg-emerald-400/[0.06] dark:bg-emerald-500/[0.11]',
      secondary: 'bg-indigo-400/[0.06] dark:bg-indigo-500/[0.11]',
      accent: 'bg-sky-300/[0.05] dark:bg-sky-500/[0.08]',
    };
  }
  if (step === 'config' || step === 'taking') {
    if (difficulty !== null && difficulty >= 9) {
      return {
        primary: 'bg-rose-400/[0.07] dark:bg-rose-500/[0.14]',
        secondary: 'bg-amber-400/[0.06] dark:bg-amber-500/[0.10]',
        accent: 'bg-fuchsia-300/[0.05] dark:bg-fuchsia-500/[0.09]',
      };
    }
    if (difficulty !== null && difficulty >= 7) {
      return {
        primary: 'bg-amber-400/[0.07] dark:bg-amber-500/[0.13]',
        secondary: 'bg-orange-300/[0.05] dark:bg-orange-500/[0.10]',
        accent: 'bg-indigo-300/[0.05] dark:bg-indigo-500/[0.09]',
      };
    }
    if (studyMode === 'learning') {
      return {
        primary: 'bg-emerald-400/[0.065] dark:bg-emerald-500/[0.12]',
        secondary: 'bg-teal-300/[0.055] dark:bg-teal-500/[0.10]',
        accent: 'bg-indigo-300/[0.05] dark:bg-indigo-500/[0.09]',
      };
    }
    if (quizType === 'true_false') {
      return {
        primary: 'bg-sky-400/[0.065] dark:bg-sky-500/[0.12]',
        secondary: 'bg-cyan-300/[0.055] dark:bg-cyan-500/[0.10]',
        accent: 'bg-indigo-300/[0.05] dark:bg-indigo-500/[0.09]',
      };
    }
    if (quizType === 'ordering') {
      return {
        primary: 'bg-amber-400/[0.065] dark:bg-amber-500/[0.12]',
        secondary: 'bg-orange-300/[0.05] dark:bg-orange-500/[0.09]',
        accent: 'bg-rose-300/[0.045] dark:bg-rose-500/[0.08]',
      };
    }
    if (quizType === 'matching') {
      return {
        primary: 'bg-emerald-400/[0.065] dark:bg-emerald-500/[0.12]',
        secondary: 'bg-sky-300/[0.05] dark:bg-sky-500/[0.09]',
        accent: 'bg-teal-300/[0.05] dark:bg-teal-500/[0.09]',
      };
    }
    if (quizType === 'essay' || quizType === 'short_answer') {
      return {
        primary: 'bg-violet-400/[0.07] dark:bg-violet-500/[0.13]',
        secondary: 'bg-fuchsia-300/[0.055] dark:bg-fuchsia-500/[0.10]',
        accent: 'bg-indigo-300/[0.05] dark:bg-indigo-500/[0.09]',
      };
    }
  }

  return {
    primary: 'bg-indigo-400/[0.065] dark:bg-indigo-500/[0.13]',
    secondary: 'bg-violet-400/[0.055] dark:bg-violet-500/[0.10]',
    accent: 'bg-sky-300/[0.05] dark:bg-sky-500/[0.08]',
  };
}

export function AmbientCanvas(props: AmbientCanvasProps) {
  const palette = resolvePalette(props);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden select-none"
    >
      {/* Top-Center Soft Aurora Wash */}
      <div
        className={`animate-ambient-1 absolute -top-36 left-1/2 h-[420px] w-[min(96vw,860px)] -translate-x-1/2 rounded-full blur-3xl transition-colors duration-1000 ${palette.primary}`}
      />

      {/* Right Mid-Lower Organic Glow */}
      <div
        className={`animate-ambient-2 absolute -right-28 top-[32%] h-[360px] w-[360px] rounded-full blur-3xl transition-colors duration-1000 ${palette.secondary}`}
      />

      {/* Left Lower Soft Accent Glow */}
      <div
        className={`animate-ambient-3 absolute -bottom-32 -left-24 h-[340px] w-[340px] rounded-full blur-3xl transition-colors duration-1000 ${palette.accent}`}
      />
    </div>
  );
}
