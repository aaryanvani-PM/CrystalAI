import React, { useState } from 'react';
import type { IllustrationModel } from '../../types/visualLab';
import { IllustrationScene } from './IllustrationScene';

/** Reflect against visible evidence. Do not grade a learner using an AI-authored answer key. */
export function IllustrationPractice({ model }: { model: IllustrationModel }) {
  const target = model.practice ? model.states.findIndex(s => s.id === model.practice!.targetStateId) : 1;
  const [prediction, setPrediction] = useState(''), [committed, setCommitted] = useState(false), [tested, setTested] = useState(false), [reflection, setReflection] = useState('');
  const after = model.states[target], before = model.states[0];
  return <div aria-label="Predict, test and reflect" className="space-y-4">
    <p className="text-xs font-semibold uppercase tracking-widest text-emerald-300">1 · Make a prediction</p>
    <p className="text-sm text-zinc-200">{model.practice?.prompt || `Starting with “${before.label}”, what do you expect to change when you choose “${after.label}”?`}</p>
    <label className="block text-xs text-zinc-400">Your prediction<textarea aria-label="Your prediction" maxLength={600} value={prediction} readOnly={committed} onChange={e => setPrediction(e.target.value)} rows={2} className="mt-2 w-full resize-y rounded-xl border border-zinc-700 bg-zinc-950/50 p-3 text-sm text-zinc-100 focus:border-emerald-400 outline-none" placeholder="Describe what you expect to see and why." /></label>
    {!committed ? <><IllustrationScene model={model} index={0} /><button type="button" disabled={!prediction.trim()} onClick={() => setCommitted(true)} className="rounded-xl bg-emerald-400 px-4 py-2.5 text-sm font-semibold text-zinc-950 disabled:opacity-40">Keep my prediction</button></> : !tested ? <div className="space-y-3"><p className="text-sm text-zinc-300">Your prediction is kept for comparison. Now change the condition and inspect the evidence.</p><button type="button" onClick={() => setTested(true)} className="rounded-xl bg-emerald-400 px-4 py-2.5 text-sm font-semibold text-zinc-950">Test: {after.label}</button><button type="button" onClick={() => setCommitted(false)} className="ml-3 text-xs text-zinc-400">Revise prediction</button></div> : <>
      <p className="text-xs font-semibold uppercase tracking-widest text-emerald-300">2 · Compare the evidence</p>
      <div className="grid gap-4 md:grid-cols-2">{[0, target].map((index, i) => <figure key={i} className="space-y-2 min-w-0"><figcaption className="text-xs font-medium text-zinc-300">{i ? 'After' : 'Before'} · {model.states[index].label}</figcaption><IllustrationScene model={model} index={index} /><p className="text-xs leading-relaxed text-zinc-400">{model.states[index].caption}</p></figure>)}</div>
      <p className="text-xs font-semibold uppercase tracking-widest text-emerald-300">3 · Explain what changed</p>
      <label className="block text-sm text-zinc-200">{model.practice?.reflection || 'What visible change supports or challenges your prediction? What would you revise?'}<textarea aria-label="Your explanation after testing" maxLength={1000} rows={2} value={reflection} onChange={e => setReflection(e.target.value)} className="mt-2 w-full resize-y rounded-xl border border-zinc-700 bg-zinc-950/50 p-3 text-sm text-zinc-100 outline-none focus:border-emerald-400" /></label>
      {reflection.trim() && <div role="status" className="rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-3 text-sm text-emerald-100"><p>{model.practice?.transfer || 'Try a different condition. Does your explanation still account for what changes?'}</p><p className="mt-2 text-xs text-zinc-400">Compare your reasoning with the diagram and its assumptions. This reflection is not automatically graded.</p></div>}
      <button type="button" onClick={() => { setCommitted(false); setTested(false); setReflection(''); }} className="text-xs text-zinc-400 underline">Try this prediction again</button>
    </>}
    <p className="text-[11px] text-zinc-500">Your notes stay in this view. These steps compare authored conditions; they do not run a continuous physical model.</p>
  </div>;
}
