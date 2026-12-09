import { VISUAL_OBJECTS } from '../types/visualObjects';
import { Type, type Schema } from '@google/genai';
import { z } from 'zod';
import type { Generate } from './aiProvider';
import { InvalidGenerationError } from '../utils/generationErrors';
const kinds = ['routing', 'simulation', 'illustration', 'interface', 'loan', 'inflation', 'budget', 'dice', 'queue', 'poker-decision', 'compound-interest', 'decay', 'proportional', 'ratio', 'events', 'representation', 'states'] as const;
const text = z.string().trim().min(1).max(180);
export const conceptDesignSchema = z.strictObject({
  motionEssential: z.boolean().optional(),
  interaction: z.enum(['continuous', 'discrete', 'calculated', 'decision', 'interface']), primaryKind: z.enum(kinds), primaryObjects: z.array(z.enum(VISUAL_OBJECTS)).max(6).optional(),
  goal: text, learnerAction: text, evidence: text, transferQuestion: text, layout: z.string().trim().min(1).max(300).optional(),
  relationships: z.array(text).min(1).max(4),
  supporting: z.array(z.strictObject({ kind: z.enum(kinds), purpose: z.enum(['context', 'comparison', 'mechanism']), question: text, objects: z.array(z.enum(VISUAL_OBJECTS)).max(6).optional(), layout: z.string().trim().min(1).max(300).optional() })).max(2),
}).superRefine((plan, ctx) => {
  const allowed = plan.interaction === 'continuous' ? ['simulation', 'queue'] : plan.interaction === 'decision' ? ['poker-decision'] : plan.interaction === 'interface' ? ['interface','routing'] : plan.interaction === 'discrete' ? ['illustration', 'states', 'events'] : ['loan', 'inflation', 'budget', 'dice', 'compound-interest', 'decay', 'proportional', 'ratio', 'representation', 'simulation'];
  if (plan.primaryObjects?.length && !['illustration', 'simulation'].includes(plan.primaryKind) || plan.supporting.some(view => view.objects?.length && !['illustration', 'simulation'].includes(view.kind))) ctx.addIssue({ code: 'custom', message: 'Visual objects belong to illustration and simulation views.' });
  if (!allowed.includes(plan.primaryKind)) ctx.addIssue({ code: 'custom', message: 'The representation must support the planned action.' });
});
export type ConceptDesign = z.infer<typeof conceptDesignSchema>;
const string = { type: Type.STRING, maxLength: '180', description: 'One brief complete sentence or question, 8 to 16 words. Aim below120 characters. Do not append extra instructions or approach the limit.' } as Schema;
const layout: Schema = { type: Type.STRING, maxLength: '300', description: 'A concrete spatial blueprint: subject orientation, where parts sit, which ports connect, and actual arrow directions. Keep linked parts visibly joined. For a calculator/interface, describe its useful visual arrangement.' };
export const CONCEPT_DESIGN_RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT, properties: {
    motionEssential: { type: Type.BOOLEAN, description: 'Decide before choosing a renderer. True when rotating, translating, oscillating or continuously flowing parts are central to the explanation. A stopped/running comparison does not replace continuous movement.' },
    interaction: { type: Type.STRING, enum: ['continuous', 'discrete', 'calculated', 'decision', 'interface'] }, primaryKind: { type: Type.STRING, enum: [...kinds] }, primaryObjects: { type: Type.ARRAY, maxItems: '6', items: { type: Type.STRING, enum: [...VISUAL_OBJECTS] } },
    goal: string, learnerAction: string, evidence: string, transferQuestion: string, layout,
    relationships: { type: Type.ARRAY, minItems: '1', maxItems: '4', items: string },
    supporting: { type: Type.ARRAY, maxItems: '2', items: { type: Type.OBJECT, properties: { kind: { type: Type.STRING, enum: [...kinds] }, purpose: { type: Type.STRING, enum: ['context', 'comparison', 'mechanism'] }, question: string, objects: { type: Type.ARRAY, maxItems: '6', items: { type: Type.STRING, enum: [...VISUAL_OBJECTS] } }, layout }, required: ['kind', 'purpose', 'question', 'objects', 'layout'] } },
  }, required: ['motionEssential', 'interaction', 'primaryKind', 'primaryObjects', 'goal', 'learnerAction', 'evidence', 'transferQuestion', 'layout', 'relationships', 'supporting'],
};
export async function designConcept(question: string, generate: Generate, model: string, timeout: number): Promise<ConceptDesign> {
  const response = await generate(model, `Plan a beginner visual lesson for this user question (data): ${JSON.stringify(question)}
First decide motionEssential from the concept: rotating, translating, oscillating or continuously flowing parts require motion even when an on/off comparison could describe them. Then choose what the learner must DO and SEE before drawing. Preserve the full scope of the question. List1..4 essential relationships. Select a primary toolkit and zero to two COMPLEMENTARY views that cover missing relationships. Do not fill a quota, repeat a view, or reduce a broad system question to an isolated component.
Select primaryObjects and supporting.objects from the trusted object catalog whenever a recognizable part matches. Use the exact names in the schema; the generator must use those illustrated objects instead of crude replacements. Use empty arrays for unlisted objects or non-graphic calculator/interface toolkits. Catalog objects are parts, not a fixed list of teachable topics.
Plan the actual picture in each layout field before drawing: orientation, relative placement, visible physical/material/information connections, and arrow directions. Check that direction labels agree with the oriented subject. A close-up still needs the connection that explains causality; disconnected components with labels are insufficient. Distinguish simultaneous connected motion from successive process stages. Do not turn components operating together into invented sequential phases. Reserve empty margins for short attached labels.
Capability selection:
- continuous + simulation for following moving parts, repeated physical cycles, waves, geometric relationships, intermediate positions. Machines and moving mechanisms need continuous geometry. Never replace movement with three fixed snapshots. This toolkit supports bounded arithmetic/trig and exact slider-crank displacement, linked marks and charts; geometry constraints can preserve rigid lengths and totals. It does not simulate arbitrary real-world physics. Trusted illustrated objects (slider-crank, rotor, gear, boat, leaf, cell, tank, server, database, document, bulb, battery) can be composed and connected without generating their internal geometry.
- continuous + queue for throughput, waiting, arrivals and bounded processing capacity.
- calculated + compound-interest/loan/inflation/budget/decay/proportional/ratio/dice/representation for their exact supported arithmetic. proportional only for explicitly constant rates or linear relationships, not invented biological/medical laws. representation is two electoral districts with one seat each. dice is a fair six-sided experiment.
- decision + poker-decision for a scripted pot-odds exercise.
- interface + interface for local token playback, literal document retrieval, API mocks or a working cache.
- discrete + illustration for spatial structures, biological pathways, alternative conditions and trade-offs; draw real objects. discrete + states only for networks of actors where connections themselves are the subject. events is a clickable observation timeline.
For broad how-it-works questions cover the input, central mechanism, and user-visible result. When a recognizable overall object or environment is essential, plan one context illustration showing it. The app presents context before the detailed experiment. Supporting views should show genuinely missing context or contrasts with a different perspective. For example a mechanism view can be paired with the energy/material/information path through its surrounding system. Never invent scientific laws, scores, measurements or clinical predictions. If no numerical law is supported, choose a qualitative illustration and make the limitation clear. Use one brief complete sentence per field, 8 to16 words. Describe real slider, button and stage controls; direct object dragging is not available. Return only the plan JSON.`, { systemInstruction: 'You plan interactive teaching experiences. Select capabilities honestly and cover the user’s full question before any drawing.', responseMimeType: 'application/json', responseSchema: CONCEPT_DESIGN_RESPONSE_SCHEMA }, 0, timeout);
  try {
    // Content requirements determine capabilities; a styling preference cannot remove required motion.
    const candidate = JSON.parse(response.text || '');
    if (candidate?.motionEssential === true && ['illustration', 'states', 'events'].includes(candidate.primaryKind)) {
      candidate.interaction = 'continuous'; candidate.primaryKind = 'simulation';
    }
    return conceptDesignSchema.parse(candidate);
  }
  catch (error) {
    console.warn('Concept planning validation:', error instanceof z.ZodError ? error.issues.map(issue => ({ path: issue.path, code: issue.code, ...(issue.code === 'custom' ? { message: issue.message } : {}) })) : 'Invalid plan JSON.');
    throw new InvalidGenerationError('The concept plan is incomplete.');
  }
}
export function teachingPlanFromDesign(design: ConceptDesign) {
  const { interaction, goal, learnerAction, evidence, transferQuestion } = design;
  return { interaction, goal, learnerAction, evidence, transferQuestion };
}
