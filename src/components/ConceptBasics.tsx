import React, { useEffect, useRef, useState } from 'react';
import { BookOpen, Loader2 } from 'lucide-react';
import type { ConceptBasics as Basics } from '../types/infographic';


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
  return (
    <details open className="rounded-2xl border border-sky-500/25 bg-sky-500/5 p-4 group" aria-label="Concept basics">
      <summary className="cursor-pointer marker:text-sky-400"><h3 className="inline-block align-middle ml-1"><span className="block text-[10px] sm:text-[11px] font-bold tracking-[0.18em] uppercase text-sky-300 mb-1">The idea</span><span className="block text-lg sm:text-xl font-bold text-zinc-100">What is {basics.term}?</span></h3></summary>
      <div className="mt-3 space-y-4">
        <p className="text-base leading-relaxed text-zinc-100">{basics.meaning}</p>
        {error && <p role="alert" className="text-sm text-amber-200">{error}</p>}
        {(basics.terms.length > 0 || basics.distinction || basics.miniExample) && <details className="text-xs text-zinc-400"><summary className="cursor-pointer hover:text-sky-200">More context{basics.terms.length ? ` · ${basics.terms.length} key terms` : ''}</summary><div className="mt-3 space-y-3">
          {basics.terms.length > 0 && <dl className="grid sm:grid-cols-2 gap-3">{basics.terms.map(item => <div key={item.term}><dt className="font-medium text-sky-200">{item.term}</dt><dd className="mt-1 text-zinc-300 leading-relaxed">{item.meaning}</dd></div>)}</dl>}
          {basics.miniExample && <p className="leading-relaxed text-zinc-300">{basics.miniExample.before} {basics.miniExample.change} {basics.miniExample.after}</p>}
          {basics.distinction && <p className="border-l-2 border-amber-400/60 pl-3 leading-relaxed text-zinc-400">{basics.distinction}</p>}
        </div></details>}
      </div>
    </details>
  );
}
