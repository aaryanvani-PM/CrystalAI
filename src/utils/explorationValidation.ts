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
export const explorationSchema = z.object({
  title: z.string().trim().min(1).max(72), question: sentence, assumptions: z.array(sentence).min(1).max(4),
  model: z.discriminatedUnion('kind', [compound, decay, proportional, scenarios, representationVisualSchema]),
});
export function parseExploration(value: unknown): InteractiveExploration { return explorationSchema.parse(value) as InteractiveExploration; }
