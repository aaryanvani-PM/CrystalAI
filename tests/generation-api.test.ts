import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Server } from 'node:http';
import { createApp } from '../server.ts';
import { SAMPLE_INFOGRAPHICS } from '../src/data/sampleInfographics.ts';

const candidate = () => {
  const data = structuredClone(SAMPLE_INFOGRAPHICS.find(d => d.id === 'sample-mortgage-flow')!);
  data.flowConfig!.nodes.forEach(n => { n.label = n.label.slice(0, 24); if (n.shortNote) n.shortNote = n.shortNote.slice(0, 32); });
  data.flowConfig!.steps!.forEach(s => { s.shortName = s.shortName.slice(0, 14); });
  data.explanation = { learningGoal: 'Understand the sequence', takeaway: 'Each step prepares the next.', assumptions: ['A simplified example.'] };
  return data;
};
async function withApi(options: Parameters<typeof createApp>[0], check: (url: string) => Promise<void>) {
  const app = createApp(options);
  const server: Server = await new Promise(resolve => { const running = app.listen(0, '127.0.0.1', () => resolve(running)); });
  try {
    const address = server.address();
    assert.ok(address && typeof address !== 'string');
    await check(`http://127.0.0.1:${address.port}`);
  } finally { await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve())); }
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
