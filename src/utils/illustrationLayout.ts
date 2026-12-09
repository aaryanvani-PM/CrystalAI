import { markBounds, connectorPoints, connectorCurve, attachmentPoint } from './visualGeometry';
import type { VectorMark } from '../types/visualLab';

export interface LabelLayout {
  id: string; lines: string[]; x: number; y: number; width: number; height: number;
  fontSize: number; anchorX: number; anchorY: number; moved: boolean; leaderX?: number; leaderY?: number;
}
const clamp = (n: number, min: number, max: number) => Math.min(Math.max(n, min), max);
const intersects = (a: LabelLayout, b: LabelLayout) => a.x < b.x + b.width + 5 && a.x + a.width + 5 > b.x && a.y < b.y + b.height + 4 && a.y + a.height + 4 > b.y;
function wrap(text: string, max: number) {
  const words = text.trim().split(/\s+/), lines: string[] = [];
  for (const word of words) {
    const chunks = word.length > max ? word.match(new RegExp(`.{1,${max}}`, 'gu')) || [word] : [word];
    for (const chunk of chunks) {
      if (lines.length && `${lines.at(-1)} ${chunk}`.length <= max) lines[lines.length - 1] += ` ${chunk}`;
      else lines.push(chunk);
    }
  }
  return lines;
}
/** Labels are laid out independently of the scientific geometry. Never move an object to fit text. */
export function layoutIllustrationLabels(marks: VectorMark[], width: number, height: number): LabelLayout[] {
  const placed: LabelLayout[] = [], pad = 12;
  for (const authored of marks.filter(m => m.type === 'text' && m.text?.trim() && m.opacity !== 0)) {
    const target = authored.targetId ? marks.find(m => m.id === authored.targetId) : undefined;
    if(target?.type==='connector' && (target.opacity??1)<0.2) continue;
    if(target?.opacity===0) continue;
    let targetBox = target && markBounds(target);
    if (target?.type === 'connector') { const p = connectorCurve(target, marks); targetBox = { x: p.midpoint.x, y: p.midpoint.y, width: 0, height: 0 }; }
    const side = authored.labelSide || 'right', gap = 18;
    const specifiedAnchor = target && target.type !== 'connector' && authored.targetPort ? attachmentPoint(target, authored.targetPort) : undefined;
    const anchor = specifiedAnchor || (targetBox ? { x: targetBox.x + targetBox.width * (side === 'left' ? 0 : side === 'right' ? 1 : 0.5), y: targetBox.y + targetBox.height * (side === 'top' ? 0 : side === 'bottom' ? 1 : 0.5) } : undefined);
    const mark = anchor ? { ...authored, x: anchor.x + (side === 'right' ? gap : side === 'left' ? -gap : 0), y: anchor.y + (side === 'top' ? -gap : side === 'bottom' ? gap + (authored.fontSize || 18) : 5), anchor: side === 'left' ? 'end' as const : side === 'right' ? 'start' as const : 'middle' as const } : authored;
    let fontSize = clamp(mark.fontSize || 18, 14, Math.min(30, height / 8));
    let maxWidth = Math.min(width - pad * 2, Math.max(95, width * 0.32));
    const glyphWidth = /[^\u0000-\u024f]/u.test(mark.text!) ? 1 : 0.57;
    let lines = wrap(mark.text!, Math.max(2, Math.floor((maxWidth - 8) / (fontSize * glyphWidth))));
    while (lines.length * fontSize * 1.22 + 4 > height - 2 * pad && (maxWidth < width - 2 * pad || fontSize > 10)) {
      if (maxWidth < width - 2 * pad) maxWidth = Math.min(width - 2 * pad, maxWidth * 1.3);
      else fontSize = Math.max(10, fontSize - 1);
      lines = wrap(mark.text!, Math.max(2, Math.floor((maxWidth - 8) / (fontSize * glyphWidth))));
    }
    const w = Math.min(maxWidth, Math.max(...lines.map(l => l.length), 1) * fontSize * glyphWidth + 8);
    const h = Math.min(height - 2 * pad, lines.length * fontSize * 1.22 + 4);
    const anchorX = anchor?.x ?? clamp(mark.x ?? 0, pad, width - pad), anchorY = anchor?.y ?? clamp(mark.y ?? 0, pad, height - pad);
    const initialX = (mark.x || 0) - (mark.anchor === 'middle' ? w / 2 : mark.anchor === 'end' ? w : 0);
    const initialY = (mark.y || 0) - fontSize;
    const base: LabelLayout = { id: mark.id, lines, fontSize, width: w, height: h, anchorX, anchorY, x: clamp(initialX, pad, width - pad - w), y: clamp(initialY, pad, height - pad - h), moved: false };
    let best = base, bestScore = Infinity;
    const obstacles = anchor ? marks.filter(m => m.type !== 'text' && m.type !== 'connector' && m.opacity !== 0).map(markBounds).filter((b): b is NonNullable<typeof b> => Boolean(b && b.width < width * 0.9 && b.height < height * 0.9)) : [];
    const seeds = [{ x: base.x, y: base.y }];
    if (targetBox) seeds.push(
      { x: targetBox.x - w - gap, y: targetBox.y + targetBox.height / 2 - h / 2 },
      { x: targetBox.x + targetBox.width + gap, y: targetBox.y + targetBox.height / 2 - h / 2 },
      { x: targetBox.x + targetBox.width / 2 - w / 2, y: targetBox.y - h - gap },
      { x: targetBox.x + targetBox.width / 2 - w / 2, y: targetBox.y + targetBox.height + gap },
    );
    // Bounded candidate search, keeping the closest collision-free position.
    for (const seed of seeds) for (const dy of [0, -1, 1, -2, 2, -3, 3, -4, 4, -6, 6]) for (const dx of [0, -1, 1, -2, 2]) {
      const candidate = { ...base, x: clamp(seed.x + dx * Math.max(25, w / 2), pad, width - pad - w), y: clamp(seed.y + dy * (h + 5), pad, height - pad - h) };
      const collisions = placed.filter(p => intersects(candidate, p)).length;
      const coveredArea = obstacles.reduce((sum, b) => sum + Math.max(0, Math.min(candidate.x + candidate.width, b.x + b.width) - Math.max(candidate.x, b.x)) * Math.max(0, Math.min(candidate.y + candidate.height, b.y + b.height) - Math.max(candidate.y, b.y)), 0);
      const score = collisions * width * height + coveredArea * 50 + Math.hypot(candidate.x - initialX, candidate.y - initialY);
      if (score < bestScore) { bestScore = score; best = candidate; }
    }
    if (targetBox && anchor && !specifiedAnchor) { best.anchorX = clamp(best.x + w / 2, targetBox.x, targetBox.x + targetBox.width); best.anchorY = clamp(best.y + h / 2, targetBox.y, targetBox.y + targetBox.height); }
    best.leaderX = clamp(best.anchorX, best.x, best.x + best.width);
    best.leaderY = clamp(best.anchorY, best.y, best.y + best.height);
    best.moved = Boolean(anchor) || Math.hypot(best.x - initialX, best.y - initialY) > 18;
    placed.push(best);
  }
  return placed;
}

/** Contrast against the last filled simple shape under the label, not the app theme alone. */
export function illustrationTextColor(marks: VectorMark[], x: number, y: number) {
  let surface = [16, 23, 25];
  for (const m of marks) {
    if (!m.fill?.startsWith('#') || m.opacity === 0) continue;
    const inside = m.type === 'rect' ? x >= m.x! && x <= m.x! + m.width! && y >= m.y! && y <= m.y! + m.height!
      : m.type === 'circle' ? (x - m.cx!) ** 2 + (y - m.cy!) ** 2 <= m.r! ** 2
      : m.type === 'ellipse' && m.rx! > 0 && m.ry! > 0 ? ((x - m.cx!) / m.rx!) ** 2 + ((y - m.cy!) / m.ry!) ** 2 <= 1 : false;
    if (inside) {
      let hex = m.fill.slice(1);
      if (hex.length <= 4) hex = hex.split('').map(c => c + c).join('');
      const alpha = (m.opacity ?? 1) * (hex.length === 8 ? parseInt(hex.slice(6, 8), 16) / 255 : 1);
      const color = [0, 2, 4].map(i => parseInt(hex.slice(i, i + 2), 16));
      surface = surface.map((channel, i) => channel * (1 - alpha) + color[i] * alpha);
    }
  }
  const rgb = surface.map(v => v / 255).map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2] > 0.179 ? '#0f172a' : '#f1f5f9';
}
