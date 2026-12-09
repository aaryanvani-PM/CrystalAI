import type { MinimalInfographicData } from '../types/infographic';
/** Refresh untouched built-in examples, preserving edited/AI lessons and cached work. */
export function refreshCuratedSample(saved: MinimalInfographicData | null, current: MinimalInfographicData[]) {
  if (!saved || !saved.reviewedOn || saved.generationInfo?.origin !== 'sample' || saved.updatedAt !== saved.createdAt || saved.lesson?.scenes.some(scene => scene.content)) return saved;
  return current.find(template => template.id === saved.id && template.reviewedOn) || saved;
}
