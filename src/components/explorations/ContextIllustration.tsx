import React, { useState } from 'react';
import type { IllustrationModel } from '../../types/visualLab';
import { IllustrationScene } from './IllustrationScene';
/** Lead with the picture; retain condition changes and inspection without repeating the lab chrome. */
export function ContextIllustration({ model }: { model: IllustrationModel }) {
  const [index, setIndex] = useState(0), [partId, setPartId] = useState<string>();
  const part = model.parts?.find(p => p.id === partId);
  return <div className="space-y-3">
    <IllustrationScene model={model} index={index} selectedPart={partId} onSelectPart={setPartId} />
    <p className="text-sm leading-relaxed text-zinc-300">{model.states[index].caption}</p>
    <div role="group" aria-label={model.controlLabel} className="flex flex-wrap gap-2">{model.states.map((state, i) => <button key={state.id} type="button" aria-pressed={i === index} onClick={() => setIndex(i)} className={`min-h-10 rounded-xl border px-3 py-2 text-sm ${index === i ? 'border-emerald-500/60 bg-emerald-500/10 text-emerald-200' : 'border-zinc-700 text-zinc-400'}`}>{state.label}</button>)}</div>
    {part && <div role="status" className="border-l-2 border-emerald-400/60 pl-3"><p className="text-sm font-medium text-emerald-200">{part.label}</p><p className="text-xs leading-relaxed text-zinc-400 mt-1">{part.explanation}</p><button type="button" onClick={() => setPartId(undefined)} className="mt-1 text-xs text-zinc-500 underline">Show all parts</button></div>}
  </div>;
}
