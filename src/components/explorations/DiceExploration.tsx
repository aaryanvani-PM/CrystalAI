import React, { useState } from 'react';
import type { DiceModel } from '../../types/visualLab';
import { rollDice } from '../../utils/dice';
import { Metrics } from './Primitives';
const button = 'min-h-11 rounded-xl border border-zinc-700 px-3 py-2 text-sm text-zinc-200 hover:border-emerald-400 disabled:opacity-40';
const pips: Record<number, [number, number][]> = { 1: [[50,50]], 2: [[25,25],[75,75]], 3: [[25,25],[50,50],[75,75]], 4: [[25,25],[75,25],[25,75],[75,75]], 5: [[25,25],[75,25],[50,50],[25,75],[75,75]], 6: [[25,25],[75,25],[25,50],[75,50],[25,75],[75,75]] };
function Die({ face, active = false }: { face: number; active?: boolean }) { return <svg viewBox="0 0 100 100" role="img" aria-label={`Die showing ${face}`} className="w-full"><rect x="4" y="4" width="92" height="92" rx="18" fill={active ? '#a7f3d0' : '#f4f4f5'} />{pips[face].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="8" fill="#18181b" />)}</svg>; }
export function DiceExploration({ model }: { model: DiceModel }) {
  const [seed, setSeed] = useState(model.seed), [counts, setCounts] = useState([0,0,0,0,0,0]), [last, setLast] = useState<number[]>([]), [event, setEvent] = useState('six');
  const total = counts.reduce((a,b) => a+b,0), qualifies = (face: number) => event === 'six' ? face === 6 : event === 'even' ? face % 2 === 0 : face >= 4;
  const favorable = [1,2,3,4,5,6].filter(qualifies).length, successes = counts.reduce((sum, count, i) => sum + (qualifies(i+1) ? count : 0), 0);
  const roll = (n: number) => { const result = rollDice(seed, Math.min(n, 5000-total)); setSeed(result.seed); setLast(result.faces.slice(-6)); setCounts(old => old.map((count,i) => count+result.faces.filter(f => f===i+1).length)); };
  return <div className="space-y-4"><div className="flex flex-wrap gap-2">{[['six','Roll a six'],['even','Roll an even number'],['high','Roll at least four']].map(([value,label]) => <button type="button" key={value} className={button} aria-pressed={event===value} onClick={() => setEvent(value)}>{label}</button>)}</div>
    <div className="grid grid-cols-6 gap-2 max-w-xl mx-auto">{[1,2,3,4,5,6].map(face => <div key={face}><Die face={face} active={qualifies(face)} /><p className="text-center text-xs mt-1 text-zinc-400">{qualifies(face)?'Favorable':'Other'}</p></div>)}</div>
    <Metrics items={[{ label: 'Theoretical probability', value: `${favorable}/6 = ${(100*favorable/6).toFixed(1)}%` }, { label: 'Observed frequency', value: total ? `${(100*successes/total).toFixed(1)}%` : 'Roll to observe' }, { label: 'Trials', value: String(total) }]} />
    <div className="rounded-2xl border border-zinc-700 bg-zinc-950/40 p-4 space-y-2" aria-label="Observed die-face frequencies">{counts.map((count,i) => <div key={i} className="grid grid-cols-[20px_minmax(0,1fr)_50px] gap-3 items-center"><span className="text-sm text-zinc-400">{i+1}</span><div className="h-6 bg-zinc-800 rounded overflow-hidden"><div className={qualifies(i+1)?'h-full bg-emerald-400':'h-full bg-sky-400'} style={{ width: `${count/Math.max(1,...counts)*100}%` }} /></div><span className="text-xs text-zinc-300 text-right tabular-nums">{count}</span></div>)}</div>
    <div className="flex flex-wrap gap-2"><button type="button" className={button} disabled={total>=5000} onClick={() => roll(1)}>Roll once</button><button type="button" className={button} disabled={total>=5000} onClick={() => roll(100)}>Roll 100 times</button><button type="button" className={button} onClick={() => { setCounts([0,0,0,0,0,0]); setLast([]); setSeed(model.seed); }}>Reset rolls</button></div>
    {last.length>0 && <div className="flex items-center gap-2" aria-label="Latest rolls"><span className="text-xs text-zinc-400">Latest</span>{last.map((face,i)=><div key={i} className="w-10"><Die face={face} active={qualifies(face)} /></div>)}</div>}
    <p className="text-xs text-zinc-400">A seeded pseudo-random simulation of an ideal fair die, limited to 5,000 trials. Trial counts fluctuate; the model's theoretical chance stays fixed. The chart compares raw counts on one shared scale.</p>
  </div>;
}
