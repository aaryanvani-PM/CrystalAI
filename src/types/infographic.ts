/**
 * Hard text and structural budget enforced across types, Gemini responseSchema,
 * server validation/repair, and UI rendering (never truncated with "…").
 */
export const TEXT_BUDGET = {
  basicTerm: 48,
  basicMeaning: 240,
  basicExample: 180,
  title: 60,
  subtitle: 90,
  nodeLabel: 24,
  nodeSubLabel: 32,
  nodeMetric: 18,
  edgeLabel: 16,
  stepShortName: 14,
  stepDescription: 280,
  whyText: 240,
  maxNodes: 7,
  maxSteps: 7,
  maxChipsPerNode: 3,
} as const;

export type InfographicCardType =
  | 'interactive'
  | 'flow'
  | 'stepper-pipeline'
  | 'scenario-area'
  | 'dynamic-slider-schedule'
  | 'combo-chart'
  | 'area-chart'
  | 'funnel';

export type FlowLayoutType =
  | 'linear'
  | 'cycle'
  | 'branch'
  | 'hierarchy'
  | 'cause-effect'
  | 'timeline';

export interface FlowNode {
  id: string;
  /** Primary node label (≤ 24 chars). */
  label: string;
  /** Lucide icon name (e.g. "Sun", "Droplets", "DollarSign", "GitBranch", "Clock"). */
  icon: string;
  /** Optional concise short note / metric / sub-detail (≤ 32 chars). */
  shortNote?: string;
  /** Optional group, phase, date, or branch tag (e.g. "Cause", "Q1 2026", "Yes", ≤ 18 chars). */
  group?: string;
}

export interface FlowEdge {
  from: string;
  to: string;
  /** Active verb-led edge label (≤ 16 chars, e.g. "heats water", "cuts payment"). */
  verb: string;
}

export interface FlowStep {
  stepNumber: number;
  /** Short tab label for step switcher (required, ≤ 14 chars). */
  shortName: string;
  /** Concise one-sentence step explanation (≤ 280 chars). */
  description: string;
  /** Node IDs highlighted during this step. */
  activeNodeIds: string[];
  /** Why this step matters (always required, ≤ 100 chars). */
  why: string;
  /** Optional pitfall, edge case, or trade-off (≤ 100 chars; only rendered if present). */
  watchOut?: string;
}

export interface FlowConfig {
  layout: FlowLayoutType;
  nodes: FlowNode[];
  edges: FlowEdge[];
  steps?: FlowStep[];
}

export type AnnotationType =
  | 'anomaly'
  | 'peak'
  | 'trough'
  | 'crossover'
  | 'inflection'
  | 'equilibrium'
  | 'milestone'
  | 'optimal'
  | 'warning';

export interface ChartAnnotation {
  pointIndex: number;
  label: string; // ≤ 32 chars
  tag?: string; // e.g. "ANOMALY", "CROSSOVER", "PEAK SURGE", "EQUILIBRIUM"
  type?: AnnotationType;
  /** Why this point matters (≤ 240 chars). */
  explanation: string;
  seriesIndex?: number;
  metricDelta?: string; // e.g. "Fat 58% > Glycogen 42%", "+46 GWh surplus"
  accentColor?: string;
  badge?: string;
}

export interface MetricCardItem {
  id: string;
  label: string;
  value: string | number;
  note?: string;
  highlightColor?: string;
}

export interface ScenarioOption {
  id: string;
  label: string;
  metrics: MetricCardItem[];
  chartData: {
    unit?: string;
    xLabel?: string;
    yLabel?: string;
    labels: string[];
    series: Array<{
      name: string;
      color: string;
      data: number[];
      fillColor?: string;
    }>;
    annotations?: ChartAnnotation[];
  };
  insightHighlight?: {
    title: string;
    /** Concise "why" takeaway (≤ 240 chars). */
    text: string;
  };
}

export interface SliderScheduleConfig {
  label: string;
  min: number;
  max: number;
  step: number;
  defaultValue: number;
  unit: string;
  labels: string[]; // e.g. Mon, Tue, Wed, Thu, Fri, Sat, Sun
  liftingBase: number[]; // baseline numbers for primary bars
  primaryBase?: number[];
  accentBase?: number[];
  metricFormulas?: {
    cnsBase?: number;
    fatOxBase?: number;
    kpi1Base?: number;
    kpi2Base?: number;
  };
  seriesNames?: {
    primaryBar: string;
    primaryColor?: string;
    accentBar: string;
    accentColor?: string;
    lineCurve: string;
    lineColor?: string;
    unit?: string;
  };
  kpiLabels?: {
    kpi1Label: string;
    kpi1Unit?: string;
    kpi1Subtext?: string;
    kpi2Label: string;
    kpi2Unit?: string;
    kpi2Subtext?: string;
    kpi3Label: string;
    kpi3Subtext?: string;
    balanceThresholds?: {
      low: string;
      mid: string;
      high: string;
    };
  };
  annotations?: ChartAnnotation[];
}

export interface PipelineConnection {
  from: string;
  to: string;
  /** Verb-led arrow label (≤ 16 chars, e.g. "sends location", "converts sugar"). */
  label?: string;
  protocol?: string;
  throughput?: string;
  style?: 'solid' | 'dashed';
}

export interface PipelineNode {
  id: string;
  /** Primary node label (≤ 24 chars). */
  label: string;
  /** Secondary node sub-label (≤ 32 chars). */
  subLabel: string;
  tag?: string;
  /** Concise node metric (≤ 18 chars). */
  metric?: string;
  tier?: 'client' | 'gateway' | 'compute' | 'cache' | 'storage' | 'event' | string;
  icon?: string;
  activeInSteps: number[];
  x?: number;
  y?: number;
  /** Up to 3 short chips per node (max 3 items). */
  technicalSpecs?: string[];
}

export interface PipelineStep {
  stepNumber: number;
  /** Short tab label for step switcher (required, ≤ 14 chars). */
  shortName: string;
  /** Step heading (≤ 60 chars). */
  stepTitle: string;
  tag: string;
  /** Concise one-sentence step description (≤ 280 chars). */
  description: string;
  activeNodeId?: string;
  activeNodeIds?: string[];
  latency?: string;
  /** Generic explanation of why this step matters (always required, ≤ 100 chars). */
  why: string;
  /** Optional trade-off, pitfall, or edge case (≤ 100 chars; only rendered if present). */
  watchOut?: string;
  /** @deprecated Legacy alias kept only for previously saved projects. */
  architecturalRationale?: string;
  /** @deprecated Legacy alias kept only for previously saved projects. */
  failureMode?: string;
}

export interface MinimalInfographicData {
  /** Public concept references for reviewed examples; no search-volume ranking is implied. */
  references?: Array<{ title: string; url: string }>;
  reviewedOn?: string;
  id: string;
  /** Infographic headline (≤ 60 chars). */
  title: string;
  /** Infographic subtitle (≤ 90 chars). */
  subtitle: string;
  cardType: InfographicCardType;

  // 1. Scenario Switcher (e.g. Elliptical After Lift vs Before Lift)
  switcherConfig?: {
    switchLabel: string;
    activeScenarioId: string;
    scenarios: ScenarioOption[];
  };

  // 2. Dynamic Slider Schedule (e.g. Zone 2 Cardio Days or Grid Battery Capacity)
  sliderConfig?: SliderScheduleConfig;
  currentSliderValue?: number;

  // 3. Generic Visual Flow (default for general concepts; auto-layout by concept shape)
  flowConfig?: FlowConfig;

  // 4. Pipeline Stepper / Software Architecture Flow (max 7 nodes, max 7 steps)
  pipelineConfig?: {
    nodes: PipelineNode[];
    steps: PipelineStep[];
    connections?: PipelineConnection[];
    currentStep?: number;
    architectureTierLabels?: string[];
  };

  // Static / Fallback Chart & Metrics
  metrics?: MetricCardItem[];
  chartData?: {
    unit?: string;
    xLabel?: string;
    yLabel?: string;
    labels: string[];
    series: Array<{
      name: string;
      color: string;
      data: number[];
      type?: 'bar' | 'line' | 'area';
    }>;
    annotations?: ChartAnnotation[];
  };

  annotations?: ChartAnnotation[];

  // Bottom Insight Banner
  insightHighlight?: {
    title: string;
    /** Concise "why" takeaway (≤ 240 chars). */
    text: string;
  };

  basics?: ConceptBasics;
  exploration?: InteractiveExploration;
  explanation?: {
    learningGoal: string;
    takeaway: string;
    assumptions: string[];
    example?: string;
  };
  generationInfo?: {
    origin: 'ai' | 'sample';
    provider?: 'gemini' | 'openai' | 'deepseek' | 'openrouter' | 'groq' | 'opencode';
    numbers: 'illustrative' | 'user-provided';
    model?: string;
    performance?: import('../server/generationMetrics').GenerationMetrics;
    quality?: import('../utils/lessonReview').QualityRecord;
  };
  teachingPlan?: { interaction?: 'continuous' | 'discrete' | 'calculated' | 'decision' | 'interface'; goal: string; learnerAction: string; evidence: string; transferQuestion: string };
  supportingViews?: Array<{ id: string; title: string; purpose: 'context' | 'comparison' | 'mechanism'; why: string; exploration: InteractiveExploration }>;
  lesson?: VisualLesson;
  originalPrompt?: string;
  createdAt: number;
  updatedAt: number;
}

export interface CloudProject {
  id: string;
  name: string;
  updatedAt: number;
  data: MinimalInfographicData;
}


export const LESSON_SCENE_IDS = ['overview', 'mechanism', 'example', 'exceptions'] as const;
export type LessonSceneId = typeof LESSON_SCENE_IDS[number];
export type ReaderLevel = 'beginner' | 'intermediate' | 'advanced';
/** Prerequisites come before the mechanism; the small example is illustrative. */
export interface ConceptBasics {
  term: string;
  meaning: string;
  terms: Array<{ term: string; meaning: string }>;
  miniExample: { before: string; change: string; after: string };
  distinction?: string;
  visual?: RepresentationVisual;
}
/** A hypothetical two-district illustration with one representative each. */
export interface RepresentationVisual {
  kind: 'representation';
  districts: [{ name: string; population: number }, { name: string; population: number }];
}
export interface CompoundInterestModel {
  kind: 'compound-interest'; principal: number; annualRate: number; years: number; currency: 'USD' | 'INR' | 'EUR' | 'GBP';
}
export interface DecayModel {
  kind: 'decay'; initial: number; halfLife: number; duration: number; amountLabel: string; amountUnit: string; timeUnit: string;
}
export interface ProportionalModel {
  kind: 'proportional'; input: number; maxInput: number; coefficient: number;
  inputLabel: string; inputUnit: string; coefficientLabel: string; coefficientUnit: string; outputLabel: string; outputUnit: string;
}
export interface ScenarioModel {
  kind: 'scenarios'; choiceLabel: string;
  options: Array<{ id: string; label: string; condition: string; mechanism: string; outcome: string; signal: 'growth' | 'blocked' | 'steady' | 'decline' | 'change' }>;
}
/** Exact part/whole arithmetic, without predicting a downstream score. */
export interface RatioModel {
  kind: 'ratio'; part: number; whole: number; maxWhole: number; discrete?: boolean;
  partLabel: string; wholeLabel: string; remainderLabel: string; unit: string;
}
/** Clickable illustrative observations, not a model of their downstream effects. */
export interface EventsModel {
  kind: 'events'; itemLabel: string; positiveLabel: string; negativeLabel: string;
  events: Array<{ label: string; positive: boolean }>;
}
export const SCENE_ICONS = ['person', 'money', 'document', 'building', 'sun', 'leaf', 'water', 'energy', 'particle', 'server', 'shield', 'clock', 'box', 'heart', 'globe', 'phone', 'smartphone', 'router', 'radio', 'wave', 'antenna', 'computer', 'chip', 'cloud', 'brain', 'beaker', 'molecule', 'atom', 'air', 'card', 'battery', 'car', 'factory', 'balance', 'book'] as const;
export interface StatesModel {
  kind: 'states'; mode: 'sequence' | 'comparison'; controlLabel: string;
  objects: Array<{ id: string; label: string; icon: string }>;
  states: Array<{ id: string; label: string; caption: string;
    objects: Array<{ id: string; status: 'active' | 'inactive' | 'blocked' | 'changed'; count: number; note: string }>;
    connections: Array<{ from: string; to: string; label: string; active: boolean }>;
  }>;
}
/** Reusable finite-buffer flow: servers/requests, counters/people, machines/jobs. */
export interface QueueModel {
  kind: 'queue'; sourceLabel: string; workerLabel: string; unit: string;
  arrivalsPerTick: number; servicePerWorker: number; workers: number; bufferCapacity: number;
}
export interface PokerDecisionModel {
  kind: 'poker-decision'; initialPot: number; startingStack: number; riverBet: number; winProbability: number;
}
export interface InteractiveExploration {
  interaction?: import('../utils/interactionContract').InteractionContract;
  plan?: import('../utils/visualizationPlan').VisualizationPlan;
  title: string; question: string; assumptions: string[];
  example?: { title: string; context: string };
  model: import('../utils/routing').RoutingModel | RepresentationVisual | CompoundInterestModel | DecayModel | ProportionalModel | ScenarioModel | RatioModel | EventsModel | StatesModel | PokerDecisionModel | QueueModel | import('./visualLab').VisualLabModel | import('./simulation').SimulationModel;
}
/** A scene is a complete visual, without nesting another lesson. */
export type LessonSceneContent = Omit<MinimalInfographicData, 'lesson'>;
export interface LessonScene {
  id: LessonSceneId;
  title: string;
  question: string;
  focusNodeIds: string[];
  content?: LessonSceneContent;
}
export interface VisualLesson {
  version: 1;
  audience: ReaderLevel;
  scenes: LessonScene[];
}
