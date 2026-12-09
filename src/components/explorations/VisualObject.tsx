import React from 'react';
import type { VectorMark } from '../../types/visualLab';
import { sliderCrankGeometry } from '../../utils/visualGeometry';

/** All geometry is trusted application code in a shared 100×100 local frame. */
export function VisualObject({ mark: m }: { mark: VectorMark }) {
  const accent = m.fill && m.fill !== 'none' ? m.fill : '#38bdf8';
  const outline = '#94a3b8', pale = '#e2e8f0', body = '#253449', dark = '#101b2a';
  const phase = (m.phase || 0) % 360;
  let graphic: React.ReactNode;
  switch (m.object) {
    case 'boat': graphic = <>
      <path d="M8 51H94L80 73Q76 80 62 81H29Q18 78 8 51Z" fill="#94a3b8" stroke={pale} strokeWidth="1.4" />
      <path d="M12 60H88L80 73Q76 80 62 81H29Q21 78 12 60" fill="#61758e" />
      <path d="M41 50V23H66L84 50Z" fill="#cbd5e1" stroke={outline} strokeWidth="1.4" />
      <path d="M46 28H63L76 44H46Z" fill={accent} /><path d="M44 21H66" stroke={pale} strokeWidth="2" />
      <rect x="22" y="49" width="15" height="13" rx="3" fill="#f59e0b" />
      <path d="M5 85Q16 81 27 85T49 85T71 85T95 85" fill="none" stroke="#38bdf8" strokeWidth="2" />
    </>; break;
    case 'rotor': graphic = <g transform={`rotate(${phase} 50 50)`}>
      {[0, 120, 240].map(angle => <g key={angle} transform={`rotate(${angle} 50 50)`}><path d="M46 48C35 35 36 10 49 7C62 5 68 22 60 37L54 51Z" fill="#c89d55" stroke="#f5d7a5" strokeWidth="1.2" /><path d="M49 43Q44 23 50 13" stroke="#f5d7a5" strokeOpacity="0.45" fill="none" /></g>)}
      <circle cx="50" cy="50" r="10" fill="#64748b" stroke="#cbd5e1" strokeWidth="1.7" /><circle cx="50" cy="50" r="3" fill={dark} />
    </g>; break;
    case 'gear': {
      const points = Array.from({ length: 64 }, (_, i) => { const angle = i / 64 * Math.PI * 2, r = i % 4 < 2 ? 42 : 35; return `${50 + r * Math.cos(angle)},${50 + r * Math.sin(angle)}`; }).join(' ');
      graphic = <g transform={`rotate(${phase} 50 50)`}><polygon points={points} fill="#64748b" stroke="#cbd5e1" strokeWidth="1.5" />{[0, 120, 240].map(a => <ellipse key={a} cx="50" cy="28" rx="6" ry="10" fill={dark} transform={`rotate(${a} 50 50)`} />)}<circle cx="50" cy="50" r="12" fill={dark} stroke={pale} strokeWidth="2" /></g>;
      break;
    }
    case 'slider-crank': {
      const g = sliderCrankGeometry(m.phase);
      graphic = <>
        <path d="M26 62V13Q26 10 29 10H71Q74 10 74 13V62" fill={dark} stroke={outline} strokeWidth="2.5" />
        <rect x="29" y="14" width="42" height={Math.max(0, g.slider.y - 20)} fill="#38bdf8" opacity="0.15" />
        <circle cx="50" cy="74" r="15" fill={body} stroke={outline} strokeWidth="2" />
        <line x1="50" y1="74" x2={g.pin.x} y2={g.pin.y} stroke="#facc15" strokeWidth="4" />
        <line x1={g.pin.x} y1={g.pin.y} x2={g.slider.x} y2={g.slider.y} stroke="#cbd5e1" strokeWidth="4" />
        <rect x="29" y={g.slider.y - 6} width="42" height="12" rx="2" fill="#94a3b8" stroke={pale} strokeWidth="1.2" />
        <path d={`M31 ${g.slider.y - 3}H69M31 ${g.slider.y}H69`} stroke="#475569" strokeWidth="1" />
        <circle cx={g.pin.x} cy={g.pin.y} r="2.5" fill="#facc15" /><circle cx="50" cy={g.slider.y} r="2.2" fill="#475569" />
        <path d="M38 10V5H28M62 10V5H72" fill="none" stroke={outline} strokeWidth="2.5" />
      </>;
      break;
    }
    case 'tank': graphic = <><path d="M20 17V79Q20 90 50 90T80 79V17" fill="#173448" stroke={outline} strokeWidth="2" /><path d="M22 54Q50 64 78 54V78Q78 87 50 87T22 78Z" fill={accent} opacity="0.65" /><ellipse cx="50" cy="54" rx="28" ry="8" fill="#7dd3fc" opacity="0.7" /><ellipse cx="50" cy="17" rx="30" ry="9" fill={dark} stroke={pale} strokeWidth="2" /><path d="M28 28V74" stroke={pale} strokeOpacity="0.25" strokeWidth="3" /></>; break;
    case 'leaf': graphic = <><path d="M15 84C4 49 33 9 87 10C91 59 58 92 15 84Z" fill="#247d59" stroke="#86efac" strokeWidth="1.5" /><path d="M8 94L76 23M24 76L22 53M34 64L34 36M46 53L51 26M24 76L51 78M34 64L66 65M46 53L78 46" stroke="#86efac" strokeWidth="1.6" fill="none" /><path d="M18 81Q36 34 83 15" stroke="#bbf7d0" strokeOpacity="0.18" strokeWidth="6" fill="none" /></>; break;
    case 'cell': graphic = <><ellipse cx="50" cy="50" rx="43" ry="35" fill="#164e63" stroke="#67e8f9" strokeWidth="2.5" /><ellipse cx="50" cy="50" rx="39" ry="31" fill="none" stroke="#22d3ee" strokeOpacity="0.4" strokeWidth="1" /><ellipse cx="48" cy="48" rx="14" ry="17" fill="#6d5d9d" stroke="#c4b5fd" strokeWidth="1.5" /><circle cx="48" cy="48" r="5" fill="#c4b5fd" /><path d="M20 57Q28 48 33 57T25 68Q15 69 20 57M66 32Q74 25 80 34T73 43Q64 42 66 32" fill="#b58143" stroke="#fde68a" strokeWidth="1" />{[[24,36],[68,63],[72,55],[37,72],[59,24]].map(([cx,cy]) => <circle key={`${cx}:${cy}`} cx={cx} cy={cy} r="2" fill="#7dd3fc" />)}</>; break;
    case 'server': graphic = <><path d="M20 10H74L83 19V90H20Z" fill="#334155" stroke={outline} strokeWidth="1.5" /><path d="M74 10V82L83 90V19Z" fill="#182538" />{[20,42,64].map(y => <g key={y}><rect x="26" y={y} width="43" height="17" rx="2" fill={dark} stroke="#64748b" /><path d={`M31 ${y+5}H48M31 ${y+10}H48`} stroke="#64748b" /><circle cx="61" cy={y+8} r="2.5" fill="#34d399" /></g>)}</>; break;
    case 'database': graphic = <><path d="M17 23V77C17 93 83 93 83 77V23" fill="#284158" stroke={outline} strokeWidth="1.5" /><ellipse cx="50" cy="23" rx="33" ry="12" fill="#41617b" stroke="#cbd5e1" strokeWidth="1.5" /><path d="M17 43C17 59 83 59 83 43M17 61C17 77 83 77 83 61" fill="none" stroke={outline} strokeWidth="1.5" /><path d="M24 31V74" stroke="#7dd3fc" strokeOpacity="0.35" strokeWidth="3" /></>; break;
    case 'document': graphic = <><path d="M21 9H62L80 28V91H21Z" fill="#cbd5e1" stroke={pale} strokeWidth="1.5" /><path d="M62 9V28H80" fill="#94a3b8" />{[40,51,62,73].map((y,i) => <path key={y} d={`M31 ${y}H${i===3?54:69}`} stroke="#64748b" strokeWidth="2.5" />)}</>; break;
    case 'light-bulb': graphic = <><path d="M36 70C36 55 21 53 21 32A29 29 0 0 1 79 32C79 53 64 55 64 70Z" fill="#facc15" fillOpacity="0.28" stroke="#fde68a" strokeWidth="2" /><path d="M43 70V48L36 39M57 70V48L64 39M36 39Q50 46 64 39" fill="none" stroke="#fde68a" strokeWidth="2" /><path d="M36 72H64V86H36ZM42 88H58L54 94H46Z" fill="#64748b" stroke={pale} /><path d="M38 76H62M38 82H62" stroke="#cbd5e1" /></>; break;
    case 'battery': graphic = <><rect x="18" y="24" width="64" height="62" rx="5" fill="#334155" stroke={pale} strokeWidth="2" /><path d="M18 41H82V29Q82 24 77 24H23Q18 24 18 29Z" fill={accent} /><path d="M28 23V15H39V23M61 23V15H72V23" fill="#94a3b8" stroke={pale} /><path d="M28 57H40M34 51V63M60 57H72" stroke={pale} strokeWidth="2.5" /></>; break;
    default: graphic = null;
  }
  return <g transform={`rotate(${m.rotation || 0} ${m.x! + m.width! / 2} ${m.y! + m.height! / 2})`} opacity={m.opacity ?? 1}><svg x={m.x} y={m.y} width={m.width} height={m.height} viewBox="0 0 100 100" preserveAspectRatio={['slider-crank', 'rotor', 'gear'].includes(m.object || '') ? 'xMidYMid meet' : 'none'} overflow="visible" aria-hidden="true"><g transform={m.flipX ? "translate(100 0) scale(-1 1)" : undefined}>{graphic}</g></svg></g>;
}
