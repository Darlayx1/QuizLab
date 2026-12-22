import { motion } from 'framer-motion';
import { Play } from 'lucide-react';
import { EASE_PREMIUM, PAGE_VARIANTS, SPRING_SNAPPY } from '../../constants/motion';
import { getQuizUiText } from '../../constants/quizLabels';
import type { GeneratedQuiz } from '../../types/quiz';
import { Studio3DMotionStage } from '../loading/studio3d/Studio3DMotionStage';

interface QuizPreparationPageProps {
  quiz: GeneratedQuiz;
  onStart: () => void;
  onCancel: () => void;
}

/**
 * Serene, minimalist quiz preparation screen displayed between AI loading
 * and active quiz taking so timers never start abruptly.
 * Intentionally restrained to 5 focal elements: standing 3D object, title,
 * short description, Start button, and Cancel button.
 */
export function QuizPreparationPage({
  quiz,
  onStart,
  onCancel,
}: QuizPreparationPageProps) {
  const ui = getQuizUiText(quiz.language);
  const description = quiz.summary.trim() || ui.readyFallbackSummary;

  return (
    <motion.section
      variants={PAGE_VARIANTS}
      initial="initial"
      animate="animate"
      exit="exit"
      className="mx-auto flex min-h-[calc(100dvh-4.5rem)] w-full max-w-xl flex-col items-center justify-center px-4 py-6 sm:min-h-[calc(100dvh-5rem)] sm:px-6 sm:py-10"
    >
      <div className="surface-section w-full !border-b-0 text-center sm:px-10 sm:py-10">
        {/* Poised Standing 3D Quiz Monolith */}
        <motion.div
          initial={{ opacity: 0, y: 10, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.5, ease: EASE_PREMIUM }}
          className="mx-auto mb-5 w-full max-w-[290px] sm:mb-6 sm:max-w-[330px]"
        >
          <Studio3DMotionStage mode="ready" className="h-[222px] sm:h-[258px]" />
        </motion.div>

        {/* Title & Short Description */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.42, delay: 0.08, ease: EASE_PREMIUM }}
          className="mx-auto max-w-md"
        >
          <h1 className="font-display text-2xl font-bold tracking-tight text-zinc-950 text-balance sm:text-[28px] sm:leading-tight dark:text-zinc-50">
            {quiz.title}
          </h1>

          <p className="mt-3 text-sm leading-relaxed text-zinc-500 text-pretty sm:text-[15px] dark:text-zinc-400">
            {description}
          </p>
        </motion.div>

        {/* Primary Start & Quiet Cancel Actions */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.15, ease: EASE_PREMIUM }}
          className="mx-auto mt-8 flex w-full max-w-sm flex-col gap-2.5 sm:mt-9 sm:max-w-none sm:flex-row-reverse sm:items-center sm:justify-center sm:gap-3"
        >
          <motion.button
            type="button"
            whileHover={{ scale: 1.018 }}
            whileTap={{ scale: 0.975 }}
            transition={SPRING_SNAPPY}
            onClick={onStart}
            className="cta-shimmer group inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-zinc-950 px-7 py-3 text-sm font-semibold text-white transition-colors hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-canvas)] sm:w-auto sm:min-w-[172px] dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200"
          >
            <Play className="h-4 w-4 fill-current transition-transform duration-200 group-hover:translate-x-0.5" />
            <span>{ui.readyStartAction}</span>
          </motion.button>

          <motion.button
            type="button"
            whileHover={{ scale: 1.015 }}
            whileTap={{ scale: 0.975 }}
            transition={SPRING_SNAPPY}
            onClick={onCancel}
            className="surface-control inline-flex min-h-[48px] w-full items-center justify-center rounded-2xl px-6 py-3 text-sm font-semibold text-zinc-600 transition-colors hover:bg-zinc-200/80 hover:text-zinc-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 sm:w-auto sm:min-w-[132px] dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-zinc-50"
          >
            {ui.readyCancelAction}
          </motion.button>
        </motion.div>
      </div>
    </motion.section>
  );
}
