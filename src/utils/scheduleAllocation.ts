/** Evenly distribute a count across actual slots, preserving intentional zero values. */
export function allocateSchedule(labels: string[], baseline: number[], additional: number[], requestedCount: number) {
  const count = Math.min(labels.length, Math.max(0, Math.round(requestedCount)));
  const indices = new Set(Array.from({ length: count }, (_, i) => Math.floor(i * labels.length / count)));
  const rows = labels.map((label, i) => ({ label, baseline: baseline[i] ?? 0, additional: indices.has(i) ? additional[i] ?? 0 : 0, active: indices.has(i) }));
  return { rows, count, baselineTotal: rows.reduce((sum, row) => sum + row.baseline, 0), additionalTotal: rows.reduce((sum, row) => sum + row.additional, 0) };
}
