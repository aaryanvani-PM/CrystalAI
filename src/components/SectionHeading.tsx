import React from 'react';

const tones = { sky: 'text-sky-300 border-sky-400/40', emerald: 'text-emerald-300 border-emerald-400/40', amber: 'text-amber-300 border-amber-400/40', violet: 'text-violet-300 border-violet-400/40' };
export function SectionHeading({ eyebrow, title, tone = 'sky' }: { eyebrow: string; title: string; tone?: keyof typeof tones }) {
  return <div className={`border-l-[3px] pl-3 ${tones[tone]}`}><p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.18em] mb-1">{eyebrow}</p><h3 className="text-lg sm:text-xl font-bold tracking-tight leading-snug text-zinc-100">{title}</h3></div>;
}
