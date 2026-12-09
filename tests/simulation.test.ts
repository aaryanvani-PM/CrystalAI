import { withVisualizationPlan } from '../src/utils/visualizationPlan.ts';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { crank, wave } from './fixtures/simulationModels.ts';
import { simulationSchema } from '../src/utils/simulationValidation.ts';
import { advanceTimeline, calculateOperation, simulationFrame, simulationSamples } from '../src/utils/simulation.ts';
import { parseExploration } from '../src/utils/explorationValidation.ts';
import { parseInfographic } from '../src/utils/infographicValidation.ts';
import { SafeExploration } from '../src/components/explorations/SafeExploration.tsx';
import { SupportingViews } from '../src/components/SupportingViews.tsx';
import { strictOutputSchema, restoreOptionalFields } from '../src/server/aiProvider.ts';
import { EXPLORATION_RESPONSE_SCHEMA } from '../src/server/explorationSchema.ts';
const wrap = (model: any) => ({ title: 'Explore a relationship', question: 'What changes when the input changes?', assumptions: ['Idealized geometry, not measured performance.'], model });

test('continuous slider-crank preserves crank radius, rod length and shared joints through two revolutions', () => {
  assert.doesNotThrow(() => simulationSchema.parse(crank));
  for (let angle = 0; angle <= 720; angle++) {
    const { marks } = simulationFrame(crank, { angle });
    const rod = marks.find(m => m.id === 'rod')!, arm = marks.find(m => m.id === 'crank')!, pin = marks.find(m => m.id === 'pin')!, piston = marks.find(m => m.id === 'piston')!;
    assert.ok(Math.abs(Math.hypot(rod.x2! - rod.x!, rod.y2! - rod.y!) - 120) < 1e-9);
    assert.ok(Math.abs(Math.hypot(arm.x2! - arm.x!, arm.y2! - arm.y!) - 40) < 1e-9);
    assert.equal(rod.x2, pin.cx); assert.equal(rod.y2, pin.cy); assert.equal(arm.x2, pin.cx); assert.equal(arm.y2, pin.cy);
    assert.equal(piston.y! + 15, rod.y); assert.equal(rod.x, 300);
  }
  assert.equal(simulationFrame(crank, { angle: 0 }).values.get('displacement'), 0);
  assert.equal(simulationFrame(crank, { angle: 180 }).values.get('displacement'), 80);
  assert.equal(simulationFrame(crank, { angle: 720 }).stage!.label, 'Exhaust');
  assert.equal(simulationFrame(crank, { angle: 360 }).stage!.label, 'Power');
});

test('the same evaluator drives oscillation, adjustable amplitude and chart values without topic routing', () => {
  assert.doesNotThrow(() => parseExploration(wrap(wave)));
  assert.equal(simulationFrame(wave, { phase: 90, amplitude: 80 }).values.get('offset'), 80);
  assert.equal(simulationFrame(wave, { phase: 270, amplitude: 80 }).values.get('offset'), -80);
  const samples = simulationSamples(wave, { amplitude: 25 });
  for (const sample of samples) assert.equal(sample.y, simulationFrame(wave, { phase: sample.x, amplitude: 25 }).values.get('offset'));
  const before = JSON.stringify(wave); simulationFrame(wave, { phase: 42 }); assert.equal(JSON.stringify(wave), before);
});

test('dependency graphs reject code, cycles, missing references, incompatible and duplicate bindings, invalid ranges and invisible interactions', () => {
  const mutations = [
    (m: any) => m.values[0].args = ['Math.sin(phase)'], (m: any) => m.values[0].args = ['position'],
    (m: any) => m.values[1].id = 'phase', (m: any) => m.values[0].op = 'eval',
    (m: any) => m.values[0].args.push(1), (m: any) => m.bindings[0].property = 'href',
    (m: any) => m.bindings[0].property = 'width', (m: any) => m.bindings.push(m.bindings[0]),
    (m: any) => m.timeline.inputId = 'absent', (m: any) => m.stages[1].start = 181,
    (m: any) => m.inputs[0].max = 0, (m: any) => m.inputs[0].value = Infinity,
    (m: any) => m.challenge.target = 9000, (m: any) => m.marks[1].onClick = 'alert(1)',
    (m: any) => m.bindings[0].value = 'amplitude', (m: any) => { m.values[0].op = 'divide'; m.values[0].args = [1, 0]; },
  ];
  // The amplitude binding varies visibly, so use a constant reference for the no-change case.
  mutations[14] = (m: any) => { m.values.push({ id: 'constant', op: 'add', args: [180, 0] }); m.bindings[0].value = 'constant'; };
  for (const mutate of mutations) { const invalid = structuredClone(wave); mutate(invalid); assert.throws(() => simulationSchema.parse(invalid)); }
  assert.throws(() => calculateOperation('slider-crank', [90, 40, 20]));
  assert.throws(() => calculateOperation('power', [1e6, 1e6]));
  assert.throws(() => simulationFrame(wave, { phase: 361 }));
});

test('playback stops or loops at the endpoint and bounds elapsed time after a suspended tab', () => {
  assert.deepEqual(advanceTimeline(359, 0.1, 0, 360, 2, false), { value: 360, done: true });
  assert.deepEqual(advanceTimeline(359, 0.1, 0, 360, 2, true), { value: 17, done: false });
  assert.equal(advanceTimeline(0, 999, 0, 360, 2, false).value, 18);
});

test('complementary views survive serialization, render their own toolkit and cannot duplicate or nest a lesson', () => {
  const document = { id: 'test', title: 'Motion', subtitle: '', cardType: 'interactive', exploration: wrap(crank), createdAt: 1, updatedAt: 1,
    teachingPlan: { goal: 'Understand linked movement.', learnerAction: 'Scrub the angle.', evidence: 'The joints remain connected.', transferQuestion: 'How could the linkage pump water?' },
    supportingViews: [{ id: 'wave', title: 'Compare oscillation', purpose: 'comparison', why: 'A sinusoid differs from an exact slider.', exploration: wrap(wave) }],
  };
  const saved = parseInfographic(JSON.parse(JSON.stringify(document)));
  assert.equal(saved.supportingViews![0].exploration.model.kind, 'simulation');
  const html = renderToStaticMarkup(React.createElement(SupportingViews, { data: saved }));
  assert.match(html, /Compare oscillation/); assert.match(html, /Play simulation/); assert.match(html, /Amplitude/);
  assert.throws(() => parseInfographic({ ...document, supportingViews: [document.supportingViews[0], document.supportingViews[0]] }));
  assert.throws(() => parseInfographic({ ...document, supportingViews: [{ ...document.supportingViews[0], exploration: wrap(crank) }] }));
  assert.throws(() => parseInfographic({ ...document, supportingViews: [{ ...document.supportingViews[0], supportingViews: [] }] }));
});

test('provider strict schema and final rendering accept simulation safely and preserve optional plot', () => {
  const schema = strictOutputSchema(EXPLORATION_RESPONSE_SCHEMA);
  assert.ok(schema.properties.model.anyOf.some((branch: any) => branch.properties.kind.enum.includes('simulation')));
  const transport = wrap({ ...wave, plot: null });
  const restored = restoreOptionalFields(transport, EXPLORATION_RESPONSE_SCHEMA);
  assert.equal(restored.model.plot, undefined); assert.doesNotThrow(() => parseExploration(restored));
  const html = renderToStaticMarkup(React.createElement(SafeExploration, { exploration: wrap(crank) }));
  assert.match(html, /Crank angle/); assert.match(html, /Playback speed/); assert.match(html, /Slider displacement/);
  const invalid = { ...wrap(crank), model: { ...crank, code: '<script>malicious()</script>' } };
  const blocked = renderToStaticMarkup(React.createElement(SafeExploration, { exploration: invalid }));
  assert.match(blocked, /invalid parameters/); assert.ok(!blocked.includes('malicious'));
});

test('declared invariants reject stretching rigid links and broken conserved totals at validation and runtime', () => {
  const stretched = structuredClone(crank);
  stretched.values.find(v => v.id === 'displacement')!.args = ['angle', 30, 120];
  assert.throws(() => simulationSchema.parse(stretched));
  assert.throws(() => simulationFrame(stretched, { angle: 90 }), /Constraint/);
  const conserved = structuredClone(wave);
  conserved.values.push({ id: 'remaining', op: 'subtract', args: [100, 'amplitude'] });
  conserved.constraints = [{ kind: 'sum', args: ['amplitude', 'remaining'], expected: 100, tolerance: 0.000001 }];
  assert.doesNotThrow(() => simulationSchema.parse(conserved));
  conserved.constraints[0].expected = 90;
  assert.throws(() => simulationSchema.parse(conserved));
});

test('calculated defaults replace stale authoring coordinates while visible scale and planned capabilities are enforced', () => {
  const mismatch = structuredClone(wave); mismatch.marks[1].cy = 220;
  assert.doesNotThrow(() => simulationSchema.parse(mismatch));
  const normalized = withVisualizationPlan(wrap(mismatch));
  assert.equal((normalized.model as typeof wave).marks[1].cy, 180);
  assert.equal(mismatch.marks[1].cy, 220); // No mutation of the candidate.
  assert.deepEqual((normalized.model as typeof wave).marks, simulationFrame(wave).marks);
  const tiny = structuredClone(wave); tiny.inputs[1].min = 0.1; tiny.inputs[1].max = 0.5; tiny.inputs[1].step = 0.1; tiny.inputs[1].value = 0.2;
  assert.throws(() => simulationSchema.parse(tiny));
  const doc = { id: 'test', title: 'Test', subtitle: '', cardType: 'interactive', exploration: wrap(wave), createdAt: 1, updatedAt: 1,
    teachingPlan: { interaction: 'continuous', goal: 'Understand motion.', learnerAction: 'Scrub the angle.', evidence: 'Objects move.', transferQuestion: 'What if amplitude changes?' } };
  assert.doesNotThrow(() => parseInfographic(doc));
  assert.throws(() => parseInfographic({ ...doc, teachingPlan: { ...doc.teachingPlan, interaction: 'interface' } }));
});
