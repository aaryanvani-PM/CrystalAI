import React, { useEffect, useState } from 'react';
import type { IllustrationModel } from '../../types/visualLab';
import { IllustrationScene } from './IllustrationScene';
import { IllustrationPractice } from './IllustrationPractice';

export function IllustrationExploration({ model }: { model: IllustrationModel }) {
  const [index, setIndex] = useState(0), [mode, setMode] = useState<'explore' | 'compare' | 'practice'>('explore');
  const [playing, setPlaying] = useState(false), [left, setLeft] = useState(0), [right, setRight] = useState(1), [partId, setPartId] = useState<string | undefined>();
  const [practiceOpened, setPracticeOpened] = useState(false);
  const state = model.states[index], part = model.parts?.find(p => p.id === partId);
  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => setIndex(current => Math.min(model.states.length - 1, current + 1)), 2200);
    return () => window.clearInterval(timer);
  }, [playing, model.states.length]);
  useEffect(() => { if (playing && index === model.states.length - 1) setPlaying(false); }, [index, playing, model.states.length]);
  const choose = (i: number) => { setPlaying(false); setIndex(i); };
  const switchMode = (next: typeof mode) => { setPlaying(false); if (next === 'practice') setPracticeOpened(true); setMode(next); };
  const button = (active: boolean) => `min-h-11 rounded-xl border px-3 py-2 text-sm ${active ? 'border-emerald-400 bg-emerald-500/15 text-emerald-200' : 'border-zinc-700 text-zinc-300 hover:border-zinc-500'}`;
  return <div className="flex flex-col gap-4">
    <div role="group" aria-label="Learning mode" className={`flex flex-wrap gap-2 ${mode === 'explore' ? 'order-2' : 'order-0'}`}>{(['explore', 'compare', 'practice'] as const).map(item => <button key={item} type="button" aria-pressed={mode === item} onClick={() => switchMode(item)} className={button(mode === item)}>{item === 'explore' ? 'Explore' : item === 'compare' ? 'Compare conditions' : 'Predict & test'}</button>)}</div>
    {practiceOpened && <div hidden={mode !== 'practice'}><IllustrationPractice model={model} /></div>}
    {mode === 'practice' ? null : mode === 'compare' ? <div className="grid gap-4 md:grid-cols-2">{[left, right].map((value, i) => <figure key={i} className="min-w-0 space-y-3"><label className="block text-xs text-zinc-400">{i ? 'Right condition' : 'Left condition'}<select aria-label={i ? 'Right condition' : 'Left condition'} value={value} onChange={e => i ? setRight(Number(e.target.value)) : setLeft(Number(e.target.value))} className="mt-2 block w-full rounded-lg border border-zinc-700 bg-zinc-950 p-2 text-sm text-zinc-200">{model.states.map((s, n) => <option key={s.id} value={n}>{s.label}</option>)}</select></label><IllustrationScene model={model} index={value} /><figcaption className="text-xs leading-relaxed text-zinc-300">{model.states[value].caption}</figcaption></figure>)}</div> : <>
      <div role="group" aria-label={model.controlLabel} className="order-1 flex flex-wrap gap-2">{model.states.map((s, i) => <button key={s.id} type="button" aria-pressed={index === i} onClick={() => choose(i)} className={button(index === i)}>{s.label}</button>)}</div>
      <div className={`order-0 grid gap-4 items-start ${model.parts?.length ? 'xl:grid-cols-[minmax(0,1fr)_220px]' : ''}`}>
        <div className="min-w-0 space-y-3"><IllustrationScene model={model} index={index} selectedPart={partId} onSelectPart={id => { setPlaying(false); setPartId(id); }} /><p role="status" className="border-l-2 border-emerald-400 pl-3 text-sm text-emerald-100 leading-relaxed">{state.caption}</p></div>
        {model.parts?.length ? <aside aria-label="Inspect the mechanism" className="rounded-xl border border-zinc-700/70 bg-zinc-950/30 p-3 space-y-3"><p className="text-xs font-medium text-zinc-300">Inspect a part</p><div className="flex flex-wrap gap-2">{model.parts.map(p => <button key={p.id} type="button" aria-pressed={partId === p.id} onClick={() => { setPlaying(false); setPartId(partId === p.id ? undefined : p.id); }} className={`rounded-lg border px-2.5 py-2 text-xs ${partId === p.id ? 'border-emerald-400 text-emerald-200' : 'border-zinc-700 text-zinc-400'}`}>{p.label}</button>)}</div>{part ? <div role="status" className="space-y-2"><p className="text-sm font-semibold text-emerald-200">{part.label}</p><p className="text-xs leading-relaxed text-zinc-300">{part.explanation}</p><button type="button" onClick={() => setPartId(undefined)} className="text-xs text-zinc-500 underline">Show all parts</button></div> : <p className="text-xs text-zinc-500">Select a named part to highlight it and see its role.</p>}</aside> : null}
      </div>
      <div className="order-3 flex flex-wrap items-center gap-2 border-t border-zinc-800 pt-3"><button type="button" disabled={index === 0} onClick={() => choose(index - 1)} className="min-h-10 rounded-lg border border-zinc-700 px-3 text-xs text-zinc-300 disabled:opacity-30">Previous condition</button><button type="button" onClick={() => { if (index === model.states.length - 1) setIndex(0); setPlaying(!playing); }} className="min-h-10 rounded-lg border border-zinc-700 px-3 text-xs text-zinc-300">{playing ? 'Pause steps' : 'Play steps'}</button><button type="button" disabled={index === model.states.length - 1} onClick={() => choose(index + 1)} className="min-h-10 rounded-lg border border-zinc-700 px-3 text-xs text-zinc-300 disabled:opacity-30">Next condition</button><span className="text-xs tabular-nums text-zinc-500">{index + 1} / {model.states.length}</span><button type="button" onClick={() => { choose(0); setPartId(undefined); }} className="ml-auto min-h-10 text-xs text-zinc-400">Reset illustration</button></div>
      <p className="order-4 text-[11px] text-zinc-500">Illustrated conditions · playback steps through authored views.</p>
    </>}
  </div>;
}
