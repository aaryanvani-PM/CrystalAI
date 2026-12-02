import React, { useId, useState } from 'react';
import { Equal, Landmark, RotateCcw, ArrowRight } from 'lucide-react';
import type { RepresentationVisual } from '../types/infographic';
import { representationAtBoundary } from '../utils/representation';

const format = (value: number) => new Intl.NumberFormat('en', { maximumFractionDigits: 1 }).format(value);

export function RepresentationExample({ visual, initialBoundary, onInteract }: { visual: RepresentationVisual; initialBoundary?: number; onInteract?: () => void }) {
  const start = visual.districts[0].population / (visual.districts[0].population + visual.districts[1].population) * 100;
  const [boundary, setBoundary] = useState(initialBoundary ?? start);
  const move = (next: number) => { onInteract?.(); setBoundary(next); };
  const clip = useId().replace(/:/g, '');
  const state = representationAtBoundary(visual, boundary);
  const boundaryX = 12 + state.boundary * 408;
  return (
    <figure aria-label="District population and representation example" className="rounded-xl border border-zinc-700/70 bg-[#10151e] p-3 sm:p-4 space-y-3">
      <figcaption className="flex flex-wrap items-center justify-between gap-2"><span className="text-sm font-semibold text-zinc-100">Same two seats. Different boundaries.</span><span className="text-[11px] text-zinc-400">Illustrative · 1 representative per district</span></figcaption>
      <div className="grid md:grid-cols-2 gap-4 items-center">
        <div className="min-w-0">
          <svg role="img" aria-label={`Illustrative districts: ${visual.districts[0].name} has ${format(state.populations[0])} people; ${visual.districts[1].name} has ${format(state.populations[1])}. One representative each.`} viewBox="0 0 432 166" className="w-full">
            <defs><clipPath id={clip}><rect x="12" y="20" width="408" height="126" rx="8" /></clipPath></defs>
            <g clipPath={`url(#${clip})`}>
              <rect x="12" y="20" width="408" height="126" fill="#a78bfa" fillOpacity="0.15" />
              <rect x="12" y="20" width={boundaryX - 12} height="126" fill="#38bdf8" fillOpacity="0.2" className="transition-all duration-500 motion-reduce:transition-none" />
              {Array.from({ length: 60 }, (_, index) => { const x = 29 + (index % 12) * 34, y = 34 + Math.floor(index / 12) * 23; return <g key={index} fill={x < boundaryX ? '#7dd3fc' : '#c4b5fd'} aria-hidden="true"><circle cx={x} cy={y} r="3.3" /><rect x={x - 4} y={y + 5} width="8" height="7" rx="2.5" /></g>; })}
              <g style={{ transform: `translateX(${boundaryX}px)` }} className="transition-transform duration-500 motion-reduce:transition-none"><line y1="20" y2="146" stroke="#f8fafc" strokeWidth="2" strokeDasharray="5 4" /><rect x="-7" y="72" width="14" height="25" rx="6" fill="#e2e8f0" /><path d="M-2 80v9M2 80v9" stroke="#475569" /></g>
            </g>
            <rect x="12" y="20" width="408" height="126" rx="8" fill="none" stroke="#475569" />
          </svg>
          <div className="flex justify-between text-[11px] text-zinc-400"><span>1 person symbol ≈ {format(state.total / 60)} people</span><span>Conceptual map</span></div>
          <label className="block mt-3 text-xs text-zinc-300">Move the boundary<input aria-label="Move the district boundary" type="range" min={100 / state.total} max={100 - 100 / state.total} step="any" value={boundary} onChange={event => move(Number(event.target.value))} className="block w-full mt-2 accent-sky-400 cursor-pointer" /></label>
          <p className="mt-1 text-[11px] text-zinc-500">People stay put. Their district changes.</p>
        </div>
        <div className="space-y-3 min-w-0">
          <p className="text-[11px] uppercase tracking-wider text-zinc-400">Representation per person</p>
          {visual.districts.map((district, index) => <div key={district.name} className="space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-xs"><span className={index === 0 ? 'font-semibold text-sky-300' : 'font-semibold text-violet-300'}>{district.name}</span><span className="flex items-center gap-1 text-zinc-400"><Landmark className="w-3 h-3" aria-hidden="true" />1 seat</span></div>
            <p className="text-sm text-zinc-100"><strong className="tabular-nums">{format(state.populations[index])}</strong> <span className="text-zinc-400">people per representative</span></p>
            <div className="h-2 rounded-full bg-zinc-800 overflow-hidden" aria-hidden="true"><div style={{ width: `${state.barWidths[index]}%` }} className={`h-full rounded-full transition-[width] duration-500 motion-reduce:transition-none ${index === 0 ? 'bg-sky-400' : 'bg-violet-400'}`} /></div>
          </div>)}
          <p role="status" aria-live="polite" className={`rounded-lg px-3 py-2 text-xs leading-relaxed ${state.equal ? 'bg-emerald-500/10 text-emerald-200' : 'bg-amber-400/10 text-amber-200'}`}>{state.equal ? 'Equal population → equal representation per person.' : state.ratio < 1.01 ? 'Nearly equal representation per person (less than 1% difference).' : `${visual.districts[state.advantagedIndex].name}: ${Number.isInteger(state.ratio) ? '' : '≈'}${new Intl.NumberFormat('en', { maximumFractionDigits: 2 }).format(state.ratio)}× as much representation per person as ${visual.districts[1 - state.advantagedIndex].name}.`}</p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2 border-t border-zinc-800 pt-3">
        <button type="button" onClick={() => move(start)} aria-pressed={boundary === start} className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 px-3 py-2 text-xs text-zinc-300 hover:bg-zinc-800"><RotateCcw className="w-3 h-3" />Before</button>
        <ArrowRight aria-hidden="true" className="w-3.5 h-3.5 text-zinc-500" />
        <button type="button" onClick={() => move(50)} aria-pressed={state.equal} className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-200 hover:bg-emerald-500/20"><Equal className="w-3 h-3" />Equalize populations</button>
        <span className="text-[11px] text-zinc-500">Same total population · same two seats</span>
      </div>
    </figure>
  );
}
