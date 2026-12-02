import { useEffect, useMemo, useRef, useState } from 'react';
import type { LessonSceneId, MinimalInfographicData } from '../types/infographic';
import { cacheScene, sceneDocument, withLesson } from '../utils/lesson';
import { conceptBasicsSchema, parseInfographic } from '../utils/infographicValidation';
import { postJsonWithRetry } from '../utils/api';
import { parseExploration } from '../utils/explorationValidation';

export function useLesson(data: MinimalInfographicData | null, onChange: (data: MinimalInfographicData) => void) {
  const document = useMemo(() => data ? withLesson(data) : null, [data]);
  const current = useRef(document);
  current.current = document;
  const [selectedId, setSelectedId] = useState<LessonSceneId>('overview');
  const [loading, setLoading] = useState<LessonSceneId | null>(null);
  const [error, setError] = useState<string | null>(null);
  const pending = useRef<AbortController | null>(null);

  const cancel = () => { pending.current?.abort(); pending.current = null; setLoading(null); };
  const reset = () => { cancel(); setSelectedId('overview'); setError(null); };
  useEffect(() => { reset(); }, [data?.id]);
  useEffect(() => () => pending.current?.abort(), []);

  const selectScene = async (sceneId: LessonSceneId) => {
    cancel();
    setSelectedId(sceneId);
    setError(null);
    const source = current.current;
    if (!source || sceneDocument(source, sceneId)) return;
    const controller = new AbortController();
    pending.current = controller;
    setLoading(sceneId);
    try {
      const generated = parseInfographic(await postJsonWithRetry('/api/infographic/generate', { currentData: source, sceneId }, 1, controller.signal));
      if (controller.signal.aborted) return;
      if (current.current !== source) throw new Error('This lesson changed while the view was being created. Try again to use the latest version.');
      onChange(cacheScene(source, sceneId, generated));
    } catch (error) {
      if (!controller.signal.aborted) setError(error instanceof Error ? error.message : 'This view could not be created. Your lesson is safe.');
    } finally {
      if (pending.current === controller) { pending.current = null; setLoading(null); }
    }
  };

  // Scroll tracking changes the current editing/export target without generating anything.
  const activateScene = (sceneId: LessonSceneId) => { setSelectedId(sceneId); };

  const updateCurrentView = (next: MinimalInfographicData, target: LessonSceneId = selectedId) => {
    cancel();
    const source = current.current;
    if (!source) return;
    onChange(target === 'overview' ? { ...next, lesson: source.lesson } : cacheScene(source, target, next));
  };

  const refine = async (editInstruction: string) => {
    cancel();
    const source = current.current;
    const target = selectedId;
    if (!source) return;
    const refined = parseInfographic(await postJsonWithRetry('/api/infographic/generate', {
      currentData: source, editInstruction, ...(target === 'overview' ? {} : { sceneId: target }),
    }, 1));
    if (current.current !== source) throw new Error('The lesson changed during refinement. The newer version has been kept.');
    if (target === 'overview') { onChange(refined); setSelectedId('overview'); }
    else onChange(cacheScene(source, target, refined));
  };

  const explainBasics = async (signal: AbortSignal, target: LessonSceneId = selectedId) => {
    const source = current.current;
    const view = source && sceneDocument(source, target);
    if (!source || !view) return;
    const { lesson: _lesson, ...standalone } = view as MinimalInfographicData;
    const basics = conceptBasicsSchema.parse(await postJsonWithRetry('/api/infographic/basics', { currentData: standalone }, 1, signal));
    if (signal.aborted) return;
    if (current.current !== source) throw new Error('This lesson changed while the basics were being created. Try again to use the latest version.');
    const updated = { ...view, basics, updatedAt: Date.now() };
    onChange(target === 'overview' ? updated : cacheScene(source, target, updated));
  };

  const addExploration = async (signal: AbortSignal, target: LessonSceneId = selectedId) => {
    const source = current.current;
    const view = source && sceneDocument(source, target);
    if (!source || !view) return;
    const { lesson: _lesson, ...standalone } = view as MinimalInfographicData;
    const exploration = parseExploration(await postJsonWithRetry('/api/infographic/explore', { currentData: standalone }, 1, signal));
    if (signal.aborted) return;
    if (current.current !== source) throw new Error('The lesson changed while the exploration was being created. Try again with the latest version.');
    const updated = { ...view, exploration, updatedAt: Date.now() };
    onChange(target === 'overview' ? updated : cacheScene(source, target, updated));
  };

  return {
    document, selectedId, loading, error, selectScene, activateScene, reset, cancel, refine, updateCurrentView, explainBasics, addExploration,
    displayedData: document ? sceneDocument(document, selectedId) : null,
    replaceDocument: (next: MinimalInfographicData) => { reset(); onChange(withLesson(next)); },
  };
}
