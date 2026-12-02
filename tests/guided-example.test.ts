import { test } from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { InteractiveExploration, RepresentationVisual } from '../src/types/infographic.ts';
import { exampleFrames } from '../src/utils/guidedExample.ts';
import { parseExploration } from '../src/utils/explorationValidation.ts';
import { representationAtBoundary } from '../src/utils/representation.ts';
import { ExamplePlayground } from '../src/components/explorations/ExamplePlayground.tsx';
import { persistInfographic, loadPersistedInfographic } from '../src/utils/storage.ts';
import { SAMPLE_INFOGRAPHICS } from '../src/data/sampleInfographics.ts';

const wrap = (model: InteractiveExploration['model']): InteractiveExploration => ({ title: 'Explore one example', question: 'What changes?', example: { title: 'One concrete case', context: 'Change the same visual to see the relationship.' }, assumptions: ['Illustrative inputs.'], model });
const population: RepresentationVisual = { kind: 'representation', districts: [{ name: 'Alpha', population: 10000 }, { name: 'Beta', population: 50000 }] };
const fixtures: InteractiveExploration['model'][] = [population,
  { kind: 'compound-interest', principal: 1000, annualRate: 8, years: 30, currency: 'USD' },
  { kind: 'compound-interest', principal: 0, annualRate: 0, years: 1, currency: 'INR' },
  { kind: 'ratio', part: 300, whole: 1000, maxWhole: 2000, partLabel: 'Used', wholeLabel: 'Capacity', remainderLabel: 'Free', unit: 'units' },
  { kind: 'ratio', part: 1, whole: 1, maxWhole: 1, partLabel: 'Used', wholeLabel: 'Capacity', remainderLabel: 'Free', unit: 'units' },
  { kind: 'decay', initial: 100, halfLife: 4, duration: 12, amountLabel: 'Remaining', amountUnit: 'units', timeUnit: 'hours' },
  { kind: 'decay', initial: 0, halfLife: 100, duration: 200, amountLabel: 'Remaining', amountUnit: 'units', timeUnit: 'hours' },
  { kind: 'proportional', input: 0, maxInput: 100, coefficient: 20, inputLabel: 'Time', inputUnit: 'hours', coefficientLabel: 'Speed', coefficientUnit: 'km/h', outputLabel: 'Distance', outputUnit: 'km' },
  { kind: 'events', itemLabel: 'Attendance', positiveLabel: 'Present', negativeLabel: 'Absent', events: [{ label: 'Mon', positive: true }, { label: 'Tue', positive: false }, { label: 'Wed', positive: true }, { label: 'Thu', positive: true }] },
  { kind: 'states', mode: 'comparison', controlLabel: 'Light', objects: [{ id: 'sun', label: 'Sun', icon: 'sun' }, { id: 'leaf', label: 'Leaf', icon: 'leaf' }], states: [
    { id: 'on', label: 'Light on', caption: 'Light reaches the leaf.', objects: [{ id: 'sun', status: 'active', count: 1, note: '' }, { id: 'leaf', status: 'active', count: 1, note: '' }], connections: [{ from: 'sun', to: 'leaf', label: 'supplies energy', active: true }] },
    { id: 'off', label: 'Light off', caption: 'Incoming light is absent.', objects: [{ id: 'sun', status: 'inactive', count: 0, note: '' }, { id: 'leaf', status: 'changed', count: 1, note: '' }], connections: [{ from: 'sun', to: 'leaf', label: 'supplies energy', active: false }] },
  ] },
];

test('integrated examples keep their original models, labels and valid numeric bounds', () => {
  for (const model of fixtures) {
    const before = JSON.stringify(model), frames = exampleFrames(model);
    assert.ok(frames.length >= 1 && frames.length <= 5);
    for (const frame of frames) {
      assert.equal(frame.model.kind, model.kind);
      assert.doesNotThrow(() => parseExploration(wrap(frame.model)));
      if (model.kind === 'states') assert.equal(frame.model, model);
      if (model.kind === 'compound-interest' && frame.model.kind === 'compound-interest') {
        assert.equal(frame.model.principal, model.principal); assert.equal(frame.model.annualRate, model.annualRate);
        assert.ok(frame.inspectedYear! >= 0 && frame.inspectedYear! <= model.years);
      }
    }
    assert.equal(JSON.stringify(model), before);
  }
});

test('the same district map conserves population and seats through the example', () => {
  const frames = exampleFrames(population);
  const states = frames.map(frame => representationAtBoundary(population, frame.boundary!));
  assert.deepEqual(states[0].populations, [10000, 50000]);
  assert.deepEqual(states.at(-1)!.populations, [30000, 30000]);
  states.forEach(state => { assert.equal(state.total, 60000); assert.equal(state.populations[0] + state.populations[1], 60000); });
});

test('balanced saved maps still respond to free boundary movement and can rebalance', () => {
  const balanced: RepresentationVisual = { kind: 'representation', districts: [{ name: 'A', population: 500000 }, { name: 'B', population: 500000 }] };
  assert.deepEqual(representationAtBoundary(balanced, 25).populations, [250000, 750000]);
  assert.equal(representationAtBoundary(balanced, 25).ratio, 3);
  assert.equal(representationAtBoundary(balanced, 50).equal, true);
  for (const boundary of [0, 100, NaN, -200, 10000]) {
    const state = representationAtBoundary(balanced, boundary);
    assert.ok(state.populations.every(p => p >= 1)); assert.ok(state.barWidths.every(width => width > 0 && width <= 100));
  }
});

test('one example mounts one map and keeps short walkthrough controls alongside it', () => {
  const html = renderToStaticMarkup(React.createElement(ExamplePlayground, { exploration: wrap(population) }));
  assert.equal((html.match(/aria-label="District population and representation example"/g) || []).length, 1);
  assert.match(html, /Walk through example/); assert.ok(!html.includes('Overview')); assert.ok(!html.includes('Exceptions'));
});

test('example metadata persists with its single visual and does not create a section bundle', () => {
  const memory = new Map<string, string>(), previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: (key: string) => memory.get(key) ?? null, setItem: (key: string, value: string) => memory.set(key, value) } });
  try {
    const data = { ...SAMPLE_INFOGRAPHICS[0], exploration: wrap(population) };
    assert.equal(persistInfographic(data), true);
    const saved = loadPersistedInfographic()!;
    assert.deepEqual(saved.exploration!.example, data.exploration.example); assert.equal(saved.lesson, undefined);
  } finally { if (previous) Object.defineProperty(globalThis, 'localStorage', previous); else Reflect.deleteProperty(globalThis, 'localStorage'); }
});
