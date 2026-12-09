import React from 'react';
import type { MinimalInfographicData } from '../types/infographic';
import { SafeExploration } from './explorations/SafeExploration';
export function SupportingViews({ data, position }: { data: MinimalInfographicData; position?: 'before' | 'after' }) {
  const views = (data.supportingViews || []).filter(view => !position || (position === 'before' ? view.purpose === 'context' : view.purpose !== 'context'));
  if (!views.length) return null;
  return <div className="space-y-8">{views.map(view => <section key={view.id} aria-label={view.title} className="space-y-4 border-t border-zinc-800 pt-6"><div><p className="text-[11px] uppercase tracking-wider text-emerald-400">{view.purpose === 'context' ? 'The big picture' : view.purpose === 'comparison' ? 'Compare and understand' : 'Look closer'}</p><h3 className="mt-1 text-lg font-semibold text-zinc-100">{view.title}</h3>{view.purpose !== 'context' && <p className="mt-1 text-sm leading-relaxed text-zinc-400">{view.why}</p>}</div><SafeExploration exploration={view.exploration} presentation={view.purpose === 'context' ? 'context' : undefined} /><details className="text-xs text-zinc-400"><summary className="cursor-pointer">Assumptions for this view</summary><p className="mt-2 leading-relaxed">{view.why}</p><ul className="mt-2 list-disc pl-4 space-y-1">{view.exploration.assumptions.map((a, i) => <li key={i}>{a}</li>)}</ul></details></section>)}</div>;
}
