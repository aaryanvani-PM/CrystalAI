import { test } from 'node:test';
import assert from 'node:assert/strict';
import { conceptBasicsSchema, parseInfographic } from '../src/utils/infographicValidation.ts';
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
