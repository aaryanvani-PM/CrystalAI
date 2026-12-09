import { z } from 'zod';
import { BINDABLE_PROPERTIES, SIMULATION_OPERATIONS, type SimulationModel } from '../types/simulation';
import { vectorMarkSchema } from './visualLabValidation';
import { bindingPropertiesFor, OP_ARITY, simulationFrame } from './simulation';
const id = z.string().regex(/^[a-zA-Z][a-zA-Z0-9_-]{0,47}$/);
const n = z.number().finite().min(-1e6).max(1e6);
const short = z.string().trim().min(1).max(48);
export const simulationSchema = z.strictObject({
  kind: z.literal('simulation'), width: z.number().min(200).max(1200), height: z.number().min(160).max(1000),
  inputs: z.array(z.strictObject({ id, label: short, min: n, max: n, step: n.positive(), value: n, unit: z.string().max(20) })).min(1).max(3),
  values: z.array(z.strictObject({ id, op: z.enum(SIMULATION_OPERATIONS), args: z.array(z.union([n, id])).min(1).max(3) })).max(48),
  constraints: z.array(z.strictObject({ kind: z.enum(['distance', 'sum', 'equal']), args: z.array(z.union([n, id])).min(2).max(4), expected: n, tolerance: z.number().min(0.000001).max(1) })).max(8).optional(),
  marks: z.array(vectorMarkSchema).min(3).max(64),
  bindings: z.array(z.strictObject({ markId: z.string().min(1).max(48), property: z.enum(BINDABLE_PROPERTIES), value: id })).min(1).max(96),
  timeline: z.strictObject({ inputId: id, duration: z.number().min(2).max(60), loop: z.boolean() }),
  stages: z.array(z.strictObject({ label: short.max(32), start: n, end: n, caption: z.string().min(1).max(180) })).min(2).max(8),
  readouts: z.array(z.strictObject({ label: short, value: id, unit: z.string().max(20) })).max(4),
  plot: z.strictObject({ inputId: id, value: id, label: short, unit: z.string().max(20) }).optional(),
  challenge: z.strictObject({ prompt: z.string().min(1).max(180), inputId: id, target: n, reflection: z.string().min(1).max(180), transfer: z.string().min(1).max(180) }),
}).superRefine((model, ctx) => {
  const fail = (message: string) => ctx.addIssue({ code: 'custom', message });
  const ids = new Set<string>();
  for (const input of model.inputs) {
    if (ids.has(input.id) || input.min >= input.max || input.value < input.min || input.value > input.max || input.step > input.max - input.min) fail('Input IDs, ranges and defaults must be valid.');
    ids.add(input.id);
  }
  for (const value of model.values) {
    if (ids.has(value.id) || value.args.length !== OP_ARITY[value.op] || value.args.some(arg => typeof arg === 'string' && !ids.has(arg))) fail('Values require unique IDs, correct arity and earlier references.');
    ids.add(value.id);
  }
  for (const constraint of model.constraints || []) if (constraint.args.length !== (constraint.kind === 'distance' ? 4 : 2) || constraint.args.some(arg => typeof arg === 'string' && !ids.has(arg))) fail('Constraints require the correct number of existing value references.');
  const marks = new Map(model.marks.map(mark => [mark.id, mark]));
  if (marks.size !== model.marks.length) fail('Marks need unique IDs.');
  const targets = new Set<string>();
  for (const binding of model.bindings) {
    const mark = marks.get(binding.markId), target = `${binding.markId}:${binding.property}`;
    if (!mark || !ids.has(binding.value) || targets.has(target) || !bindingPropertiesFor(mark.type).includes(binding.property)) fail('Bindings must target existing, compatible geometry exactly once.');
    targets.add(target);
  }
  if (!model.bindings.some(b => marks.get(b.markId)?.type !== 'text' && b.value)) fail('Simulation must change visible objects.');
  const input = model.inputs.find(i => i.id === model.timeline.inputId);
  if (!input) fail('Timeline must refer to an input.');
  else if (model.stages[0].start !== input.min || model.stages.at(-1)!.end !== input.max || model.stages.some((s, i) => s.start >= s.end || i > 0 && s.start !== model.stages[i - 1].end)) fail('Stages must partition the timeline without gaps or overlaps.');
  if (model.readouts.some(r => !ids.has(r.value)) || model.plot && (!ids.has(model.plot.value) || !model.inputs.some(i => i.id === model.plot!.inputId))) fail('Readouts and plot must reference existing values.');
  const challenge = model.inputs.find(i => i.id === model.challenge.inputId);
  if (!challenge || model.challenge.target < challenge.min || model.challenge.target > challenge.max || model.challenge.target === challenge.value) fail('Challenge must change an existing input to an allowed setting.');
  // Check the full timeline at defaults and the corners of secondary controls.
  // Runtime evaluation also rejects undefined interior settings; samples are not a proof of domain correctness.
  if (ctx.issues.length) return;
  try {
    const secondary = model.inputs.filter(i => i.id !== model.timeline.inputId);
    const variants: Record<string, number>[] = [{}];
    for (let mask = 0; mask < 2 ** secondary.length; mask++) variants.push(Object.fromEntries(secondary.map((i, bit) => [i.id, mask & (1 << bit) ? i.max : i.min])));
    const baseline = simulationFrame(model as SimulationModel);
    for (const binding of model.bindings) {
      const authored = marks.get(binding.markId)!, computed = baseline.marks.find(mark => mark.id === binding.markId)!;
      const original = authored[binding.property] ?? (binding.property === 'opacity' ? 1 : undefined);
      if (original === undefined || Math.abs(computed[binding.property]! - original) > (binding.property === 'opacity' ? 0.01 : 1)) fail(`Initial geometry disagrees with its binding: ${binding.markId}.${binding.property}, authored=${original}, calculated=${computed[binding.property]}. Set the authored mark to its computed default and keep the intended diagram scale consistent.`);
    }
    const first = baseline.marks.filter(m => m.type !== 'text');
    let changed = false;
    for (const variant of variants) for (let i = 0; i <= 80; i++) {
      const frame = simulationFrame(model as SimulationModel, { ...variant, [input!.id]: input!.min + (input!.max - input!.min) * i / 80 });
      for (const binding of model.bindings) {
        if (marks.get(binding.markId)?.type === 'text') continue;
        const initial = first.find(m => m.id === binding.markId)!, current = frame.marks.find(m => m.id === binding.markId)!;
        const threshold = binding.property === 'opacity' ? 0.2 : Math.min(model.width, model.height) * 0.02;
        if (Math.abs(current[binding.property]! - initial[binding.property]!) >= threshold) changed = true;
      }
    }
    if (!changed) fail('Controls must produce a visible change: at least 2% of the canvas in geometry, or 0.2 opacity. Keep units and diagram scale consistent.');
  } catch (error) { fail((error as Error).message.startsWith('Constraint ') ? (error as Error).message : 'The declared control range produces an undefined or unsafe frame.'); }
});
