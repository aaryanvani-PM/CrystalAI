import React, { useId, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import type { CompoundInterestModel, DecayModel, ProportionalModel } from '../../types/infographic';
import { compoundSeries, decaySeries, proportionalSeries } from '../../utils/exploration';
import { LinePlot } from './LinePlot';
import { CompoundYear } from './CompoundYear';
import { CompoundChallenge } from './CompoundChallenge';

const number = (value: number, compact = false) => new Intl.NumberFormat('en', { maximumFractionDigits: compact ? 1 : 2, notation: compact ? 'compact' : 'standard' }).format(value);
function Control({ label, value, min = 0, max, step = 1, display, onChange }: { label: string; value: number; min?: number; max: number; step?: number; display: string; onChange: (value: number) => void }) {
  const id = useId();
  return <div><div className="flex items-baseline justify-between gap-3 text-xs"><label htmlFor={id} className="font-medium text-zinc-300">{label}</label><output htmlFor={id} className="font-mono text-emerald-300 tabular-nums">{display}</output></div><input id={id} aria-label={label} type="range" min={min} max={max} step={step} value={value} onChange={event => onChange(Number(event.target.value))} className="mt-3 w-full accent-emerald-400 cursor-pointer" /></div>;
}
function Metrics({ items }: { items: Array<{ label: string; value: string }> }) {
  return <div className="grid grid-cols-1 sm:grid-cols-3 gap-2" aria-live="polite">{items.map(item => <div key={item.label} className="rounded-xl border border-zinc-700/60 bg-zinc-950/40 p-3"><p className="text-[11px] text-zinc-400">{item.label}</p><p className="text-lg font-semibold text-zinc-100 mt-1 tabular-nums break-words">{item.value}</p></div>)}</div>;
}
export function NumericExploration({ model, initial = model, initialYear = 2, onInteract }: { model: CompoundInterestModel | DecayModel | ProportionalModel; initial?: CompoundInterestModel | DecayModel | ProportionalModel; initialYear?: number; onInteract?: () => void }) {
  const [state, setState] = useState(initial);
  const [selectedYear, setSelectedYear] = useState(initialYear);
  const update = (next: typeof state) => { onInteract?.(); setState(next); };
  const inspectYear = (year: number) => { onInteract?.(); setSelectedYear(year); };
  let controls: React.ReactNode, chart: React.ReactNode, metrics: React.ReactNode, mechanism: React.ReactNode, challenge: React.ReactNode, takeaway: string, formula: string;
  if (state.kind === 'compound-interest') {
    const format = (value: number, compact = false) => new Intl.NumberFormat('en', { style: 'currency', currency: state.currency, minimumFractionDigits: 0, maximumFractionDigits: compact ? 1 : 2, notation: compact ? 'compact' : 'standard' }).format(value);
    const points = compoundSeries(state), last = points[points.length - 1];
    controls = <><Control label="Annual interest rate" value={state.annualRate} max={30} step={0.25} display={`${number(state.annualRate)}%`} onChange={annualRate => update({ ...state, annualRate })} /><Control label="Years invested" value={state.years} min={1} max={60} display={`${state.years} years`} onChange={years => update({ ...state, years })} /><Control label="Starting amount" value={state.principal} max={Math.min(1e7, Math.max(10000, model.kind === 'compound-interest' ? model.principal * 2 : 10000))} display={format(state.principal)} onChange={principal => update({ ...state, principal })} /></>;
    chart = <LinePlot points={points.map(point => ({ x: point.x, values: [point.compound, point.simple] }))} selectedIndex={Math.min(selectedYear, state.years)} onSelect={inspectYear} series={[{ label: 'Compound interest', color: '#34d399' }, { label: 'Simple interest', color: '#fbbf24', dashed: true }]} xLabel="Year" yLabel={`Balance (${state.currency})`} formatY={format} />;
    mechanism = <CompoundYear model={state} year={selectedYear} onSelect={inspectYear} format={format} />;
    if (model.kind === 'compound-interest') challenge = <CompoundChallenge baseline={model} current={state} />;
    metrics = <Metrics items={[{ label: `Compound balance · year ${state.years}`, value: format(last.compound) }, { label: 'Interest earned', value: format(last.compound - state.principal) }, { label: 'Extra over simple interest', value: format(last.compound - last.simple) }]} />;
    takeaway = state.annualRate === 0 || state.principal === 0 ? 'With these inputs, no interest accumulates.' : `At ${number(state.annualRate)}% for ${state.years} years, compounding adds ${format(last.compound - last.simple)} more than simple interest on the same starting amount.`;
    formula = 'Compound: P × (1 + r/100)^years. Simple: P × (1 + r/100 × years). Annual compounding; no further deposits, withdrawals, fees, or taxes.';
  } else if (state.kind === 'decay') {
    const format = (value: number, compact = false) => `${number(value, compact)} ${state.amountUnit}`;
    const points = decaySeries(state), last = points[points.length - 1];
    controls = <><Control label="Half-life" value={state.halfLife} min={0.1} max={100} step={0.1} display={`${number(state.halfLife)} ${state.timeUnit}`} onChange={halfLife => update({ ...state, halfLife })} /><Control label="Elapsed time" value={state.duration} min={1} max={200} display={`${number(state.duration)} ${state.timeUnit}`} onChange={duration => update({ ...state, duration })} /><Control label="Starting amount" value={state.initial} max={Math.min(1e6, Math.max(1000, model.kind === 'decay' ? model.initial * 2 : 1000))} display={format(state.initial)} onChange={initial => update({ ...state, initial })} /></>;
    chart = <LinePlot points={points.map(point => ({ x: point.x, values: [point.remaining] }))} series={[{ label: state.amountLabel, color: '#38bdf8' }]} xLabel={`Time (${state.timeUnit})`} yLabel={state.amountUnit} formatY={format} />;
    metrics = <Metrics items={[{ label: 'Starting amount', value: format(state.initial) }, { label: 'Remaining', value: format(last.remaining) }, { label: 'Amount decreased', value: format(state.initial - last.remaining) }]} />;
    takeaway = `After ${number(state.duration / state.halfLife)} half-lives, ${format(last.remaining)} remains in this illustrative model.`;
    formula = 'Remaining = initial amount × 2^(−elapsed time / half-life). The half-life is constant throughout this illustration.';
  } else {
    const format = (value: number, compact = false) => `${number(value, compact)} ${state.outputUnit}`;
    const points = proportionalSeries(state);
    controls = <><Control label={state.inputLabel} value={state.input} max={state.maxInput} step={0.1} display={`${number(state.input)} ${state.inputUnit}`} onChange={input => update({ ...state, input })} /><Control label={state.coefficientLabel} value={state.coefficient} max={Math.min(1000, Math.max(10, model.kind === 'proportional' ? model.coefficient * 2 : 10))} step={0.1} display={`${number(state.coefficient)} ${state.coefficientUnit}`} onChange={coefficient => update({ ...state, coefficient })} /></>;
    chart = <LinePlot points={points.map(point => ({ x: point.x, values: [point.output] }))} selectedIndex={points.findIndex(point => point.x === state.input)} onSelect={index => update({ ...state, input: points[index].x })} series={[{ label: state.outputLabel, color: '#a78bfa' }]} xLabel={`${state.inputLabel} (${state.inputUnit})`} yLabel={state.outputUnit} formatY={format} />;
    metrics = <Metrics items={[{ label: state.inputLabel, value: `${number(state.input)} ${state.inputUnit}` }, { label: state.coefficientLabel, value: `${number(state.coefficient)} ${state.coefficientUnit}` }, { label: state.outputLabel, value: format(state.input * state.coefficient) }]} />;
    takeaway = `${state.outputLabel} = ${number(state.input)} × ${number(state.coefficient)} = ${format(state.input * state.coefficient)}.`;
    formula = 'Output = input × coefficient. This is a proportional model; it applies only under the stated assumptions.';
  }
  return <div className="space-y-4">{challenge}<div className="grid lg:grid-cols-[minmax(0,1fr)_240px] gap-5 items-start"><div className="min-w-0">{chart}</div><div className="space-y-5 rounded-xl border border-emerald-500/15 bg-zinc-950/25 p-4"><p className="text-[10px] font-bold uppercase tracking-widest text-emerald-300">Change the inputs</p>{controls}<button type="button" onClick={() => { update(model); setSelectedYear(2); }} className="flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white"><RotateCcw className="w-3 h-3" />Reset inputs</button></div></div>{mechanism}{metrics}<p className="text-sm leading-relaxed text-emerald-100 border-l-2 border-emerald-400/60 pl-3">{takeaway}</p><details className="text-xs text-zinc-400"><summary className="cursor-pointer">How this is calculated</summary><p className="mt-2 leading-relaxed">{formula}</p></details></div>;
}
