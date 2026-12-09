import React from 'react';
import type { MinimalInfographicData } from '../types/infographic';
import { SafeExploration } from './explorations/SafeExploration';
export function SupportingViews({ data }: { data: MinimalInfographicData }) {
  if (!data.supportingViews?.length) return null;
  return <div className="space-y-8">{data.supportingViews.map(view => <section key={view.id} aria-label={view.title} className="space-y-4 border-t border-zinc-800 pt-6"><div><p className="text-[11px] uppercase tracking-wider text-emerald-400">{view.purpose === 'context' ? 'Connect the idea' : view.purpose === 'comparison' ? 'Compare and understand' : 'Look closer'}</p><h3 className="mt-1 text-lg font-semibold text-zinc-100">{view.title}</h3><p className="mt-1 text-sm leading-relaxed text-zinc-400">{view.why}</p></div><SafeExploration exploration={view.exploration} /><details className="text-xs text-zinc-400"><summary className="cursor-pointer">Assumptions for this view</summary><ul className="mt-2 list-disc pl-4 space-y-1">{view.exploration.assumptions.map((a, i) => <li key={i}>{a}</li>)}</ul></details></section>)}</div>;
}
