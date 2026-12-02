import React, { useId } from 'react';
import { ArrowRight } from 'lucide-react';
import type { CompoundInterestModel } from '../../types/infographic';
import { compoundYear } from '../../utils/exploration';

export function CompoundYear({ model, year, onSelect, format }: { model: CompoundInterestModel; year: number; onSelect: (year: number) => void; format: (value: number) => string }) {
  const id = useId();
  const detail = compoundYear(model, year);
  const frames = [{ label: 'Opening balance', value: detail.opening }, { label: 'Interest this year', value: detail.interest }, { label: 'Closing balance', value: detail.closing }];
  return <section aria-label="One year of compounding" className="rounded-xl border border-emerald-400/20 bg-emerald-500/5 p-3 sm:p-4 space-y-3">
    <div className="flex flex-wrap items-center justify-between gap-2"><h4 className="text-sm font-semibold text-emerald-100">See where the growth comes from</h4><span className="text-[11px] text-zinc-500">Amounts rounded for display</span></div>
    <div className="grid sm:grid-cols-[auto_1fr_auto] items-center gap-2 text-xs"><label htmlFor={id} className="text-zinc-300">Inspect year</label><input id={id} aria-label="Inspect compounding year" type="range" min="0" max={model.years} step="1" value={detail.year} onChange={event => onSelect(Number(event.target.value))} className="w-full accent-emerald-400 cursor-pointer" /><output htmlFor={id} className="font-mono text-emerald-300">{detail.year === 0 ? 'Starting point' : `Year ${detail.year}`}</output></div>
    <ol className="grid grid-cols-1 sm:grid-cols-3 gap-2">{frames.map((frame, index) => <li key={frame.label} className="relative rounded-lg border border-zinc-700/60 bg-zinc-950/40 p-3"><p className="text-[11px] text-zinc-400">{frame.label}</p><p className="mt-1 text-lg font-semibold tabular-nums text-zinc-100">{format(frame.value)}</p>{index < 2 && <ArrowRight aria-hidden="true" className="hidden sm:block absolute -right-2.5 top-1/2 w-4 h-4 text-emerald-400 z-10" />}</li>)}</ol>
    <p aria-live="polite" className="text-sm text-zinc-300 leading-relaxed">{detail.year === 0 ? 'No time has passed yet. The opening and closing balances are the starting amount.' : detail.interest === 0 ? 'With these inputs, no interest is earned this year.' : <>{format(detail.interest)} interest = <span className="text-sky-300">{format(detail.onPrincipal)} on the starting amount</span> + <span className="text-emerald-300">{format(detail.onPastInterest)} on past interest</span>. {detail.onPastInterest > 0 ? 'That extra interest is compounding in action.' : 'Move to a later year to see past interest earn more interest.'}</>}</p>
  </section>;
}
