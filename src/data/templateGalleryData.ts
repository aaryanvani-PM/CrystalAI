import type { MinimalInfographicData } from '../types/infographic';
import { SAMPLE_INFOGRAPHICS } from './sampleInfographics';
import { CONCEPT_TEMPLATES, type ConceptCategory } from './conceptTemplates';

export type TemplateCategory = 'All' | ConceptCategory;
export interface TemplateItem {
  id: string; sampleIndex: number; title: string; subtitle: string; category: ConceptCategory;
  domainEmoji: string; subCategory: string; archetype: 'interactive'; archetypeLabel: string;
  level: 'Beginner'; description: string; keyMetrics: Array<{ label: string; value: string }>;
  tags: string[]; starterPrompt: string; selectionNote: string; data: MinimalInfographicData;
}
const categoryEmoji = { Tech: '💻', Health: '🌿', Business: '💼', Science: '🔬' };
const format = { routing: 'Request dispatch lab', simulation: 'Linked simulation', illustration: 'Interactive illustration', interface: 'Working interface', loan: 'Loan calculator', inflation: 'Buying-power calculator', budget: 'Budget planner', dice: 'Dice experiment', states: 'Interactive scene', queue: 'Live simulation', 'compound-interest': 'Growth calculator', 'poker-decision': 'Decision scenario', ratio: 'Share explorer', events: 'Clickable timeline', decay: 'Decay calculator', proportional: 'Adjustable graph', scenarios: 'Scenario', representation: 'Boundary explorer' };
export const TEMPLATES_DATA: TemplateItem[] = CONCEPT_TEMPLATES.map(entry => {
  const { data } = entry, model = data.exploration!.model;
  const sampleIndex = SAMPLE_INFOGRAPHICS.findIndex(sample => sample.id === data.id);
  if (sampleIndex < 0) throw new Error(`Missing sample for ${entry.slug}`);
  return { id: `template-${entry.slug}`, sampleIndex, title: data.title, subtitle: data.subtitle, category: entry.category,
    domainEmoji: categoryEmoji[entry.category], subCategory: entry.tags[0], archetype: 'interactive', archetypeLabel: format[model.kind], level: 'Beginner',
    description: data.exploration!.question, keyMetrics: [{ label: 'Explore', value: format[model.kind] }, { label: 'Level', value: 'Beginner' }, { label: 'Access', value: 'No AI key needed' }],
    tags: entry.tags, starterPrompt: data.originalPrompt || data.title, selectionNote: entry.selection, data };
});
