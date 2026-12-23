import { getExploreDimensionMeta } from '../constants/exploreAspects';
import type {
  ExploreDimensionId,
  ExploreItemLevel,
  ExploreResult,
  ExploreSection,
  ExploreTopicItem,
} from '../types/explore';

export function getLevelLabel(level: ExploreItemLevel): string {
  switch (level) {
    case 'basic':
      return 'Dasar';
    case 'intermediate':
      return 'Menengah';
    case 'advanced':
      return 'Lanjut';
  }
}

export function formatExploreItemForCopy(item: ExploreTopicItem, sectionTitle?: string): string {
  const lines: string[] = [];
  if (sectionTitle) {
    lines.push(`[${sectionTitle} · ${item.lensTag} · ${getLevelLabel(item.level)}]`);
  } else {
    lines.push(`[${item.lensTag} · ${getLevelLabel(item.level)}]`);
  }
  lines.push(item.title);
  if (item.quizTopic && item.quizTopic !== item.title) {
    lines.push(`Topik Kuis: ${item.quizTopic}`);
  }
  if (item.summary) {
    lines.push(item.summary);
  }
  return lines.join('\n');
}

export function formatExploreSectionForCopy(section: ExploreSection): string {
  const dim = getExploreDimensionMeta(section.dimensionId);
  const lines: string[] = [
    `## ${section.title} (${dim.label})`,
    ...(section.description ? [section.description] : []),
    '',
  ];
  section.items.forEach((item, idx) => {
    lines.push(`${idx + 1}. **${item.title}** [${item.lensTag} · ${getLevelLabel(item.level)}]`);
    if (item.quizTopic && item.quizTopic !== item.title) {
      lines.push(`   - Topik Kuis: ${item.quizTopic}`);
    }
    if (item.summary) {
      lines.push(`   - ${item.summary}`);
    }
  });
  return lines.join('\n');
}

export function formatExploreDimensionForCopy(
  result: ExploreResult,
  dimensionId: ExploreDimensionId
): string {
  const dim = getExploreDimensionMeta(dimensionId);
  const matching = result.sections.filter((sec) => sec.dimensionId === dimensionId);
  const lines: string[] = [`# Eksplorasi: ${result.query} — ${dim.label}`, ''];
  matching.forEach((sec) => {
    lines.push(formatExploreSectionForCopy(sec));
    lines.push('');
  });
  return lines.join('\n').trim();
}

export function formatFullExploreResultForCopy(result: ExploreResult): string {
  const lines: string[] = [`# Eksplorasi Topik: ${result.query}`];
  if (result.overview) {
    lines.push('', result.overview);
  }
  lines.push('');
  result.sections.forEach((sec) => {
    lines.push(formatExploreSectionForCopy(sec));
    lines.push('');
  });
  return lines.join('\n').trim();
}

export function buildMaterialContextFromSelection(
  query: string,
  selected: Array<{ sectionTitle: string; item: ExploreTopicItem }>
): { topic: string; materialContext: string } {
  if (selected.length === 1) {
    const only = selected[0];
    const lines = [
      `Fokus Eksplorasi (${only.sectionTitle} · ${only.item.lensTag}):`,
      `- ${only.item.title}`,
      ...(only.item.summary ? [`- Ringkasan: ${only.item.summary}`] : []),
    ];
    return {
      topic: only.item.quizTopic || only.item.title,
      materialContext: lines.join('\n'),
    };
  }

  const lines: string[] = [
    `Peta Fokus Eksplorasi untuk "${query}":`,
    '',
    ...selected.map(({ sectionTitle, item }, idx) => {
      const parts = [
        `${idx + 1}. [${sectionTitle} · ${item.lensTag}] ${item.title}`,
        ...(item.quizTopic && item.quizTopic !== item.title
          ? [`   Topik: ${item.quizTopic}`]
          : []),
        ...(item.summary ? [`   Catatan: ${item.summary}`] : []),
      ];
      return parts.join('\n');
    }),
  ];

  return {
    topic: query,
    materialContext: lines.join('\n'),
  };
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}
