import { emptyQueue, stepQueue } from '../src/utils/queue.ts';
import { SYSTEM_DESIGN_EXAMPLE } from '../src/data/interactiveExamples.ts';
import type { QueueModel } from '../src/types/infographic.ts';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { POKER_EXAMPLE, COMPOUND_EXPLORATION } from '../src/data/interactiveExamples.ts';
import type { PokerDecisionModel } from '../src/types/infographic.ts';
import { advancePoker, pokerOdds, startPoker } from '../src/utils/poker.ts';
import { parseExploration } from '../src/utils/explorationValidation.ts';
import { parseInfographic } from '../src/utils/infographicValidation.ts';
import { planVisualization, planningInstruction, withVisualizationPlan } from '../src/utils/visualizationPlan.ts';
import { compoundSeries, compoundYear, validateExplorationTopic } from '../src/utils/exploration.ts';
import { SafeExploration } from '../src/components/explorations/SafeExploration.tsx';
import { TEMPLATES_DATA } from '../src/data/templateGalleryData.ts';

const model = POKER_EXAMPLE.exploration!.model as PokerDecisionModel;
const river = () => advancePoker(advancePoker(startPoker(model), { type: 'bet', amount: 50 }, model), { type: 'bet', amount: 175 }, model);

test('small flop and medium turn reproduce the reference river with conserved chips', () => {
  const start = startPoker(model);
  const turn = advancePoker(start, { type: 'bet', amount: 50 }, model);
  const end = advancePoker(turn, { type: 'bet', amount: 175 }, model);
  assert.equal(start.pot, 150); assert.equal(turn.pot, 250); assert.equal(turn.stage, 'turn');
  assert.equal(end.stage, 'river'); assert.equal(end.pot, 900); assert.equal(end.playerStack, 715); assert.equal(end.opponentStack, 415); assert.equal(end.toCall, 300);
  for (const state of [start, turn, end]) assert.equal(state.pot + state.playerStack + state.opponentStack, 2030);
  assert.deepEqual(pokerOdds(end.pot, end.toCall, 25), { requiredEquity: 25, ev: 0, finalPot: 1200 });
  assert.equal(pokerOdds(900, 300, 0).ev, -300); assert.equal(pokerOdds(900, 300, 100).ev, 900);
  assert.equal(pokerOdds(900, 300, 30).ev, 60);
});

test('all check/bet branches and terminal choices conserve stacks and never mutate prior decisions', () => {
  for (const first of [0, 1, 50, 639]) {
    const start = startPoker(model), before = JSON.stringify(start);
    const turn = advancePoker(start, { type: 'bet', amount: first }, model);
    for (const second of [0, Math.min(1, turn.playerStack - model.riverBet - 1), Math.max(0, turn.playerStack - model.riverBet - 1)]) {
      const state = advancePoker(turn, { type: 'bet', amount: second }, model);
      for (const type of ['call', 'fold'] as const) {
        const result = advancePoker(state, { type, equity: 30 }, model);
        assert.equal(result.pot + result.playerStack + result.opponentStack, 2030);
        assert.ok(result.playerStack >= 0 && result.opponentStack >= 0);
        assert.equal(result.stage, 'complete'); assert.equal(result.decision!.equity, 30);
        assert.equal(advancePoker(result, { type: 'bet', amount: 1 }, model), result);
      }
    }
    assert.equal(JSON.stringify(start), before);
  }
});

test('invalid actions and unsupported probabilities are rejected', () => {
  for (const amount of [-1, 640, NaN, Infinity, 1.5]) assert.throws(() => advancePoker(startPoker(model), { type: 'bet', amount }, model));
  assert.throws(() => advancePoker(startPoker(model), { type: 'call', equity: 30 }, model));
  assert.throws(() => advancePoker(river(), { type: 'bet', amount: 10 }, model));
  for (const p of [-1, 101, NaN, Infinity]) assert.throws(() => pokerOdds(900, 300, p));
  assert.throws(() => pokerOdds(0, 300, 30)); assert.throws(() => pokerOdds(900, 0, 30));
});

test('planning selects honest representations, survives JSON, and rejects mismatched or executable data', () => {
  for (const exploration of [POKER_EXAMPLE.exploration!, COMPOUND_EXPLORATION, SYSTEM_DESIGN_EXAMPLE.exploration!]) {
    const planned = withVisualizationPlan(exploration);
    assert.deepEqual(parseExploration(JSON.parse(JSON.stringify(planned))), planned);
    assert.equal(planVisualization(planned).representation, planned.model.kind);
    assert.equal(planned.plan!.evaluation, 'calculated');
  }
  assert.match(planningInstruction('poker pot odds'), /poker-decision/);
  assert.match(planningInstruction('compound interest'), /compound-interest/);
  assert.match(planningInstruction('photosynthesis'), /illustration geometry/);
  assert.throws(() => parseExploration({ ...POKER_EXAMPLE.exploration, plan: COMPOUND_EXPLORATION.plan }));
  for (const change of [{ initialPot: 0 }, { riverBet: 940 }, { startingStack: 0 }, { winProbability: 101 }, { code: 'fetch("https://example.com")' }]) {
    assert.throws(() => parseExploration({ ...POKER_EXAMPLE.exploration, model: { ...model, ...change } }));
  }
  assert.throws(() => validateExplorationTopic(COMPOUND_EXPLORATION, 'Poker pot odds'));
});

test('compound example uses annual single-deposit arithmetic and reconciles yearly balances', () => {
  const model = COMPOUND_EXPLORATION.model;
  assert.equal(model.kind, 'compound-interest'); if (model.kind !== 'compound-interest') return;
  const series = compoundSeries(model);
  assert.ok(Math.abs(series.at(-1)!.compound - 1744940.226888645) < 1e-6);
  assert.equal(series.at(-1)!.simple, 400000);
  for (const year of [0, 1, 2, 30]) {
    const result = compoundYear(model, year);
    assert.ok(Math.abs(result.closing - series[year].compound) < 1e-6);
    assert.ok(Math.abs(result.interest - result.onPrincipal - result.onPastInterest) < 1e-6);
  }
  assert.equal(compoundYear({ ...model, annualRate: 0 }, 30).interest, 0);
  assert.equal(compoundSeries({ ...model, principal: 0 }).at(-1)!.compound, 0);
});

test('gallery examples are loadable and safe rendering contains invalid input and escapes text', () => {
  for (const id of ['sample-poker-decision', 'sample-compound-interest', 'sample-system-queue']) {
    const data = TEMPLATES_DATA.find(t => t.data.id === id)!.data;
    assert.doesNotThrow(() => parseInfographic(data));
    const html = renderToStaticMarkup(React.createElement(SafeExploration, { exploration: data.exploration! }));
    assert.ok(!html.includes('invalid parameters')); assert.ok(!html.includes('NaN'));
  }
  const invalid = { ...POKER_EXAMPLE.exploration!, model: { ...model, riverBet: Infinity } };
  assert.match(renderToStaticMarkup(React.createElement(SafeExploration, { exploration: invalid })), /invalid parameters/);
  const injected = structuredClone(COMPOUND_EXPLORATION);
  injected.model = { kind: 'proportional', input: 1, maxInput: 10, coefficient: 2, inputLabel: '<script>alert(1)</script>', inputUnit: 'm', coefficientLabel: 'Rate', coefficientUnit: 'm', outputLabel: 'Output', outputUnit: 'm' };
  delete injected.plan;
  const html = renderToStaticMarkup(React.createElement(SafeExploration, { exploration: injected }));
  assert.ok(!html.includes('<script>')); assert.ok(html.includes('&lt;script&gt;'));
});


test('queue simulation conserves work through overload, scale-up, buffer changes and empty arrivals', () => {
  let inputs = SYSTEM_DESIGN_EXAMPLE.exploration!.model as QueueModel;
  let state = emptyQueue();
  for (let i = 0; i < 15; i++) {
    const previous = state;
    state = stepQueue(state, inputs);
    assert.equal(state.arrived, state.completed + state.waiting + state.rejected);
    assert.ok(state.waiting <= inputs.bufferCapacity); assert.ok(state.processed <= inputs.workers * inputs.servicePerWorker);
    assert.equal(previous.tick, i);
  }
  assert.equal(state.waiting, 40); assert.equal(state.rejected, 20);
  const backlog = state.waiting;
  state = stepQueue(state, { ...inputs, workers: 3 }); assert.equal(state.waiting, backlog);
  state = stepQueue(state, { ...inputs, workers: 4 }); assert.equal(state.waiting, 36);
  state = stepQueue(state, { ...inputs, bufferCapacity: 0 }); assert.equal(state.waiting, 0);
  state = stepQueue(state, { ...inputs, arrivalsPerTick: 0 }); assert.equal(state.processed, 0);
  assert.equal(state.arrived, state.completed + state.waiting + state.rejected);
});

test('queue limits reject unbounded work and arbitrary formulas', () => {
  for (const change of [{ workers: 0 }, { workers: 9 }, { arrivalsPerTick: 1.5 }, { servicePerWorker: Infinity }, { bufferCapacity: -1 }, { formula: 'eval(input)' }]) {
    assert.throws(() => parseExploration({ ...SYSTEM_DESIGN_EXAMPLE.exploration, model: { ...SYSTEM_DESIGN_EXAMPLE.exploration!.model, ...change } }));
  }
});


test('queue primitives also render non-software flows with domain-specific labels', () => {
  const example = structuredClone(SYSTEM_DESIGN_EXAMPLE.exploration!);
  example.question = 'How many people wait when a cafe has too few counters?';
  example.model = { ...(example.model as QueueModel), sourceLabel: 'Customers', workerLabel: 'Counter', unit: 'people' };
  const html = renderToStaticMarkup(React.createElement(SafeExploration, { exploration: withVisualizationPlan(example) }));
  assert.match(html, /Customers/); assert.match(html, /Counter 1/); assert.match(html, /people/);
  assert.ok(!html.includes('Server 1'));
});
