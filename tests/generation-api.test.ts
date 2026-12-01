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
  return { ...data, lessonPlan: { mechanismQuestion: 'How do the checks determine approval?', exampleQuestion: 'Follow one illustrative application through closing.', exceptionsQuestion: 'What changes when documents are incomplete?' } };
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
    assert.ok(body.explanation.takeaway); assert.ok(body.id.startsWith('infographic-'));
  });
  assert.equal(calls, 2);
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
    assert.deepEqual(config.responseSchema.properties.cardType.enum, ['flow']);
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

test('invalid scene requests do not call the provider', async () => {
  let calls = 0;
  await withApi({ hasApiKey: () => true, generate: (async () => { calls++; }) as any }, async url => {
    for (const sceneId of ['overview', 'unknown', 4]) assert.equal((await post(url, { currentData: withLesson(candidate()), sceneId })).status, 400);
    assert.equal((await post(url, { currentData: candidate(), sceneId: 'mechanism' })).status, 400);
    assert.equal((await post(url, { currentData: withLesson(candidate()), sceneId: 'mechanism', editInstruction: 'Refine' })).status, 400);
  });
  assert.equal(calls, 0);
});

test('view refinement preserves its identity; overview refinement invalidates cached deeper views', async () => {
  const base = withLesson(candidate());
  const root = cacheScene(base, 'mechanism', { ...candidate(), id: `${base.id}:mechanism` });
  await withApi({ hasApiKey: () => true, generate: (async () => ({ text: JSON.stringify(candidate()) })) as any }, async url => {
    const response = await post(url, { currentData: root, sceneId: 'mechanism', editInstruction: 'Clarify the checks' });
    assert.equal(response.status, 200);
    assert.equal((await response.json()).id, `${base.id}:mechanism`);
    const overview = await post(url, { currentData: root, editInstruction: 'Change the mechanism' });
    assert.equal(overview.status, 200);
    assert.ok((await overview.json()).lesson.scenes.every((scene: { content?: unknown }) => !scene.content));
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
