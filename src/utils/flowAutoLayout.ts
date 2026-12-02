import { FlowEdge, FlowLayoutType, FlowNode } from '../types/infographic';

export interface PositionedFlowNode {
  node: FlowNode;
  x: number;
  y: number;
  width: number;
  height: number;
  /** Accent bucket (0..5) derived from group or position */
  colorIndex: number;
}

export interface RoutedFlowEdge {
  edge: FlowEdge;
  pathD: string;
  labelX: number;
  labelY: number;
  pillWidth: number;
}

export interface LayoutColumnHeader {
  label: string;
  x: number;
  y: number;
}

export interface TimelineMarker {
  nodeId: string;
  x: number;
  y: number;
  stemEndY: number;
  phaseLabel: string;
  index: number;
}

export interface LayoutBounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  width: number;
  height: number;
}

export interface FlowAutoLayoutResult {
  nodes: PositionedFlowNode[];
  edges: RoutedFlowEdge[];
  bounds: LayoutBounds;
  /** Subtle structural guides specific to the chosen concept shape */
  cycleGuide?: { cx: number; cy: number; rx: number; ry: number };
  columnHeaders?: LayoutColumnHeader[];
  columnDividersX?: number[];
  columnDividerBoundsY?: { top: number; bottom: number };
  timelineSpine?: { y: number; startX: number; endX: number; markers: TimelineMarker[] };
}

export interface FitTransformResult {
  canvasWidth: number;
  canvasHeight: number;
  scale: number;
  translateX: number;
  translateY: number;
}

// Strict minimum spacing & fixed full-size node dimensions (never shrink cards!)
export const CARD_W = 220;
export const CARD_H = 84;
export const MIN_H_GAP = 96;
export const MIN_V_GAP = 64;
export const PILL_H = 24;
const PILL_GAP_PAD = 36; // >= 18px connector visibility on each side of the centered pill

export function computePillWidth(verb?: string): number {
  const clean = (verb || '').trim();
  if (!clean) return 0;
  return Math.max(76, Math.round(clean.length * 7.1 + 26));
}

function requiredGapForEdges(edges: FlowEdge[], minGap: number): number {
  let gap = minGap;
  for (const e of edges) {
    const pw = computePillWidth(e.verb);
    if (pw > 0) {
      gap = Math.max(gap, pw + PILL_GAP_PAD);
    }
  }
  return Math.ceil(gap);
}

function getGroupColorMap(nodes: FlowNode[]): Map<string, number> {
  const map = new Map<string, number>();
  let nextIdx = 0;
  nodes.forEach((n) => {
    const key = (n.group || '').trim().toLowerCase();
    if (key && !map.has(key)) {
      map.set(key, nextIdx % 6);
      nextIdx++;
    }
  });
  return map;
}

/** Topological order (Kahn's algorithm with graceful cycle breaking). */
function topologicalOrder(nodes: FlowNode[], edges: FlowEdge[]): FlowNode[] {
  const idToNode = new Map(nodes.map((n) => [n.id, n]));
  const inDeg = new Map<string, number>(nodes.map((n) => [n.id, 0]));
  const adj = new Map<string, string[]>(nodes.map((n) => [n.id, []]));

  edges.forEach((e) => {
    if (idToNode.has(e.from) && idToNode.has(e.to) && e.from !== e.to) {
      adj.get(e.from)!.push(e.to);
      inDeg.set(e.to, (inDeg.get(e.to) || 0) + 1);
    }
  });

  const queue: string[] = [];
  nodes.forEach((n) => {
    if ((inDeg.get(n.id) || 0) === 0) queue.push(n.id);
  });

  const result: FlowNode[] = [];
  const visited = new Set<string>();

  while (queue.length > 0) {
    const id = queue.shift()!;
    if (visited.has(id)) continue;
    visited.add(id);
    const node = idToNode.get(id);
    if (node) result.push(node);
    for (const next of adj.get(id) || []) {
      inDeg.set(next, (inDeg.get(next) || 1) - 1);
      if ((inDeg.get(next) || 0) <= 0 && !visited.has(next)) {
        queue.push(next);
      }
    }
  }

  nodes.forEach((n) => {
    if (!visited.has(n.id)) result.push(n);
  });

  return result;
}

/** BFS depth levels from root(s) for tree/branch/hierarchy layouts. */
function computeBfsLevels(nodes: FlowNode[], edges: FlowEdge[]): {
  levels: FlowNode[][];
  depthById: Map<string, number>;
} {
  const idToNode = new Map(nodes.map((n) => [n.id, n]));
  const inDeg = new Map<string, number>(nodes.map((n) => [n.id, 0]));
  const adj = new Map<string, string[]>(nodes.map((n) => [n.id, []]));

  edges.forEach((e) => {
    if (idToNode.has(e.from) && idToNode.has(e.to) && e.from !== e.to) {
      adj.get(e.from)!.push(e.to);
      inDeg.set(e.to, (inDeg.get(e.to) || 0) + 1);
    }
  });

  const roots = nodes.filter((n) => (inDeg.get(n.id) || 0) === 0);
  const startNodes = roots.length > 0 ? roots : nodes.slice(0, 1);

  const depthById = new Map<string, number>();
  const queue: string[] = [];

  startNodes.forEach((r) => {
    depthById.set(r.id, 0);
    queue.push(r.id);
  });

  while (queue.length > 0) {
    const curr = queue.shift()!;
    const currDepth = depthById.get(curr) || 0;
    for (const next of adj.get(curr) || []) {
      if (!depthById.has(next)) {
        depthById.set(next, Math.min(currDepth + 1, 4));
        queue.push(next);
      }
    }
  }

  nodes.forEach((n) => {
    if (!depthById.has(n.id)) {
      depthById.set(n.id, nodes.length > 1 ? 1 : 0);
    }
  });

  const maxDepth = Math.max(0, ...Array.from(depthById.values()));
  const levels: FlowNode[][] = Array.from({ length: maxDepth + 1 }, () => []);
  nodes.forEach((n) => {
    const d = depthById.get(n.id) ?? 0;
    levels[d].push(n);
  });

  return { levels, depthById };
}

/** Point on the border of a centered rectangle along direction toward (targetX, targetY). */
function rectBorderAnchor(
  cx: number,
  cy: number,
  w: number,
  h: number,
  targetX: number,
  targetY: number,
  pad = 2
): { x: number; y: number } {
  const dx = targetX - cx;
  const dy = targetY - cy;
  if (dx === 0 && dy === 0) return { x: cx, y: cy };
  const hw = w / 2 + pad;
  const hh = h / 2 + pad;
  const scaleX = dx !== 0 ? hw / Math.abs(dx) : Infinity;
  const scaleY = dy !== 0 ? hh / Math.abs(dy) : Infinity;
  const t = Math.min(scaleX, scaleY);
  return { x: cx + dx * t, y: cy + dy * t };
}

/** De-collide edge label pills against nodes and against each other without breaking gap centering. */
function decollidePills(routed: RoutedFlowEdge[], nodes: PositionedFlowNode[]): void {
  const hitsAnyNode = (lx: number, ly: number, halfW: number) =>
    nodes.some(
      (np) =>
        Math.abs(lx - np.x) < np.width / 2 + halfW + 8 &&
        Math.abs(ly - np.y) < np.height / 2 + PILL_H / 2 + 8
    );

  for (let i = 0; i < routed.length; i++) {
    const a = routed[i];
    if (!a.pillWidth) continue;
    const halfW = a.pillWidth / 2;

    // 1. Ensure zero overlap with any node card
    if (hitsAnyNode(a.labelX, a.labelY, halfW)) {
      const offsets = [
        [0, -28],
        [0, 28],
        [0, -48],
        [0, 48],
        [halfW + 24, 0],
        [-(halfW + 24), 0],
      ];
      for (const [ox, oy] of offsets) {
        if (!hitsAnyNode(a.labelX + ox, a.labelY + oy, halfW)) {
          a.labelX += ox;
          a.labelY += oy;
          break;
        }
      }
    }

    // 2. Ensure zero overlap with previously placed pills
    for (let j = 0; j < i; j++) {
      const b = routed[j];
      if (!b.pillWidth) continue;
      const overlapX = Math.abs(a.labelX - b.labelX) < (a.pillWidth + b.pillWidth) / 2 + 10;
      const overlapY = Math.abs(a.labelY - b.labelY) < PILL_H + 8;
      if (overlapX && overlapY) {
        const shiftDown = b.labelY + PILL_H + 10;
        const shiftUp = b.labelY - PILL_H - 10;
        if (!hitsAnyNode(a.labelX, shiftDown, halfW)) {
          a.labelY = shiftDown;
        } else if (!hitsAnyNode(a.labelX, shiftUp, halfW)) {
          a.labelY = shiftUp;
        } else {
          a.labelY = shiftDown;
        }
      }
    }
  }
}

/** Extract all numeric x,y coordinate pairs from SVG path string so bounds include curved arcs/arches. */
function expandBoundsWithPath(
  pathD: string,
  expand: (x: number, y: number, padX?: number, padY?: number) => void
): void {
  const nums = pathD.match(/-?\d+(?:\.\d+)?/g);
  if (!nums) return;
  // Walk tokens safely for M, L, C, Q, H, V
  const tokens = pathD.match(/[MLCQHV]|-?\d+(?:\.\d+)?/g) || [];
  let cx = 0;
  let cy = 0;
  let idx = 0;
  while (idx < tokens.length) {
    const cmd = tokens[idx++];
    if (cmd === 'M' || cmd === 'L') {
      cx = Number(tokens[idx++]);
      cy = Number(tokens[idx++]);
      expand(cx, cy, 8, 8);
    } else if (cmd === 'H') {
      cx = Number(tokens[idx++]);
      expand(cx, cy, 8, 8);
    } else if (cmd === 'V') {
      cy = Number(tokens[idx++]);
      expand(cx, cy, 8, 8);
    } else if (cmd === 'Q') {
      const qx = Number(tokens[idx++]);
      const qy = Number(tokens[idx++]);
      const ex = Number(tokens[idx++]);
      const ey = Number(tokens[idx++]);
      // Quadratic midpoint bound
      expand(0.25 * cx + 0.5 * qx + 0.25 * ex, 0.25 * cy + 0.5 * qy + 0.25 * ey, 10, 10);
      cx = ex;
      cy = ey;
      expand(cx, cy, 8, 8);
    } else if (cmd === 'C') {
      const c1x = Number(tokens[idx++]);
      const c1y = Number(tokens[idx++]);
      const c2x = Number(tokens[idx++]);
      const c2y = Number(tokens[idx++]);
      const ex = Number(tokens[idx++]);
      const ey = Number(tokens[idx++]);
      expand(
        0.125 * cx + 0.375 * c1x + 0.375 * c2x + 0.125 * ex,
        0.125 * cy + 0.375 * c1y + 0.375 * c2y + 0.125 * ey,
        10,
        10
      );
      cx = ex;
      cy = ey;
      expand(cx, cy, 8, 8);
    }
  }
}

/** Computes exact content bounding box covering all nodes, edges, pills, and shape guides. */
function computeLayoutBounds(
  nodes: PositionedFlowNode[],
  edges: RoutedFlowEdge[],
  extras: {
    cycleGuide?: { cx: number; cy: number; rx: number; ry: number };
    columnHeaders?: LayoutColumnHeader[];
    timelineSpine?: { y: number; startX: number; endX: number; markers: TimelineMarker[] };
  }
): LayoutBounds {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  const expand = (x: number, y: number, padX = 0, padY = 0) => {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    minX = Math.min(minX, x - padX);
    maxX = Math.max(maxX, x + padX);
    minY = Math.min(minY, y - padY);
    maxY = Math.max(maxY, y + padY);
  };

  nodes.forEach((n) => {
    expand(n.x, n.y, n.width / 2 + 4, n.height / 2 + 4);
  });

  edges.forEach((e) => {
    expandBoundsWithPath(e.pathD, expand);
    if (e.pillWidth > 0) {
      expand(e.labelX, e.labelY, e.pillWidth / 2 + 6, PILL_H / 2 + 6);
    }
  });

  if (extras.cycleGuide) {
    expand(
      extras.cycleGuide.cx,
      extras.cycleGuide.cy,
      extras.cycleGuide.rx + 8,
      extras.cycleGuide.ry + 8
    );
  }

  if (extras.columnHeaders) {
    extras.columnHeaders.forEach((hdr) => {
      expand(hdr.x, hdr.y, Math.max(60, hdr.label.length * 4.5), 14);
    });
  }

  if (extras.timelineSpine) {
    const posMap = new Map(nodes.map((n) => [n.node.id, n]));
    extras.timelineSpine.markers.forEach((m) => {
      expand(m.x, m.y, 12, 12);
      const pos = posMap.get(m.nodeId);
      if (pos) {
        const isAbove = m.stemEndY < m.y;
        const labelY = isAbove ? pos.y - pos.height / 2 - 14 : pos.y + pos.height / 2 + 20;
        expand(m.x, labelY, Math.max(48, m.phaseLabel.length * 4), 12);
      }
    });
  }

  if (!Number.isFinite(minX)) {
    return { minX: 0, minY: 0, maxX: 600, maxY: 200, width: 600, height: 200 };
  }

  return {
    minX,
    minY,
    maxX,
    maxY,
    width: Math.max(1, maxX - minX),
    height: Math.max(1, maxY - minY),
  };
}

/**
 * Fit-to-content transform:
 * - Scales and centers the diagram to fill ~85% of canvas width (node scale capped at 1.25x).
 * - Canvas height = scaled content height + 96px padding (min 360px), never a fixed tall box.
 */
export function computeFitTransform(
  bounds: LayoutBounds,
  containerWidth: number
): FitTransformResult {
  const canvasWidth = Math.max(320, Math.round(containerWidth));
  const targetWidth = canvasWidth * 0.85;
  const rawScale = targetWidth / Math.max(bounds.width, 1);
  const scale = Math.min(1.25, Math.max(0.32, rawScale));

  const scaledHeight = bounds.height * scale;
  const canvasHeight = Math.max(360, Math.round(scaledHeight + 96));

  const contentCx = (bounds.minX + bounds.maxX) / 2;
  const contentCy = (bounds.minY + bounds.maxY) / 2;

  const translateX = canvasWidth / 2 - contentCx * scale;
  const translateY = canvasHeight / 2 - contentCy * scale;

  return {
    canvasWidth,
    canvasHeight,
    scale,
    translateX,
    translateY,
  };
}

/**
 * Pure deterministic SVG auto-layout engine for all 6 generic flow shapes:
 * linear, cycle, branch, hierarchy, cause-effect, timeline.
 *
 * Spacing invariants guaranteed across all layouts:
 * - Minimum 96px horizontal gap & 64px vertical gap between nodes (zero touch/overlap).
 * - Gaps dynamically widen whenever an edge verb label is wider than the minimum gap.
 * - Verb labels sit centered on edge midpoints inside the gap, never overlapping nodes.
 * - Linear flows with > 4 nodes wrap into a snake (left->right, down, right->left) at full node size.
 */
export function computeFlowAutoLayout(
  layout: FlowLayoutType,
  rawNodes: FlowNode[],
  rawEdges: FlowEdge[],
  options: { maxLinearColumns?: number } = {}
): FlowAutoLayoutResult {
  const nodes = rawNodes.slice(0, 7);
  const validIds = new Set(nodes.map((n) => n.id));
  const edges = rawEdges.filter(
    (e) => validIds.has(e.from) && validIds.has(e.to) && e.from !== e.to
  );
  const groupColorMap = getGroupColorMap(nodes);

  const colorFor = (node: FlowNode, fallbackIdx: number) => {
    const g = (node.group || '').trim().toLowerCase();
    return g && groupColorMap.has(g) ? groupColorMap.get(g)! : fallbackIdx % 6;
  };

  // =========================================================================
  // 1. CYCLE LAYOUT (Clockwise Elliptical Ring with Dynamic Gap Expansion)
  // =========================================================================
  if (layout === 'cycle') {
    const ordered: FlowNode[] = [];
    const seen = new Set<string>();
    const nodeById = new Map(nodes.map((n) => [n.id, n]));
    let curr: FlowNode | undefined = nodes[0];
    while (curr && !seen.has(curr.id)) {
      ordered.push(curr);
      seen.add(curr.id);
      const nextEdge = edges.find((e) => e.from === curr!.id && !seen.has(e.to));
      curr = nextEdge ? nodeById.get(nextEdge.to) : undefined;
    }
    nodes.forEach((n) => {
      if (!seen.has(n.id)) ordered.push(n);
    });

    const count = Math.max(ordered.length, 1);
    const maxPillW = Math.max(0, ...edges.map((e) => computePillWidth(e.verb)));
    const reqArcGap = Math.max(MIN_H_GAP, maxPillW + PILL_GAP_PAD);

    let rx = count <= 3 ? 280 : count === 4 ? 320 : 390;
    let ry = count <= 3 ? 160 : count === 4 ? 175 : 215;

    const placeRing = (radX: number, radY: number): PositionedFlowNode[] =>
      ordered.map((node, i) => {
        const angle = -Math.PI / 2 + (2 * Math.PI * i) / count;
        return {
          node,
          x: Math.round(radX * Math.cos(angle)),
          y: Math.round(radY * Math.sin(angle)),
          width: CARD_W,
          height: CARD_H,
          colorIndex: colorFor(node, i),
        };
      });

    // Dynamically expand ring until every pair obeys >=96px H / >=64px V gap AND every edge fits its verb pill
    let positioned = placeRing(rx, ry);
    for (let iter = 0; iter < 16; iter++) {
      let needsExpand = false;
      for (let i = 0; i < positioned.length; i++) {
        for (let j = i + 1; j < positioned.length; j++) {
          const a = positioned[i];
          const b = positioned[j];
          const dx = Math.abs(a.x - b.x);
          const dy = Math.abs(a.y - b.y);
          const clearH = dx >= CARD_W + MIN_H_GAP;
          const clearV = dy >= CARD_H + MIN_V_GAP;
          if (!clearH && !clearV) {
            needsExpand = true;
            break;
          }
        }
        if (needsExpand) break;
      }

      if (!needsExpand) {
        const posMapCheck = new Map(positioned.map((p) => [p.node.id, p]));
        for (const edge of edges) {
          const src = posMapCheck.get(edge.from);
          const dst = posMapCheck.get(edge.to);
          if (!src || !dst) continue;
          const start = rectBorderAnchor(src.x, src.y, src.width, src.height, dst.x, dst.y, 2);
          const end = rectBorderAnchor(dst.x, dst.y, dst.width, dst.height, src.x, src.y, 5);
          const span = Math.hypot(end.x - start.x, end.y - start.y);
          const edgeMin = Math.max(MIN_H_GAP, computePillWidth(edge.verb) + PILL_GAP_PAD);
          if (span < edgeMin * 0.92) {
            needsExpand = true;
            break;
          }
        }
      }

      if (!needsExpand) break;
      rx = Math.round(rx * 1.08 + reqArcGap * 0.04);
      ry = Math.round(ry * 1.07);
      positioned = placeRing(rx, ry);
    }

    const posMap = new Map(positioned.map((p) => [p.node.id, p]));
    const routed: RoutedFlowEdge[] = [];

    edges.forEach((edge) => {
      const src = posMap.get(edge.from);
      const dst = posMap.get(edge.to);
      if (!src || !dst) return;

      const midX = (src.x + dst.x) / 2;
      const midY = (src.y + dst.y) / 2;
      const len = Math.hypot(midX, midY) || 1;
      const bulge = count <= 3 ? 62 : 48;
      const ctrlX = midX + (midX / len) * bulge;
      const ctrlY = midY + (midY / len) * bulge;

      const start = rectBorderAnchor(src.x, src.y, src.width, src.height, ctrlX, ctrlY, 2);
      const end = rectBorderAnchor(dst.x, dst.y, dst.width, dst.height, ctrlX, ctrlY, 6);
      const pathD = `M ${start.x.toFixed(1)} ${start.y.toFixed(1)} Q ${ctrlX.toFixed(
        1
      )} ${ctrlY.toFixed(1)}, ${end.x.toFixed(1)} ${end.y.toFixed(1)}`;

      // Center pill directly on the quadratic Bezier midpoint inside the gap
      const curveMidX = 0.25 * start.x + 0.5 * ctrlX + 0.25 * end.x;
      const curveMidY = 0.25 * start.y + 0.5 * ctrlY + 0.25 * end.y;
      const pillWidth = computePillWidth(edge.verb);

      routed.push({
        edge,
        pathD,
        labelX: curveMidX,
        labelY: curveMidY,
        pillWidth,
      });
    });

    decollidePills(routed, positioned);
    const cycleGuide = { cx: 0, cy: 0, rx, ry };
    const bounds = computeLayoutBounds(positioned, routed, { cycleGuide });
    return { nodes: positioned, edges: routed, bounds, cycleGuide };
  }

  // =========================================================================
  // 2. BRANCH LAYOUT (Left-to-Right Decision Tree)
  // =========================================================================
  if (layout === 'branch') {
    const { levels, depthById } = computeBfsLevels(nodes, edges);
    const colCount = Math.max(levels.length, 1);

    // Compute dynamic horizontal gap per adjacent column pair
    const colXs: number[] = [0];
    for (let d = 0; d < colCount - 1; d++) {
      const gapEdges = edges.filter((e) => {
        const sd = depthById.get(e.from) ?? 0;
        const dd = depthById.get(e.to) ?? 0;
        return Math.min(sd, dd) <= d && Math.max(sd, dd) >= d + 1;
      });
      const gap = requiredGapForEdges(gapEdges, MIN_H_GAP + 16);
      colXs.push(colXs[d] + CARD_W + gap);
    }

    const rowPitchY = CARD_H + Math.max(MIN_V_GAP, 72);
    const positioned: PositionedFlowNode[] = [];

    levels.forEach((levelNodes, depth) => {
      const colX = colXs[depth];
      const count = levelNodes.length;
      levelNodes.forEach((node, idx) => {
        const y = Math.round((idx - (count - 1) / 2) * rowPitchY);
        positioned.push({
          node,
          x: colX,
          y,
          width: CARD_W,
          height: CARD_H,
          colorIndex: colorFor(node, depth + idx),
        });
      });
    });

    const posMap = new Map(positioned.map((p) => [p.node.id, p]));
    const routed: RoutedFlowEdge[] = [];
    const maxNodeBottom = positioned.reduce(
      (maxY, p) => Math.max(maxY, p.y + p.height / 2),
      CARD_H / 2
    );
    let backLoopLaneCount = 0;

    edges.forEach((edge) => {
      const src = posMap.get(edge.from);
      const dst = posMap.get(edge.to);
      if (!src || !dst) return;

      const srcDepth = depthById.get(edge.from) ?? 0;
      const dstDepth = depthById.get(edge.to) ?? 0;
      const pillWidth = computePillWidth(edge.verb);

      if (srcDepth === dstDepth) {
        // Same-column vertical connector
        const down = dst.y >= src.y;
        const startY = down ? src.y + src.height / 2 : src.y - src.height / 2;
        const endY = down ? dst.y - dst.height / 2 - 4 : dst.y + dst.height / 2 + 4;
        const pathD = `M ${src.x} ${startY} L ${dst.x} ${endY}`;
        routed.push({
          edge,
          pathD,
          labelX: src.x,
          labelY: (startY + endY) / 2,
          pillWidth,
        });
        return;
      }

      const forward = dst.x > src.x;
      const skipsIntermediate =
        Math.abs(dstDepth - srcDepth) > 1 &&
        positioned.some(
          (p) =>
            p.node.id !== edge.from &&
            p.node.id !== edge.to &&
            p.x > Math.min(src.x, dst.x) + 10 &&
            p.x < Math.max(src.x, dst.x) - 10 &&
            Math.abs(p.y - (src.y + dst.y) / 2) < CARD_H / 2 + 24
        );

      if (!forward || skipsIntermediate) {
        // Route retry / loop-back or skip edge cleanly underneath the diagram
        const laneY = maxNodeBottom + 46 + backLoopLaneCount * 38;
        backLoopLaneCount++;
        const startY = src.y + src.height / 2;
        const endY = dst.y + dst.height / 2 + 4;
        const dir = dst.x >= src.x ? 1 : -1;
        const r = 16;
        const pathD = `M ${src.x} ${startY} V ${laneY - r} Q ${src.x} ${laneY}, ${
          src.x + dir * r
        } ${laneY} H ${dst.x - dir * r} Q ${dst.x} ${laneY}, ${dst.x} ${laneY - r} V ${endY}`;
        routed.push({
          edge,
          pathD,
          labelX: (src.x + dst.x) / 2,
          labelY: laneY,
          pillWidth,
        });
        return;
      }

      const startX = src.x + src.width / 2;
      const endX = dst.x - dst.width / 2 - 4;
      const midX = (startX + endX) / 2;
      const pathD = `M ${startX} ${src.y} C ${midX} ${src.y}, ${midX} ${dst.y}, ${endX} ${dst.y}`;

      // Exact cubic Bezier midpoint at t=0.5 sits cleanly inside the expanded horizontal gap
      const labelX = midX;
      const labelY = (src.y + dst.y) / 2;

      routed.push({ edge, pathD, labelX, labelY, pillWidth });
    });

    decollidePills(routed, positioned);
    const bounds = computeLayoutBounds(positioned, routed, {});
    return { nodes: positioned, edges: routed, bounds };
  }

  // =========================================================================
  // 3. HIERARCHY LAYOUT (Top-Down Structural Breakdown Tree)
  // =========================================================================
  if (layout === 'hierarchy') {
    const { levels, depthById } = computeBfsLevels(nodes, edges);
    const rowCount = Math.max(levels.length, 1);

    // Dynamic vertical gap between rows (plenty of room for bus bar + centered verb pill)
    const rowYs: number[] = [0];
    for (let d = 0; d < rowCount - 1; d++) {
      const rowEdges = edges.filter((e) => (depthById.get(e.from) ?? 0) === d);
      const hasVerbs = rowEdges.some((e) => (e.verb || '').trim().length > 0);
      const vGap = hasVerbs ? Math.max(MIN_V_GAP, 108) : Math.max(MIN_V_GAP, 76);
      rowYs.push(rowYs[d] + CARD_H + vGap);
    }

    const rowPitchX = CARD_W + MIN_H_GAP;
    const positioned: PositionedFlowNode[] = [];

    levels.forEach((levelNodes, depth) => {
      const rowY = rowYs[depth];
      const count = levelNodes.length;
      levelNodes.forEach((node, idx) => {
        const x = Math.round((idx - (count - 1) / 2) * rowPitchX);
        positioned.push({
          node,
          x,
          y: rowY,
          width: CARD_W,
          height: CARD_H,
          colorIndex: colorFor(node, depth === 0 ? 0 : idx + 1),
        });
      });
    });

    const posMap = new Map(positioned.map((p) => [p.node.id, p]));
    const routed: RoutedFlowEdge[] = [];

    edges.forEach((edge) => {
      const src = posMap.get(edge.from);
      const dst = posMap.get(edge.to);
      if (!src || !dst) return;

      const startX = src.x;
      const startY = src.y + src.height / 2;
      const endX = dst.x;
      const endY = dst.y - dst.height / 2 - 4;
      const busY = Math.round(startY + 28);
      const pillWidth = computePillWidth(edge.verb);

      let pathD = '';
      let labelX = endX;
      let labelY = Math.round(busY + (endY - busY) * 0.48);

      if (Math.abs(endX - startX) < 12) {
        pathD = `M ${startX} ${startY} L ${endX} ${endY}`;
        labelX = startX;
        labelY = Math.round((startY + endY) / 2);
      } else {
        const dir = endX > startX ? 1 : -1;
        const r = Math.min(14, Math.abs(endX - startX) / 2, Math.abs(busY - startY));
        pathD = `M ${startX} ${startY} V ${busY - r} Q ${startX} ${busY}, ${
          startX + dir * r
        } ${busY} H ${endX - dir * r} Q ${endX} ${busY}, ${endX} ${busY + r} V ${endY}`;
      }

      routed.push({ edge, pathD, labelX, labelY, pillWidth });
    });

    decollidePills(routed, positioned);
    const bounds = computeLayoutBounds(positioned, routed, {});
    return { nodes: positioned, edges: routed, bounds };
  }

  // =========================================================================
  // 4. CAUSE-EFFECT LAYOUT (3 Zones: Causes -> Mechanism -> Outcomes)
  // =========================================================================
  if (layout === 'cause-effect') {
    const inDeg = new Map<string, number>(nodes.map((n) => [n.id, 0]));
    const outDeg = new Map<string, number>(nodes.map((n) => [n.id, 0]));
    edges.forEach((e) => {
      outDeg.set(e.from, (outDeg.get(e.from) || 0) + 1);
      inDeg.set(e.to, (inDeg.get(e.to) || 0) + 1);
    });

    const cols: [FlowNode[], FlowNode[], FlowNode[]] = [[], [], []];
    const colById = new Map<string, number>();

    nodes.forEach((node, idx) => {
      const g = (node.group || '').toLowerCase();
      let colIdx = 1;
      if (g.includes('cause') || g.includes('input') || g.includes('trigger') || g.includes('driver')) {
        colIdx = 0;
      } else if (g.includes('effect') || g.includes('outcome') || g.includes('result') || g.includes('impact')) {
        colIdx = 2;
      } else if (g.includes('mech') || g.includes('process') || g.includes('core') || g.includes('bridge')) {
        colIdx = 1;
      } else {
        const iD = inDeg.get(node.id) || 0;
        const oD = outDeg.get(node.id) || 0;
        if (iD === 0 && oD > 0) colIdx = 0;
        else if (oD === 0 && iD > 0) colIdx = 2;
        else if (idx === 0) colIdx = 0;
        else if (idx === nodes.length - 1) colIdx = 2;
        else colIdx = 1;
      }
      cols[colIdx].push(node);
      colById.set(node.id, colIdx);
    });

    if (cols[1].length === 0 && cols[0].length > 1) {
      const moved = cols[0].pop()!;
      cols[1].push(moved);
      colById.set(moved.id, 1);
    }

    // Dynamic gaps between column 0->1 and column 1->2 based on edge pill widths
    const gap01Edges = edges.filter((e) => {
      const a = colById.get(e.from) ?? 0;
      const b = colById.get(e.to) ?? 0;
      return Math.min(a, b) <= 0 && Math.max(a, b) >= 1;
    });
    const gap12Edges = edges.filter((e) => {
      const a = colById.get(e.from) ?? 0;
      const b = colById.get(e.to) ?? 0;
      return Math.min(a, b) <= 1 && Math.max(a, b) >= 2;
    });

    const gap01 = requiredGapForEdges(gap01Edges, MIN_H_GAP + 20);
    const gap12 = requiredGapForEdges(gap12Edges, MIN_H_GAP + 20);
    const colXs = [0, CARD_W + gap01, CARD_W * 2 + gap01 + gap12];

    const rowPitchY = CARD_H + Math.max(MIN_V_GAP, 72);
    const positioned: PositionedFlowNode[] = [];
    const defaultHeaders = ['Causes', 'Mechanism', 'Outcomes'];
    const columnHeaders: LayoutColumnHeader[] = [];

    let minCardTop = Infinity;
    let maxCardBottom = -Infinity;

    cols.forEach((colNodes, colIdx) => {
      const count = colNodes.length;
      colNodes.forEach((node, idx) => {
        const y = Math.round((idx - (count - 1) / 2) * rowPitchY);
        minCardTop = Math.min(minCardTop, y - CARD_H / 2);
        maxCardBottom = Math.max(maxCardBottom, y + CARD_H / 2);
        positioned.push({
          node,
          x: colXs[colIdx],
          y,
          width: CARD_W,
          height: CARD_H,
          colorIndex: colIdx === 0 ? 3 : colIdx === 1 ? 0 : 4,
        });
      });
    });

    const headerY = (Number.isFinite(minCardTop) ? minCardTop : -42) - 34;
    cols.forEach((colNodes, colIdx) => {
      const customGroup = colNodes.find((n) => n.group)?.group;
      columnHeaders.push({
        label: customGroup || defaultHeaders[colIdx],
        x: colXs[colIdx],
        y: headerY,
      });
    });

    const posMap = new Map(positioned.map((p) => [p.node.id, p]));
    const routed: RoutedFlowEdge[] = [];

    edges.forEach((edge) => {
      const src = posMap.get(edge.from);
      const dst = posMap.get(edge.to);
      if (!src || !dst) return;

      const forward = dst.x >= src.x;
      const startX = forward ? src.x + src.width / 2 : src.x - src.width / 2;
      const endX = forward ? dst.x - dst.width / 2 - 4 : dst.x + dst.width / 2 + 4;
      const midX = (startX + endX) / 2;
      const pathD = `M ${startX} ${src.y} C ${midX} ${src.y}, ${midX} ${dst.y}, ${endX} ${dst.y}`;

      const pillWidth = computePillWidth(edge.verb);
      routed.push({
        edge,
        pathD,
        labelX: midX,
        labelY: (src.y + dst.y) / 2,
        pillWidth,
      });
    });

    decollidePills(routed, positioned);
    const columnDividersX = [
      Math.round((colXs[0] + colXs[1]) / 2),
      Math.round((colXs[1] + colXs[2]) / 2),
    ];
    const columnDividerBoundsY = {
      top: headerY - 14,
      bottom: (Number.isFinite(maxCardBottom) ? maxCardBottom : 42) + 20,
    };
    const bounds = computeLayoutBounds(positioned, routed, { columnHeaders });
    return {
      nodes: positioned,
      edges: routed,
      bounds,
      columnHeaders,
      columnDividersX,
      columnDividerBoundsY,
    };
  }

  // =========================================================================
  // 5. TIMELINE LAYOUT (Horizontal Dated Spine + Alternating Phase Cards)
  // =========================================================================
  if (layout === 'timeline') {
    const ordered = topologicalOrder(nodes, edges);
    const count = Math.max(ordered.length, 1);
    const spineY = 0;
    const allAbove = count <= 3;

    // Compute x for each marker obeying >=96px horizontal gap between same-side cards AND fitting spine pills
    const markerXs: number[] = [0];
    for (let i = 1; i < count; i++) {
      const prevNode = ordered[i - 1];
      const currNode = ordered[i];
      const segEdges = edges.filter(
        (e) =>
          (e.from === prevNode.id && e.to === currNode.id) ||
          (e.from === currNode.id && e.to === prevNode.id)
      );
      const pillNeed = requiredGapForEdges(segEdges, MIN_H_GAP) + 32;
      if (allAbove) {
        // Adjacent cards are on the same row -> full CARD_W + gap
        const gap = requiredGapForEdges(segEdges, MIN_H_GAP);
        markerXs.push(markerXs[i - 1] + CARD_W + gap);
      } else {
        // Alternating above/below: ensure same-side cards (i and i-2) have >= CARD_W + MIN_H_GAP
        // AND consecutive spine markers have enough room for the centered spine verb pill
        const step = Math.max(Math.ceil((CARD_W + MIN_H_GAP) / 2) + 12, pillNeed);
        markerXs.push(markerXs[i - 1] + step);
      }
    }

    const cardOffsetY = Math.round(CARD_H / 2 + Math.max(MIN_V_GAP / 2 + 34, 68)); // 110px -> vertical gap between top & bottom cards is 136px (> 64px)
    const markers: TimelineMarker[] = [];
    const positioned: PositionedFlowNode[] = ordered.map((node, i) => {
      const x = markerXs[i];
      const isAbove = allAbove ? true : i % 2 === 0;
      const y = isAbove ? -cardOffsetY : cardOffsetY;
      const stemEndY = isAbove ? y + CARD_H / 2 : y - CARD_H / 2;

      markers.push({
        nodeId: node.id,
        x,
        y: spineY,
        stemEndY,
        phaseLabel: node.group || `Phase ${i + 1}`,
        index: i + 1,
      });

      return {
        node,
        x,
        y,
        width: CARD_W,
        height: CARD_H,
        colorIndex: colorFor(node, i),
      };
    });

    const markerMap = new Map(markers.map((m) => [m.nodeId, m]));
    const routed: RoutedFlowEdge[] = [];

    edges.forEach((edge) => {
      const mSrc = markerMap.get(edge.from);
      const mDst = markerMap.get(edge.to);
      if (!mSrc || !mDst) return;

      const forward = mDst.x >= mSrc.x;
      const startX = mSrc.x + (forward ? 12 : -12);
      const endX = mDst.x + (forward ? -16 : 16);
      const pathD = `M ${startX} ${spineY} L ${endX} ${spineY}`;
      const pillWidth = computePillWidth(edge.verb);

      routed.push({
        edge,
        pathD,
        labelX: (startX + endX) / 2,
        labelY: spineY,
        pillWidth,
      });
    });

    decollidePills(routed, positioned);
    const timelineSpine = {
      y: spineY,
      startX: markers.length > 0 ? markers[0].x : 0,
      endX: markers.length > 0 ? markers[markers.length - 1].x : 400,
      markers,
    };
    const bounds = computeLayoutBounds(positioned, routed, { timelineSpine });
    return { nodes: positioned, edges: routed, bounds, timelineSpine };
  }

  // =========================================================================
  // 6. LINEAR LAYOUT (<= 4: Single Row; > 4: Full-Size Snake Wrap L->R, Down, R->L)
  // =========================================================================
  const ordered = topologicalOrder(nodes, edges);
  const count = Math.max(ordered.length, 1);

  interface GridSlot {
    node: FlowNode;
    row: number;
    col: number;
    orderIdx: number;
  }

  const slots: GridSlot[] = [];
  const colsPerRow = Math.min(options.maxLinearColumns || 4, count <= 4 ? count : Math.min(4, Math.ceil(count / 2)));

  ordered.forEach((node, idx) => {
    if (count <= colsPerRow) {
      slots.push({ node, row: 0, col: idx, orderIdx: idx });
    } else {
      const row = Math.floor(idx / colsPerRow);
      const posInRow = idx % colsPerRow;
      // Row 0: left -> right (0, 1, 2); Row 1: right -> left (colsPerRow-1, colsPerRow-2, ...)
      const col = row % 2 === 0 ? posInRow : colsPerRow - 1 - posInRow;
      slots.push({ node, row, col, orderIdx: idx });
    }
  });

  const slotById = new Map(slots.map((s) => [s.node.id, s]));

  // Dynamic column gaps: each gap between col c and c+1 >= max(96, widest edge pill crossing that gap + 36)
  const colXs: number[] = [0];
  for (let c = 0; c < colsPerRow - 1; c++) {
    const gapEdges = edges.filter((e) => {
      const s = slotById.get(e.from);
      const d = slotById.get(e.to);
      if (!s || !d || s.row !== d.row) return false;
      return Math.min(s.col, d.col) === c && Math.max(s.col, d.col) === c + 1;
    });
    const gap = requiredGapForEdges(gapEdges, MIN_H_GAP);
    colXs.push(colXs[c] + CARD_W + gap);
  }

  // Dynamic vertical gap between snake rows: >= max(64, 84) so turn edge + centered verb pill fit cleanly
  const hasCrossRowDiagonal = edges.some((e) => {
    const s = slotById.get(e.from);
    const d = slotById.get(e.to);
    return s && d && s.row !== d.row && s.col !== d.col;
  });
  const vGap = hasCrossRowDiagonal ? Math.max(MIN_V_GAP, 100) : Math.max(MIN_V_GAP, 84);
  const rowPitchY = CARD_H + vGap;

  const positioned: PositionedFlowNode[] = slots.map((slot) => ({
    node: slot.node,
    x: colXs[slot.col],
    y: slot.row * rowPitchY,
    width: CARD_W,
    height: CARD_H,
    colorIndex: colorFor(slot.node, slot.orderIdx),
  }));

  const posMap = new Map(positioned.map((p) => [p.node.id, p]));
  const routed: RoutedFlowEdge[] = [];

  const hasNodeBetweenOnRow = (rowY: number, x1: number, x2: number, exclude: Set<string>) => {
    const lo = Math.min(x1, x2);
    const hi = Math.max(x1, x2);
    return positioned.some(
      (p) =>
        !exclude.has(p.node.id) &&
        Math.abs(p.y - rowY) < CARD_H / 2 + 12 &&
        p.x > lo + 20 &&
        p.x < hi - 20
    );
  };

  edges.forEach((edge) => {
    const src = posMap.get(edge.from);
    const dst = posMap.get(edge.to);
    if (!src || !dst) return;

    const dx = dst.x - src.x;
    const dy = dst.y - src.y;
    const hw = src.width / 2;
    const hh = src.height / 2;
    const pillWidth = computePillWidth(edge.verb);
    const exclude = new Set([edge.from, edge.to]);

    if (Math.abs(dy) < 16) {
      // Same row
      if (hasNodeBetweenOnRow(src.y, src.x, dst.x, exclude)) {
        // Non-adjacent skip edge: arch cleanly outside the row
        const isTop = src.y === 0;
        const laneY = isTop ? -hh - 48 : src.y + hh + 48;
        const startY = isTop ? src.y - hh : src.y + hh;
        const endY = isTop ? dst.y - hh - 4 : dst.y + hh + 4;
        const dir = dx > 0 ? 1 : -1;
        const r = 16;
        const pathD = isTop
          ? `M ${src.x} ${startY} V ${laneY + r} Q ${src.x} ${laneY}, ${src.x + dir * r} ${laneY} H ${dst.x - dir * r} Q ${dst.x} ${laneY}, ${dst.x} ${laneY + r} V ${endY}`
          : `M ${src.x} ${startY} V ${laneY - r} Q ${src.x} ${laneY}, ${src.x + dir * r} ${laneY} H ${dst.x - dir * r} Q ${dst.x} ${laneY}, ${dst.x} ${laneY - r} V ${endY}`;
        routed.push({
          edge,
          pathD,
          labelX: (src.x + dst.x) / 2,
          labelY: laneY,
          pillWidth,
        });
      } else {
        // Adjacent horizontal connector inside the gap
        const startX = dx > 0 ? src.x + hw : src.x - hw;
        const endX = dx > 0 ? dst.x - hw - 4 : dst.x + hw + 4;
        const pathD = `M ${startX} ${src.y} L ${endX} ${dst.y}`;
        routed.push({
          edge,
          pathD,
          labelX: (startX + endX) / 2,
          labelY: src.y,
          pillWidth,
        });
      }
    } else if (Math.abs(dx) < 16) {
      // Same column vertical snake turn connector inside the vertical gap
      const startY = dy > 0 ? src.y + hh : src.y - hh;
      const endY = dy > 0 ? dst.y - hh - 4 : dst.y + hh + 4;
      const pathD = `M ${src.x} ${startY} L ${dst.x} ${endY}`;
      routed.push({
        edge,
        pathD,
        labelX: src.x,
        labelY: (startY + endY) / 2,
        pillWidth,
      });
    } else {
      // Cross-row diagonal: route orthogonally through the center corridor between rows
      const corridorY = (src.y + dst.y) / 2;
      const startY = dy > 0 ? src.y + hh : src.y - hh;
      const endY = dy > 0 ? dst.y - hh - 4 : dst.y + hh + 4;
      const dir = dx > 0 ? 1 : -1;
      const vDir = dy > 0 ? 1 : -1;
      const r = 16;
      const pathD = `M ${src.x} ${startY} V ${corridorY - vDir * r} Q ${src.x} ${corridorY}, ${
        src.x + dir * r
      } ${corridorY} H ${dst.x - dir * r} Q ${dst.x} ${corridorY}, ${dst.x} ${
        corridorY + vDir * r
      } V ${endY}`;
      routed.push({
        edge,
        pathD,
        labelX: (src.x + dst.x) / 2,
        labelY: corridorY,
        pillWidth,
      });
    }
  });

  decollidePills(routed, positioned);
  const bounds = computeLayoutBounds(positioned, routed, {});
  return { nodes: positioned, edges: routed, bounds };
}
