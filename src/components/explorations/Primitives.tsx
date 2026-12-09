import React, { useId } from 'react';

export function Control({ label, value, min = 0, max, step = 1, display, onChange }: { label: string; value: number; min?: number; max: number; step?: number; display: string; onChange: (value: number) => void }) {
  const id = useId();
  return <div><div className="flex items-baseline justify-between gap-3 text-xs"><label htmlFor={id} className="font-medium text-zinc-300">{label}</label><output htmlFor={id} className="font-mono text-emerald-300 tabular-nums">{display}</output></div><input id={id} aria-label={label} type="range" min={min} max={max} step={step} value={value} onChange={event => onChange(Number(event.target.value))} className="mt-3 w-full accent-emerald-400 cursor-pointer" /></div>;
}
export function Metrics({ items }: { items: Array<{ label: string; value: string }> }) {
  return <div className="grid grid-cols-1 sm:grid-cols-3 gap-2" aria-live="polite">{items.map(item => <div key={item.label} className="rounded-xl border border-zinc-700/60 bg-zinc-950/40 p-3"><p className="text-[11px] text-zinc-400">{item.label}</p><p className="text-lg font-semibold text-zinc-100 mt-1 tabular-nums break-words">{item.value}</p></div>)}</div>;
}
