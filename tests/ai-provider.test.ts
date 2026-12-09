import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createAIProvider, restoreOptionalFields, strictOutputSchema } from '../src/server/aiProvider.ts';
import { generationFailure, InvalidGenerationError, ProviderConfigurationError } from '../src/utils/generationErrors.ts';
import { EXPLORATION_RESPONSE_SCHEMA } from '../src/server/explorationSchema.ts';
import { SAMPLE_INFOGRAPHICS } from '../src/data/sampleInfographics.ts';
import { createApp } from '../server.ts';
import { postJsonWithRetry } from '../src/utils/api.ts';

const schema = { type: 'OBJECT', properties: { label: { type: 'STRING' }, note: { type: 'STRING' }, rows: { type: 'ARRAY', minItems: '1', items: { type: 'OBJECT', properties: { x: { type: 'NUMBER' }, annotation: { type: 'STRING' } }, required: ['x'] } } }, required: ['label', 'rows'] };
const response = (content: unknown, finish_reason = 'stop', extra = {}) => new Response(JSON.stringify({ choices: [{ finish_reason, message: { content: typeof content === 'string' ? content : JSON.stringify(content), ...extra } }] }), { status: 200 });

test('provider configuration preserves Gemini, isolates keys, and requires explicit gateway models', () => {
  const legacy = createAIProvider({ GEMINI_API_KEY: 'gemini-test', GEMINI_MODELS: 'first, second' });
  assert.equal(legacy.id, 'gemini'); assert.deepEqual(legacy.models, ['first', 'second']); assert.ok(legacy.hasApiKey());
  const openai = createAIProvider({ AI_PROVIDER: 'openai', GEMINI_API_KEY: 'not-an-openai-key' });
  assert.equal(openai.hasApiKey(), false); assert.deepEqual(openai.models, ['gpt-6-luna']);
  assert.equal(openai.modelTransport, 'object'); assert.equal(legacy.modelTransport, 'json-string');
  assert.equal(createAIProvider({ AI_PROVIDER: 'openai', AI_OUTPUT_MODE: 'json_object' }).modelTransport, 'json-string');
  assert.ok(createAIProvider({ AI_PROVIDER: 'unknown' }).configurationError);
  assert.ok(createAIProvider({ AI_PROVIDER: 'openrouter', OPENROUTER_API_KEY: 'test' }).configurationError);
  assert.ok(createAIProvider({ AI_PROVIDER: 'groq', AI_MODELS: 'chosen', AI_OUTPUT_MODE: 'invalid' }).configurationError);
  assert.ok(createAIProvider({ AI_MAX_OUTPUT_TOKENS: '0' }).configurationError);
  assert.equal(createAIProvider({ OPENAI_API_KEY: 'MY_OPENAI_API_KEY', AI_PROVIDER: 'openai' }).hasApiKey(), false);
});

test('strict schemas translate nested optional fields, array constraints, and model unions reversibly', () => {
  const original = JSON.stringify(schema);
  const strict = strictOutputSchema(schema);
  assert.equal(strict.type, 'object'); assert.equal(strict.additionalProperties, false);
  assert.deepEqual(strict.required, ['label', 'note', 'rows']);
  assert.deepEqual(strict.properties.note.anyOf[1], { type: 'null' });
  assert.equal(strict.properties.rows.minItems, 1);
  assert.equal(strict.properties.rows.items.additionalProperties, false);
  assert.equal(JSON.stringify(schema), original);
  assert.deepEqual(restoreOptionalFields({ label: 'A', note: null, rows: [{ x: 0, annotation: null }] }, schema), { label: 'A', rows: [{ x: 0 }] });
  // Required null and unexpected properties still reach the app validator; do not hide bad data.
  assert.deepEqual(restoreOptionalFields({ label: null, extra: null }, schema), { label: null, extra: null });
  const exploration = { model: { kind: 'interface', lab: 'api', endpoint: null, inputLabel: null, parameter: null, examples: [] } };
  assert.deepEqual(restoreOptionalFields(exploration, EXPLORATION_RESPONSE_SCHEMA).model, { kind: 'interface', lab: 'api', examples: [] });
  assert.doesNotThrow(() => strictOutputSchema(EXPLORATION_RESPONSE_SCHEMA));
  const illustrated = { model: { kind: 'illustration', states: [{ marks: [{ id: 'dot', type: 'circle', cx: 10, cy: 20, r: 5, fill: '#fff', stroke: null, strokeWidth: null, opacity: null }] }] } };
  const restored = restoreOptionalFields(illustrated, EXPLORATION_RESPONSE_SCHEMA);
  assert.deepEqual(restored.model.states[0].marks[0], { id: 'dot', type: 'circle', cx: 10, cy: 20, r: 5, fill: '#fff' });
  const shapes = strictOutputSchema(EXPLORATION_RESPONSE_SCHEMA).properties.model.anyOf.find((branch: any) => branch.properties.kind.enum.includes('illustration')).properties.states.items.properties.marks.items.anyOf;
  assert.equal(shapes.length, 8);
  assert.equal(shapes.find((s: any) => s.properties.type.enum[0] === 'circle').properties.d, undefined);
  assert.equal(strictOutputSchema(EXPLORATION_RESPONSE_SCHEMA).properties.example.properties.context.maxLength, 160);
});

test('OpenAI transport sends the schema, bounded output and server-side credentials', async () => {
  let calls = 0;
  const provider = createAIProvider({ AI_PROVIDER: 'openai', OPENAI_API_KEY: 'private-test-key', AI_MAX_OUTPUT_TOKENS: '4096' }, { fetch: (async (url, init) => {
    calls++;
    assert.equal(url, 'https://api.openai.com/v1/chat/completions');
    assert.equal((init!.headers as any).Authorization, 'Bearer private-test-key');
    assert.equal(init!.redirect, 'error'); assert.ok(init!.signal);
    const body = JSON.parse(init!.body as string);
    assert.equal(body.model, 'gpt-6-luna'); assert.equal(body.max_completion_tokens, 4096);
    assert.equal(body.reasoning_effort, 'low'); assert.equal(body.max_tokens, undefined);
    assert.equal(body.response_format.json_schema.strict, true);
    assert.equal(body.response_format.json_schema.schema.additionalProperties, false);
    assert.equal(body.messages[1].content, 'Why do tides happen?');
    assert.ok(!JSON.stringify(body).includes('private-test-key'));
    return response({ label: 'Tides', note: null, rows: [{ x: 1, annotation: null }] });
  }) as typeof fetch });
  const result = await provider.generate(provider.models[0], 'Why do tides happen?', { systemInstruction: 'Teach visually.', responseSchema: schema }, 0);
  assert.deepEqual(JSON.parse(result.text!), { label: 'Tides', rows: [{ x: 1 }] }); assert.equal(calls, 1);
});

test('compatible transports use their own endpoint, key, model and structured-output mode', async () => {
  const cases = [
    ['deepseek', 'DEEPSEEK_API_KEY', 'https://api.deepseek.com/chat/completions', 'deepseek-flash', 'json_object'],
    ['openrouter', 'OPENROUTER_API_KEY', 'https://openrouter.ai/api/v1/chat/completions', 'chosen-model', 'json_schema'],
    ['groq', 'GROQ_API_KEY', 'https://api.groq.com/openai/v1/chat/completions', 'chosen-model', 'json_schema'],
    ['opencode', 'OPENCODE_API_KEY', 'https://opencode.ai/inference/openai/v1/chat/completions', 'chosen-model', 'json_object'],
  ];
  for (const [id, key, endpoint, model, mode] of cases) {
    const provider = createAIProvider({ AI_PROVIDER: id, [key]: 'test-key', AI_MODELS: model }, { fetch: (async (url, init) => {
      assert.equal(url, endpoint);
      const body = JSON.parse(init!.body as string);
      assert.equal(body.model, model); assert.equal(body.response_format.type, mode);
      assert.equal(body.max_tokens, 12288); assert.equal(body.max_completion_tokens, undefined);
      if (mode === 'json_object') assert.match(body.messages[0].content, /JSON Schema exactly/);
      if (id === 'deepseek') assert.equal(body.thinking.type, 'disabled');
      if (id === 'openrouter') assert.equal(body.provider.require_parameters, true);
      return response({ label: 'A', rows: [] });
    }) as typeof fetch });
    assert.ok((await provider.generate(model, 'How does DNS work?', { responseJsonSchema: schema }, 0)).text);
  }
});

test('refusal, truncation, blank content and malformed JSON cannot become successful lessons', async () => {
  for (const result of [response('{}', 'length'), response('{}', 'stop', { refusal: 'No' }), response('   '), response('not json'), new Response('{}')]) {
    const provider = createAIProvider({ AI_PROVIDER: 'openai', OPENAI_API_KEY: 'test' }, { fetch: (async () => result) as typeof fetch });
    await assert.rejects(provider.generate('gpt-6-luna', 'Question', { responseSchema: schema }, 0), InvalidGenerationError);
  }
});

test('provider errors do not leak upstream bodies or retry auth, billing and quota failures', async () => {
  for (const [status, code] of [[401, 'PROVIDER_AUTH'], [402, 'PROVIDER_BILLING'], [403, 'PROVIDER_AUTH'], [429, 'PROVIDER_QUOTA']] as const) {
    let calls = 0;
    const provider = createAIProvider({ AI_PROVIDER: 'deepseek', DEEPSEEK_API_KEY: 'private' }, { fetch: (async () => { calls++; return new Response('sensitive upstream text', { status }); }) as typeof fetch });
    try { await provider.generate('deepseek-flash', 'Question', { responseSchema: schema }, 2); assert.fail('Must reject'); }
    catch (error) { assert.equal(generationFailure(error).code, code); assert.ok(!String(error).includes('sensitive')); }
    assert.equal(calls, 1);
  }
  const timeout = createAIProvider({ AI_PROVIDER: 'openai', OPENAI_API_KEY: 'test' }, { fetch: (async () => { throw new DOMException('Timed out', 'TimeoutError'); }) as typeof fetch });
  await assert.rejects(timeout.generate('gpt-6-luna', 'Question', { responseSchema: schema }, 0), error => generationFailure(error).code === 'PROVIDER_TIMEOUT');
  const missing = createAIProvider({ AI_PROVIDER: 'openai' });
  await assert.rejects(missing.generate('model', 'Question', { responseSchema: schema }), ProviderConfigurationError);
});

test('the browser request helper does not repeat terminal generation or account failures', async () => {
  const original = globalThis.fetch;
  try {
    for (const code of ['PROVIDER_BILLING', 'PROVIDER_AUTH', 'PROVIDER_CONFIG', 'MISSING_API_KEY', 'INVALID_GENERATION', 'MODEL_UNAVAILABLE']) {
      let calls = 0;
      globalThis.fetch = (async () => { calls++; return new Response(JSON.stringify({ code, error: 'Action required' }), { status: 503, headers: { 'Content-Type': 'application/json' } }); }) as typeof fetch;
      await assert.rejects(postJsonWithRetry('/api/infographic/generate', { prompt: 'Question' }), /Action required/);
      assert.equal(calls, 1, code);
    }
  } finally { globalThis.fetch = original; }
});

test('all generation routes stop on billing failure instead of trying another model', async () => {
  const sample = SAMPLE_INFOGRAPHICS.find(s => s.id === 'sample-compound-interest')!;
  let calls = 0;
  const provider = createAIProvider({ AI_PROVIDER: 'deepseek', DEEPSEEK_API_KEY: 'test', AI_MODELS: 'first,second' }, { fetch: (async () => { calls++; return new Response('private provider message', { status: 402 }); }) as typeof fetch });
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'crystal-billing-'));
  const server = createApp({ generationMode: 'legacy', provider, designConcept: async () => undefined, storageDirectory: dir }).listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  try {
    const address = server.address(); assert.ok(address && typeof address !== 'string');
    for (const route of ['generate', 'basics', 'explore']) {
      const result: Response = await fetch(`http://127.0.0.1:${address.port}/api/infographic/${route}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(route === 'generate' ? { prompt: 'How does compound interest grow?' } : { currentData: sample }) });
      assert.equal((await result.json()).code, 'PROVIDER_BILLING');
    }
    assert.equal(calls, 3);
  } finally { await new Promise<void>(resolve => server.close(() => resolve())); fs.rmSync(dir, { recursive: true, force: true }); }
});

test('a compatible provider passes through the real generation route and preserves validation and provenance', async () => {
  const sample = structuredClone(SAMPLE_INFOGRAPHICS.find(s => s.id === 'sample-compound-interest')!);
  const wire = { teachingPlan: { interaction: 'calculated', goal: 'Understand growth.', learnerAction: 'Change the rate.', evidence: 'The curve changes.', transferQuestion: 'What if the rate is zero?' }, supportingViews: [], title: sample.title, subtitle: sample.subtitle, cardType: 'interactive', basics: sample.basics, explanation: sample.explanation, exploration: { ...sample.exploration, model: { kind: 'compound-interest', principal: 1000, annualRate: 5, years: 10, currency: 'USD' } } };
  let calls = 0;
  const provider = createAIProvider({ AI_PROVIDER: 'openai', OPENAI_API_KEY: 'test', AI_MODELS: 'first,second' }, { fetch: (async (_url, init) => {
    calls++;
    const body = JSON.parse(init!.body as string);
    assert.ok(body.response_format.json_schema.schema.properties.exploration.properties.model.anyOf);
    assert.ok(!body.messages[1].content.includes('TRANSPORT FORMAT'));
    return calls === 1 ? response('{"title":"incomplete"}') : response(wire);
  }) as typeof fetch });
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'crystal-provider-'));
  const app = createApp({ generationMode: 'legacy', provider, designConcept: async () => undefined, storageDirectory: dir });
  const server = app.listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  try {
    const address = server.address(); assert.ok(address && typeof address !== 'string');
    const result = await fetch(`http://127.0.0.1:${address.port}/api/infographic/generate`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ prompt: 'How does compound interest grow?' }) });
    assert.equal(result.status, 200);
    const card = await result.json();
    assert.equal(card.generationInfo.provider, 'openai'); assert.equal(card.generationInfo.model, 'second');
    assert.equal(card.exploration.model.kind, 'compound-interest'); assert.equal(card.exploration.plan.version, 1);
    assert.equal(calls, 2);
  } finally { await new Promise<void>(resolve => server.close(() => resolve())); fs.rmSync(dir, { recursive: true, force: true }); }
});

test('single-model generation gets a longer bounded window while multi-model failover keeps its budget', async () => {
  const sample = SAMPLE_INFOGRAPHICS.find(s => s.id === 'sample-compound-interest')!;
  for (const models of ['one', 'one,two']) {
    let timeout = 0;
    const provider = createAIProvider({ AI_PROVIDER: 'openai', OPENAI_API_KEY: 'test', AI_MODELS: models });
    provider.generate = async (_model, _contents, _config, _retries, timeoutMs) => { timeout = timeoutMs!; return { text: JSON.stringify({ ...sample, teachingPlan: { interaction: 'calculated', goal: 'Understand growth.', learnerAction: 'Change the rate.', evidence: 'The curve changes.', transferQuestion: 'What if the rate is zero?' }, supportingViews: [] }) }; };
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'crystal-deadline-'));
    const server = createApp({ generationMode: 'legacy', provider, designConcept: async () => undefined, storageDirectory: dir }).listen(0, '127.0.0.1');
    await new Promise(resolve => server.once('listening', resolve));
    try {
      const address = server.address(); assert.ok(address && typeof address !== 'string');
      const result: Response = await fetch(`http://127.0.0.1:${address.port}/api/infographic/generate`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ prompt: 'How does compound interest grow?' }) });
      assert.equal(result.status, 200);
      const expected = models === 'one' ? 90000 : 40000;
      assert.ok(timeout > expected - 1000 && timeout <= expected);
    } finally { await new Promise<void>(resolve => server.close(() => resolve())); fs.rmSync(dir, { recursive: true, force: true }); }
  }
});

test('native Zod literal unions and tuple schemas remain strict and restore optional fields',async()=>{
 const { SCENE_LESSON_RESPONSE_SCHEMA }=await import('../src/server/sceneLesson');
 const strict=strictOutputSchema(SCENE_LESSON_RESPONSE_SCHEMA);
 const native=strict.properties.native.anyOf[0];
 const district=native.anyOf.find((branch:any)=>branch.properties.kind.enum.includes('representation')).properties.districts;
 assert.ok(!Array.isArray(district.items));assert.ok(district.items.anyOf.length===2);assert.equal(district.additionalItems,undefined);
 const restored=restoreOptionalFields({native:{kind:'interface',lab:'cache',endpoint:null,inputLabel:null,parameter:null,examples:[{title:'A',input:'a',output:'one'},{title:'B',input:'b',output:'two'}]}},SCENE_LESSON_RESPONSE_SCHEMA);
 assert.equal(restored.native.endpoint,undefined);assert.equal(restored.native.lab,'cache');
});
