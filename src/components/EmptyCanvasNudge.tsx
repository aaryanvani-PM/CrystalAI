import React from 'react';
import { Sparkles, ArrowDown, ArrowUp, Layers, Play, LayoutTemplate } from 'lucide-react';

interface Props {
  onSelectSample: (index: number) => void;
  onOpenTemplates: () => void;
}

const QUICK_STARTERS = [
  {
    idx: 21,
    emoji: '🏠',
    domain: 'Finance',
    title: 'How does a mortgage work?',
    desc: 'Pre-approval, appraisal, underwriting checks, and closing',
    accent: 'hover:border-amber-500/50 hover:bg-amber-950/20 text-amber-400',
  },
  {
    idx: 22,
    emoji: '☕',
    domain: 'Sleep',
    title: 'How does caffeine affect sleep?',
    desc: '5-hour half-life, blocked adenosine, and less deep sleep',
    accent: 'hover:border-emerald-500/50 hover:bg-emerald-950/20 text-emerald-400',
  },
  {
    idx: 23,
    emoji: '⚖️',
    domain: 'Civics',
    title: 'How does a bill become law?',
    desc: 'Drafting, committee edits, chamber votes, sign or veto',
    accent: 'hover:border-sky-500/50 hover:bg-sky-950/20 text-sky-400',
  },
  {
    idx: 25,
    emoji: '🛡️',
    domain: 'Biology',
    title: 'How do vaccines train immunity?',
    desc: 'Harmless antigen, antibodies, and long-term memory cells',
    accent: 'hover:border-cyan-500/50 hover:bg-cyan-950/20 text-cyan-400',
  },
];

export const EmptyCanvasNudge: React.FC<Props> = ({ onSelectSample, onOpenTemplates }) => {
  return (
    <div className="w-full rounded-3xl bg-[#111114] border border-zinc-800/80 p-8 sm:p-14 lg:p-16 shadow-2xl flex flex-col items-center justify-center text-center relative overflow-hidden my-2">
      {/* Background Animated Atmosphere */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[350px] bg-gradient-to-r from-cyan-500/5 via-indigo-500/5 to-purple-500/5 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-zinc-700/40 to-transparent"></div>
      </div>

      {/* Animated Blueprint Node Matrix Schematic */}
      <div className="relative mb-6">
        <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-3xl bg-[#15151a] border border-zinc-700/80 flex items-center justify-center shadow-xl relative group">
          {/* Pulsing Ring Glow */}
          <div className="absolute -inset-2 rounded-3xl bg-gradient-to-tr from-cyan-500/15 via-transparent to-indigo-500/15 animate-pulse"></div>

          {/* Connected Vector Graphic */}
          <svg viewBox="0 0 64 64" className="w-10 h-10 sm:w-12 sm:h-12 text-zinc-300 relative z-10" fill="none">
            {/* Animated Dashed Connecting Lines */}
            <line x1="16" y1="20" x2="32" y2="44" stroke="currentColor" strokeWidth="2.5" strokeDasharray="3 3" className="text-zinc-500 animate-[dash_2s_linear_infinite]" />
            <line x1="48" y1="20" x2="32" y2="44" stroke="currentColor" strokeWidth="2.5" strokeDasharray="3 3" className="text-zinc-500 animate-[dash_2s_linear_infinite]" />
            <line x1="20" y1="28" x2="44" y2="28" stroke="#38bdf8" strokeWidth="1.5" strokeDasharray="2 2" />

            {/* Nodes */}
            <circle cx="16" cy="20" r="5" fill="#18181b" stroke="#ffffff" strokeWidth="2" />
            <circle cx="48" cy="20" r="5" fill="#18181b" stroke="#ffffff" strokeWidth="2" />
            <circle cx="32" cy="44" r="6" fill="#18181b" stroke="#38bdf8" strokeWidth="2.5" />
            <circle cx="32" cy="44" r="2.5" fill="#38bdf8" className="animate-ping origin-center" />
            <circle cx="32" cy="28" r="2.5" fill="#ffffff" />
          </svg>
        </div>

        {/* Floating Sparkle Micro-Badges */}
        <span className="absolute -top-1.5 -right-1.5 flex h-4 w-4">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
          <span className="relative inline-flex rounded-full h-4 w-4 bg-cyan-500"></span>
        </span>
      </div>

      {/* Headline & Welcoming Copy */}
      <div className="relative z-10 max-w-xl flex flex-col items-center gap-2 mb-8">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse"></span>
          <span className="text-[11px] font-mono tracking-widest uppercase text-zinc-400 font-semibold">
            Interactive Canvas Ready
          </span>
        </div>

        <h3 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white leading-tight">
          Select a Blueprint or Type a Prompt to Start
        </h3>

        <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed max-w-lg">
          No visualization is loaded yet. Type an everyday question, habit, or workflow in the prompt bar above — or click any pre-worked blueprint below to assemble a live interactive visual.
        </p>

        {/* Nudge Arrows */}
        <div className="flex items-center gap-4 mt-2 text-xs font-mono text-zinc-500">
          <div className="flex items-center gap-1 text-cyan-400/90 animate-bounce">
            <ArrowUp className="w-3.5 h-3.5" />
            <span>Type prompt above</span>
          </div>
          <span>or</span>
          <div className="flex items-center gap-1 text-emerald-400/90 animate-bounce">
            <ArrowDown className="w-3.5 h-3.5" />
            <span>Pick a blueprint below</span>
          </div>
        </div>
      </div>

      {/* Quick Launch Blueprint Cards */}
      <div className="relative z-10 w-full max-w-3xl flex flex-col items-center gap-3">
        <div className="text-[11px] font-mono uppercase tracking-wider text-zinc-500 font-medium">
          Popular Instant Blueprints:
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 w-full">
          {QUICK_STARTERS.map((item) => (
            <button
              key={item.title}
              type="button"
              onClick={() => onSelectSample(item.idx)}
              className={`p-3.5 sm:p-4 rounded-2xl border-2 border-zinc-800 bg-[#16161b]/90 text-left transition-all cursor-pointer flex flex-col justify-between gap-3 group shadow-sm hover:scale-[1.02] ${item.accent}`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xl">{item.emoji}</span>
                <span className="text-[11px] font-mono text-zinc-400 group-hover:text-zinc-200 uppercase font-semibold">
                  {item.domain}
                </span>
              </div>
              <div>
                <div className="text-sm font-bold text-zinc-100 group-hover:text-white leading-snug">
                  {item.title}
                </div>
                <div className="text-xs text-zinc-400 group-hover:text-zinc-300 leading-normal line-clamp-2 mt-1">
                  {item.desc}
                </div>
              </div>
              <div className="flex items-center gap-1.5 text-xs font-semibold text-zinc-300 group-hover:text-white pt-2 border-t border-zinc-800/80">
                <Play className="w-3 h-3 fill-current text-cyan-400" />
                <span>Load Live Visual</span>
              </div>
            </button>
          ))}
        </div>

        {/* Or Browse All 21 Templates Button */}
        <button
          type="button"
          onClick={onOpenTemplates}
          className="mt-3 flex items-center gap-2 px-4 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-white border border-zinc-700/80 text-xs font-medium transition-colors cursor-pointer shadow-xs"
        >
          <LayoutTemplate className="w-3.5 h-3.5 text-zinc-400" />
          <span>Or explore all 21 multi-domain templates in gallery</span>
        </button>
      </div>
    </div>
  );
};
