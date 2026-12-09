import { viewportViolations } from './visualGeometry';
import type { SimulationModel, SimulationOperation } from '../types/simulation';
import type { VectorMark } from '../types/visualLab';

export const OP_ARITY: Record<SimulationOperation, number> = { add: 2, subtract: 2, multiply: 2, divide: 2, sin: 1, cos: 1, sqrt: 1, power: 2, mod: 2, min: 2, max: 2, less: 2, select: 3, 'slider-crank': 3 };
export function calculateOperation(op: SimulationOperation, a: number[]) {
  let value: number;
  switch (op) {
    case 'add': value = a[0] + a[1]; break;
    case 'subtract': value = a[0] - a[1]; break;
    case 'multiply': value = a[0] * a[1]; break;
    case 'divide': value = a[1] === 0 ? NaN : a[0] / a[1]; break;
    case 'sin': value = Math.sin(a[0] * Math.PI / 180); break;
    case 'cos': value = Math.cos(a[0] * Math.PI / 180); break;
    case 'sqrt': value = Math.sqrt(a[0]); break;
    case 'power': value = Math.pow(a[0], a[1]); break;
    case 'mod': value = a[1] <= 0 ? NaN : ((a[0] % a[1]) + a[1]) % a[1]; break;
    case 'min': value = Math.min(a[0], a[1]); break;
    case 'max': value = Math.max(a[0], a[1]); break;
    case 'less': value = a[0] < a[1] ? 1 : 0; break;
    case 'select': value = a[0] !== 0 ? a[1] : a[2]; break;
    // In-line slider, measured DOWN from top dead centre. Degrees, radius, rod length.
    case 'slider-crank': {
      const [angle, radius, rod] = a, theta = angle * Math.PI / 180;
      value = radius > 0 && rod > radius ? radius + rod - radius * Math.cos(theta) - Math.sqrt(rod * rod - (radius * Math.sin(theta)) ** 2) : NaN;
      break;
    }
    default: value = NaN;
  }
  if (!Number.isFinite(value) || Math.abs(value) > 1e7) throw new Error('This setting is outside the defined relationship.');
  return value;
}
export function evaluateSimulation(model: SimulationModel, inputs: Record<string, number> = {}) {
  const values = new Map<string, number>();
  for (const input of model.inputs) {
    const value = inputs[input.id] ?? input.value;
    if (!Number.isFinite(value) || value < input.min || value > input.max) throw new Error('Input outside its allowed range.');
    values.set(input.id, value);
  }
  for (const node of model.values) {
    const args = node.args.map(arg => typeof arg === 'number' ? arg : values.get(arg));
    if (args.some(arg => arg === undefined)) throw new Error('Missing or forward value reference.');
    values.set(node.id, calculateOperation(node.op, args as number[]));
  }
  for (const [index, constraint] of (model.constraints || []).entries()) {
    const a = constraint.args.map(arg => typeof arg === 'number' ? arg : values.get(arg));
    if (a.some(n => n === undefined)) throw new Error('Constraint references a missing value.');
    const nums = a as number[];
    const actual = constraint.kind === 'distance' ? Math.hypot(nums[2] - nums[0], nums[3] - nums[1]) : constraint.kind === 'sum' ? nums[0] + nums[1] : nums[0] - nums[1];
    if (!Number.isFinite(actual) || Math.abs(actual - constraint.expected) > constraint.tolerance) throw new Error(`Constraint ${index + 1} failed: expected ${constraint.expected}, calculated ${Number(actual.toFixed(4))}. Correct the relationship rather than weakening the constraint.`);
  }
  return values;
}
export function simulationFrame(model: SimulationModel, inputs: Record<string, number> = {}) {
  const values = evaluateSimulation(model, inputs);
  const marks = model.marks.map(mark => ({ ...mark }));
  const byId = new Map(marks.map(mark => [mark.id, mark]));
  for (const binding of model.bindings) {
    const value = values.get(binding.value), mark = byId.get(binding.markId);
    if (value === undefined || !mark || !validBoundValue(binding.property, value)) throw new Error('This setting cannot be drawn safely.');
    mark[binding.property] = value;
  }
  const overflow = viewportViolations(marks, model.width, model.height);
  if (overflow.length) throw new Error(overflow[0]);
  return { values, marks, stage: stageAt(model, values.get(model.timeline.inputId)!) };
}
export function validBoundValue(property: string, value: number) {
  return Number.isFinite(value) && (property === 'opacity' ? value >= 0 && value <= 1 : ['rotation', 'phase'].includes(property) ? Math.abs(value) <= 1e6 : ['width', 'height', 'r', 'rx', 'ry'].includes(property) ? value >= 0 && value <= 10000 : Math.abs(value) <= 10000);
}
export function stageAt(model: SimulationModel, position: number) {
  return model.stages.find((stage, i) => position >= stage.start && (position < stage.end || i === model.stages.length - 1 && position === stage.end));
}
export function simulationSamples(model: SimulationModel, inputs: Record<string, number>) {
  if (!model.plot) return [];
  const plot = model.plot, input = model.inputs.find(i => i.id === plot.inputId)!;
  return Array.from({ length: 81 }, (_, i) => {
    const x = input.min + (input.max - input.min) * i / 80;
    try { return { x, y: evaluateSimulation(model, { ...inputs, [input.id]: x }).get(plot.value)! }; }
    catch { return { x, y: null }; }
  });
}
export function advanceTimeline(position: number, elapsedSeconds: number, min: number, max: number, duration: number, loop: boolean) {
  const next = position + Math.max(0, Math.min(elapsedSeconds, 0.1)) * (max - min) / duration;
  return next >= max ? { value: loop ? min + (next - min) % (max - min) : max, done: !loop } : { value: next, done: false };
}
export const bindingPropertiesFor = (type: VectorMark['type']): string[] => ([...({ rect: ['x', 'y', 'width', 'height', 'rx'], circle: ['cx', 'cy', 'r'], ellipse: ['cx', 'cy', 'rx', 'ry'], line: ['x', 'y', 'x2', 'y2'], path: [], text: ['x', 'y'], object: ['x', 'y', 'width', 'height', 'rotation', 'phase'], connector: [], glyph: ['x', 'y', 'width', 'height', 'rotation'] })[type], 'opacity']);
