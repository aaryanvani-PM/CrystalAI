/** A shared zero-inclusive domain preserves negative values and small magnitudes. */
export function chartDomain(values: number[]) {
  const finite = values.filter(Number.isFinite);
  const min = Math.min(0, ...finite);
  const max = Math.max(0, ...finite);
  if (min === max) return { min: 0, max: 1 };
  const magnitude = Math.max(Number.MIN_VALUE, Math.pow(10, Math.floor(Math.log10((max - min) / 4))));
  const normalized = (max - min) / 4 / magnitude;
  const tick = (normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 5 ? 5 : 10) * magnitude;
  return { min: Math.floor(min / tick) * tick, max: Math.ceil(max / tick) * tick };
}
