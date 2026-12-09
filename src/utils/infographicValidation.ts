import { qualityRecordSchema } from './lessonReview';
import { z } from 'zod';
import { explorationSchema, representationVisualSchema } from './explorationValidation';
export { representationVisualSchema } from './explorationValidation';
import { TEXT_BUDGET, LESSON_SCENE_IDS, type MinimalInfographicData } from '../types/infographic';

const text = z.string().trim().min(1).max(8000);
const optionalText = z.string().max(8000).optional();
const number = z.number().finite().min(-1e100).max(1e100);
const color = z.string().regex(/^#[0-9a-fA-F]{3,8}$/);
const annotation = z.object({
  pointIndex: z.number().int().nonnegative(), label: text, explanation: text,
  tag: optionalText, type: z.enum(['anomaly', 'peak', 'trough', 'crossover', 'inflection', 'equilibrium', 'milestone', 'optimal', 'warning']).optional(),
  seriesIndex: z.number().int().nonnegative().optional(), metricDelta: optionalText,
  accentColor: color.optional(), badge: optionalText,
});
const insight = z.object({ title: text, text });
const metric = z.object({ id: text, label: text, value: z.union([z.string(), number]), note: optionalText, highlightColor: color.optional() });
const series = z.object({ name: text, color, data: z.array(number).min(1).max(500), fillColor: optionalText, type: z.enum(['bar', 'line', 'area']).optional() });
const chart = z.object({ unit: optionalText, xLabel: optionalText, yLabel: optionalText, labels: z.array(text).min(1).max(500), series: z.array(series).min(1).max(12), annotations: z.array(annotation).max(30).optional() }).superRefine((value, ctx) => {
  value.series.forEach((s, i) => {
    if (s.data.length !== value.labels.length) ctx.addIssue({ code: 'custom', path: ['series', i, 'data'], message: 'Each series must have one value per label.' });
  });
  value.annotations?.forEach((a, i) => {
    if (a.pointIndex >= value.labels.length || (a.seriesIndex !== undefined && a.seriesIndex >= value.series.length)) ctx.addIssue({ code: 'custom', path: ['annotations', i], message: 'Annotation references a missing point or series.' });
  });
});
const flow = z.object({
  layout: z.enum(['linear', 'cycle', 'branch', 'hierarchy', 'cause-effect', 'timeline']),
  nodes: z.array(z.object({ id: text, label: text, icon: text, shortNote: optionalText, group: optionalText })).min(1).max(40),
  edges: z.array(z.object({ from: text, to: text, verb: text })).max(100),
  steps: z.array(z.object({ stepNumber: z.number().int().positive(), shortName: text, description: text, activeNodeIds: z.array(text).min(1), why: z.string(), watchOut: optionalText })).min(1).max(40).optional(),
});
const pipeline = z.object({
  nodes: z.array(z.object({ id: text, label: text, subLabel: z.string(), tag: optionalText, metric: optionalText, tier: optionalText, icon: optionalText, activeInSteps: z.array(z.number().int().positive()), x: number.optional(), y: number.optional(), technicalSpecs: z.array(text).max(10).optional() })).min(1).max(40),
  connections: z.array(z.object({ from: text, to: text, label: optionalText, protocol: optionalText, throughput: optionalText, style: z.enum(['solid', 'dashed']).optional() })).max(100).optional(),
  steps: z.array(z.object({ stepNumber: z.number().int().positive(), shortName: text, stepTitle: text, tag: z.string(), description: text, activeNodeId: optionalText, activeNodeIds: z.array(text).optional(), latency: optionalText, why: z.string(), watchOut: optionalText, architecturalRationale: optionalText, failureMode: optionalText })).min(1).max(40),
  currentStep: z.number().int().positive().optional(), architectureTierLabels: z.array(text).optional(),
});
const slider = z.object({
  label: text, min: number, max: number, step: number.positive(), defaultValue: number, unit: z.string(),
  labels: z.array(text).min(1).max(31), liftingBase: z.array(number).min(1), primaryBase: z.array(number).optional(), accentBase: z.array(number).optional(),
  metricFormulas: z.object({ cnsBase: number.optional(), fatOxBase: number.optional(), kpi1Base: number.optional(), kpi2Base: number.optional() }).optional(),
  seriesNames: z.object({ primaryBar: text, primaryColor: color.optional(), accentBar: text, accentColor: color.optional(), lineCurve: text, lineColor: color.optional(), unit: optionalText }).optional(),
  kpiLabels: z.object({ kpi1Label: text, kpi1Unit: optionalText, kpi1Subtext: optionalText, kpi2Label: text, kpi2Unit: optionalText, kpi2Subtext: optionalText, kpi3Label: text, kpi3Subtext: optionalText, balanceThresholds: z.object({ low: text, mid: text, high: text }).optional() }).optional(),
  annotations: z.array(annotation).optional(),
}).superRefine((v, ctx) => {
  if (v.min >= v.max || v.defaultValue < v.min || v.defaultValue > v.max) ctx.addIssue({ code: 'custom', message: 'Slider range or default is invalid.' });
  for (const key of ['liftingBase', 'primaryBase', 'accentBase'] as const) {
    if (v[key] && v[key].length !== v.labels.length) ctx.addIssue({ code: 'custom', path: [key], message: 'Schedule values must match labels.' });
  }
});

export const conceptBasicsSchema = z.object({
  term: z.string().trim().min(1).max(TEXT_BUDGET.basicTerm),
  meaning: z.string().trim().min(1).max(TEXT_BUDGET.basicMeaning),
  terms: z.array(z.object({
    term: z.string().trim().min(1).max(TEXT_BUDGET.basicTerm),
    meaning: z.string().trim().min(1).max(TEXT_BUDGET.basicMeaning),
  })).max(4),
  miniExample: z.object({
    before: z.string().trim().min(1).max(TEXT_BUDGET.basicExample),
    change: z.string().trim().min(1).max(TEXT_BUDGET.basicExample),
    after: z.string().trim().min(1).max(TEXT_BUDGET.basicExample),
  }),
  distinction: z.string().trim().min(1).max(TEXT_BUDGET.basicMeaning).optional(),
  visual: representationVisualSchema.optional(),
}).superRefine((basics, ctx) => {
  const terms = [basics.term, ...basics.terms.map(item => item.term)].map(term => term.toLowerCase());
  if (new Set(terms).size !== terms.length) ctx.addIssue({ code: 'custom', path: ['terms'], message: 'Define each term only once.' });
});

const perfCount = z.number().int().nonnegative().max(1e9);
const performanceSchema = z.object({ firstValidatedVisualMs: perfCount.optional(), elapsedMs: perfCount, calls: z.array(z.object({ phase: z.enum(['planning', 'drawing', 'repair', 'review']), model: z.string().max(120), elapsedMs: perfCount, ok: z.boolean(), usage: z.object({ inputTokens: perfCount, cachedInputTokens: perfCount, outputTokens: perfCount, reasoningTokens: perfCount, serviceTier: z.string().max(20).optional() }).optional(), estimatedUsd: z.number().nonnegative().max(1e4).optional(), error: z.string().max(48).optional() })).max(20), repairCalls: perfCount, inputTokens: perfCount, outputTokens: perfCount, estimatedUsd: z.number().nonnegative().max(1e4), costComplete: z.boolean(), pricingCheckedOn: z.iso.date() });

const cardObjectSchema = z.object({
  references: z.array(z.object({ title: z.string().trim().min(1).max(120), url: z.url().startsWith('https://').max(2048) })).min(1).max(8).optional(),
  reviewedOn: z.iso.date().optional(),
  basics: conceptBasicsSchema.optional(),
  exploration: explorationSchema.optional(),
  teachingPlan: z.strictObject({ interaction: z.enum(['continuous', 'discrete', 'calculated', 'decision', 'interface']).optional(), goal: z.string().min(1).max(180), learnerAction: z.string().min(1).max(180), evidence: z.string().min(1).max(180), transferQuestion: z.string().min(1).max(180) }).optional(),
  supportingViews: z.array(z.strictObject({ id: z.string().min(1).max(48), title: z.string().min(1).max(60), purpose: z.enum(['context', 'comparison', 'mechanism']), why: z.string().min(1).max(180), exploration: explorationSchema })).max(2).optional(),
  id: text, title: text, subtitle: z.string(),
  cardType: z.enum(['interactive', 'flow', 'stepper-pipeline', 'scenario-area', 'dynamic-slider-schedule']),
  flowConfig: flow.optional(), pipelineConfig: pipeline.optional(), sliderConfig: slider.optional(),
  switcherConfig: z.object({ switchLabel: text, activeScenarioId: text, scenarios: z.array(z.object({ id: text, label: text, metrics: z.array(metric).max(12), chartData: chart, insightHighlight: insight.optional() })).min(1).max(10) }).optional(),
  currentSliderValue: number.optional(), metrics: z.array(metric).optional(), chartData: chart.optional(),
  annotations: z.array(annotation).optional(), insightHighlight: insight.optional(),
  explanation: z.object({ learningGoal: text, takeaway: text, assumptions: z.array(text).max(6), example: optionalText }).optional(),
  generationInfo: z.object({ provider: z.enum(['gemini', 'openai', 'deepseek', 'openrouter', 'groq', 'opencode']).optional(), origin: z.enum(['ai', 'sample']), numbers: z.enum(['illustrative', 'user-provided']), model: optionalText, quality: qualityRecordSchema.optional(), performance: performanceSchema.optional() }).optional(),
  originalPrompt: optionalText, createdAt: number, updatedAt: number,
});

function validateCard(value: z.infer<typeof cardObjectSchema>, ctx: z.RefinementCtx) {
  const views = value.supportingViews || [];
  const interaction = value.teachingPlan?.interaction, kind = value.exploration?.model.kind;
  const supported = interaction === 'continuous' ? ['simulation', 'queue'] : interaction === 'decision' ? ['poker-decision'] : interaction === 'interface' ? ['interface', 'routing'] : interaction === 'discrete' ? ['illustration', 'states', 'events', 'scenarios'] : ['compound-interest', 'decay', 'proportional', 'ratio', 'representation', 'loan', 'inflation', 'budget', 'dice', 'simulation'];
  if (interaction && kind && !supported.includes(kind)) ctx.addIssue({ code: 'custom', path: ['teachingPlan', 'interaction'], message: 'The primary renderer must support the planned interaction. Continuous motion cannot be delivered as fixed illustration states.' });
  if (new Set(views.map(v => v.id)).size !== views.length) ctx.addIssue({ code: 'custom', path: ['supportingViews'], message: 'Supporting views need unique identities.' });
  const signatures = [value.exploration, ...views.map(v => v.exploration)].filter(Boolean).map(e => JSON.stringify(e!.model));
  if (new Set(signatures).size !== signatures.length) ctx.addIssue({ code: 'custom', path: ['supportingViews'], message: 'Supporting views must add a different representation or relationship.' });
  if (value.cardType === 'interactive') {
    if (!value.exploration) ctx.addIssue({ code: 'custom', path: ['exploration'], message: 'An interactive lesson needs an exploration.' });
  } else {
    const configKey = ({ flow: 'flowConfig', 'stepper-pipeline': 'pipelineConfig', 'scenario-area': 'switcherConfig', 'dynamic-slider-schedule': 'sliderConfig' } as const)[value.cardType];
    if (!value[configKey]) ctx.addIssue({ code: 'custom', path: [configKey], message: 'The selected visual needs its matching configuration.' });
  }
  const checkIds = (items: { id: string }[], path: string) => {
    if (new Set(items.map(n => n.id)).size !== items.length) ctx.addIssue({ code: 'custom', path: [path], message: 'IDs must be unique.' });
  };
  for (const [key, config] of [['flowConfig', value.flowConfig], ['pipelineConfig', value.pipelineConfig]] as const) {
    if (!config) continue;
    checkIds(config.nodes, key);
    const ids = new Set(config.nodes.map(n => n.id));
    const edges = 'edges' in config ? config.edges : config.connections || [];
    edges.forEach((edge, i) => {
      if (!ids.has(edge.from) || !ids.has(edge.to) || edge.from === edge.to) ctx.addIssue({ code: 'custom', path: [key, 'edges', i], message: 'Connection references an invalid node.' });
    });
    const steps = config.steps || [];
    if (new Set(steps.map(s => s.stepNumber)).size !== steps.length) ctx.addIssue({ code: 'custom', path: [key, 'steps'], message: 'Step numbers must be unique.' });
    steps.forEach((step, i) => {
      const active = [...('activeNodeIds' in step ? step.activeNodeIds || [] : []), ...('activeNodeId' in step && step.activeNodeId ? [step.activeNodeId] : [])];
      if (active.some(id => !ids.has(id))) ctx.addIssue({ code: 'custom', path: [key, 'steps', i], message: 'Step references a missing node.' });
    });
  }
  if (value.switcherConfig) {
    checkIds(value.switcherConfig.scenarios, 'switcherConfig');
    if (!value.switcherConfig.scenarios.some(s => s.id === value.switcherConfig!.activeScenarioId)) ctx.addIssue({ code: 'custom', path: ['switcherConfig', 'activeScenarioId'], message: 'Selected scenario is missing.' });
  }
}

const standaloneCardSchema = cardObjectSchema.superRefine(validateCard);
const sceneSchema = z.object({
  id: z.enum(LESSON_SCENE_IDS), title: z.string().trim().min(1).max(60),
  question: z.string().trim().min(1).max(240), focusNodeIds: z.array(text).max(7),
  content: standaloneCardSchema.optional(),
}).superRefine((scene, ctx) => {
  if (scene.id === 'overview' && scene.content) ctx.addIssue({ code: 'custom', message: 'The overview is stored on the document, not duplicated in a scene.' });
  if (scene.content) {
    try { validateGeneratedInfographic(scene.content); }
    catch { ctx.addIssue({ code: 'custom', path: ['content'], message: 'A saved view must contain a complete visual within the display budgets.' }); }
  }
});
export const lessonPlanSchema = z.object({
  mechanismQuestion: z.string().trim().min(1).max(240),
  exampleQuestion: z.string().trim().min(1).max(240),
  exceptionsQuestion: z.string().trim().min(1).max(240),
});
export const infographicSchema = cardObjectSchema.extend({
  lesson: z.object({ version: z.literal(1), audience: z.enum(['beginner', 'intermediate', 'advanced']), scenes: z.array(sceneSchema).length(4) }).optional(),
}).superRefine((value, ctx) => {
  validateCard(value, ctx);
  if (!value.lesson) return;
  if (value.lesson.scenes.map(scene => scene.id).join(',') !== LESSON_SCENE_IDS.join(',')) ctx.addIssue({ code: 'custom', path: ['lesson', 'scenes'], message: 'A lesson needs the four views in order.' });
  const nodeIds = new Set((value.flowConfig?.nodes || value.pipelineConfig?.nodes || []).map(node => node.id));
  value.lesson.scenes.forEach((scene, index) => {
    if (scene.focusNodeIds.some(id => !nodeIds.has(id))) ctx.addIssue({ code: 'custom', path: ['lesson', 'scenes', index, 'focusNodeIds'], message: 'View references a missing overview concept.' });
    if (scene.content?.id === value.id) ctx.addIssue({ code: 'custom', path: ['lesson', 'scenes', index, 'content'], message: 'A deeper view needs its own identity.' });
  });
});

export function parseInfographic(value: unknown): MinimalInfographicData {
  return infographicSchema.parse(value) as MinimalInfographicData;
}

/** Generated cards have tighter display budgets than legacy samples/saved content. */
export function validateGeneratedInfographic(value: unknown): MinimalInfographicData {
  const data = parseInfographic(value);
  const check = (value: string | undefined, max: number, field: string) => {
    if (value && value.length > max) throw new Error(`${field} exceeds ${max} characters`);
  };
  check(data.title, TEXT_BUDGET.title, 'Title');
  check(data.subtitle, TEXT_BUDGET.subtitle, 'Subtitle');
  const config = data.cardType === 'flow' ? data.flowConfig : data.cardType === 'stepper-pipeline' ? data.pipelineConfig : undefined;
  if (config) {
    if (config.nodes.length > TEXT_BUDGET.maxNodes || !config.steps?.length || config.steps.length > TEXT_BUDGET.maxSteps) throw new Error('Generated flows need 1–7 nodes and guided steps.');
    config.nodes.forEach(n => {
      check('group' in n ? n.group : undefined, TEXT_BUDGET.nodeMetric, 'Node group');
      check(n.label, TEXT_BUDGET.nodeLabel, 'Node label');
      check('shortNote' in n ? n.shortNote : undefined, TEXT_BUDGET.nodeSubLabel, 'Node note');
      check('subLabel' in n ? n.subLabel : undefined, TEXT_BUDGET.nodeSubLabel, 'Node subtitle');
      check('metric' in n ? n.metric : undefined, TEXT_BUDGET.nodeMetric, 'Node metric');
      if ('technicalSpecs' in n && n.technicalSpecs && n.technicalSpecs.length > TEXT_BUDGET.maxChipsPerNode) throw new Error('Too many node details.');
    });
    const edges = 'edges' in config ? config.edges : config.connections || [];
    if (config.nodes.length > 1 && !edges.length) throw new Error('A generated flow needs explicit connections.');
    const connected = new Set([config.nodes[0].id]);
    for (let pass = 0; pass < config.nodes.length; pass++) edges.forEach(e => {
      if (connected.has(e.from) || connected.has(e.to)) { connected.add(e.from); connected.add(e.to); }
    });
    if (connected.size !== config.nodes.length) throw new Error('Generated flows must not contain isolated nodes.');
    edges.forEach(e => {
      const label = 'verb' in e ? e.verb : e.label;
      if (!label?.trim()) throw new Error('Generated connections need an action label.');
      check(label, TEXT_BUDGET.edgeLabel, 'Connection label');
    });
    const stepNumbers = new Set(config.steps.map(s => s.stepNumber));
    if ('connections' in config) config.nodes.forEach(n => {
      if ('activeInSteps' in n && n.activeInSteps.some(step => !stepNumbers.has(step))) throw new Error('Node references a missing step.');
    });
    config.steps.forEach(s => {
      const highlighted = 'activeNodeIds' in s && s.activeNodeIds?.length || 'activeNodeId' in s && s.activeNodeId || config.nodes.some(n => 'activeInSteps' in n && n.activeInSteps.includes(s.stepNumber));
      if (!highlighted) throw new Error('Each guided step must highlight a node.');
      check(s.shortName, TEXT_BUDGET.stepShortName, 'Step name');
      check(s.description, TEXT_BUDGET.stepDescription, 'Step description');
      check(s.why, TEXT_BUDGET.whyText, 'Step reason');
      check(s.watchOut, TEXT_BUDGET.whyText, 'Step exception');
      if (!s.why.trim()) throw new Error('Each step must explain why it matters.');
    });
  }
  return data;
}
