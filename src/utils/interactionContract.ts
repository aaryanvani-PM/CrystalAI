import {z} from 'zod';
import type {InteractiveExploration} from '../types/infographic';
import {simulationFrame} from './simulation';
export const interactionContractSchema=z.strictObject({
  mode:z.enum(['parameter','state-change','routing','decision','calculation','inspection']),
  action:z.string().trim().min(1).max(160),outcome:z.string().trim().min(1).max(160),reason:z.string().trim().min(1).max(180),
  controlIds:z.array(z.string().min(1).max(48)).max(3),markIds:z.array(z.string().min(1).max(48)).max(8),
});
export type InteractionContract=z.infer<typeof interactionContractSchema>;
const numericKinds=new Set(['compound-interest','loan','inflation','budget','decay','ratio','proportional','representation','dice','events','queue']);
/** Evidence concerns observable behavior, not whether the scientific claim is true. */
export function interactionIssues(exploration:InteractiveExploration,contract:InteractionContract):string[]{
  const m=exploration.model,issues:string[]=[];
  if(contract.mode==='routing'&&m.kind!=='routing')issues.push('Routing needs the working dispatch lab, not highlighted arrows.');
  if(contract.mode==='decision'&&m.kind!=='poker-decision')issues.push('This decision requires the supported stateful decision tool.');
  if(contract.mode==='calculation'&&!numericKinds.has(m.kind)&&m.kind!=='simulation')issues.push('A calculation needs computed values, not a diagram of numbers.');
  if(contract.mode==='calculation'&&m.kind==='simulation'&&!m.readouts.length&&!m.plot)issues.push('A calculation must expose its computed result through a readout or linked plot.');
  if(contract.mode==='parameter'&&m.kind!=='simulation'&&!numericKinds.has(m.kind))issues.push('A parameter experiment needs adjustable inputs with computed visible effects.');
  if(contract.mode==='state-change'){
    if(m.kind!=='illustration'&&m.kind!=='interface'&&m.kind!=='routing')issues.push('State changes need actual illustrated geometry or a working interface.');
    if(m.kind==='illustration'){
      const signatures=m.states.map(s=>JSON.stringify(s.marks.filter(mark=>mark.type!=='text').map(({opacity,...mark})=>mark)));
      if(new Set(signatures).size<2)issues.push('State-change contract only changes opacity; change geometry, path, direction or actual object state.');
    }
  }
  if(m.kind==='simulation'&&contract.mode==='parameter'){
    if(!contract.controlIds.length)issues.push('Name the actual cause/effect input IDs.');
    for(const id of contract.controlIds){
      const input=m.inputs.find(i=>i.id===id);if(!input){issues.push(`Unknown control ${id}.`);continue;}
      const targets=contract.markIds.length?contract.markIds:m.bindings.filter(b=>b.property!=='opacity').map(b=>b.markId);
      let moved=false;
      const initial=simulationFrame(m,{[id]:input.min});
      for(const fraction of [.25,.5,.75,1]){
        const frame=simulationFrame(m,{[id]:input.min+(input.max-input.min)*fraction});
        for(const binding of m.bindings.filter(b=>targets.includes(b.markId)&&b.property!=='opacity')){
          const a=initial.marks.find(mark=>mark.id===binding.markId),b=frame.marks.find(mark=>mark.id===binding.markId);
          if(a?.type!=='text'&&a&&b&&Math.abs((a[binding.property]??0)-(b[binding.property]??0))>=Math.min(m.width,m.height)*.02)moved=true;
        }
      }
      if(!moved)issues.push(`Control ${id} has no meaningful visible geometric effect on its declared targets.`);
    }
  }
  if(m.kind==='simulation'||m.kind==='illustration'){
    const ids=new Set((m.kind==='simulation'?m.marks:m.states.flatMap(s=>s.marks)).map(mark=>mark.id));
    if(contract.markIds.some(id=>!ids.has(id)))issues.push('The interaction names missing drawing targets.');
  }
  return issues;
}
export const INTERACTION_INSTRUCTIONS=`Choose interaction FIRST, before drawing. Return interaction:{mode,action,outcome,reason,controlIds,markIds}. Describe what the learner changes and the resulting VISIBLE evidence.
Prefer parameter for a meaningful adjustable cause (opening, input energy, resistance, load): drawing.experiment must implement the declared input IDs and target geometry. A cycle-position slider is not a substitute for this experiment. Use relative schematic quantities with explicit assumptions instead of invented performance data. Declare at least one real non-text target; every named control must change geometry, not only opacity.
Use state-change when manipulating a discrete condition: steps.changes must change paths/positions/sizes/arrow direction, not only highlighting. For dispatch, load distribution, resource assignment and backend failure, choose routing and native kind:routing with 2..4 named backends, strategy round-robin or least-queued, sourceLabel,dispatcherLabel,unit. It sends actual numbered jobs, excludes offline backends, exposes strategy/availability and preserves job counts. Choose queue for aggregate arrival/service overload. Choose working interface for cache/API/retrieval tasks.
Use calculation for a supported exact calculator, decision for the real poker decision table. Native tools may leave controlIds/markIds empty. Use inspection only when spatial structure or tracing a simultaneous mechanism is the objective and no defensible manipulation fits; explain that limit in reason. Do not downgrade an obvious experiment to inspection merely to shorten output. Never invent a quantitative biological or social law. State-change geometry is a good alternative. Match captions to changes actually implemented.`;
