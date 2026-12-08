import { sceneLayout, sceneEdge, sceneLines } from '../../utils/sceneGeometry';
import React, { useEffect, useId, useRef, useState } from 'react';
import { User, Banknote, FileText, Building2, Sun, Leaf, Droplets, Zap, CircleDot, Server, Shield, Clock, Box, Heart, Globe, RotateCcw, Smartphone, Router, Radio, Waves, RadioTower, Monitor, Cpu, Cloud, Brain, FlaskConical, Atom, Wind, CreditCard, Battery, Car, Factory, Scale, BookOpen } from 'lucide-react';
import type { StatesModel } from '../../types/infographic';
const icons = { person: User, money: Banknote, document: FileText, building: Building2, sun: Sun, leaf: Leaf, water: Droplets, energy: Zap, particle: CircleDot, server: Server, shield: Shield, clock: Clock, box: Box, heart: Heart, globe: Globe, phone: Smartphone, smartphone: Smartphone, router: Router, radio: Radio, wave: Waves, waves: Waves, antenna: RadioTower, computer: Monitor, chip: Cpu, cloud: Cloud, brain: Brain, beaker: FlaskConical, molecule: Atom, atom: Atom, air: Wind, card: CreditCard, battery: Battery, car: Car, factory: Factory, balance: Scale, book: BookOpen };
const colors = { active: '#6ee7b7', inactive: '#71717a', blocked: '#fbbf24', changed: '#7dd3fc' };
export function StatesExploration({ model, initialIndex = 0, hideControls = false, onInteract }: { model: StatesModel; initialIndex?: number; hideControls?: boolean; onInteract?: () => void }) {
  const [index, setIndex] = useState(initialIndex), [inspected, setInspected] = useState<string | null>(null);
  const host = useRef<HTMLDivElement>(null);
  const [availableWidth, setAvailableWidth] = useState(660);
  useEffect(() => {
    if (!host.current) return;
    const observer = new ResizeObserver(entries => { if (entries[0]) setAvailableWidth(entries[0].contentRect.width); });
    observer.observe(host.current);
    return () => observer.disconnect();
  }, []);
  const state = model.states[index], marker = useId().replace(/:/g, '');
  const { width, height, positions } = sceneLayout(model.objects.length, availableWidth);
  const compact = availableWidth < 440;
  const detail = state.objects.find(o => o.id === inspected);
  return <div ref={host} className="space-y-4">
    {!hideControls && <div role="group" aria-label={model.controlLabel} className="flex flex-wrap gap-2">{model.states.map((s, i) => <button key={s.id} type="button" onClick={() => { onInteract?.(); setIndex(i); }} aria-pressed={i === index} className={`px-3 py-2 rounded-xl border text-sm ${i === index ? 'border-emerald-400 bg-emerald-500/15 text-emerald-200' : 'border-zinc-700 text-zinc-400'}`}>{model.mode === 'sequence' ? `${i + 1}. ` : ''}{s.label.replace(/^\d+[.)]\s*/, '')}</button>)}</div>}
    <p aria-live="polite" className="text-sm text-emerald-100 border-l-2 border-emerald-400 pl-3">{state.caption}</p>
    <svg viewBox={`0 0 ${width} ${height}`} role="group" aria-label={`${state.label}: ${state.caption}`} className="w-full max-w-3xl mx-auto block rounded-2xl border border-zinc-800 bg-zinc-950/40">
      <defs><marker id={marker} markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0 0 L8 4 L0 8" fill="#6ee7b7" /></marker></defs>
      {state.connections.map((e, i) => {
        const a = positions[model.objects.findIndex(o => o.id === e.from)], b = positions[model.objects.findIndex(o => o.id === e.to)];
        const reverse = state.connections.some(other => other.from === e.to && other.to === e.from);
        const path = sceneEdge(a, b, reverse, width);
        return <g key={i} opacity={e.active ? 1 : 0.4}><path d={path.d} fill="none" stroke={e.active ? '#6ee7b7' : '#71717a'} strokeWidth="3" strokeDasharray={e.active ? undefined : '5 5'} markerEnd={e.active ? `url(#${marker})` : undefined} /><g transform={`translate(${path.x},${path.y}) rotate(${path.rotation})`}><rect x="-47" y="-12" width="94" height="24" rx="8" fill="#18181b" /><text y="4" fill={e.active ? '#a7f3d0' : '#a1a1aa'} fontSize={compact ? 12 : 10} textAnchor="middle">{e.active ? e.label : `× ${e.label}`}</text></g></g>;

      })}
      {model.objects.map((obj, i) => {
        const labelLines = sceneLines(obj.label, compact ? 14 : 24), noteLines = sceneLines(state.objects.find(o => o.id === obj.id)!.note, compact ? 16 : 24);
        const v = state.objects.find(o => o.id === obj.id)!, p = positions[i], Icon = Object.hasOwn(icons, obj.icon) ? icons[obj.icon as keyof typeof icons] : Box, color = colors[v.status];
        return <g key={obj.id} transform={`translate(${p.x},${p.y})`} role="button" tabIndex={0} aria-label={`${obj.label}: ${v.status}. ${v.note}`} onClick={() => setInspected(obj.id)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setInspected(obj.id); } }} className="cursor-pointer outline-none focus:stroke-white">
          <rect x="-61" y="-49" width="122" height="98" rx="22" fill={color} fillOpacity={v.status === 'inactive' ? 0.035 : 0.1} stroke={color} strokeWidth={inspected === obj.id ? 3 : 1} strokeDasharray={v.status === 'inactive' ? '5 4' : undefined} />
          {v.count > 1 && v.count <= 8 ? Array.from({ length: v.count }, (_, j) => <Icon key={j} x={-39 + j % 4 * 23} y={-24 + Math.floor(j / 4) * 27} width="19" height="19" color={color} opacity={v.status === 'inactive' ? 0.35 : 1} />) : <Icon x="-20" y="-23" width="40" height="40" color={color} opacity={v.count === 0 || v.status === 'inactive' ? 0.25 : 1} />}
          {v.count > 8 && <text textAnchor="middle" y="36" fill={color} fontSize="16" fontWeight="700">×{v.count}</text>}
          {v.status === 'blocked' && <path d="M-30 -30 L30 30" stroke="#fbbf24" strokeWidth="4" />}
          <text textAnchor="middle" y="72" fill={color} fontSize={compact ? 18 : 13} fontWeight="600">{labelLines.map((line, j) => <tspan key={j} x="0" dy={j ? (compact ? 20 : 16) : 0}>{line}</tspan>)}</text>
          <text textAnchor="middle" y={91 + (labelLines.length - 1) * (compact ? 20 : 16)} fill="#a1a1aa" fontSize={compact ? 16 : 11}>{noteLines.map((line, j) => <tspan key={j} x="0" dy={j ? (compact ? 18 : 13) : 0}>{line}</tspan>)}</text>
        </g>;
      })}
    </svg>
    {!hideControls && model.mode === 'sequence' && <label className="block text-sm text-zinc-300">{model.controlLabel}<input aria-label={model.controlLabel} type="range" min="0" max={model.states.length - 1} value={index} onChange={e => { onInteract?.(); setIndex(+e.target.value); }} className="block mt-2 w-full accent-emerald-400" /></label>}
    {detail && <p role="status" className="text-xs text-sky-200">{model.objects.find(o => o.id === detail.id)?.label}: {detail.note || detail.status}</p>}
    <div className="flex flex-wrap justify-between gap-3 text-xs text-zinc-500"><span>Schematic objects and states · symbol counts are illustrative, not measurements.</span><button type="button" onClick={() => { onInteract?.(); setIndex(0); setInspected(null); }} className="flex gap-1 items-center"><RotateCcw className="w-3 h-3" />Reset scene</button></div>
  </div>;
}
