import { motion } from 'framer-motion';
import {
  ArrowLeft,
  BookText,
  Check,
  CheckCircle2,
  ClipboardPaste,
  Trash2,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';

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
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
      className="relative mx-auto w-full max-w-3xl px-4 pb-14 pt-6 sm:px-6 sm:pt-9"
    >
      {/* Subtle emerald/indigo ambient halo */}
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed left-1/2 top-10 -z-10 h-[340px] w-[min(92vw,720px)] -translate-x-1/2 rounded-full blur-3xl transition-colors duration-700 ${
          hasContent
            ? 'bg-emerald-500/[0.07] dark:bg-emerald-500/[0.14]'
            : 'bg-indigo-500/[0.06] dark:bg-indigo-500/[0.12]'
        }`}
      />

      {/* Top Navigation & Quick Actions */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2.5">
        <button
          type="button"
          onClick={onBack}
          className="-ml-2 inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-100"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Kembali ke Materi</span>
        </button>

        <div className="flex flex-wrap items-center gap-1.5">
          {hasContent && (
            <span className="rounded-xl bg-zinc-100 px-2.5 py-1.5 font-mono text-[11px] font-medium text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
              {wordCount.toLocaleString('id-ID')} kata · {trimmed.length.toLocaleString('id-ID')}{' '}
              karakter
            </span>
          )}

          <button
            type="button"
            onClick={() => void handlePasteFromClipboard()}
            className="tactile-key inline-flex min-h-[34px] items-center gap-1.5 rounded-xl border border-zinc-200/90 border-b-zinc-300/85 bg-white px-3 py-1 text-xs font-semibold text-zinc-700 hover:border-indigo-300 hover:text-indigo-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:border-zinc-800 dark:border-b-zinc-950 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:border-indigo-500/50 dark:hover:text-indigo-300"
          >
            <ClipboardPaste className="h-3.5 w-3.5" />
            <span>Tempel</span>
          </button>

          {hasContent && (
            <button
              type="button"
              onClick={() => onChange('')}
              className="inline-flex min-h-[34px] items-center gap-1 rounded-xl px-2.5 py-1 text-xs font-semibold text-zinc-500 transition-colors hover:bg-rose-50 hover:text-rose-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 dark:text-zinc-400 dark:hover:bg-rose-500/10 dark:hover:text-rose-400"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Bersihkan</span>
            </button>
          )}
        </div>
      </div>

      {/* Page Title & 1-Line Description */}
      <div className="mb-5 flex items-start gap-3">
        <div
          className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl transition-colors ${
            hasContent
              ? 'bg-emerald-600 text-white shadow-xs dark:bg-emerald-500'
              : 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300'
          }`}
        >
          <BookText className="h-5 w-5" />
        </div>
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl dark:text-zinc-50">
            Konteks Materi
          </h1>
          <p className="mt-1 text-xs text-zinc-500 sm:text-sm dark:text-zinc-400">
            Tempel catatan kuliah, ringkasan modul, artikel, atau poin penting sebagai acuan penyusunan soal.
          </p>
        </div>
      </div>

      {/* Distraction-Free Tactile Editor Card */}
      <div className="tactile-card overflow-hidden">
        <textarea
          ref={textareaRef}
          id="dedicated-material-context-editor"
          aria-label="Editor konteks materi"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Tulis atau tempel teks materi di sini..."
          className="block min-h-[300px] w-full resize-y bg-transparent px-5 py-4 text-sm leading-relaxed text-zinc-950 placeholder:text-zinc-400 focus:outline-none sm:min-h-[380px] sm:px-6 sm:py-5 sm:text-[15px] dark:text-zinc-100 dark:placeholder:text-zinc-500"
        />

        {/* Clean Editor Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-100 bg-zinc-50/70 px-4 py-3 sm:px-5 dark:border-zinc-800/90 dark:bg-zinc-950/60">
          <div className="flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400">
            {pasteHint ? (
              <span role="status" aria-live="polite" className="font-medium text-indigo-600 dark:text-indigo-400">
                {pasteHint}
              </span>
            ) : hasContent ? (
              <>
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                <span>Konteks aktif & tersimpan otomatis</span>
              </>
            ) : (
              <span>Tersimpan otomatis saat Anda mengetik</span>
            )}
          </div>

          <button
            type="button"
            onClick={onBack}
            className="tactile-cta inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-indigo-600 border-b-indigo-800 bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2 text-xs font-bold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-1 sm:px-5 sm:text-sm dark:border-indigo-400 dark:border-b-indigo-700 dark:from-indigo-500 dark:to-violet-500"
          >
            <Check className="h-4 w-4" />
            <span>Simpan & Kembali</span>
            <kbd className="hidden rounded-md bg-white/15 px-1.5 py-0.5 font-mono text-[10px] font-medium text-white/90 sm:inline-block">
              Ctrl+↵
            </kbd>
          </button>
        </div>
      </div>
    </motion.section>
  );
}
