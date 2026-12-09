import type { VectorMark } from '../types/visualLab';
import type { ObjectPort } from '../types/visualObjects';
export interface Bounds { x: number; y: number; width: number; height: number }
export interface Point { x: number; y: number }
export function rotatePoint(point: Point, center: Point, degrees = 0): Point {
  const theta = (degrees % 360) * Math.PI / 180, dx = point.x - center.x, dy = point.y - center.y;
  return { x: center.x + dx * Math.cos(theta) - dy * Math.sin(theta), y: center.y + dx * Math.sin(theta) + dy * Math.cos(theta) };
}
/** Normalized geometry shared by rendering, attachment points, and tests. */
export function sliderCrankGeometry(phase = 0) {
  const theta = (phase % 360) * Math.PI / 180, radius = 12, rod = 36;
  const pin = { x: 50 + radius * Math.sin(theta), y: 74 - radius * Math.cos(theta) };
  const displacement = radius + rod - radius * Math.cos(theta) - Math.sqrt(rod ** 2 - (radius * Math.sin(theta)) ** 2);
  return { center: { x: 50, y: 74 }, pin, slider: { x: 50, y: 26 + displacement }, radius, rod, displacement };
}
export function markBounds(mark: VectorMark): Bounds | undefined {
  const m = mark;
  if (m.type === 'object' || m.type === 'glyph' || m.type === 'rect') {
    const box = { x: m.x!, y: m.y!, width: m.width!, height: m.height! };
    if (!['object', 'glyph'].includes(m.type) || !m.rotation) return box;
    const center = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    const corners = [[box.x, box.y], [box.x + box.width, box.y], [box.x, box.y + box.height], [box.x + box.width, box.y + box.height]].map(([x, y]) => rotatePoint({ x, y }, center, m.rotation));
    const xs = corners.map(p => p.x), ys = corners.map(p => p.y);
    return { x: Math.min(...xs), y: Math.min(...ys), width: Math.max(...xs) - Math.min(...xs), height: Math.max(...ys) - Math.min(...ys) };
  }
  if (m.type === 'circle' || m.type === 'ellipse') {
    const rx = m.type === 'circle' ? m.r! : m.rx!, ry = m.type === 'circle' ? m.r! : m.ry!;
    return { x: m.cx! - rx, y: m.cy! - ry, width: rx * 2, height: ry * 2 };
  }
  if (m.type === 'line') return { x: Math.min(m.x!, m.x2!), y: Math.min(m.y!, m.y2!), width: Math.abs(m.x2! - m.x!), height: Math.abs(m.y2! - m.y!) };
  return undefined; // Path extents require curve-aware analysis, never guess from command arguments.
}
export function attachmentPoint(mark: VectorMark, port: ObjectPort = 'center'): Point {
  let box = markBounds(mark);
  if (!box || mark.type === 'connector' || mark.type === 'text') throw new Error(`Mark ${mark.id} (${mark.type}) cannot be a connection endpoint. Use object/rect/circle/ellipse/line, or add an invisible geometric anchor at the joint of a custom path.`);
  if (mark.type === 'object' || mark.type === 'glyph') box = { x: mark.x!, y: mark.y!, width: mark.width!, height: mark.height! };
  let point: Point;
  if (!['center', 'top', 'right', 'bottom', 'left'].includes(port)) {
    if (mark.type !== 'object') throw new Error('Named part ports belong to illustrated objects.');
    let local: Point | undefined;
    if (mark.object === 'slider-crank' && ['drive', 'slider'].includes(port)) { const geometry = sliderCrankGeometry(mark.phase); local = port === 'drive' ? geometry.center : geometry.slider; }
    if (mark.object === 'boat') local = ({ engine: { x: 29.5, y: 55.5 }, stern: { x: 10, y: 58 }, bow: { x: 90, y: 55 } } as Record<string, Point>)[port];
    if (mark.object === 'cell' && port === 'nucleus') local = { x: 48, y: 48 };
    if (mark.object === 'leaf') local = ({ stem: { x: 8, y: 94 }, tip: { x: 87, y: 10 } } as Record<string, Point>)[port];
    if (!local) throw new Error(`Port ${port} does not exist on this object.`);
    const rigid = ['slider-crank', 'rotor', 'gear'].includes(mark.object || '');
    const sx = rigid ? Math.min(box.width, box.height) : box.width, sy = rigid ? sx : box.height;
    point = { x: box.x + (box.width - sx) / 2 + (mark.flipX ? 100 - local.x : local.x) / 100 * sx, y: box.y + (box.height - sy) / 2 + local.y / 100 * sy };
  } else point = { x: box.x + box.width * (port === 'left' ? 0 : port === 'right' ? 1 : 0.5), y: box.y + box.height * (port === 'top' ? 0 : port === 'bottom' ? 1 : 0.5) };
  return mark.type === 'object' || mark.type === 'glyph' ? rotatePoint(point, { x: box.x + box.width / 2, y: box.y + box.height / 2 }, mark.rotation) : point;
}
export function connectorPoints(mark: VectorMark, marks: VectorMark[]) {
  const byId = new Map(marks.map(m => [m.id, m])), from = byId.get(mark.fromId!), to = byId.get(mark.toId!);
  if (!from || !to || from === to && (mark.fromPort || 'center') === (mark.toPort || 'center')) throw new Error('Connections need existing objects and distinct attachment points.');
  return { from: attachmentPoint(from, mark.fromPort), to: attachmentPoint(to, mark.toPort) };
}
/** Quadratic control point. Reversed edges with the same bend separate automatically. */
export function connectorCurve(mark: VectorMark, marks: VectorMark[]) {
  const {from,to}=connectorPoints(mark,marks), dx=to.x-from.x,dy=to.y-from.y,length=Math.hypot(dx,dy)||1;
  const control={x:(from.x+to.x)/2-dy/length*(mark.bend||0),y:(from.y+to.y)/2+dx/length*(mark.bend||0)};
  const midpoint={x:(from.x+to.x)/4+control.x/2,y:(from.y+to.y)/4+control.y/2};
  return{from,to,control,midpoint};
}
export function validateVisualReferences(marks: VectorMark[]) {
  const byId = new Map(marks.map(m => [m.id, m]));
  for (const m of marks) {
    if (m.type === 'connector') connectorPoints(m, marks);
    if (m.type === 'text' && m.targetId) {
      const target = byId.get(m.targetId);
      if (!target || target.type !== 'connector' && !markBounds(target)) throw new Error('A label must attach to an existing drawable object.');
      if (target.type === 'connector' && m.targetPort && m.targetPort !== 'center') throw new Error('Connector labels attach at center; named part ports belong to objects.');
      if (target.type !== 'connector' && m.targetPort) attachmentPoint(target, m.targetPort);
    }
  }
}
/** Check actual scene coordinates rather than the old +/-10000 safety bound. */
export function viewportViolations(marks: VectorMark[], width: number, height: number): string[] {
  return marks.flatMap(m => {
    if (m.opacity === 0 || m.type === 'text') return [];
    let b = markBounds(m);
    if (m.type === 'connector') { const { from, to, control } = connectorCurve(m, marks); const xs=[from.x,to.x,control.x],ys=[from.y,to.y,control.y]; b = { x: Math.min(...xs), y: Math.min(...ys), width: Math.max(...xs)-Math.min(...xs), height: Math.max(...ys)-Math.min(...ys) }; }
    return b && (b.x < -2 || b.y < -2 || b.x + b.width > width + 2 || b.y + b.height > height + 2) ? [`${m.id} extends outside the ${width}×${height} canvas (${Math.round(b.x)},${Math.round(b.y)} to ${Math.round(b.x + b.width)},${Math.round(b.y + b.height)}). Keep the entire motion inside the frame.`] : [];
  });
}
