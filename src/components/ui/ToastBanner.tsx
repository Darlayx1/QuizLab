import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { SPRING_BOUNCY, SPRING_SNAPPY } from '../../constants/motion';

export type ToastTone = 'error' | 'success' | 'info';

interface ToastBannerProps {
  message: string | null;
  tone?: ToastTone;
  autoDismissMs?: number;
  onDismiss: () => void;
}

const TONE_STYLES: Record<
  ToastTone,
  { container: string; icon: typeof AlertCircle; iconColor: string; bar: string; close: string }
> = {
  error: {
    container:
      'border-rose-200/80 bg-rose-50/85 text-rose-800 dark:border-rose-500/30 dark:bg-rose-950/50 dark:text-rose-200',
    icon: AlertCircle,
    iconColor: 'text-rose-500 dark:text-rose-400',
    bar: 'bg-rose-400/70',
    close: 'text-rose-600 hover:bg-rose-100 focus-visible:ring-rose-500 dark:text-rose-400 dark:hover:bg-rose-900/50',
  },
  success: {
    container:
      'border-emerald-200/80 bg-emerald-50/85 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-950/50 dark:text-emerald-200',
    icon: CheckCircle2,
    iconColor: 'text-emerald-500 dark:text-emerald-400',
    bar: 'bg-emerald-400/70',
    close: 'text-emerald-600 hover:bg-emerald-100 focus-visible:ring-emerald-500 dark:text-emerald-400 dark:hover:bg-emerald-900/50',
  },
  info: {
    container:
      'border-indigo-200/80 bg-indigo-50/85 text-indigo-800 dark:border-indigo-500/30 dark:bg-indigo-950/50 dark:text-indigo-200',
    icon: Info,
    iconColor: 'text-indigo-500 dark:text-indigo-400',
    bar: 'bg-indigo-400/70',
    close: 'text-indigo-600 hover:bg-indigo-100 focus-visible:ring-indigo-500 dark:text-indigo-400 dark:hover:bg-indigo-900/50',
  },
};

export function ToastBanner({
  message,
  tone = 'error',
  autoDismissMs,
  onDismiss,
}: ToastBannerProps) {
  const style = TONE_STYLES[tone];
  const Icon = style.icon;

  return (
    <AnimatePresence>
      {message && (
        <motion.div
          role={tone === 'error' ? 'alert' : 'status'}
          aria-live={tone === 'error' ? 'assertive' : 'polite'}
          initial={{ opacity: 0, y: -12, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -10, scale: 0.97 }}
          transition={SPRING_SNAPPY}
          drag="y"
          dragConstraints={{ top: 0, bottom: 0 }}
          dragElastic={{ top: 0.4, bottom: 0.05 }}
          onDragEnd={(_, info) => {
            if (info.offset.y < -36) onDismiss();
          }}
          className={`relative mb-5 flex items-start gap-3 overflow-hidden rounded-2xl border px-4 py-3.5 text-sm ${style.container}`}
        >
          <motion.span
            initial={{ scale: 0.5, rotate: -10 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={SPRING_BOUNCY}
            className="mt-0.5 shrink-0"
          >
            <Icon className={`h-4 w-4 ${style.iconColor}`} />
          </motion.span>
          <p className="flex-1 leading-relaxed">{message}</p>
          <motion.button
            whileHover={{ scale: 1.08 }}
            whileTap={{ scale: 0.9 }}
            transition={SPRING_SNAPPY}
            type="button"
            onClick={onDismiss}
            aria-label="Tutup pesan"
            className={`rounded-lg p-1 transition-colors focus-visible:outline-none focus-visible:ring-2 ${style.close}`}
          >
            <X className="h-4 w-4" />
          </motion.button>

          {autoDismissMs && autoDismissMs > 0 && (
            <motion.div
              aria-hidden="true"
              initial={{ scaleX: 1 }}
              animate={{ scaleX: 0 }}
              transition={{ duration: autoDismissMs / 1000, ease: 'linear' }}
              style={{ transformOrigin: 'left' }}
              className={`absolute inset-x-0 bottom-0 h-[2px] ${style.bar}`}
            />
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
