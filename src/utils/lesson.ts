import { LESSON_SCENE_IDS, type LessonSceneContent, type LessonSceneId, type MinimalInfographicData, type ReaderLevel, type VisualLesson } from '../types/infographic';

export const SCENE_LABELS: Record<LessonSceneId, string> = { overview: 'Overview', mechanism: 'Mechanism', example: 'Worked example', exceptions: 'Exceptions' };
export const SCENE_PURPOSES: Record<LessonSceneId, string> = {
  overview: 'See the big picture', mechanism: 'Understand what makes it work',
  example: 'Follow one concrete case', exceptions: 'See where the picture changes',
};
export interface LessonPlan { mechanismQuestion: string; exampleQuestion: string; exceptionsQuestion: string }

export function createLesson(data: LessonSceneContent, audience: ReaderLevel = 'beginner', plan?: LessonPlan): VisualLesson {
  const nodes = data.flowConfig?.nodes || data.pipelineConfig?.nodes || [];
  const ids = nodes.map(node => node.id).slice(0, 7);
  const coreIds = ids.length > 3 ? ids.slice(1, -1) : ids;
  return { version: 1, audience, scenes: [
    { id: 'overview', title: 'The big picture', question: data.exploration?.question || 'How do the main parts connect?', focusNodeIds: ids },
    { id: 'mechanism', title: 'Inside the mechanism', question: plan?.mechanismQuestion || 'What causes the central change, and why does each part matter?', focusNodeIds: coreIds },
    { id: 'example', title: 'One concrete example', question: plan?.exampleQuestion || 'What happens to one concrete input or person as this process unfolds?', focusNodeIds: ids },
    { id: 'exceptions', title: 'When the picture changes', question: plan?.exceptionsQuestion || 'Which conditions change the outcome, and what happens instead?', focusNodeIds: coreIds },
  ] };
}

/** Legacy saved visuals can be explored without regenerating their overview. */
export function withLesson(data: MinimalInfographicData): MinimalInfographicData {
  return data.lesson ? data : { ...data, lesson: createLesson(data) };
}

export function sceneDocument(data: MinimalInfographicData, sceneId: LessonSceneId): LessonSceneContent | null {
  return sceneId === 'overview' ? data : data.lesson?.scenes.find(scene => scene.id === sceneId)?.content || null;
}

export function cacheScene(data: MinimalInfographicData, sceneId: LessonSceneId, content: LessonSceneContent): MinimalInfographicData {
  if (sceneId === 'overview') throw new Error('Update the overview directly.');
  if (!data.lesson?.scenes.some(scene => scene.id === sceneId)) throw new Error('View is not in this lesson.');
  const { lesson: _nestedLesson, ...standalone } = content as MinimalInfographicData;
  return { ...data, updatedAt: Date.now(), lesson: { ...data.lesson, scenes: data.lesson.scenes.map(scene => scene.id === sceneId ? { ...scene, content: standalone } : scene) } };
}

export function sceneIndex(sceneId: LessonSceneId) { return LESSON_SCENE_IDS.indexOf(sceneId); }
