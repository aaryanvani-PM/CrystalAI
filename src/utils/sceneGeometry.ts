export interface ScenePoint { x: number; y: number }
/** Include labels/notes in vertical spacing; two columns keep narrow embeds compact; labels scale separately. */
export function sceneLayout(count: number, availableWidth: number) {
  const columns = Math.max(1, Math.min(count, 3, Math.floor(Math.max(440, availableWidth) / 220)));
  return { width: columns * 220, height: Math.ceil(count / columns) * 260,
    positions: Array.from({ length: count }, (_, i) => ({ x: (i % columns + 0.5) * 220, y: Math.floor(i / columns) * 260 + 85 })) };
}
export function sceneEdge(a: ScenePoint, b: ScenePoint, reverse: boolean, width: number) {
  const dx = b.x - a.x, dy = b.y - a.y;
  // A nonadjacent vertical edge travels beside intervening objects, with a rotated label.
  if (dx === 0 && Math.abs(dy) > 265) {
    const rail = width - 10;
    return { d: `M ${a.x + 70} ${a.y} H ${rail} V ${b.y} H ${b.x + 78}`, x: rail, y: (a.y + b.y) / 2, rotation: 90 };
  }
  let start: ScenePoint, end: ScenePoint;
  if (dx === 0) {
    start = { x: a.x, y: a.y + (dy > 0 ? 150 : -60) };
    end = { x: b.x, y: b.y + (dy > 0 ? -60 : 150) };
  } else {
    start = { x: a.x + Math.sign(dx) * 70, y: a.y + (dy ? Math.sign(dy) * 20 : 0) };
    end = { x: b.x - Math.sign(dx) * 78, y: b.y - (dy ? Math.sign(dy) * 20 : 0) };
  }
  const mx = (start.x + end.x) / 2, my = (start.y + end.y) / 2;
  const length = Math.hypot(dx, dy), bend = reverse ? 40 : 0;
  const control = { x: mx - dy / length * bend, y: Math.abs(dx) > 235 && dy === 0 ? -40 : my + dx / length * bend };
  return { d: `M ${start.x} ${start.y} Q ${control.x} ${control.y} ${end.x} ${end.y}`, x: mx / 2 + control.x / 2, y: my / 2 + control.y / 2, rotation: 0 };
}

export function sceneLines(text: string, limit = 14): string[] {
  const lines: string[] = [];
  for (const word of text.split(/\s+/).filter(Boolean)) {
    if (lines.length && lines[lines.length - 1].length + word.length + 1 <= limit) lines[lines.length - 1] += ` ${word}`;
    else if (word.length <= limit) lines.push(word);
    else { for (let i = 0; i < word.length; i += limit) lines.push(word.slice(i, i + limit)); }
  }
  return lines;
}
