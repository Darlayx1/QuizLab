import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ConfigPage } from '../components/config/ConfigPage';
import { IntakePage } from '../components/intake/IntakePage';
import { QuizTakingPage } from '../components/quiz/QuizTakingPage';
import { ResultPage } from '../components/results/ResultPage';
import { DEFAULT_QUIZ_CONFIG } from '../constants/presets';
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
      error={null}
      onDismissError={vi.fn()}
      onSubmitQuiz={vi.fn()}
      {...overrides}
    />
  );
}

describe('IntakePage, ConfigPage, Adaptive QuizTakingPage, ResultPage & History', () => {
  it('renders minimalist composer, active context indicator, dedicated context page, scope dropdown, and Ctrl+Enter shortcut on IntakePage', async () => {
    const onSourceStrictnessChange = vi.fn();
    const onMaterialContextChange = vi.fn();
    const onContinue = vi.fn();

    render(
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

    // Clean title, description, topic input, and single-row controls
    expect(screen.getByRole('heading', { level: 1, name: /siapkan materi kuis/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/topik kuis/i)).toHaveValue('Biologi');
    expect(screen.getByRole('button', { name: /unggah lampiran/i })).toBeInTheDocument();

    // Active indicator shown on Konteks Materi icon when materialContext is present
    const contextBtn = screen.getByRole('button', { name: /konteks materi aktif/i });
    expect(screen.getByTestId('context-active-indicator')).toBeInTheDocument();

    // Source Strictness Dropdown opens listbox and updates value
    const scopeTrigger = screen.getByRole('button', { name: /cakupan penggunaan sumber/i });
    fireEvent.click(scopeTrigger);
    expect(screen.getByRole('listbox', { name: /cakupan penggunaan sumber materi/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('option', { name: /hanya dari sumber ini/i }));
    expect(onSourceStrictnessChange).toHaveBeenCalledWith('strict_only');

    // Power-user Ctrl+Enter shortcut advances when ready
    fireEvent.keyDown(window, { key: 'Enter', ctrlKey: true });
    expect(onContinue).toHaveBeenCalledTimes(1);

    // Clicking Konteks Materi icon transitions to dedicated MaterialContextPage
    fireEvent.click(contextBtn);
    const editor = await screen.findByLabelText(/editor konteks materi/i);
    expect(editor).toHaveValue('Fotosintesis terjadi pada kloroplas.');
    fireEvent.change(editor, { target: { value: 'Reaksi terang & siklus Calvin.' } });
    expect(onMaterialContextChange).toHaveBeenCalledWith('Reaksi terang & siklus Calvin.');

    // Clicking "Simpan & Kembali" transitions back to main Halaman Materi
    fireEvent.click(screen.getByRole('button', { name: /simpan & kembali/i }));
    expect(await screen.findByRole('heading', { level: 1, name: /siapkan materi kuis/i })).toBeInTheDocument();
  });

  it('displays chatbot-style attachments above topic input with accessible preview modal and handles error files', () => {
    const docFile = new File(['Hukum Newton I dan II'], 'catatan-fisika.txt', { type: 'text/plain' });
    const failedFile = new File(['bad'], 'rusak.exe', { type: 'application/octet-stream' });
    const onRemoveMaterial = vi.fn();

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
        onRemoveMaterial={onRemoveMaterial}
        onContinue={vi.fn()}
      />
    );

    // No active context dot when materialContext is empty
    expect(screen.queryByTestId('context-active-indicator')).not.toBeInTheDocument();

    // Attachment chip is clickable and opens accessible viewer modal with extracted text
    fireEvent.click(screen.getByRole('button', { name: /buka pratinjau catatan-fisika\.txt/i }));
    expect(screen.getByRole('dialog', { name: /catatan-fisika\.txt/i })).toBeInTheDocument();
    expect(screen.getByText(/hukum newton i menyatakan kelembaman benda/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /tutup pratinjau lampiran/i }));

    // Only failed file -> Continue stays disabled & shows concise error notice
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
        onRemoveMaterial={onRemoveMaterial}
        onContinue={vi.fn()}
      />
    );

    expect(screen.getByText(/1 lampiran gagal dibaca/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /lanjut ke konfigurasi/i })).toBeDisabled();
  });

  it('opens compact QuizTypePickerModal with 6 types and exposes per-question duration for Sequential mode', () => {
    const onConfigChange = vi.fn();
    render(
      <ConfigPage
        topic="Algoritma"
        materialContext=""
        materials={[]}
        config={{ ...DEFAULT_QUIZ_CONFIG, navigationMode: 'sequential' }}
        onConfigChange={onConfigChange}
        rememberKey={true}
        onRememberKeyChange={vi.fn()}
        onClearApiKey={vi.fn()}
        error={null}
        onDismissError={vi.fn()}
        onBack={vi.fn()}
        onGenerate={vi.fn()}
      />
    );

    // Compact active card opens modal with all 6 types including Ordering & Matching
    const trigger = screen.getByRole('button', { name: /ubah tipe pertanyaan/i });
    fireEvent.click(trigger);

    expect(screen.getByRole('dialog', { name: /pilih tipe pertanyaan/i })).toBeInTheDocument();
    expect(screen.getByText('Mengurutkan')).toBeInTheDocument();
    expect(screen.getByText('Menjodohkan')).toBeInTheDocument();

    fireEvent.click(screen.getByText('Menjodohkan'));
    expect(onConfigChange).toHaveBeenCalledWith({ quizType: 'matching' });

    // Sequential mode exposes Per Soal duration scope
    expect(screen.getByRole('radio', { name: /per soal/i })).toBeInTheDocument();
  });

  it('supports quick scenario presets, accessible radio groups, collapsible AI pod & custom validation on ConfigPage', () => {
    const onConfigChange = vi.fn();
    const onClearApiKey = vi.fn();

    const { container, rerender } = render(
      <ConfigPage
        topic="Termodinamika"
        materialContext="Kalor dan usaha."
        materials={[]}
        config={{ ...DEFAULT_QUIZ_CONFIG, apiKey: 'AIzaSyTestKey123456789012345' }}
        onConfigChange={onConfigChange}
        rememberKey={true}
        onRememberKeyChange={vi.fn()}
        onClearApiKey={onClearApiKey}
        error={null}
        onDismissError={vi.fn()}
        onBack={vi.fn()}
        onGenerate={vi.fn()}
      />
    );

    // Proper heading hierarchy: h1 -> h2 present (no skipped h2)
    expect(container.querySelectorAll('h1').length).toBe(1);
    expect(container.querySelectorAll('h2').length).toBeGreaterThanOrEqual(5);

    // Quick Scenario Presets and Shuffle controls are removed (shuffling is always active)
    expect(screen.queryByText(/skenario cepat/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/pengacakan/i)).not.toBeInTheDocument();

    // Mode Sesi exposes proper radiogroup/radio semantics
    const learningRadio = screen.getByRole('radio', { name: /mode belajar/i });
    expect(learningRadio).toHaveAttribute('aria-checked', 'false');
    fireEvent.click(learningRadio);
    expect(onConfigChange).toHaveBeenCalledWith({ studyMode: 'learning' });

    // AI Engine pod starts collapsed when API Key already exists, expands on "Atur"
    expect(screen.queryByLabelText(/gemini api key/i)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /atur/i }));
    expect(screen.getByLabelText(/gemini api key/i)).toBeInTheDocument();

    // Model AI cards inside expanded pod expose radio semantics
    expect(screen.getByRole('radio', { name: /gemini 4 helium/i })).toHaveAttribute(
      'aria-checked',
      'true'
    );

    // Selecting Per Soal while in free navigation mode transparently enables sequential
    fireEvent.click(screen.getByRole('radio', { name: /per soal/i }));
    expect(onConfigChange).toHaveBeenCalledWith(
      expect.objectContaining({
        navigationMode: 'sequential',
        durationScope: 'per_question',
      })
    );

    // Advanced customization accordion starts collapsed when empty, expands cleanly
    expect(screen.queryByLabelText(/gaya bahasa/i)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /kustomisasi lanjutan/i }));
    expect(screen.getByLabelText(/gaya bahasa/i)).toBeInTheDocument();

    // Difficulty calibration exposes accessible radiogroup with 9 named radios
    rerender(
      <ConfigPage
        topic="Termodinamika"
        materialContext="Kalor dan usaha."
        materials={[]}
        config={{ ...DEFAULT_QUIZ_CONFIG, apiKey: 'AIzaSyTestKey123456789012345', difficulty: 7 }}
        onConfigChange={onConfigChange}
        rememberKey={true}
        onRememberKeyChange={vi.fn()}
        onClearApiKey={onClearApiKey}
        error={null}
        onDismissError={vi.fn()}
        onBack={vi.fn()}
        onGenerate={vi.fn()}
      />
    );
    expect(screen.getByRole('radio', { name: /level 7: lanjut/i })).toHaveAttribute(
      'aria-checked',
      'true'
    );
  });

  it('renders right sidebar navigation on Desktop (1440x900) and displays all 5 options (A-E)', () => {
    setViewport(1440, 900);
    renderTaking();

    expect(screen.getByRole('complementary', { name: /daftar nomor soal/i })).toBeInTheDocument();
    expect(screen.getAllByRole('radio')).toHaveLength(5);
    expect(screen.getByText('A')).toBeInTheDocument();
    expect(screen.getByText('E')).toBeInTheDocument();
  });

  it('hides right sidebar on Mobile (390x844) and opens Bottom Sheet on access button click', () => {
    setViewport(390, 844);
    renderTaking();

    expect(
      screen.queryByRole('complementary', { name: /daftar nomor soal/i })
    ).not.toBeInTheDocument();

    const triggerBtn = screen.getByRole('button', { name: /buka daftar nomor soal/i });
    fireEvent.click(triggerBtn);

    expect(screen.getByRole('dialog', { name: /daftar nomor soal/i })).toBeInTheDocument();
  });

  it('locks non-current question buttons in Sequential mode', () => {
    setViewport(1440, 900);
    const seqConfig: QuizConfig = { ...DEFAULT_QUIZ_CONFIG, navigationMode: 'sequential' };
    renderTaking({ config: seqConfig, answers: { 1: 1 } });

    const q2Btn = screen.getByRole('button', { name: /^Soal 2$/i });
    expect(q2Btn).toBeDisabled();
    expect(screen.getByRole('button', { name: /kunci & lanjut/i })).toBeInTheDocument();
  });

  it('supports Learning Mode progressive hint and instant answer check', () => {
    setViewport(1440, 900);
    const onMarkChecked = vi.fn();
    renderTaking({
      config: { ...DEFAULT_QUIZ_CONFIG, studyMode: 'learning' },
      answers: { 1: 1 },
      onMarkChecked,
    });

    const hintBtn = screen.getByRole('button', { name: /lihat petunjuk/i });
    fireEvent.click(hintBtn);
    expect(screen.getByText(/kekekalan energi/i)).toBeInTheDocument();

    const checkBtn = screen.getByRole('button', { name: /periksa jawaban/i });
    fireEvent.click(checkBtn);
    expect(onMarkChecked).toHaveBeenCalledWith(
      1,
      expect.objectContaining({ questionId: 1, score: 100, status: 'correct' })
    );
  });

  it('renders Sebagian Tepat category and review preview for Matching partial results', () => {
    const matchingQuiz: GeneratedQuiz = {
      title: 'Biologi Sel',
      summary: 'Padankan organel.',
      quizType: 'matching',
      language: 'id',
      createdAt: 1700000001234,
      questions: [
        {
          id: 1,
          question: 'Pasangkan organel berikut:',
          matchingPairs: [
            { left: 'Mitokondria', right: 'ATP' },
            { left: 'Ribosom', right: 'Protein' },
            { left: 'Kloroplas', right: 'Fotosintesis' },
            { left: 'Vakuola', right: 'Penyimpanan' },
          ],
          explanation: 'Organel bekerja sinergis.',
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

    setViewport(1440, 900);
    render(
      <ResultPage
        result={result}
        onRetake={vi.fn()}
        onDrillWrong={vi.fn()}
        onReconfigure={vi.fn()}
        onNewQuiz={vi.fn()}
      />
    );

    expect(screen.getAllByText('50').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '50');
    expect(screen.getByRole('complementary', { name: /peta pertanyaan/i })).toBeInTheDocument();
    expect(screen.getAllByText(/sebagian tepat/i).length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByRole('button', { name: /latih belum tepat/i }).length).toBeGreaterThanOrEqual(1);

    // Verify local history recording
    clearAllQuizHistory();
    recordQuizResultToHistory(result);
    const entries = loadQuizHistory();
    expect(entries).toHaveLength(1);
  });

  it('renders Markdown/KaTeX in Ordering, Matching, Rubric and wraps Markdown tables in horizontal scroll', () => {
    setViewport(1440, 900);
    const orderingQuiz: GeneratedQuiz = {
      title: 'Optimasi Numerik',
      summary: 'Urutkan langkah gradient descent.',
      quizType: 'ordering',
      language: 'id',
      createdAt: 1700000002222,
      questions: [
        {
          id: 1,
          question: '| Metode | Kompleksitas |\n| --- | --- |\n| GD | O(n) |',
          orderingItems: ['Inisialisasi **vektor** $x_0$', 'Hitung gradien $\\nabla f(x)$'],
          explanation: 'Dimulai dari inisialisasi lalu hitung gradien.',
        },
      ],
    };

    const answers = { 1: [1, 0] };
    const evaluations = evaluateObjectiveQuiz(orderingQuiz, answers);
    const result = aggregateQuizResult({
      quiz: orderingQuiz,
      config: { ...DEFAULT_QUIZ_CONFIG, quizType: 'ordering' },
      answers,
      evaluations,
      elapsedSeconds: 30,
      timedOut: false,
    });

    const { container } = render(
      <ResultPage
        result={result}
        onRetake={vi.fn()}
        onReconfigure={vi.fn()}
        onNewQuiz={vi.fn()}
      />
    );

    // Table wrapped in scrollable container
    expect(container.querySelector('.quiz-table-scroll table')).toBeInTheDocument();
    // Markdown bold and KaTeX rendered inside ordering items (no raw **vektor**)
    expect(container.querySelectorAll('strong').length).toBeGreaterThan(0);
    expect(container.querySelectorAll('.katex').length).toBeGreaterThan(0);
    expect(screen.queryByText(/\*\*vektor\*\*/)).not.toBeInTheDocument();
    // Misplaced item shows correct-position hint
    expect(screen.getByText(/seharusnya #2/i)).toBeInTheDocument();
  });

  it('localizes the entire ResultPage to English without stray Indonesian labels', () => {
    setViewport(1440, 900);
    const enQuiz: GeneratedQuiz = {
      title: 'Linear Algebra Essentials',
      summary: 'Core matrix and eigenvalue concepts.',
      quizType: 'true_false',
      language: 'en',
      createdAt: 1700000003333,
      questions: [
        {
          id: 1,
          question: 'Every orthogonal matrix has determinant 1 or -1.',
          correctBoolean: true,
          explanation: 'Because $Q^T Q = I$, $\\det(Q)^2 = 1$.',
        },
        {
          id: 2,
          question: 'All square matrices are invertible.',
          correctBoolean: false,
          explanation: 'Singular matrices with determinant 0 are not invertible.',
        },
      ],
    };

    const answers = { 1: true, 2: null };
    const evaluations = evaluateObjectiveQuiz(enQuiz, answers);
    const result = aggregateQuizResult({
      quiz: enQuiz,
      config: { ...DEFAULT_QUIZ_CONFIG, quizType: 'true_false', language: 'en' },
      answers,
      evaluations,
      elapsedSeconds: 60,
      timedOut: true,
    });

    render(
      <ResultPage
        result={result}
        attempts={[
          {
            completedAt: result.completedAt,
            finalScore: 50,
            correctCount: 1,
            partialCount: 0,
            incorrectCount: 0,
            unansweredCount: 1,
            elapsedSeconds: 60,
            timedOut: true,
          },
          {
            completedAt: result.completedAt - 10000,
            finalScore: 30,
            correctCount: 0,
            partialCount: 0,
            incorrectCount: 2,
            unansweredCount: 0,
            elapsedSeconds: 80,
            timedOut: false,
          },
        ]}
        onRetake={vi.fn()}
        onDrillWrong={vi.fn()}
        onReconfigure={vi.fn()}
        onNewQuiz={vi.fn()}
      />
    );

    expect(screen.getByText('True or False')).toBeInTheDocument();
    expect(screen.getByText('Time Up (Auto-Submit)')).toBeInTheDocument();
    expect(screen.getByText(/\+20 vs previous/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /retake quiz/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /print \/ pdf/i })).not.toBeInTheDocument();
    // Ensure zero stray Indonesian strings leaked into English UI
    expect(screen.queryByText('Kosong')).not.toBeInTheDocument();
    expect(screen.queryByText('Durasi')).not.toBeInTheDocument();
    expect(screen.queryByText('Kerjakan Ulang')).not.toBeInTheDocument();
    expect(screen.queryByText(/peta ringkasan/i)).not.toBeInTheDocument();
  });

  it('hides AI feedback box for unanswered essays, resets stale filter on new result, and confirms New Quiz when sources exist', () => {
    setViewport(1440, 900);
    const essayQuiz: GeneratedQuiz = {
      title: 'Esai Sejarah',
      summary: 'Analisis peristiwa penting.',
      quizType: 'essay',
      language: 'id',
      createdAt: 1700000004444,
      questions: [
        {
          id: 1,
          question: 'Jelaskan dampak Revolusi Industri.',
          referenceAnswer: 'Urbanisasi dan mekanisasi produksi.',
          gradingRubric: ['Menyebutkan **urbanisasi**', 'Menyebutkan mekanisasi'],
          explanation: 'Revolusi Industri mengubah struktur sosial dan ekonomi.',
        },
      ],
    };

    const essayResult = aggregateQuizResult({
      quiz: essayQuiz,
      config: { ...DEFAULT_QUIZ_CONFIG, quizType: 'essay' },
      answers: { 1: null },
      evaluations: [
        {
          questionId: 1,
          score: 0,
          status: 'unanswered',
          feedback: 'Pertanyaan ini tidak dijawab.',
        },
      ],
      elapsedSeconds: 15,
      timedOut: false,
    });

    const onNewQuiz = vi.fn();
    const { rerender } = render(
      <ResultPage
        result={essayResult}
        hasActiveSourceMaterials={true}
        onRetake={vi.fn()}
        onReconfigure={vi.fn()}
        onNewQuiz={onNewQuiz}
      />
    );

    // AI feedback box should NOT render for unanswered essay, while rubric remains visible
    expect(screen.queryByText(/evaluasi & umpan balik ai/i)).not.toBeInTheDocument();
    expect(screen.getByText(/poin rubrik penilaian/i)).toBeInTheDocument();
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0');

    // Clicking "Kuis Baru" opens ConfirmModal instead of immediately wiping sources
    fireEvent.click(screen.getByRole('button', { name: /kuis baru/i }));
    expect(onNewQuiz).not.toHaveBeenCalled();
    expect(screen.getByText(/mulai kuis baru dari awal/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /ya, mulai kuis baru/i }));
    expect(onNewQuiz).toHaveBeenCalledTimes(1);

    // Filter on partial, then switch to a different MC result -> stale filter must reset to 'all'
    fireEvent.click(screen.getByRole('button', { name: /sebagian tepat/i, pressed: false }));
    expect(screen.getByText(/tidak ada pertanyaan pada kategori filter ini/i)).toBeInTheDocument();

    const mcEvaluations = evaluateObjectiveQuiz(mockQuiz, { 1: 1, 2: 2 });
    const mcResult = aggregateQuizResult({
      quiz: mockQuiz,
      config: DEFAULT_QUIZ_CONFIG,
      answers: { 1: 1, 2: 2 },
      evaluations: mcEvaluations,
      elapsedSeconds: 45,
      timedOut: false,
    });

    rerender(
      <ResultPage
        result={mcResult}
        hasActiveSourceMaterials={false}
        onRetake={vi.fn()}
        onReconfigure={vi.fn()}
        onNewQuiz={onNewQuiz}
      />
    );

    // Stale filter reset: MC questions are immediately visible, and binary MC hides redundant "Nilai: 100/100"
    expect(screen.getByText(/hukum pertama termodinamika/i)).toBeInTheDocument();
    expect(screen.queryByText(/nilai:\s*100\/100/i)).not.toBeInTheDocument();
  });
});
