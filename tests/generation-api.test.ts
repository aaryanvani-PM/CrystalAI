import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { withLesson, cacheScene } from '../src/utils/lesson.ts';
import type { Server } from 'node:http';
import { createApp } from '../server.ts';
import { SAMPLE_INFOGRAPHICS } from '../src/data/sampleInfographics.ts';

const candidate = () => {
  const data = structuredClone(SAMPLE_INFOGRAPHICS.find(d => d.id === 'sample-mortgage-flow')!);
  data.flowConfig!.nodes.forEach(n => { n.label = n.label.slice(0, 24); if (n.shortNote) n.shortNote = n.shortNote.slice(0, 32); });
  data.flowConfig!.steps!.forEach(s => { s.shortName = s.shortName.slice(0, 14); });
  data.explanation = { learningGoal: 'Understand the sequence', takeaway: 'Each step prepares the next.', assumptions: ['A simplified example.'] };
  data.basics = { term: 'Mortgage', meaning: 'A loan to buy a home, with the home used as security.', terms: [{ term: 'Interest', meaning: 'The charge for borrowing money.' }], miniExample: { before: 'An imagined buyer cannot pay the whole price.', change: 'A lender provides a loan secured by the home.', after: 'The buyer owns the home and repays the loan over time.' } };
  data.exploration = { title: 'See missing documents stop review', question: 'What changes when the application is incomplete?', assumptions: ['A schematic example, not an approval prediction.'], model: { kind: 'states', mode: 'comparison', controlLabel: 'Application documents', objects: [{ id: 'docs', label: 'Documents', icon: 'document' }, { id: 'lender', label: 'Lender review', icon: 'building' }], states: [
    { id: 'complete', label: 'Complete', caption: 'The lender can begin review.', objects: [{ id: 'docs', status: 'active', count: 1, note: 'Provided' }, { id: 'lender', status: 'active', count: 1, note: 'Review proceeds' }], connections: [{ from: 'docs', to: 'lender', label: 'supports review', active: true }] },
    { id: 'missing', label: 'Missing', caption: 'Review waits for the missing documents.', objects: [{ id: 'docs', status: 'inactive', count: 0, note: 'Missing' }, { id: 'lender', status: 'blocked', count: 1, note: 'Waiting' }], connections: [{ from: 'docs', to: 'lender', label: 'supports review', active: false }] },
  ] } };
  const child = (title: string) => ({ ...structuredClone(data), title });
  const views = { mechanism: child('Inside application review'), example: child('An illustrative application'), exceptions: child('When documents are missing') };
  return { ...data, views, lessonPlan: { mechanismQuestion: 'How do the checks determine approval?', exampleQuestion: 'Follow one illustrative application through closing.', exceptionsQuestion: 'What changes when documents are incomplete?' } };
};
async function withApi(options: Parameters<typeof createApp>[0], check: (url: string) => Promise<void>) {
  const storageDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'crystal-api-test-'));
  const app = createApp({ ...options, storageDirectory });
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
    assert.equal(body.cardType, 'flow'); assert.equal(body.generationInfo.origin, 'ai');
    assert.equal(body.generationInfo.numbers, 'illustrative'); assert.equal(body.originalPrompt, 'Explain a process');
    assert.deepEqual(body.lesson.scenes.map((scene: { id: string }) => scene.id), ['overview', 'mechanism', 'example', 'exceptions']);
    assert.equal(body.lesson.scenes[1].question, candidate().lessonPlan.mechanismQuestion);
    assert.ok(body.lesson.scenes.slice(1).every((scene: { content?: unknown }) => scene.content));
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
    assert.equal(response.status, 200); assert.deepEqual(await response.json(), result);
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

test('complete generation requires all four visuals in one response and fixes the audience', async () => {
  let calls = 0;
  await withApi({ hasApiKey: () => true, generate: (async (_model: string, contents: string, config: any) => {
    calls++;
    const schema = config.responseJsonSchema || config.responseSchema;
    assert.ok(schema.required.includes('views'));
    assert.deepEqual(schema.properties.views.required, ['mechanism', 'example', 'exceptions']);
    assert.match(contents, /ALL FOUR sections in this single response/);
    assert.ok(!contents.includes('Reader level: advanced'));
    const data = candidate();
    for (const view of [data, ...Object.values(data.views)]) {
      const { kind, ...parameters } = view.exploration!.model;
      (view.exploration as any).model = { kind, parameters: JSON.stringify(parameters) };
    }
    return { text: JSON.stringify(data) };
  }) as any }, async url => {
    const response = await post(url, { prompt: 'Explain how a mortgage works', audience: 'advanced' });
    assert.equal(response.status, 200);
    const data = await response.json();
    assert.equal(data.lesson.audience, 'beginner');
    assert.ok(data.lesson.scenes.slice(1).every((s: any) => s.content.exploration));
    assert.ok(data.lesson.scenes.slice(1).every((s: any) => s.content.exploration.model.states.length === 2 && !s.content.exploration.model.parameters));
    assert.equal(new Set([data.id, ...data.lesson.scenes.slice(1).map((s: any) => s.content.id)]).size, 4);
  });
  assert.equal(calls, 1);
});

test('partial bundles and prose-only fallback models never appear as successful lessons', async () => {
  for (const invalidate of [
    (data: any) => { delete data.views.exceptions; },
    (data: any) => { data.views.mechanism.exploration.model = { kind: 'scenarios', choiceLabel: 'Condition', options: [{ id: 'a', label: 'A', condition: 'A', mechanism: 'A', outcome: 'A', signal: 'steady' }, { id: 'b', label: 'B', condition: 'B', mechanism: 'B', outcome: 'B', signal: 'change' }] }; },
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
  await withApi({ hasApiKey: () => true, generate: (async () => ({ text: JSON.stringify(++calls === 1 ? data : { ...data, basics: { ...data.basics, visual }, exploration: { ...data.exploration, model: visual } }) })) as any }, async url => {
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
    const response = await post(url, { currentData: root, sceneId: 'example' });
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
    assert.ok(root.lesson.scenes.every((scene: { focusNodeIds: string[] }) => scene.focusNodeIds.length === 0));
    const deeper = await post(url, { currentData: root, sceneId: 'example' });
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

test('view refinement preserves identity; overview refinement refreshes all deeper visuals', async () => {
  const base = withLesson(candidate());
  const root = cacheScene(base, 'mechanism', { ...candidate(), id: `${base.id}:mechanism` });
  await withApi({ hasApiKey: () => true, generate: (async () => ({ text: JSON.stringify(candidate()) })) as any }, async url => {
    const response = await post(url, { currentData: root, sceneId: 'mechanism', editInstruction: 'Clarify the checks' });
    assert.equal(response.status, 200);
    assert.equal((await response.json()).id, `${base.id}:mechanism`);
    const overview = await post(url, { currentData: root, editInstruction: 'Change the mechanism' });
    assert.equal(overview.status, 200);
    assert.ok((await overview.json()).lesson.scenes.slice(1).every((scene: { content?: unknown }) => scene.content));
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
