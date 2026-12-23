import type { ExploreAspectDefinition, ExploreDimensionId, ExploreDimensionMeta } from '../types/explore';

export const EXPLORE_DIMENSIONS: readonly ExploreDimensionMeta[] = [
  {
    id: 'structure',
    label: 'Struktur & Fondasi',
    shortLabel: 'Struktur',
    description: 'Peta cabang materi, prasyarat, konsep kunci, taksonomi, dan alur belajar.',
    accentTone: 'indigo',
  },
  {
    id: 'inquiry',
    label: 'Pemantik & Inkuiri',
    shortLabel: 'Inkuiri',
    description: 'Pemantik rasa ingin tahu serta pertanyaan dasar, panduan, kritis, hingga filosofis.',
    accentTone: 'violet',
  },
  {
    id: 'mechanism',
    label: 'Mekanisme & Kedalaman',
    shortLabel: 'Mekanisme',
    description: 'Sebab-akibat, perbandingan konsep, mitos, paradoks, kasus tepi, dan debat.',
    accentTone: 'sky',
  },
  {
    id: 'context',
    label: 'Dunia Nyata & Lintas Bidang',
    shortLabel: 'Konteks',
    description: 'Studi kasus, aplikasi praktis, sejarah, lintas disiplin, etika, dan tren masa depan.',
    accentTone: 'emerald',
  },
  {
    id: 'intuition',
    label: 'Intuisi, Analogi & Skala',
    shortLabel: 'Intuisi',
    description: 'Analogi sehari-hari gaya Feynman serta angka, skala, dan fakta kuantitatif.',
    accentTone: 'amber',
  },
  {
    id: 'action',
    label: 'Praktik & Belajar Aktif',
    shortLabel: 'Praktik',
    description: 'Eksperimen mini, skenario keputusan, dan ide proyek/investigasi mandiri.',
    accentTone: 'rose',
  },
] as const;

/**
 * 26 comprehensive exploration aspects distributed across 6 dimensions.
 * Core aspects are prioritized in initial exploration; all remaining aspects can be expanded on-demand.
 */
export const EXPLORE_ASPECTS: readonly ExploreAspectDefinition[] = [
  // 1. Struktur & Fondasi
  {
    id: 'subtopics',
    dimensionId: 'structure',
    label: 'Sub-Topik & Cabang Materi',
    description: 'Cabang-cabang utama dari konsep dasar hingga spesialisasi lanjutan.',
    isCore: true,
  },
  {
    id: 'prerequisites',
    dimensionId: 'structure',
    label: 'Prasyarat & Pengetahuan Awal',
    description: 'Konsep fondasi yang sebaiknya dikuasai dulu sebelum mendalami topik ini.',
  },
  {
    id: 'key_concepts',
    dimensionId: 'structure',
    label: 'Konsep Kunci, Prinsip & Hukum',
    description: 'Istilah, teori, hukum, atau pilar utama yang menopang keseluruhan topik.',
  },
  {
    id: 'taxonomy',
    dimensionId: 'structure',
    label: 'Taksonomi & Klasifikasi',
    description: 'Pembagian jenis, spektrum, atau kategori penting di dalam topik.',
  },
  {
    id: 'learning_path',
    dimensionId: 'structure',
    label: 'Alur Belajar Bertahap',
    description: 'Urutan langkah belajar progresif dari pemula sampai mahir.',
  },

  // 2. Pemantik & Inkuiri
  {
    id: 'curiosity_hooks',
    dimensionId: 'inquiry',
    label: 'Pemantik Rasa Ingin Tahu',
    description: 'Fenomena mengejutkan dan curiosity gap yang langsung memicu rasa penasaran.',
    isCore: true,
  },
  {
    id: 'basic_questions',
    dimensionId: 'inquiry',
    label: 'Pertanyaan Dasar',
    description: 'Pertanyaan pengenalan untuk membangun pemahaman definisi dan konsep inti.',
    isCore: true,
  },
  {
    id: 'guided_questions',
    dimensionId: 'inquiry',
    label: 'Pertanyaan Panduan',
    description: 'Pertanyaan bertahap untuk menuntun belajar aktif dan cara kerja konsep.',
    isCore: true,
  },
  {
    id: 'critical_questions',
    dimensionId: 'inquiry',
    label: 'Pertanyaan Kritis & Evaluatif',
    description: 'Pertanyaan analitis yang menguji asumsi, batas teori, dan trade-off.',
    isCore: true,
  },
  {
    id: 'what_if_questions',
    dimensionId: 'inquiry',
    label: 'Pertanyaan Filosofis & "Bagaimana Jika?"',
    description: 'Eksperimen pikiran dan skenario hipotetis untuk memperluas cara pandang.',
  },

  // 3. Mekanisme & Kedalaman
  {
    id: 'mechanisms',
    dimensionId: 'mechanism',
    label: 'Mekanisme & Rantai Sebab–Akibat',
    description: 'Alur kerja sistem, proses bertahap, dan hubungan kausalitas di balik fenomena.',
  },
  {
    id: 'comparisons',
    dimensionId: 'mechanism',
    label: 'Perbandingan Konsep (X vs Y)',
    description: 'Konsep serupa yang sering tertukar beserta perbedaan fundamentalnya.',
  },
  {
    id: 'myths_misconceptions',
    dimensionId: 'mechanism',
    label: 'Mitos, Miskonsepsi & Jebakan Umum',
    description: 'Kesalahpahaman populer yang sering terjadi dan klarifikasi ilmiahnya.',
  },
  {
    id: 'paradoxes_edge_cases',
    dimensionId: 'mechanism',
    label: 'Paradoks, Anomali & Kasus Tepi',
    description: 'Kondisi ekstrem atau anomali ketika aturan biasa terasa kontra-intuitif.',
  },
  {
    id: 'debates_schools',
    dimensionId: 'mechanism',
    label: 'Debat, Kontroversi & Mazhab Pemikiran',
    description: 'Perbedaan sudut pandang antar ahli atau pendekatan yang saling bersaing.',
  },

  // 4. Dunia Nyata & Lintas Bidang
  {
    id: 'case_studies',
    dimensionId: 'context',
    label: 'Studi Kasus & Fenomena Nyata',
    description: 'Peristiwa ikonik, contoh konkret, dan kasus nyata dari topik ini.',
  },
  {
    id: 'practical_applications',
    dimensionId: 'context',
    label: 'Aplikasi Praktis & Industri',
    description: 'Penerapan langsung di dunia kerja, teknologi, atau kehidupan sehari-hari.',
  },
  {
    id: 'history_evolution',
    dimensionId: 'context',
    label: 'Sejarah, Tokoh & Evolusi Ide',
    description: 'Asal-usul, tokoh penting, dan pergeseran paradigma dari masa ke masa.',
  },
  {
    id: 'interdisciplinary',
    dimensionId: 'context',
    label: 'Koneksi Lintas Disiplin',
    description: 'Kaitan tak terduga antara topik ini dengan bidang ilmu lainnya.',
  },
  {
    id: 'ethics_impact',
    dimensionId: 'context',
    label: 'Dampak Sosial, Etika & Risiko',
    description: 'Konsekuensi moral, regulasi, sosial, ekonomi, atau lingkungan.',
  },
  {
    id: 'future_trends',
    dimensionId: 'context',
    label: 'Tren Mutakhir & Masa Depan',
    description: 'Riset terkini, inovasi terbaru, dan pertanyaan yang belum terpecahkan.',
  },

  // 5. Intuisi, Analogi & Skala
  {
    id: 'analogies',
    dimensionId: 'intuition',
    label: 'Analogi & Metafora Sehari-hari',
    description: 'Cara memahami konsep rumit lewat perumpamaan akrab bergaya Feynman.',
  },
  {
    id: 'quantitative_scale',
    dimensionId: 'intuition',
    label: 'Angka, Skala & Fakta Kuantitatif',
    description: 'Besaran, statistik, dan perbandingan skala untuk melatih intuisi angka.',
  },

  // 6. Praktik & Belajar Aktif
  {
    id: 'mini_experiments',
    dimensionId: 'action',
    label: 'Eksperimen, Observasi & Tantangan Mini',
    description: 'Aktivitas observasi atau uji coba kecil untuk membuktikan konsep sendiri.',
  },
  {
    id: 'decision_scenarios',
    dimensionId: 'action',
    label: 'Skenario Masalah & Simulasi Keputusan',
    description: 'Mini-kasus tempat pembelajar harus menganalisis dan mengambil keputusan.',
  },
  {
    id: 'mini_projects',
    dimensionId: 'action',
    label: 'Ide Proyek & Riset Mini',
    description: 'Cara mendalami topik secara aktif melalui proyek atau investigasi singkat.',
  },
] as const;

export const EXPLORE_EXAMPLE_QUERIES = [
  'Termodinamika & Entropi',
  'Cara Kerja Memori Manusia',
  'Inflasi & Kebijakan Moneter',
  'Arsitektur Sistem Terdistribusi',
  'Evolusi & Seleksi Alam',
  'Filsafat Stoikisme',
] as const;

export function getExploreDimensionMeta(id: ExploreDimensionId): ExploreDimensionMeta {
  return EXPLORE_DIMENSIONS.find((d) => d.id === id) ?? EXPLORE_DIMENSIONS[0];
}

export function getExploreAspectById(id: string): ExploreAspectDefinition | undefined {
  return EXPLORE_ASPECTS.find((a) => a.id === id);
}
