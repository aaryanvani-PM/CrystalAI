import React, { useEffect, useRef, useState } from 'react';
import { chartDomain } from '../../utils/chartScale';

export interface PlotPoint { x: number; values: number[] }
export function LinePlot({ points, series, xLabel, yLabel, formatY, selectedIndex, onSelect }: {
  points: PlotPoint[]; series: Array<{ label: string; color: string; dashed?: boolean }>;
  xLabel: string; yLabel: string; formatY: (value: number, compact?: boolean) => string;
  selectedIndex?: number; onSelect?: (index: number) => void;
}) {
  const [inspected, setInspected] = useState<number | null>(null);
  const host = useRef<HTMLElement | null>(null);
  const [width, setWidth] = useState(600);
  useEffect(() => {
    const observer = new ResizeObserver(entries => { if (entries[0]) setWidth(Math.max(280, entries[0].contentRect.width)); });
    if (host.current) observer.observe(host.current);
    return () => observer.disconnect();
  }, []);
  const index = Math.max(0, Math.min(points.length - 1, selectedIndex ?? inspected ?? points.length - 1));
  const selected = points[index];
  const domain = chartDomain(points.flatMap(point => point.values));
  const maxX = points[points.length - 1].x || 1;
  const plotWidth = width - 90;
  const x = (value: number) => 70 + value / maxX * plotWidth;
  const y = (value: number) => 226 - (value - domain.min) / (domain.max - domain.min) * 190;
  const select = (next: number) => { const bounded = Math.max(0, Math.min(points.length - 1, next)); setInspected(bounded); onSelect?.(bounded); };
  const selectPointer = (event: React.PointerEvent<SVGSVGElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const value = Math.max(0, Math.min(maxX, ((event.clientX - box.left) / box.width * width - 70) / plotWidth * maxX));
    const nearest = points.reduce((best, point, i) => Math.abs(point.x - value) < Math.abs(points[best].x - value) ? i : best, 0);
    select(nearest);
  };
  return <figure ref={host} className="min-w-0 space-y-2" aria-label={`${yLabel} over ${xLabel}`}>
    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-zinc-300">{series.map(item => <span key={item.label} className="inline-flex items-center gap-2"><span style={{ borderColor: item.color, borderStyle: item.dashed ? 'dashed' : 'solid' }} className="inline-block w-5 border-t-2" />{item.label}</span>)}</div>
    <svg viewBox={`0 0 ${width} 275`} role="img" tabIndex={0} aria-label={`${yLabel} over ${xLabel}. Use arrow keys or point at the graph to inspect values.`} className="w-full rounded-xl bg-zinc-950/25 focus:outline-none focus:ring-2 focus:ring-emerald-400/70" onPointerMove={event => { if (event.pointerType === 'mouse') selectPointer(event); }} onPointerDown={selectPointer} onKeyDown={event => { if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) { event.preventDefault(); select(event.key === 'Home' ? 0 : event.key === 'End' ? points.length - 1 : index + (event.key === 'ArrowLeft' ? -1 : 1)); } }}>
      <text x="70" y="18" fill="#a1a1aa" fontSize="11">{yLabel}</text>
      {Array.from({ length: 5 }, (_, i) => { const value = domain.min + (domain.max - domain.min) * i / 4; return <g key={i}><line x1="70" x2={width - 20} y1={y(value)} y2={y(value)} stroke="#27272a" /><text x="61" y={y(value) + 4} textAnchor="end" fill="#a1a1aa" fontSize="10">{formatY(value, true)}</text></g>; })}
      {Array.from({ length: 5 }, (_, i) => { const value = maxX * i / 4; return <text key={i} x={x(value)} y="246" textAnchor="middle" fill="#a1a1aa" fontSize="10">{Number(value.toFixed(1))}</text>; })}
      <text x={70 + plotWidth / 2} y="268" textAnchor="middle" fill="#a1a1aa" fontSize="11">{xLabel}</text>
      {series.map((item, seriesIndex) => <polyline key={item.label} points={points.map(point => `${x(point.x)},${y(point.values[seriesIndex])}`).join(' ')} fill="none" stroke={item.color} strokeWidth="2.5" strokeDasharray={item.dashed ? '6 5' : undefined} strokeLinejoin="round" />)}
      <line x1={x(selected.x)} x2={x(selected.x)} y1="36" y2="226" stroke="#71717a" strokeDasharray="3 4" />
      {series.map((item, i) => <circle key={item.label} cx={x(selected.x)} cy={y(selected.values[i])} r="4" fill={item.color} stroke="#10151e" strokeWidth="2" />)}
    </svg>
    <figcaption className="flex flex-wrap gap-x-4 gap-y-1 rounded-lg bg-zinc-900/70 px-3 py-2 text-xs text-zinc-300"><strong>{xLabel}: {Number(selected.x.toFixed(1))}</strong>{series.map((item, i) => <span key={item.label}>{item.label}: <strong style={{ color: item.color }}>{formatY(selected.values[i])}</strong></span>)}</figcaption>
  </figure>;
}
