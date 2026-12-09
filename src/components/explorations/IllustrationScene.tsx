import {auditRenderedSvg} from '../../utils/renderedVisualAudit';
import React, { useMemo, useId, useRef, useEffect } from 'react';
import { VisualObject } from './VisualObject';
import { connectorPoints, connectorCurve } from '../../utils/visualGeometry';
import type { IllustrationModel, VectorMark } from '../../types/visualLab';
import { illustrationTextColor, layoutIllustrationLabels } from '../../utils/illustrationLayout';

const markerId=(base:string,color='#64748b',end='end')=>`${base}-${color.replace(/[^a-zA-Z0-9]/g,'')}-${end}`;
function Shape({ mark: m, marks, arrowId }: { mark: VectorMark; marks: VectorMark[]; arrowId: string }) {
  const arrows = { markerEnd: m.arrow === 'end' || m.arrow === 'both' ? `url(#${markerId(arrowId,m.stroke)})` : undefined, markerStart: m.arrow === 'both' ? `url(#${markerId(arrowId,m.stroke,'start')})` : undefined };
  const paint = { fill: m.fill || 'none', stroke: m.stroke, strokeWidth: m.strokeWidth ?? 2, opacity: m.opacity ?? 1 };
  switch (m.type) {
    case 'rect': return <rect x={m.x} y={m.y} width={m.width} height={m.height} rx={m.rx} {...paint} />;
    case 'circle': return <circle cx={m.cx} cy={m.cy} r={m.r} {...paint} />;
    case 'ellipse': return <ellipse cx={m.cx} cy={m.cy} rx={m.rx} ry={m.ry} {...paint} />;
    case 'line': return <line x1={m.x} y1={m.y} x2={m.x2} y2={m.y2} {...paint} {...arrows} strokeLinecap="round" />;
    case 'glyph': return <g transform={`rotate(${m.rotation || 0} ${m.x! + m.width! / 2} ${m.y! + m.height! / 2})`} opacity={m.opacity ?? 1}><svg x={m.x} y={m.y} width={m.width} height={m.height} viewBox="0 0 100 100" preserveAspectRatio="xMidYMid meet" overflow="hidden">{m.paths!.map((p,i) => <path key={i} d={p.d} fill={p.fill} stroke={p.stroke} strokeWidth={p.strokeWidth ?? 1.5} strokeLinejoin="round" />)}</svg></g>;
    case 'object': return <VisualObject mark={m} />;
    case 'connector': {
      const { from, to, control } = connectorCurve(m, marks), midX = (from.x + to.x) / 2;
      return <path d={m.bend ? `M${from.x},${from.y}Q${control.x},${control.y} ${to.x},${to.y}` : m.route === 'elbow' ? `M${from.x},${from.y}H${midX}V${to.y}H${to.x}` : `M${from.x},${from.y}L${to.x},${to.y}`} {...paint} fill="none" stroke={m.stroke || '#64748b'} strokeWidth={m.strokeWidth ?? 2.5} strokeLinecap="round" strokeLinejoin="round" {...arrows} />;
    }
    case 'path': return <path d={m.d} {...paint} strokeLinecap="round" strokeLinejoin="round" />;
    default: return null;
  }
}
export function IllustrationScene({ model, index, selectedPart, onSelectPart, label }: {
  model: IllustrationModel; index: number; selectedPart?: string; onSelectPart?: (id: string) => void; label?: string;
}) {
  const state = model.states[index];
  const svgRef=useRef<SVGSVGElement>(null),lastAudit=useRef(0);
  useEffect(()=>{
    const svg=svgRef.current;if(!svg)return;
    const check=()=>{lastAudit.current=Date.now();svg.setAttribute('data-quality-audit',JSON.stringify(auditRenderedSvg(svg)));};
    const observer=new ResizeObserver(check);observer.observe(svg);
    document.fonts?.ready.then(()=>{if(svg.isConnected)check();});
    return()=>observer.disconnect();
  },[model.width,model.height]);
  useEffect(()=>{
    const timer=setTimeout(()=>{if(svgRef.current){lastAudit.current=Date.now();svgRef.current.setAttribute('data-quality-audit',JSON.stringify(auditRenderedSvg(svgRef.current)));}},Math.max(0,400-(Date.now()-lastAudit.current)));
    return()=>clearTimeout(timer);
  },[state,selectedPart]);
  const arrowId = `arrow-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const labels = useMemo(() => layoutIllustrationLabels(state.marks, model.width, model.height), [state, model.width, model.height]);
  const parts = model.parts || [], active = parts.find(p => p.id === selectedPart && p.markIds.some(id => state.marks.some(m => m.id === id)));
  const interactive = Boolean(onSelectPart && parts.length);
  const attributes = (id: string) => {
    const part = parts.find(p => p.markIds.includes(id));
    const primary = part && (state.marks.find(m => m.type !== 'text' && part.markIds.includes(m.id)) || state.marks.find(m => part.markIds.includes(m.id)));
    return interactive && part ? {
      ...(primary?.id === id ? { role: 'button', tabIndex: 0, 'aria-label': `Inspect ${part.label}` } : {}),
      onClick: () => onSelectPart!(part.id),
      onKeyDown: (event: React.KeyboardEvent<SVGGElement>) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onSelectPart!(part.id); } },
      className: 'cursor-pointer outline-none focus-visible:[filter:drop-shadow(0_0_5px_#34d399)]',
    } : {};
  };
  const background = (m: VectorMark) => m.type === 'rect' && m.x! <= 0 && m.y! <= 0 && m.width! >= model.width && m.height! >= model.height;
  const faded = (m: VectorMark) => Boolean(active && !active.markIds.includes(m.id) && !background(m));
  const paintedMarks = state.marks.map(m => faded(m) ? { ...m, opacity: (m.opacity ?? 1) * 0.4 } : m);
  return <svg ref={svgRef} viewBox={`0 0 ${model.width} ${model.height}`} role={interactive ? 'group' : 'img'} aria-label={label || state.caption} className="w-full max-h-[440px] mx-auto rounded-2xl bg-[#101719] border border-zinc-800" style={{ fontFamily: 'Inter, ui-sans-serif, system-ui, sans-serif' }}>
    <defs>{[...new Set(state.marks.filter(m=>m.arrow&&m.arrow!=='none').map(m=>m.stroke||'#64748b'))].flatMap(color=>[
      <marker key={`${color}-end`} id={markerId(arrowId,color)} markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto" viewBox="0 0 7 7"><path d="M0 0L7 3.5L0 7Z" fill={color}/></marker>,
      <marker key={`${color}-start`} id={markerId(arrowId,color,'start')} markerWidth="7" markerHeight="7" refX="1" refY="3.5" orient="auto" viewBox="0 0 7 7"><path d="M7 0L0 3.5L7 7Z" fill={color}/></marker>,
    ])}</defs>
    {state.marks.filter(m => m.type !== 'text').sort((a, b) => (background(a) ? 0 : a.type === 'connector' ? 1 : 2) - (background(b) ? 0 : b.type === 'connector' ? 1 : 2)).map(mark => <g key={mark.id} data-mark-id={mark.id} {...attributes(mark.id)} opacity={faded(mark) ? 0.4 : 1} style={active?.markIds.includes(mark.id) ? { filter: 'drop-shadow(0 0 3px #34d399)' } : undefined}><Shape mark={mark} marks={state.marks} arrowId={arrowId} /></g>)}
    {labels.map(l => {
      const color = illustrationTextColor(paintedMarks, l.x + l.width / 2, l.y + l.height / 2);
      return <g key={l.id} {...attributes(l.id)}>
        {l.moved && <line aria-hidden="true" x1={l.anchorX} y1={l.anchorY} x2={l.leaderX ?? l.x + l.width / 2} y2={l.leaderY ?? l.y + l.height / 2} stroke="#94a3b8" strokeWidth="1" opacity="0.65" />}
        <text data-label-id={l.id} aria-label={state.marks.find(m => m.id === l.id)?.text} x={l.x + 4} y={l.y + l.fontSize} fontSize={l.fontSize} fontWeight="500" fill={color} stroke={color === '#f1f5f9' ? '#101719' : '#f8fafc'} strokeWidth="0.65" paintOrder="stroke" strokeLinejoin="round">
          {l.lines.map((line, i) => <tspan key={i} x={l.x + 4} dy={i ? l.fontSize * 1.22 : 0}>{line}</tspan>)}
        </text>
      </g>;
    })}
  </svg>;
}
