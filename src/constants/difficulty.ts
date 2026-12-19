import type { DifficultyLevel } from '../types/quiz';

export interface DifficultyProfile {
  level: DifficultyLevel;
  label: string;
  shortLabel: string;
  tier: string;
  description: string;
  aiDirective: string;
}

export const DIFFICULTY_LEVELS: readonly DifficultyProfile[] = [
  {
    level: 1,
    label: 'Pengenalan',
    shortLabel: 'L1',
    tier: 'Fondasi',
    description: 'Fakta tunggal eksplisit, istilah dasar, dan pengenalan konsep langsung tanpa jebakan.',
    aiDirective: [
      'DIFFICULTY LEVEL 1/9 — ABSOLUTE BEGINNER / FOUNDATIONAL RECALL (Bloom: Remember).',
      '• Ask ONLY single-step, explicit factual recall or basic terminology recognition directly stated in the material.',
      '• Keep wording direct, short, and unmistakable; zero tricks, zero multi-concept combinations.',
      '• For Multiple Choice (5 options): 4 distractors must be clearly distinct and obviously wrong to anyone who read the basics.',
      '• For True/False: Make statements cleanly and unambiguously true or blatantly false on a core fact.',
      '• For Short Answer/Essay: Expect brief, single-fact recall or simple 1-sentence definitions.',
    ].join('\n'),
  },
  {
    level: 2,
    label: 'Dasar',
    shortLabel: 'L2',
    tier: 'Fondasi',
    description: 'Pemahaman definisi sederhana, parafrase ringan, dan klasifikasi langsung dari inti materi.',
    aiDirective: [
      'DIFFICULTY LEVEL 2/9 — ELEMENTARY COMPREHENSION (Bloom: Understand).',
      '• Test straightforward comprehension via light paraphrasing, simple examples, or direct categorization of core concepts.',
      '• Avoid pure word-for-word copying, yet keep reasoning single-layered and accessible.',
      '• For Multiple Choice (5 options): Distractors should belong to the same general domain but remain clearly distinguishable.',
      '• For True/False: Paraphrase core principles with clear semantic differences for false statements.',
      '• For Short Answer/Essay: Ask for concise explanations in the learner’s own words covering 1–2 core points.',
    ].join('\n'),
  },
  {
    level: 3,
    label: 'Menengah Bawah',
    shortLabel: 'L3',
    tier: 'Terapan',
    description: 'Penerapan satu konsep pada contoh konkret atau situasi sederhana yang lugas.',
    aiDirective: [
      'DIFFICULTY LEVEL 3/9 — DIRECT APPLICATION (Bloom: Apply - Basic).',
      '• Require applying a single concept, formula, or rule to a concrete, realistic everyday scenario.',
      '• Learners must understand how a rule works in practice rather than merely memorizing its definition.',
      '• For Multiple Choice (5 options): Include 1–2 plausible surface-level distractors alongside 2–3 moderate distractors.',
      '• For True/False: Present concrete mini-scenarios and ask whether the stated outcome/conclusion holds.',
      '• For Short Answer/Essay: Ask learners to apply a principle to a clear example and justify briefly.',
    ].join('\n'),
  },
  {
    level: 4,
    label: 'Menengah',
    shortLabel: 'L4',
    tier: 'Terapan',
    description: 'Hubungan sebab-akibat, perbandingan dua konsep, dan pengecoh yang masuk akal.',
    aiDirective: [
      'DIFFICULTY LEVEL 4/9 — CONCEPTUAL INTERMEDIATE (Bloom: Apply & Compare).',
      '• Require comparing two related concepts, identifying cause-and-effect chains, or interpreting structured information.',
      '• Questions must NOT be solvable by surface keyword matching alone.',
      '• For Multiple Choice (5 options): At least 3 distractors must sound credible and represent common partial misunderstandings.',
      '• For True/False: Test relational accuracy (e.g., direction of causality, scope of conditions).',
      '• For Short Answer/Essay: Require structured comparison or causal reasoning with at least 2–3 distinct logical points.',
    ].join('\n'),
  },
  {
    level: 5,
    label: 'Menengah Atas',
    shortLabel: 'L5',
    tier: 'Analitis',
    description: 'Pemecahan kasus 2–3 tahap, pengecualian aturan, dan pengecoh berbasis miskonsepsi umum.',
    aiDirective: [
      'DIFFICULTY LEVEL 5/9 — ANALYTICAL PROBLEM SOLVING (Bloom: Analyze).',
      '• Construct multi-step reasoning tasks (2–3 inference steps), boundary conditions, or diagnosis of subtle flaws.',
      '• Embed realistic contextual scenarios where learners must isolate relevant variables from noise.',
      '• For Multiple Choice (5 options): ALL 4 distractors must reflect genuine domain misconceptions or intermediate calculation/logic errors.',
      '• For True/False: Use nuanced conditional statements where a subtle exception or quantifier determines validity.',
      '• For Short Answer/Essay: Demand clear analytical breakdown, identifying underlying mechanisms and exceptions.',
    ].join('\n'),
  },
  {
    level: 6,
    label: 'Mahir',
    shortLabel: 'L6',
    tier: 'Analitis',
    description: 'Sintesis multi-konsep, studi kasus dengan variabel pengganggu, dan evaluasi kritis.',
    aiDirective: [
      'DIFFICULTY LEVEL 6/9 — ADVANCED SYNTHESIS & EVALUATION (Bloom: Analyze / Evaluate).',
      '• Combine 2–3 distinct sub-concepts simultaneously inside rich case studies or non-obvious problem scenarios.',
      '• Include plausible red herrings or competing constraints that require disciplined critical evaluation.',
      '• For Multiple Choice (5 options): Every option must be technically well-crafted and nearly equal in length/specificity; choosing correctly requires rejecting 4 high-plausibility traps.',
      '• For True/False: Craft tightly scoped assertions testing subtle interactions between two principles.',
      '• For Short Answer/Essay: Require multi-perspective evaluation, trade-off analysis, and rigorous justification.',
    ].join('\n'),
  },
  {
    level: 7,
    label: 'Lanjut',
    shortLabel: 'L7',
    tier: 'Kompetitif',
    description: 'Setara ujian seleksi/olimpiade; penalaran mendalam multi-lapisan dengan pengecoh sangat ketat.',
    aiDirective: [
      'DIFFICULTY LEVEL 7/9 — COMPETITIVE / OLYMPIAD-GRADE REASONING (Bloom: Evaluate / Deep Inference).',
      '• Design rigorous, multi-layered analytical problems on par with national olympiads, graduate entrance exams, or senior professional certifications.',
      '• Do NOT test simple recall. Every question must require chaining multiple non-trivial deductions, spotting hidden assumptions, or predicting second-order consequences.',
      '• For Multiple Choice (5 options): All 5 choices must be intellectually formidable, differing by subtle logical, quantitative, or conceptual precision; eliminate every giveaway clue.',
      '• For True/False: Present deep counter-intuitive propositions or strict formal claims where superficial intuition fails.',
      '• For Short Answer/Essay: Demand rigorous step-by-step argumentation, explicit assumptions, and precision terminology.',
    ].join('\n'),
  },
  {
    level: 8,
    label: 'Pakar',
    shortLabel: 'L8',
    tier: 'Pakar',
    description: 'Kasus tepi (edge cases), kritik metodologi/argumen, dan abstraksi lintas-konsep tinggi.',
    aiDirective: [
      'DIFFICULTY LEVEL 8/9 — EXPERT / EDGE-CASE MASTERY (Bloom: Evaluate / Create).',
      '• Target subtle edge cases, failure modes, theoretical limits, methodological critiques, and high-abstraction cross-concept synthesis.',
      '• Assume full mastery of fundamentals; never waste question space on standard textbook patterns.',
      '• For Multiple Choice (5 options): Craft expert-level discriminators where each distractor would be correct under a slightly different assumption, forcing exact constraint checking.',
      '• For True/False: Test razor-thin boundary theorems, invariant breakdowns, or subtle logical fallacies that fool competent practitioners.',
      '• For Short Answer/Essay: Require expert-level critique, edge-case defense, or designing a robust solution under conflicting constraints.',
    ].join('\n'),
  },
  {
    level: 9,
    label: 'Grandmaster',
    shortLabel: 'L9',
    tier: 'Ekstrem',
    description: 'Kompleksitas puncak: deduksi mendalam, anomali tersembunyi, dan sintesis tingkat riset.',
    aiDirective: [
      'DIFFICULTY LEVEL 9/9 — GRANDMASTER / EXTREME RESEARCH-GRADE RIGOR (Maximum Cognitive Ceiling).',
      '• Push complexity to the absolute maximum strictly grounded in the topic/material: multi-stage synthesis, paradox/anomaly resolution, first-principles deduction, and adversarial edge-case reasoning.',
      '• NEVER simplify or soften the question. An average well-prepared student should struggle significantly; only deep structural mastery should unlock the correct answer.',
      '• For Multiple Choice (5 options): Construct 5 ultra-precise, deeply technical options with zero stylistic tells; every distractor represents a sophisticated near-miss that fails only under rigorous scrutiny.',
      '• For True/False: Formulate highly non-trivial invariant claims, subtle counterexample traps, or deep structural implications.',
      '• For Short Answer/Essay: Require research-caliber synthesis, explicit proof/justification chains, counter-argument handling, and exact conceptual rigor.',
    ].join('\n'),
  },
] as const;

export function getDifficultyProfile(level: DifficultyLevel): DifficultyProfile {
  return DIFFICULTY_LEVELS[level - 1];
}
