import React from 'react';

type Node = { id: string; label: string; shortNote?: string };
type Step = { stepNumber: number; shortName: string; description: string; why: string; watchOut?: string; activeNodeIds: string[] };

/** A semantic, readable alternative to shrinking a spatial diagram on phones. */
export function GuidedFlowView({ nodes, edges, steps, currentStep, onStepChange }: {
  nodes: Node[]; edges: { from: string; to: string; verb: string }[]; steps: Step[];
  currentStep: number; onStepChange: (step: number) => void;
}) {
  const index = Math.max(0, steps.findIndex(s => s.stepNumber === currentStep));
  const active = steps[index];
  const names = new Map(nodes.map(n => [n.id, n.label]));
  if (!active) return null;
  return (
    <section className="lg:hidden space-y-4" aria-label="Guided explanation">
      <nav aria-label="Explanation steps" className="flex gap-2 overflow-x-auto pb-2">
        {steps.map((step, i) => <button key={step.stepNumber} type="button" onClick={() => onStepChange(step.stepNumber)} aria-current={step.stepNumber === active.stepNumber ? 'step' : undefined} className={`min-h-11 shrink-0 px-3 rounded-xl text-sm border ${step.stepNumber === active.stepNumber ? 'bg-blue-600 border-blue-500 text-white' : 'bg-zinc-900 border-zinc-700 text-zinc-300'}`}>{i + 1}. {step.shortName}</button>)}
      </nav>
      <article aria-live="polite" className="rounded-2xl border border-blue-500/30 bg-blue-500/5 p-4 space-y-4">
        <p className="text-xs text-blue-300">Step {index + 1} of {steps.length}</p>
        <h3 className="text-lg font-semibold">{active.shortName}</h3>
        <div className="flex flex-wrap gap-2">{nodes.filter(n => active.activeNodeIds.includes(n.id)).map(n => <span key={n.id} className="border border-blue-400/30 bg-blue-500/10 rounded-lg px-3 py-2 text-sm">{n.label}{n.shortNote && <span className="block text-xs text-zinc-400 mt-1">{n.shortNote}</span>}</span>)}</div>
        {edges.filter(e => active.activeNodeIds.includes(e.from)).map((edge, i) => <div key={i} className="border-l-2 border-blue-500/40 pl-3 text-sm"><p className="text-blue-300">↓ {edge.verb}</p><p className="mt-1 text-zinc-200">{names.get(edge.to)}</p></div>)}
        <p className="text-base text-zinc-100 leading-relaxed">{active.description}</p>
        {active.why && <div className="space-y-1"><h4 className="text-sm font-semibold text-emerald-300">Why it matters</h4><p className="text-sm leading-relaxed text-zinc-300">{active.why}</p></div>}
        {active.watchOut && <div className="space-y-1"><h4 className="text-sm font-semibold text-amber-300">Watch out</h4><p className="text-sm leading-relaxed text-zinc-300">{active.watchOut}</p></div>}
        <div className="flex justify-between gap-2 pt-2">
          <button type="button" disabled={index === 0} onClick={() => onStepChange(steps[index - 1].stepNumber)} className="min-h-11 px-4 rounded-xl border border-zinc-700 disabled:opacity-30 text-sm">Previous step</button>
          <button type="button" onClick={() => onStepChange(steps[(index + 1) % steps.length].stepNumber)} className="min-h-11 px-4 rounded-xl bg-blue-600 text-sm font-medium">{index === steps.length - 1 ? 'Start again' : 'Next step'}</button>
        </div>
      </article>
      <details className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-4 text-sm">
        <summary className="cursor-pointer font-medium min-h-6">See all connections ({edges.length})</summary>
        <ul className="mt-3 space-y-3">{edges.map((edge, i) => <li key={i} className="border-l-2 border-zinc-700 pl-3 leading-relaxed"><span>{names.get(edge.from)}</span><span className="block text-blue-300">↓ {edge.verb}</span><span>{names.get(edge.to)}</span></li>)}</ul>
      </details>
    </section>
  );
}
