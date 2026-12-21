import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  BookText,
  Check,
  CheckCircle2,
  ClipboardPaste,
  Trash2,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  SPRING_BOUNCY,
  SPRING_SNAPPY,
  SUBVIEW_SLIDE_VARIANTS,
} from '../../constants/motion';
import { RollingNumber } from '../ui/AnimatedNumber';

interface MaterialContextPageProps {
  value: string;
  onChange: (value: string) => void;
  onBack: () => void;
}

export function MaterialContextPage({
  value,
  onChange,
  onBack,
}: MaterialContextPageProps) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const [pasteHint, setPasteHint] = useState<string | null>(null);

  const trimmed = value.trim();
  const hasContent = trimmed.length > 0;
  const wordCount = useMemo(
    () => (hasContent ? trimmed.split(/\s+/).length : 0),
    [hasContent, trimmed]
  );

  // Focus editor smoothly on enter
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    const rafId = window.requestAnimationFrame(() => {
      const el = textareaRef.current;
      if (!el) return;
      el.focus();
      const len = el.value.length;
      el.setSelectionRange(len, len);
    });
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  // Keyboard shortcuts: Ctrl/Cmd + Enter or Escape returns to Halaman Materi
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (((e.metaKey || e.ctrlKey) && e.key === 'Enter') || e.key === 'Escape') {
        e.preventDefault();
        onBack();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onBack]);

  const handlePasteFromClipboard = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (!text.trim()) {
        setPasteHint('Clipboard tidak berisi teks.');
        window.setTimeout(() => setPasteHint(null), 2500);
        return;
      }
      const nextValue = value.trim().length > 0 ? `${value.trimEnd()}\n\n${text}` : text;
      onChange(nextValue);
      setPasteHint('Teks dari clipboard ditambahkan.');
      window.setTimeout(() => setPasteHint(null), 2500);
    } catch {
      setPasteHint('Gunakan Ctrl+V langsung di kotak editor.');
      window.setTimeout(() => setPasteHint(null), 2800);
    }
  };

  return (
    <motion.section
      key="intake-context-page"
      variants={SUBVIEW_SLIDE_VARIANTS}
      initial="initial"
      animate="animate"
      exit="exit"
      className="relative mx-auto w-full max-w-3xl px-4 pb-14 pt-5 sm:px-6 sm:pt-8"
    >
      {/* Top Navigation & Quick Actions */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2.5">
        <motion.button
          whileHover={{ x: -2 }}
          whileTap={{ scale: 0.96 }}
          transition={SPRING_SNAPPY}
          type="button"
          onClick={onBack}
          className="group -ml-2 inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-zinc-600 transition-colors hover:bg-[var(--bg-surface)] hover:text-zinc-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:text-zinc-400 dark:hover:text-zinc-100"
        >
          <ArrowLeft className="h-4 w-4 transition-transform duration-200 group-hover:-translate-x-0.5" />
          <span>Kembali ke Materi</span>
        </motion.button>

        <div className="flex flex-wrap items-center gap-1.5">
          <AnimatePresence>
            {hasContent && (
              <motion.span
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={SPRING_SNAPPY}
                className="rounded-xl bg-[var(--bg-surface)] px-2.5 py-1.5 font-mono text-[11px] font-medium text-zinc-600 dark:text-zinc-300"
              >
                <RollingNumber value={wordCount.toLocaleString('id-ID')} /> kata ·{' '}
                <RollingNumber value={trimmed.length.toLocaleString('id-ID')} /> karakter
              </motion.span>
            )}
          </AnimatePresence>

          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.95 }}
            transition={SPRING_SNAPPY}
            type="button"
            onClick={() => void handlePasteFromClipboard()}
            className="inline-flex min-h-[34px] items-center gap-1.5 rounded-xl bg-[var(--bg-surface)] px-3 py-1 text-xs font-semibold text-zinc-700 transition-colors hover:bg-zinc-200/80 hover:text-indigo-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-indigo-300"
          >
            <ClipboardPaste className="h-3.5 w-3.5" />
            <span>Tempel</span>
          </motion.button>

          <AnimatePresence>
            {hasContent && (
              <motion.button
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                whileTap={{ scale: 0.94 }}
                transition={SPRING_SNAPPY}
                type="button"
                onClick={() => onChange('')}
                className="inline-flex min-h-[34px] items-center gap-1 rounded-xl px-2.5 py-1 text-xs font-semibold text-zinc-500 transition-colors hover:bg-rose-50 hover:text-rose-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 dark:text-zinc-400 dark:hover:bg-rose-500/10 dark:hover:text-rose-400"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Bersihkan</span>
              </motion.button>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Page Title & 1-Line Description */}
      <div className="mb-5 flex items-start gap-3">
        <motion.div
          key={hasContent ? 'icon-active' : 'icon-idle'}
          initial={{ scale: 0.85 }}
          animate={{ scale: 1 }}
          transition={SPRING_BOUNCY}
          className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl transition-colors ${
            hasContent
              ? 'bg-emerald-600 text-white dark:bg-emerald-500'
              : 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300'
          }`}
        >
          <BookText className="h-5 w-5" />
        </motion.div>
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl dark:text-zinc-50">
            Konteks Materi
          </h1>
          <p className="mt-1 text-xs text-zinc-500 sm:text-sm dark:text-zinc-400">
            Tempel catatan kuliah, ringkasan modul, artikel, atau poin penting sebagai acuan penyusunan soal.
          </p>
        </div>
      </div>

      {/* Distraction-Free Flat Editor (Divider on Mobile, Light-Gray Container on sm+) */}
      <div className="focus-aura border-y border-zinc-200/80 sm:overflow-hidden sm:rounded-3xl sm:border-0 sm:bg-[var(--bg-surface)] dark:border-zinc-800">
        <textarea
          ref={textareaRef}
          id="dedicated-material-context-editor"
          aria-label="Editor konteks materi"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Tulis atau tempel teks materi di sini..."
          className="block min-h-[300px] w-full resize-y bg-transparent py-4 text-sm leading-relaxed text-zinc-950 placeholder:text-zinc-400 focus:outline-none sm:min-h-[380px] sm:px-6 sm:py-5 sm:text-[15px] dark:text-zinc-100 dark:placeholder:text-zinc-500"
        />

        {/* Clean Editor Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-200/75 py-3 sm:px-5 dark:border-zinc-800/90">
          <div className="flex min-h-[20px] items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400">
            <AnimatePresence mode="wait" initial={false}>
              {pasteHint ? (
                <motion.span
                  key={`hint-${pasteHint}`}
                  role="status"
                  aria-live="polite"
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 4 }}
                  transition={SPRING_SNAPPY}
                  className="font-medium text-indigo-600 dark:text-indigo-400"
                >
                  {pasteHint}
                </motion.span>
              ) : hasContent ? (
                <motion.span
                  key="saved"
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 4 }}
                  transition={SPRING_SNAPPY}
                  className="inline-flex items-center gap-1.5"
                >
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                  <span>Konteks aktif & tersimpan otomatis</span>
                </motion.span>
              ) : (
                <motion.span
                  key="idle"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                >
                  Tersimpan otomatis saat Anda mengetik
                </motion.span>
              )}
            </AnimatePresence>
          </div>

          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.97 }}
            transition={SPRING_SNAPPY}
            type="button"
            onClick={onBack}
            className="cta-shimmer inline-flex min-h-[40px] items-center gap-2 rounded-2xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2 text-xs font-bold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 sm:px-5 sm:text-sm dark:from-indigo-500 dark:to-violet-500"
          >
            <Check className="h-4 w-4" />
            <span>Simpan & Kembali</span>
            <kbd className="hidden rounded-md bg-white/15 px-1.5 py-0.5 font-mono text-[10px] font-medium text-white/90 sm:inline-block">
              Ctrl+↵
            </kbd>
          </motion.button>
        </div>
      </div>
    </motion.section>
  );
}
