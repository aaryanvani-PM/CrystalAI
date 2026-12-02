import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { InteractiveExploration, CompoundInterestModel, DecayModel, ProportionalModel, MinimalInfographicData } from '../src/types/infographic.ts';
import { compoundSeries, compoundYear, decaySeries, proportionalSeries, getExploration, validateExplorationTopic } from '../src/utils/exploration.ts';
import { parseExploration } from '../src/utils/explorationValidation.ts';
import { parseInfographic } from '../src/utils/infographicValidation.ts';
import { SAMPLE_INFOGRAPHICS } from '../src/data/sampleInfographics.ts';
import { cacheScene, withLesson } from '../src/utils/lesson.ts';

const compound: CompoundInterestModel = { kind: 'compound-interest', principal: 1000, annualRate: 10, years: 2, currency: 'USD' };
const exploration = (): InteractiveExploration => ({ title: 'See interest earn interest', question: 'What changes when the annual rate increases?', assumptions: ['Annual compounding, with no extra deposits.'], model: { ...compound } });
test('compound curves include year zero and use exact annual compound and simple interest formulas', () => {
  const points = compoundSeries(compound);
  assert.deepEqual(points[0], { x: 0, compound: 1000, simple: 1000 });
  assert.ok(Math.abs(points[2].compound - 1210) < 1e-9); assert.equal(points[2].simple, 1200);
  assert.ok(compoundSeries({ ...compound, annualRate: 20 })[2].compound > points[2].compound);
  assert.equal(compoundSeries({ ...compound, annualRate: 0 })[2].compound, 1000);
  assert.equal(compoundSeries({ ...compound, principal: 0 })[2].compound, 0);
  assert.ok(compoundSeries({ ...compound, principal: 1e7, annualRate: 30, years: 60 }).every(point => Number.isFinite(point.compound)));
});
test('decay halves after each half-life and a longer half-life leaves more remaining', () => {
  const model: DecayModel = { kind: 'decay', initial: 100, halfLife: 5, duration: 10, amountLabel: 'Amount remaining', amountUnit: 'units', timeUnit: 'hours' };
  const points = decaySeries(model);
  assert.equal(points[0].remaining, 100); assert.equal(points[30].remaining, 50); assert.equal(points[60].remaining, 25);
  assert.equal(decaySeries({ ...model, halfLife: 10 })[60].remaining, 50);
});

test('year inspection explains interest on principal separately from interest on past interest', () => {
  const model = { ...compound, annualRate: 8, years: 30 };
  const first = compoundYear(model, 1), second = compoundYear(model, 2);
  assert.equal(first.opening, 1000); assert.equal(first.interest, 80); assert.equal(first.onPastInterest, 0);
  assert.equal(second.opening, 1080); assert.equal(second.onPrincipal, 80);
  assert.ok(Math.abs(second.interest - 86.4) < 1e-10); assert.ok(Math.abs(second.onPastInterest - 6.4) < 1e-10);
  for (const year of [0, 1, 2, 10, 30]) {
    const detail = compoundYear(model, year);
    assert.ok(Math.abs(detail.closing - compoundSeries(model)[year].compound) < 1e-8);
    assert.ok(Math.abs(detail.onPrincipal + detail.onPastInterest - detail.interest) < 1e-8);
  }
  assert.equal(compoundYear({ ...model, annualRate: 0 }, 30).interest, 0);
  assert.equal(compoundYear({ ...model, principal: 0 }, 30).closing, 0);
  assert.equal(compoundYear(model, 100).year, 30); assert.equal(compoundYear(model, NaN).year, 0);
});

test('interactive-only lessons validate and create a lesson plan without manufactured nodes', () => {
  const sample = SAMPLE_INFOGRAPHICS[0];
  const document: MinimalInfographicData = { id: 'interactive-only', title: 'Interest experiment', subtitle: 'Change a rate.', cardType: 'interactive', exploration: exploration(), createdAt: 1, updatedAt: 1 };
  const saved = parseInfographic(JSON.parse(JSON.stringify(withLesson(document))));
  assert.equal(saved.flowConfig, undefined); assert.equal(saved.pipelineConfig, undefined);
  assert.ok(saved.lesson!.scenes.every(scene => scene.focusNodeIds.length === 0));
  assert.throws(() => parseInfographic({ ...document, exploration: undefined }));
  assert.doesNotThrow(() => parseInfographic(sample));
});
test('proportional models retain the chosen input as a chart point and change with the coefficient', () => {
  const model: ProportionalModel = { kind: 'proportional', input: 3.7, maxInput: 10, coefficient: 60, inputLabel: 'Time', inputUnit: 'hours', coefficientLabel: 'Speed', coefficientUnit: 'km/hour', outputLabel: 'Distance', outputUnit: 'km' };
  const points = proportionalSeries(model);
  assert.equal(points.find(point => point.x === 3.7)!.output, 222);
  assert.equal(points[points.length - 1].output, 600);
  assert.equal(proportionalSeries({ ...model, coefficient: 0 })[0].output, 0);
});
test('explorations reject unsupported formulas, unsafe numeric ranges and duplicate scenario identities', () => {
  assert.doesNotThrow(() => parseExploration(exploration()));
  for (const model of [{ ...compound, annualRate: -1 }, { ...compound, years: 100000 }, { ...compound, principal: Infinity }, { kind: 'custom-code', formula: 'eval(...)' }]) assert.throws(() => parseExploration({ ...exploration(), model }));
  const option = { id: 'same', label: 'Same', condition: 'Light is present', mechanism: 'The process can proceed', outcome: 'Growth continues', signal: 'growth' };
  assert.throws(() => parseExploration({ ...exploration(), model: { kind: 'scenarios', choiceLabel: 'Choose light', options: [option, option] } }));
});
test('the correct numeric model is required for compound interest, with scenarios available for other topics', () => {
  assert.doesNotThrow(() => validateExplorationTopic(exploration(), 'How does compound interest work?'));
  assert.throws(() => validateExplorationTopic({ ...exploration(), model: { kind: 'representation', districts: [{ name: 'A', population: 10 }, { name: 'B', population: 50 }] } }, 'Compound interest'));
});
test('explorations persist in overview and deeper views; older district visuals still resolve', () => {
  const sample = SAMPLE_INFOGRAPHICS.find(s => s.id === 'sample-mortgage-flow')!;
  const root = withLesson({ ...sample, exploration: exploration() });
  const saved = parseInfographic(JSON.parse(JSON.stringify(cacheScene(root, 'example', { ...sample, id: 'interactive-child', exploration: exploration() }))));
  assert.deepEqual(saved.exploration, exploration()); assert.deepEqual(saved.lesson!.scenes[2].content!.exploration, exploration());
  const legacy: MinimalInfographicData = { ...sample, basics: {
    term: 'Delimitation', meaning: 'Redrawing boundaries.', terms: [],
    miniExample: { before: 'Before', change: 'Change', after: 'After' },
    visual: { kind: 'representation', districts: [{ name: 'A', population: 10 }, { name: 'B', population: 50 }] },
  } };
  assert.equal(getExploration(legacy)?.model.kind, 'representation');
});
