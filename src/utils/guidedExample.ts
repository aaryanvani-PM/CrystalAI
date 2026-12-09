import type { InteractiveExploration } from '../types/infographic';
import { compoundSeries } from './exploration';

type Model = InteractiveExploration['model'];
export interface ExampleFrame { label: string; note: string; model: Model; boundary?: number; stateIndex?: number; inspectedYear?: number }
const n = (value: number) => new Intl.NumberFormat('en', { maximumFractionDigits: 2 }).format(value);

/** Presets operate on the original model; they never make new diagrams or infer domain effects. */
function buildFrames(model: Model): ExampleFrame[] {
  switch (model.kind) {
    case 'representation': {
      const total = model.districts[0].population + model.districts[1].population;
      const initial = model.districts[0].population / total * 100;
      const middle = Math.abs(initial - 50) < 0.01 ? 25 : (initial + 50) / 2;
      return [initial, middle, 50].map((boundary, i) => {
        const a = Math.max(1, Math.min(total - 1, Math.round(total * boundary / 100))), b = total - a;
        return { label: ['Start here', 'Move the boundary', 'Equalize'][i], model, boundary, note: i === 2 ? `Both representatives now serve ${n(total / 2)} people. The same population still has the same two seats.` : `${model.districts[0].name}: ${n(a)} people. ${model.districts[1].name}: ${n(b)} people. Each has one representative.` };
      });
    }
    case 'compound-interest': {
      const years = [0, 1, model.years];
      const money = (v: number) => new Intl.NumberFormat('en', { style: 'currency', currency: model.currency, maximumFractionDigits: 2 }).format(v);
      return years.map((year, i) => {
        const next = { ...model, years: year }, points = compoundSeries(next), last = points[points.length - 1];
        return { label: ['Starting amount', 'First interest', 'Let it compound'][i], model, inspectedYear: year, note: `Year ${year}: ${money(last.compound)} with compounding, ${money(last.simple)} with simple interest. Same starting ${money(model.principal)} and ${n(model.annualRate)}% rate.` };
      });
    }
    case 'ratio': {
      const quantize = (n: number) => model.discrete ? Math.round(n) : n;
      const nextPart = quantize(model.part >= model.whole ? model.part / 2 : Math.min(model.whole, model.part + model.whole / 4));
      const nextWhole = quantize(model.whole < model.maxWhole ? Math.min(model.maxWhole, model.whole * 2) : Math.max(1, nextPart, model.whole * 0.75));
      return [model, { ...model, part: nextPart }, { ...model, part: nextPart, whole: nextWhole }].map((next, i) => ({ label: ['Starting share', `Change ${model.partLabel.toLowerCase()}`, `Change ${model.wholeLabel.toLowerCase()}`][i], model: next, note: `${n(next.part)} ${model.unit} out of ${n(next.whole)} ${model.unit} = ${n(next.part / next.whole * 100)}%. ${i === 1 ? 'The total stays fixed.' : i === 2 ? 'The part stays fixed while the total changes.' : 'Watch the filled share.'}` }));
    }
    case 'decay': {
      const times = [Math.max(1, Math.min(200, model.halfLife)), Math.max(1, Math.min(200, model.halfLife * 2)), Math.max(1, Math.min(200, model.halfLife * 3))];
      return times.map((duration, i) => ({ label: ['First interval', 'Same interval again', 'Compare what remains'][i], model: { ...model, duration }, note: `At ${n(duration)} ${model.timeUnit}, ${n(model.initial * 2 ** (-duration / model.halfLife))} ${model.amountUnit} remains. The half-life stays ${n(model.halfLife)} ${model.timeUnit}.` }));
    }
    case 'proportional': {
      const start = Math.min(model.maxInput / 2, model.input || model.maxInput / 4);
      return [start, Math.min(model.maxInput, start * 2)].map((input, i) => ({ label: i ? 'Double the input' : 'Start with one input', model: { ...model, input }, note: `${n(input)} ${model.inputUnit} × ${n(model.coefficient)} ${model.coefficientUnit} = ${n(input * model.coefficient)} ${model.outputUnit}. The coefficient stays fixed.` }));
    }
    case 'events': {
      const changed = model.events.map((e, i) => i === 0 ? { ...e, positive: !e.positive } : e);
      const all = model.events.map(e => ({ ...e, positive: true }));
      return [model.events, changed, all].map((events, i) => {
        const count = events.filter(e => e.positive).length;
        return { label: ['Read the timeline', 'Change one event', 'Compare a full run'][i], model: { ...model, events }, note: `${count} of ${events.length} events are ${model.positiveLabel.toLowerCase()} (${n(count / events.length * 100)}%). These are counts, not a prediction of a downstream outcome.` };
      });
    }
    case 'states': return model.states.map((s, stateIndex) => ({ label: s.label.replace(/^\d+[.)]\s*/, ''), note: s.caption, model, stateIndex }));
    case 'simulation': case 'illustration': case 'interface': case 'loan': case 'inflation': case 'budget': case 'dice': return [];
    case 'routing': case 'queue': return []; // Live simulation owns its timeline.
    case 'poker-decision': return []; // Decisions advance the same stateful table.
    case 'scenarios': return []; // Readable legacy content, with no invented numerical example.
  }
}

/** Omit a repeated checkpoint rather than filling a prescribed step quota. */
export function exampleFrames(model: Model): ExampleFrame[] {
  const frames = buildFrames(model);
  const shape = (frame: ExampleFrame) => JSON.stringify({ model: frame.model, boundary: frame.model.kind === 'representation' && frame.boundary !== undefined ? Math.round((frame.model.districts[0].population + frame.model.districts[1].population) * frame.boundary / 100) : frame.boundary, stateIndex: frame.stateIndex, inspectedYear: frame.inspectedYear });
  return frames.filter((frame, i) => !i || shape(frame) !== shape(frames[i - 1]));
}
