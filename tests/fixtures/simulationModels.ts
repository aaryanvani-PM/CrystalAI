import type { SimulationModel } from '../../src/types/simulation';
export const crank: SimulationModel = {
  kind: 'simulation', width: 600, height: 400,
  inputs: [{ id: 'angle', label: 'Crank angle', min: 0, max: 720, step: 1, value: 0, unit: 'degrees' }],
  values: [
    { id: 's', op: 'sin', args: ['angle'] }, { id: 'c', op: 'cos', args: ['angle'] },
    { id: 'dx', op: 'multiply', args: ['s', 40] }, { id: 'dy', op: 'multiply', args: ['c', 40] },
    { id: 'pinX', op: 'add', args: [300, 'dx'] }, { id: 'pinY', op: 'subtract', args: [300, 'dy'] },
    { id: 'displacement', op: 'slider-crank', args: ['angle', 40, 120] },
    { id: 'sliderY', op: 'add', args: [140, 'displacement'] }, { id: 'pistonTop', op: 'subtract', args: ['sliderY', 15] },
  ],
  constraints: [{ kind: 'distance', args: [300, 'sliderY', 'pinX', 'pinY'], expected: 120, tolerance: 0.000001 }],
  marks: [
    { id: 'cylinder', type: 'rect', x: 240, y: 70, width: 120, height: 180, fill: '#1e293b', stroke: '#94a3b8' },
    { id: 'wheel', type: 'circle', cx: 300, cy: 300, r: 40, stroke: '#facc15' },
    { id: 'crank', type: 'line', x: 300, y: 300, x2: 300, y2: 260, stroke: '#facc15', strokeWidth: 8 },
    { id: 'rod', type: 'line', x: 300, y: 140, x2: 300, y2: 260, stroke: '#cbd5e1', strokeWidth: 10 },
    { id: 'piston', type: 'rect', x: 244, y: 125, width: 112, height: 30, fill: '#38bdf8' },
    { id: 'pin', type: 'circle', cx: 300, cy: 260, r: 6, fill: '#facc15' },
  ],
  bindings: [
    { markId: 'crank', property: 'x2', value: 'pinX' }, { markId: 'crank', property: 'y2', value: 'pinY' },
    { markId: 'rod', property: 'y', value: 'sliderY' }, { markId: 'rod', property: 'x2', value: 'pinX' }, { markId: 'rod', property: 'y2', value: 'pinY' },
    { markId: 'piston', property: 'y', value: 'pistonTop' }, { markId: 'pin', property: 'cx', value: 'pinX' }, { markId: 'pin', property: 'cy', value: 'pinY' },
  ],
  timeline: { inputId: 'angle', duration: 12, loop: true },
  stages: [
    { label: 'Intake', start: 0, end: 180, caption: 'The piston moves down.' }, { label: 'Compression', start: 180, end: 360, caption: 'The piston moves up.' },
    { label: 'Power', start: 360, end: 540, caption: 'The piston moves down again.' }, { label: 'Exhaust', start: 540, end: 720, caption: 'The piston returns upward.' },
  ],
  readouts: [{ label: 'Displacement', value: 'displacement', unit: 'diagram units' }],
  plot: { inputId: 'angle', value: 'displacement', label: 'Slider displacement', unit: 'diagram units' },
  challenge: { prompt: 'Where will the piston be after half a revolution?', inputId: 'angle', target: 180, reflection: 'How do the rod and crank stay joined?', transfer: 'How could this linkage drive a pump?' },
};
export const wave: SimulationModel = {
  kind: 'simulation', width: 600, height: 360,
  inputs: [{ id: 'phase', label: 'Phase', min: 0, max: 360, step: 1, value: 0, unit: 'degrees' }, { id: 'amplitude', label: 'Amplitude', min: 10, max: 80, step: 1, value: 50, unit: 'diagram units' }],
  values: [{ id: 's', op: 'sin', args: ['phase'] }, { id: 'offset', op: 'multiply', args: ['s', 'amplitude'] }, { id: 'position', op: 'add', args: [180, 'offset'] }],
  marks: [{ id: 'axis', type: 'line', x: 80, y: 180, x2: 520, y2: 180, stroke: '#71717a' }, { id: 'particle', type: 'circle', cx: 300, cy: 180, r: 16, fill: '#34d399' }, { id: 'label', type: 'text', x: 40, y: 35, text: 'One oscillating particle', fontSize: 22 }],
  bindings: [{ markId: 'particle', property: 'cy', value: 'position' }],
  timeline: { inputId: 'phase', duration: 8, loop: true }, stages: [{ label: 'First half', start: 0, end: 180, caption: 'The particle moves away and returns.' }, { label: 'Second half', start: 180, end: 360, caption: 'The particle moves to the other side and returns.' }],
  readouts: [{ label: 'Displacement', value: 'offset', unit: 'diagram units' }], plot: { inputId: 'phase', value: 'offset', label: 'Displacement', unit: 'diagram units' },
  challenge: { prompt: 'Predict the largest displacement.', inputId: 'phase', target: 90, reflection: 'What changed when you increased amplitude?', transfer: 'Would changing amplitude change the number of cycles?' },
};
