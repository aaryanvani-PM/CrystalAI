import React, { useEffect, useMemo, useState } from 'react';
import type { SimulationModel } from '../../types/simulation';
import { advanceTimeline, simulationFrame, simulationSamples } from '../../utils/simulation';
import { IllustrationScene } from './IllustrationScene';

const button = 'min-h-10 rounded-xl border border-zinc-700 px-3 py-2 text-sm text-zinc-200 hover:border-emerald-400/70 disabled:opacity-40';
const format = (n: number) => new Intl.NumberFormat('en', { maximumFractionDigits: 2 }).format(n);
export function SimulationExploration({ model }: { model: SimulationModel }) {
  const defaults = useMemo(() => Object.fromEntries(model.inputs.map(i => [i.id, i.value])), [model]);
  const [inputs, setInputs] = useState(defaults), [playing, setPlaying] = useState(false), [speed, setSpeed] = useState(1);
  const [prediction, setPrediction] = useState(''), [committed, setCommitted] = useState(false), [tested, setTested] = useState(false), [reflection, setReflection] = useState('');
  const timeline = model.inputs.find(i => i.id === model.timeline.inputId)!;
  const frame = useMemo(() => { try { return { ...simulationFrame(model, inputs), error: '' }; } catch (error) { return { error: (error as Error).message }; } }, [model, inputs]);
  useEffect(() => {
    if (!playing || frame.error) return;
    let handle = 0, previous = performance.now(), cancelled = false;
    const tick = (now: number) => {
      if (cancelled) return;
      const elapsed = (now - previous) / 1000; previous = now;
      setInputs(current => {
        const next = advanceTimeline(current[timeline.id], elapsed, timeline.min, timeline.max, model.timeline.duration / speed, model.timeline.loop);
        return { ...current, [timeline.id]: next.value };
      });
      handle = requestAnimationFrame(tick);
    };
    handle = requestAnimationFrame(tick);
    return () => { cancelled = true; cancelAnimationFrame(handle); };
  }, [playing, speed, model, timeline, Boolean(frame.error)]);
  useEffect(() => { if (frame.error || !model.timeline.loop && inputs[timeline.id] >= timeline.max) setPlaying(false); }, [inputs, frame.error, model.timeline.loop, timeline]);
  const change = (id: string, value: number) => { setPlaying(false); setInputs(current => ({ ...current, [id]: value })); };
  const samples = useMemo(() => simulationSamples(model, inputs), [model, ...model.inputs.filter(i => i.id !== model.plot?.inputId).map(i => inputs[i.id])]);
  const validSamples = samples.filter((s): s is { x: number; y: number } => s.y !== null);
  const yMin = Math.min(0, ...validSamples.map(s => s.y)), yMax = Math.max(yMin + 1, ...validSamples.map(s => s.y));
  const plotInput = model.plot && model.inputs.find(i => i.id === model.plot!.inputId);
  const px = (x: number) => 52 + (x - plotInput!.min) / (plotInput!.max - plotInput!.min) * 440;
  const py = (y: number) => 140 - (y - yMin) / (yMax - yMin) * 112;
  const figure = !frame.error && 'marks' in frame && frame.marks ? { kind: 'illustration' as const, width: model.width, height: model.height, controlLabel: timeline.label, states: [{ id: 'live', label: frame.stage?.label || timeline.label, caption: frame.stage?.caption || '', marks: frame.marks }] } : undefined;
  return <div className="space-y-4">

    {figure && <IllustrationScene model={figure} index={0} />}
    <div className="flex flex-wrap gap-2" aria-label="Simulation stages">{model.stages.map((stage, i) => <button key={i} type="button" aria-pressed={'stage' in frame && frame.stage === stage} className={`${button} ${'stage' in frame && frame.stage === stage ? 'border-emerald-500 bg-emerald-500/10 text-emerald-200' : ''}`} onClick={() => change(timeline.id, stage.start)}>{i + 1} · {stage.label}</button>)}</div>
    {frame.error ? <p role="alert" className="text-amber-200">{frame.error} Adjust a control or reset.</p> : <p className="border-l-2 border-emerald-400 pl-3 text-sm leading-relaxed text-emerald-100">{'stage' in frame && frame.stage?.caption}</p>}
    <div className="flex flex-wrap gap-2 items-center">
      {model.playback !== false && <><button type="button" disabled={Boolean(frame.error)} className={button} onClick={() => { if (!playing && inputs[timeline.id] >= timeline.max) setInputs(i => ({ ...i, [timeline.id]: timeline.min })); setPlaying(p => !p); }}>{playing ? 'Pause simulation' : 'Play simulation'}</button>
      <label className="text-sm text-zinc-400">Playback speed <select aria-label="Playback speed" value={speed} onChange={e => setSpeed(Number(e.target.value))} className="ml-2 rounded-lg border border-zinc-700 bg-zinc-900 px-2 py-2 text-zinc-100"><option value={0.5}>Slow</option><option value={1}>Normal</option><option value={2}>Fast</option></select></label></>}
      <button type="button" className={button} onClick={() => { setPlaying(false); setInputs(defaults); }}>Reset simulation</button>
    </div>
    <div className="grid sm:grid-cols-2 gap-4">{model.inputs.map(input => <label key={input.id} className="block min-w-0 text-sm text-zinc-300">{input.label}<output className="float-right tabular-nums text-emerald-200">{format(inputs[input.id])} {input.unit}</output><input aria-label={input.label} type="range" min={input.min} max={input.max} step={input.step} value={inputs[input.id]} onChange={e => change(input.id, Number(e.target.value))} className="mt-3 block w-full accent-emerald-400" /></label>)}</div>
    {!frame.error && 'values' in frame && frame.values && model.readouts.length > 0 && <dl className="flex flex-wrap gap-x-8 gap-y-3">{model.readouts.map(r => <div key={r.label}><dt className="text-xs text-zinc-400">{r.label}</dt><dd className="text-lg tabular-nums text-zinc-100">{format(frame.values!.get(r.value)!)} <span className="text-xs text-zinc-400">{r.unit}</span></dd></div>)}</dl>}
    {model.plot && plotInput && <figure className="rounded-xl border border-zinc-800 p-3"><figcaption className="text-xs text-zinc-400 mb-1">{model.plot.label} ({model.plot.unit}) · linked to the scene</figcaption><svg viewBox="0 0 520 180" role="img" aria-label={`${model.plot.label} versus ${plotInput.label}`} className="w-full max-h-48"><path d="M52 20V140H492" fill="none" stroke="#71717a" /><text x="44" y="32" fill="#a1a1aa" textAnchor="end" fontSize="11">{format(yMax)}</text><text x="44" y="143" fill="#a1a1aa" textAnchor="end" fontSize="11">{format(yMin)}</text><text x="52" y="158" fill="#a1a1aa" fontSize="11">{format(plotInput.min)}</text><text x="492" y="158" textAnchor="end" fill="#a1a1aa" fontSize="11">{format(plotInput.max)}</text><text x="272" y="176" textAnchor="middle" fill="#a1a1aa" fontSize="11">{plotInput.label} ({plotInput.unit})</text><path d={samples.map((s, i) => s.y === null ? '' : `${i === 0 || samples[i - 1].y === null ? 'M' : 'L'}${px(s.x)},${py(s.y)}`).join(' ')} fill="none" stroke="#34d399" strokeWidth="2.5" />{!frame.error && 'values' in frame && frame.values && <circle cx={px(inputs[plotInput.id])} cy={py(frame.values.get(model.plot.value)!)} r="5" fill="#facc15" />}</svg>{validSamples.length !== samples.length && <p className="text-xs text-amber-200">Gaps indicate undefined settings.</p>}</figure>}
    <p className="text-[11px] text-zinc-500">{model.disclaimer || 'Illustrative mathematical model · playback speed is for demonstration. Assumptions apply to the relationships shown.'}</p>
    <details className="rounded-xl border border-zinc-800 p-4 space-y-3"><summary className="cursor-pointer text-sm text-emerald-200">Predict, test, and explain</summary><p className="text-sm text-zinc-300">{model.challenge.prompt}</p><label className="block text-xs text-zinc-400">Your prediction<textarea value={prediction} onChange={e => { setPrediction(e.target.value); setCommitted(false); setTested(false); }} maxLength={2000} className="mt-2 w-full rounded-lg border border-zinc-700 bg-zinc-950 p-3 text-sm text-zinc-100" /></label><button type="button" className={button} disabled={!prediction.trim()} onClick={() => setCommitted(true)}>Keep my prediction</button>{committed && <button type="button" className={`${button} ml-2`} onClick={() => { change(model.challenge.inputId, model.challenge.target); setTested(true); }}>Test prediction</button>}{tested && <><p className="text-sm text-emerald-100">{model.challenge.reflection}</p><label className="block text-xs text-zinc-400">What did you observe?<textarea value={reflection} onChange={e => setReflection(e.target.value)} maxLength={2000} className="mt-2 w-full rounded-lg border border-zinc-700 bg-zinc-950 p-3 text-sm text-zinc-100" /></label><p className="text-sm text-zinc-300">Try another situation: {model.challenge.transfer}</p><p className="text-xs text-zinc-500">Compare your reasoning with the visual evidence. Notes stay in this view until it is closed; no automatic grading.</p></>}</details>
  </div>;
}
