import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GENERATION_BUDGET, requestTimeout } from '../src/utils/generationBudget.ts';
import { postJsonWithRetry } from '../src/utils/api.ts';

test('browser waits beyond the combined bounded planning and rendering window', () => {
  assert.equal(requestTimeout('/api/infographic/generate'), 130000);
  assert.equal(requestTimeout('/api/infographic/generate?x=1'), 130000);
  assert.equal(requestTimeout('/api/infographic/basics'), 60000);
  assert.ok(GENERATION_BUDGET.planning + GENERATION_BUDGET.singleModel < GENERATION_BUDGET.total);
  assert.ok(GENERATION_BUDGET.total < GENERATION_BUDGET.client);
});

test('an explicit provider timeout does not automatically spend on a second full generation', async () => {
  const original = globalThis.fetch; let calls = 0;
  globalThis.fetch = (async () => { calls++; return new Response(JSON.stringify({ code: 'PROVIDER_TIMEOUT', error: 'Generation timed out.' }), { status: 504, headers: { 'Content-Type': 'application/json' } }); }) as typeof fetch;
  try { await assert.rejects(postJsonWithRetry('/api/infographic/generate', { prompt: 'How does a boat engine work?' }), /Generation timed out/); assert.equal(calls, 1); }
  finally { globalThis.fetch = original; }
});
