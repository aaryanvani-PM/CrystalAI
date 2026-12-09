import { RoutingExploration } from './RoutingExploration';
import { ContextIllustration } from './ContextIllustration';
import { SimulationExploration } from './SimulationExploration';
import { IllustrationExploration } from './IllustrationExploration';
import { InterfaceExploration } from './InterfaceExploration';
import { FinancialExploration } from './FinancialExploration';
import { DiceExploration } from './DiceExploration';
import React, { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Play } from 'lucide-react';
import type { InteractiveExploration } from '../../types/infographic';
import { exampleFrames, type ExampleFrame } from '../../utils/guidedExample';
import { RepresentationExample } from '../RepresentationExample';
import { NumericExploration } from './NumericExploration';
import { RatioExploration, EventsExploration } from './VisualModels';
import { StatesExploration } from './StatesExploration';
import { QueueExploration } from './QueueExploration';
import { PokerExploration } from './PokerExploration';
import { ScenarioExploration } from './ScenarioExploration';

export function ExamplePlayground({ exploration, presentation }: { exploration: InteractiveExploration; presentation?: 'context' }) {
  const model = exploration.model;
  const frames = useMemo(() => exampleFrames(model), [model]);
  const [step, setStep] = useState<number | null>(null);
  const [preset, setPreset] = useState<{ frame: ExampleFrame; revision: number } | null>(null);
  const apply = (index: number) => { setStep(index); setPreset(previous => ({ frame: frames[index], revision: (previous?.revision || 0) + 1 })); };
  // Manual interaction keeps the live visual but clears the preset's fixed caption.
  const explore = () => setStep(null);
  const initial = preset?.frame.model || model;
  let visual: React.ReactNode;
  if (model.kind === 'simulation') visual = <SimulationExploration model={model} />;
  else if (model.kind === 'illustration') visual = presentation === 'context' ? <ContextIllustration model={model} /> : <IllustrationExploration model={model} />;
  else if (model.kind === 'interface') visual = <InterfaceExploration model={model} />;
  else if (model.kind === 'loan' || model.kind === 'inflation' || model.kind === 'budget') visual = <FinancialExploration model={model} />;
  else if (model.kind === 'dice') visual = <DiceExploration model={model} />;
  else if (model.kind === 'routing') visual = <RoutingExploration model={model} />;
  else if (model.kind === 'queue') visual = <QueueExploration model={model} />;
  else if (model.kind === 'poker-decision') visual = <PokerExploration model={model} />;
  else if (model.kind === 'representation') visual = <RepresentationExample visual={model} onInteract={explore} initialBoundary={preset?.frame.boundary} />;
  else if (model.kind === 'ratio') visual = <RatioExploration model={model} onInteract={explore} initial={initial.kind === 'ratio' ? initial : model} />;
  else if (model.kind === 'events') visual = <EventsExploration model={model} onInteract={explore} initial={initial.kind === 'events' ? initial : model} />;
  else if (model.kind === 'states') visual = <StatesExploration model={model} onInteract={explore} initialIndex={preset?.frame.stateIndex} hideControls={step !== null} />;
  else if (model.kind === 'scenarios') visual = <ScenarioExploration model={model} />;
  else visual = <NumericExploration model={model} onInteract={explore} initial={initial.kind === model.kind ? initial : model} initialYear={preset?.frame.inspectedYear} />;
  return <div className="space-y-4">

    {frames.length > 0 && <div aria-label="Integrated example" className="border-l-2 border-emerald-400/60 pl-3 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0"><p className="text-sm font-semibold text-emerald-200">{exploration.example?.title || 'Walk through this example'}</p>{exploration.example?.context && <p className="mt-1 text-xs text-zinc-400 leading-relaxed">{exploration.example.context}</p>}</div>
        {step === null ? <button type="button" onClick={() => apply(0)} className="inline-flex items-center gap-2 min-h-10 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs font-medium text-emerald-200"><Play className="w-3.5 h-3.5" />{preset ? 'Replay example' : 'Walk through example'}</button> : <div className="flex items-center gap-2 shrink-0">
          <button type="button" aria-label="Previous example change" disabled={step === 0} onClick={() => apply(step - 1)} className="min-h-10 min-w-10 rounded-lg border border-zinc-700 text-zinc-300 disabled:opacity-30 flex items-center justify-center"><ArrowLeft className="w-4 h-4" /></button>
          <span className="text-[11px] tabular-nums text-zinc-500">{step + 1} / {frames.length}</span>
          <button type="button" onClick={() => step < frames.length - 1 ? apply(step + 1) : explore()} className="inline-flex items-center gap-2 min-h-10 rounded-lg bg-emerald-500/15 border border-emerald-500/40 px-3 py-2 text-xs text-emerald-200">{step < frames.length - 1 ? frames[step + 1].label : 'Explore freely'}<ArrowRight className="w-3.5 h-3.5" /></button>
        </div>}
      </div>
      {step !== null && <p role="status" aria-live="polite" className="text-sm leading-relaxed text-emerald-100">{frames[step].note}</p>}
      {step === null && preset && <p className="text-xs text-zinc-500">Exploring freely. Change the controls or replay the example.</p>}
    </div>}
    <div key={preset?.revision || 0}>{visual}</div>
    {frames.length === 0 && exploration.example && !presentation && <details className="text-xs text-zinc-400"><summary className="cursor-pointer">Example setup · {exploration.example.title}</summary><p className="mt-2 leading-relaxed">{exploration.example.context}</p></details>}
  </div>;
}
