import type { RepresentationVisual } from '../types/infographic';

/** Equal seats: representation per person is 1 / district population. */
export function representationAt(visual: RepresentationVisual, progress: number) {
  const [a, b] = visual.districts;
  const total = a.population + b.population;
  const fraction = Math.max(0, Math.min(100, Number.isFinite(progress) ? progress : 0)) / 100;
  const populationA = Math.round(a.population + (total / 2 - a.population) * fraction);
  const populations = [populationA, total - populationA] as const;
  // Keep the same bar scale through the entire transition.
  const peakWeight = 1 / Math.min(a.population, b.population, total / 2);
  return {
    total, populations, boundary: populationA / total,
    barWidths: populations.map(population => (1 / population) / peakWeight * 100),
    ratio: Math.max(...populations) / Math.min(...populations),
    advantagedIndex: populations[0] <= populations[1] ? 0 : 1,
    equal: populations[0] === populations[1],
  };
}

/** Only controls whether an older introduction offers an upgrade; never invents its numbers. */
export function canIllustrateRepresentation(term: string, meaning: string) {
  return /delimitation|redistrict|constituenc|voting district|electoral boundar/i.test(`${term} ${meaning}`);
}
