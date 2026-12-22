import type { EvaluationStatus, QuizLanguage, QuizType } from '../types/quiz';

export interface QuizUiText {
  trueLabel: string;
  trueSub: string;
  falseLabel: string;
  falseSub: string;
  shortAnswerLabel: string;
  shortAnswerPlaceholder: string;
  shortAnswerHelper: string;
  essayLabel: string;
  essayPlaceholder: string;
  essayHelper: string;
  orderingInstruction: string;
  orderingConfirmCurrent: string;
  orderingConfirmedBadge: string;
  matchingInstruction: string;
  matchingLeftTitle: string;
  matchingRightTitle: string;
  matchingClearAll: string;
  matchingSelectedHint: string;
  // Categorization
  categorizationInstruction: string;
  categorizationSelectedHint: string;
  categorizationPoolTitle: string;
  categorizationPoolDone: string;
  categorizationEmptyBucket: string;
  categorizationClearAll: string;
  categorizationShouldBePrefix: string;
  categorizationCorrectKeyTitle: string;
  // Cloze
  clozeInstruction: string;
  clozeActiveSlotHintPrefix: string;
  clozeWordBankTitle: string;
  clozeClearAll: string;
  clozeBlankLabelPrefix: string;
  clozeCorrectPassageTitle: string;
  // Odd One Out
  oddOneOutInstruction: string;
  oddOneOutBadge: string;
  oddOneOutSharedTraitTitle: string;
  oddOneOutKeyBadge: string;
  oddOneOutMemberLabel: string;
  // Assertion-Reason
  assertionReasonInstruction: string;
  assertionLabel: string;
  reasonLabel: string;
  causalConnectorLabel: string;
  causalQuestionLabel: string;
  causalYesLabel: string;
  causalYesSub: string;
  causalNoLabel: string;
  causalNoSub: string;
  causalNotApplicableNote: string;
  causalRowLabel: string;
  causalNotApplicableBadge: string;
  assertionReasonCorrectKeyTitle: string;
  // Scale Estimation
  scaleInstruction: string;
  scaleUntouchedHint: string;
  scaleYourEstimateLabel: string;
  scaleTargetLabel: string;
  scaleDiffLabel: string;
  scaleExactZoneLabel: string;
  scaleCloseZoneLabel: string;
  scaleEditHint: string;
  hintShow: string;
  hintHide: string;
  hintTitle: string;
  checkAnswer: string;
  checkedBadge: string;
  evaluateWithAiSingle: string;
  evaluatingSingle: string;
  explanationTitle: string;
  referenceAnswerLabel: string;
  userAnswerLabel: string;
  correctAnswerLabel: string;
  unansweredText: string;
  statusLabels: Record<EvaluationStatus, string>;
  quizTypeLabels: Record<QuizType, string>;
  filterAll: string;
  filterCorrect: string;
  filterPartial: string;
  filterWrong: string;
  filterIncorrectOnly: string;
  filterUnansweredOnly: string;
  scoreLabel: string;
  finalScoreEyebrow: string;
  scoreProgressAriaLabel: string;
  aiFeedbackTitle: string;
  rubricTitle: string;
  yourOrderTitle: string;
  correctOrderTitle: string;
  yourPairsTitle: string;
  correctPairsTitle: string;
  // Result page & hero localization
  timedOutBadge: string;
  studyModeExam: string;
  studyModeLearning: string;
  questionCountSuffix: string;
  levelPrefix: string;
  unansweredShortLabel: string;
  durationLabel: string;
  avgPerQuestionSuffix: string;
  timeLimitPrefix: string;
  attemptPrefix: string;
  bestRecordLabel: string;
  deltaVsPreviousLabel: string;
  deltaSameLabel: string;
  retakeAction: string;
  retakeShortAction: string;
  drillWrongAction: string;
  drillWeakAction: string;
  drillShortWrong: string;
  drillShortWeak: string;
  remedialAiAction: string;
  remedialAiTooltipReady: string;
  remedialAiMissingKeyHint: string;
  reconfigureAction: string;
  newQuizAction: string;
  questionMapTitle: string;
  questionMapHint: string;
  questionMapExpand: string;
  questionMapCollapse: string;
  jumpNextWeakAction: string;
  scrollToTopLabel: string;
  questionPrefix: string;
  reviewSectionTitle: string;
  searchPlaceholder: string;
  clearSearchLabel: string;
  expandAllExplanations: string;
  collapseAllExplanations: string;
  emptyFilterMessage: string;
  emptySearchMessage: string;
  resetFilterAction: string;
  unansweredOptionNotice: string;
  shouldBePositionPrefix: string;
  correctAnswerBadge: string;
  confirmNewQuizTitle: string;
  confirmNewQuizDesc: string;
  confirmNewQuizConfirm: string;
  confirmNewQuizCancel: string;
  readyFallbackSummary: string;
  readyStartAction: string;
  readyCancelAction: string;
}

const ID_TEXT: QuizUiText = {
  trueLabel: 'Benar',
  trueSub: 'Pernyataan tepat',
  falseLabel: 'Salah',
  falseSub: 'Pernyataan keliru',
  shortAnswerLabel: 'Jawaban Singkat Anda',
  shortAnswerPlaceholder: 'Ketik jawaban singkat dan tepat di sini...',
  shortAnswerHelper: 'Akan dievaluasi langsung oleh AI berdasarkan ketepatan konsep.',
  essayLabel: 'Uraian Jawaban Esai Anda',
  essayPlaceholder:
    'Tuliskan penjelasan terstruktur, argumen, atau langkah penyelesaian Anda secara lengkap di sini...',
  essayHelper: 'Evaluasi AI mempertimbangkan ketepatan konsep, kelengkapan, dan penalaran.',
  orderingInstruction:
    'Seret kartu atau gunakan tombol panah naik/turun untuk menyusun urutan yang paling tepat dari atas ke bawah.',
  orderingConfirmCurrent: 'Gunakan urutan ini sebagai jawaban',
  orderingConfirmedBadge: 'Urutan tersimpan',
  matchingInstruction:
    'Pilih satu item di kolom kiri lalu klik pasangannya di kolom kanan untuk menghubungkan.',
  matchingLeftTitle: 'Premis / Konsep',
  matchingRightTitle: 'Padanan / Pasangan',
  matchingClearAll: 'Reset pasangan',
  matchingSelectedHint: 'Pilih padanan di kolom kanan untuk item yang disorot',
  categorizationInstruction:
    'Pilih atau seret setiap item ke kategori yang paling tepat di bawah ini.',
  categorizationSelectedHint: 'Ketuk salah satu kategori di bawah untuk menempatkan item yang disorot',
  categorizationPoolTitle: 'Item Belum Dikelompokkan',
  categorizationPoolDone: 'Semua item sudah ditempatkan',
  categorizationEmptyBucket: 'Ketuk di sini untuk memasukkan item',
  categorizationClearAll: 'Reset kelompok',
  categorizationShouldBePrefix: 'Seharusnya:',
  categorizationCorrectKeyTitle: 'Kunci Pengelompokan Benar',
  clozeInstruction:
    'Ketuk slot kosong lalu pilih kata yang paling tepat dari Bank Kata untuk melengkapi konteks.',
  clozeActiveSlotHintPrefix: 'Mengisi Rumpang',
  clozeWordBankTitle: 'Bank Kata',
  clozeClearAll: 'Reset isian',
  clozeBlankLabelPrefix: 'Rumpang',
  clozeCorrectPassageTitle: 'Konteks Lengkap Benar',
  oddOneOutInstruction:
    'Temukan pola kesamaan tersembunyi di antara item berikut, lalu pilih 1 item yang tidak cocok.',
  oddOneOutBadge: 'Penyusup',
  oddOneOutSharedTraitTitle: 'Pola Kesamaan Kelompok',
  oddOneOutKeyBadge: 'Kunci Penyusup',
  oddOneOutMemberLabel: 'Anggota kelompok',
  assertionReasonInstruction:
    'Nilai kebenaran Pernyataan dan Alasan secara terpisah, lalu tentukan hubungan sebab–akibatnya jika keduanya benar.',
  assertionLabel: 'Pernyataan (A)',
  reasonLabel: 'Alasan (R)',
  causalConnectorLabel: 'SEBAB',
  causalQuestionLabel: 'Apakah Alasan (R) menjelaskan secara langsung mengapa Pernyataan (A) benar?',
  causalYesLabel: 'Ya, Berhubungan Sebab–Akibat',
  causalYesSub: 'Alasan secara langsung menjelaskan pernyataan',
  causalNoLabel: 'Tidak Berhubungan',
  causalNoSub: 'Keduanya benar, tetapi berdiri sendiri',
  causalNotApplicableNote:
    'Hubungan sebab–akibat tidak berlaku karena salah satu atau kedua klaim bernilai Salah. Jawaban Anda sudah lengkap.',
  causalRowLabel: 'Hubungan Sebab–Akibat',
  causalNotApplicableBadge: 'Tidak berlaku',
  assertionReasonCorrectKeyTitle: 'Kunci Evaluasi Sebab–Akibat',
  scaleInstruction:
    'Geser penggaris, ketuk titik skala, atau gunakan tombol − / + untuk menentukan estimasi paling akurat.',
  scaleUntouchedHint: 'Geser atau ketuk penggaris untuk mulai menentukan estimasi Anda',
  scaleYourEstimateLabel: 'Estimasi Anda',
  scaleTargetLabel: 'Nilai Kunci',
  scaleDiffLabel: 'Selisih',
  scaleExactZoneLabel: 'Zona Tepat (100%)',
  scaleCloseZoneLabel: 'Zona Dekat (Parsial)',
  scaleEditHint: 'Ketuk angka untuk input manual',
  hintShow: 'Lihat Petunjuk',
  hintHide: 'Sembunyikan Petunjuk',
  hintTitle: 'Petunjuk Bertahap',
  checkAnswer: 'Periksa Jawaban',
  checkedBadge: 'Sudah Diperiksa',
  evaluateWithAiSingle: 'Nilai Soal Ini dengan AI',
  evaluatingSingle: 'Menilai dengan AI...',
  explanationTitle: 'Pembahasan Lengkap',
  referenceAnswerLabel: 'Jawaban Referensi / Kunci',
  userAnswerLabel: 'Jawaban Anda',
  correctAnswerLabel: 'Kunci Jawaban',
  unansweredText: 'Tidak dijawab',
  statusLabels: {
    correct: 'Benar',
    partial: 'Sebagian Tepat',
    incorrect: 'Salah',
    unanswered: 'Tidak Dijawab',
  },
  quizTypeLabels: {
    multiple_choice: 'Pilihan Ganda',
    true_false: 'Benar atau Salah',
    odd_one_out: 'Cari Sang Penyusup',
    ordering: 'Mengurutkan',
    matching: 'Menjodohkan',
    categorization: 'Pengelompokan',
    cloze: 'Lengkapi Rumpang',
    assertion_reason: 'Sebab–Akibat',
    scale_estimation: 'Estimasi Skala',
    short_answer: 'Isian Singkat',
    essay: 'Esai',
  },
  filterAll: 'Semua',
  filterCorrect: 'Benar',
  filterPartial: 'Sebagian Tepat',
  filterWrong: 'Salah & Kosong',
  filterIncorrectOnly: 'Salah',
  filterUnansweredOnly: 'Kosong',
  scoreLabel: 'Nilai',
  finalScoreEyebrow: 'Skor Akhir',
  scoreProgressAriaLabel: 'Progres nilai akhir kuis',
  aiFeedbackTitle: 'Evaluasi & Umpan Balik AI',
  rubricTitle: 'Poin Rubrik Penilaian',
  yourOrderTitle: 'Urutan Jawaban Anda',
  correctOrderTitle: 'Urutan Kunci Benar',
  yourPairsTitle: 'Pasangan Jawaban Anda',
  correctPairsTitle: 'Kunci Pasangan Benar',
  timedOutBadge: 'Waktu Habis (Auto-Submit)',
  studyModeExam: 'Mode Ujian',
  studyModeLearning: 'Mode Belajar',
  questionCountSuffix: 'soal',
  levelPrefix: 'Level',
  unansweredShortLabel: 'Kosong',
  durationLabel: 'Durasi',
  avgPerQuestionSuffix: 'dtk/soal',
  timeLimitPrefix: 'dari',
  attemptPrefix: 'Percobaan',
  bestRecordLabel: 'Rekor Terbaik',
  deltaVsPreviousLabel: 'dari sebelumnya',
  deltaSameLabel: 'Sama dengan sebelumnya',
  retakeAction: 'Kerjakan Ulang',
  retakeShortAction: 'Ulangi',
  drillWrongAction: 'Ulangi Salah',
  drillWeakAction: 'Latih Belum Tepat',
  drillShortWrong: 'Salah',
  drillShortWeak: 'Latih',
  remedialAiAction: 'Remedial AI',
  remedialAiTooltipReady:
    'Generate kuis baru yang khusus melatih konsep dari soal yang belum tepat',
  remedialAiMissingKeyHint:
    'Remedial AI membutuhkan Gemini API Key. Atur di menu Konfigurasi.',
  reconfigureAction: 'Konfigurasi',
  newQuizAction: 'Kuis Baru',
  questionMapTitle: 'Peta Pertanyaan',
  questionMapHint: 'Klik nomor untuk langsung menuju pembahasan',
  questionMapExpand: 'Tampilkan semua',
  questionMapCollapse: 'Ringkas peta',
  jumpNextWeakAction: 'Belum Tepat Berikutnya',
  scrollToTopLabel: 'Kembali ke atas',
  questionPrefix: 'Soal',
  reviewSectionTitle: 'Pembahasan Pertanyaan',
  searchPlaceholder: 'Cari kata kunci di soal atau pembahasan...',
  clearSearchLabel: 'Hapus pencarian',
  expandAllExplanations: 'Buka Semua Pembahasan',
  collapseAllExplanations: 'Tutup Semua Pembahasan',
  emptyFilterMessage: 'Tidak ada pertanyaan pada kategori filter ini.',
  emptySearchMessage: 'Tidak ada soal yang cocok dengan kata kunci pencarian.',
  resetFilterAction: 'Tampilkan Semua Soal',
  unansweredOptionNotice: 'Anda belum memilih jawaban pada soal ini.',
  shouldBePositionPrefix: 'Seharusnya #',
  correctAnswerBadge: 'Tepat · Jawaban Anda',
  confirmNewQuizTitle: 'Mulai kuis baru dari awal?',
  confirmNewQuizDesc:
    'Topik, catatan materi, dan file unggahan aktif akan dibersihkan. Riwayat hasil kuis ini tetap aman tersimpan di menu Riwayat.',
  confirmNewQuizConfirm: 'Ya, Mulai Kuis Baru',
  confirmNewQuizCancel: 'Tetap di Hasil',
  readyFallbackSummary:
    'Kuis Anda telah tersusun rapi. Ambil napas sejenak dan mulai saat Anda siap.',
  readyStartAction: 'Mulai Kuis',
  readyCancelAction: 'Batal',
};

const EN_TEXT: QuizUiText = {
  trueLabel: 'True',
  trueSub: 'Statement is accurate',
  falseLabel: 'False',
  falseSub: 'Statement is incorrect',
  shortAnswerLabel: 'Your Short Answer',
  shortAnswerPlaceholder: 'Type a concise, precise answer here...',
  shortAnswerHelper: 'Evaluated by AI based on conceptual accuracy and valid equivalents.',
  essayLabel: 'Your Essay Response',
  essayPlaceholder:
    'Write your structured explanation, arguments, or step-by-step reasoning here...',
  essayHelper: 'AI grading evaluates conceptual accuracy, completeness, and depth of reasoning.',
  orderingInstruction:
    'Drag cards or use the up/down arrows to arrange items in the exact order from top to bottom.',
  orderingConfirmCurrent: 'Confirm current order as answer',
  orderingConfirmedBadge: 'Order saved',
  matchingInstruction:
    'Select an item on the left, then click its matching counterpart on the right to pair them.',
  matchingLeftTitle: 'Premise / Prompt',
  matchingRightTitle: 'Matching Target',
  matchingClearAll: 'Reset pairs',
  matchingSelectedHint: 'Select a matching target on the right for the highlighted item',
  categorizationInstruction:
    'Select or drag each item into the matching category bucket below.',
  categorizationSelectedHint: 'Tap a category bucket below to place the highlighted item',
  categorizationPoolTitle: 'Uncategorized Items',
  categorizationPoolDone: 'All items placed',
  categorizationEmptyBucket: 'Tap here to place an item',
  categorizationClearAll: 'Reset groups',
  categorizationShouldBePrefix: 'Belongs in:',
  categorizationCorrectKeyTitle: 'Correct Categorization Key',
  clozeInstruction:
    'Select a blank slot and tap the best-fitting chip from the Word Bank to complete the passage.',
  clozeActiveSlotHintPrefix: 'Filling Blank',
  clozeWordBankTitle: 'Word Bank',
  clozeClearAll: 'Reset blanks',
  clozeBlankLabelPrefix: 'Blank',
  clozeCorrectPassageTitle: 'Correct Complete Passage',
  oddOneOutInstruction:
    'Identify the hidden unifying trait shared by the group, then select the 1 outlier that does not belong.',
  oddOneOutBadge: 'Outlier',
  oddOneOutSharedTraitTitle: 'Hidden Shared Pattern',
  oddOneOutKeyBadge: 'Correct Outlier',
  oddOneOutMemberLabel: 'Group member',
  assertionReasonInstruction:
    'Evaluate the truth of Assertion and Reason separately, then judge their causal relationship if both are true.',
  assertionLabel: 'Assertion (A)',
  reasonLabel: 'Reason (R)',
  causalConnectorLabel: 'BECAUSE',
  causalQuestionLabel: 'Does Reason (R) directly explain why Assertion (A) is true?',
  causalYesLabel: 'Yes, Direct Cause & Effect',
  causalYesSub: 'Reason directly explains the assertion',
  causalNoLabel: 'No Causal Link',
  causalNoSub: 'Both are true, but independent',
  causalNotApplicableNote:
    'Causal link is not applicable because at least one statement is False. Your response is complete.',
  causalRowLabel: 'Causal Relationship',
  causalNotApplicableBadge: 'Not applicable',
  assertionReasonCorrectKeyTitle: 'Assertion–Reason Answer Key',
  scaleInstruction:
    'Slide the ruler, tap a tick, or use the − / + fine controls to place your closest estimate.',
  scaleUntouchedHint: 'Drag or tap along the ruler to set your estimate',
  scaleYourEstimateLabel: 'Your Estimate',
  scaleTargetLabel: 'Target Value',
  scaleDiffLabel: 'Offset',
  scaleExactZoneLabel: 'Exact Zone (100%)',
  scaleCloseZoneLabel: 'Close Zone (Partial)',
  scaleEditHint: 'Tap value to type precisely',
  hintShow: 'Show Hint',
  hintHide: 'Hide Hint',
  hintTitle: 'Study Hint',
  checkAnswer: 'Check Answer',
  checkedBadge: 'Checked',
  evaluateWithAiSingle: 'Grade This Answer with AI',
  evaluatingSingle: 'Grading with AI...',
  explanationTitle: 'Detailed Explanation',
  referenceAnswerLabel: 'Reference Answer / Key',
  userAnswerLabel: 'Your Answer',
  correctAnswerLabel: 'Correct Answer',
  unansweredText: 'Unanswered',
  statusLabels: {
    correct: 'Correct',
    partial: 'Partially Correct',
    incorrect: 'Incorrect',
    unanswered: 'Unanswered',
  },
  quizTypeLabels: {
    multiple_choice: 'Multiple Choice',
    true_false: 'True or False',
    odd_one_out: 'Odd One Out',
    ordering: 'Ordering',
    matching: 'Matching',
    categorization: 'Categorization',
    cloze: 'Fill in the Blanks',
    assertion_reason: 'Assertion–Reason',
    scale_estimation: 'Scale Estimation',
    short_answer: 'Short Answer',
    essay: 'Essay',
  },
  filterAll: 'All',
  filterCorrect: 'Correct',
  filterPartial: 'Partially Correct',
  filterWrong: 'Wrong & Blank',
  filterIncorrectOnly: 'Incorrect',
  filterUnansweredOnly: 'Blank',
  scoreLabel: 'Score',
  finalScoreEyebrow: 'Final Score',
  scoreProgressAriaLabel: 'Final quiz score progress',
  aiFeedbackTitle: 'AI Grading & Feedback',
  rubricTitle: 'Grading Rubric Criteria',
  yourOrderTitle: 'Your Submitted Order',
  correctOrderTitle: 'Correct Reference Order',
  yourPairsTitle: 'Your Submitted Pairs',
  correctPairsTitle: 'Correct Reference Pairs',
  timedOutBadge: 'Time Up (Auto-Submit)',
  studyModeExam: 'Exam Mode',
  studyModeLearning: 'Learning Mode',
  questionCountSuffix: 'questions',
  levelPrefix: 'Level',
  unansweredShortLabel: 'Blank',
  durationLabel: 'Duration',
  avgPerQuestionSuffix: 's/q',
  timeLimitPrefix: 'of',
  attemptPrefix: 'Attempt',
  bestRecordLabel: 'Personal Best',
  deltaVsPreviousLabel: 'vs previous',
  deltaSameLabel: 'Same as previous',
  retakeAction: 'Retake Quiz',
  retakeShortAction: 'Retake',
  drillWrongAction: 'Retry Incorrect',
  drillWeakAction: 'Practice Weak',
  drillShortWrong: 'Missed',
  drillShortWeak: 'Practice',
  remedialAiAction: 'Remedial AI',
  remedialAiTooltipReady:
    'Generate a fresh quiz targeting concepts from questions you missed',
  remedialAiMissingKeyHint:
    'Remedial AI requires a Gemini API Key. Add one in Configure.',
  reconfigureAction: 'Configure',
  newQuizAction: 'New Quiz',
  questionMapTitle: 'Question Map',
  questionMapHint: 'Click a number to jump to its review',
  questionMapExpand: 'Show all',
  questionMapCollapse: 'Collapse map',
  jumpNextWeakAction: 'Next Missed Item',
  scrollToTopLabel: 'Back to top',
  questionPrefix: 'Question',
  reviewSectionTitle: 'Question Review',
  searchPlaceholder: 'Search keywords in questions or explanations...',
  clearSearchLabel: 'Clear search',
  expandAllExplanations: 'Expand All Explanations',
  collapseAllExplanations: 'Collapse All Explanations',
  emptyFilterMessage: 'No questions match the selected filter.',
  emptySearchMessage: 'No questions match your search query.',
  resetFilterAction: 'Show All Questions',
  unansweredOptionNotice: 'You did not select an answer for this question.',
  shouldBePositionPrefix: 'Should be #',
  correctAnswerBadge: 'Correct · Your Answer',
  confirmNewQuizTitle: 'Start a brand new quiz?',
  confirmNewQuizDesc:
    'Your active topic, material notes, and uploaded files will be cleared. This quiz result remains saved in History.',
  confirmNewQuizConfirm: 'Yes, Start New Quiz',
  confirmNewQuizCancel: 'Stay on Results',
  readyFallbackSummary:
    'Your quiz is ready. Take a calm moment and begin whenever you are ready.',
  readyStartAction: 'Start Quiz',
  readyCancelAction: 'Cancel',
};

export function getQuizUiText(language: QuizLanguage): QuizUiText {
  return language === 'en' ? EN_TEXT : ID_TEXT;
}
