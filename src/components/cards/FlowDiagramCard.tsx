import { GuidedFlowView } from '../GuidedFlowView';
import React, {
  useState,
  useEffect,
  useLayoutEffect,
  useId,
  useMemo,
  useRef,
  useCallback,
} from 'react';
import {
  FlowConfig,
  FlowEdge,
  FlowLayoutType,
  FlowNode,
  FlowStep,
  MinimalInfographicData,
  TEXT_BUDGET,
} from '../../types/infographic';
import {
  computeFlowAutoLayout,
  computeFitTransform,
  computePillWidth,
  FlowAutoLayoutResult,
  LayoutBounds,
  PILL_H,
  PositionedFlowNode,
  RoutedFlowEdge,
} from '../../utils/flowAutoLayout';
import { assignDistinctNodeIcons } from '../../utils/lucideIconResolver';
import {
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  HelpCircle,
  Lightbulb,
  AlertTriangle,
  Pause,
  Play,
  X,
} from 'lucide-react';

interface Props {
  data: MinimalInfographicData;
  isFullscreen?: boolean;
}

type PopoverMode = { type: 'node'; nodeId: string } | { type: 'step'; stepNumber: number } | null;

const LAYOUT_LABELS: Partial<Record<FlowLayoutType, string>> = {
  cycle: 'Cycle loop',
  branch: 'Decision tree',
  hierarchy: 'Hierarchy breakdown',
  'cause-effect': 'Cause & effect',
  timeline: 'Timeline phases',
};

interface EnhancedRoutedEdge extends RoutedFlowEdge {
  isLoopBack: boolean;
}

interface EnhancedLayoutResult extends Omit<FlowAutoLayoutResult, 'edges'> {
  edges: EnhancedRoutedEdge[];
}

/** Partition directed edges into acyclic forward edges and true DFS back-edges (loop/retry edges). */
function partitionLoopBackEdges(
  nodes: FlowNode[],
  edges: FlowEdge[],
  layoutType: FlowLayoutType
): { forwardEdges: FlowEdge[]; loopBackEdges: FlowEdge[] } {
  if (layoutType === 'cycle' || nodes.length === 0 || edges.length === 0) {
    return { forwardEdges: edges, loopBackEdges: [] };
  }

  const inDeg = new Map<string, number>(nodes.map((n) => [n.id, 0]));
  const outEdgesByNode = new Map<string, Array<{ edge: FlowEdge; idx: number }>>(
    nodes.map((n) => [n.id, []])
  );

  edges.forEach((edge, idx) => {
    if (outEdgesByNode.has(edge.from) && inDeg.has(edge.to) && edge.from !== edge.to) {
      outEdgesByNode.get(edge.from)!.push({ edge, idx });
      inDeg.set(edge.to, (inDeg.get(edge.to) || 0) + 1);
    }
  });

  const backEdgeIndices = new Set<number>();
  const visited = new Set<string>();
  const visiting = new Set<string>();

  const dfs = (nodeId: string) => {
    visited.add(nodeId);
    visiting.add(nodeId);
    for (const { edge, idx } of outEdgesByNode.get(nodeId) || []) {
      if (visiting.has(edge.to)) {
        backEdgeIndices.add(idx);
      } else if (!visited.has(edge.to)) {
        dfs(edge.to);
      }
    }
    visiting.delete(nodeId);
  };

  // Start DFS from roots (inDeg === 0) first, then any remaining nodes in original order
  nodes.forEach((n) => {
    if ((inDeg.get(n.id) || 0) === 0 && !visited.has(n.id)) {
      dfs(n.id);
    }
  });
  nodes.forEach((n) => {
    if (!visited.has(n.id)) {
      dfs(n.id);
    }
  });

  const forwardEdges: FlowEdge[] = [];
  const loopBackEdges: FlowEdge[] = [];
  edges.forEach((edge, idx) => {
    if (backEdgeIndices.has(idx)) {
      loopBackEdges.push(edge);
    } else {
      forwardEdges.push(edge);
    }
  });

  return { forwardEdges, loopBackEdges };
}

/**
 * Route loop-back / retry edges (e.g. "declines") on a dedicated outer perimeter path:
 * exits the bottom of the source/decision node, runs along the bottom of the canvas,
 * climbs up the outer side, and enters the destination cleanly with a destination-only arrowhead.
 * Never shares a line or touches any other node or edge label.
 */
export function buildLayoutWithLoopRouting(
  layoutType: FlowLayoutType,
  nodes: FlowNode[],
  edges: FlowEdge[],
  containerWidth: number
): EnhancedLayoutResult {
  const { forwardEdges, loopBackEdges } = partitionLoopBackEdges(nodes, edges, layoutType);
  const baseLayout = computeFlowAutoLayout(layoutType, nodes, forwardEdges, { maxLinearColumns: containerWidth < 1050 ? 2 : 3 });

  if (loopBackEdges.length === 0 || baseLayout.nodes.length === 0) {
    return {
      ...baseLayout,
      edges: baseLayout.edges.map((e) => ({ ...e, isLoopBack: false })),
    };
  }

  const posMap = new Map<string, PositionedFlowNode>(
    baseLayout.nodes.map((p) => [p.node.id, p])
  );

  let minNodeLeft = Infinity;
  let maxNodeRight = -Infinity;
  let minNodeTop = Infinity;
  let maxNodeBottom = -Infinity;

  baseLayout.nodes.forEach((n) => {
    minNodeLeft = Math.min(minNodeLeft, n.x - n.width / 2);
    maxNodeRight = Math.max(maxNodeRight, n.x + n.width / 2);
    minNodeTop = Math.min(minNodeTop, n.y - n.height / 2);
    maxNodeBottom = Math.max(maxNodeBottom, n.y + n.height / 2);
  });

  let maxOtherBottom = maxNodeBottom;
  baseLayout.edges.forEach((re) => {
    if (re.pillWidth > 0) {
      maxOtherBottom = Math.max(maxOtherBottom, re.labelY + PILL_H / 2);
    }
  });

  const isSideClearForDestination = (
    dst: PositionedFlowNode,
    side: 'right' | 'left'
  ): boolean => {
    // 1. No other node blocks the horizontal lane on that side of dst
    const blockedByNode = baseLayout.nodes.some((other) => {
      if (other.node.id === dst.node.id) return false;
      const overlapsVert = Math.abs(other.y - dst.y) < (other.height + dst.height) / 2 + 16;
      if (!overlapsVert) return false;
      return side === 'right' ? other.x > dst.x : other.x < dst.x;
    });
    if (blockedByNode) return false;

    // 2. No forward edge connects on that exact side port of dst
    const sidePortOccupied = forwardEdges.some((fe) => {
      const otherId = fe.from === dst.node.id ? fe.to : fe.to === dst.node.id ? fe.from : null;
      if (!otherId) return false;
      const other = posMap.get(otherId);
      if (!other) return false;
      const sameRow = Math.abs(other.y - dst.y) < 32;
      if (!sameRow) return false;
      return side === 'right' ? other.x > dst.x : other.x < dst.x;
    });
    return !sidePortOccupied;
  };

  const bounds: LayoutBounds = { ...baseLayout.bounds };
  const expandBounds = (x: number, y: number, padX = 12, padY = 12) => {
    bounds.minX = Math.min(bounds.minX, x - padX);
    bounds.maxX = Math.max(bounds.maxX, x + padX);
    bounds.minY = Math.min(bounds.minY, y - padY);
    bounds.maxY = Math.max(bounds.maxY, y + padY);
  };

  const routedLoops: EnhancedRoutedEdge[] = [];

  loopBackEdges.forEach((edge, loopIdx) => {
    const src = posMap.get(edge.from);
    const dst = posMap.get(edge.to);
    if (!src || !dst) return;

    const pillWidth = computePillWidth(edge.verb);
    const r = 16;

    // Check if src already has a forward edge exiting directly downward from its bottom center
    const hasBottomForwardExit = forwardEdges.some((fe) => {
      if (fe.from !== src.node.id) return false;
      const target = posMap.get(fe.to);
      return target ? Math.abs(target.x - src.x) < 28 && target.y > src.y : false;
    });

    const startX = hasBottomForwardExit ? Math.round(src.x - 28) : src.x;
    const startY = Math.round(src.y + src.height / 2);
    const bottomLaneY = Math.round(maxOtherBottom + 56 + loopIdx * 44);

    const canEnterRight = isSideClearForDestination(dst, 'right');
    const canEnterLeft = isSideClearForDestination(dst, 'left');
    const midXCanvas = (minNodeLeft + maxNodeRight) / 2;

    let pathD = '';
    let labelX = 0;
    let labelY = bottomLaneY;

    // Prefer clear side ports: descending to the global bottom would pass through
    // later rows when a narrow diagram wraps into three or more rows.
    if (canEnterLeft && isSideClearForDestination(src, 'left')) {
      const sideX = Math.round(minNodeLeft - Math.max(70, pillWidth / 2 + 40) - loopIdx * 44);
      const sx = src.x - src.width / 2;
      const endX = dst.x - dst.width / 2 - 5;
      const direction = dst.y < src.y ? -1 : 1;
      pathD = `M ${sx} ${src.y} H ${sideX + r} Q ${sideX} ${src.y}, ${sideX} ${src.y + direction * r} V ${dst.y - direction * r} Q ${sideX} ${dst.y}, ${sideX + r} ${dst.y} H ${endX}`;
      labelX = sideX;
      labelY = (src.y + dst.y) / 2;
      expandBounds(sideX, src.y);
      expandBounds(sideX, dst.y);
    } else if (canEnterRight && isSideClearForDestination(src, 'right')) {
      const sideX = Math.round(maxNodeRight + Math.max(70, pillWidth / 2 + 40) + loopIdx * 44);
      const sx = src.x + src.width / 2;
      const endX = dst.x + dst.width / 2 + 5;
      const direction = dst.y < src.y ? -1 : 1;
      pathD = `M ${sx} ${src.y} H ${sideX - r} Q ${sideX} ${src.y}, ${sideX} ${src.y + direction * r} V ${dst.y - direction * r} Q ${sideX} ${dst.y}, ${sideX - r} ${dst.y} H ${endX}`;
      labelX = sideX;
      labelY = (src.y + dst.y) / 2;
      expandBounds(sideX, src.y);
      expandBounds(sideX, dst.y);
    } else if (canEnterRight) {
      // Bottom of decision node -> along bottom -> up right side -> left into dst right border
      const baseRightX = Math.round(maxNodeRight + 58 + loopIdx * 38);
      const minRightForPill = Math.round(startX + (pillWidth > 0 ? pillWidth + 48 : 88));
      const sideX = Math.max(baseRightX, minRightForPill);
      const endX = Math.round(dst.x + dst.width / 2 + 5);
      const endY = Math.round(dst.y);

      pathD = [
        `M ${startX} ${startY}`,
        `V ${bottomLaneY - r}`,
        `Q ${startX} ${bottomLaneY}, ${startX + r} ${bottomLaneY}`,
        `H ${sideX - r}`,
        `Q ${sideX} ${bottomLaneY}, ${sideX} ${bottomLaneY - r}`,
        `V ${endY + r}`,
        `Q ${sideX} ${endY}, ${sideX - r} ${endY}`,
        `H ${endX}`,
      ].join(' ');

      labelX = Math.round((startX + sideX) / 2);
      expandBounds(startX, startY);
      expandBounds(sideX, bottomLaneY);
      expandBounds(sideX, endY);
      expandBounds(endX, endY);
    } else if (canEnterLeft) {
      // Bottom of decision node -> along bottom -> up left side -> right into dst left border
      const baseLeftX = Math.round(minNodeLeft - 58 - loopIdx * 38);
      const maxLeftForPill = Math.round(startX - (pillWidth > 0 ? pillWidth + 48 : 88));
      const sideX = Math.min(baseLeftX, maxLeftForPill);
      const endX = Math.round(dst.x - dst.width / 2 - 5);
      const endY = Math.round(dst.y);

      pathD = [
        `M ${startX} ${startY}`,
        `V ${bottomLaneY - r}`,
        `Q ${startX} ${bottomLaneY}, ${startX - r} ${bottomLaneY}`,
        `H ${sideX + r}`,
        `Q ${sideX} ${bottomLaneY}, ${sideX} ${bottomLaneY - r}`,
        `V ${endY + r}`,
        `Q ${sideX} ${endY}, ${sideX + r} ${endY}`,
        `H ${endX}`,
      ].join(' ');

      labelX = Math.round((startX + sideX) / 2);
      expandBounds(startX, startY);
      expandBounds(sideX, bottomLaneY);
      expandBounds(sideX, endY);
      expandBounds(endX, endY);
    } else {
      // Destination is an interior node: bottom -> along bottom -> up outer side -> over top -> down into dst top border
      const goRight = dst.x >= midXCanvas;
      const sideX = goRight
        ? Math.max(
            Math.round(maxNodeRight + 58 + loopIdx * 38),
            Math.round(startX + (pillWidth > 0 ? pillWidth + 48 : 88))
          )
        : Math.min(
            Math.round(minNodeLeft - 58 - loopIdx * 38),
            Math.round(startX - (pillWidth > 0 ? pillWidth + 48 : 88))
          );
      const topLaneY = Math.round(minNodeTop - 44 - loopIdx * 36);
      const endX = Math.round(dst.x);
      const endY = Math.round(dst.y - dst.height / 2 - 5);
      const bottomDir = sideX >= startX ? 1 : -1;
      const topDir = endX >= sideX ? 1 : -1;

      pathD = [
        `M ${startX} ${startY}`,
        `V ${bottomLaneY - r}`,
        `Q ${startX} ${bottomLaneY}, ${startX + bottomDir * r} ${bottomLaneY}`,
        `H ${sideX - bottomDir * r}`,
        `Q ${sideX} ${bottomLaneY}, ${sideX} ${bottomLaneY - r}`,
        `V ${topLaneY + r}`,
        `Q ${sideX} ${topLaneY}, ${sideX + topDir * r} ${topLaneY}`,
        `H ${endX - topDir * r}`,
        `Q ${endX} ${topLaneY}, ${endX} ${topLaneY + r}`,
        `V ${endY}`,
      ].join(' ');

      labelX = Math.round((startX + sideX) / 2);
      expandBounds(startX, startY);
      expandBounds(sideX, bottomLaneY);
      expandBounds(sideX, topLaneY);
      expandBounds(endX, topLaneY);
      expandBounds(endX, endY);
    }

    if (pillWidth > 0) {
      expandBounds(labelX, labelY, pillWidth / 2 + 10, PILL_H / 2 + 10);
    }

    routedLoops.push({
      edge,
      pathD,
      labelX,
      labelY,
      pillWidth,
      isLoopBack: true,
    });
  });

  bounds.width = Math.max(1, bounds.maxX - bounds.minX);
  bounds.height = Math.max(1, bounds.maxY - bounds.minY);

  return {
    ...baseLayout,
    edges: [
      ...baseLayout.edges.map((e) => ({ ...e, isLoopBack: false })),
      ...routedLoops,
    ],
    bounds,
  };
}

const NODE_ACCENTS = [
  'bg-sky-950/60 text-sky-400 border-sky-800/60',
  'bg-emerald-950/60 text-emerald-400 border-emerald-800/60',
  'bg-violet-950/60 text-violet-400 border-violet-800/60',
  'bg-amber-950/60 text-amber-400 border-amber-800/60',
  'bg-rose-950/60 text-rose-400 border-rose-800/60',
  'bg-cyan-950/60 text-cyan-400 border-cyan-800/60',
];

function cleanShortNote(note?: string): string {
  if (!note) return '';
  return note.replace(/^telemetry\s*:\s*/i, '').trim();
}

function deriveShortTabName(node: FlowNode, idx: number): string {
  const candidate = (node.group || node.label || `Step ${idx + 1}`).trim();
  if (candidate.length <= TEXT_BUDGET.stepShortName) return candidate;
  const words = candidate.split(/\s+/);
  let built = '';
  for (const w of words) {
    const next = built ? `${built} ${w}` : w;
    if (next.length <= TEXT_BUDGET.stepShortName) {
      built = next;
    } else {
      break;
    }
  }
  return built || `Step ${idx + 1}`;
}

export const FlowDiagramCard: React.FC<Props> = ({ data, isFullscreen = false }) => {
  const componentId = useId().replace(/[:]/g, '');
  const cardRef = useRef<HTMLDivElement>(null);
  const svgWrapperRef = useRef<HTMLDivElement>(null);

  const [containerWidth, setContainerWidth] = useState<number>(640);

  const flow: FlowConfig | undefined = data.flowConfig;
  const layoutType: FlowLayoutType = flow?.layout || 'linear';

  const nodes: FlowNode[] = useMemo(() => {
    const raw = (flow?.nodes || []).slice(0, TEXT_BUDGET.maxNodes);
    if (raw.length > 0) return raw;
    return [
      { id: 'n1', label: 'Start', icon: 'Play', shortNote: 'Initial input' },
      { id: 'n2', label: 'Process', icon: 'Cpu', shortNote: 'Core transformation' },
      { id: 'n3', label: 'Outcome', icon: 'CheckCircle2', shortNote: 'Final result' },
    ];
  }, [flow?.nodes]);

  const edges = useMemo(() => {
    const validIds = new Set(nodes.map((n) => n.id));
    const filtered = (flow?.edges || []).filter(
      (e) => validIds.has(e.from) && validIds.has(e.to) && e.from !== e.to
    );
    if (filtered.length > 0) return filtered;
    const autoEdges = nodes.slice(0, nodes.length - 1).map((n, i) => ({
      from: n.id,
      to: nodes[i + 1].id,
      verb: 'leads to',
    }));
    if (layoutType === 'cycle' && nodes.length >= 2) {
      autoEdges.push({
        from: nodes[nodes.length - 1].id,
        to: nodes[0].id,
        verb: 'repeats',
      });
    }
    return autoEdges;
  }, [flow?.edges, nodes, layoutType]);

  const steps: FlowStep[] = useMemo(() => {
    if (flow?.steps && flow.steps.length > 0) {
      return flow.steps.slice(0, TEXT_BUDGET.maxSteps).map((st, idx) => ({
        ...st,
        stepNumber: st.stepNumber || idx + 1,
        shortName: (st.shortName || `Step ${idx + 1}`).trim(),
        activeNodeIds:
          Array.isArray(st.activeNodeIds) && st.activeNodeIds.length > 0
            ? st.activeNodeIds
            : nodes[idx]
            ? [nodes[idx].id]
            : [nodes[0].id],
      }));
    }
    return nodes.slice(0, TEXT_BUDGET.maxSteps).map((node, idx) => ({
      stepNumber: idx + 1,
      shortName: deriveShortTabName(node, idx),
      description: cleanShortNote(node.shortNote) || node.label,
      activeNodeIds: [node.id],
      why: '',
    }));
  }, [flow?.steps, nodes]);

  // Distinct role-matched Lucide icon per node (no two distinct-role nodes share an icon)
  const nodeIconMap = useMemo(() => assignDistinctNodeIcons(nodes), [nodes]);

  const [currentStepNum, setCurrentStepNum] = useState<number>(steps[0]?.stepNumber || 1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [popover, setPopover] = useState<PopoverMode>(null);

  // Measure container layout width without allowing SVG to inflate its parent container
  const measureWidth = useCallback(() => {
    const el = svgWrapperRef.current;
    if (!el) return;
    const w = Math.floor(el.clientWidth);
    if (w > 120) {
      setContainerWidth((prev) => (Math.abs(prev - w) >= 2 ? w : prev));
    }
  }, []);

  useLayoutEffect(() => {
    measureWidth();
  }, [measureWidth, isFullscreen, data.id]);

  useEffect(() => {
    measureWidth();
    const raf1 = requestAnimationFrame(measureWidth);
    const raf2 = requestAnimationFrame(() => requestAnimationFrame(measureWidth));

    const el = svgWrapperRef.current;
    let observer: ResizeObserver | undefined;
    if (el && typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(() => {
        measureWidth();
      });
      observer.observe(el);
    }

    window.addEventListener('resize', measureWidth);
    return () => {
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
      observer?.disconnect();
      window.removeEventListener('resize', measureWidth);
    };
  }, [measureWidth, isFullscreen, data.id]);

  useEffect(() => {
    setCurrentStepNum(steps[0]?.stepNumber || 1);
    setPopover(null);
    setIsPlaying(false);
  }, [data.id, steps]);

  // Escape key closes detail popover / Focus View (capture phase preserves fullscreen)
  useEffect(() => {
    if (!popover) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        e.preventDefault();
        setPopover(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [popover]);

  // Center diagram smoothly when entering Focus View
  useEffect(() => {
    if (popover?.type === 'node' && cardRef.current) {
      cardRef.current.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
        inline: 'center',
      });
    }
  }, [popover]);

  // Auto-play step sequence (pauses automatically when popover is open)
  useEffect(() => {
    if (!isPlaying || popover || steps.length <= 1) return;
    const timer = setInterval(() => {
      setCurrentStepNum((prev) => {
        const idx = steps.findIndex((s) => s.stepNumber === prev);
        const nextIdx = (idx + 1) % steps.length;
        return steps[nextIdx].stepNumber;
      });
    }, 3400);
    return () => clearInterval(timer);
  }, [isPlaying, popover, steps]);

  // Identify decision nodes (nodes with 2+ outgoing edges)
  const decisionNodeIds = useMemo(() => {
    const outCounts = new Map<string, number>();
    edges.forEach((e) => {
      outCounts.set(e.from, (outCounts.get(e.from) || 0) + 1);
    });
    const set = new Set<string>();
    outCounts.forEach((count, id) => {
      if (count >= 2) set.add(id);
    });
    return set;
  }, [edges]);

  // Deterministic SVG auto-layout with dedicated outer loop-back routing + dynamic fit-to-content
  const layoutResult = useMemo(
    () => buildLayoutWithLoopRouting(layoutType, nodes, edges, containerWidth),
    [layoutType, nodes, edges, containerWidth]
  );

  const fit = useMemo(
    () => computeFitTransform(layoutResult.bounds, containerWidth),
    [layoutResult.bounds, containerWidth]
  );

  const posMap = useMemo(
    () => new Map(layoutResult.nodes.map((p) => [p.node.id, p])),
    [layoutResult.nodes]
  );

  const activeStep = steps.find((s) => s.stepNumber === currentStepNum) || steps[0];
  const activeStepIndex = Math.max(
    0,
    steps.findIndex((s) => s.stepNumber === activeStep.stepNumber)
  );
  const activeNodeSet = useMemo(
    () => new Set(activeStep?.activeNodeIds || []),
    [activeStep]
  );

  const findStepForNode = (nodeId: string): FlowStep => {
    return steps.find((s) => s.activeNodeIds.includes(nodeId)) || activeStep;
  };

  const handlePrev = () => {
    setIsPlaying(false);
    if (activeStepIndex > 0) {
      setCurrentStepNum(steps[activeStepIndex - 1].stepNumber);
    }
  };

  const handleNext = () => {
    setIsPlaying(false);
    const nextIdx = (activeStepIndex + 1) % steps.length;
    setCurrentStepNum(steps[nextIdx].stepNumber);
  };

  const handleNodeClick = (node: FlowNode) => {
    if (popover?.type === 'node' && popover.nodeId === node.id) {
      setPopover(null);
      return;
    }
    setIsPlaying(false);
    setPopover({ type: 'node', nodeId: node.id });
    if (!activeNodeSet.has(node.id)) {
      const matched = findStepForNode(node.id);
      if (matched) setCurrentStepNum(matched.stepNumber);
    }
  };

  const handleCyclePopoverNode = (direction: -1 | 1) => {
    if (popover?.type !== 'node' || layoutResult.nodes.length === 0) return;
    const orderedNodes = layoutResult.nodes.map((p) => p.node);
    const idx = orderedNodes.findIndex((n) => n.id === popover.nodeId);
    const nextNode = orderedNodes[(idx + direction + orderedNodes.length) % orderedNodes.length];
    setPopover({ type: 'node', nodeId: nextNode.id });
    const matched = findStepForNode(nextNode.id);
    if (matched) setCurrentStepNum(matched.stepNumber);
  };

  const handleOpenStepWhy = () => {
    setIsPlaying(false);
    if (popover?.type === 'step' && popover.stepNumber === activeStep.stepNumber) {
      setPopover(null);
      return;
    }
    setPopover({ type: 'step', stepNumber: activeStep.stepNumber });
  };

  // Camera transform: default = fit-to-content (~85% width, capped 1.25x); Focus View = zoom & center node
  const focusedNodeId = popover?.type === 'node' ? popover.nodeId : null;
  const focusedPos = focusedNodeId ? posMap.get(focusedNodeId) : undefined;
  const focusScale = Math.min(1.35, Math.max(fit.scale * 1.18, 1.08));
  const svgTransform = focusedPos
    ? `translate(${(fit.canvasWidth / 2 - focusedPos.x * focusScale).toFixed(1)}px, ${(
        fit.canvasHeight / 2 -
        focusedPos.y * focusScale
      ).toFixed(1)}px) scale(${focusScale.toFixed(4)})`
    : `translate(${fit.translateX.toFixed(1)}px, ${fit.translateY.toFixed(
        1
      )}px) scale(${fit.scale.toFixed(4)})`;

  const connectedNodeIds = useMemo(() => {
    const set = new Set<string>();
    if (!focusedNodeId) return set;
    set.add(focusedNodeId);
    edges.forEach((e) => {
      if (e.from === focusedNodeId) set.add(e.to);
      if (e.to === focusedNodeId) set.add(e.from);
    });
    return set;
  }, [focusedNodeId, edges]);

  const isEdgeStepActive = (fromId: string, toId: string): boolean => {
    if (activeNodeSet.size === 0) return false;
    if (activeNodeSet.size >= 2 && activeNodeSet.has(fromId) && activeNodeSet.has(toId)) {
      return true;
    }
    return activeNodeSet.has(fromId) || activeNodeSet.has(toId);
  };

  // Resolve Detail Popover content
  const popoverNode: FlowNode | null =
    popover?.type === 'node'
      ? nodes.find((n) => n.id === popover.nodeId) || null
      : popover?.type === 'step'
      ? (() => {
          const st = steps.find((s) => s.stepNumber === popover.stepNumber) || activeStep;
          const firstId = st.activeNodeIds[0];
          return nodes.find((n) => n.id === firstId) || null;
        })()
      : null;

  const popoverStep: FlowStep | null =
    popover?.type === 'step'
      ? steps.find((s) => s.stepNumber === popover.stepNumber) || activeStep
      : popover?.type === 'node' && popoverNode
      ? findStepForNode(popoverNode.id)
      : null;

  const popoverIncoming = popoverNode ? edges.filter((e) => e.to === popoverNode.id) : [];
  const popoverOutgoing = popoverNode ? edges.filter((e) => e.from === popoverNode.id) : [];
  const popoverWhy = (popoverStep?.why || '').trim();
  const popoverWatchOut = (popoverStep?.watchOut || '').trim();

  const layoutLabel = LAYOUT_LABELS[layoutType];

  return (
    <div ref={cardRef} className="w-full min-w-0 max-w-full grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_320px] items-start gap-4 font-sans relative">
      <GuidedFlowView nodes={nodes} edges={edges} steps={steps} currentStep={currentStepNum} onStepChange={step => { setCurrentStepNum(step); setIsPlaying(false); }} />
      {/* Page-Wide Dim Backdrop when Detail Popover / Focus View is open */}
      {popover && (
        <div
          onClick={() => setPopover(null)}
          className="fixed inset-0 z-[55] bg-black/70 backdrop-blur-[2px] transition-opacity duration-200 cursor-pointer"
          aria-label="Close detail popover"
        />
      )}

      {/* Diagram Container */}
      <div
        className={`relative w-full min-w-0 max-w-full overflow-hidden rounded-2xl bg-[#131316] border p-4 sm:p-6 hidden lg:flex flex-col transition-all duration-300 ${
          popover
            ? 'z-[60] border-blue-500/50 shadow-[0_0_50px_-12px_rgba(59,130,246,0.35)]'
            : 'border-zinc-800/80 shadow-xl'
        }`}
      >
        {/* Subtle Dot Grid Background */}
        <div
          className="absolute inset-0 opacity-[0.03] pointer-events-none rounded-2xl"
          style={{
            backgroundImage: 'radial-gradient(#ffffff 1px, transparent 1px)',
            backgroundSize: '24px 24px',
          }}
        />

        {/* Quiet Top Controls Row */}
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 sm:gap-3 mb-2 min-w-0">
          <div className="flex items-center gap-2 text-xs text-zinc-400 min-w-0">
            {layoutLabel && (
              <>
                <span className="text-zinc-300 font-medium whitespace-nowrap">
                  {layoutLabel}
                </span>
                <span className="text-zinc-600" aria-hidden="true">·</span>
              </>
            )}
            <span className="truncate">
              {focusedNodeId
                ? 'Focus View — click backdrop or press Esc to return'
                : 'Click any node to inspect details'}
            </span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {focusedNodeId ? (
              <div className="flex items-center gap-1.5">
                <div className="flex items-center gap-0.5 bg-zinc-900 border border-zinc-800 rounded-lg p-0.5">
                  <button
                    type="button"
                    onClick={() => handleCyclePopoverNode(-1)}
                    className="p-1.5 rounded-md hover:bg-zinc-800 text-zinc-300 hover:text-white transition-colors cursor-pointer"
                    aria-label="Previous node"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                  <span className="text-[11px] font-mono tabular-nums text-zinc-400 px-1.5">
                    {layoutResult.nodes.findIndex((p) => p.node.id === focusedNodeId) + 1}/
                    {layoutResult.nodes.length}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCyclePopoverNode(1)}
                    className="p-1.5 rounded-md hover:bg-zinc-800 text-zinc-300 hover:text-white transition-colors cursor-pointer"
                    aria-label="Next node"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setPopover(null)}
                  className="px-2.5 py-1.5 rounded-lg bg-zinc-100 hover:bg-white text-zinc-950 text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Done</span>
                </button>
              </div>
            ) : (
              <>
                <span className="text-xs font-mono tabular-nums text-zinc-400 whitespace-nowrap">
                  Step {activeStepIndex + 1} / {steps.length}
                </span>
                {steps.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setIsPlaying(!isPlaying)}
                    className="px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-200 text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {isPlaying ? (
                      <Pause className="w-3 h-3 text-amber-400" />
                    ) : (
                      <Play className="w-3 h-3 text-emerald-400" />
                    )}
                    <span>{isPlaying ? 'Pause' : 'Play'}</span>
                  </button>
                )}
              </>
            )}
          </div>
        </div>

        {/* Fit-to-Content Vector SVG Canvas (dynamic height = content height + 96px padding, min 360px) */}
        <div
          ref={svgWrapperRef}
          className="relative w-full min-w-0 max-w-full overflow-hidden rounded-xl"
          onClick={(e) => {
            if (popover && e.target === e.currentTarget) {
              setPopover(null);
            }
          }}
        >
          <svg
            width="100%"
            height={fit.canvasHeight}
            viewBox={`0 0 ${fit.canvasWidth} ${fit.canvasHeight}`}
            preserveAspectRatio="xMidYMid meet"
            className="block w-full max-w-full"
            style={{ height: `${fit.canvasHeight}px` }}
            onClick={(e) => {
              if (popover && (e.target as Element).tagName.toLowerCase() === 'svg') {
                setPopover(null);
              }
            }}
          >
            <style>{`
              @keyframes flowDashGeneric {
                from { stroke-dashoffset: 0; }
                to { stroke-dashoffset: -28; }
              }
              .flow-pulse-wire {
                animation: flowDashGeneric 1.2s linear infinite;
              }
            `}</style>

            <defs>
              <marker
                id={`flow-arrow-dim-${componentId}`}
                viewBox="0 0 10 10"
                refX="8.5"
                refY="5"
                markerWidth="8"
                markerHeight="8"
                orient="auto"
                markerUnits="userSpaceOnUse"
              >
                <path d="M 0 1 L 9 5 L 0 9 z" fill="#71717a" />
              </marker>
              <marker
                id={`flow-arrow-active-${componentId}`}
                viewBox="0 0 10 10"
                refX="8.5"
                refY="5"
                markerWidth="9"
                markerHeight="9"
                orient="auto"
                markerUnits="userSpaceOnUse"
              >
                <path d="M 0 1 L 9 5 L 0 9 z" fill="#60a5fa" />
              </marker>
              <marker
                id={`flow-arrow-loop-dim-${componentId}`}
                viewBox="0 0 10 10"
                refX="8.5"
                refY="5"
                markerWidth="9"
                markerHeight="9"
                orient="auto"
                markerUnits="userSpaceOnUse"
              >
                <path d="M 0 1 L 9 5 L 0 9 z" fill="#d97706" />
              </marker>
              <marker
                id={`flow-arrow-loop-active-${componentId}`}
                viewBox="0 0 10 10"
                refX="8.5"
                refY="5"
                markerWidth="9"
                markerHeight="9"
                orient="auto"
                markerUnits="userSpaceOnUse"
              >
                <path d="M 0 1 L 9 5 L 0 9 z" fill="#fbbf24" />
              </marker>
              <filter
                id={`flow-pill-shadow-${componentId}`}
                x="-15%"
                y="-25%"
                width="130%"
                height="160%"
              >
                <feDropShadow
                  dx="0"
                  dy="2"
                  stdDeviation="2.5"
                  floodColor="#000000"
                  floodOpacity="0.65"
                />
              </filter>
            </defs>

            {/* Fit-to-Content & Focus View Camera Transform Group */}
            <g
              style={{
                transform: svgTransform,
                transformOrigin: '0px 0px',
                transition: 'transform 380ms cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            >
              {/* LAYER 0: Subtle Shape-Specific Guides */}
              {layoutResult.cycleGuide && (
                <ellipse
                  cx={layoutResult.cycleGuide.cx}
                  cy={layoutResult.cycleGuide.cy}
                  rx={layoutResult.cycleGuide.rx}
                  ry={layoutResult.cycleGuide.ry}
                  fill="none"
                  stroke="#27272a"
                  strokeWidth="1.25"
                  strokeDasharray="6 6"
                  style={{ opacity: focusedNodeId ? 0.15 : 0.7, transition: 'opacity 250ms ease' }}
                />
              )}

              {layoutResult.columnDividersX &&
                layoutResult.columnDividerBoundsY &&
                layoutResult.columnDividersX.map((divX, idx) => (
                  <line
                    key={`col-div-${idx}`}
                    x1={divX}
                    y1={layoutResult.columnDividerBoundsY!.top}
                    x2={divX}
                    y2={layoutResult.columnDividerBoundsY!.bottom}
                    stroke="#27272a"
                    strokeWidth="1"
                    strokeDasharray="4 5"
                    style={{ opacity: focusedNodeId ? 0.12 : 0.85, transition: 'opacity 250ms ease' }}
                  />
                ))}

              {layoutResult.columnHeaders &&
                layoutResult.columnHeaders.map((hdr, idx) => (
                  <text
                    key={`col-hdr-${idx}`}
                    x={hdr.x}
                    y={hdr.y}
                    textAnchor="middle"
                    fill="#a1a1aa"
                    fontSize="11"
                    fontWeight="600"
                    letterSpacing="0.06em"
                    className="uppercase select-none font-mono"
                    style={{ opacity: focusedNodeId ? 0.2 : 0.9, transition: 'opacity 250ms ease' }}
                  >
                    {hdr.label}
                  </text>
                ))}

              {layoutResult.timelineSpine && (
                <g style={{ opacity: focusedNodeId ? 0.22 : 1, transition: 'opacity 250ms ease' }}>
                  <line
                    x1={layoutResult.timelineSpine.startX}
                    y1={layoutResult.timelineSpine.y}
                    x2={layoutResult.timelineSpine.endX}
                    y2={layoutResult.timelineSpine.y}
                    stroke="#3f3f46"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                  {layoutResult.timelineSpine.markers.map((m) => {
                    const isActiveMarker =
                      focusedNodeId === m.nodeId || (!focusedNodeId && activeNodeSet.has(m.nodeId));
                    const pos = posMap.get(m.nodeId);
                    const isCardAbove = m.stemEndY < m.y;
                    const labelY = pos
                      ? isCardAbove
                        ? pos.y - pos.height / 2 - 14
                        : pos.y + pos.height / 2 + 20
                      : m.y + 22;

                    return (
                      <g key={`tl-m-${m.nodeId}`}>
                        <line
                          x1={m.x}
                          y1={m.y}
                          x2={m.x}
                          y2={m.stemEndY}
                          stroke={isActiveMarker ? '#3b82f6' : '#52525b'}
                          strokeWidth={2}
                          strokeDasharray="3 3"
                        />
                        <circle
                          cx={m.x}
                          cy={m.y}
                          r={isActiveMarker ? 7 : 5.5}
                          fill={isActiveMarker ? '#3b82f6' : '#18181c'}
                          stroke={isActiveMarker ? '#93c5fd' : '#71717a'}
                          strokeWidth="2"
                        />
                        <text
                          x={m.x}
                          y={labelY}
                          textAnchor="middle"
                          fill={isActiveMarker ? '#93c5fd' : '#a1a1aa'}
                          fontSize="11"
                          fontWeight="600"
                          letterSpacing="0.03em"
                          className="font-mono select-none"
                        >
                          {m.phaseLabel}
                        </text>
                      </g>
                    );
                  })}
                </g>
              )}

              {/* LAYER 1: Visible 2px Connection Strokes & Destination-Only Arrowheads */}
              {layoutResult.edges.map(({ edge, pathD, isLoopBack }, idx) => {
                const isConnectedToFocused =
                  focusedNodeId !== null &&
                  (edge.from === focusedNodeId || edge.to === focusedNodeId);
                const isStepActive = isEdgeStepActive(edge.from, edge.to);
                const isActive = focusedNodeId ? isConnectedToFocused : isStepActive;
                const edgeOpacity = focusedNodeId ? (isConnectedToFocused ? 0.95 : 0.14) : 1;

                const strokeColor = isLoopBack
                  ? isActive
                    ? '#f59e0b'
                    : '#b45309'
                  : isActive
                  ? '#3b82f6'
                  : '#52525b';
                const pulseColor = isLoopBack ? '#fde68a' : '#93c5fd';
                const markerId = isLoopBack
                  ? isActive
                    ? `flow-arrow-loop-active-${componentId}`
                    : `flow-arrow-loop-dim-${componentId}`
                  : isActive
                  ? `flow-arrow-active-${componentId}`
                  : `flow-arrow-dim-${componentId}`;

                return (
                  <g
                    key={`edge-stroke-${idx}`}
                    style={{ opacity: edgeOpacity, transition: 'opacity 250ms ease' }}
                  >
                    <path
                      d={pathD}
                      fill="none"
                      stroke={strokeColor}
                      strokeWidth={isActive ? 2.4 : 2}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      markerEnd={`url(#${markerId})`}
                    />
                    {isActive && (
                      <path
                        d={pathD}
                        fill="none"
                        stroke={pulseColor}
                        strokeWidth={2}
                        strokeDasharray="5 9"
                        className="flow-pulse-wire"
                      />
                    )}
                  </g>
                );
              })}

              {/* LAYER 2: Minimalist Auto-Positioned Full-Size Node Cards */}
              {layoutResult.nodes.map(({ node, x, y, width, height, colorIndex }) => {
                const isStepActive = activeNodeSet.has(node.id);
                const isFocused = focusedNodeId === node.id;
                const isNeighbor =
                  focusedNodeId !== null && connectedNodeIds.has(node.id) && !isFocused;
                const isDimmed = focusedNodeId !== null && !isFocused;
                const isHighlighted = isFocused || (!focusedNodeId && isStepActive);
                const isDecision = decisionNodeIds.has(node.id);

                const Icon = nodeIconMap.get(node.id)!;
                const shortNote = cleanShortNote(node.shortNote);
                const accentClass = isHighlighted
                  ? 'bg-blue-500/20 text-blue-300 border-blue-400/50'
                  : NODE_ACCENTS[colorIndex % NODE_ACCENTS.length];
                const nodeOpacity = isFocused ? 1 : isNeighbor ? 0.42 : isDimmed ? 0.14 : 1;

                const cardSurfaceClass = isDecision
                  ? isFocused
                    ? 'bg-[#241c11] border-amber-400 shadow-lg shadow-amber-500/30 ring-1 ring-amber-400/60'
                    : isStepActive && !focusedNodeId
                    ? 'bg-[#211a10] border-amber-400 shadow-md shadow-amber-500/20'
                    : 'bg-[#1c1812] border-amber-500/75 hover:border-amber-400 hover:bg-[#231d14]'
                  : isFocused
                  ? 'bg-[#121d30] border-blue-400 shadow-lg shadow-blue-500/25 ring-1 ring-blue-400/50'
                  : isStepActive && !focusedNodeId
                  ? 'bg-[#131b2b] border-blue-500/80 shadow-md shadow-blue-500/15'
                  : 'bg-[#18181c] border-zinc-800 hover:border-zinc-600 hover:bg-[#1d1d22]';

                return (
                  <foreignObject
                    key={node.id}
                    x={x - width / 2}
                    y={y - height / 2}
                    width={width}
                    height={height}
                    className="overflow-visible"
                    style={{ opacity: nodeOpacity, transition: 'opacity 250ms ease' }}
                  >
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleNodeClick(node);
                      }}
                      className={`w-full h-full px-3.5 py-2.5 rounded-xl border text-left transition-all duration-200 cursor-pointer select-none flex items-center gap-3 focus-visible:outline-none focus-visible:ring-2 ${
                        isDecision ? 'focus-visible:ring-amber-400' : 'focus-visible:ring-blue-400'
                      } ${cardSurfaceClass}`}
                    >
                      {isDecision ? (
                        <div className="w-10 h-10 flex items-center justify-center shrink-0">
                          <div
                            className={`w-7 h-7 rotate-45 rounded-[5px] border flex items-center justify-center transition-colors ${
                              isHighlighted
                                ? 'bg-amber-500/25 text-amber-200 border-amber-400'
                                : 'bg-amber-950/80 text-amber-400 border-amber-500/75'
                            }`}
                          >
                            <Icon className="w-3.5 h-3.5 -rotate-45" />
                          </div>
                        </div>
                      ) : (
                        <div
                          className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 transition-colors ${accentClass}`}
                        >
                          <Icon className="w-4 h-4" />
                        </div>
                      )}

                      <div className="min-w-0 flex-1 flex flex-col justify-center gap-0.5">
                        <span
                          className={`text-[13px] font-semibold leading-tight ${
                            isHighlighted ? 'text-white' : 'text-zinc-100'
                          }`}
                        >
                          {node.label}
                        </span>
                        {shortNote && (
                          <span
                            className={`text-[11px] leading-tight ${
                              isDecision
                                ? isHighlighted
                                  ? 'text-amber-300'
                                  : 'text-amber-200/70'
                                : isHighlighted
                                ? 'text-blue-300'
                                : 'text-zinc-400'
                            }`}
                          >
                            {shortNote}
                          </span>
                        )}
                      </div>
                    </button>
                  </foreignObject>
                );
              })}

              {/* LAYER 3: Opaque Midpoint Verb Pills Inside the Gap (Never Overlap Nodes or Look Struck Through) */}
              {layoutResult.edges.map(({ edge, labelX, labelY, pillWidth, isLoopBack }, idx) => {
                if (!edge.verb || !pillWidth) return null;
                const isConnectedToFocused =
                  focusedNodeId !== null &&
                  (edge.from === focusedNodeId || edge.to === focusedNodeId);
                const isStepActive = isEdgeStepActive(edge.from, edge.to);
                const isActive = focusedNodeId ? isConnectedToFocused : isStepActive;
                const pillOpacity = focusedNodeId ? (isConnectedToFocused ? 1 : 0.14) : 1;

                const pillStroke = isLoopBack
                  ? isActive
                    ? '#f59e0b'
                    : '#b45309'
                  : isActive
                  ? '#3b82f6'
                  : '#3f3f46';
                const pillTextFill = isLoopBack
                  ? isActive
                    ? '#fde68a'
                    : '#fcd34d'
                  : isActive
                  ? '#bfdbfe'
                  : '#e4e4e7';

                return (
                  <g
                    key={`edge-pill-${idx}`}
                    transform={`translate(${labelX.toFixed(1)}, ${labelY.toFixed(1)})`}
                    style={{ opacity: pillOpacity, transition: 'opacity 250ms ease' }}
                    filter={`url(#flow-pill-shadow-${componentId})`}
                  >
                    <rect
                      x={-pillWidth / 2}
                      y={-PILL_H / 2}
                      width={pillWidth}
                      height={PILL_H}
                      rx={PILL_H / 2}
                      fill="#131316"
                      fillOpacity={1}
                      stroke={pillStroke}
                      strokeWidth="1.25"
                    />
                    <text
                      x="0"
                      y="3.5"
                      textAnchor="middle"
                      fill={pillTextFill}
                      fontSize="10"
                      fontWeight="600"
                      letterSpacing="0.01em"
                      className="font-mono select-none"
                    >
                      {edge.verb}
                    </text>
                  </g>
                );
              })}
            </g>
          </svg>
        </div>

        {/* Detail Popover (Opened on node click or "Why?" button) */}
        {popover && (popoverNode || popoverStep) && (
          <div
            role="dialog"
            aria-label={
              popover.type === 'node' && popoverNode
                ? `${popoverNode.label} details`
                : 'Step details'
            }
            className="relative z-20 mt-4 w-full min-w-0 max-w-full rounded-xl bg-[#0f1014] border border-zinc-700/90 p-4 sm:p-5 shadow-2xl flex flex-col gap-4"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3 min-w-0">
                {popoverNode &&
                  (() => {
                    const PopIcon = nodeIconMap.get(popoverNode.id)!;
                    const isPopDecision = decisionNodeIds.has(popoverNode.id);
                    return isPopDecision ? (
                      <div className="w-10 h-10 flex items-center justify-center shrink-0 mt-0.5">
                        <div className="w-7 h-7 rotate-45 rounded-[5px] border bg-amber-500/20 text-amber-300 border-amber-400/70 flex items-center justify-center">
                          <PopIcon className="w-3.5 h-3.5 -rotate-45" />
                        </div>
                      </div>
                    ) : (
                      <div className="w-9 h-9 rounded-lg border bg-blue-500/20 text-blue-300 border-blue-400/50 flex items-center justify-center shrink-0 mt-0.5">
                        <PopIcon className="w-4 h-4" />
                      </div>
                    );
                  })()}
                <div className="flex flex-col gap-0.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                    <h4 className="text-sm sm:text-base font-semibold text-white">
                      {popover.type === 'node' && popoverNode
                        ? popoverNode.label
                        : popoverStep
                        ? `${popoverStep.stepNumber}. ${popoverStep.shortName}`
                        : ''}
                    </h4>
                    {popoverNode?.group && (
                      <>
                        <span className="text-zinc-600" aria-hidden="true">·</span>
                        <span className="text-xs font-mono text-blue-300">
                          {popoverNode.group}
                        </span>
                      </>
                    )}
                  </div>
                  {popoverNode?.shortNote && (
                    <p className="text-xs sm:text-sm text-zinc-400 leading-snug">
                      {cleanShortNote(popoverNode.shortNote)}
                    </p>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={() => setPopover(null)}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors cursor-pointer shrink-0"
                aria-label="Close details"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Incoming & Outgoing Verb Flows (Node inspection) */}
            {popover.type === 'node' && (popoverIncoming.length > 0 || popoverOutgoing.length > 0) && (
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs font-mono text-zinc-300">
                {popoverIncoming.map((e, i) => (
                  <span key={`in-${i}`} className="inline-flex items-center gap-1.5">
                    <span className="text-zinc-500">
                      {posMap.get(e.from)?.node.label || e.from}
                    </span>
                    <ArrowRight className="w-3 h-3 text-blue-400" />
                    <span className="text-blue-300">{e.verb}</span>
                  </span>
                ))}
                {popoverOutgoing.map((e, i) => (
                  <span key={`out-${i}`} className="inline-flex items-center gap-1.5">
                    <span className="text-emerald-300">{e.verb}</span>
                    <ArrowRight className="w-3 h-3 text-emerald-400" />
                    <span className="text-zinc-200">{posMap.get(e.to)?.node.label || e.to}</span>
                  </span>
                ))}
              </div>
            )}

            {/* Schema-driven Why (always) & Watch out (optional, only rendered if present) */}
            {(popoverWhy || popoverWatchOut) && (
              <div
                className={`grid grid-cols-1 ${
                  popoverWhy && popoverWatchOut ? 'md:grid-cols-2' : ''
                } gap-4 pt-3 border-t border-zinc-800/80`}
              >
                {popoverWhy && (
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
                      <Lightbulb className="w-3.5 h-3.5 shrink-0" />
                      <span>Why</span>
                    </div>
                    <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">{popoverWhy}</p>
                  </div>
                )}

                {popoverWatchOut && (
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-400">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                      <span>Watch out</span>
                    </div>
                    <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
                      {popoverWatchOut}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Default View Step Bar: Tabs + One Sentence Per Step + "Why?" Button */}
      <div
        className={`w-full min-w-0 max-w-full rounded-2xl bg-[#151518] border border-zinc-800/80 p-4 sm:p-5 hidden lg:flex flex-col gap-4 xl:sticky xl:top-4 transition-opacity duration-200 ${
          popover?.type === 'node' ? 'opacity-20 pointer-events-none select-none' : 'opacity-100'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {steps.map((st, idx) => {
              const isActive = st.stepNumber === activeStep.stepNumber;
              return (
                <button
                  key={st.stepNumber}
                  type="button"
                  onClick={() => {
                    setCurrentStepNum(st.stepNumber);
                    setIsPlaying(false);
                    if (popover?.type === 'step') {
                      setPopover({ type: 'step', stepNumber: st.stepNumber });
                    }
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/80 bg-zinc-900/70 border border-zinc-800/70'
                  }`}
                >
                  <span className="font-mono tabular-nums text-[11px] opacity-80">
                    {idx + 1}.
                  </span>
                  <span>{st.shortName}</span>
                </button>
              );
            })}
          </div>

          {steps.length > 1 && (
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handlePrev}
                disabled={activeStepIndex === 0}
                className="px-3 py-1.5 rounded-lg text-xs font-medium text-zinc-300 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 flex items-center gap-1 whitespace-nowrap"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Prev</span>
              </button>
              <button
                type="button"
                onClick={handleNext}
                className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white transition-colors cursor-pointer flex items-center gap-1 whitespace-nowrap"
              >
                <span>{activeStepIndex === steps.length - 1 ? 'Restart' : 'Next'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>

        {/* Single-Sentence Step Summary + Inline "Why?" Trigger */}
        <div className="pt-3.5 border-t border-zinc-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-baseline gap-2 min-w-0">
            <span className="text-xs font-mono tabular-nums text-blue-400 font-semibold shrink-0">
              {activeStepIndex + 1}.
            </span>
            <p className="text-sm text-zinc-200 leading-relaxed">{activeStep.description}</p>
          </div>

          {((activeStep.why || '').trim() || (activeStep.watchOut || '').trim()) && (
            <button
              type="button"
              onClick={handleOpenStepWhy}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-center border ${
                popover?.type === 'step'
                  ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                  : 'bg-zinc-900 hover:bg-zinc-800 border-zinc-700/80 text-zinc-200 hover:text-white'
              }`}
            >
              <HelpCircle className="w-3.5 h-3.5 text-emerald-400" />
              <span>Why?</span>
            </button>
          )}
        </div>
        {activeStep.why && <div className="text-sm leading-relaxed text-zinc-300"><h3 className="font-semibold text-emerald-300 mb-1">Why it matters</h3><p>{activeStep.why}</p></div>}
        {activeStep.watchOut && <div className="text-sm leading-relaxed text-zinc-300"><h3 className="font-semibold text-amber-300 mb-1">Watch out</h3><p>{activeStep.watchOut}</p></div>}

      </div>
    </div>
  );
};
