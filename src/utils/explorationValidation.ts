import { interactionContractSchema } from './interactionContract';
import { routingSchema } from './routing';
import { simulationSchema } from './simulationValidation';
import { illustrationSchema, interfaceSchema, loanSchema, inflationSchema, budgetSchema, diceSchema } from './visualLabValidation';
import { z } from 'zod';
import type { InteractiveExploration } from '../types/infographic';

const short = z.string().trim().min(1).max(48);
const sentence = z.string().trim().min(1).max(180);
const bounded = (min: number, max: number) => z.number().finite().min(min).max(max);
export const representationVisualSchema = z.object({
  kind: z.literal('representation'), districts: z.tuple([
    z.object({ name: short.max(24), population: bounded(1, 1e9).int() }),
    z.object({ name: short.max(24), population: bounded(1, 1e9).int() }),
  ]),
}).superRefine((visual, ctx) => {
  if (visual.districts[0].name.toLowerCase() === visual.districts[1].name.toLowerCase()) ctx.addIssue({ code: 'custom', message: 'Districts need distinct names.' });
  if ((visual.districts[0].population + visual.districts[1].population) % 2 !== 0) ctx.addIssue({ code: 'custom', message: 'Choose a total that can be split into two whole populations.' });
});
const compound = z.object({ kind: z.literal('compound-interest'), principal: bounded(0, 1e7), annualRate: bounded(0, 30), years: bounded(1, 60).int(), currency: z.enum(['USD', 'INR', 'EUR', 'GBP']) });
const decay = z.object({ kind: z.literal('decay'), initial: bounded(0, 1e6), halfLife: bounded(0.1, 100), duration: bounded(1, 200), amountLabel: short, amountUnit: short.max(20), timeUnit: short.max(16) });
const proportional = z.object({ kind: z.literal('proportional'), input: bounded(0, 1000), maxInput: bounded(1, 1000), coefficient: bounded(0, 1000), inputLabel: short, inputUnit: short.max(20), coefficientLabel: short, coefficientUnit: short.max(20), outputLabel: short, outputUnit: short.max(20) }).superRefine((model, ctx) => {
  if (model.input > model.maxInput) ctx.addIssue({ code: 'custom', path: ['input'], message: 'The input must fit the exploration range.' });
});
const scenarios = z.object({ kind: z.literal('scenarios'), choiceLabel: short, options: z.array(z.object({ id: short, label: short.max(32), condition: sentence, mechanism: sentence, outcome: sentence, signal: z.enum(['growth', 'blocked', 'steady', 'decline', 'change']) })).min(2).max(4) }).superRefine((model, ctx) => {
  if (new Set(model.options.map(option => option.id)).size !== model.options.length) ctx.addIssue({ code: 'custom', path: ['options'], message: 'Scenario IDs must be unique.' });
});
const ratio = z.object({ kind: z.literal('ratio'), discrete: z.boolean().optional(), part: bounded(0, 1e7), whole: bounded(1, 1e7), maxWhole: bounded(1, 1e7), partLabel: short, wholeLabel: short, remainderLabel: short, unit: short.max(20) }).superRefine((m, ctx) => {
  if (m.discrete && ![m.part, m.whole, m.maxWhole].every(Number.isInteger)) ctx.addIssue({ code: 'custom', message: 'Discrete quantities require whole-number counts.' });
  if (m.part > m.whole || m.whole > m.maxWhole) ctx.addIssue({ code: 'custom', message: 'A part must fit inside its whole and control range.' });
});
const events = z.object({ kind: z.literal('events'), itemLabel: short, positiveLabel: short.max(24), negativeLabel: short.max(24), events: z.array(z.object({ label: short.max(16), positive: z.boolean() })).min(4).max(36) });
const states = z.object({
  kind: z.literal('states'), mode: z.enum(['sequence', 'comparison']), controlLabel: short,
  objects: z.array(z.object({ id: short, label: short.max(24), icon: short.max(24) })).min(2).max(6),
  states: z.array(z.object({ id: short, label: short.max(32), caption: sentence.max(110),
    objects: z.array(z.object({ id: short, status: z.enum(['active', 'inactive', 'blocked', 'changed']), count: bounded(0, 1000).int(), note: z.string().max(48) })).min(2).max(6),
    connections: z.array(z.object({ from: short, to: short, label: short.max(20), active: z.boolean() })).max(8),
  })).min(2).max(5),
}).superRefine((m, ctx) => {
  const ids = new Set(m.objects.map(o => o.id));
  if (ids.size !== m.objects.length || new Set(m.states.map(s => s.id)).size !== m.states.length) ctx.addIssue({ code: 'custom', message: 'Objects and states need unique IDs.' });
  m.states.forEach((s, i) => {
    if (s.objects.length !== ids.size || new Set(s.objects.map(o => o.id)).size !== ids.size || s.objects.some(o => !ids.has(o.id)) || s.connections.some(e => !ids.has(e.from) || !ids.has(e.to) || e.from === e.to)) ctx.addIssue({ code: 'custom', path: ['states', i], message: 'Each state must describe the same objects and valid connections.' });
  });
  const shape = (s: typeof m.states[number]) => JSON.stringify({ objects: s.objects.map(({ id, status, count }) => ({ id, status, count })).sort((a, b) => a.id.localeCompare(b.id)), connections: s.connections.map(({ from, to, active }) => ({ from, to, active })).sort((a, b) => `${a.from}:${a.to}`.localeCompare(`${b.from}:${b.to}`)) });
  if (new Set(m.states.map(shape)).size < 2) ctx.addIssue({ code: 'custom', message: 'Changing a state must alter objects or connections, not just their text.' });
});
const queue = z.strictObject({ kind: z.literal('queue'), sourceLabel: short.max(16), workerLabel: short.max(12), unit: short.max(16), arrivalsPerTick: bounded(0, 1000).int(), servicePerWorker: bounded(1, 1000).int(), workers: bounded(1, 8).int(), bufferCapacity: bounded(0, 10000).int() });
const poker = z.strictObject({ kind: z.literal('poker-decision'), initialPot: bounded(1, 100000).int(), startingStack: bounded(10, 100000).int(), riverBet: bounded(1, 100000).int(), winProbability: bounded(0, 100) }).superRefine((m, ctx) => {
  if (m.riverBet >= m.startingStack) ctx.addIssue({ code: 'custom', message: 'Reserve chips for betting and a full river call.' });
});
const visualizationPlanSchema = z.strictObject({
  version: z.literal(1), objective: sentence,
  representation: z.enum(['routing', 'simulation', 'illustration', 'interface', 'loan', 'inflation', 'budget', 'dice', 'compound-interest', 'poker-decision', 'queue', 'decay', 'proportional', 'ratio', 'events', 'representation', 'states', 'scenarios']),
  relationship: sentence, controls: z.array(short).min(1).max(8), observations: z.array(short).min(1).max(8), evaluation: z.enum(['calculated', 'schematic']),
});
export const explorationSchema = z.object({
  plan: visualizationPlanSchema.optional(), interaction: interactionContractSchema.optional(),
  title: z.string().trim().min(1).max(72), question: sentence, assumptions: z.array(sentence).min(1).max(4),
  example: z.object({ title: short.max(60), context: sentence.max(160) }).optional(),
  model: z.discriminatedUnion('kind', [routingSchema, compound, decay, proportional, scenarios, representationVisualSchema, ratio, events, states, poker, queue, simulationSchema, illustrationSchema, interfaceSchema, loanSchema, inflationSchema, budgetSchema, diceSchema]),
}).superRefine((e, ctx) => {
  if (e.plan && (e.plan.representation !== e.model.kind || e.plan.evaluation !== (['states', 'scenarios', 'illustration', 'interface', 'simulation'].includes(e.model.kind) ? 'schematic' : 'calculated'))) ctx.addIssue({ code: 'custom', path: ['plan'], message: 'Plan must match the renderer and calculation mode.' });
});
export function parseExploration(value: unknown): InteractiveExploration { return explorationSchema.parse(value) as InteractiveExploration; }
