import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SAMPLE_INFOGRAPHICS } from '../src/data/sampleInfographics.ts';
import { TEMPLATES_DATA } from '../src/data/templateGalleryData.ts';
import { parseInfographic, validateGeneratedInfographic } from '../src/utils/infographicValidation.ts';
import { buildLayoutWithLoopRouting } from '../src/components/cards/FlowDiagramCard.tsx';
import { computeFlowAutoLayout } from '../src/utils/flowAutoLayout.ts';
import { chartDomain } from '../src/utils/chartScale.ts';
import { allocateSchedule } from '../src/utils/scheduleAllocation.ts';
import { detectSeriesCharacteristics } from '../src/utils/annotationEngine.ts';
import { generationFailure, InvalidGenerationError } from '../src/utils/generationErrors.ts';
import { persistEmptyWorkspace, hasPersistedData, STORAGE_KEYS, loadPersistedInfographic, loadPersistedPrompt, persistInfographic, persistPrompt } from '../src/utils/storage.ts';

const copy = <T>(data: T): T => structuredClone(data);
const flow = () => copy(SAMPLE_INFOGRAPHICS.find(d => d.id === 'sample-mortgage-flow')!);

test('every bundled sample and gallery template remains loadable', () => {
  for (const sample of [...SAMPLE_INFOGRAPHICS, ...TEMPLATES_DATA.map(t => t.data)]) {
    assert.doesNotThrow(() => parseInfographic(sample), sample.id);
  }
});

test('incomplete cards, duplicate IDs and broken references are rejected', () => {
  assert.throws(() => parseInfographic({ title: 'Only a title', cardType: 'flow' }));
  const missing = flow(); missing.cardType = 'scenario-area'; assert.throws(() => parseInfographic(missing));
  const duplicate = flow(); duplicate.flowConfig!.nodes[1].id = duplicate.flowConfig!.nodes[0].id; assert.throws(() => parseInfographic(duplicate));
  const edge = flow(); edge.flowConfig!.edges[0].to = 'missing'; assert.throws(() => parseInfographic(edge));
  const step = flow(); step.flowConfig!.steps![0].activeNodeIds = ['missing']; assert.throws(() => parseInfographic(step));
});

test('chart lengths, annotation references and nonfinite numbers are validated', () => {
  const chart = copy(SAMPLE_INFOGRAPHICS.find(d => d.cardType === 'scenario-area')!);
  const mismatch = copy(chart); mismatch.switcherConfig!.scenarios[0].chartData.series[0].data.pop(); assert.throws(() => parseInfographic(mismatch));
  const invalid = copy(chart); invalid.switcherConfig!.scenarios[0].chartData.series[0].data[0] = Infinity; assert.throws(() => parseInfographic(invalid));
  const reference = copy(chart); reference.switcherConfig!.scenarios[0].chartData.annotations = [{ pointIndex: 999, label: 'Invalid', explanation: 'Invalid' }]; assert.throws(() => parseInfographic(reference));
});

test('generated text and structure budgets reject content instead of silently clipping', () => {
  const long = flow(); long.title = 'x'.repeat(61); assert.throws(() => validateGeneratedInfographic(long));
  const noSteps = flow(); delete noSteps.flowConfig!.steps; assert.throws(() => validateGeneratedInfographic(noSteps));
  const noEdges = flow(); noEdges.flowConfig!.edges = []; assert.throws(() => validateGeneratedInfographic(noEdges));
  const noReason = flow(); noReason.flowConfig!.steps![0].why = ''; assert.throws(() => validateGeneratedInfographic(noReason));
});

test('signed, small and empty chart domains preserve useful scales', () => {
  const signed = chartDomain([-20, 10]); assert.ok(signed.min <= -20 && signed.max >= 10);
  const small = chartDomain([0.001, 0.002]); assert.ok(small.max < 0.01 && small.max >= 0.002);
  assert.deepEqual(chartDomain([0, 0]), { min: 0, max: 1 });
  assert.deepEqual(chartDomain([]), { min: 0, max: 1 });
  assert.ok(Number.isFinite(chartDomain([NaN, Infinity]).max));
});

test('allocation uses actual slots, preserves zeros, and reports exact sums', () => {
  const allocation = allocateSchedule(['A', 'B', 'C', 'D'], [1, 2, 3, 4], [0, 20, 30, 40], 2);
  assert.equal(allocation.count, 2); assert.equal(allocation.baselineTotal, 10); assert.equal(allocation.additionalTotal, 30);
  assert.equal(allocation.rows[0].additional, 0);
  assert.equal(allocateSchedule(['A'], [10], [20], 0).additionalTotal, 0);
  assert.equal(allocateSchedule(['A'], [10], [20], 99).count, 1);
});

test('computed chart milestones describe observations without invented domain outcomes', () => {
  const milestones = detectSeriesCharacteristics(['A', 'B', 'C'], [{ name: 'Value', color: '#fff', data: [2, 1, 3] }]);
  assert.match(milestones[2].explanation, /not necessarily a capacity limit/);
  assert.match(milestones[1].explanation, /No optimum is inferred/);
});

test('provider failures retain actionable categories without leaking upstream details', () => {
  assert.equal(generationFailure({ status: 429 }).code, 'PROVIDER_QUOTA');
  assert.equal(generationFailure({ status: 404 }).code, 'MODEL_UNAVAILABLE');
  assert.equal(generationFailure({ name: 'TimeoutError' }).status, 504);
  assert.equal(generationFailure(new InvalidGenerationError('secret')).code, 'INVALID_GENERATION');
  assert.ok(!generationFailure({ status: 403, message: 'secret-key-value' }).error.includes('secret-key-value'));
});

test('saved edits and prompts round trip; invalid saved cards are ignored; failures are reported', () => {
  const memory = new Map<string, string>();
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: (key: string) => memory.get(key) ?? null, setItem: (key: string, value: string) => memory.set(key, value), removeItem: (key: string) => memory.delete(key) } });
  try {
    const data = flow(); data.title = 'Saved title';
    assert.equal(persistInfographic(data), true); assert.equal(loadPersistedInfographic()?.title, 'Saved title');
    persistPrompt('A question'); assert.equal(loadPersistedPrompt(), 'A question');
    persistPrompt(''); assert.equal(loadPersistedPrompt(), '');
    assert.equal(persistEmptyWorkspace(), true); assert.equal(hasPersistedData(), true); assert.equal(loadPersistedInfographic(), null);
    memory.set(STORAGE_KEYS.CURRENT_INFOGRAPHIC, JSON.stringify({ id: 'bad', title: 'Bad', subtitle: '', cardType: 'flow' }));
    assert.equal(loadPersistedInfographic(), null);
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { setItem: () => { throw new Error('Storage full'); } } });
    assert.equal(persistInfographic(data), false);
  } finally {
    if (previous) Object.defineProperty(globalThis, 'localStorage', previous); else Reflect.deleteProperty(globalThis, 'localStorage');
  }
});


test('narrow desktop flows wrap into two readable columns without overlapping nodes', () => {
  const data = flow().flowConfig!;
  const result = computeFlowAutoLayout('linear', data.nodes, data.edges, { maxLinearColumns: 2 });
  assert.ok(new Set(result.nodes.map(n => n.x)).size <= 2);
  for (let i = 0; i < result.nodes.length; i++) for (let j = i + 1; j < result.nodes.length; j++) {
    const a = result.nodes[i], b = result.nodes[j];
    assert.ok(Math.abs(a.x - b.x) >= (a.width + b.width) / 2 || Math.abs(a.y - b.y) >= (a.height + b.height) / 2);
  }
});


test('wrapped retry loops leave through a clear side instead of crossing later rows', () => {
  const data = flow().flowConfig!;
  const layout = buildLayoutWithLoopRouting('linear', data.nodes, data.edges, 850);
  const retry = layout.edges.find(e => e.edge.verb === 'needs docs')!;
  const source = layout.nodes.find(n => n.node.id === retry.edge.from)!;
  assert.ok(retry.pathD.startsWith(`M ${source.x - source.width / 2} ${source.y}`));
  for (const node of layout.nodes) {
    const separatedX = Math.abs(retry.labelX - node.x) > retry.pillWidth / 2 + node.width / 2;
    const separatedY = Math.abs(retry.labelY - node.y) > 12 + node.height / 2;
    assert.ok(separatedX || separatedY);
  }
});
