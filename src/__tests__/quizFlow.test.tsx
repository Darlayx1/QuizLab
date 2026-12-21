import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ConfigPage } from '../components/config/ConfigPage';
import { IntakePage } from '../components/intake/IntakePage';
import { AppHeader } from '../components/layout/AppHeader';
import { QuizTakingPage } from '../components/quiz/QuizTakingPage';
import { ResultPage } from '../components/results/ResultPage';
import { AiErrorModal } from '../components/ui/AiErrorModal';
import {
  DEFAULT_QUIZ_CONFIG,
  WRITING_STYLE_PRESETS,
  getSmartPerQuestionSeconds,
  getSmartTotalDurationMinutes,
} from '../constants/presets';
import { aggregateQuizResult, evaluateObjectiveQuiz } from '../services/gradingService';
import {
  clearAllQuizHistory,
  loadQuizHistory,
  recordQuizResultToHistory,
} from '../services/storageService';
import type { GeneratedQuiz, QuizConfig } from '../types/quiz';

const mockQuiz: GeneratedQuiz = {
  title: 'Termodinamika Modern',
  summary: 'Uji pemahaman konsep energi dan entropi.',
  quizType: 'multiple_choice',
  language: 'id',
  createdAt: 1700000000000,
  questions: [
    {
      id: 1,
      question: 'Apa bunyi hukum pertama termodinamika?',
      options: [
        'Energi dapat diciptakan dari ketiadaan',
        'Perubahan energi dalam sama dengan kalor dikurangi usaha',
        'Entropi sistem selalu menurun',
        'Tekanan selalu konstan dalam semua proses',
        'Suhu mutlak dapat mencapai nol sempurna dalam satu langkah',
      ],
      correctOptionIndex: 1,
      hint: 'Ingat prinsip kekekalan energi yang menghubungkan kalor dan usaha.',
      explanation: 'Hukum pertama menyatakan kekekalan energi: $\\Delta U = Q - W$.',
    },
    {
      id: 2,
      question: 'Proses isotermal berlangsung pada kondisi apa?',
      options: [
        'Volume tetap',
        'Tekanan tetap',
        'Suhu tetap',
        'Kalor masuk sama dengan nol',
        'Usaha selalu nol',
      ],
      correctOptionIndex: 2,
      hint: 'Kata "iso" berarti sama dan "termal" merujuk pada temperatur.',
      explanation: 'Isotermal berarti suhu ($T$) tetap konstan selama proses.',
    },
  ],
};

function setViewport(width: number, height: number) {
  Object.defineProperty(window, 'innerWidth', { writable: true, configurable: true, value: width });
  Object.defineProperty(window, 'innerHeight', { writable: true, configurable: true, value: height });
  window.dispatchEvent(new Event('resize'));
}

function renderTaking(overrides: Partial<Parameters<typeof QuizTakingPage>[0]> = {}) {
  return render(
    <QuizTakingPage
      quiz={mockQuiz}
      config={DEFAULT_QUIZ_CONFIG}
      answers={{}}
      currentIndex={0}
      onCurrentIndexChange={vi.fn()}
      flaggedIds={new Set()}
      onToggleFlag={vi.fn()}
      checkedQuestionIds={new Set()}
      onMarkChecked={vi.fn()}
      instantEvaluations={{}}
      initialElapsedSeconds={0}
      onElapsedChange={vi.fn()}
      initialQuestionElapsedSeconds={0}
      onQuestionElapsedChange={vi.fn()}
      onAnswerChange={vi.fn()}
      onSubmitQuiz={vi.fn()}
      onAbortQuiz={vi.fn()}
      {...overrides}
    />
  );
}

describe('QuizLab UI/UX Overhaul — Header, Intake, Config, Taking, Results & AI Error Window', () => {
  it('renders transparent blur AppHeader without flow indicator and with icon-only History button', () => {
    const onOpenHistory = vi.fn();
    const { container } = render(
      <AppHeader
        step="config"
        theme="light"
        onToggleTheme={vi.fn()}
        historyCount={4}
        onOpenHistory={onOpenHistory}
      />
    );

    const header = container.querySelector('header');
    expect(header?.className).toContain('bg-transparent');
    expect(header?.className).toContain('backdrop-blur-xl');

    // Flow indicator is removed
    expect(screen.queryByRole('navigation', { name: /tahapan kuis/i })).not.toBeInTheDocument();
    expect(screen.queryByText(/01 · materi/i)).not.toBeInTheDocument();

    // History button is icon-only (no text label "Riwayat")
    const historyBtn = screen.getByRole('button', { name: /buka riwayat kuis lokal/i });
    expect(historyBtn.textContent?.trim()).toBe('');
    fireEvent.click(historyBtn);
    expect(onOpenHistory).toHaveBeenCalledTimes(1);
  });

  it('hides SourceStrictnessDropdown without context/files and shows it when context or attachment exists', async () => {
    const onSourceStrictnessChange = vi.fn();
    const onMaterialContextChange = vi.fn();
    const onContinue = vi.fn();

    const { rerender } = render(
      <IntakePage
        topic="Biologi"
        onTopicChange={vi.fn()}
        materialContext=""
        onMaterialContextChange={onMaterialContextChange}
        sourceStrictness="prioritized"
        onSourceStrictnessChange={onSourceStrictnessChange}
        materials={[]}
        onAddFiles={vi.fn()}
        onRemoveMaterial={vi.fn()}
        onContinue={onContinue}
      />
    );

    // Hidden when only topic exists (no materialContext and no ready files)
    expect(
      screen.queryByRole('button', { name: /cakupan penggunaan sumber/i })
    ).not.toBeInTheDocument();

    // Appears when materialContext is added
    rerender(
      <IntakePage
        topic="Biologi"
        onTopicChange={vi.fn()}
        materialContext="Fotosintesis terjadi pada kloroplas."
        onMaterialContextChange={onMaterialContextChange}
        sourceStrictness="prioritized"
        onSourceStrictnessChange={onSourceStrictnessChange}
        materials={[]}
        onAddFiles={vi.fn()}
        onRemoveMaterial={vi.fn()}
        onContinue={onContinue}
      />
    );

    expect(screen.getByRole('heading', { level: 1, name: /siapkan materi kuis/i })).toBeInTheDocument();
    expect(screen.getByTestId('context-active-indicator')).toBeInTheDocument();

    const scopeTrigger = screen.getByRole('button', { name: /cakupan penggunaan sumber/i });
    fireEvent.click(scopeTrigger);
    expect(screen.getByRole('listbox', { name: /cakupan penggunaan sumber materi/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('option', { name: /hanya dari sumber ini/i }));
    expect(onSourceStrictnessChange).toHaveBeenCalledWith('strict_only');

    // Ctrl+Enter advances
    fireEvent.keyDown(window, { key: 'Enter', ctrlKey: true });
    expect(onContinue).toHaveBeenCalledTimes(1);

    // Clicking Konteks Materi opens dedicated MaterialContextPage
    fireEvent.click(screen.getByRole('button', { name: /konteks materi aktif/i }));
    const editor = await screen.findByLabelText(/editor konteks materi/i);
    expect(editor).toHaveValue('Fotosintesis terjadi pada kloroplas.');
    fireEvent.change(editor, { target: { value: 'Reaksi terang & siklus Calvin.' } });
    expect(onMaterialContextChange).toHaveBeenCalledWith('Reaksi terang & siklus Calvin.');

    fireEvent.click(screen.getByRole('button', { name: /simpan & kembali/i }));
    expect(await screen.findByRole('heading', { level: 1, name: /siapkan materi kuis/i })).toBeInTheDocument();
  });

  it('displays attachments above topic input with preview modal and shows scope dropdown when ready file exists', () => {
    const docFile = new File(['Hukum Newton I dan II'], 'catatan-fisika.txt', { type: 'text/plain' });
    const failedFile = new File(['bad'], 'rusak.exe', { type: 'application/octet-stream' });

    const { rerender } = render(
      <IntakePage
        topic=""
        onTopicChange={vi.fn()}
        materialContext=""
        onMaterialContextChange={vi.fn()}
        sourceStrictness="prioritized"
        onSourceStrictnessChange={vi.fn()}
        materials={[
          {
            id: 'doc-1',
            file: docFile,
            name: 'catatan-fisika.txt',
            size: 1024,
            mimeType: 'text/plain',
            category: 'text',
            extractedText: 'Hukum Newton I menyatakan kelembaman benda.',
            isNativeMultimodal: false,
            status: 'ready',
          },
        ]}
        onAddFiles={vi.fn()}
        onRemoveMaterial={vi.fn()}
        onContinue={vi.fn()}
      />
    );

    expect(screen.getByRole('button', { name: /cakupan penggunaan sumber/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /buka pratinjau catatan-fisika\.txt/i }));
    expect(screen.getByRole('dialog', { name: /catatan-fisika\.txt/i })).toBeInTheDocument();
    expect(screen.getByText(/hukum newton i menyatakan kelembaman benda/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /tutup pratinjau lampiran/i }));

    rerender(
      <IntakePage
        topic=""
        onTopicChange={vi.fn()}
        materialContext=""
        onMaterialContextChange={vi.fn()}
        sourceStrictness="prioritized"
        onSourceStrictnessChange={vi.fn()}
        materials={[
          {
            id: 'err-1',
            file: failedFile,
            name: 'rusak.exe',
            size: 120,
            mimeType: 'application/octet-stream',
            category: 'text',
            isNativeMultimodal: false,
            status: 'error',
            errorMessage: 'Format file ".exe" belum didukung.',
          },
        ]}
        onAddFiles={vi.fn()}
        onRemoveMaterial={vi.fn()}
        onContinue={vi.fn()}
      />
    );

    expect(screen.getByText(/1 lampiran gagal dibaca/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /lanjut ke konfigurasi/i })).toBeDisabled();
  });

  it('computes smart default durations per question type and sums them for total quiz', () => {
    expect(getSmartPerQuestionSeconds('multiple_choice')).toBe(60);
    expect(getSmartPerQuestionSeconds('true_false')).toBe(30);
    expect(getSmartPerQuestionSeconds('short_answer')).toBe(90);
    expect(getSmartPerQuestionSeconds('ordering')).toBe(90);
    expect(getSmartPerQuestionSeconds('matching')).toBe(120);
    expect(getSmartPerQuestionSeconds('essay')).toBe(600);

    expect(getSmartTotalDurationMinutes('multiple_choice', 10)).toBe(10);
    expect(getSmartTotalDurationMinutes('true_false', 10)).toBe(5);
    expect(getSmartTotalDurationMinutes('short_answer', 10)).toBe(15);
    expect(getSmartTotalDurationMinutes('ordering', 10)).toBe(15);
    expect(getSmartTotalDurationMinutes('matching', 10)).toBe(20);
    expect(getSmartTotalDurationMinutes('essay', 10)).toBe(100);
  });

  it('opens 1-column QuizTypePickerModal, supports arrow+dots difficulty, interactive duration steppers, and 50 single-phrase writing style presets', async () => {
    const onConfigChange = vi.fn();
    const { rerender } = render(
      <ConfigPage
        topic="Termodinamika"
        materialContext="Kalor dan usaha."
        materials={[]}
        config={{
          ...DEFAULT_QUIZ_CONFIG,
          apiKey: 'AIzaSyTestKey123456789012345',
          difficulty: 5,
          durationMode: 'custom',
          durationScope: 'total',
          durationMinutes: 10,
        }}
        onConfigChange={onConfigChange}
        rememberKey={true}
        onRememberKeyChange={vi.fn()}
        onClearApiKey={vi.fn()}
        onBack={vi.fn()}
        onGenerate={vi.fn()}
      />
    );

    // 1. 1-column QuizTypePickerModal + smart auto-update when switching to Essay
    fireEvent.click(screen.getByRole('button', { name: /ubah tipe pertanyaan/i }));
    const pickerDialog = screen.getByRole('dialog', { name: /pilih tipe pertanyaan/i });
    const radioGroup = within(pickerDialog).getByRole('radiogroup');
    expect(radioGroup.className).toContain('grid-cols-1');
    expect(radioGroup.className).not.toContain('sm:grid-cols-2');

    fireEvent.click(within(pickerDialog).getByRole('radio', { name: /esai/i }));
    expect(onConfigChange).toHaveBeenCalledWith({
      quizType: 'essay',
      durationMinutes: 100, // 10 questions * 10 min = 100 min
    });

    // 2. Arrow + 9 clickable dot points for DifficultySelector
    fireEvent.click(screen.getByRole('button', { name: /naikkan tingkat kesulitan/i }));
    expect(onConfigChange).toHaveBeenCalledWith({ difficulty: 6 });

    fireEvent.click(screen.getByRole('button', { name: /turunkan tingkat kesulitan/i }));
    expect(onConfigChange).toHaveBeenCalledWith({ difficulty: 4 });

    // Instant jump via dot point #9
    fireEvent.click(screen.getByRole('radio', { name: /level 9: grandmaster/i }));
    expect(onConfigChange).toHaveBeenCalledWith({ difficulty: 9 });

    // 3. Duration: Checkbox "Tanpa batas" + Total Kuis (-10m/-1m/+1m/+10m)
    expect(screen.getByRole('checkbox', { name: /tanpa batas waktu/i })).not.toBeChecked();
    fireEvent.click(screen.getByRole('button', { name: /tambah 10 menit/i }));
    expect(onConfigChange).toHaveBeenCalledWith(
      expect.objectContaining({ durationScope: 'total', durationMinutes: 20 })
    );
    fireEvent.click(screen.getByRole('button', { name: /kurangi 1 menit/i }));
    expect(onConfigChange).toHaveBeenCalledWith(
      expect.objectContaining({ durationScope: 'total', durationMinutes: 9 })
    );

    // Switch to Per Soal (-2m / -15d / +15d / +2m)
    rerender(
      <ConfigPage
        topic="Termodinamika"
        materialContext="Kalor dan usaha."
        materials={[]}
        config={{
          ...DEFAULT_QUIZ_CONFIG,
          apiKey: 'AIzaSyTestKey123456789012345',
          navigationMode: 'sequential',
          durationMode: 'custom',
          durationScope: 'per_question',
          perQuestionSeconds: 60,
        }}
        onConfigChange={onConfigChange}
        rememberKey={true}
        onRememberKeyChange={vi.fn()}
        onClearApiKey={vi.fn()}
        onBack={vi.fn()}
        onGenerate={vi.fn()}
      />
    );

    const add15Btn = await screen.findByRole('button', { name: /tambah 15 detik per soal/i });
    fireEvent.click(add15Btn);
    expect(onConfigChange).toHaveBeenCalledWith(
      expect.objectContaining({ durationScope: 'per_question', perQuestionSeconds: 75 })
    );
    fireEvent.click(screen.getByRole('button', { name: /tambah 2 menit per soal/i }));
    expect(onConfigChange).toHaveBeenCalledWith(
      expect.objectContaining({ durationScope: 'per_question', perQuestionSeconds: 180 })
    );

    // 4. Open 50 Writing Style Presets page
    expect(WRITING_STYLE_PRESETS).toHaveLength(50);
    fireEvent.click(screen.getByRole('button', { name: /kustomisasi lanjutan/i }));
    fireEvent.click(screen.getByRole('button', { name: /pilih 50 preset/i }));

    expect(
      await screen.findByRole('heading', { level: 1, name: /preset gaya bahasa/i })
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Detektif mencari anomali' }));
    expect(onConfigChange).toHaveBeenCalledWith({ writingStyle: 'Detektif mencari anomali' });
  });

  it('shows single answered progress on PC sidebar, portals timer to header on mobile, and supports unrecorded quiz cancellation', () => {
    // Desktop check: single answered progress in sidebar
    setViewport(1440, 900);
    const onAbortQuiz = vi.fn();
    const { unmount } = renderTaking({ onAbortQuiz });

    expect(screen.getByRole('complementary', { name: /daftar nomor soal/i })).toBeInTheDocument();
    expect(screen.getAllByTestId('pc-answered-progress')).toHaveLength(1);
    expect(screen.getAllByRole('radio')).toHaveLength(5);

    // Cancel quiz button opens danger modal and triggers onAbortQuiz without recording history
    clearAllQuizHistory();
    fireEvent.click(screen.getByRole('button', { name: /batalkan kuis/i }));
    expect(screen.getByText(/batalkan kuis sekarang/i)).toBeInTheDocument();
    expect(screen.getByText(/tidak akan dinilai maupun dicatat/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /ya, batalkan kuis/i }));
    expect(onAbortQuiz).toHaveBeenCalledTimes(1);
    expect(loadQuizHistory()).toHaveLength(0);

    unmount();

    // Mobile check: timer portals into headerTimerSlot & bottom sheet opens
    setViewport(390, 844);
    const slot = document.createElement('div');
    document.body.appendChild(slot);

    renderTaking({ headerTimerSlot: slot });
    expect(screen.queryByRole('complementary', { name: /daftar nomor soal/i })).not.toBeInTheDocument();
    expect(slot.textContent).toMatch(/00:00/);

    fireEvent.click(screen.getByRole('button', { name: /buka daftar nomor soal/i }));
    expect(screen.getByRole('dialog', { name: /daftar nomor soal/i })).toBeInTheDocument();

    document.body.removeChild(slot);
  });

  it('renders windowed AiErrorModal with working Coba Lagi and Kembali buttons', () => {
    const onRetry = vi.fn();
    const onBack = vi.fn();
    render(
      <AiErrorModal
        error={{ context: 'generate', message: 'Batas kuota API tercapai (429).' }}
        onRetry={onRetry}
        onBack={onBack}
      />
    );

    const dialog = screen.getByRole('dialog', { name: /gagal membuat kuis dengan ai/i });
    expect(dialog).toBeInTheDocument();
    expect(within(dialog).getByText(/batas kuota api tercapai/i)).toBeInTheDocument();

    fireEvent.click(within(dialog).getByRole('button', { name: /coba lagi/i }));
    expect(onRetry).toHaveBeenCalledTimes(1);

    fireEvent.click(within(dialog).getByRole('button', { name: /^kembali$/i }));
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('locks non-current question buttons in Sequential mode and supports Learning Mode hint & check', () => {
    setViewport(1440, 900);
    const seqConfig: QuizConfig = { ...DEFAULT_QUIZ_CONFIG, navigationMode: 'sequential' };
    const { rerender } = renderTaking({ config: seqConfig, answers: { 1: 1 } });

    const q2Btn = screen.getByRole('button', { name: /^Soal 2$/i });
    expect(q2Btn).toBeDisabled();
    expect(screen.getByRole('button', { name: /kunci & lanjut/i })).toBeInTheDocument();

    const onMarkChecked = vi.fn();
    rerender(
      <QuizTakingPage
        quiz={mockQuiz}
        config={{ ...DEFAULT_QUIZ_CONFIG, studyMode: 'learning' }}
        answers={{ 1: 1 }}
        currentIndex={0}
        onCurrentIndexChange={vi.fn()}
        flaggedIds={new Set()}
        onToggleFlag={vi.fn()}
        checkedQuestionIds={new Set()}
        onMarkChecked={onMarkChecked}
        instantEvaluations={{}}
        initialElapsedSeconds={0}
        onElapsedChange={vi.fn()}
        initialQuestionElapsedSeconds={0}
        onQuestionElapsedChange={vi.fn()}
        onAnswerChange={vi.fn()}
        onSubmitQuiz={vi.fn()}
        onAbortQuiz={vi.fn()}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /lihat petunjuk/i }));
    expect(screen.getByText(/kekekalan energi/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /periksa jawaban/i }));
    expect(onMarkChecked).toHaveBeenCalledWith(
      1,
      expect.objectContaining({ questionId: 1, score: 100, status: 'correct' })
    );
  });

  it('renders ResultPage with Sebagian Tepat, Markdown/KaTeX, English localization, and local history recording', () => {
    setViewport(1440, 900);
    const matchingQuiz: GeneratedQuiz = {
      title: 'Biologi Sel',
      summary: 'Padankan organel.',
      quizType: 'matching',
      language: 'id',
      createdAt: 1700000001234,
      questions: [
        {
          id: 1,
          question: '| Metode | Kompleksitas |\n| --- | --- |\n| GD | O(n) |',
          matchingPairs: [
            { left: 'Mitokondria', right: 'ATP' },
            { left: 'Ribosom', right: 'Protein' },
            { left: 'Kloroplas', right: 'Fotosintesis' },
            { left: 'Vakuola', right: 'Penyimpanan' },
          ],
          explanation: 'Organel bekerja sinergis: $E = mc^2$.',
        },
      ],
    };

    const answers = { 1: { 0: 0, 1: 1, 2: 3, 3: 2 } };
    const evaluations = evaluateObjectiveQuiz(matchingQuiz, answers);
    const result = aggregateQuizResult({
      quiz: matchingQuiz,
      config: { ...DEFAULT_QUIZ_CONFIG, quizType: 'matching' },
      answers,
      evaluations,
      elapsedSeconds: 50,
      timedOut: false,
    });

    const { container, rerender } = render(
      <ResultPage
        result={result}
        onRetake={vi.fn()}
        onDrillWrong={vi.fn()}
        onReconfigure={vi.fn()}
        onNewQuiz={vi.fn()}
      />
    );

    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '50');
    expect(screen.getByRole('complementary', { name: /peta pertanyaan/i })).toBeInTheDocument();
    expect(container.querySelector('.quiz-table-scroll table')).toBeInTheDocument();

    clearAllQuizHistory();
    recordQuizResultToHistory(result);
    expect(loadQuizHistory()).toHaveLength(1);

    // English localization check
    const enQuiz: GeneratedQuiz = {
      title: 'Linear Algebra Essentials',
      summary: 'Core matrix concepts.',
      quizType: 'true_false',
      language: 'en',
      createdAt: 1700000003333,
      questions: [
        {
          id: 1,
          question: 'Every orthogonal matrix has determinant 1 or -1.',
          correctBoolean: true,
          explanation: 'Because $Q^T Q = I$.',
        },
      ],
    };
    const enEval = evaluateObjectiveQuiz(enQuiz, { 1: true });
    const enResult = aggregateQuizResult({
      quiz: enQuiz,
      config: { ...DEFAULT_QUIZ_CONFIG, quizType: 'true_false', language: 'en' },
      answers: { 1: true },
      evaluations: enEval,
      elapsedSeconds: 20,
      timedOut: false,
    });

    rerender(
      <ResultPage
        result={enResult}
        onRetake={vi.fn()}
        onReconfigure={vi.fn()}
        onNewQuiz={vi.fn()}
      />
    );
    expect(screen.getByText('True or False')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /retake quiz/i })).toBeInTheDocument();
    expect(screen.queryByText('Durasi')).not.toBeInTheDocument();
  });
});
