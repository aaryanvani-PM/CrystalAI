import { test } from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { layoutIllustrationLabels, illustrationTextColor } from '../src/utils/illustrationLayout.ts';
import { ILLUSTRATIONS } from '../src/data/illustrationCatalog.ts';
import { parseExploration } from '../src/utils/explorationValidation.ts';
import { planVisualization } from '../src/utils/visualizationPlan.ts';
import { IllustrationScene } from '../src/components/explorations/IllustrationScene.tsx';
import { IllustrationExploration } from '../src/components/explorations/IllustrationExploration.tsx';
import { IllustrationPractice } from '../src/components/explorations/IllustrationPractice.tsx';
import type { VectorMark } from '../src/types/visualLab.ts';
const wrap = (model: any) => ({ title: 'Test a visible change', question: 'What changes and why?', assumptions: ['Illustrated conditions, not a physical simulation.'], model });
const overlaps = (a: any, b: any) => a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;

test('crowded edge labels stay on the canvas, separate, and preserve their words without moving objects', () => {
  const marks: VectorMark[] = [
    { id: 'fridge', type: 'rect', x: 30, y: 40, width: 250, height: 250, fill: '#fff' },
    ...['kitchen air', 'refrigerant returns inside', 'compressor'].map((text, i) => ({ id: `label-${i}`, type: 'text' as const, x: 595, y: 8 + i, text, fontSize: 24 })),
    { id: 'hidden', type: 'text', x: 10, y: 10, text: 'Hidden stage', opacity: 0 },
  ];
  const before = JSON.stringify(marks), result = layoutIllustrationLabels(marks, 600, 360);
  assert.equal(result.length, 3); assert.equal(JSON.stringify(marks), before);
  for (const label of result) {
    assert.ok(label.x >= 0 && label.y >= 0 && label.x + label.width <= 600 && label.y + label.height <= 360);
    assert.equal(label.lines.join(' ').replace(/\s/g, ''), marks.find(m => m.id === label.id)!.text!.replace(/\s/g, ''));
  }
  for (let i = 0; i < result.length; i++) for (let j = i + 1; j < result.length; j++) assert.ok(!overlaps(result[i], result[j]));
});

test('long labels and non-Latin text wrap within a small canvas without dropping text', () => {
  for (const text of ['A'.repeat(120), '水'.repeat(120), 'A long label with enough words to need more than one line']) {
    const [label] = layoutIllustrationLabels([{ id: 'label', type: 'text', x: -50, y: 999, text, fontSize: 24 }], 200, 160);
    assert.ok(label.x >= 0 && label.y >= 0 && label.x + label.width <= 200 && label.y + label.height <= 160);
    assert.ok(label.lines.length * label.fontSize * 1.22 + 4 <= 160 - 24);
    assert.equal(label.lines.join('').replace(/\s/g, ''), text.replace(/\s/g, ''));
  }
});

test('label contrast follows the surface under it rather than trusting authored dark text', () => {
  const marks: VectorMark[] = [{ id: 'white', type: 'rect', x: 0, y: 0, width: 200, height: 150, fill: '#fff' }];
  assert.equal(illustrationTextColor(marks, 100, 100), '#0f172a');
  assert.equal(illustrationTextColor(marks, 300, 100), '#f1f5f9');
  assert.equal(illustrationTextColor([{ ...marks[0], opacity: 0 }], 100, 100), '#f1f5f9');
  assert.equal(illustrationTextColor([{ ...marks[0], fill: '#ffffff00' }], 100, 100), '#f1f5f9');
});

test('inspectable parts and practice targets must refer to real diagram data', () => {
  const model = structuredClone(ILLUSTRATIONS.circuit);
  model.parts = [{ id: 'first', label: 'First part', explanation: 'A real visible component.', markIds: [model.states[0].marks[0].id] }, { id: 'second', label: 'Second part', explanation: 'Another visible component.', markIds: [model.states[0].marks[1].id] }];
  model.practice = { prompt: 'Predict what changes in the other condition.', targetStateId: model.states[1].id, reflection: 'What evidence did you see?', transfer: 'Would your explanation fit a new case?' };
  assert.doesNotThrow(() => parseExploration(wrap(model)));
  for (const mutate of [
    (m: typeof model) => { m.parts![0].markIds = ['missing']; },
    (m: typeof model) => { m.parts![1].id = m.parts![0].id; },
    (m: typeof model) => { m.practice!.targetStateId = 'missing'; },
    (m: typeof model) => { m.practice!.targetStateId = m.states[0].id; },
    (m: any) => { m.parts[0].onClick = 'alert(1)'; },
  ]) { const bad = structuredClone(model); mutate(bad); assert.throws(() => parseExploration(wrap(bad))); }
  assert.ok(planVisualization(wrap(model)).controls.includes('Part inspection'));
  assert.ok(!planVisualization(wrap(ILLUSTRATIONS.circuit)).controls.includes('Part inspection'));
  const html = renderToStaticMarkup(React.createElement(IllustrationScene, { model, index: 0, onSelectPart: () => {} }));
  assert.match(html, /aria-label="Inspect First part"/); assert.match(html, /tabindex="0"/);
  assert.equal((html.match(/tabindex="0"/g) || []).length, 2);
  const invalidPaint = structuredClone(model); invalidPaint.states[0].marks[0].fill = '#12345';
  assert.throws(() => parseExploration(wrap(invalidPaint)));
});

test('every legacy illustration gains comparison and reflective practice without an AI answer key', () => {
  for (const model of Object.values(ILLUSTRATIONS)) {
    const html = renderToStaticMarkup(React.createElement(IllustrationExploration, { model }));
    assert.match(html, /Compare conditions/); assert.match(html, /Predict &amp; test/); assert.match(html, /Play steps/);
    const practice = renderToStaticMarkup(React.createElement(IllustrationPractice, { model }));
    assert.match(practice, /Your prediction/); assert.match(practice, /Keep my prediction/);
    assert.ok(!practice.includes('You are correct'));
  }
});
