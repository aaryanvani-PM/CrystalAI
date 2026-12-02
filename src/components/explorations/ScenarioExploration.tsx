import React, { useState } from 'react';
import { TrendingUp, TrendingDown, CircleCheck, CircleX, Shuffle, ArrowRight } from 'lucide-react';
import type { ScenarioModel } from '../../types/infographic';
const icons = { growth: TrendingUp, decline: TrendingDown, steady: CircleCheck, blocked: CircleX, change: Shuffle };
export function ScenarioExploration({ model }: { model: ScenarioModel }) {
  const [index, setIndex] = useState(0);
  const selected = model.options[index] || model.options[0];
  const Icon = icons[selected.signal];
  return <div className="space-y-4"><p className="text-xs font-medium text-zinc-300">{model.choiceLabel}</p><div className="flex flex-wrap gap-2" role="group" aria-label={model.choiceLabel}>{model.options.map((option, i) => <button type="button" key={option.id} aria-pressed={index === i} onClick={() => setIndex(i)} className={`rounded-xl border px-4 py-2 text-sm font-medium transition-colors ${index === i ? 'border-emerald-400/60 bg-emerald-500/15 text-emerald-200' : 'border-zinc-700 text-zinc-400 hover:text-zinc-100 hover:border-zinc-500'}`}>{option.label}</button>)}</div>
    <div className="grid md:grid-cols-[1fr_auto_1fr] items-center gap-4"><div className="space-y-3"><div className="rounded-xl border border-zinc-700 bg-zinc-900/50 p-4"><p className="text-[10px] font-bold uppercase tracking-widest text-zinc-500 mb-2">The condition</p><p className="text-base font-medium text-zinc-100">{selected.condition}</p></div><p className="text-sm text-zinc-400 leading-relaxed"><span className="font-medium text-zinc-200">Why: </span>{selected.mechanism}</p></div><ArrowRight aria-hidden="true" className="hidden md:block text-emerald-400 w-5 h-5" />
      <div aria-live="polite" className={`rounded-2xl border p-6 text-center transition-colors ${selected.signal === 'blocked' || selected.signal === 'decline' ? 'border-amber-500/30 bg-amber-500/5' : 'border-emerald-500/30 bg-emerald-500/5'}`}><Icon aria-hidden="true" className={`w-12 h-12 mx-auto mb-4 ${selected.signal === 'blocked' || selected.signal === 'decline' ? 'text-amber-300' : 'text-emerald-300'}`} /><p className="text-[10px] font-bold uppercase tracking-widest text-zinc-500 mb-2">What happens</p><p className="text-lg font-semibold text-zinc-100 leading-snug">{selected.outcome}</p></div></div>
    <p className="text-[11px] text-zinc-500">Qualitative scenarios · AI-authored examples, not calculated predictions</p>
  </div>;
}
