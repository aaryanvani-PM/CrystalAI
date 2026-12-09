import React, { useId, useState } from 'react';
import { ArrowRight, Check, X, RotateCcw } from 'lucide-react';
import type { EventsModel, RatioModel } from '../../types/infographic';

const n = (value: number) => new Intl.NumberFormat('en', { maximumFractionDigits: 1 }).format(value);
export function RatioExploration({ model, initial = model, onInteract }: { model: RatioModel; initial?: RatioModel; onInteract?: () => void }) {
  const [part, setPart] = useState(initial.part), [whole, setWhole] = useState(initial.whole);
  const percent = 100 * part / whole, original = 100 * model.part / model.whole;
  const id = useId();
  return <div className="space-y-5">
    <div className="grid md:grid-cols-[minmax(0,1fr)_240px] gap-6 items-center">
      <div className="space-y-4 min-w-0">
        <div className="flex items-end justify-between gap-3"><div><p className="text-sm text-emerald-200">{model.partLabel}</p><p className="text-3xl font-bold tabular-nums">{n(part)} <span className="text-sm font-normal text-zinc-400">/ {n(whole)} {model.unit}</span></p></div><strong aria-live="polite" className="text-4xl text-emerald-300 tabular-nums">{n(percent)}%</strong></div>
        <div role="img" aria-label={`${model.partLabel}: ${n(part)} of ${n(whole)}, ${n(percent)} percent`} className="h-16 rounded-xl overflow-hidden flex border border-zinc-600 bg-zinc-800"><div className="bg-emerald-400 transition-[width] duration-150 flex items-center justify-center text-zinc-950 font-bold overflow-hidden" style={{ width: `${percent}%` }}>{percent > 15 ? `${n(percent)}%` : ''}</div></div>
        <div className="flex flex-wrap justify-between gap-2 text-xs"><span className="text-emerald-200">● {model.partLabel}: {n(part)}</span><span className="text-zinc-400">○ {model.remainderLabel}: {n(whole - part)}</span></div>
        <div aria-hidden="true" className="grid grid-cols-10 gap-1 max-w-sm">{Array.from({ length: 100 }, (_, i) => <span key={i} className="aspect-square rounded-sm bg-zinc-800 overflow-hidden"><span className="block h-full bg-emerald-400 transition-[width]" style={{ width: `${Math.min(1, Math.max(0, percent - i)) * 100}%` }} /></span>)}</div>
        <p className="text-xs text-zinc-500">Each square = 1% of {model.wholeLabel.toLowerCase()}.</p>
      </div>
      <div className="space-y-5 p-4 rounded-xl border border-emerald-500/20 bg-zinc-950/30">
        <p className="text-[10px] font-bold tracking-widest text-emerald-300 uppercase">Change the quantities</p>
        <label className="block text-sm space-y-2" htmlFor={`${id}-part`}><span className="flex justify-between gap-2">{model.partLabel}<output>{n(part)}</output></span><input id={`${id}-part`} aria-label={model.partLabel} type="range" min="0" max={whole} step={model.discrete ? 1 : 'any'} value={part} onChange={e => { onInteract?.(); setPart(+e.target.value); }} className="w-full accent-emerald-400" /></label>
        <label className="block text-sm space-y-2" htmlFor={`${id}-whole`}><span className="flex justify-between gap-2">{model.wholeLabel}<output>{n(whole)}</output></span><input id={`${id}-whole`} aria-label={model.wholeLabel} type="range" min={Math.max(1, part)} max={model.maxWhole} step={model.discrete ? 1 : 'any'} value={whole} onChange={e => { onInteract?.(); setWhole(+e.target.value); }} className="w-full accent-sky-400" /></label>
        <button type="button" className="flex gap-2 items-center text-xs text-zinc-400" onClick={() => { onInteract?.(); setPart(model.part); setWhole(model.whole); }}><RotateCcw className="w-3 h-3" />Reset quantities</button>
      </div>
    </div>
    <div className="flex flex-wrap items-center gap-3 text-sm rounded-xl bg-zinc-900 p-3" aria-live="polite"><span className="text-zinc-400">Starting share <b className="text-zinc-200">{n(original)}%</b></span><ArrowRight className="w-4 h-4 text-emerald-400" /><span>Now <b className="text-emerald-300">{n(percent)}%</b></span><span className="text-zinc-400">{n(part)} ÷ {n(whole)} × 100</span></div>
  </div>;
}

export function EventsExploration({ model, initial = model, onInteract }: { model: EventsModel; initial?: EventsModel; onInteract?: () => void }) {
  const [events, setEvents] = useState(initial.events.map(e => e.positive));
  const positive = events.filter(Boolean).length;
  return <div className="space-y-5">
    <div className="flex flex-wrap items-baseline justify-between gap-3"><p className="text-sm text-zinc-300">{model.itemLabel} · tap any tile to change it</p><p aria-live="polite" className="text-3xl font-bold text-emerald-300 tabular-nums">{positive}<span className="text-base text-zinc-400"> / {events.length} {model.positiveLabel.toLowerCase()}</span></p></div>
    <div className="grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-12 gap-2">{model.events.map((e, i) => <button key={i} type="button" aria-label={`${e.label}: ${events[i] ? model.positiveLabel : model.negativeLabel}`} aria-pressed={events[i]} onClick={() => { onInteract?.(); setEvents(old => old.map((v, j) => j === i ? !v : v)); }} className={`rounded-xl border py-3 px-1 flex flex-col items-center gap-2 transition-colors ${events[i] ? 'border-emerald-400/40 bg-emerald-500/10 text-emerald-300' : 'border-amber-400/50 bg-amber-500/10 text-amber-300'}`}>{events[i] ? <Check aria-hidden="true" className="w-6 h-6" /> : <X aria-hidden="true" className="w-6 h-6" />}<span className="text-[11px]">{e.label}</span></button>)}</div>
    <div role="img" aria-label={`${n(100 * positive / events.length)} percent ${model.positiveLabel}`} className="h-5 rounded-full bg-amber-400/70 overflow-hidden"><div className="h-full bg-emerald-400 transition-[width]" style={{ width: `${100 * positive / events.length}%` }} /></div>
    <div className="flex flex-wrap justify-between gap-2 text-xs"><span className="text-emerald-200">✓ {model.positiveLabel}: {positive} ({n(100 * positive / events.length)}%)</span><span className="text-amber-200">× {model.negativeLabel}: {events.length - positive}</span></div>
    <button type="button" onClick={() => { onInteract?.(); setEvents(model.events.map(e => e.positive)); }} className="flex items-center gap-2 text-xs text-zinc-400"><RotateCcw className="w-3 h-3" />Reset timeline</button>
    <p className="text-xs text-zinc-500">Counts describe this illustrative timeline. They do not predict any downstream score or outcome.</p>
  </div>;
}
