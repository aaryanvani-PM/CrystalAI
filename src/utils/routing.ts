import { z } from 'zod';

export const routingSchema = z.strictObject({
  kind: z.literal('routing'), sourceLabel: z.string().trim().min(1).max(24), dispatcherLabel: z.string().trim().min(1).max(24), unit: z.string().trim().min(1).max(16),
  strategy: z.enum(['round-robin','least-queued']),
  backends: z.array(z.strictObject({ id:z.string().regex(/^[a-z][a-z0-9_-]{0,23}$/i), label:z.string().trim().min(1).max(24), online:z.boolean() })).min(2).max(4),
}).superRefine((m,c)=>{if(new Set(m.backends.map(b=>b.id)).size!==m.backends.length)c.addIssue({code:'custom',message:'Backend IDs must be unique.'});});
export type RoutingModel = z.infer<typeof routingSchema>;
export interface RoutingState {
  backends: Array<RoutingModel['backends'][number] & {jobs:number[]}>;
  strategy: RoutingModel['strategy']; cursor:number; sent:number; completed:number; rejected:number;
  last?: {id:number;backendId?:string};
}
export type RoutingAction = {type:'send'}|{type:'complete'}|{type:'toggle';id:string}|{type:'strategy';strategy:RoutingModel['strategy']};
export function initialRouting(model:RoutingModel):RoutingState {
  return {backends:model.backends.map(b=>({...b,jobs:[]})),strategy:model.strategy,cursor:0,sent:0,completed:0,rejected:0};
}
/** Every job is queued, completed or rejected. Failed backends keep visible blocked
 * jobs; only new work fails over. No invented timing, network traffic or benchmarks. */
export function routeAction(state:RoutingState,action:RoutingAction):RoutingState {
  const next:RoutingState={...state,backends:state.backends.map(b=>({...b,jobs:[...b.jobs]}))};
  if(action.type==='toggle'){const backend=next.backends.find(b=>b.id===action.id);if(backend)backend.online=!backend.online;return next;}
  if(action.type==='strategy'){next.strategy=action.strategy;return next;}
  if(action.type==='complete'){for(const b of next.backends)if(b.online&&b.jobs.length){b.jobs.shift();next.completed++;}return next;}
  if(next.sent>=200)return state;
  const id=++next.sent;
  const candidates=next.backends.map((b,i)=>({b,i})).filter(({b})=>b.online&&b.jobs.length<50);
  if(!candidates.length){next.rejected++;next.last={id};return next;}
  const ordered=[...candidates].sort((a,b)=>((a.i-next.cursor+next.backends.length)%next.backends.length)-((b.i-next.cursor+next.backends.length)%next.backends.length));
  const chosen=next.strategy==='round-robin'?ordered[0]:ordered.reduce((best,c)=>c.b.jobs.length<best.b.jobs.length?c:best);
  chosen.b.jobs.push(id);next.cursor=(chosen.i+1)%next.backends.length;next.last={id,backendId:chosen.b.id};return next;
}
