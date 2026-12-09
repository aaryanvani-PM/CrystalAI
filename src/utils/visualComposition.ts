import type { InteractiveExploration } from '../types/infographic';
import { simulationFrame } from './simulation';
import { viewportViolations } from './visualGeometry';
export interface CompositionIssue { path: Array<string | number>; code: 'custom'; message: string }
/** A visual quality gate, separate from safety and scientific/domain review. */
export function compositionIssues(exploration: InteractiveExploration, path: Array<string | number> = ['exploration']): CompositionIssue[] {
  const model = exploration.model;
  if (model.kind === 'illustration') return model.states.flatMap((state, index) => viewportViolations(state.marks, model.width, model.height).slice(0, 4).map(message => ({ path: [...path, 'model', 'states', index, 'marks'], code: 'custom' as const, message })));
  if (model.kind === 'simulation') {
    const timeline = model.inputs.find(i => i.id === model.timeline.inputId)!;
    const others = model.inputs.filter(i => i !== timeline);
    const variants = Array.from({ length: 2 ** others.length }, (_, mask) => Object.fromEntries(others.map((input, bit) => [input.id, mask & (1 << bit) ? input.max : input.min])));
    for (const variant of [{}, ...variants]) for (let i = 0; i <= 80; i++) {
      const inputs = { ...variant, [timeline.id]: timeline.min + (timeline.max - timeline.min) * i / 80 };
      try { simulationFrame(model, inputs); }
      catch (error) { return [{ path: [...path, 'model'], code: 'custom', message: `${(error as Error).message} At inputs ${JSON.stringify(inputs)}.` }]; }
    }
  }
  return [];
}
