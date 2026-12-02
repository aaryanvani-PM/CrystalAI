import React, { useEffect, useRef, useState } from 'react';
import { Loader2, SlidersHorizontal } from 'lucide-react';
import type { MinimalInfographicData } from '../types/infographic';
import { getExploration } from '../utils/exploration';
import { RepresentationExample } from './RepresentationExample';
import { NumericExploration } from './explorations/NumericExploration';
import { ScenarioExploration } from './explorations/ScenarioExploration';
import { SectionHeading } from './SectionHeading';
import { RatioExploration, EventsExploration } from './explorations/VisualModels';
import { StatesExploration } from './explorations/StatesExploration';

export function ExplorationPanel({ data, onGenerate }: { data: MinimalInfographicData; onGenerate?: (signal: AbortSignal) => Promise<void> }) {
  const exploration = getExploration(data);
  const [loading, setLoading] = useState(false), [error, setError] = useState<string | null>(null);
  const pending = useRef<AbortController | null>(null);
  useEffect(() => () => pending.current?.abort(), []);
  const generate = async () => {
    if (!onGenerate || pending.current) return;
    const controller = new AbortController(); pending.current = controller; setLoading(true); setError(null);
    try { await onGenerate(controller.signal); }
    catch (error) { if (!controller.signal.aborted) setError(error instanceof Error ? error.message : 'The exploration could not be created. Try again.'); }
    finally { if (!controller.signal.aborted) { pending.current = null; setLoading(false); } }
  };
  if (!exploration && !onGenerate) return null;
  return <section aria-label="Interactive exploration" className="rounded-2xl border border-emerald-500/25 bg-emerald-500/[0.035] p-4 sm:p-5 space-y-4">
    <SectionHeading eyebrow="Try it yourself" title={exploration?.title || 'Change something. See what happens.'} tone="emerald" />
    {exploration ? <><div key={JSON.stringify(exploration.model)}>{exploration.model.kind === 'representation' ? <RepresentationExample visual={exploration.model} /> : exploration.model.kind === 'ratio' ? <RatioExploration model={exploration.model} /> : exploration.model.kind === 'events' ? <EventsExploration model={exploration.model} /> : exploration.model.kind === 'states' ? <StatesExploration model={exploration.model} /> : exploration.model.kind === 'scenarios' ? <ScenarioExploration model={exploration.model} /> : <NumericExploration model={exploration.model} />}</div><details className="text-xs text-zinc-400"><summary className="cursor-pointer">About this visual & assumptions</summary><p className="mt-2">{exploration.question}</p><ul className="mt-2 list-disc pl-4 space-y-1">{exploration.assumptions.map((item, i) => <li key={i}>{item}</li>)}</ul></details></> : <><p className="text-sm text-zinc-400">Add controls and a visual experiment suited to this concept.</p><button type="button" onClick={generate} disabled={loading} className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 text-sm text-emerald-200 disabled:opacity-60">{loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <SlidersHorizontal className="w-4 h-4" />}{loading ? 'Creating the experiment…' : 'Add interactive exploration'}</button>{error && <p role="alert" className="text-sm text-amber-200">{error}</p>}</>}
  </section>;
}
