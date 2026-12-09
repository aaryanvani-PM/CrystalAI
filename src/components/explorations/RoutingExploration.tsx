import React,{useState} from 'react';
import {initialRouting,routeAction,type RoutingModel,type RoutingState} from '../../utils/routing';
const button='min-h-10 rounded-xl border border-zinc-700 px-3 py-2 text-sm text-zinc-200 hover:border-emerald-400 disabled:opacity-40';
export function RoutingDiagram({model,state}:{model:RoutingModel;state:RoutingState}){
  return <svg viewBox="0 0 800 360" role="img" aria-label="Requests pass through the dispatcher to an available backend" className="w-full rounded-2xl border border-zinc-800 bg-[#101719]">
    <rect x="35" y="145" width="130" height="70" rx="12" fill="#1e3a5f" stroke="#7dd3fc"/>
    <text x="100" y="185" fill="#e0f2fe" textAnchor="middle" fontSize="17">{model.sourceLabel}</text>
    <path d="M165 180H275" stroke="#38bdf8" strokeWidth="4"/><path d="M265 172L277 180L265 188" fill="none" stroke="#38bdf8" strokeWidth="3"/>
    <rect x="280" y="135" width="155" height="90" rx="14" fill="#064e3b" stroke="#34d399"/>
    <text x="357" y="175" textAnchor="middle" fill="#d1fae5" fontSize="16">{model.dispatcherLabel}</text>
    <text x="357" y="202" textAnchor="middle" fill="#a7f3d0" fontSize="13">{state.strategy==='round-robin'?'Take turns':'Shortest queue'}</text>
    {state.backends.map((b,i)=>{const y=30+i*(300/state.backends.length),active=state.last?.backendId===b.id;return <g key={b.id}>
      <path d={`M435 180Q490 180 535 ${y+30}`} fill="none" stroke={b.online?active?'#34d399':'#475569':'#ef4444'} strokeWidth={active?4:2}/>
      <rect x="540" y={y} width="220" height="60" rx="10" fill={b.online?'#1e293b':'#451a22'} stroke={active?'#34d399':b.online?'#64748b':'#ef4444'}/>
      <text x="553" y={y+23} fill="#f1f5f9" fontSize="16">{b.label} · {b.online?'online':'offline'}</text>
      <text x="553" y={y+45} fill={b.online?'#7dd3fc':'#fca5a5'} fontSize="14">{b.jobs.length} {b.online?'queued':'blocked'}</text>
      {b.jobs.slice(-6).map((job,j)=><circle key={job} cx={650+j*15} cy={y+41} r="5" fill={b.online?'#38bdf8':'#f87171'}/>)}
    </g>;})}
    <text x="357" y="315" textAnchor="middle" fill="#d1fae5" fontSize="15">{state.last?state.last.backendId?`#${state.last.id} → ${state.backends.find(b=>b.id===state.last!.backendId)!.label}`:`#${state.last.id} rejected: no available capacity`:'Send a request, then take a backend offline.'}</text>
  </svg>;
}
export function RoutingExploration({model}:{model:RoutingModel}){
  const [state,setState]=useState(()=>initialRouting(model));
  const action=(a:Parameters<typeof routeAction>[1])=>setState(s=>routeAction(s,a));
  return <div className="space-y-4"><RoutingDiagram model={model} state={state}/>
    <div className="flex flex-wrap items-center gap-3"><button className={button} disabled={state.sent>=200} onClick={()=>action({type:'send'})}>Send request</button><button className={button} onClick={()=>action({type:'complete'})}>Complete one per online backend</button><button className={button} onClick={()=>setState(initialRouting(model))}>Reset routing</button>
      <label className="text-sm text-zinc-300">Dispatch strategy <select aria-label="Dispatch strategy" className="bg-zinc-900 border border-zinc-700 rounded-lg p-2" value={state.strategy} onChange={e=>action({type:'strategy',strategy:e.target.value as RoutingState['strategy']})}><option value="round-robin">Round robin</option><option value="least-queued">Least queued</option></select></label></div>
    <div className="flex flex-wrap gap-2" aria-label="Backend availability">{state.backends.map(b=><button key={b.id} className={button} aria-pressed={b.online} onClick={()=>action({type:'toggle',id:b.id})}>{b.online?'Take':'Restore'} {b.label}{b.online?' offline':''}</button>)}</div>
    <p role="status" className="text-sm text-emerald-100">Sent {state.sent} · Queued {state.backends.reduce((n,b)=>n+b.jobs.length,0)} · Completed {state.completed} · Rejected {state.rejected}</p>
    <p className="text-xs text-zinc-400">Offline backends receive no new work. Existing jobs stay blocked until restored. This local experiment models dispatch decisions, not real network performance. Each queue holds 50 jobs; reset after 200 requests.</p>
    <details className="border border-zinc-800 rounded-xl p-3 text-sm text-zinc-300"><summary>Predict and test</summary><p className="mt-3">Take one backend offline. Predict where the next request will go, then send it. Restore the backend and compare both strategies. What happens when every backend is offline?</p></details>
  </div>;
}
