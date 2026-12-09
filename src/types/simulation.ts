import type { VectorMark } from './visualLab';

export const SIMULATION_OPERATIONS = ['add', 'subtract', 'multiply', 'divide', 'sin', 'cos', 'sqrt', 'power', 'mod', 'min', 'max', 'less', 'select', 'slider-crank'] as const;
export type SimulationOperation = typeof SIMULATION_OPERATIONS[number];
export const BINDABLE_PROPERTIES = ['x', 'y', 'x2', 'y2', 'cx', 'cy', 'width', 'height', 'r', 'rx', 'ry', 'opacity', 'rotation', 'phase'] as const;
/** A bounded numeric dependency graph. References are identifiers, never source code. */
export interface SimulationModel {
  kind: 'simulation'; width: number; height: number;
  playback?: boolean;
  disclaimer?: string;
  inputs: Array<{ id: string; label: string; min: number; max: number; step: number; value: number; unit: string }>;
  values: Array<{ id: string; op: SimulationOperation; args: Array<number | string> }>;
  constraints?: Array<{ kind: 'distance' | 'sum' | 'equal'; args: Array<number | string>; expected: number; tolerance: number }>;
  marks: VectorMark[];
  bindings: Array<{ markId: string; property: typeof BINDABLE_PROPERTIES[number]; value: string }>;
  timeline: { inputId: string; duration: number; loop: boolean };
  stages: Array<{ label: string; start: number; end: number; caption: string }>;
  readouts: Array<{ label: string; value: string; unit: string }>;
  plot?: { inputId: string; value: string; label: string; unit: string };
  challenge: { prompt: string; inputId: string; target: number; reflection: string; transfer: string };
}
