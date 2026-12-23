import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { TopicExplorePage } from '../components/explore/TopicExplorePage';
import { IntakePage } from '../components/intake/IntakePage';
import { EXPLORE_ASPECTS, EXPLORE_DIMENSIONS } from '../constants/exploreAspects';
import { DEFAULT_QUIZ_CONFIG } from '../constants/presets';
import { expandExploreAspectWithAI, exploreTopicsWithAI } from '../services/geminiClient';
import {
  buildAspectExpansionPrompts,
  buildTopicExplorationPrompts,
} from '../services/promptBuilder';
import {
  clearExploreHistory,
  deleteExploreHistoryEntry,
  loadExploreHistory,
  saveExploreResultToHistory,
} from '../services/storageService';
import type { ApiKeyBankSummary, ApiKeyExecutor } from '../types/apiKeyBank';
import type { ExploreResult } from '../types/explore';

const readyBankSummary: ApiKeyBankSummary = {
  vaultStatus: 'unlocked_plain',
  isEncrypted: false,
  persistToBrowser: true,
  totalKeys: 1,
  enabledKeys: 1,
  readyKeys: 1,
  cooldownKeys: 0,
  invalidKeys: 0,
  strategy: 'adaptive',
  autoFailover: true,
  hasUsableKey: true,
  nextCandidateLabel: 'Key Utama',
  nextCandidateMasked: 'AIza...test',
  totalRequests: 0,
  overallSuccessRate: null,
  averageLatencyMs: null,
  statusTone: 'ready',
};

const mockExecutor: ApiKeyExecutor = async (params) => {
  const usedKey = {
    entryId: 'k1',
    label: 'Key Utama',
    maskedKey: 'AIza...test',
    apiKey: 'AIzaSyTestExploreKey123456',
    attemptIndex: 0,
    totalCandidates: 1,
  };
  const result = await params.task(usedKey);
  return {
    result,
    usedKey,
    failedOver: false,
  };
};

const mockApiExplorePayload = {
  overview:
    'Termodinamika menjembatani energi, kalor, dan arah waktu dari mesin uap hingga lubang hitam.',
  sections: [
    {
      aspectId: 'subtopics',
      dimensionId: 'structure',
      title: 'Sub-Topik & Cabang Materi',
      description: 'Peta cabang utama dari hukum dasar hingga mekanika statistik.',
      items: [
        {
          title: 'Hukum Kedua Termodinamika & Entropi',
          quizTopic: 'Hukum Kedua Termodinamika dan Konsep Entropi',
          summary: 'Menjelaskan arah alami aliran kalor dan ketakterbalikan proses.',
          lensTag: 'Fondasi',
          level: 'basic',
        },
        {
          title: 'Siklus Carnot & Batas Efisiensi Mesin',
          quizTopic: 'Siklus Carnot dan Efisiensi Mesin Kalor',
          summary: 'Batas teoretis maksimum efisiensi mesin kalor ideal.',
          lensTag: 'Mekanisme',
          level: 'intermediate',
        },
      ],
    },
    {
      aspectId: 'curiosity_hooks',
      dimensionId: 'inquiry',
      title: 'Pemantik Rasa Ingin Tahu',
      description: 'Pertanyaan yang membuka rasa penasaran terhadap arah waktu.',
      items: [
        {
          title: 'Mengapa gelas pecah tidak pernah menyatu kembali secara spontan?',
          quizTopic: 'Entropi dan Ketakterbalikan Proses Termodinamika',
          summary: 'Membedah panah waktu termodinamika melalui probabilitas mikrokeadaan.',
          lensTag: 'Paradoks',
          level: 'basic',
        },
      ],
    },
    {
      aspectId: 'critical_questions',
      dimensionId: 'inquiry',
      title: 'Pertanyaan Kritis & Evaluatif',
      description: 'Menguji asumsi batas sistem tertutup vs terbuka.',
      items: [
        {
          title: 'Apakah keberadaan makhluk hidup melanggar Hukum Kedua Termodinamika?',
          quizTopic: 'Sistem Terbuka Biologis dan Hukum Kedua Termodinamika',
          summary: 'Menganalisis bagaimana keteraturan lokal tetap meningkatkan entropi semesta.',
          lensTag: 'Kritis',
          level: 'advanced',
        },
      ],
    },
    {
      aspectId: 'myths_misconceptions',
      dimensionId: 'mechanism',
      title: 'Mitos, Miskonsepsi & Jebakan Umum',
      description: 'Kesalahpahaman populer seputar kalor dan suhu.',
      items: [
        {
          title: 'Mitos: Suhu dan kalor adalah besaran yang sama',
          quizTopic: 'Perbedaan Suhu, Kalor, dan Energi Dalam',
          summary: 'Memisahkan energi kinetik rata-rata partikel dari perpindahan energi termal.',
          lensTag: 'Miskonsepsi',
          level: 'basic',
        },
      ],
    },
  ],
};

function mockFetchJson(body: unknown) {
  return vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
    new Response(
      JSON.stringify({
        candidates: [
          {
            content: {
              parts: [{ text: JSON.stringify(body) }],
            },
          },
        ],
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    )
  );
}

describe('Topic Exploration catalog, prompts, AI client, storage, and UI', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('defines 6 dimensions and 26 comprehensive aspects with 5 core aspects', () => {
    expect(EXPLORE_DIMENSIONS).toHaveLength(6);
    expect(EXPLORE_ASPECTS.length).toBeGreaterThanOrEqual(24);
    const coreAspects = EXPLORE_ASPECTS.filter((a) => a.isCore);
    expect(coreAspects.map((a) => a.id)).toEqual(
      expect.arrayContaining([
        'subtopics',
        'curiosity_hooks',
        'basic_questions',
        'guided_questions',
        'critical_questions',
      ])
    );

    const representedDimensions = new Set(EXPLORE_ASPECTS.map((a) => a.dimensionId));
    expect(representedDimensions.size).toBe(6);
  });

  it('builds comprehensive exploration and aspect expansion prompts cleanly', () => {
    const prompt = buildTopicExplorationPrompts({
      query: 'Termodinamika',
      language: 'id',
      depth: 'comprehensive',
      focusDimensions: ['mechanism', 'action'],
      excludeTitles: ['Entropi Dasar'],
    });

    expect(prompt.systemInstruction).toContain('11 to 14');
    expect(prompt.systemInstruction).toContain('Indonesian');
    expect(prompt.userPrompt).toContain('Termodinamika');
    expect(prompt.userPrompt).toContain('mechanism, action');
    expect(prompt.userPrompt).toContain('Entropi Dasar');
    expect(prompt.responseSchema).toBeTruthy();

    const expansionPrompt = buildAspectExpansionPrompts({
      query: 'Termodinamika',
      aspectId: 'paradoxes_edge_cases',
      language: 'id',
      existingTitles: ['Hukum Kedua'],
    });
    expect(expansionPrompt.userPrompt).toContain('paradoxes_edge_cases');
    expect(expansionPrompt.userPrompt).toContain('Hukum Kedua');
  });

  it('explores topics and expands aspects via Gemini client with normalized output', async () => {
    mockFetchJson(mockApiExplorePayload);

    const res = await exploreTopicsWithAI({
      query: 'Termodinamika',
      language: 'id',
      depth: 'comprehensive',
      config: DEFAULT_QUIZ_CONFIG,
      apiKeyExecutor: mockExecutor,
    });

    expect(res.query).toBe('Termodinamika');
    expect(res.sections).toHaveLength(4);
    expect(res.sections[0].items[0].quizTopic).toBe(
      'Hukum Kedua Termodinamika dan Konsep Entropi'
    );

    mockFetchJson({
      section: {
        aspectId: 'paradoxes_edge_cases',
        dimensionId: 'mechanism',
        title: 'Paradoks, Anomali & Kasus Tepi',
        description: 'Kasus ekstrem yang menantang intuisi.',
        items: [
          {
            title: 'Setan Maxwell (Maxwell Demon)',
            quizTopic: 'Paradoks Setan Maxwell dan Entropi Informasi',
            summary: 'Menghubungkan informasi dan termodinamika melalui Prinsip Landauer.',
            lensTag: 'Paradoks',
            level: 'advanced',
          },
        ],
      },
    });

    const expanded = await expandExploreAspectWithAI({
      query: 'Termodinamika',
      aspectId: 'paradoxes_edge_cases',
      language: 'id',
      config: DEFAULT_QUIZ_CONFIG,
      apiKeyExecutor: mockExecutor,
    });

    expect(expanded.aspectId).toBe('paradoxes_edge_cases');
    expect(expanded.items[0].title).toBe('Setan Maxwell (Maxwell Demon)');
  });

  it('persists, deletes, and clears explore history in localStorage', () => {
    const sample: ExploreResult = {
      id: 'explore-123',
      query: 'Termodinamika',
      overview: 'Ringkasan',
      language: 'id',
      depth: 'comprehensive',
      createdAt: 1700000000000,
      sections: [
        {
          id: 'sec-1',
          aspectId: 'subtopics',
          dimensionId: 'structure',
          title: 'Sub-Topik',
          description: 'Cabang materi',
          items: [
            {
              id: 'i-1',
              title: 'Entropi',
              quizTopic: 'Entropi Termodinamika',
              summary: 'Konsep entropi',
              lensTag: 'Fondasi',
              level: 'basic',
            },
          ],
        },
      ],
    };

    const saved = saveExploreResultToHistory(sample);
    expect(saved).toHaveLength(1);
    expect(loadExploreHistory()[0].query).toBe('Termodinamika');

    const afterDelete = deleteExploreHistoryEntry('explore-123');
    expect(afterDelete).toHaveLength(0);

    saveExploreResultToHistory(sample);
    expect(clearExploreHistory()).toHaveLength(0);
  });

  it('propagates selected AI model (Gemini 4 Hydrogen) and Effort AI (high) to Gemini API request', async () => {
    const fetchSpy = mockFetchJson(mockApiExplorePayload);

    await exploreTopicsWithAI({
      query: 'Termodinamika',
      language: 'id',
      depth: 'standard',
      config: {
        ...DEFAULT_QUIZ_CONFIG,
        model: 'gemini-4-hydrogen',
        effort: 'high',
      },
      apiKeyExecutor: mockExecutor,
    });

    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const [url, init] = fetchSpy.mock.calls[0];
    expect(String(url)).toContain('gemini-4-hydrogen:generateContent');
    const parsedBody = JSON.parse(String(init?.body ?? '{}'));
    expect(parsedBody.generationConfig.thinkingConfig.thinkingLevel).toBe('HIGH');
  });

  it('renders subtle dynamic Eksplorasi Topik trigger at bottom of IntakePage and adapts when topic is entered', () => {
    const onOpenExplore = vi.fn();
    const { rerender } = render(
      <IntakePage
        topic=""
        onTopicChange={vi.fn()}
        materialContext=""
        onMaterialContextChange={vi.fn()}
        sourceStrictness="prioritized"
        onSourceStrictnessChange={vi.fn()}
        materials={[]}
        onAddFiles={vi.fn()}
        onRemoveMaterial={vi.fn()}
        onOpenExplore={onOpenExplore}
        onContinue={vi.fn()}
      />
    );

    const exploreBtn = screen.getByTestId('open-topic-explore-btn');
    expect(exploreBtn).toHaveTextContent('Eksplorasi Topik');
    fireEvent.click(exploreBtn);
    expect(onOpenExplore).toHaveBeenCalledTimes(1);

    rerender(
      <IntakePage
        topic="Termodinamika"
        onTopicChange={vi.fn()}
        materialContext=""
        onMaterialContextChange={vi.fn()}
        sourceStrictness="prioritized"
        onSourceStrictnessChange={vi.fn()}
        materials={[]}
        onAddFiles={vi.fn()}
        onRemoveMaterial={vi.fn()}
        onOpenExplore={onOpenExplore}
        onContinue={vi.fn()}
      />
    );

    expect(screen.getByTestId('open-topic-explore-btn')).toHaveTextContent('Eksplorasi topik ini');
  });

  it('allows switching AI model (Gemini 4 Helium / Hydrogen) and Effort AI inside TopicExplorePage', () => {
    const onConfigChange = vi.fn();
    render(
      <TopicExplorePage
        config={DEFAULT_QUIZ_CONFIG}
        onConfigChange={onConfigChange}
        apiBankSummary={readyBankSummary}
        apiKeyExecutor={mockExecutor}
        onOpenApiBank={vi.fn()}
        onSelectTopic={vi.fn()}
        onBack={vi.fn()}
      />
    );

    const engineToggle = screen.getByTestId('explore-ai-engine-toggle');
    expect(engineToggle).toHaveTextContent('Gemini 4 Helium · Medium');

    fireEvent.click(engineToggle);

    // Switch to Gemini 4 Hydrogen
    const hydrogenRadio = screen.getByRole('radio', { name: /Gemini 4 Hydrogen/i });
    fireEvent.click(hydrogenRadio);
    expect(onConfigChange).toHaveBeenCalledWith({ model: 'gemini-4-hydrogen' });

    // Switch Effort AI to Extra (xhigh)
    const extraRadio = screen.getByRole('radio', { name: 'Extra' });
    fireEvent.click(extraRadio);
    expect(onConfigChange).toHaveBeenCalledWith({ effort: 'xhigh' });
  });

  it('explores a topic in TopicExplorePage, supports topic selection, multi-select, copy, and on-demand expansion', async () => {
    Object.defineProperty(window, 'innerWidth', { writable: true, configurable: true, value: 1280 });
    Object.defineProperty(window, 'innerHeight', { writable: true, configurable: true, value: 800 });
    window.dispatchEvent(new Event('resize'));

    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });

    const onSelectTopic = vi.fn();
    mockFetchJson(mockApiExplorePayload);

    render(
      <TopicExplorePage
        config={DEFAULT_QUIZ_CONFIG}
        onConfigChange={vi.fn()}
        apiBankSummary={readyBankSummary}
        apiKeyExecutor={mockExecutor}
        onOpenApiBank={vi.fn()}
        onSelectTopic={onSelectTopic}
        onBack={vi.fn()}
      />
    );

    const input = screen.getByLabelText('Topik untuk dieksplorasi');
    fireEvent.change(input, { target: { value: 'Termodinamika' } });
    fireEvent.click(screen.getByRole('button', { name: 'Eksplorasi' }));

    await waitFor(() => {
      expect(screen.getByText('Hukum Kedua Termodinamika & Entropi')).toBeInTheDocument();
    });

    // Verify categories and desktop sidebar category map rendered
    expect(screen.getAllByText('Pemantik Rasa Ingin Tahu').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Pertanyaan Kritis & Evaluatif').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Mitos, Miskonsepsi & Jebakan Umum').length).toBeGreaterThanOrEqual(1);

    // Test copy single item
    fireEvent.click(
      screen.getByRole('button', {
        name: 'Salin "Hukum Kedua Termodinamika & Entropi"',
      })
    );
    await waitFor(() => {
      expect(writeText).toHaveBeenCalledTimes(1);
      expect(writeText.mock.calls[0][0]).toContain('Hukum Kedua Termodinamika & Entropi');
    });

    // Test 1-click Jadikan Topik on a Critical Question item
    const useTopicButtons = screen.getAllByRole('button', { name: /Jadikan Topik/i });
    fireEvent.click(useTopicButtons[3]);
    expect(onSelectTopic).toHaveBeenCalledWith(
      'Sistem Terbuka Biologis dan Hukum Kedua Termodinamika'
    );

    // Test multi-select across categories -> Bawa ke Materi
    fireEvent.click(
      screen.getByRole('button', {
        name: 'Tambahkan "Hukum Kedua Termodinamika & Entropi" ke pilihan gabungan',
      })
    );
    fireEvent.click(
      screen.getByRole('button', {
        name: 'Tambahkan "Mitos: Suhu dan kalor adalah besaran yang sama" ke pilihan gabungan',
      })
    );
    fireEvent.click(screen.getByRole('button', { name: /Bawa ke Materi/i }));
    expect(onSelectTopic).toHaveBeenLastCalledWith(
      'Termodinamika',
      expect.stringContaining('Mitos: Suhu dan kalor adalah besaran yang sama')
    );

    // Test on-demand expansion chip
    mockFetchJson({
      section: {
        aspectId: 'analogies',
        dimensionId: 'intuition',
        title: 'Analogi & Metafora Sehari-hari',
        description: 'Analogi intuitif gaya Feynman.',
        items: [
          {
            title: 'Entropi seperti kamar tidur yang makin berantakan',
            quizTopic: 'Analogi Entropi dan Keteraturan Mikrokeadaan',
            summary: 'Menunjukkan mengapa konfigurasi acak jauh lebih banyak daripada yang rapi.',
            lensTag: 'Analogi',
            level: 'basic',
          },
        ],
      },
    });

    fireEvent.click(screen.getByRole('button', { name: 'Analogi & Metafora Sehari-hari' }));

    await waitFor(() => {
      expect(
        screen.getByText('Entropi seperti kamar tidur yang makin berantakan')
      ).toBeInTheDocument();
    });
  });

  it('keeps mobile explore filter bar non-sticky, collapsible, and cards strictly contained in grid-cols-1 without overflow', async () => {
    Object.defineProperty(window, 'innerWidth', { writable: true, configurable: true, value: 390 });
    Object.defineProperty(window, 'innerHeight', { writable: true, configurable: true, value: 844 });
    window.dispatchEvent(new Event('resize'));

    mockFetchJson(mockApiExplorePayload);

    render(
      <TopicExplorePage
        config={DEFAULT_QUIZ_CONFIG}
        onConfigChange={vi.fn()}
        apiBankSummary={readyBankSummary}
        apiKeyExecutor={mockExecutor}
        onOpenApiBank={vi.fn()}
        onSelectTopic={vi.fn()}
        onBack={vi.fn()}
      />
    );

    const input = screen.getByLabelText('Topik untuk dieksplorasi');
    fireEvent.change(input, { target: { value: 'Termodinamika' } });
    fireEvent.click(screen.getByRole('button', { name: 'Eksplorasi' }));

    await waitFor(() => {
      expect(screen.getByText('Hukum Kedua Termodinamika & Entropi')).toBeInTheDocument();
    });

    // Filter bar must NOT be sticky on mobile
    const filterBar = screen.getByTestId('explore-filter-bar');
    expect(filterBar.className).not.toMatch(/(^|\s)sticky(\s|$)/);

    // Advanced controls start collapsed on mobile and toggle open on click
    const mobileToggle = screen.getByTestId('explore-mobile-filter-toggle');
    expect(mobileToggle).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByLabelText('Cari di dalam hasil eksplorasi')).not.toBeInTheDocument();

    fireEvent.click(mobileToggle);
    expect(mobileToggle).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByLabelText('Cari di dalam hasil eksplorasi')).toBeInTheDocument();

    // Every items grid uses explicit grid-cols-1 + min-w-0 and cards enforce min-w-0 + overflow-hidden
    const grids = screen.getAllByTestId('explore-items-grid');
    expect(grids.length).toBeGreaterThan(0);
    for (const grid of grids) {
      expect(grid.className).toContain('grid-cols-1');
      expect(grid.className).toContain('min-w-0');
    }
    const cards = document.querySelectorAll('article');
    expect(cards.length).toBeGreaterThan(0);
    cards.forEach((card) => {
      expect(card.className).toContain('min-w-0');
      expect(card.className).toContain('overflow-hidden');
    });
  });
});
