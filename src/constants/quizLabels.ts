import type { EvaluationStatus, QuizLanguage } from '../types/quiz';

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
  filterAll: string;
  filterCorrect: string;
  filterPartial: string;
  filterWrong: string;
  scoreLabel: string;
  aiFeedbackTitle: string;
  rubricTitle: string;
  yourOrderTitle: string;
  correctOrderTitle: string;
  yourPairsTitle: string;
  correctPairsTitle: string;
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
  filterAll: 'Semua',
  filterCorrect: 'Benar',
  filterPartial: 'Sebagian Tepat',
  filterWrong: 'Salah & Kosong',
  scoreLabel: 'Nilai',
  aiFeedbackTitle: 'Evaluasi & Umpan Balik AI',
  rubricTitle: 'Poin Rubrik Penilaian',
  yourOrderTitle: 'Urutan Jawaban Anda',
  correctOrderTitle: 'Urutan Kunci Benar',
  yourPairsTitle: 'Pasangan Jawaban Anda',
  correctPairsTitle: 'Kunci Pasangan Benar',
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
  filterAll: 'All',
  filterCorrect: 'Correct',
  filterPartial: 'Partially Correct',
  filterWrong: 'Wrong & Blank',
  scoreLabel: 'Score',
  aiFeedbackTitle: 'AI Grading & Feedback',
  rubricTitle: 'Grading Rubric Criteria',
  yourOrderTitle: 'Your Submitted Order',
  correctOrderTitle: 'Correct Reference Order',
  yourPairsTitle: 'Your Submitted Pairs',
  correctPairsTitle: 'Correct Reference Pairs',
};

export function getQuizUiText(language: QuizLanguage): QuizUiText {
  return language === 'en' ? EN_TEXT : ID_TEXT;
}
