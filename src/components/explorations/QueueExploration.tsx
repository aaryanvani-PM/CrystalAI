import React, { useEffect, useState } from 'react';
import type { QueueModel } from '../../types/infographic';
import { emptyQueue, stepQueue } from '../../utils/queue';
import { Control, Metrics } from './Primitives';
import { LinePlot } from './LinePlot';

const button = 'min-h-11 px-4 py-2 rounded-lg border border-emerald-500/40 text-emerald-200 text-sm disabled:opacity-40';
export function QueueExploration({ model }: { model: QueueModel }) {
  const [inputs, setInputs] = useState(model), [history, setHistory] = useState([emptyQueue()]), [playing, setPlaying] = useState(false);
  const current = history[history.length - 1], capacity = inputs.workers * inputs.servicePerWorker;
  const advance = () => setHistory(previous => previous.length > 60 ? previous : [...previous, stepQueue(previous[previous.length - 1], inputs)]);
  useEffect(() => {
    if (!playing || current.tick >= 60) { if (playing) setPlaying(false); return; }
    const timer = window.setInterval(advance, 800);
    return () => window.clearInterval(timer);
  }, [playing, current.tick, inputs]);
  const update = (next: QueueModel) => { setPlaying(false); setInputs(next); };
  const format = (n: number) => `${n.toLocaleString('en')} ${model.unit}`;
  const fill = inputs.bufferCapacity ? current.waiting / inputs.bufferCapacity : 0;
  return <div className="space-y-4">
    <p className="text-xs text-zinc-400">Illustrative discrete flow. Each tick: arrivals join → workers serve → excess beyond the waiting buffer is rejected. Controls affect the next tick.</p>
    <div className="grid lg:grid-cols-[minmax(0,1fr)_240px] gap-4">
      <div className="min-w-0 space-y-3">
        <svg viewBox="0 0 360 310" role="img" aria-label={`${model.sourceLabel} sends ${inputs.arrivalsPerTick} per tick to ${inputs.workers} workers; ${current.waiting} waiting`} className="w-full max-h-96 rounded-xl bg-zinc-950/30">
          <path d={`M65 105 V145 M155 205 H165 V35 M165 35 V${35 + Math.floor((inputs.workers - 1) / 2) * 60}`} fill="none" stroke="#34d399" strokeWidth="2" /><path d="m58 135 7 10 7-10" fill="none" stroke="#34d399" strokeWidth="2" />
          <rect x="15" y="15" width="100" height="90" rx="12" fill="#18181b" stroke="#52525b" /><text x="65" y="45" fill="#d4d4d8" textAnchor="middle" fontSize="12">{model.sourceLabel}</text><text x="65" y="75" fill="#34d399" textAnchor="middle" fontSize="18">{inputs.arrivalsPerTick}/tick</text>
          <rect x="15" y="145" width="140" height="120" rx="12" fill="#18181b" stroke="#52525b" /><rect x="25" y={255 - fill * 100} width="120" height={fill * 100} rx="5" fill="#38bdf8" opacity="0.3" /><text x="85" y="175" fill="#d4d4d8" textAnchor="middle" fontSize="13">Waiting buffer</text><text x="85" y="206" fill="#7dd3fc" textAnchor="middle" fontSize="20">{current.waiting}</text><text x="85" y="235" fill="#a1a1aa" textAnchor="middle" fontSize="12">limit {inputs.bufferCapacity}</text>
          {Array.from({ length: Math.ceil(inputs.workers / 2) }, (_, row) => <path key={row} d={`M165 ${35 + row * 60} H350`} stroke="#34d399" strokeWidth="1" />)}
          {Array.from({ length: inputs.workers }, (_, i) => <g key={i} transform={`translate(${180 + i % 2 * 90},${15 + Math.floor(i / 2) * 60})`}><rect width="80" height="45" rx="8" fill={current.processed > i * inputs.servicePerWorker ? '#064e3b' : '#18181b'} stroke="#34d399" /><text x="40" y="18" fill="#d4d4d8" textAnchor="middle" fontSize="10">{model.workerLabel} {i + 1}</text><text x="40" y="35" fill="#6ee7b7" textAnchor="middle" fontSize="12">{inputs.servicePerWorker}/tick</text></g>)}
          <text x="15" y="290" fill="#a1a1aa" fontSize="12">Tick {current.tick} · {current.processed} served · {current.rejected} rejected total</text>
        </svg>
        <LinePlot points={history.length > 1 ? history.map(s => ({ x: s.tick, values: [s.waiting, s.processed] })) : [{ x: 0, values: [0, 0] }]} series={[{ label: 'Waiting', color: '#38bdf8' }, { label: 'Served per tick', color: '#34d399', dashed: true }]} xLabel="Tick" yLabel={model.unit} formatY={(value, compact) => compact ? value.toLocaleString('en', { notation: 'compact', maximumFractionDigits: 1 }) : format(value)} />
      </div>
      <div className="space-y-5 rounded-xl border border-emerald-500/20 p-4">
        <Control label="Arrivals per tick" value={inputs.arrivalsPerTick} max={1000} display={format(inputs.arrivalsPerTick)} onChange={arrivalsPerTick => update({ ...inputs, arrivalsPerTick })} />
        <Control label="Workers" value={inputs.workers} min={1} max={8} display={String(inputs.workers)} onChange={workers => update({ ...inputs, workers })} />
        <Control label="Service per worker per tick" value={inputs.servicePerWorker} min={1} max={1000} display={format(inputs.servicePerWorker)} onChange={servicePerWorker => update({ ...inputs, servicePerWorker })} />
        <Control label="Waiting buffer capacity" value={inputs.bufferCapacity} max={10000} display={format(inputs.bufferCapacity)} onChange={bufferCapacity => update({ ...inputs, bufferCapacity })} />
      </div>
    </div>
    <div className="flex flex-wrap gap-2"><button type="button" className={button} disabled={current.tick >= 60 || playing} onClick={advance}>Step simulation</button><button type="button" className={button} disabled={current.tick >= 60} onClick={() => setPlaying(p => !p)}>{playing ? 'Pause' : 'Run simulation'}</button><button type="button" className={button} onClick={() => { setPlaying(false); setHistory([emptyQueue()]); setInputs(model); }}>Reset simulation</button></div>
    <Metrics items={[{ label: 'Total arrived', value: format(current.arrived) }, { label: 'Total served', value: format(current.completed) }, { label: 'Waiting + rejected', value: `${current.waiting} + ${current.rejected} ${model.unit}` }]} />
    <p className="text-sm text-emerald-200">Next tick has capacity for {format(capacity)}. {inputs.arrivalsPerTick > capacity ? 'Arrivals exceed service capacity; waiting work grows until the buffer fills.' : inputs.arrivalsPerTick === capacity ? 'Arrivals equal service capacity; any existing backlog remains.' : 'Spare capacity can drain the waiting buffer.'}</p>
    {current.tick >= 60 && <p role="status" className="text-xs text-zinc-400">60-tick limit reached. Reset to try another run.</p>}
    <details className="text-xs text-zinc-400"><summary className="cursor-pointer">Model & conservation check</summary><p className="mt-2">Arrived = served + waiting + rejected: {current.arrived} = {current.completed} + {current.waiting} + {current.rejected}. Assumes identical independent workers and uniform arrivals. No latency, network, cache or real workload prediction is inferred.</p></details>
  </div>;
}
