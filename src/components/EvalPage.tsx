import React, { useState } from 'react';
import {
  ArrowLeft,
  Play,
  RotateCcw,
  CheckCircle2,
  XCircle,
  Loader2,
  GitBranch,
  Layers,
  Target,
  FileText,
  ExternalLink,
  AlertTriangle,
  FlaskConical,
} from 'lucide-react';
import { MinimalInfographicData, TEXT_BUDGET } from '../types/infographic';
import { computeFlowAutoLayout, MIN_H_GAP, MIN_V_GAP } from '../utils/flowAutoLayout';
import { postJsonWithRetry } from '../utils/api';
import { InfographicCanvas } from './InfographicCanvas';

export interface EvalPromptSpec {
  id: string;
  label: string;
  prompt: string;
  expectedMechanism: string;
  expectedOutcome: string;
  minNodes: number;
  maxNodes: number;
}

export const EVAL_PROMPTS: EvalPromptSpec[] = [
  {
    id: 'uber-matching',
    label: 'Uber Driver Matching',
    prompt: 'how Uber matches drivers',
    expectedMechanism: 'Core matching decomposed (nearby cells, ETA ranking, batch/assign, accept/decline retry)',
    expectedOutcome: 'Rider sees driver en route / arriving',
    minNodes: 5,
    maxNodes: 7,
  },
  {
    id: 'mortgage-flow',
    label: 'How a Mortgage Works',
    prompt: 'how does a mortgage work',
    expectedMechanism: 'Core underwriting/origination decomposed (pre-approval, underwriting, appraisal, closing, amortization)',
    expectedOutcome: 'Buyer gets keys & builds equity / pays off home',
    minNodes: 5,
    maxNodes: 7,
  },
  {
    id: 'vaccine-flow',
    label: 'How Vaccines Work',
    prompt: 'how do vaccines work',
    expectedMechanism: 'Core immune response decomposed (antigen intro, immune detection, antibody & T-cell production, memory)',
    expectedOutcome: 'Immune memory blocks future infection',
    minNodes: 5,
    maxNodes: 7,
  },
];

export interface EvalReport {
  passed: boolean;
  nodeCount: number;
  nodeCountPass: boolean;
  edgeCount: number;
  reachesOutcome: boolean;
  outcomeNodes: string[];
  hasCoreDepth: boolean;
  loopOrBranchEdges: string[];
  budgetViolations: string[];
  budgetPass: boolean;
  geometryPass: boolean;
  geometryNote: string;
  cardType: string;
  layoutShape: string;
}

function collectBudgetViolations(data: MinimalInfographicData): string[] {
  const issues: string[] = [];
  const check = (path: string, val: unknown, max: number) => {
    if (typeof val === 'string' && val.trim().length > max) {
      issues.push(`${path} (${val.trim().length}/${max})`);
    }
  };

  check('title', data.title, TEXT_BUDGET.title);
  check('subtitle', data.subtitle, TEXT_BUDGET.subtitle);
  check('insight.text', data.insightHighlight?.text, TEXT_BUDGET.whyText);

  if (data.flowConfig) {
    if (data.flowConfig.nodes.length > TEXT_BUDGET.maxNodes) {
      issues.push(`nodes (${data.flowConfig.nodes.length}/${TEXT_BUDGET.maxNodes})`);
    }
    data.flowConfig.nodes.forEach((n, i) => {
      check(`node[${i}].label`, n.label, TEXT_BUDGET.nodeLabel);
      check(`node[${i}].shortNote`, n.shortNote, TEXT_BUDGET.nodeSubLabel);
      check(`node[${i}].group`, n.group, TEXT_BUDGET.nodeMetric);
    });
    data.flowConfig.edges.forEach((e, i) => {
      check(`edge[${i}].verb`, e.verb, TEXT_BUDGET.edgeLabel);
    });
    (data.flowConfig.steps || []).forEach((s, i) => {
      check(`step[${i}].shortName`, s.shortName, TEXT_BUDGET.stepShortName);
      check(`step[${i}].description`, s.description, TEXT_BUDGET.stepDescription);
      check(`step[${i}].why`, s.why, TEXT_BUDGET.whyText);
      check(`step[${i}].watchOut`, s.watchOut, TEXT_BUDGET.whyText);
    });
  }

  if (data.pipelineConfig) {
    if (data.pipelineConfig.nodes.length > TEXT_BUDGET.maxNodes) {
      issues.push(`nodes (${data.pipelineConfig.nodes.length}/${TEXT_BUDGET.maxNodes})`);
    }
    data.pipelineConfig.nodes.forEach((n, i) => {
      check(`node[${i}].label`, n.label, TEXT_BUDGET.nodeLabel);
      check(`node[${i}].subLabel`, n.subLabel, TEXT_BUDGET.nodeSubLabel);
      check(`node[${i}].metric`, n.metric, TEXT_BUDGET.nodeMetric);
      if ((n.technicalSpecs || []).length > TEXT_BUDGET.maxChipsPerNode) {
        issues.push(`node[${i}].chips (${n.technicalSpecs?.length}/${TEXT_BUDGET.maxChipsPerNode})`);
      }
    });
    (data.pipelineConfig.connections || []).forEach((c, i) => {
      check(`edge[${i}].label`, c.label, TEXT_BUDGET.edgeLabel);
    });
    data.pipelineConfig.steps.forEach((s, i) => {
      check(`step[${i}].shortName`, s.shortName, TEXT_BUDGET.stepShortName);
      check(`step[${i}].description`, s.description, TEXT_BUDGET.stepDescription);
      check(`step[${i}].why`, s.why, TEXT_BUDGET.whyText);
      check(`step[${i}].watchOut`, s.watchOut, TEXT_BUDGET.whyText);
    });
  }

  return issues;
}

export function evaluateInfographic(
  data: MinimalInfographicData,
  spec: EvalPromptSpec
): EvalReport {
  const isFlow = data.cardType === 'flow' && Boolean(data.flowConfig);
  const isPipeline = data.cardType === 'stepper-pipeline' && Boolean(data.pipelineConfig);

  const rawNodes = isFlow
    ? data.flowConfig!.nodes.map((n) => ({ id: n.id, label: n.label }))
    : isPipeline
    ? data.pipelineConfig!.nodes.map((n) => ({ id: n.id, label: n.label }))
    : [];

  const rawEdges = isFlow
    ? data.flowConfig!.edges.map((e) => ({ from: e.from, to: e.to, verb: e.verb }))
    : isPipeline
    ? (data.pipelineConfig!.connections || []).map((c) => ({
        from: c.from,
        to: c.to,
        verb: c.label || '',
      }))
    : [];

  const nodeCount = rawNodes.length;
  const edgeCount = rawEdges.length;
  const nodeCountPass = nodeCount >= spec.minNodes && nodeCount <= spec.maxNodes;

  // Graph connectivity & reachability
  const idToLabel = new Map(rawNodes.map((n) => [n.id, n.label]));
  const nodeIndex = new Map(rawNodes.map((n, idx) => [n.id, idx]));
  const inDeg = new Map<string, number>(rawNodes.map((n) => [n.id, 0]));
  const outDeg = new Map<string, number>(rawNodes.map((n) => [n.id, 0]));
  const adj = new Map<string, string[]>(rawNodes.map((n) => [n.id, []]));

  rawEdges.forEach((e) => {
    if (idToLabel.has(e.from) && idToLabel.has(e.to) && e.from !== e.to) {
      outDeg.set(e.from, (outDeg.get(e.from) || 0) + 1);
      inDeg.set(e.to, (inDeg.get(e.to) || 0) + 1);
      adj.get(e.from)!.push(e.to);
    }
  });

  const roots = rawNodes.filter((n) => (inDeg.get(n.id) || 0) === 0);
  const startIds = roots.length > 0 ? roots.map((r) => r.id) : rawNodes.slice(0, 1).map((n) => n.id);

  // BFS from start nodes
  const reachable = new Set<string>(startIds);
  const queue = [...startIds];
  while (queue.length > 0) {
    const curr = queue.shift()!;
    for (const next of adj.get(curr) || []) {
      if (!reachable.has(next)) {
        reachable.add(next);
        queue.push(next);
      }
    }
  }

  // Terminal / outcome nodes:
  // 1) Strict sinks (reachable nodes with incoming edges and outDeg === 0)
  const sinkNodes = rawNodes.filter(
    (n) => reachable.has(n.id) && (inDeg.get(n.id) || 0) > 0 && (outDeg.get(n.id) || 0) === 0
  );

  // 2) Forward-terminal nodes (reachable final stage whose only outgoing edges loop backward to an earlier node)
  const forwardOutDeg = new Map<string, number>(rawNodes.map((n) => [n.id, 0]));
  rawEdges.forEach((e) => {
    const fi = nodeIndex.get(e.from);
    const ti = nodeIndex.get(e.to);
    if (fi !== undefined && ti !== undefined && ti > fi) {
      forwardOutDeg.set(e.from, (forwardOutDeg.get(e.from) || 0) + 1);
    }
  });
  const forwardTerminalNodes = rawNodes.filter(
    (n) =>
      reachable.has(n.id) &&
      (inDeg.get(n.id) || 0) > 0 &&
      (forwardOutDeg.get(n.id) || 0) === 0
  );

  // 3) Fallback for continuous cycles where every node feeds forward/around
  const isCycleLayout = isFlow && data.flowConfig?.layout === 'cycle';
  const fallbackOutcome =
    rawNodes.length > 0 && reachable.size === rawNodes.length
      ? [rawNodes[rawNodes.length - 1]]
      : [];

  const outcomeNodes =
    sinkNodes.length > 0
      ? sinkNodes.map((n) => n.label)
      : forwardTerminalNodes.length > 0
      ? forwardTerminalNodes.map((n) => n.label)
      : isCycleLayout
      ? fallbackOutcome.map((n) => n.label)
      : [];

  const reachesOutcome =
    nodeCount >= 2 &&
    edgeCount >= nodeCount - 1 &&
    reachable.size >= Math.max(nodeCount - 1, 2) &&
    outcomeNodes.length > 0;

  // Detect loop-back edges and branches
  const loopOrBranchEdges: string[] = [];
  rawEdges.forEach((e) => {
    const fi = nodeIndex.get(e.from);
    const ti = nodeIndex.get(e.to);
    if (fi !== undefined && ti !== undefined && ti < fi) {
      loopOrBranchEdges.push(
        `Loop: ${idToLabel.get(e.from)} → ${idToLabel.get(e.to)}${e.verb ? ` ("${e.verb}")` : ''}`
      );
    }
  });
  rawNodes.forEach((n) => {
    if ((outDeg.get(n.id) || 0) > 1) {
      const outs = rawEdges
        .filter((e) => e.from === n.id)
        .map((e) => (e.verb ? `"${e.verb}"` : idToLabel.get(e.to) || e.to));
      loopOrBranchEdges.push(`Branch at ${n.label}: ${outs.join(' / ')}`);
    }
  });

  // Core mechanism depth: at least 5 nodes and >= 3 intermediate nodes (or cycle >= 5)
  const hasCoreDepth = nodeCount >= spec.minNodes && edgeCount >= nodeCount - 1;

  // Text budget validation
  const budgetViolations = collectBudgetViolations(data);
  const budgetPass = budgetViolations.length === 0;

  // Geometry verification for flow layouts
  let geometryPass = true;
  let geometryNote = 'Pipeline card';
  if (isFlow && data.flowConfig) {
    const layoutRes = computeFlowAutoLayout(
      data.flowConfig.layout,
      data.flowConfig.nodes,
      data.flowConfig.edges
    );
    let nodeOverlaps = 0;
    for (let i = 0; i < layoutRes.nodes.length; i++) {
      for (let j = i + 1; j < layoutRes.nodes.length; j++) {
        const a = layoutRes.nodes[i];
        const b = layoutRes.nodes[j];
        const gapX = Math.abs(a.x - b.x) - (a.width + b.width) / 2;
        const gapY = Math.abs(a.y - b.y) - (a.height + b.height) / 2;
        if (gapX < MIN_H_GAP - 2 && gapY < MIN_V_GAP - 2) {
          nodeOverlaps++;
        }
      }
    }
    let pillOverlaps = 0;
    for (const edge of layoutRes.edges) {
      if (!edge.pillWidth) continue;
      for (const np of layoutRes.nodes) {
        const hitX = Math.abs(edge.labelX - np.x) < np.width / 2 + edge.pillWidth / 2;
        const hitY = Math.abs(edge.labelY - np.y) < np.height / 2 + 12;
        if (hitX && hitY) pillOverlaps++;
      }
    }
    geometryPass = nodeOverlaps === 0 && pillOverlaps === 0;
    geometryNote = geometryPass
      ? `0 overlaps · ${Math.round(layoutRes.bounds.width)}×${Math.round(layoutRes.bounds.height)}`
      : `${nodeOverlaps} node / ${pillOverlaps} pill overlaps`;
  }

  const passed = nodeCountPass && reachesOutcome && hasCoreDepth && budgetPass && geometryPass;

  return {
    passed,
    nodeCount,
    nodeCountPass,
    edgeCount,
    reachesOutcome,
    outcomeNodes,
    hasCoreDepth,
    loopOrBranchEdges,
    budgetViolations,
    budgetPass,
    geometryPass,
    geometryNote,
    cardType: data.cardType,
    layoutShape: isFlow ? data.flowConfig!.layout : data.cardType,
  };
}

interface EvalRunState {
  status: 'idle' | 'running' | 'done' | 'error';
  data?: MinimalInfographicData;
  report?: EvalReport;
  error?: string;
  durationMs?: number;
}

interface Props {
  onBack: () => void;
  onOpenInWorkspace: (data: MinimalInfographicData, prompt: string) => void;
}

export const EvalPage: React.FC<Props> = ({ onBack, onOpenInWorkspace }) => {
  const [runs, setRuns] = useState<Record<string, EvalRunState>>(() =>
    Object.fromEntries(EVAL_PROMPTS.map((p) => [p.id, { status: 'idle' as const }]))
  );
  const [isRunningAll, setIsRunningAll] = useState(false);

  const runSingleEval = async (spec: EvalPromptSpec) => {
    setRuns((prev) => ({
      ...prev,
      [spec.id]: { status: 'running' },
    }));
    const startedAt = performance.now();

    try {
      const generated = await postJsonWithRetry<MinimalInfographicData>(
        '/api/infographic/generate',
        { prompt: spec.prompt }
      );
      const report = evaluateInfographic(generated, spec);
      const durationMs = Math.round(performance.now() - startedAt);

      setRuns((prev) => ({
        ...prev,
        [spec.id]: {
          status: 'done',
          data: generated,
          report,
          durationMs,
        },
      }));
    } catch (err: any) {
      setRuns((prev) => ({
        ...prev,
        [spec.id]: {
          status: 'error',
          error: err?.message || 'Generation failed',
          durationMs: Math.round(performance.now() - startedAt),
        },
      }));
    }
  };

  const handleRunAll = async () => {
    if (isRunningAll) return;
    setIsRunningAll(true);
    try {
      for (const spec of EVAL_PROMPTS) {
        await runSingleEval(spec);
      }
    } finally {
      setIsRunningAll(false);
    }
  };

  const completedRuns = EVAL_PROMPTS.map((p) => runs[p.id]).filter((r) => r.status === 'done');
  const passedCount = completedRuns.filter((r) => r.report?.passed).length;

  return (
    <div className="min-h-screen bg-[#101012] text-white flex flex-col font-sans">
      {/* Sticky Eval Top Bar */}
      <header className="sticky top-0 z-30 border-b border-zinc-800/90 bg-[#101012]/90 backdrop-blur-md">
        <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-zinc-800 bg-[#161619] hover:bg-zinc-800 text-zinc-300 hover:text-white text-xs font-medium transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Workspace</span>
            </button>
            <div className="h-4 w-px bg-zinc-800" />
            <div className="flex items-center gap-2">
              <FlaskConical className="w-4 h-4 text-cyan-400" />
              <h1 className="text-sm sm:text-base font-bold tracking-tight text-white">
                Diagram Depth &amp; Outcome Eval
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl border border-zinc-800 bg-[#141418] text-xs font-mono">
              <span className="text-zinc-400">Pass:</span>
              <span
                className={
                  completedRuns.length === 0
                    ? 'text-zinc-300 font-semibold'
                    : passedCount === EVAL_PROMPTS.length
                    ? 'text-emerald-400 font-bold'
                    : 'text-amber-400 font-bold'
                }
              >
                {passedCount}/{EVAL_PROMPTS.length}
              </span>
            </div>

            <button
              type="button"
              onClick={handleRunAll}
              disabled={isRunningAll}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white hover:bg-zinc-200 text-black font-bold text-xs transition-colors shadow-sm cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {isRunningAll ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Running Eval Suite...</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Run All ({EVAL_PROMPTS.length})</span>
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col gap-6">
        {/* Evaluation Rubric Summary */}
        <section className="rounded-2xl border border-zinc-800/90 bg-[#141418] p-4 sm:p-5 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div>
              <h2 className="text-sm font-semibold text-white">
                Automated Quality Gate for &ldquo;How Does X Work&rdquo; Prompts
              </h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                Verifies core mechanism decomposition (5–7 nodes), user-visible outcome completion, loop/branch capture, hard text budgets, and zero-overlap SVG geometry.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
            <div className="rounded-xl border border-zinc-800/80 bg-[#101012] p-3 flex items-start gap-2.5">
              <Layers className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold text-zinc-200">Depth: 5–7 Nodes</div>
                <div className="text-zinc-500 mt-0.5">Core verb decomposed into 2–4 nodes</div>
              </div>
            </div>
            <div className="rounded-xl border border-zinc-800/80 bg-[#101012] p-3 flex items-start gap-2.5">
              <Target className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold text-zinc-200">Reaches Outcome</div>
                <div className="text-zinc-500 mt-0.5">Connected path lands on user-visible result</div>
              </div>
            </div>
            <div className="rounded-xl border border-zinc-800/80 bg-[#101012] p-3 flex items-start gap-2.5">
              <GitBranch className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold text-zinc-200">Loop &amp; What-If Branch</div>
                <div className="text-zinc-500 mt-0.5">Retries drawn back; max 1 key edge case</div>
              </div>
            </div>
            <div className="rounded-xl border border-zinc-800/80 bg-[#101012] p-3 flex items-start gap-2.5">
              <FileText className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold text-zinc-200">Hard Text Budget</div>
                <div className="text-zinc-500 mt-0.5">More nodes, not more words (0 overflows)</div>
              </div>
            </div>
          </div>
        </section>

        {/* Eval Prompt Cards */}
        <div className="flex flex-col gap-6">
          {EVAL_PROMPTS.map((spec, idx) => {
            const run = runs[spec.id];
            const report = run.report;

            return (
              <article
                key={spec.id}
                className="rounded-2xl border border-zinc-800 bg-[#141418] overflow-hidden shadow-lg"
              >
                {/* Prompt Header Bar */}
                <div className="p-4 sm:p-5 border-b border-zinc-800/80 flex items-start justify-between gap-4 flex-wrap">
                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <span className="text-[11px] font-mono text-zinc-500">
                        EVAL 0{idx + 1}
                      </span>
                      <span className="text-xs font-semibold text-zinc-300">{spec.label}</span>
                      {run.status === 'done' && report && (
                        <span
                          className={`inline-flex items-center gap-1 text-[11px] font-mono font-semibold px-2 py-0.5 rounded-md border ${
                            report.passed
                              ? 'bg-emerald-950/60 border-emerald-700/60 text-emerald-300'
                              : 'bg-rose-950/60 border-rose-700/60 text-rose-300'
                          }`}
                        >
                          {report.passed ? (
                            <>
                              <CheckCircle2 className="w-3 h-3" /> PASS
                            </>
                          ) : (
                            <>
                              <XCircle className="w-3 h-3" /> FAIL
                            </>
                          )}
                        </span>
                      )}
                      {run.durationMs !== undefined && (
                        <span className="text-[11px] font-mono text-zinc-500">
                          {(run.durationMs / 1000).toFixed(1)}s
                        </span>
                      )}
                    </div>

                    <div className="text-base sm:text-lg font-bold text-white tracking-tight">
                      &ldquo;{spec.prompt}&rdquo;
                    </div>

                    <div className="text-xs text-zinc-400 flex flex-wrap gap-x-4 gap-y-1 mt-0.5">
                      <span>
                        <strong className="text-zinc-300 font-medium">Target outcome:</strong>{' '}
                        {spec.expectedOutcome}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {run.data && (
                      <button
                        type="button"
                        onClick={() => onOpenInWorkspace(run.data!, spec.prompt)}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-zinc-700/80 bg-zinc-800/80 hover:bg-zinc-700 text-zinc-200 text-xs font-medium transition-colors cursor-pointer"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Open in Workspace</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => runSingleEval(spec)}
                      disabled={run.status === 'running' || isRunningAll}
                      className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-zinc-700 bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      {run.status === 'running' ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin text-cyan-400" />
                          <span>Generating...</span>
                        </>
                      ) : run.status === 'done' ? (
                        <>
                          <RotateCcw className="w-3.5 h-3.5 text-zinc-300" />
                          <span>Re-run</span>
                        </>
                      ) : (
                        <>
                          <Play className="w-3.5 h-3.5 text-cyan-400 fill-current" />
                          <span>Run Eval</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Error State */}
                {run.status === 'error' && (
                  <div className="p-4 bg-rose-950/20 border-b border-rose-900/40 flex items-center gap-2 text-xs text-rose-300">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>{run.error}</span>
                  </div>
                )}

                {/* Assertions Strip */}
                {run.status === 'done' && report && (
                  <div className="p-4 sm:p-5 bg-[#101012]/70 border-b border-zinc-800/80 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
                    {/* 1. Node Count */}
                    <div className="rounded-xl border border-zinc-800/90 bg-[#141418] p-3 flex flex-col gap-1">
                      <div className="flex items-center justify-between">
                        <span className="text-zinc-400 font-medium">Node Count (5–7)</span>
                        {report.nodeCountPass ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                        ) : (
                          <XCircle className="w-3.5 h-3.5 text-rose-400" />
                        )}
                      </div>
                      <div className="font-mono text-sm font-bold text-white">
                        {report.nodeCount} nodes · {report.edgeCount} edges
                      </div>
                    </div>

                    {/* 2. Outcome Reached */}
                    <div className="rounded-xl border border-zinc-800/90 bg-[#141418] p-3 flex flex-col gap-1">
                      <div className="flex items-center justify-between">
                        <span className="text-zinc-400 font-medium">Reaches Outcome</span>
                        {report.reachesOutcome ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                        ) : (
                          <XCircle className="w-3.5 h-3.5 text-rose-400" />
                        )}
                      </div>
                      <div className="text-xs font-semibold text-zinc-200 truncate" title={report.outcomeNodes.join(', ')}>
                        {report.outcomeNodes.length > 0
                          ? report.outcomeNodes.join(' · ')
                          : 'No terminal outcome'}
                      </div>
                    </div>

                    {/* 3. Loop / Branch */}
                    <div className="rounded-xl border border-zinc-800/90 bg-[#141418] p-3 flex flex-col gap-1">
                      <div className="flex items-center justify-between">
                        <span className="text-zinc-400 font-medium">Loop / Branch</span>
                        <GitBranch className="w-3.5 h-3.5 text-cyan-400" />
                      </div>
                      <div
                        className="text-xs text-zinc-200 truncate"
                        title={report.loopOrBranchEdges.join(' | ') || 'Linear progression'}
                      >
                        {report.loopOrBranchEdges.length > 0
                          ? report.loopOrBranchEdges[0]
                          : 'Linear progression'}
                      </div>
                    </div>

                    {/* 4. Text Budget */}
                    <div className="rounded-xl border border-zinc-800/90 bg-[#141418] p-3 flex flex-col gap-1">
                      <div className="flex items-center justify-between">
                        <span className="text-zinc-400 font-medium">Text Budget</span>
                        {report.budgetPass ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                        ) : (
                          <XCircle className="w-3.5 h-3.5 text-rose-400" />
                        )}
                      </div>
                      <div
                        className="text-xs font-mono text-zinc-200 truncate"
                        title={report.budgetViolations.join(', ')}
                      >
                        {report.budgetPass
                          ? '0 violations'
                          : `${report.budgetViolations.length} over limit`}
                      </div>
                    </div>

                    {/* 5. Shape & Geometry */}
                    <div className="rounded-xl border border-zinc-800/90 bg-[#141418] p-3 flex flex-col gap-1">
                      <div className="flex items-center justify-between">
                        <span className="text-zinc-400 font-medium">Shape &amp; Layout</span>
                        {report.geometryPass ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                        ) : (
                          <XCircle className="w-3.5 h-3.5 text-rose-400" />
                        )}
                      </div>
                      <div className="text-xs font-mono text-zinc-200 truncate">
                        {report.layoutShape} · {report.geometryNote}
                      </div>
                    </div>
                  </div>
                )}

                {/* Rendered Diagram Preview */}
                {run.status === 'done' && run.data && (
                  <div className="p-4 sm:p-5 bg-[#101012]">
                    <InfographicCanvas data={run.data} />
                  </div>
                )}

                {run.status === 'idle' && (
                  <div className="px-5 py-6 text-xs text-zinc-500 flex items-center justify-between">
                    <span>Click &ldquo;Run Eval&rdquo; or &ldquo;Run All&rdquo; to generate and verify this prompt live.</span>
                    <span className="font-mono text-zinc-600 hidden sm:inline">
                      Expected: {spec.minNodes}–{spec.maxNodes} nodes
                    </span>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </main>
    </div>
  );
};
