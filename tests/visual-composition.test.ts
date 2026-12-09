import { test } from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { VISUAL_OBJECTS } from '../src/types/visualObjects.ts';
import type { VectorMark, IllustrationModel } from '../src/types/visualLab.ts';
import { sliderCrankGeometry, attachmentPoint, connectorPoints, viewportViolations, validateVisualReferences } from '../src/utils/visualGeometry.ts';
import { layoutIllustrationLabels } from '../src/utils/illustrationLayout.ts';
import { illustrationSchema } from '../src/utils/visualLabValidation.ts';
import { parseExploration } from '../src/utils/explorationValidation.ts';
import { compositionIssues } from '../src/utils/visualComposition.ts';
import { simulationFrame } from '../src/utils/simulation.ts';
import { IllustrationScene } from '../src/components/explorations/IllustrationScene.tsx';
import { SupportingViews } from '../src/components/SupportingViews.tsx';
import { crank } from './fixtures/simulationModels.ts';
const object = (id: string, asset: typeof VISUAL_OBJECTS[number], x = 100, y = 100): VectorMark => ({ id, type: 'object', object: asset, x, y, width: 120, height: 120 });
const wrap = (model: any) => ({ title: 'Explore a relationship', question: 'What changes and why?', assumptions: ['Schematic objects with explicit geometry.'], model });
const scene = (marks: VectorMark[]): IllustrationModel => ({ kind: 'illustration', width: 600, height: 380, controlLabel: 'Condition', states: [{ id: 'first', label: 'First', caption: 'Before the change.', marks }, { id: 'second', label: 'Second', caption: 'After the change.', marks: marks.map(m => m.id === 'part' ? { ...m, x: m.x! + 20 } : m) }] });

test('every trusted object renders its own geometry, with safe ports and no remote or executable content', () => {
  for (const asset of VISUAL_OBJECTS) {
    const model = scene([object('part', asset), { id: 'label', type: 'text', x: 0, y: 0, text: 'Inspect the part', targetId: 'part', labelSide: 'right' }, { id: 'reference', type: 'circle', cx: 40, cy: 40, r: 5 }]);
    assert.doesNotThrow(() => illustrationSchema.parse(model));
    const html = renderToStaticMarkup(React.createElement(IllustrationScene, { model, index: 0 }));
    assert.ok(html.includes('<path') || html.includes('<ellipse') || html.includes('<rect'));
    assert.ok(!html.includes('<script') && !html.includes('<image') && !html.includes('https://'));
    assert.match(html, /Inspect the part/);
    assert.equal(viewportViolations(model.states[0].marks, 600, 380).length, 0);
  }
});

test('trusted reciprocating geometry preserves linkage lengths and cylinder containment throughout two turns', () => {
  for (let phase = 0; phase <= 720; phase++) {
    const g = sliderCrankGeometry(phase);
    assert.ok(Math.abs(Math.hypot(g.pin.x - g.center.x, g.pin.y - g.center.y) - g.radius) < 1e-10);
    assert.ok(Math.abs(Math.hypot(g.pin.x - g.slider.x, g.pin.y - g.slider.y) - g.rod) < 1e-10);
    assert.ok(g.slider.y - 6 >= 14 && g.slider.y + 6 <= 62);
  }
  const part = { ...object('linkage', 'slider-crank'), width: 100, height: 200, phase: 90, rotation: 37 };
  const drive = attachmentPoint(part, 'drive'), slider = attachmentPoint(part, 'slider');
  assert.ok(Number.isFinite(drive.x + slider.y));
  assert.equal(sliderCrankGeometry(0).displacement, 0);
  assert.equal(sliderCrankGeometry(180).displacement, 24);
});

test('attachments follow moving and rotated objects without AI-authored endpoint arithmetic', () => {
  const source = { ...object('source', 'slider-crank'), phase: 80, rotation: 23 }, target = object('target', 'rotor', 400, 150);
  const connector: VectorMark = { id: 'shaft', type: 'connector', fromId: 'source', fromPort: 'drive', toId: 'target', toPort: 'center', route: 'straight' };
  const before = connectorPoints(connector, [source, target]);
  const after = connectorPoints(connector, [source, { ...target, x: 450, y: 175 }]);
  assert.deepEqual(before.from, after.from); assert.equal(after.to.x - before.to.x, 50); assert.equal(after.to.y - before.to.y, 25);
  assert.deepEqual(connectorPoints({ ...connector, fromPort: 'slider' }, [source, target]).from, attachmentPoint(source, 'slider'));
  assert.throws(() => connectorPoints({ ...connector, fromId: 'absent' }, [source, target]));
  assert.throws(() => attachmentPoint(target, 'drive'));
});

test('attached labels remain inside the viewport, avoid their subjects and preserve the actual attachment', () => {
  const marks: VectorMark[] = [object('part', 'cell', 460, 240), { id: 'name', type: 'text', x: 0, y: 0, text: 'Cell membrane', targetId: 'part', labelSide: 'right', fontSize: 18 }];
  const [label] = layoutIllustrationLabels(marks, 600, 380);
  assert.ok(label.x >= 0 && label.y >= 0 && label.x + label.width <= 600 && label.y + label.height <= 380);
  assert.ok(label.x + label.width <= 460 || label.x >= 580 || label.y + label.height <= 240 || label.y >= 360);
  assert.ok(label.anchorX >= 460 && label.anchorX <= 580 && label.anchorY >= 240 && label.anchorY <= 360);
  assert.ok(label.moved); assert.equal(label.lines.join(' '), 'Cell membrane');
});

test('viewport quality catches a finite off-screen line at intermediate inputs, not only the first frame', () => {
  const invalid = structuredClone(crank);
  invalid.values.push({ id: 'escape', op: 'multiply', args: ['s', 800] });
  invalid.bindings.push({ markId: 'crank', property: 'x', value: 'escape' });
  assert.throws(() => simulationFrame(invalid, { angle: 90 }), /outside/);
  assert.throws(() => parseExploration(wrap(invalid)));
  const model = scene([{ id: 'part', type: 'line', x: -400, y: 30, x2: 200, y2: 70 }, { id: 'dot', type: 'circle', cx: 100, cy: 100, r: 5 }, { id: 'label', type: 'text', x: 20, y: 20, text: 'A label' }]);
  assert.ok(compositionIssues(wrap(model)).some(issue => issue.message.includes('outside')));
});

test('object and label references cannot introduce arbitrary assets, code, transforms or recursive connectors', () => {
  const base = scene([object('part', 'gear'), object('other', 'rotor', 300, 100), { id: 'join', type: 'connector', fromId: 'part', toId: 'other', arrow: 'end' }]);
  for (const mutate of [
    (m: any) => m.states[0].marks[0].object = 'https://example.com/file.svg',
    (m: any) => m.states[0].marks[0].onClick = 'alert(1)',
    (m: any) => m.states[0].marks[0].transform = 'rotate(30)',
    (m: any) => m.states[0].marks[2].toId = 'join',
    (m: any) => m.states[0].marks.push({ id: 'bad', type: 'text', x: 0, y: 0, text: 'Bad', targetId: 'absent' }),
  ]) { const invalid = structuredClone(base); mutate(invalid); assert.throws(() => illustrationSchema.parse(invalid)); }
  const valid = { ...crank, marks: [object('part', 'slider-crank', 200, 100), object('rotor', 'rotor', 400, 120), { id: 'shaft', type: 'connector' as const, fromId: 'part', fromPort: 'drive' as const, toId: 'rotor' }], bindings: [{ markId: 'part', property: 'phase' as const, value: 'angle' }, { markId: 'rotor', property: 'phase' as const, value: 'angle' }] };
  assert.doesNotThrow(() => parseExploration(wrap(valid)));
});

test('the surrounding system can precede the detailed experiment without duplicating later views', () => {
  const model = scene([object('part', 'boat'), object('other', 'rotor', 350, 100), { id: 'join', type: 'connector', fromId: 'part', toId: 'other' }]);
  const data: any = { supportingViews: [{ id: 'context', title: 'The whole system', purpose: 'context', why: 'Locate the mechanism.', exploration: wrap(model) }, { id: 'detail', title: 'A comparison', purpose: 'comparison', why: 'Compare conditions.', exploration: wrap(model) }] };
  const before = renderToStaticMarkup(React.createElement(SupportingViews, { data, position: 'before' }));
  const after = renderToStaticMarkup(React.createElement(SupportingViews, { data, position: 'after' }));
  assert.match(before, /The whole system/); assert.ok(!before.includes('A comparison'));
  assert.match(after, /A comparison/); assert.ok(!after.includes('The whole system'));
});

test('mirroring and named anatomical or mechanical ports preserve their intended subject', () => {
  const boat = { ...object('vessel', 'boat'), width: 300, height: 150 };
  const aft = attachmentPoint(boat, 'stern'), forward = attachmentPoint(boat, 'bow');
  assert.ok(aft.x < forward.x);
  const mirrored = { ...boat, flipX: true };
  assert.ok(attachmentPoint(mirrored, 'stern').x > attachmentPoint(mirrored, 'bow').x);
  assert.equal(attachmentPoint(mirrored, 'engine').x + attachmentPoint(boat, 'engine').x, 2 * boat.x! + boat.width);
  const label: VectorMark = { id: 'engine-name', type: 'text', x: 0, y: 0, text: 'Engine', targetId: 'vessel', targetPort: 'engine', labelSide: 'top' };
  const [placed] = layoutIllustrationLabels([boat, label], 600, 380);
  assert.deepEqual({ x: placed.anchorX, y: placed.anchorY }, attachmentPoint(boat, 'engine'));
  assert.doesNotThrow(() => connectorPoints({ id: 'inside', type: 'connector', fromId: 'vessel', fromPort: 'engine', toId: 'vessel', toPort: 'stern' }, [boat]));
  assert.throws(() => attachmentPoint(object('leaf', 'leaf'), 'engine'));
  assert.ok(Number.isFinite(attachmentPoint(object('cell', 'cell'), 'nucleus').x));
});

test('required physical motion determines the toolkit, while qualitative comparisons retain their own renderer', async () => {
  const { designConcept } = await import('../src/server/conceptDesign.ts');
  const plan = { motionEssential: true, interaction: 'discrete', primaryKind: 'illustration', primaryObjects: ['rotor'], goal: 'Follow rotation.', learnerAction: 'Change the phase.', evidence: 'The rotor moves.', transferQuestion: 'What if it stops?', layout: 'Keep linked parts joined with a visible shaft.', relationships: ['Rotation changes orientation.'], supporting: [] };
  const result = await designConcept('How does a rotating machine work?', async () => ({ text: JSON.stringify(plan) }), 'mock', 100);
  assert.equal(result.interaction, 'continuous'); assert.equal(result.primaryKind, 'simulation'); assert.equal(result.layout, plan.layout);
  const mismatched = await designConcept('How does flowing water move?', async () => ({ text: JSON.stringify({ ...plan, interaction: 'continuous' }) }), 'mock', 100);
  assert.equal(mismatched.primaryKind, 'simulation');
  const qualitative = await designConcept('Compare cell structures.', async () => ({ text: JSON.stringify({ ...plan, motionEssential: false, primaryObjects: ['cell'] }) }), 'mock', 100);
  assert.equal(qualitative.primaryKind, 'illustration');
});

 test('connector-center labels use the actual midpoint and edge ports keep their attachment', () => {
  const marks: VectorMark[] = [object('a', 'server', 0, 80), object('b', 'database', 400, 80), { id: 'wire', type: 'connector', fromId: 'a', toId: 'b' }, { id: 'label', type: 'text', x: 0, y: 0, text: 'Data link', targetId: 'wire', targetPort: 'center' }];
  assert.doesNotThrow(() => validateVisualReferences(marks));
  const [label] = layoutIllustrationLabels(marks, 600, 380);
  assert.equal(label.anchorX, 260); assert.equal(label.anchorY, 140);
  const edge: VectorMark = { id: 'edge', type: 'text', x: 0, y: 0, text: 'Left edge', targetId: 'a', targetPort: 'left', labelSide: 'top' };
  assert.equal(layoutIllustrationLabels([...marks.slice(0, 2), edge], 600, 380)[0].anchorX, 0);
  assert.throws(() => validateVisualReferences([...marks.slice(0, 3), { ...marks[3], targetPort: 'stem' }]));
 });
