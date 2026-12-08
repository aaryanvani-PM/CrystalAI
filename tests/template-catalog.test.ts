import { test } from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { CONCEPT_TEMPLATES, FEATURED_CONCEPT_SLUGS } from '../src/data/conceptTemplates.ts';
import { TEMPLATES_DATA } from '../src/data/templateGalleryData.ts';
import { SAMPLE_INFOGRAPHICS } from '../src/data/sampleInfographics.ts';
import { parseInfographic, validateGeneratedInfographic } from '../src/utils/infographicValidation.ts';
import { SafeExploration } from '../src/components/explorations/SafeExploration.tsx';
import { ConceptReferences } from '../src/components/ConceptReferences.tsx';
import { compoundSeries } from '../src/utils/exploration.ts';
import { TemplateGallery } from '../src/components/TemplateGallery.tsx';
import { PromptBar } from '../src/components/PromptBar.tsx';

test('all twenty curated templates are complete, renderable, uniquely identified and correctly linked', () => {
  assert.equal(TEMPLATES_DATA.length, 20);
  assert.equal(new Set(TEMPLATES_DATA.map(t => t.id)).size, 20);
  assert.equal(new Set(SAMPLE_INFOGRAPHICS.map(t => t.id)).size, SAMPLE_INFOGRAPHICS.length);
  for (const category of ['Tech', 'Health', 'Business', 'Science']) assert.equal(TEMPLATES_DATA.filter(t => t.category === category).length, 5);
  for (const t of TEMPLATES_DATA) {
    assert.equal(SAMPLE_INFOGRAPHICS[t.sampleIndex].id, t.data.id);
    assert.doesNotThrow(() => validateGeneratedInfographic(t.data), t.id);
    const saved = parseInfographic(JSON.parse(JSON.stringify(t.data)));
    assert.deepEqual(saved.references, t.data.references); assert.equal(saved.reviewedOn, '2026-12-08');
    assert.ok(saved.basics && saved.exploration?.example && saved.exploration.plan);
    const html = renderToStaticMarkup(React.createElement(SafeExploration, { exploration: saved.exploration! }));
    assert.ok(!/invalid parameters|NaN|could not be displayed/.test(html), t.id);
    const sources = renderToStaticMarkup(React.createElement(ConceptReferences, { data: saved }));
    assert.match(sources, /Concept sources/); assert.match(sources, /rel="noopener noreferrer"/);
  }
});

test('source links reject executable schemes and malformed review dates', () => {
  const data = CONCEPT_TEMPLATES[0].data;
  for (const url of ['javascript:alert(1)', 'data:text/html,test', 'http://example.com']) assert.throws(() => parseInfographic({ ...data, references: [{ title: 'Source', url }] }));
  assert.throws(() => parseInfographic({ ...data, reviewedOn: '2026-02-30' }));
});

test('public discovery removes unsupported performance claims and supports beginner browsing', () => {
  const html = renderToStaticMarkup(React.createElement(TemplateGallery, { isOpen: true, onClose() {}, onSelectTemplate() {} }));
  assert.match(html, /role="dialog"/); assert.match(html, /Search templates/);
  for (const phrase of ['95%', '99.4%', '3x Slower', 'Production-Grade', 'Enterprise', 'Target Metrics']) assert.ok(!html.includes(phrase), phrase);
  for (const slug of FEATURED_CONCEPT_SLUGS) assert.ok(CONCEPT_TEMPLATES.some(entry => entry.slug === slug));
  const chips = renderToStaticMarkup(React.createElement(PromptBar, { onGenerate: async () => {}, isLoading: false, onSelectExample() {} }));
  assert.match(chips, /generative AI/); assert.match(chips, /compound interest/);
});

test('curated worked examples have consistent interest, budget, payment, inflation and probability arithmetic', () => {
  const find = (slug: string) => CONCEPT_TEMPLATES.find(t => t.slug === slug)!.data.exploration!.model;
  const compound = find('compound-interest'); assert.equal(compound.kind, 'compound-interest');
  if (compound.kind === 'compound-interest') {
    assert.equal(compound.currency, 'USD'); assert.ok(Math.abs(compoundSeries(compound)[2].compound - 1166.4) < 1e-6);
  }
  for (const [slug, expected] of [['budget', 900], ['loan-payment', 30]] as const) {
    const ratio = find(slug); assert.equal(ratio.kind, 'ratio'); if (ratio.kind === 'ratio') assert.equal(ratio.whole - ratio.part, expected);
  }
  const chance = find('probability'); assert.equal(chance.kind, 'ratio'); if (chance.kind === 'ratio') assert.equal(chance.part / chance.whole, 1 / 6);
  const inflation = find('inflation'); assert.equal(inflation.kind, 'states');
  if (inflation.kind === 'states') {
    assert.equal(inflation.states[0].objects.find(o => o.id === 'bought')!.count * 2, 12);
    assert.equal(inflation.states[1].objects.find(o => o.id === 'bought')!.count * 3, 12);
  }
});

test('probability controls and walkthroughs preserve whole outcome counts', async () => {
  const { exampleFrames } = await import('../src/utils/guidedExample.ts');
  const model = CONCEPT_TEMPLATES.find(t => t.slug === 'probability')!.data.exploration!.model;
  assert.equal(model.kind, 'ratio');
  if (model.kind !== 'ratio') return;
  for (const frame of exampleFrames(model)) {
    assert.equal(frame.model.kind, 'ratio');
    if (frame.model.kind === 'ratio') assert.ok([frame.model.part, frame.model.whole].every(Number.isInteger));
  }
  const data = CONCEPT_TEMPLATES.find(t => t.slug === 'probability')!.data;
  assert.throws(() => parseInfographic({ ...data, exploration: { ...data.exploration, model: { ...model, part: 1.5 } } }));
  const html = renderToStaticMarkup(React.createElement(SafeExploration, { exploration: data.exploration! }));
  assert.match(html, /step="1"/); assert.ok(!html.includes('step="any"'));
});

test('compact scenes wrap full labels, separate return arrows and route long edges around objects', async () => {
  const { sceneLayout, sceneEdge } = await import('../src/utils/sceneGeometry.ts');
  const mobile = sceneLayout(3, 280), desktop = sceneLayout(3, 1000);
  assert.equal(mobile.width, 440); assert.equal(mobile.height, 520); assert.equal(mobile.positions.length, 3);
  assert.equal(desktop.width, 660);
  assert.ok(mobile.positions[2].y - mobile.positions[0].y >= 260);
  const forward = sceneEdge(desktop.positions[0], desktop.positions[1], true, desktop.width);
  const back = sceneEdge(desktop.positions[1], desktop.positions[0], true, desktop.width);
  assert.ok(Math.abs(forward.y - back.y) >= 35);
  const long = sceneEdge(desktop.positions[0], desktop.positions[2], false, desktop.width);
  assert.ok(long.y < desktop.positions[1].y - 49);
  const { sceneLines } = await import('../src/utils/sceneGeometry.ts');
  const label = 'Sugar and oxygen', note = 'A full explanation survives wrapping';
  assert.equal(sceneLines(label).join(' '), label); assert.equal(sceneLines(note).join(' '), note);

});
