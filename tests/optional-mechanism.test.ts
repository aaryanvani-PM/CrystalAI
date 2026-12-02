import { test } from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { OptionalMechanism } from '../src/components/OptionalMechanism.tsx';
import { SAMPLE_INFOGRAPHICS } from '../src/data/sampleInfographics.ts';
import type { MinimalInfographicData } from '../src/types/infographic.ts';

const exploration = { title: 'Interest growth', question: 'What changes?', assumptions: ['Annual compounding.'], model: { kind: 'compound-interest' as const, principal: 1000, annualRate: 8, years: 30, currency: 'USD' as const } };
test('a legacy diagram stays collapsed and unmounted when an experiment is available', () => {
  const sample = SAMPLE_INFOGRAPHICS.find(item => item.id === 'sample-mortgage-flow')!;
  const html = renderToStaticMarkup(React.createElement(OptionalMechanism, { data: { ...sample, exploration }, isFullscreen: false }));
  assert.match(html, /Optional: see the original process diagram/);
  assert.ok(!html.includes('<svg')); assert.ok(!html.includes(' open=""'));
  assert.ok(!html.includes('Click any node'));
});
test('an experiment-only lesson has no empty process section', () => {
  const data: MinimalInfographicData = { id: 'standalone', title: 'Interest', subtitle: '', cardType: 'interactive', exploration, createdAt: 1, updatedAt: 1 };
  assert.equal(renderToStaticMarkup(React.createElement(OptionalMechanism, { data, isFullscreen: false })), '');
});
