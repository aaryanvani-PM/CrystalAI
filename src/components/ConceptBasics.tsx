import React, { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowRight, BookOpen, Loader2, Circle, Shuffle, CircleCheck } from 'lucide-react';
import type { ConceptBasics as Basics } from '../types/infographic';
import { RepresentationExample } from './RepresentationExample';
import { canIllustrateRepresentation } from '../utils/representation';

export function ConceptBasics({ basics, onGenerate }: { basics?: Basics; onGenerate?: (signal: AbortSignal) => Promise<void> }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pending = useRef<AbortController | null>(null);
  useEffect(() => () => pending.current?.abort(), []);
  const generate = async () => {
    if (!onGenerate || pending.current) return;
    const controller = new AbortController();
    pending.current = controller;
    setLoading(true); setError(null);
    try { await onGenerate(controller.signal); }
    catch (error) { if (!controller.signal.aborted) setError(error instanceof Error ? error.message : 'The basics could not be created. Try again.'); }
    finally { if (!controller.signal.aborted) { setLoading(false); pending.current = null; } }
  };
  if (!basics) return onGenerate ? (
    <section aria-label="Learn the basics" className="rounded-2xl border border-zinc-700/70 bg-zinc-900/60 p-4 space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div><p className="text-sm font-semibold text-zinc-100">New to this topic?</p><p className="mt-1 text-sm text-zinc-400">Start with the meaning, key terms, and a tiny visual example.</p></div>
        <button type="button" disabled={loading} onClick={generate} className="flex gap-2 items-center self-start shrink-0 rounded-xl border border-sky-500/40 bg-sky-500/10 px-3 py-2 text-sm text-sky-200 hover:bg-sky-500/20 disabled:opacity-60">{loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <BookOpen className="w-4 h-4" />}{loading ? 'Explaining the basics…' : 'Explain the basics'}</button>
      </div>
      {loading && <p role="status" className="text-xs text-zinc-400">Creating the introduction. Your visual stays as it is.</p>}
      {error && <p role="alert" className="text-sm text-amber-200">{error}</p>}
    </section>
  ) : null;
  const frames = [
    { label: 'Before', text: basics.miniExample.before, Icon: Circle },
    { label: 'What changes', text: basics.miniExample.change, Icon: Shuffle },
    { label: 'After', text: basics.miniExample.after, Icon: CircleCheck },
  ];
  const canUpgrade = !basics.visual && onGenerate && canIllustrateRepresentation(basics.term, basics.meaning);
  return (
    <details open className="rounded-2xl border border-sky-500/25 bg-sky-500/5 p-4 group" aria-label="Concept basics">
      <summary className="cursor-pointer text-sm font-semibold text-sky-200">Start here · What does “{basics.term}” mean?</summary>
      <div className="mt-3 space-y-4">
        <p className="text-base leading-relaxed text-zinc-100">{basics.meaning}</p>
        {basics.visual ? <RepresentationExample visual={basics.visual} /> : canUpgrade ? <div className="rounded-xl border border-zinc-700/70 bg-[#10151e] p-4 space-y-2"><p className="text-sm text-zinc-300">See how district populations change representation.</p><button type="button" onClick={generate} disabled={loading} className="flex gap-2 items-center rounded-lg border border-sky-500/40 bg-sky-500/10 px-3 py-2 text-xs text-sky-200 disabled:opacity-60">{loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Shuffle className="w-4 h-4" />}{loading ? 'Building the visual…' : 'Make this example visual'}</button></div> : <figure aria-label="Illustrative before and after example" className="space-y-2">
          <figcaption className="text-xs text-zinc-400">A tiny example · illustrative</figcaption>
          <ol className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {frames.map(({ Icon, ...frame }, index) => <li key={frame.label} className="relative rounded-xl border border-zinc-700/70 bg-[#111820] p-3"><Icon aria-hidden="true" className="w-5 h-5 text-sky-300 mb-2" /><p className="text-xs font-semibold text-sky-300">{frame.label}</p><p className="mt-1.5 text-sm leading-relaxed text-zinc-200">{frame.text}</p>{index < 2 && <><ArrowRight aria-hidden="true" className="hidden sm:block absolute -right-3 top-1/2 z-10 h-4 w-4 text-sky-400" /><ArrowDown aria-hidden="true" className="sm:hidden absolute -bottom-3 left-1/2 z-10 h-4 w-4 text-sky-400" /></>}</li>)}
          </ol>
        </figure>}
        {error && <p role="alert" className="text-sm text-amber-200">{error}</p>}
        {(basics.terms.length > 0 || basics.distinction || canUpgrade) && <details className="text-xs text-zinc-400"><summary className="cursor-pointer hover:text-sky-200">More context{basics.terms.length ? ` · ${basics.terms.length} key terms` : ''}</summary><div className="mt-3 space-y-3">
          {basics.terms.length > 0 && <dl className="grid sm:grid-cols-2 gap-3">{basics.terms.map(item => <div key={item.term}><dt className="font-medium text-sky-200">{item.term}</dt><dd className="mt-1 text-zinc-300 leading-relaxed">{item.meaning}</dd></div>)}</dl>}
          {canUpgrade && <p className="leading-relaxed text-zinc-300">{basics.miniExample.before} {basics.miniExample.change} {basics.miniExample.after}</p>}
          {basics.distinction && <p className="border-l-2 border-amber-400/60 pl-3 leading-relaxed text-zinc-400">{basics.distinction}</p>}
        </div></details>}
      </div>
    </details>
  );
}
