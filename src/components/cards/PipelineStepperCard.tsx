import { GuidedFlowView } from '../GuidedFlowView';
import React, { useState, useEffect, useId, useRef } from 'react';
import {
  MinimalInfographicData,
  PipelineNode,
  PipelineStep,
  PipelineConnection,
  TEXT_BUDGET,
} from '../../types/infographic';
import {
  Globe,
  Shield,
  Cpu,
  Zap,
  Database,
  Server,
  HardDrive,
  Radio,
  ArrowRight,
  ArrowLeft,
  Play,
  Pause,
  HelpCircle,
  AlertTriangle,
  X,
  ChevronLeft,
  ChevronRight,
  Lightbulb,
} from 'lucide-react';

interface Props {
  data: MinimalInfographicData;
}

type PopoverMode = { type: 'node'; nodeId: string } | { type: 'step'; stepNumber: number } | null;

function cleanMetric(metric?: string): string {
  if (!metric) return '';
  return metric.replace(/^telemetry\s*:\s*/i, '').trim();
}

function getStepWhy(step: PipelineStep): string {
  return (step.why || step.architecturalRationale || '').trim();
}

function getStepWatchOut(step: PipelineStep): string {
  return (step.watchOut || step.failureMode || '').trim();
}

export const PipelineStepperCard: React.FC<Props> = ({ data }) => {
  const componentId = useId().replace(/[:]/g, '');
  const pipeline = data.pipelineConfig;
  const cardRef = useRef<HTMLDivElement>(null);

  const [currentStepIdx, setCurrentStepIdx] = useState<number>(pipeline?.currentStep || 1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [popover, setPopover] = useState<PopoverMode>(null);

  // Sync when infographic data changes
  useEffect(() => {
    setCurrentStepIdx(pipeline?.currentStep || 1);
    setPopover(null);
    setIsPlaying(false);
  }, [data.id, pipeline?.currentStep]);

  // Escape key closes the detail popover / Focus View (capture phase so fullscreen stays open)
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

  // Smoothly center the diagram when clicking a node into Focus View
  useEffect(() => {
    if (popover?.type === 'node' && cardRef.current) {
      cardRef.current.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
        inline: 'center',
      });
    }
  }, [popover]);

  // Steps (capped to TEXT_BUDGET.maxSteps)
  const steps: PipelineStep[] =
    pipeline?.steps && pipeline.steps.length > 0
      ? pipeline.steps.slice(0, TEXT_BUDGET.maxSteps)
      : [
          {
            stepNumber: 1,
            shortName: 'Start',
            stepTitle: 'Input Stage',
            tag: 'START',
            description: 'Initial input enters the flow.',
            why: 'Establishes the starting state for the workflow.',
          },
        ];

  // Nodes (capped to TEXT_BUDGET.maxNodes)
  const rawNodes = (pipeline?.nodes || []).slice(0, TEXT_BUDGET.maxNodes);
  const nodes: PipelineNode[] =
    rawNodes.length > 0
      ? rawNodes
      : steps.map((s, idx) => ({
          id: `node-${idx + 1}`,
          label: s.shortName,
          subLabel: s.stepTitle,
          tag: s.tag,
          activeInSteps: [s.stepNumber],
        }));

  // Connections (auto-wired sequentially if missing)
  const connections: PipelineConnection[] =
    pipeline?.connections && pipeline.connections.length > 0
      ? pipeline.connections
      : nodes.slice(0, nodes.length - 1).map((node, i) => {
          const nextNode = nodes[i + 1];
          const verbDefaults = ['sends input', 'passes data', 'routes next', 'saves output', 'delivers result'];
          return {
            from: node.id,
            to: nextNode.id,
            label: verbDefaults[i] || 'flows to',
          };
        });

  const activeStep = steps.find((s) => s.stepNumber === currentStepIdx) || steps[0];

  // Auto-play stepper (paused automatically whenever popover is open)
  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | undefined;
    if (isPlaying && !popover) {
      timer = setInterval(() => {
        setCurrentStepIdx((prev) => (prev >= steps.length ? 1 : prev + 1));
      }, 3500);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [isPlaying, popover, steps.length]);

  const handleNext = () => {
    setIsPlaying(false);
    setCurrentStepIdx((prev) => (prev < steps.length ? prev + 1 : 1));
  };

  const handlePrev = () => {
    setIsPlaying(false);
    setCurrentStepIdx((prev) => (prev > 1 ? prev - 1 : prev));
  };

  const findStepForNode = (node: PipelineNode): PipelineStep => {
    return (
      steps.find(
        (s) =>
          s.activeNodeId === node.id ||
          (s.activeNodeIds && s.activeNodeIds.includes(node.id)) ||
          node.activeInSteps.includes(s.stepNumber)
      ) || activeStep
    );
  };

  const handleNodeClick = (node: PipelineNode) => {
    if (popover?.type === 'node' && popover.nodeId === node.id) {
      setPopover(null);
      return;
    }
    setIsPlaying(false);
    setPopover({ type: 'node', nodeId: node.id });
    if (!node.activeInSteps.includes(currentStepIdx)) {
      const matchingStep = findStepForNode(node);
      if (matchingStep) {
        setCurrentStepIdx(matchingStep.stepNumber);
      }
    }
  };

  const handleCyclePopoverNode = (direction: -1 | 1) => {
    if (popover?.type !== 'node' || nodes.length === 0) return;
    const idx = nodes.findIndex((n) => n.id === popover.nodeId);
    const nextNode = nodes[(idx + direction + nodes.length) % nodes.length];
    setPopover({ type: 'node', nodeId: nextNode.id });
    const matchingStep = findStepForNode(nextNode);
    if (matchingStep) {
      setCurrentStepIdx(matchingStep.stepNumber);
    }
  };

  const handleOpenStepWhy = () => {
    setIsPlaying(false);
    if (popover?.type === 'step' && popover.stepNumber === activeStep.stepNumber) {
      setPopover(null);
      return;
    }
    setPopover({ type: 'step', stepNumber: activeStep.stepNumber });
  };

  // Compact node dimensions: only Icon + Label + at most one Metric -> huge breathing room
  const CARD_W = 224;
  const CARD_H = 84;
  const HW = CARD_W / 2; // 112
  const HH = CARD_H / 2; // 42
  const VIEW_W = 1200;
  const VIEW_H = 470;

  const getNodeCoordinates = (index: number, total: number) => {
    if (total <= 3) {
      const step = 920 / (total + 1);
      return { x: 140 + step * (index + 1), y: 235 };
    }
    if (total === 4) {
      const positions = [
        { x: 300, y: 120 },
        { x: 900, y: 120 },
        { x: 900, y: 345 },
        { x: 300, y: 345 },
      ];
      return positions[index] || { x: 300 + index * 200, y: 235 };
    }
    if (total === 5) {
      const positions = [
        { x: 170, y: 120 },
        { x: 600, y: 120 },
        { x: 1030, y: 120 },
        { x: 1030, y: 345 },
        { x: 600, y: 345 },
      ];
      return positions[index] || { x: 170 + index * 215, y: 235 };
    }
    if (total === 6) {
      const positions = [
        { x: 170, y: 120 },
        { x: 600, y: 120 },
        { x: 1030, y: 120 },
        { x: 1030, y: 345 },
        { x: 600, y: 345 },
        { x: 170, y: 345 },
      ];
      return positions[index] || { x: 170 + index * 180, y: 235 };
    }
    // 7 nodes: 4 on top row, 3 on bottom row (snake right -> left)
    const positions = [
      { x: 135, y: 120 },
      { x: 445, y: 120 },
      { x: 755, y: 120 },
      { x: 1065, y: 120 },
      { x: 1065, y: 345 },
      { x: 755, y: 345 },
      { x: 445, y: 345 },
    ];
    return positions[index] || { x: 135 + index * 160, y: 235 };
  };

  const nodePositions = nodes.map((n, i) => ({
    node: n,
    ...getNodeCoordinates(i, nodes.length),
  }));
  const nodePosMap = new Map(nodePositions.map((np) => [np.node.id, np]));

  // Active Focus View state (when a node is clicked)
  const focusedNodeId = popover?.type === 'node' ? popover.nodeId : null;
  const focusedPos = focusedNodeId ? nodePosMap.get(focusedNodeId) : undefined;
  const focusScale = 1.24;
  const svgTransform = focusedPos
    ? `translate(${(VIEW_W / 2 - focusScale * focusedPos.x).toFixed(1)}px, ${(VIEW_H / 2 - focusScale * focusedPos.y).toFixed(1)}px) scale(${focusScale})`
    : 'translate(0px, 0px) scale(1)';

  // Neighbors connected to focused node
  const connectedNodeIds = new Set<string>();
  if (focusedNodeId) {
    connectedNodeIds.add(focusedNodeId);
    connections.forEach((c) => {
      if (c.from === focusedNodeId) connectedNodeIds.add(c.to);
      if (c.to === focusedNodeId) connectedNodeIds.add(c.from);
    });
  }

  // Helper: check if any third node sits horizontally between two points on a given y band
  const hasNodeBetweenX = (yBand: number, x1: number, x2: number, excludeIds: Set<string>) => {
    const minX = Math.min(x1, x2);
    const maxX = Math.max(x1, x2);
    return nodePositions.some(
      (np) =>
        !excludeIds.has(np.node.id) &&
        Math.abs(np.y - yBand) < HH + 24 &&
        np.x > minX + 20 &&
        np.x < maxX - 20
    );
  };

  // Helper: check if any node occupies an (x, y) region
  const hasNodeAt = (x: number, y: number, excludeIds: Set<string>) =>
    nodePositions.some(
      (np) => !excludeIds.has(np.node.id) && Math.abs(np.x - x) < HW + 24 && Math.abs(np.y - y) < HH + 24
    );

  // Obstacle-aware connection routing + perpendicular offset edge label placement (NEVER overlaps stroke!)
  interface RoutedEdge {
    conn: PipelineConnection;
    pathD: string;
    labelX: number;
    labelY: number;
    pillWidth: number;
  }

  const routedEdges: RoutedEdge[] = [];
  connections.forEach((conn) => {
    const src = nodePosMap.get(conn.from);
    const dst = nodePosMap.get(conn.to);
    if (!src || !dst) return;

    const exclude = new Set([conn.from, conn.to]);
    const dx = dst.x - src.x;
    const dy = dst.y - src.y;
    const labelText = (conn.label || '').trim();
    const pillWidth = labelText ? Math.max(76, Math.round(labelText.length * 6.8 + 24)) : 0;

    let pathD = '';
    let labelX = (src.x + dst.x) / 2;
    let labelY = (src.y + dst.y) / 2;

    // Case 1: Same-Row Horizontal
    if (Math.abs(dy) < 30) {
      const blocked = hasNodeBetweenX(src.y, src.x, dst.x, exclude);
      if (blocked) {
        // Arch cleanly above top row (or below bottom row) so it never crosses the middle node
        const isTopRow = src.y < VIEW_H / 2;
        const laneY = isTopRow ? 34 : 434;
        const startY = isTopRow ? src.y - HH : src.y + HH;
        const endY = isTopRow ? dst.y - HH : dst.y + HH;
        const r = 16;
        const dir = dx > 0 ? 1 : -1;
        pathD = isTopRow
          ? `M ${src.x} ${startY} V ${laneY + r} Q ${src.x} ${laneY}, ${src.x + dir * r} ${laneY} H ${dst.x - dir * r} Q ${dst.x} ${laneY}, ${dst.x} ${laneY + r} V ${endY}`
          : `M ${src.x} ${startY} V ${laneY - r} Q ${src.x} ${laneY}, ${src.x + dir * r} ${laneY} H ${dst.x - dir * r} Q ${dst.x} ${laneY}, ${dst.x} ${laneY - r} V ${endY}`;
        labelX = (src.x + dst.x) / 2;
        // Offset pill cleanly inside the gap between the arch and the row (never on the stroke)
        labelY = isTopRow ? laneY + 21 : laneY - 21;
      } else if (dx > 0) {
        const startX = src.x + HW;
        const endX = dst.x - HW;
        pathD = `M ${startX} ${src.y} L ${endX} ${dst.y}`;
        labelX = (startX + endX) / 2;
        // Offset cleanly ABOVE the stroke
        labelY = src.y - 22;
      } else {
        const startX = src.x - HW;
        const endX = dst.x + HW;
        pathD = `M ${startX} ${src.y} L ${endX} ${dst.y}`;
        labelX = (startX + endX) / 2;
        // Offset cleanly ABOVE the stroke (away from any lower return rail)
        labelY = src.y - 22;
      }
    }
    // Case 2: Same-Column Vertical
    else if (Math.abs(dx) < 30) {
      const startY = dy > 0 ? src.y + HH : src.y - HH;
      const endY = dy > 0 ? dst.y - HH : dst.y + HH;
      pathD = `M ${src.x} ${startY} L ${dst.x} ${endY}`;
      // Offset pill horizontally OFF the vertical stroke (inward on right column so it never clips)
      const offsetX = src.x > VIEW_W * 0.72 ? -(pillWidth / 2 + 16) : pillWidth / 2 + 16;
      labelX = src.x + offsetX;
      labelY = (startY + endY) / 2;
    }
    // Case 3: Bottom Row returning to Top-Left (e.g. Uber disco->telemetry, Checkout confirm->cart)
    else if (src.y > dst.y && dx < 0) {
      const blockedOnBottomRow = hasNodeBetweenX(src.y, src.x, dst.x, exclude) || hasNodeAt(dst.x, src.y, exclude);
      if (blockedOnBottomRow) {
        // Route cleanly below the bottom row along y=432 so it NEVER crosses any card or bottom-row edge
        const railY = 432;
        const startY = src.y + HH;
        const targetX = dst.x;
        const targetY = dst.y + HH;
        const r = 16;
        pathD = `M ${src.x} ${startY} V ${railY - r} Q ${src.x} ${railY}, ${src.x - r} ${railY} H ${targetX + r} Q ${targetX} ${railY}, ${targetX} ${railY - r} V ${targetY}`;
        // Place pill cleanly offset ABOVE the left open half of the rail (never on the stroke!)
        labelX = Math.max(targetX + pillWidth / 2 + 24, 340);
        labelY = railY - 21;
      } else {
        // Open lower-left corner: clean L-bend from left of src to bottom of dst
        const startX = src.x - HW;
        const startY = src.y;
        const targetX = dst.x;
        const targetY = dst.y + HH;
        const r = 18;
        pathD = `M ${startX} ${startY} H ${targetX + r} Q ${targetX} ${startY}, ${targetX} ${startY - r} V ${targetY}`;
        labelX = (startX + targetX) / 2;
        // Offset cleanly BELOW the horizontal return line
        labelY = startY + 22;
      }
    }
    // Case 4: Diagonal between rows — route orthogonally through the open middle corridor (y = 232)
    else {
      const corridorY = 232;
      const startY = dy > 0 ? src.y + HH : src.y - HH;
      const endY = dy > 0 ? dst.y - HH : dst.y + HH;
      // Offset departure slightly inward if src also has a same-column vertical connection
      const startX = src.x + (dx > 0 ? 22 : -22);
      const endX = dst.x;
      const dir = endX >= startX ? 1 : -1;
      const vDir = dy > 0 ? 1 : -1;
      const r = 16;
      pathD = `M ${startX} ${startY} V ${corridorY - vDir * r} Q ${startX} ${corridorY}, ${startX + dir * r} ${corridorY} H ${endX - dir * r} Q ${endX} ${corridorY}, ${endX} ${corridorY + vDir * r} V ${endY}`;
      labelX = (startX + endX) / 2;
      // Offset cleanly above the corridor stroke so the line never touches the pill
      labelY = corridorY - 21;
    }

    routedEdges.push({ conn, pathD, labelX, labelY, pillWidth });
  });

  // Gentle de-collision pass so no two edge pills ever overlap each other
  const PILL_H = 24;
  for (let i = 0; i < routedEdges.length; i++) {
    for (let j = 0; j < i; j++) {
      const a = routedEdges[i];
      const b = routedEdges[j];
      if (!a.pillWidth || !b.pillWidth) continue;
      const overlapX = Math.abs(a.labelX - b.labelX) < (a.pillWidth + b.pillWidth) / 2 + 8;
      const overlapY = Math.abs(a.labelY - b.labelY) < PILL_H + 6;
      if (overlapX && overlapY) {
        a.labelY += a.labelY <= b.labelY ? -(PILL_H + 8) : PILL_H + 8;
      }
    }
  }

  // Helper icon selection
  const getNodeIcon = (node: PipelineNode) => {
    const t = (node.tier || '').toLowerCase();
    const l = (node.label || '').toLowerCase();
    const tg = (node.tag || '').toLowerCase();
    if (t.includes('client') || l.includes('prompt') || l.includes('sdk') || l.includes('user') || l.includes('app') || tg.includes('client'))
      return Globe;
    if (t.includes('gateway') || l.includes('auth') || l.includes('envoy') || l.includes('passkey') || tg.includes('gateway') || tg.includes('guard'))
      return Shield;
    if (t.includes('compute') || l.includes('engine') || l.includes('llm') || l.includes('match') || tg.includes('reasoning') || tg.includes('switch'))
      return Cpu;
    if (t.includes('cache') || l.includes('redis') || l.includes('pay') || tg.includes('cache'))
      return Zap;
    if (t.includes('storage') || l.includes('ledger') || l.includes('db') || l.includes('s3') || tg.includes('storage') || tg.includes('ledger'))
      return Database;
    if (t.includes('event') || l.includes('webhook') || l.includes('stream') || l.includes('kafka') || tg.includes('event'))
      return Radio;
    if (l.includes('export') || l.includes('json') || tg.includes('json')) return HardDrive;
    return Server;
  };

  const getIconAccent = (node: PipelineNode, isHighlighted: boolean) => {
    if (isHighlighted) {
      return 'bg-blue-500/20 text-blue-300 border-blue-400/50';
    }
    const t = (node.tier || '').toLowerCase();
    if (t.includes('client')) return 'bg-sky-950/60 text-sky-400 border-sky-800/60';
    if (t.includes('gateway')) return 'bg-indigo-950/60 text-indigo-400 border-indigo-800/60';
    if (t.includes('compute')) return 'bg-blue-950/60 text-blue-400 border-blue-800/60';
    if (t.includes('cache')) return 'bg-amber-950/60 text-amber-400 border-amber-800/60';
    if (t.includes('storage')) return 'bg-emerald-950/60 text-emerald-400 border-emerald-800/60';
    if (t.includes('event')) return 'bg-purple-950/60 text-purple-400 border-purple-800/60';
    return 'bg-zinc-800/80 text-zinc-300 border-zinc-700/60';
  };

  // Resolve detail popover content (node or step)
  const popoverNode: PipelineNode | null =
    popover?.type === 'node'
      ? nodes.find((n) => n.id === popover.nodeId) || null
      : popover?.type === 'step'
      ? (() => {
          const st = steps.find((s) => s.stepNumber === popover.stepNumber) || activeStep;
          const targetId = st.activeNodeId || (st.activeNodeIds && st.activeNodeIds[0]);
          return (
            nodes.find((n) => n.id === targetId) ||
            nodes.find((n) => n.activeInSteps.includes(st.stepNumber)) ||
            null
          );
        })()
      : null;

  const popoverStep: PipelineStep | null =
    popover?.type === 'step'
      ? steps.find((s) => s.stepNumber === popover.stepNumber) || activeStep
      : popover?.type === 'node' && popoverNode
      ? findStepForNode(popoverNode)
      : null;

  const popoverIncoming = popoverNode ? connections.filter((c) => c.to === popoverNode.id) : [];
  const popoverOutgoing = popoverNode ? connections.filter((c) => c.from === popoverNode.id) : [];
  const popoverWhy = popoverStep ? getStepWhy(popoverStep) : '';
  const popoverWatchOut = popoverStep ? getStepWatchOut(popoverStep) : '';

  return (
    <div ref={cardRef} className="w-full grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_320px] items-start gap-4 font-sans relative">
      <GuidedFlowView nodes={nodes.map(n => ({ id: n.id, label: n.label, shortNote: n.subLabel }))} edges={connections.map(c => ({ from: c.from, to: c.to, verb: c.label || 'connects to' }))} steps={steps.map(s => ({ ...s, why: getStepWhy(s), watchOut: getStepWatchOut(s), activeNodeIds: s.activeNodeIds || (s.activeNodeId ? [s.activeNodeId] : nodes.filter(n => n.activeInSteps.includes(s.stepNumber)).map(n => n.id)) }))} currentStep={currentStepIdx} onStepChange={step => { setCurrentStepIdx(step); setIsPlaying(false); }} />
      {/* Page-Wide Dim Backdrop when Detail Popover / Focus View is open */}
      {popover && (
        <div
          onClick={() => setPopover(null)}
          className="fixed inset-0 z-[55] bg-black/70 backdrop-blur-[2px] transition-opacity duration-200 cursor-pointer"
          aria-label="Close detail popover"
        />
      )}

      {/* Diagram Container (elevated above dim backdrop when Focus View / Popover is open) */}
      <div
        className={`relative w-full rounded-2xl bg-[#131316] border p-4 sm:p-6 hidden lg:flex flex-col transition-all duration-300 ${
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

        {/* Quiet Top Controls Row (No TOPOLOGY line, no badge clutter) */}
        <div className="relative z-10 flex items-center justify-between gap-3 mb-2">
          <span className="text-xs text-zinc-400">
            {focusedNodeId
              ? 'Focus View — click backdrop or press Esc to return'
              : 'Click any node to inspect details'}
          </span>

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
                    {nodes.findIndex((n) => n.id === focusedNodeId) + 1}/{nodes.length}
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
                  Step {currentStepIdx} / {steps.length}
                </span>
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
              </>
            )}
          </div>
        </div>

        {/* Vector Diagram Canvas (1200 x 470, 3 explicit SVG paint layers so edge pills are NEVER struck through) */}
        <div
          className="relative w-full overflow-x-auto no-scrollbar rounded-xl"
          onClick={(e) => {
            if (popover && e.target === e.currentTarget) {
              setPopover(null);
            }
          }}
        >
          <svg
            className="w-full h-auto min-w-[760px] sm:min-w-0"
            viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
            preserveAspectRatio="xMidYMid meet"
            onClick={(e) => {
              if (popover && (e.target as Element).tagName.toLowerCase() === 'svg') {
                setPopover(null);
              }
            }}
          >
            <style>{`
              @keyframes flowDash {
                from { stroke-dashoffset: 0; }
                to { stroke-dashoffset: -28; }
              }
              .flow-pulse-wire {
                animation: flowDash 1.2s linear infinite;
              }
            `}</style>

            <defs>
              <marker
                id={`arrow-dim-${componentId}`}
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto"
              >
                <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#52525b" />
              </marker>
              <marker
                id={`arrow-active-${componentId}`}
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="7"
                markerHeight="7"
                orient="auto"
              >
                <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#60a5fa" />
              </marker>
              <filter id={`pill-shadow-${componentId}`} x="-15%" y="-25%" width="130%" height="160%">
                <feDropShadow dx="0" dy="2" stdDeviation="2.5" floodColor="#000000" floodOpacity="0.65" />
              </filter>
            </defs>

            {/* Camera Transform Group for Focus View */}
            <g
              style={{
                transform: svgTransform,
                transformOrigin: '0px 0px',
                transition: 'transform 380ms cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            >
              {/* LAYER 1: Connection Strokes Only */}
              {routedEdges.map(({ conn, pathD }, idx) => {
                const src = nodePosMap.get(conn.from);
                const dst = nodePosMap.get(conn.to);
                if (!src || !dst) return null;

                const isConnectedToFocused =
                  focusedNodeId !== null && (conn.from === focusedNodeId || conn.to === focusedNodeId);
                const isStepFlow =
                  src.node.activeInSteps.includes(currentStepIdx) ||
                  dst.node.activeInSteps.includes(currentStepIdx);
                const isActive = focusedNodeId ? isConnectedToFocused : isStepFlow;
                const edgeOpacity = focusedNodeId ? (isConnectedToFocused ? 0.95 : 0.12) : 1;

                return (
                  <g
                    key={`stroke-${idx}`}
                    style={{ opacity: edgeOpacity, transition: 'opacity 250ms ease' }}
                  >
                    <path
                      d={pathD}
                      fill="none"
                      stroke={isActive ? '#3b82f6' : '#32323a'}
                      strokeWidth={isActive ? 2.2 : 1.5}
                      strokeDasharray={conn.style === 'dashed' || !isActive ? '4 4' : undefined}
                      markerEnd={`url(#${isActive ? `arrow-active-${componentId}` : `arrow-dim-${componentId}`})`}
                    />
                    {isActive && (
                      <path
                        d={pathD}
                        fill="none"
                        stroke="#93c5fd"
                        strokeWidth={2}
                        strokeDasharray="5 9"
                        className="flow-pulse-wire"
                      />
                    )}
                  </g>
                );
              })}

              {/* LAYER 2: Minimalist Node Cards (ONLY Icon + Label + at most one Metric) */}
              {nodePositions.map(({ node, x, y }) => {
                const isStepActive = node.activeInSteps.includes(currentStepIdx);
                const isFocused = focusedNodeId === node.id;
                const isNeighbor = focusedNodeId !== null && connectedNodeIds.has(node.id) && !isFocused;
                const isDimmed = focusedNodeId !== null && !isFocused;
                const Icon = getNodeIcon(node);
                const metricText = cleanMetric(node.metric);
                const isHighlighted = isFocused || (!focusedNodeId && isStepActive);

                const nodeOpacity = isFocused ? 1 : isNeighbor ? 0.4 : isDimmed ? 0.14 : 1;

                return (
                  <foreignObject
                    key={node.id}
                    x={x - HW}
                    y={y - HH}
                    width={CARD_W}
                    height={CARD_H}
                    className="overflow-visible"
                    style={{ opacity: nodeOpacity, transition: 'opacity 250ms ease' }}
                  >
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleNodeClick(node);
                      }}
                      className={`w-full h-full px-3.5 py-3 rounded-xl border text-left transition-all duration-200 cursor-pointer select-none flex items-center gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 ${
                        isFocused
                          ? 'bg-[#121d30] border-blue-400 shadow-lg shadow-blue-500/25 ring-1 ring-blue-400/50'
                          : isStepActive && !focusedNodeId
                          ? 'bg-[#131b2b] border-blue-500/80 shadow-md shadow-blue-500/15'
                          : 'bg-[#18181c] border-zinc-800 hover:border-zinc-600 hover:bg-[#1d1d22]'
                      }`}
                    >
                      {/* Icon */}
                      <div
                        className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 transition-colors ${getIconAccent(
                          node,
                          isHighlighted
                        )}`}
                      >
                        <Icon className="w-4 h-4" />
                      </div>

                      {/* Label + at most one short metric (standalone, no Telemetry: prefix) */}
                      <div className="min-w-0 flex-1 flex flex-col justify-center gap-0.5">
                        <span
                          className={`text-[13px] font-semibold leading-tight ${
                            isHighlighted ? 'text-white' : 'text-zinc-100'
                          }`}
                        >
                          {node.label}
                        </span>
                        {metricText && (
                          <span
                            className={`text-[11px] font-mono tabular-nums leading-tight ${
                              isHighlighted ? 'text-blue-300' : 'text-zinc-400'
                            }`}
                          >
                            {metricText}
                          </span>
                        )}
                      </div>
                    </button>
                  </foreignObject>
                );
              })}

              {/* LAYER 3: Opaque Edge Label Pills (rendered LAST and offset from every stroke) */}
              {routedEdges.map(({ conn, labelX, labelY, pillWidth }, idx) => {
                if (!conn.label || !pillWidth) return null;
                const src = nodePosMap.get(conn.from);
                const dst = nodePosMap.get(conn.to);
                if (!src || !dst) return null;

                const isConnectedToFocused =
                  focusedNodeId !== null && (conn.from === focusedNodeId || conn.to === focusedNodeId);
                const isStepFlow =
                  src.node.activeInSteps.includes(currentStepIdx) ||
                  dst.node.activeInSteps.includes(currentStepIdx);
                const isActive = focusedNodeId ? isConnectedToFocused : isStepFlow;
                const pillOpacity = focusedNodeId ? (isConnectedToFocused ? 1 : 0.12) : 1;

                return (
                  <g
                    key={`pill-${idx}`}
                    transform={`translate(${labelX}, ${labelY})`}
                    style={{ opacity: pillOpacity, transition: 'opacity 250ms ease' }}
                    filter={`url(#pill-shadow-${componentId})`}
                  >
                    <rect
                      x={-pillWidth / 2}
                      y={-PILL_H / 2}
                      width={pillWidth}
                      height={PILL_H}
                      rx={PILL_H / 2}
                      fill="#121216"
                      fillOpacity={1}
                      stroke={isActive ? '#3b82f6' : '#35353f'}
                      strokeWidth="1.25"
                    />
                    <text
                      x="0"
                      y="3.5"
                      textAnchor="middle"
                      fill={isActive ? '#bfdbfe' : '#d4d4d8'}
                      fontSize="10"
                      fontWeight="600"
                      letterSpacing="0.01em"
                      className="font-mono select-none"
                    >
                      {conn.label}
                    </text>
                  </g>
                );
              })}
            </g>
          </svg>
        </div>

        {/* Detail Popover (Opened by clicking a node OR pressing "Why?" on a step) */}
        {popover && (popoverNode || popoverStep) && (
          <div
            role="dialog"
            aria-label={popover.type === 'node' && popoverNode ? `${popoverNode.label} details` : 'Step details'}
            className="relative z-20 mt-4 rounded-xl bg-[#0f1014] border border-zinc-700/90 p-4 sm:p-5 shadow-2xl flex flex-col gap-4"
          >
            {/* Popover Header */}
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3 min-w-0">
                {popoverNode && (() => {
                  const PopIcon = getNodeIcon(popoverNode);
                  return (
                    <div
                      className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 mt-0.5 ${getIconAccent(
                        popoverNode,
                        true
                      )}`}
                    >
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
                        ? `${popoverStep.stepNumber}. ${popoverStep.stepTitle}`
                        : ''}
                    </h4>
                    {popoverNode && cleanMetric(popoverNode.metric) && (
                      <>
                        <span className="text-zinc-600" aria-hidden="true">·</span>
                        <span className="text-xs font-mono tabular-nums text-blue-300">
                          {cleanMetric(popoverNode.metric)}
                        </span>
                      </>
                    )}
                    {popover.type === 'step' && popoverStep?.latency && (
                      <>
                        <span className="text-zinc-600" aria-hidden="true">·</span>
                        <span className="text-xs font-mono tabular-nums text-zinc-400">
                          {popoverStep.latency}
                        </span>
                      </>
                    )}
                  </div>

                  {/* Node subLabel moved into popover */}
                  {popoverNode?.subLabel && (
                    <p className="text-xs sm:text-sm text-zinc-400 leading-snug">
                      {popover.type === 'step' && popoverNode
                        ? `${popoverNode.label} — ${popoverNode.subLabel}`
                        : popoverNode.subLabel}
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

            {/* Technical Specs (moved from default view into popover; clean unboxed separators) */}
            {popoverNode?.technicalSpecs && popoverNode.technicalSpecs.length > 0 && (
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-mono text-zinc-300">
                <span className="text-zinc-500">Details:</span>
                {popoverNode.technicalSpecs
                  .slice(0, TEXT_BUDGET.maxChipsPerNode)
                  .map((spec, sIdx, arr) => (
                    <React.Fragment key={sIdx}>
                      <span>{spec}</span>
                      {sIdx < arr.length - 1 && (
                        <span className="text-zinc-600" aria-hidden="true">·</span>
                      )}
                    </React.Fragment>
                  ))}
              </div>
            )}

            {/* Incoming & Outgoing Verb Flows (shown when inspecting a node) */}
            {popover.type === 'node' && (popoverIncoming.length > 0 || popoverOutgoing.length > 0) && (
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs font-mono text-zinc-300">
                {popoverIncoming.map((c, i) => (
                  <span key={`in-${i}`} className="inline-flex items-center gap-1.5">
                    <span className="text-zinc-500">{nodePosMap.get(c.from)?.node.label || c.from}</span>
                    <ArrowRight className="w-3 h-3 text-blue-400" />
                    <span className="text-blue-300">{c.label || 'flows to'}</span>
                  </span>
                ))}
                {popoverOutgoing.map((c, i) => (
                  <span key={`out-${i}`} className="inline-flex items-center gap-1.5">
                    <span className="text-emerald-300">{c.label || 'flows to'}</span>
                    <ArrowRight className="w-3 h-3 text-emerald-400" />
                    <span className="text-zinc-200">{nodePosMap.get(c.to)?.node.label || c.to}</span>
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
                    <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
                      {popoverWhy}
                    </p>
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
        className={`rounded-2xl bg-[#151518] border border-zinc-800/80 p-4 sm:p-5 hidden lg:flex flex-col gap-4 xl:sticky xl:top-4 transition-opacity duration-200 ${
          popover?.type === 'node' ? 'opacity-20 pointer-events-none select-none' : 'opacity-100'
        }`}
      >
        {/* Step Tabs & Prev/Next Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {steps.map((st) => {
              const isActive = st.stepNumber === currentStepIdx;
              const tabLabel = st.shortName || st.tag || `Step ${st.stepNumber}`;
              return (
                <button
                  key={st.stepNumber}
                  type="button"
                  onClick={() => {
                    setCurrentStepIdx(st.stepNumber);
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
                    {st.stepNumber}.
                  </span>
                  <span>{tabLabel}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handlePrev}
              disabled={currentStepIdx === 1}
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
              <span>{currentStepIdx === steps.length ? 'Restart' : 'Next'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Single-Sentence Step Summary + Inline "Why?" Trigger */}
        <div className="pt-3.5 border-t border-zinc-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-col gap-1 min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <span className="text-xs font-mono tabular-nums text-blue-400 font-semibold">
                {activeStep.stepNumber}.
              </span>
              <h4 className="text-sm font-semibold text-white">
                {activeStep.stepTitle}
              </h4>
              {activeStep.latency && (
                <>
                  <span className="text-zinc-600" aria-hidden="true">·</span>
                  <span className="text-xs font-mono tabular-nums text-zinc-400">
                    {activeStep.latency}
                  </span>
                </>
              )}
            </div>
            <p className="text-sm text-zinc-300 leading-relaxed">
              {activeStep.description}
            </p>
          </div>

          {(getStepWhy(activeStep) || getStepWatchOut(activeStep)) && (
            <button
              type="button"
              onClick={handleOpenStepWhy}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-center border ${
                popover?.type === 'step'
                  ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                  : 'bg-zinc-900 hover:bg-zinc-800 border-zinc-700/80 text-zinc-200 hover:text-white'
              }`}
            >
              <HelpCircle className="w-3.5 h-3.5" />
              <span>Why?</span>
            </button>
          )}
        </div>
        {getStepWhy(activeStep) && <div className="text-sm leading-relaxed text-zinc-300"><h3 className="font-semibold text-emerald-300 mb-1">Why it matters</h3><p>{getStepWhy(activeStep)}</p></div>}
        {getStepWatchOut(activeStep) && <div className="text-sm leading-relaxed text-zinc-300"><h3 className="font-semibold text-amber-300 mb-1">Watch out</h3><p>{getStepWatchOut(activeStep)}</p></div>}

      </div>
    </div>
  );
};
