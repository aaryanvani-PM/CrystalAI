import { withVisualizationPlan } from '../src/utils/visualizationPlan.ts';
import { POKER_EXAMPLE, SYSTEM_DESIGN_EXAMPLE } from '../src/data/interactiveExamples.ts';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { withLesson, cacheScene } from '../src/utils/lesson.ts';
import type { Server } from 'node:http';
import { createApp } from '../server.ts';
import { createAIProvider } from '../src/server/aiProvider.ts';
import { SAMPLE_INFOGRAPHICS } from '../src/data/sampleInfographics.ts';

const candidate = () => {
  const data = structuredClone(SAMPLE_INFOGRAPHICS.find(d => d.id === 'sample-mortgage-flow')!);
  data.cardType = 'interactive'; delete data.flowConfig;
  data.explanation = { learningGoal: 'Understand the sequence', takeaway: 'Each step prepares the next.', assumptions: ['A simplified example.'] };
  data.basics = { term: 'Mortgage', meaning: 'A loan to buy a home, with the home used as security.', terms: [{ term: 'Interest', meaning: 'The charge for borrowing money.' }], miniExample: { before: 'An imagined buyer cannot pay the whole price.', change: 'A lender provides a loan secured by the home.', after: 'The buyer owns the home and repays the loan over time.' } };
  data.exploration = { title: 'See missing documents stop review', question: 'What changes when the application is incomplete?', assumptions: ['A schematic example, not an approval prediction.'], example: { title: 'One home-loan application', context: 'An illustrative applicant supplies documents for a lender review.' }, model: { kind: 'states', mode: 'comparison', controlLabel: 'Application documents', objects: [{ id: 'docs', label: 'Documents', icon: 'document' }, { id: 'lender', label: 'Lender review', icon: 'building' }], states: [
    { id: 'complete', label: 'Complete', caption: 'The lender can begin review.', objects: [{ id: 'docs', status: 'active', count: 1, note: 'Provided' }, { id: 'lender', status: 'active', count: 1, note: 'Review proceeds' }], connections: [{ from: 'docs', to: 'lender', label: 'supports review', active: true }] },
    { id: 'missing', label: 'Missing', caption: 'Review waits for the missing documents.', objects: [{ id: 'docs', status: 'inactive', count: 0, note: 'Missing' }, { id: 'lender', status: 'blocked', count: 1, note: 'Waiting' }], connections: [{ from: 'docs', to: 'lender', label: 'supports review', active: false }] },
  ] } };
  data.teachingPlan = { interaction: 'discrete', goal: 'Understand review prerequisites.', learnerAction: 'Remove a document.', evidence: 'Review waits for the missing document.', transferQuestion: 'What else could delay review?' };
  data.supportingViews = [];
  return data;
};
async function withApi(options: Parameters<typeof createApp>[0], check: (url: string) => Promise<void>) {
  const storageDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'crystal-api-test-'));
  // User .env settings must never change test model counts or enable paid calls.
  const provider = createAIProvider({});
  provider.generate = async () => { throw new Error('Unexpected unmocked provider call in a test.'); };
  const app = createApp({ generationMode: 'legacy', provider, designConcept: async () => undefined, ...options, storageDirectory });
  const server: Server = await new Promise(resolve => { const running = app.listen(0, '127.0.0.1', () => resolve(running)); });
  try {
    const address = server.address();
    assert.ok(address && typeof address !== 'string');
    await check(`http://127.0.0.1:${address.port}`);
  } finally { await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve())); fs.rmSync(storageDirectory, { recursive: true }); }
}
const post = (url: string, body: unknown) => fetch(`${url}/api/infographic/generate`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

test('API rejects bad requests and reports missing configuration without provider calls', async () => {
  let calls = 0;
  await withApi({ hasApiKey: () => false, generate: (async () => { calls++; }) as any }, async url => {
    assert.equal((await post(url, { prompt: 99 })).status, 400);
    assert.equal((await post(url, { editInstruction: 'Change it' })).status, 400);
    const response = await post(url, { prompt: 'Explain a process' });
    assert.equal(response.status, 503); assert.equal((await response.json()).code, 'MISSING_API_KEY');
  });
  assert.equal(calls, 0);
});

test('API fails over from malformed output, validates a complete card, and attaches provenance', async () => {
  let calls = 0;
  await withApi({ hasApiKey: () => true, generate: (async () => ({ text: ++calls === 1 ? '{"title":"Incomplete"}' : JSON.stringify(candidate()) })) as any }, async url => {
    const response = await post(url, { prompt: 'Explain a process', audience: 'beginner' });
    assert.equal(response.status, 200);
    const body = await response.json();
    assert.equal(body.cardType, 'interactive'); assert.equal(body.generationInfo.origin, 'ai');
    assert.equal(body.generationInfo.numbers, 'illustrative'); assert.equal(body.originalPrompt, 'Explain a process');
    assert.equal(body.lesson, undefined); assert.equal(body.views, undefined);
    assert.ok(body.exploration.example.context);
    assert.ok(body.explanation.takeaway); assert.ok(body.id.startsWith('infographic-'));
    assert.equal(body.basics.term, 'Mortgage');
  });
  assert.equal(calls, 2);
});

test('a new overview cannot succeed without its basic meaning', async () => {
  const { basics: _basics, ...withoutBasics } = candidate();
  await withApi({ hasApiKey: () => true, generate: (async () => ({ text: JSON.stringify(withoutBasics) })) as any }, async url => {
    const response = await post(url, { prompt: 'What is a mortgage?' });
    assert.equal(response.status, 502); assert.equal((await response.json()).code, 'INVALID_GENERATION');
  });
});

test('older lessons can request only basics without sending cached views or changing them', async () => {
  const root = cacheScene(withLesson(candidate()), 'example', { ...candidate(), id: 'existing-example' });
  delete root.basics;
  const before = JSON.stringify(root);
  let calls = 0;
  await withApi({ hasApiKey: () => true, generate: (async (_model: string, prompt: string, config: any) => {
    calls++;
    assert.match(prompt, /zero|never heard|never|MEANS/);
    assert.match(prompt, /bill's exact changes need its text/);
    assert.ok(!prompt.includes('existing-example'));
    assert.equal(config.responseSchema.properties.flowConfig, undefined);
    return { text: JSON.stringify(candidate().basics) };
  }) as any }, async url => {
    const response = await fetch(`${url}/api/infographic/basics`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ currentData: root }) });
    assert.equal(response.status, 200); assert.deepEqual(await response.json(), candidate().basics);
  });
  assert.equal(calls, 1); assert.equal(JSON.stringify(root), before);
});

test('basics requests reject invalid documents and missing configuration before calling AI', async () => {
  let calls = 0;
  await withApi({ hasApiKey: () => false, generate: (async () => { calls++; }) as any }, async url => {
    const request = (currentData: unknown) => fetch(`${url}/api/infographic/basics`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ currentData }) });
    assert.equal((await request({ title: 'Incomplete' })).status, 400);
    assert.equal((await request(candidate())).status, 503);
  });
  assert.equal(calls, 0);
});

test('legacy interest lessons get a calculated exploration without rebuilding their flow', async () => {
  const data = candidate(); data.title = 'How compound interest grows'; data.originalPrompt = 'Compare simple and compound interest';
  const before = JSON.stringify(data);
  const result = { title: 'Change the rate and see growth', question: 'How does the rate change the final balance?', assumptions: ['Annual compounding and no additional deposits.'], model: { kind: 'compound-interest', principal: 1000, annualRate: 8, years: 30, currency: 'USD' } };
  let calls = 0;
  await withApi({ hasApiKey: () => true, generate: (async (_model: string, contents: string, config: any) => {
    calls++; assert.match(contents, /interactive exploration/); assert.ok(config.responseSchema.properties.model.anyOf.length >= 5);
    return { text: JSON.stringify(calls === 1 ? data.exploration : result) };
  }) as any }, async url => {
    const response = await fetch(`${url}/api/infographic/explore`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ currentData: data }) });
    assert.equal(response.status, 200); assert.deepEqual(await response.json(), withVisualizationPlan(result as any));
  });
  assert.equal(calls, 2); assert.equal(JSON.stringify(data), before);
});

test('exploration requests reject invalid input, missing keys and unusable model data', async () => {
  let calls = 0;
  await withApi({ hasApiKey: () => false, generate: (async () => { calls++; }) as any }, async url => {
    const request = (currentData: unknown) => fetch(`${url}/api/infographic/explore`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ currentData }) });
    assert.equal((await request({ title: 'Incomplete' })).status, 400);
    assert.equal((await request(candidate())).status, 503);
  });
  assert.equal(calls, 0);
  await withApi({ hasApiKey: () => true, generate: (async () => ({ text: '{"title":"Fake","model":{"kind":"execute-code"}}' })) as any }, async url => {
    const response = await fetch(`${url}/api/infographic/explore`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ currentData: candidate() }) });
    assert.equal(response.status, 502); assert.equal((await response.json()).code, 'INVALID_GENERATION');
  });
});

test('new visual lessons must include an interactive experiment', async () => {
  const { exploration: _exploration, ...data } = candidate();
  await withApi({ hasApiKey: () => true, generate: (async () => ({ text: JSON.stringify(data) })) as any }, async url => {
    assert.equal((await post(url, { prompt: 'Explain a concept' })).status, 502);
  });
});

test('generation plans a focused visual and permits bounded complementary views', async () => {
  let calls = 0;
  await withApi({ hasApiKey: () => true, generate: (async (_model: string, contents: string, config: any) => {
    calls++;
    const schema = config.responseJsonSchema || config.responseSchema;
    assert.equal(schema.properties.views, undefined);
    assert.equal(schema.properties.lessonPlan, undefined);
    assert.ok(schema.properties.exploration.properties.example);
    assert.match(contents, /complementary supportingViews/);
    assert.ok(schema.properties.teachingPlan);
    assert.equal(schema.properties.supportingViews.maxItems, undefined); // Compact transport strips array bounds; runtime still enforces them.
    assert.match(contents, /same accessible level for everyone/);
    assert.ok(!contents.includes('Reader level: advanced'));
    const data = candidate();
    const { kind, ...parameters } = data.exploration!.model;
    (data.exploration as any).model = { kind, parameters: JSON.stringify(parameters) };
    return { text: JSON.stringify(data) };
  }) as any }, async url => {
    const response = await post(url, { prompt: 'Explain how a mortgage works', audience: 'advanced' });
    assert.equal(response.status, 200);
    const data = await response.json();
    assert.equal(data.lesson, undefined); assert.equal(data.views, undefined);
    assert.equal(data.exploration.model.states.length, 2);
    assert.equal(data.exploration.model.parameters, undefined);
    assert.equal(data.exploration.example.title, 'One home-loan application');
  });
  assert.equal(calls, 1);
});

test('duplicate teaching sections, missing examples and prose-only fallbacks are rejected', async () => {
  for (const invalidate of [
    (data: any) => { data.views = { mechanism: structuredClone(data) }; },
    (data: any) => { delete data.exploration.example; },
    (data: any) => { data.exploration.model = { kind: 'scenarios', choiceLabel: 'Condition', options: [{ id: 'a', label: 'A', condition: 'A', mechanism: 'A', outcome: 'A', signal: 'steady' }, { id: 'b', label: 'B', condition: 'B', mechanism: 'B', outcome: 'B', signal: 'change' }] }; },
  ]) {
    const data = candidate(); invalidate(data);
    await withApi({ hasApiKey: () => true, generate: (async () => ({ text: JSON.stringify(data) })) as any }, async url => {
      assert.equal((await post(url, { prompt: 'Show a visual explanation' })).status, 502);
    });
  }
});

test('a saved electoral-boundary introduction upgrades to visual data without regenerating its diagram', async () => {
  const data = candidate(); data.basics!.term = 'Constituency boundary redrawing';
  const visual = { kind: 'representation', districts: [{ name: 'Alpha', population: 10000 }, { name: 'Beta', population: 50000 }] };
  let calls = 0;
  await withApi({ hasApiKey: () => true, generate: (async (_model: string, prompt: string) => {
    calls++; assert.match(prompt, /visual with kind representation is REQUIRED/);
    return { text: JSON.stringify(calls === 1 ? data.basics : { ...data.basics, visual }) };
  }) as any }, async url => {
    const response = await fetch(`${url}/api/infographic/basics`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ currentData: data }) });
    assert.equal(response.status, 200); assert.deepEqual((await response.json()).visual, visual);
  });
  assert.equal(calls, 2);
});

test('new electoral-boundary overviews require a population visual and retain its structured counts', async () => {
  const data = candidate(); data.basics!.term = 'Delimitation';
  const visual = { kind: 'representation', districts: [{ name: 'Alpha', population: 10000 }, { name: 'Beta', population: 50000 }] };
  let calls = 0;
  await withApi({ hasApiKey: () => true, generate: (async () => ({ text: JSON.stringify(++calls === 1 ? data : { ...data, teachingPlan: { ...data.teachingPlan, interaction: 'calculated' }, basics: { ...data.basics, visual }, exploration: { ...data.exploration, model: visual } }) })) as any }, async url => {
    const response = await post(url, { prompt: 'Explain electoral delimitation' });
    assert.equal(response.status, 200); assert.deepEqual((await response.json()).basics.visual, visual);
  });
  assert.equal(calls, 2);
});

test('basics requests fall back from invalid definitions and report quota errors', async () => {
  let calls = 0;
  await withApi({ hasApiKey: () => true, generate: (async () => ({ text: JSON.stringify(++calls === 1 ? { term: 'Incomplete' } : candidate().basics) })) as any }, async url => {
    const response = await fetch(`${url}/api/infographic/basics`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ currentData: candidate() }) });
    assert.equal(response.status, 200); assert.equal((await response.json()).term, 'Mortgage');
  });
  assert.equal(calls, 2);
  await withApi({ hasApiKey: () => true, generate: (async () => { throw { status: 429 }; }) as any }, async url => {
    const response = await fetch(`${url}/api/infographic/basics`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ currentData: candidate() }) });
    assert.equal(response.status, 429); assert.equal((await response.json()).code, 'PROVIDER_QUOTA');
  });
});

test('API rejects all incomplete candidates rather than displaying a success-shaped fallback', async () => {
  await withApi({ hasApiKey: () => true, generate: (async () => ({ text: '{"title":"Incomplete","cardType":"flow"}' })) as any }, async url => {
    const response = await post(url, { prompt: 'Explain a process' });
    assert.equal(response.status, 502); assert.equal((await response.json()).code, 'INVALID_GENERATION');
  });
});

test('API distinguishes upstream quota and timeout failures', async () => {
  for (const [error, code] of [[{ status: 429 }, 'PROVIDER_QUOTA'], [{ name: 'TimeoutError' }, 'PROVIDER_TIMEOUT']] as const) {
    await withApi({ hasApiKey: () => true, generate: (async () => { throw error; }) as any }, async url => {
      const response = await post(url, { prompt: 'Explain a process' });
      assert.equal((await response.json()).code, code);
    });
  }
});

test('budget repair only changes identified fields and cannot write arbitrary paths', async () => {
  let calls = 0;
  const data = candidate(); data.title = 'A'.repeat(70);
  await withApi({ hasApiKey: () => true, generate: (async () => ({ text: JSON.stringify(++calls === 1 ? data : { repairs: [{ path: 'title', value: 'A concise title' }, { path: 'subtitle', value: 'Unrequested change' }, { path: '__proto__.polluted', value: 'yes' }] }) })) as any }, async url => {
    const response = await post(url, { prompt: 'Explain a process' });
    assert.equal(response.status, 200);
    const body = await response.json(); assert.equal(body.title, 'A concise title'); assert.equal(body.subtitle, data.subtitle);
    assert.equal(({} as any).polluted, undefined);
  });
  assert.equal(calls, 2);
});


test('a deeper view uses the overview context and returns a standalone visual', async () => {
  const root = withLesson(candidate());
  const before = JSON.stringify(root);
  let prompt = '';
  await withApi({ hasApiKey: () => true, generate: (async (_model: string, contents: string, config: any) => {
    prompt = contents;
    assert.equal(config.responseSchema.properties.lessonPlan, undefined);
    assert.equal(config.responseSchema.properties.pipelineConfig, undefined);
    assert.deepEqual(config.responseSchema.properties.cardType.enum, ['interactive', 'flow']);
    assert.ok(!config.responseSchema.required.includes('flowConfig'));
    return { text: JSON.stringify(candidate()) };
  }) as any }, async url => {
    const response = await post(url, { currentData: withLesson(root), sceneId: 'example' });
    assert.equal(response.status, 200);
    const child = await response.json();
    assert.equal(child.id, `${root.id}:example`);
    assert.equal(child.lesson, undefined);
    assert.match(prompt, /ONE concrete/);
    assert.match(prompt, /OVERVIEW:/);
    assert.equal(JSON.stringify(root), before);
  });
});

test('overview and deeper-view generation can succeed with no workflow or diagram nodes', async () => {
  const data = candidate(); data.cardType = 'interactive'; delete data.flowConfig;
  await withApi({ hasApiKey: () => true, generate: (async (_model: string, contents: string) => {
    assert.match(contents, /interactive/);
    return { text: JSON.stringify(data) };
  }) as any }, async url => {
    const response = await post(url, { prompt: 'Teach this with an interactive experiment' });
    assert.equal(response.status, 200);
    const root = await response.json(); assert.equal(root.cardType, 'interactive'); assert.equal(root.flowConfig, undefined);
    assert.equal(root.lesson, undefined);
    const deeper = await post(url, { currentData: withLesson(root), sceneId: 'example' });
    assert.equal(deeper.status, 200); assert.equal((await deeper.json()).flowConfig, undefined);
  });
});

test('invalid scene requests do not call the provider', async () => {
  let calls = 0;
  await withApi({ hasApiKey: () => true, generate: (async () => { calls++; }) as any }, async url => {
    for (const sceneId of ['overview', 'unknown', 4]) assert.equal((await post(url, { currentData: withLesson(candidate()), sceneId })).status, 400);
    assert.equal((await post(url, { currentData: candidate(), sceneId: 'mechanism' })).status, 400);
    assert.equal((await post(url, { currentData: withLesson(candidate()), sceneId: 'mechanism', editInstruction: 'Refine' })).status, 400);
  });
  assert.equal(calls, 0);
});

test('legacy view refinement preserves identity; main refinement creates one explanation', async () => {
  const base = withLesson(candidate());
  const root = cacheScene(base, 'mechanism', { ...candidate(), id: `${base.id}:mechanism` });
  await withApi({ hasApiKey: () => true, generate: (async () => ({ text: JSON.stringify(candidate()) })) as any }, async url => {
    const response = await post(url, { currentData: root, sceneId: 'mechanism', editInstruction: 'Clarify the checks' });
    assert.equal(response.status, 200);
    assert.equal((await response.json()).id, `${base.id}:mechanism`);
    const overview = await post(url, { currentData: root, editInstruction: 'Change the mechanism' });
    assert.equal(overview.status, 200);
    assert.equal((await overview.json()).lesson, undefined);
  });
});

test('share snapshots retain all four views and generated visual content', async () => {
  const base = withLesson(candidate());
  const root = cacheScene(base, 'example', { ...candidate(), id: `${base.id}:example`, title: 'A concrete case' });
  await withApi({}, async url => {
    const response = await fetch(`${url}/api/share`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ data: root }) });
    assert.equal(response.status, 200);
    const { shareId } = await response.json();
    const snapshot = await (await fetch(`${url}/api/share/${shareId}`)).json();
    assert.equal(snapshot.lesson.scenes.length, 4);
    assert.equal(snapshot.lesson.scenes[2].content.title, 'A concrete case');
  });
});


test('poker generation plans the lesson, decodes data, and persists a validated toolkit plan', async () => {
  await withApi({ hasApiKey: () => true, generate: (async (_model: string, contents: string, config: any) => {
    assert.match(contents, /CONCEPT PLANNING/);
    assert.match(contents, /requires the poker-decision model/);
    assert.ok(config.responseJsonSchema.properties.exploration.properties.model.properties.kind.enum.includes('poker-decision'));
    const data = { ...structuredClone(POKER_EXAMPLE), teachingPlan: { ...candidate().teachingPlan!, interaction: 'decision' as const }, supportingViews: [] };
    const { kind, ...parameters } = data.exploration!.model;
    (data.exploration as any).model = { kind, parameters: JSON.stringify(parameters) };
    return { text: JSON.stringify(data) };
  }) as any }, async url => {
    const response = await post(url, { prompt: 'Explain poker pot odds' });
    assert.equal(response.status, 200);
    const body = await response.json();
    assert.equal(body.exploration.model.kind, 'poker-decision');
    assert.equal(body.exploration.plan.representation, 'poker-decision');
    assert.equal(body.exploration.plan.evaluation, 'calculated');
    assert.equal(body.exploration.model.parameters, undefined);
    assert.ok(body.exploration.plan.observations.includes('Expected value'));
  });
});

test('poker generation rejects executable parameters and impossible stacks', async () => {
  for (const change of [ { riverBet: 940 }, { winProbability: Infinity }, { code: 'alert(1)' } ]) {
    const data = structuredClone(POKER_EXAMPLE);
    Object.assign(data.exploration!.model, change);
    await withApi({ hasApiKey: () => true, generate: (async () => ({ text: JSON.stringify(data) })) as any }, async url => {
      assert.equal((await post(url, { prompt: 'Explain poker' })).status, 502);
    });
  }
});


test('system-design generation can select the same queue toolkit used for other flow concepts', async () => {
  await withApi({ hasApiKey: () => true, generate: (async (_model: string, contents: string, config: any) => {
    assert.match(contents, /resource contention or backlogs use queue/);
    assert.ok(config.responseJsonSchema.properties.exploration.properties.model.properties.kind.enum.includes('queue'));
    return { text: JSON.stringify({ ...SYSTEM_DESIGN_EXAMPLE, teachingPlan: { ...candidate().teachingPlan, interaction: 'continuous' }, supportingViews: [] }) };
  }) as any }, async url => {
    const response = await post(url, { prompt: 'Explain system design queues and scaling' });
    assert.equal(response.status, 200);
    const body = await response.json();
    assert.equal(body.exploration.model.kind, 'queue'); assert.equal(body.exploration.plan.representation, 'queue');
  });
});

test('all curated templates share and reload their reviewed sources and model plans without an AI key', async () => {
  const { CONCEPT_TEMPLATES } = await import('../src/data/conceptTemplates.ts');
  let calls = 0;
  await withApi({ hasApiKey: () => false, generate: (async () => { calls++; throw new Error('Unexpected generation'); }) as any }, async url => {
    for (const template of CONCEPT_TEMPLATES) {
      const shared = await fetch(`${url}/api/share`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ data: template.data }) });
      assert.equal(shared.status, 200, template.slug);
      const { shareId } = await shared.json();
      const loaded = await fetch(`${url}/api/share/${shareId}`);
      assert.equal(loaded.status, 200);
      const data = await loaded.json();
      assert.deepEqual(data.references, template.data.references); assert.equal(data.reviewedOn, template.data.reviewedOn);
      assert.deepEqual(data.exploration, template.data.exploration);
    }
  });
  assert.equal(calls, 0);
});

test('continuous generation repairs only the invalid exploration and preserves complementary content', async () => {
  const { crank, wave } = await import('./fixtures/simulationModels.ts');
  const data = candidate();
  data.teachingPlan!.interaction = 'continuous';
  const wrap = (model: any) => ({ title: 'Inspect linked motion', question: 'How do the parts stay connected?', assumptions: ['Idealized geometry.'], example: { title: 'A rigid linkage', context: 'Move the same connected parts.' }, model });
  data.exploration = wrap(structuredClone(crank));
  (data.exploration.model as typeof crank).values.find(v => v.id === 'displacement')!.args = ['angle', 30, 120];
  data.supportingViews = [{ id: 'comparison', title: 'A different oscillation', purpose: 'comparison', why: 'Compare a sinusoidal displacement.', exploration: wrap(wave) }];
  let calls = 0;
  await withApi({ hasApiKey: () => true, generate: (async (_model: string, contents: string, config: any) => {
    calls++;
    if (calls === 1) {
      const schema = config.responseJsonSchema;
      assert.equal(Object.keys(schema.properties)[0], 'teachingPlan');
      return { text: JSON.stringify(data) };
    }
    assert.match(contents, /VALIDATION REPAIR/);
    assert.ok(!contents.includes('A different oscillation'));
    assert.ok(config.responseSchema.properties.repairs);
    return { text: JSON.stringify({ repairs: [{ index: -1, exploration: wrap(crank) }] }) };
  }) as any }, async url => {
    const response = await post(url, { prompt: 'How does a reciprocating mechanism work?' });
    assert.equal(response.status, 200);
    const body = await response.json();
    assert.equal(body.exploration.model.kind, 'simulation');
    assert.equal(body.supportingViews[0].title, 'A different oscillation');
    assert.equal(body.supportingViews[0].exploration.plan.representation, 'simulation');
    const shared = await fetch(`${url}/api/share`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ data: body }) });
    assert.equal(shared.status, 200);
  });
  assert.equal(calls, 2);
});

test('fresh generation plans first and restricts drawing to the selected cross-topic capabilities', async () => {
  const { designConcept } = await import('../src/server/conceptDesign.ts');
  const { crank, wave } = await import('./fixtures/simulationModels.ts');
  const design = { interaction: 'continuous', primaryKind: 'simulation', goal: 'Understand linked motion.', learnerAction: 'Scrub the angle.', evidence: 'The rod stays the same length.', transferQuestion: 'Could the linkage pump water?', relationships: ['Rotation moves a slider.', 'A rigid rod keeps its length.'], supporting: [{ kind: 'simulation', purpose: 'comparison', question: 'How does a sinusoid differ?' }] };
  const wrap = (model: any) => ({ title: 'Compare motion', question: 'How do positions change?', assumptions: ['Ideal geometry.'], example: { title: 'A linkage', context: 'Rotate the same connected parts.' }, model });
  let calls = 0;
  await withApi({ designConcept, hasApiKey: () => true, generate: (async (_model: string, contents: string, config: any) => {
    calls++;
    if (calls === 1) { assert.ok(config.responseSchema.properties.primaryKind); assert.match(contents, /full scope/); return { text: JSON.stringify(design) }; }
    assert.match(contents, /APPROVED CONCEPT DESIGN/);
    const data = candidate(); data.exploration = wrap(crank);
    data.supportingViews = [{ id: 'comparison', purpose: 'comparison', title: 'Compare oscillation', why: 'The two movements differ.', exploration: wrap(wave) }];
    return { text: JSON.stringify(data) };
  }) as any }, async url => {
    const response = await post(url, { prompt: 'How does a reciprocating mechanism work?' });
    assert.equal(response.status, 200);
    const result = await response.json();
    assert.equal(result.teachingPlan.interaction, 'continuous');
    assert.equal(result.teachingPlan.goal, design.goal);
    assert.equal(result.supportingViews.length, 1);
  });
  assert.equal(calls, 2);
});

test('planning errors stop generation and a plan cannot be silently downgraded to fixed pictures', async () => {
  const { designConcept } = await import('../src/server/conceptDesign.ts');
  for (const malformed of [true, false]) {
    let calls = 0;
    await withApi({ designConcept, hasApiKey: () => true, generate: (async () => {
      calls++;
      if (calls === 1) return { text: JSON.stringify(malformed ? { primaryKind: 'execute-code' } : { interaction: 'continuous', primaryKind: 'simulation', goal: 'Motion.', learnerAction: 'Scrub.', evidence: 'Moves.', transferQuestion: 'Why?', relationships: ['Connected motion.'], supporting: [] }) };
      return { text: JSON.stringify(candidate()) };
    }) as any }, async url => { assert.equal((await post(url, { prompt: 'Explain movement.' })).status, 502); });
    assert.equal(calls, malformed ? 1 : 3); // One plan, then the two configured renderer attempts.
  }
});

test('one repair request fixes invalid primary and supporting views together', async () => {
  const { crank, wave } = await import('./fixtures/simulationModels.ts');
  const wrap = (model: any) => ({ title: 'Inspect motion', question: 'What moves and what remains fixed?', assumptions: ['Idealized geometry.'], example: { title: 'A connected mechanism', context: 'Follow its positions through a cycle.' }, model });
  const data = candidate(); data.teachingPlan!.interaction = 'continuous';
  const invalidCrank = structuredClone(crank); invalidCrank.values.find(v => v.id === 'displacement')!.args = ['angle', 30, 120];
  const invalidWave = structuredClone(wave); invalidWave.constraints = [{ kind: 'equal', args: ['amplitude', 50], expected: 0, tolerance: 0.01 }];
  data.exploration = wrap(invalidCrank);
  data.supportingViews = [{ id: 'other', title: 'Another motion', purpose: 'comparison', why: 'Compare the two relationships.', exploration: wrap(invalidWave) }];
  let calls = 0;
  await withApi({ hasApiKey: () => true, generate: (async (_model: string, contents: string, config: any) => {
    calls++;
    if (calls === 1) return { text: JSON.stringify(data) };
    assert.equal(config.responseSchema.properties.repairs.minItems, '2');
    assert.match(contents, /Correct EVERY/);
    return { text: JSON.stringify({ repairs: [{ index: 0, exploration: wrap(wave) }, { index: -1, exploration: wrap(crank) }] }) };
  }) as any }, async url => {
    const response = await post(url, { prompt: 'How does a boat engine work?' });
    assert.equal(response.status, 200);
    const result = await response.json(); assert.equal(result.supportingViews.length, 1); assert.equal(result.exploration.model.kind, 'simulation');
  });
  assert.equal(calls, 2);
});

test('the planned illustrated vocabulary is enforced in complementary views and repaired without redrawing the valid mechanism', async () => {
  const { designConcept } = await import('../src/server/conceptDesign.ts');
  const { crank } = await import('./fixtures/simulationModels.ts');
  const part = (id: string, asset: string, x: number, y: number, size: number) => ({ id, type: 'object', object: asset, x, y, width: size, height: size });
  const model = { ...crank, values: [], constraints: [], marks: [part('mechanism', 'slider-crank', 120, 90, 180), part('rotor', 'rotor', 420, 150, 80), { id: 'shaft', type: 'connector', fromId: 'mechanism', fromPort: 'drive', toId: 'rotor' }], bindings: [{ markId: 'mechanism', property: 'phase', value: 'angle' }, { markId: 'rotor', property: 'phase', value: 'angle' }], readouts: [], plot: undefined };
  const wrap = (m: any) => ({ title: 'Connected parts', question: 'What changes when the angle changes?', assumptions: ['Schematic movement.'], example: { title: 'One mechanism', context: 'Follow the same connected parts.' }, model: m });
  const boat = part('boat', 'boat', 100, 100, 180), rotor = part('propeller', 'rotor', 400, 200, 80);
  const context = { kind: 'illustration', width: 600, height: 380, controlLabel: 'Condition', states: [{ id: 'off', label: 'Off', caption: 'The parts are at rest.', marks: [boat, rotor, { id: 'shaft', type: 'connector', fromId: 'boat', toId: 'propeller' }] }, { id: 'on', label: 'On', caption: 'The propeller has turned.', marks: [boat, { ...rotor, phase: 50 }, { id: 'shaft', type: 'connector', fromId: 'boat', toId: 'propeller' }] }] };
  const bad = structuredClone(context); bad.states.forEach(state => { const mark: any = state.marks[0]; delete mark.object; mark.type = 'rect'; });
  const design = { interaction: 'continuous', primaryKind: 'simulation', primaryObjects: ['slider-crank', 'rotor'], goal: 'Follow linked motion.', learnerAction: 'Use the angle slider.', evidence: 'Connected parts move together.', transferQuestion: 'What if a shaft disconnected?', relationships: ['Rotation drives the attached object.'], supporting: [{ kind: 'illustration', purpose: 'context', question: 'Where are the parts?', objects: ['boat', 'rotor'], layout: 'Boat faces right; rotor sits aft on the left.' }] };
  let calls = 0;
  await withApi({ designConcept, hasApiKey: () => true, generate: (async (_model: string, contents: string) => {
    calls++;
    if (calls === 1) return { text: JSON.stringify(design) };
    if (calls === 2) return { text: JSON.stringify({ ...candidate(), exploration: wrap(model), supportingViews: [{ id: 'context', title: 'Where the parts sit', purpose: 'context', why: 'See the surrounding object.', exploration: wrap(bad) }] }) };
    assert.match(contents, /Use the planned illustrated object boat/);
    assert.match(contents, /"requiredObjects":\["boat","rotor"\]/);
    assert.match(contents, /Boat faces right; rotor sits aft on the left/);
    assert.ok(!contents.includes('"id":"mechanism"'));
    return { text: JSON.stringify({ repairs: [{ index: 0, exploration: wrap(context) }] }) };
  }) as any }, async url => {
    const response = await post(url, { prompt: 'How do the connected moving parts work?' });
    assert.equal(response.status, 200);
    const result = await response.json();
    assert.equal(result.supportingViews[0].exploration.model.states[0].marks[0].object, 'boat');
    assert.equal(result.exploration.model.marks[0].object, 'slider-crank');
  });
  assert.equal(calls, 3);
});
