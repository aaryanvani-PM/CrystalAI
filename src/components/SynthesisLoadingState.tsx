import React, { useState, useEffect } from 'react';
import {
  Cpu,
  Workflow,
  LineChart,
  Layers,
  Sparkles,
  Database,
  Radio,
  CheckCircle2,
  Loader2,
} from 'lucide-react';

interface Props {
  promptText?: string;
}

const STAGES = [
  {
    label: 'Parsing prompt semantics & domain entities',
    icon: Cpu,
    color: 'text-cyan-400',
    bg: 'bg-cyan-500/10 border-cyan-500/30',
  },
  {
    label: 'Synthesizing architecture nodes & relational topology',
    icon: Workflow,
    color: 'text-indigo-400',
    bg: 'bg-indigo-500/10 border-indigo-500/30',
  },
  {
    label: 'Generating comparative trade-offs & telemetry metrics',
    icon: LineChart,
    color: 'text-amber-400',
    bg: 'bg-amber-500/10 border-amber-500/30',
  },
  {
    label: 'Assembling interactive controls & responsive canvas',
    icon: Layers,
    color: 'text-emerald-400',
    bg: 'bg-emerald-500/10 border-emerald-500/30',
  },
];

export const SynthesisLoadingState: React.FC<Props> = ({ promptText }) => {
  const [activeStageIdx, setActiveStageIdx] = useState(0);
  const [progress, setProgress] = useState(12);

  useEffect(() => {
    const stageTimer = setInterval(() => {
      setActiveStageIdx((prev) => (prev + 1) % STAGES.length);
    }, 1800);

    const progressTimer = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 94) return 94;
        const increment = Math.floor(Math.random() * 8) + 3;
        return Math.min(prev + increment, 94);
      });
    }, 350);

    return () => {
      clearInterval(stageTimer);
      clearInterval(progressTimer);
    };
  }, []);

  const CurrentIcon = STAGES[activeStageIdx].icon;

  return (
    <div className="w-full rounded-3xl bg-[#111114] border border-zinc-800/90 p-8 sm:p-12 shadow-2xl flex flex-col items-center justify-center text-center relative overflow-hidden my-4 min-h-[380px]">
      {/* Background Animated Ambient Glow */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-gradient-to-tr from-cyan-500/10 via-indigo-500/10 to-purple-500/10 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-cyan-500/40 to-transparent"></div>
      </div>

      {/* Dynamic Animated Central Icon Stage */}
      <div className="relative mb-6">
        {/* Orbiting / Pulsing Rings */}
        <div className="w-24 h-24 rounded-2xl bg-zinc-900 border border-zinc-700/80 flex items-center justify-center relative shadow-xl">
          <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-cyan-500/20 via-transparent to-indigo-500/20 animate-pulse"></div>

          {/* Icon with smooth key transition */}
          <div className="relative z-10 transition-all duration-500 transform scale-110">
            <CurrentIcon className={`w-10 h-10 ${STAGES[activeStageIdx].color} transition-colors duration-500`} />
          </div>

          {/* Corner Node Sparks */}
          <span className="absolute -top-1 -left-1 w-2.5 h-2.5 rounded-full bg-cyan-400 animate-ping opacity-75"></span>
          <span className="absolute -bottom-1 -right-1 w-2.5 h-2.5 rounded-full bg-indigo-400 animate-ping opacity-75 delay-300"></span>
        </div>

        {/* Floating Rotating Spinner Ring */}
        <div className="absolute -inset-2 rounded-3xl border border-zinc-700/40 border-t-cyan-400 border-r-indigo-400 animate-spin pointer-events-none opacity-60"></div>
      </div>

      {/* Title & Prompt Context */}
      <div className="relative z-10 flex flex-col items-center gap-2 max-w-lg mb-6">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
          <span className="text-[11px] font-mono tracking-widest uppercase text-zinc-400 font-semibold">
            Synthesizing Visual Card
          </span>
          <span className="text-zinc-600 font-mono text-xs">·</span>
          <span className="text-xs font-mono text-cyan-400 font-medium">{progress}%</span>
        </div>

        <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-white leading-snug">
          {STAGES[activeStageIdx].label}
        </h3>

        {promptText && (
          <p className="text-xs text-zinc-400 font-mono line-clamp-2 max-w-md bg-zinc-900/60 border border-zinc-800/80 px-3 py-1.5 rounded-xl mt-1">
            "{promptText}"
          </p>
        )}
      </div>

      {/* Progress Bar */}
      <div className="w-full max-w-md h-1.5 bg-zinc-900 rounded-full overflow-hidden border border-zinc-800/80 relative mb-8 z-10">
        <div
          className="h-full bg-gradient-to-r from-cyan-500 via-indigo-500 to-emerald-400 transition-all duration-300 ease-out rounded-full"
          style={{ width: `${progress}%` }}
        ></div>
      </div>

      {/* Multi-Icon Micro Pipeline Steps */}
      <div className="relative z-10 grid grid-cols-2 sm:grid-cols-4 gap-2.5 w-full max-w-xl text-left">
        {STAGES.map((stage, idx) => {
          const isDone = idx < activeStageIdx;
          const isCurrent = idx === activeStageIdx;
          const StageIcon = stage.icon;

          return (
            <div
              key={stage.label}
              className={`p-2.5 rounded-xl border text-xs flex items-center gap-2 transition-all ${
                isCurrent
                  ? `${stage.bg} ring-1 ring-zinc-500/30 scale-[1.02] shadow-sm`
                  : isDone
                  ? 'bg-zinc-900/40 border-zinc-800 text-zinc-300'
                  : 'bg-zinc-900/20 border-zinc-800/50 text-zinc-600 opacity-60'
              }`}
            >
              <div className="shrink-0">
                {isDone ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                ) : isCurrent ? (
                  <Loader2 className={`w-3.5 h-3.5 animate-spin ${stage.color}`} />
                ) : (
                  <StageIcon className="w-3.5 h-3.5 text-zinc-600" />
                )}
              </div>
              <div className="min-w-0">
                <div className={`text-[10px] font-mono leading-tight truncate ${isCurrent ? 'text-white font-semibold' : ''}`}>
                  Stage {idx + 1}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
