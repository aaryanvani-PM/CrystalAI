import React, { useState } from 'react';
import type { IllustrationModel, VectorMark } from '../../types/visualLab';
import { illustrationLabelPaint } from '../../utils/illustrationLabels';
function Mark({ mark: m }: { mark: VectorMark }) {
  const paint = { fill: m.fill || 'none', stroke: m.stroke, strokeWidth: m.strokeWidth ?? 2, opacity: m.opacity ?? 1 };
  switch (m.type) {
    case 'rect': return <rect x={m.x} y={m.y} width={m.width} height={m.height} rx={m.rx} {...paint} />;
    case 'circle': return <circle cx={m.cx} cy={m.cy} r={m.r} {...paint} />;
    case 'ellipse': return <ellipse cx={m.cx} cy={m.cy} rx={m.rx} ry={m.ry} {...paint} />;
    case 'line': return <line x1={m.x} y1={m.y} x2={m.x2} y2={m.y2} {...paint} />;
    case 'path': return <path d={m.d} {...paint} strokeLinecap="round" strokeLinejoin="round" />;
    case 'text': return <text x={m.x} y={m.y} fontSize={m.fontSize || 18} textAnchor={m.anchor || 'start'} {...paint} {...illustrationLabelPaint(m.fill, m.fontSize || 18)} opacity={m.opacity === 0 ? 0 : 1}>{m.text}</text>;
  }
}
/** A composable SVG language, not an icon/box layout. All geometry is validated data. */
export function IllustrationExploration({ model }: { model: IllustrationModel }) {
  const [index, setIndex] = useState(0), state = model.states[index];
  return <div className="space-y-4">
    <div role="group" aria-label={model.controlLabel} className="flex flex-wrap gap-2">{model.states.map((s, i) => <button key={s.id} type="button" aria-pressed={index === i} onClick={() => setIndex(i)} className={`min-h-11 rounded-xl border px-3 py-2 text-sm ${index === i ? 'border-emerald-400 bg-emerald-500/15 text-emerald-200' : 'border-zinc-700 text-zinc-300'}`}>{s.label}</button>)}</div>
    <svg viewBox={`0 0 ${model.width} ${model.height}`} role="img" aria-label={state.caption} className="w-full max-w-3xl max-h-[420px] mx-auto rounded-2xl bg-zinc-950/40 border border-zinc-800">{state.marks.map(mark => <Mark key={mark.id} mark={mark} />)}</svg>
    <p role="status" className="border-l-2 border-emerald-400 pl-3 text-sm text-emerald-100">{state.caption}</p>
    <button type="button" onClick={() => setIndex(0)} className="text-xs text-zinc-400 min-h-10">Reset illustration</button>
  </div>;
}
