import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertOctagon,
  ArrowLeft,
  KeyRound,
  Lightbulb,
  RefreshCw,
  WifiOff,
  X,
} from 'lucide-react';
import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  ERROR_SHAKE_ANIMATE,
  MODAL_OVERLAY_VARIANTS,
  MODAL_WINDOW_VARIANTS,
  SPRING_SNAPPY,
} from '../../constants/motion';
import { AnimatedPulseDot } from './AnimatedIcons';

export type AiErrorContext = 'generate' | 'evaluate' | 'evaluate_single' | 'remedial' | 'explore';

export interface AiErrorInfo {
  context: AiErrorContext;
  message: string;
  questionId?: number;
}

interface AiErrorModalProps {
  error: AiErrorInfo | null;
  onRetry: () => void;
  onBack: () => void;
  onOpenApiBank?: () => void;
}

function getContextMeta(context: AiErrorContext) {
  switch (context) {
    case 'generate':
      return {
        title: 'Gagal Membuat Kuis dengan AI',
        subtitle: 'Proses penyusunan pertanyaan terhenti sebelum selesai.',
        backLabel: 'Kembali',
      };
    case 'evaluate':
      return {
        title: 'Evaluasi Jawaban AI Terhenti',
        subtitle: 'Seluruh jawaban Anda tetap tersimpan utuh dan aman.',
        backLabel: 'Kembali',
      };
    case 'evaluate_single':
      return {
        title: 'Penilaian Soal AI Gagal',
        subtitle: 'Jawaban Anda tidak hilang. Anda dapat mencoba menilai ulang.',
        backLabel: 'Kembali',
      };
    case 'remedial':
      return {
        title: 'Gagal Membuat Kuis Remedial',
        subtitle: 'Hasil kuis Anda sebelumnya tetap aman tersimpan.',
        backLabel: 'Kembali',
      };
    case 'explore':
      return {
        title: 'Gagal Mengeksplorasi Topik dengan AI',
        subtitle: 'Input dan hasil eksplorasi sebelumnya tetap aman.',
        backLabel: 'Kembali',
      };
  }
}

function isApiBankRelatedError(message: string): boolean {
  return /429|401|403|404|kuota|rate limit|api key|brankas|cooldown|bank api/i.test(message);
}

function getSmartTip(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes('brankas') || lower.includes('terkunci')) {
    return 'Tip: Buka Bank API Key untuk memasukkan Master Passphrase dan membuka kunci brankas.';
  }
  if (lower.includes('429') || lower.includes('kuota') || lower.includes('rate limit') || lower.includes('cooldown')) {
    return 'Tip: Tambahkan API Key cadangan di Bank API Key agar Auto-Failover otomatis beralih saat limit tercapai, atau tunggu cooldown selesai.';
  }
  if (lower.includes('401') || lower.includes('403') || lower.includes('api key')) {
    return 'Tip: Buka Bank API Key untuk memeriksa validitas kunci, menguji koneksi, atau mengaktifkan key cadangan.';
  }
  if (lower.includes('json') || lower.includes('format')) {
    return 'Tip: Respons AI sempat terpotong atau tidak lengkap. Klik Coba Lagi untuk meminta ulang secara bersih.';
  }
  if (lower.includes('network') || lower.includes('fetch') || lower.includes('jaringan')) {
    return 'Tip: Periksa koneksi internet Anda lalu klik Coba Lagi.';
  }
  return 'Tip: Anda dapat langsung menekan Coba Lagi atau kembali untuk menyesuaikan konfigurasi.';
}

export function AiErrorModal({ error, onRetry, onBack, onOpenApiBank }: AiErrorModalProps) {
  useEffect(() => {
    if (!error) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onBack();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [error, onBack]);

  const meta = error ? getContextMeta(error.context) : null;
  const isNetwork = error
    ? /network|fetch|jaringan|offline/i.test(error.message)
    : false;
  const showApiBankShortcut = Boolean(error && onOpenApiBank && isApiBankRelatedError(error.message));

  const modalNode = (
    <AnimatePresence>
      {error && meta && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="ai-error-window-title"
          aria-describedby="ai-error-window-desc"
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          {/* Backdrop */}
          <motion.div
            variants={MODAL_OVERLAY_VARIANTS}
            initial="initial"
            animate="animate"
            exit="exit"
            onClick={onBack}
            className="fixed inset-0 bg-zinc-950/45 backdrop-blur-sm"
          />

          {/* Clean Flat Windowed Panel (Zero Shadow) */}
          <motion.div
            variants={MODAL_WINDOW_VARIANTS}
            initial="initial"
            animate="animate"
            exit="exit"
            className="relative z-10 w-full max-w-md overflow-hidden rounded-3xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900"
          >
            {/* Top Rose Accent Strip */}
            <div className="progress-shimmer h-1.5 w-full bg-gradient-to-r from-rose-500 via-orange-500 to-rose-400" />

            {/* Window Header Bar */}
            <div className="flex items-center justify-between border-b border-zinc-100 px-5 py-3.5 dark:border-zinc-800/90">
              <div className="flex items-center gap-2">
                <AnimatedPulseDot colorClass="bg-rose-500" pingClass="bg-rose-400" sizeClass="h-2.5 w-2.5" />
                <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  Kendala Proses AI
                </span>
              </div>
              <motion.button
                type="button"
                whileHover={{ scale: 1.08, rotate: 90 }}
                whileTap={{ scale: 0.9 }}
                transition={SPRING_SNAPPY}
                onClick={onBack}
                aria-label="Tutup jendela kendala AI"
                className="flex h-8 w-8 items-center justify-center rounded-xl text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
              >
                <X className="h-4 w-4" />
              </motion.button>
            </div>

            {/* Body */}
            <div className="p-5 sm:p-6">
              <div className="flex items-start gap-3.5">
                <motion.div
                  initial={{ scale: 0.78, rotate: -8 }}
                  animate={{ ...ERROR_SHAKE_ANIMATE, scale: 1, rotate: 0 }}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400"
                >
                  {isNetwork ? (
                    <WifiOff className="h-5 w-5" />
                  ) : (
                    <AlertOctagon className="h-5 w-5" />
                  )}
                </motion.div>

                <div className="min-w-0">
                  <h2
                    id="ai-error-window-title"
                    className="font-display text-base font-bold text-zinc-950 sm:text-lg dark:text-zinc-50"
                  >
                    {meta.title}
                  </h2>
                  <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                    {meta.subtitle}
                  </p>
                </div>
              </div>

              {/* Detailed Error Message Box */}
              <div
                id="ai-error-window-desc"
                className="mt-4 rounded-2xl border border-rose-200/80 bg-rose-50/65 p-3.5 text-xs leading-relaxed text-rose-900 sm:text-[13px] dark:border-rose-500/25 dark:bg-rose-500/10 dark:text-rose-200"
              >
                {error.message}
              </div>

              {/* Smart Recovery Tip */}
              <div className="mt-3 flex items-start gap-2 rounded-2xl bg-[var(--bg-surface)] px-3.5 py-2.5 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                <Lightbulb className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" />
                <span>{getSmartTip(error.message)}</span>
              </div>

              {/* Action Buttons: Bank API Key (contextual), Kembali & Coba Lagi */}
              <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:flex-wrap sm:justify-end">
                <motion.button
                  whileHover={{ scale: 1.015 }}
                  whileTap={{ scale: 0.97 }}
                  transition={SPRING_SNAPPY}
                  type="button"
                  onClick={onBack}
                  className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-2xl bg-[var(--bg-surface)] px-4 py-2.5 text-sm font-semibold text-zinc-700 transition-colors hover:bg-zinc-200/80 hover:text-zinc-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:text-zinc-200 dark:hover:bg-zinc-800"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span>{meta.backLabel}</span>
                </motion.button>

                {showApiBankShortcut && (
                  <motion.button
                    whileHover={{ scale: 1.015 }}
                    whileTap={{ scale: 0.97 }}
                    transition={SPRING_SNAPPY}
                    type="button"
                    onClick={onOpenApiBank}
                    className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-2xl bg-amber-50 px-4 py-2.5 text-sm font-semibold text-amber-800 transition-colors hover:bg-amber-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 dark:bg-amber-500/15 dark:text-amber-300 dark:hover:bg-amber-500/25"
                  >
                    <KeyRound className="h-4 w-4" />
                    <span>Buka Bank API Key</span>
                  </motion.button>
                )}

                <motion.button
                  whileHover={{ scale: 1.015 }}
                  whileTap={{ scale: 0.97 }}
                  transition={SPRING_SNAPPY}
                  type="button"
                  onClick={onRetry}
                  className="cta-shimmer inline-flex min-h-[42px] items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-indigo-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:bg-indigo-500 dark:hover:bg-indigo-400"
                >
                  <RefreshCw className="h-4 w-4" />
                  <span>Coba Lagi</span>
                </motion.button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );

  if (typeof document === 'undefined') return modalNode;
  return createPortal(modalNode, document.body);
}
