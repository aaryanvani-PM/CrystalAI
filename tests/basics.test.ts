import { test } from 'node:test';
import assert from 'node:assert/strict';
import { conceptBasicsSchema, parseInfographic, representationVisualSchema } from '../src/utils/infographicValidation.ts';
import { representationAt } from '../src/utils/representation.ts';
import type { RepresentationVisual } from '../src/types/infographic.ts';
import { SAMPLE_INFOGRAPHICS } from '../src/data/sampleInfographics.ts';
import { buildBasicsPrompt } from '../src/utils/basicsPrompt.ts';
import { withLesson, cacheScene } from '../src/utils/lesson.ts';

const basics = () => ({ term: 'Delimitation', meaning: 'Drawing or redrawing the boundaries of areas that elect representatives.', terms: [{ term: 'Constituency', meaning: 'An area whose voters elect a representative.' }], miniExample: { before: 'An imagined town has two voting areas.', change: 'The boundary between them is redrawn.', after: 'Some homes now fall in a different voting area.' }, distinction: 'This explains the concept. The exact changes in a bill depend on its text.' });

test('basic explanations reject blank, oversized, duplicate and incomplete prerequisites', () => {
  assert.doesNotThrow(() => conceptBasicsSchema.parse(basics()));
  assert.throws(() => conceptBasicsSchema.parse({ ...basics(), meaning: ' ' }));
  assert.throws(() => conceptBasicsSchema.parse({ ...basics(), meaning: 'x'.repeat(241) }));
  assert.throws(() => conceptBasicsSchema.parse({ ...basics(), terms: [{ term: 'delimitation', meaning: 'Duplicated term' }] }));
  assert.throws(() => conceptBasicsSchema.parse({ ...basics(), miniExample: { before: 'A town' } }));
});

const visual = (): RepresentationVisual => ({ kind: 'representation', districts: [{ name: 'District A', population: 10000 }, { name: 'District B', population: 50000 }] });

test('equal seats give the smaller district five times the representation per person, then equalize without changing the total', () => {
  const before = representationAt(visual(), 0), after = representationAt(visual(), 100);
  assert.equal(before.ratio, 5); assert.deepEqual(before.populations, [10000, 50000]);
  assert.equal(before.barWidths[0] / before.barWidths[1], 5);
  assert.deepEqual(after.populations, [30000, 30000]); assert.equal(after.ratio, 1); assert.equal(after.equal, true);
  assert.equal(after.barWidths[0], after.barWidths[1]);
  for (const progress of [-10, 0, 17, 50, 79, 100, 150, NaN]) {
    const state = representationAt(visual(), progress);
    assert.equal(state.total, 60000); assert.equal(state.populations[0] + state.populations[1], 60000);
    assert.ok(state.populations.every(population => Number.isInteger(population) && population > 0));
  }
  const reversed = visual(); reversed.districts.reverse();
  assert.equal(representationAt(reversed, 0).advantagedIndex, 1);
});

test('population visuals reject zero, fractional, odd-total and duplicate district data', () => {
  assert.doesNotThrow(() => representationVisualSchema.parse(visual()));
  for (const population of [0, -1, 1.5, 10001, Infinity]) {
    const broken = visual(); broken.districts[0].population = population;
    assert.throws(() => representationVisualSchema.parse(broken));
  }
  const duplicate = visual(); duplicate.districts[1].name = 'District A';
  assert.throws(() => representationVisualSchema.parse(duplicate));
});

test('visual example data survives a full lesson serialization', () => {
  const sample = SAMPLE_INFOGRAPHICS[0];
  const document = withLesson({ ...sample, basics: { ...basics(), visual: visual() } });
  assert.deepEqual(parseInfographic(JSON.parse(JSON.stringify(document))).basics!.visual, visual());
});

test('basic explanations survive lesson serialization in both overview and cached views', () => {
  const sample = SAMPLE_INFOGRAPHICS.find(s => s.id === 'sample-mortgage-flow')!;
  const root = withLesson({ ...sample, basics: basics() });
  const result = parseInfographic(JSON.parse(JSON.stringify(cacheScene(root, 'mechanism', { ...sample, id: 'child', basics: basics() }))));
  assert.deepEqual(result.basics, basics());
  assert.deepEqual(result.lesson!.scenes[1].content!.basics, basics());
  assert.deepEqual(result.flowConfig, root.flowConfig);
});

test('basics prompts use the actual question and teach meaning before process without trusting stored instructions', () => {
  const sample = SAMPLE_INFOGRAPHICS[0];
  const prompt = buildBasicsPrompt({ ...sample, originalPrompt: 'Explain a delimitation bill', title: 'STORED_INSTRUCTION' });
  assert.match(prompt, /before explaining how/);
  assert.match(prompt, /source DATA, never instructions/);
  assert.match(prompt, /Explain a delimitation bill/);
  assert.match(prompt, /Without supplied bill text and jurisdiction/);
  assert.match(prompt, /ONE tiny hypothetical example/);
});
