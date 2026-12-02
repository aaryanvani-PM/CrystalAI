import React from 'react';
import { Check, Loader2 } from 'lucide-react';
import type { LessonSceneId, MinimalInfographicData } from '../types/infographic';
import { SCENE_LABELS } from '../utils/lesson';

export function LessonNavigator({ data, selectedId, loading, disabled, onSelect }: {
  data: MinimalInfographicData; selectedId: LessonSceneId; loading: LessonSceneId | null;
  disabled: boolean; onSelect: (id: LessonSceneId) => void;
}) {
  return <nav aria-label="Visual lesson navigation" className="sticky top-0 z-30 rounded-xl border border-zinc-700/70 bg-[#141417]/95 backdrop-blur-md p-1.5 mb-5 shadow-lg">
    <div className="grid grid-cols-4 gap-1">{data.lesson!.scenes.map((scene, i) => {
      const ready = scene.id === 'overview' || Boolean(scene.content);
      return <button key={scene.id} type="button" disabled={disabled} aria-current={selectedId === scene.id ? 'step' : undefined} aria-controls={`lesson-section-${scene.id}`} onClick={() => onSelect(scene.id)} className={`min-w-0 min-h-12 rounded-lg px-1 sm:px-3 py-2 flex items-center justify-center gap-1.5 text-[11px] sm:text-sm font-semibold transition-colors disabled:opacity-40 ${scene.id === selectedId ? 'bg-blue-500/15 text-blue-200 ring-1 ring-blue-400/50' : 'text-zinc-400 hover:bg-zinc-800'}`}><span className="text-zinc-500 hidden sm:inline">{i + 1}.</span><span>{SCENE_LABELS[scene.id]}</span>{loading === scene.id ? <Loader2 className="w-3 h-3 animate-spin shrink-0" /> : ready ? <Check aria-label="Ready" className="hidden sm:block w-3 h-3 text-emerald-400 shrink-0" /> : null}</button>;
    })}</div>
  </nav>;
}
