import type { AIEffortLevel, AIModelId } from '../types/quiz';

export interface AIModelOption {
  id: AIModelId;
  label: string;
  tagline: string;
  badge?: string;
}

export interface AIEffortOption {
  id: AIEffortLevel;
  label: string;
  apiValue: 'LOW' | 'MEDIUM' | 'HIGH' | 'XHIGH';
  description: string;
}

export const AI_MODELS: readonly AIModelOption[] = [
  {
    id: 'gemini-helium',
    label: 'Gemini 4 Helium',
    tagline: 'Cepat, efisien, presisi tinggi untuk pembuatan & evaluasi kuis.',
    badge: 'Default',
  },
  {
    id: 'gemini-4-hydrogen',
    label: 'Gemini 4 Hydrogen',
    tagline: 'Penalaran mendalam untuk materi kompleks & multi-lapisan.',
  },
] as const;

export const AI_EFFORT_LEVELS: readonly AIEffortOption[] = [
  {
    id: 'low',
    label: 'Low',
    apiValue: 'LOW',
    description: 'Respons paling cepat dengan penalaran ringan.',
  },
  {
    id: 'medium',
    label: 'Medium',
    apiValue: 'MEDIUM',
    description: 'Seimbang antara kecepatan dan kedalaman analisis.',
  },
  {
    id: 'high',
    label: 'High',
    apiValue: 'HIGH',
    description: 'Penalaran intensif untuk soal analitis & evaluasi teliti.',
  },
  {
    id: 'xhigh',
    label: 'Extra',
    apiValue: 'XHIGH',
    description: 'Kedalaman berpikir maksimal untuk kompleksitas tertinggi.',
  },
] as const;

export function getEffortApiValue(effort: AIEffortLevel): 'LOW' | 'MEDIUM' | 'HIGH' | 'XHIGH' {
  const found = AI_EFFORT_LEVELS.find((item) => item.id === effort);
  return found ? found.apiValue : 'MEDIUM';
}

export function getModelLabel(modelId: AIModelId): string {
  const found = AI_MODELS.find((m) => m.id === modelId);
  return found ? found.label : modelId;
}

export function getEffortLabel(effort: AIEffortLevel): string {
  const found = AI_EFFORT_LEVELS.find((e) => e.id === effort);
  return found ? found.label : effort;
}
