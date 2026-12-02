import { test } from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { parseExploration } from '../src/utils/explorationValidation.ts';
import { RatioExploration, EventsExploration } from '../src/components/explorations/VisualModels.tsx';
import { StatesExploration } from '../src/components/explorations/StatesExploration.tsx';
import { EXPLORATION_INSTRUCTIONS, validateGeneratedVisual } from '../src/utils/exploration.ts';
import { LessonNavigator } from '../src/components/LessonNavigator.tsx';
import { withLesson } from '../src/utils/lesson.ts';
import { SAMPLE_INFOGRAPHICS } from '../src/data/sampleInfographics.ts';
import type { EventsModel, RatioModel, StatesModel } from '../src/types/infographic.ts';

const wrap = (model: unknown) => ({ title: 'Test a visible relationship', question: 'What changes?', assumptions: ['An illustrative example.'], model });
const ratio: RatioModel = { kind: 'ratio', part: 300, whole: 1000, maxWhole: 2000, partLabel: 'Used', wholeLabel: 'Capacity', remainderLabel: 'Available', unit: 'units' };
const scene: StatesModel = { kind: 'states', mode: 'comparison', controlLabel: 'Light', objects: [{ id: 'sun', label: 'Sunlight', icon: 'sun' }, { id: 'leaf', label: 'Leaf', icon: 'leaf' }], states: [
  { id: 'on', label: 'Light on', caption: 'Light supplies energy.', objects: [{ id: 'sun', status: 'active', count: 1, note: 'Light present' }, { id: 'leaf', status: 'active', count: 1, note: 'Energy available' }], connections: [{ from: 'sun', to: 'leaf', label: 'supplies energy', active: true }] },
  { id: 'off', label: 'Light off', caption: 'No incoming light energy.', objects: [{ id: 'sun', status: 'inactive', count: 0, note: 'No light' }, { id: 'leaf', status: 'changed', count: 1, note: 'No light energy' }], connections: [{ from: 'sun', to: 'leaf', label: 'supplies energy', active: false }] },
] };

test('ratio arithmetic rejects impossible shares, zero totals, nonfinite values and invalid ranges', () => {
  assert.doesNotThrow(() => parseExploration(wrap(ratio)));
  for (const patch of [{ part: 1001 }, { whole: 0 }, { whole: 3000 }, { part: -1 }, { part: Infinity }]) assert.throws(() => parseExploration(wrap({ ...ratio, ...patch })));
  for (const part of [0, 1000]) assert.doesNotThrow(() => parseExploration(wrap({ ...ratio, part })));
  const html = renderToStaticMarkup(React.createElement(RatioExploration, { model: ratio }));
  assert.match(html, /30%/); assert.match(html, /Available: 700/); assert.match(html, /width:30%/);
});

test('event timelines count actual statuses and expose individually operable observations', () => {
  const model: EventsModel = { kind: 'events', itemLabel: 'Payment timeline', positiveLabel: 'On time', negativeLabel: 'Late', events: [{ label: 'Jan', positive: true }, { label: 'Feb', positive: true }, { label: 'Mar', positive: false }, { label: 'Apr', positive: true }] };
  assert.doesNotThrow(() => parseExploration(wrap(model)));
  const html = renderToStaticMarkup(React.createElement(EventsExploration, { model }));
  assert.match(html, /75%/); assert.match(html, /aria-label="Mar: Late" aria-pressed="false"/);
  assert.match(html, /do not predict any downstream/);
  assert.throws(() => parseExploration(wrap({ ...model, events: model.events.slice(0, 2) })));
});

test('schematic states require stable objects, valid links and a visible change', () => {
  assert.doesNotThrow(() => parseExploration(wrap(scene)));
  for (const mutate of [
    (m: StatesModel) => { m.states[1].objects[0].id = 'missing'; },
    (m: StatesModel) => { m.states[1].connections[0].to = 'missing'; },
    (m: StatesModel) => { m.states[1].objects[0].count = 1001; },
    (m: StatesModel) => { m.states[1] = { ...m.states[0], id: 'other', caption: 'Only words changed.' }; },
    (m: StatesModel) => { m.states[1] = structuredClone(m.states[0]); m.states[1].id = 'other'; m.states[1].objects[0].note = 'Only this label changed'; },
  ]) { const m = structuredClone(scene); mutate(m); assert.throws(() => parseExploration(wrap(m))); }
  const html = renderToStaticMarkup(React.createElement(StatesExploration, { model: scene }));
  assert.match(html, /supplies energy/); assert.match(html, /role="button" tabindex="0"/);
  const unfamiliar = structuredClone(scene); unfamiliar.objects[0].icon = '__proto__';
  assert.doesNotThrow(() => renderToStaticMarkup(React.createElement(StatesExploration, { model: unfamiliar })));
});

test('all sections use scroll navigation rather than a single hidden tab panel', () => {
  const data = withLesson(SAMPLE_INFOGRAPHICS[0]);
  const html = renderToStaticMarkup(React.createElement(LessonNavigator, { data, selectedId: 'example', loading: null, disabled: false, onSelect: () => {} }));
  for (const id of ['overview', 'mechanism', 'example', 'exceptions']) assert.match(html, new RegExp(`aria-controls="lesson-section-${id}"`));
  assert.match(html, /aria-current="step"/); assert.ok(!html.includes('tablist')); assert.ok(!html.includes('generated on first open'));
});

test('the general design contract requires marks and state changes across subjects', () => {
  assert.match(EXPLORATION_INSTRUCTIONS, /EVERY topic/);
  assert.match(EXPLORATION_INSTRUCTIONS, /Write short labels\/captions LAST/);
  assert.match(EXPLORATION_INSTRUCTIONS, /Do not generate the legacy scenarios/);
  assert.match(EXPLORATION_INSTRUCTIONS, /network cache hit\/miss/);
});

test('a numerical law cannot be invented just to make an unquantified mechanism interactive', () => {
  const proportional = wrap({ kind: 'proportional', input: 6, maxInput: 12, coefficient: 5, inputLabel: 'Sunlight hours', inputUnit: 'hours', coefficientLabel: 'Sugar yield', coefficientUnit: 'g/hr', outputLabel: 'Sugar', outputUnit: 'grams' });
  const model = parseExploration(proportional);
  assert.throws(() => validateGeneratedVisual(model, 'How does photosynthesis make food?'));
  assert.doesNotThrow(() => validateGeneratedVisual(model, 'Explain a proportional relationship'));
  assert.doesNotThrow(() => validateGeneratedVisual(parseExploration(wrap(scene)), 'How does photosynthesis make food?'));
  assert.throws(() => validateGeneratedVisual(parseExploration(wrap({ ...ratio, wholeLabel: 'Total impact' })), 'How does a score work?'));
  assert.doesNotThrow(() => validateGeneratedVisual(parseExploration(wrap(ratio)), 'How does capacity work?'));
});
