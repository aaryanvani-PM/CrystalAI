import { test } from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { VISUAL_MODELS } from '../src/data/visualLabModels.ts';
import { ILLUSTRATIONS } from '../src/data/illustrationCatalog.ts';
import { parseExploration } from '../src/utils/explorationValidation.ts';
import { withVisualizationPlan } from '../src/utils/visualizationPlan.ts';
import { loanSchedule, inflationSeries } from '../src/utils/financialLabs.ts';
import { rollDice } from '../src/utils/dice.ts';
import { SafeExploration } from '../src/components/explorations/SafeExploration.tsx';
import type { IllustrationModel, InterfaceModel } from '../src/types/visualLab.ts';
const wrap = (model: any) => ({ title:'Explore a concept',question:'What changes?',assumptions:['A bounded illustrative model.'],model });

test('every illustration has real shapes and changing geometry, without icon objects or HTML', () => {
  for (const model of Object.values(ILLUSTRATIONS)) {
    assert.doesNotThrow(() => parseExploration(withVisualizationPlan(wrap(model))));
    assert.ok(model.states.every(state => state.marks.some(mark => mark.type !== 'text')));
    assert.equal((model as any).objects, undefined);
    const html = renderToStaticMarkup(React.createElement(SafeExploration,{exploration:wrap(model)}));
    assert.match(html,/role="img"/); assert.ok(!html.includes('lucide'));
  }
});

test('vector composition rejects executable fields, unsafe paint, enormous paths and prose-only changes', () => {
  for (const mutate of [
    (m: any) => { m.states[0].marks[0].onClick='alert(1)'; },
    (m: any) => { m.states[0].marks[0].fill='url(https://example.com)'; },
    (m: any) => { m.states[0].marks.push({id:'bad',type:'path',d:'M1e999 0 L10 10'}); },
    (m: any) => { m.states[0].marks.push({id:'bad',type:'path',d:'<script>alert(1)</script>'}); },
    (m: any) => { m.states[1].marks=structuredClone(m.states[0].marks); },
    (m: any) => { m.states[0].marks[0].id=m.states[0].marks[1].id; },
  ]) { const m=structuredClone(ILLUSTRATIONS.photosynthesis); mutate(m); assert.throws(()=>parseExploration(wrap(m))); }
});

test('vector and interface text is escaped, while interfaces render actual controls', () => {
  const illustration=structuredClone(ILLUSTRATIONS.circuit) as IllustrationModel;
  illustration.states[0].marks.push({id:'unsafe-text',type:'text',x:10,y:10,text:'<script>alert(1)</script>',fill:'#fff'});
  const vectorHtml=renderToStaticMarkup(React.createElement(SafeExploration,{exploration:wrap(illustration)}));
  assert.ok(!vectorHtml.includes('<script>')); assert.match(vectorHtml,/&lt;script&gt;/);
  for (const [slug, action] of [['generative-ai','Next piece'],['rag','Search document collection'],['api','Send local request'],['cache','Request page']] as const) {
    const model=VISUAL_MODELS[slug] as InterfaceModel;
    const html=renderToStaticMarkup(React.createElement(SafeExploration,{exploration:wrap(model)}));
    assert.match(html,new RegExp(action)); assert.ok(!html.includes('invalid parameters'));
  }
  const unsafe=structuredClone(VISUAL_MODELS.api) as InterfaceModel; unsafe.endpoint='https://example.com';
  assert.throws(()=>parseExploration(wrap(unsafe)));
});

test('loan payments reconcile principal, interest and balance across zero and high-rate cases', () => {
  for (const annualRate of [0,6,30]) for(const years of [1,20,40]) {
    const schedule=loanSchedule({kind:'loan',principal:100000,annualRate,years,currency:'USD'});
    assert.equal(schedule.rows.at(-1)!.balance,0);
    assert.ok(Math.abs(schedule.rows.reduce((sum,r)=>sum+r.principal,0)-100000)<1e-6);
    assert.ok(Math.abs(schedule.rows.reduce((sum,r)=>sum+r.payment,0)-schedule.totalPaid)<1e-5);
    for(const row of schedule.rows.slice(1)) {assert.ok(row.balance>=0);assert.ok(Math.abs(row.opening-row.principal-row.balance)<1e-6);}
  }
  assert.ok(Math.abs(loanSchedule({kind:'loan',principal:100000,annualRate:6,years:20,currency:'USD'}).payment-716.431058478)<1e-6);
});

test('inflation calculator uses basket-price compounding and fixed nominal money', () => {
  const points=inflationSeries(100,3,10);
  assert.equal(points[0].basketPrice,100);
  assert.ok(Math.abs(points.at(-1)!.basketPrice-134.391637934)<1e-6);
  assert.ok(Math.abs(points.at(-1)!.purchasingPower-74.40939149)<1e-6);
  assert.equal(inflationSeries(100,0,40).at(-1)!.purchasingPower,100);
});

test('dice batches are bounded, reproducible, and preserve every trial', () => {
  assert.deepEqual(rollDice(12345,100),rollDice(12345,100));
  let seed=12345; const counts=[0,0,0,0,0,0];
  for(let i=0;i<50;i++){const batch=rollDice(seed,100);seed=batch.seed;assert.equal(batch.faces.length,100);for(const face of batch.faces){assert.ok(face>=1&&face<=6);counts[face-1]++;}}
  assert.equal(counts.reduce((a,b)=>a+b,0),5000); assert.ok(counts.every(count=>count>600&&count<1100));
  for(const [seed,count] of [[0,1],[1,101],[NaN,1],[1,1.5]])assert.throws(()=>rollDice(seed,count));
});
