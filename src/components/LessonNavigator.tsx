import React, { useRef } from 'react';
import { ArrowLeft, ArrowRight, Check, Layers, Loader2 } from 'lucide-react';
import { LESSON_SCENE_IDS, type LessonSceneId, type MinimalInfographicData } from '../types/infographic';
import { SCENE_LABELS, SCENE_PURPOSES, sceneIndex } from '../utils/lesson';

export function LessonNavigator({ data, selectedId, loading, disabled, onSelect }: {
  data: MinimalInfographicData; selectedId: LessonSceneId; loading: LessonSceneId | null;
  disabled: boolean; onSelect: (id: LessonSceneId) => void;
}) {
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const index = sceneIndex(selectedId);
  const selected = data.lesson!.scenes[index];
  const nodes = data.flowConfig?.nodes || data.pipelineConfig?.nodes || [];
  const focus = nodes.filter(node => selected.focusNodeIds.includes(node.id));
  return (
    <section aria-label="Visual lesson navigation" className="rounded-2xl border border-zinc-800 bg-[#141417] p-3 sm:p-4 space-y-3 mb-3">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 space-y-1"><p className="flex items-center gap-2 text-xs text-blue-300"><Layers className="w-4 h-4" />Connected visual lesson <span className="text-zinc-500">· {index + 1} of 4</span></p><h2 className="font-semibold text-base text-zinc-100">{data.title}</h2></div>
        {selectedId !== 'overview' && <button type="button" disabled={disabled} onClick={() => onSelect('overview')} className="shrink-0 min-h-10 px-3 text-xs text-zinc-300 border border-zinc-700 rounded-xl hover:bg-zinc-800 disabled:opacity-40"><span className="flex items-center gap-1"><ArrowLeft className="w-3 h-3" />Overview</span></button>}
      </div>
      <div role="tablist" aria-label="Lesson views" className="grid grid-cols-2 md:grid-cols-4 gap-2">
        {data.lesson!.scenes.map((scene, i) => {
          const ready = scene.id === 'overview' || Boolean(scene.content);
          return <button key={scene.id} ref={el => { buttons.current[i] = el; }} id={`lesson-tab-${scene.id}`} role="tab" type="button" disabled={disabled} aria-selected={scene.id === selectedId} aria-controls="lesson-view" tabIndex={scene.id === selectedId ? 0 : -1}
            onKeyDown={event => { let next = i; if (event.key === 'ArrowRight') next = (i + 1) % 4; else if (event.key === 'ArrowLeft') next = (i + 3) % 4; else if (event.key === 'Home') next = 0; else if (event.key === 'End') next = 3; else return; event.preventDefault(); buttons.current[next]?.focus(); }}
            onClick={() => onSelect(scene.id)} className={`text-left min-h-16 rounded-xl px-3 py-2.5 border transition-colors disabled:opacity-40 ${scene.id === selectedId ? 'border-blue-500/70 bg-blue-500/10' : 'border-zinc-800 hover:border-zinc-600 bg-zinc-950/20'}`}>
            <span className="flex items-center justify-between gap-2 text-sm font-semibold"><span>{i + 1}. {SCENE_LABELS[scene.id]}</span>{loading === scene.id ? <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-300" /> : ready ? <Check aria-label="Ready" className="w-3.5 h-3.5 text-emerald-400" /> : null}</span>
            <span className="block mt-1 text-xs text-zinc-400 leading-relaxed">{SCENE_PURPOSES[scene.id]}</span>
          </button>;
        })}
      </div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1 min-w-0"><p className="text-sm text-zinc-200">{selected.question}</p>{selectedId !== 'overview' && focus.length > 0 && <p className="text-xs text-zinc-500">Builds on: {focus.map(node => node.label).join(' · ')}</p>}{selectedId === 'overview' && <p className="text-xs text-zinc-500">Deeper views are generated on first open, then saved with this lesson.</p>}</div>
        {index < 3 && <button type="button" disabled={disabled} onClick={() => onSelect(LESSON_SCENE_IDS[index + 1])} className="flex items-center gap-2 shrink-0 self-start min-h-10 px-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium disabled:opacity-40">Next: {SCENE_LABELS[LESSON_SCENE_IDS[index + 1]]}<ArrowRight className="w-3.5 h-3.5" /></button>}
      </div>
    </section>
  );
}
