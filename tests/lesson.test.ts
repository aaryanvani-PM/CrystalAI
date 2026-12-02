import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SAMPLE_INFOGRAPHICS } from '../src/data/sampleInfographics.ts';
import { createLesson, withLesson, sceneDocument, cacheScene } from '../src/utils/lesson.ts';
import { parseInfographic } from '../src/utils/infographicValidation.ts';
import { buildScenePrompt } from '../src/utils/scenePrompt.ts';
import { persistInfographic, loadPersistedInfographic } from '../src/utils/storage.ts';

const sample = () => structuredClone(SAMPLE_INFOGRAPHICS.find(s => s.id === 'sample-mortgage-flow')!);

test('every legacy sample gets a valid connected lesson without changing its overview', () => {
  for (const sample of SAMPLE_INFOGRAPHICS) {
    const lesson = withLesson(sample);
    assert.doesNotThrow(() => parseInfographic(lesson), sample.id);
    assert.equal(lesson.flowConfig, sample.flowConfig);
    assert.equal(lesson.lesson!.scenes.length, 4);
  }
});

test('specific scene questions and reader level are retained', () => {
  const lesson = createLesson(sample(), 'advanced', { mechanismQuestion: 'Why do checks matter?', exampleQuestion: 'Follow an application.', exceptionsQuestion: 'What happens without documents?' });
  assert.equal(lesson.audience, 'advanced');
  assert.equal(lesson.scenes[1].question, 'Why do checks matter?');
});

test('caching one view preserves the overview and other views and avoids nesting lessons', () => {
  const root = withLesson(sample());
  assert.equal(sceneDocument(root, 'mechanism'), null);
  const child = { ...withLesson(sample()), id: 'child-mechanism', title: 'Inside the checks' };
  const result = cacheScene(root, 'mechanism', child);
  assert.equal(result.title, root.title);
  assert.equal(result.flowConfig, root.flowConfig);
  assert.equal(sceneDocument(result, 'mechanism')?.title, 'Inside the checks');
  assert.equal((sceneDocument(result, 'mechanism') as any).lesson, undefined);
  assert.equal(sceneDocument(result, 'example'), null);
  assert.equal(root.lesson!.scenes[1].content, undefined);
  assert.throws(() => cacheScene(root, 'overview', child));
});

test('lesson validation rejects missing views, duplicate views, and broken overview references', () => {
  const missing = withLesson(sample()); missing.lesson!.scenes.pop(); assert.throws(() => parseInfographic(missing));
  const duplicate = withLesson(sample()); duplicate.lesson!.scenes[1].id = 'overview'; assert.throws(() => parseInfographic(duplicate));
  const invalid = withLesson(sample()); invalid.lesson!.scenes[1].focusNodeIds = ['missing']; assert.throws(() => parseInfographic(invalid));
  const incomplete = withLesson(sample()); incomplete.lesson!.scenes[1].content = { ...sample(), id: 'invalid-child', flowConfig: { ...sample().flowConfig!, steps: [] } }; assert.throws(() => parseInfographic(incomplete));
  const sameId = withLesson(sample()); sameId.lesson!.scenes[1].content = sample(); assert.throws(() => parseInfographic(sameId));
});

test('scene prompts carry distinct teaching tasks and exclude other cached scenes', () => {
  const root = cacheScene(withLesson(sample()), 'example', { ...sample(), id: 'child-example', title: 'UNRELATED_CACHED_EXAMPLE' });
  assert.match(buildScenePrompt(root, 'mechanism'), /causal transformations/);
  assert.match(buildScenePrompt(root, 'example'), /ONE concrete/);
  assert.match(buildScenePrompt(root, 'exceptions'), /conditions under which/);
  assert.ok(!buildScenePrompt(root, 'mechanism').includes('UNRELATED_CACHED_EXAMPLE'));
});

test('browser persistence retains cached lesson views', () => {
  const memory = new Map<string, string>();
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: (key: string) => memory.get(key) ?? null, setItem: (key: string, value: string) => memory.set(key, value) } });
  try {
    const root = cacheScene(withLesson(sample()), 'exceptions', { ...sample(), id: 'child-exceptions', title: 'When approval changes' });
    assert.equal(persistInfographic(root), true);
    assert.equal(loadPersistedInfographic()!.lesson!.scenes[3].content!.title, 'When approval changes');
  } finally { if (previous) Object.defineProperty(globalThis, 'localStorage', previous); else Reflect.deleteProperty(globalThis, 'localStorage'); }
});
