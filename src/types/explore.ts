import type { QuizLanguage } from './quiz';

export type ExploreDimensionId =
  | 'structure'
  | 'inquiry'
  | 'mechanism'
  | 'context'
  | 'intuition'
  | 'action';

export type ExploreDepth = 'standard' | 'comprehensive';

export type ExploreItemLevel = 'basic' | 'intermediate' | 'advanced';

export interface ExploreDimensionMeta {
  id: ExploreDimensionId;
  label: string;
  shortLabel: string;
  description: string;
  accentTone: 'indigo' | 'violet' | 'sky' | 'emerald' | 'amber' | 'rose';
}

export interface ExploreAspectDefinition {
  id: string;
  dimensionId: ExploreDimensionId;
  label: string;
  description: string;
  isCore?: boolean;
}

export interface ExploreTopicItem {
  id: string;
  /** Display title / question / hook shown on the card */
  title: string;
  /** Clean, standalone quiz-ready topic string that fills IntakePage when selected */
  quizTopic: string;
  /** Short explanation, curiosity note, or learning angle */
  summary: string;
  /** Varied lens tag (e.g. Fondasi, Paradoks, Mekanisme, Miskonsepsi, Kritis, Lintas Disiplin) */
  lensTag: string;
  /** Conceptual depth level */
  level: ExploreItemLevel;
}

export interface ExploreSection {
  id: string;
  aspectId: string;
  dimensionId: ExploreDimensionId;
  title: string;
  description: string;
  items: ExploreTopicItem[];
}

export interface ExploreResult {
  id: string;
  query: string;
  overview: string;
  language: QuizLanguage;
  depth: ExploreDepth;
  sections: ExploreSection[];
  createdAt: number;
}

export interface ExploreHistoryEntry {
  id: string;
  query: string;
  language: QuizLanguage;
  depth: ExploreDepth;
  sectionCount: number;
  itemCount: number;
  createdAt: number;
  result: ExploreResult;
}
