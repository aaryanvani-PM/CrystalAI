import { simulationFrame } from './simulation';
import type { InteractiveExploration } from '../types/infographic';

type Kind = InteractiveExploration['model']['kind'];
export interface VisualizationPlan {
  version: 1;
  objective: string;
  representation: Kind;
  relationship: string;
  controls: string[];
  observations: string[];
  evaluation: 'calculated' | 'schematic';
}

/** An auditable teaching contract shared by generation and the component renderer.
 * No expressions, component names, event handlers or executable code cross this boundary.
 */
const toolkit: Record<Kind, Omit<VisualizationPlan, 'version' | 'objective' | 'representation'>> = {
  routing: {relationship:'Dispatch new work among available backends, preserving queued, completed and rejected counts.',controls:['Send request','Complete work','Backend availability','Dispatch strategy','Reset'],observations:['Selected backend','Queues','Failures','Conserved total'],evaluation:'calculated'},
  simulation: { relationship: 'Linked geometry and readouts follow an authored mathematical relationship; domain claims still need review.', controls: ['Adjust inputs', 'Scrub timeline', 'Play or pause', 'Playback speed', 'Predict and test', 'Reset'], observations: ['Continuous motion', 'Shared relationships', 'Stage changes', 'Linked readouts'], evaluation: 'schematic' },
  illustration: { relationship: 'Compare illustrated conditions, predict a change and inspect the visible evidence.', controls: ['Condition selection', 'Compare conditions', 'Prediction and reflection', 'Play or pause steps', 'Reset'], observations: ['Spatial relationships', 'Visible changes', 'Before and after'], evaluation: 'schematic' },
  interface: { relationship: 'Interact with actual text, documents, requests or cached content.', controls: ['Inputs', 'Actions', 'Reset'], observations: ['Working interface', 'Local results'], evaluation: 'schematic' },
  loan: { relationship: 'Interest rate and duration change payments and remaining principal.', controls: ['Principal', 'Rate', 'Years', 'Inspect month'], observations: ['Payment', 'Balance', 'Interest'], evaluation: 'calculated' },
  inflation: { relationship: 'A fixed budget buys less of a basket whose price compounds.', controls: ['Budget', 'Rate', 'Years'], observations: ['Basket cost', 'Purchasing power'], evaluation: 'calculated' },
  budget: { relationship: 'Category expenses change remaining income and any shortfall.', controls: ['Income', 'Expenses'], observations: ['Category shares', 'Remaining money'], evaluation: 'calculated' },
  dice: { relationship: 'Observed frequencies vary around a known theoretical probability.', controls: ['Event', 'Roll', 'Reset'], observations: ['Die faces', 'Frequency chart', 'Theoretical chance'], evaluation: 'calculated' },
  queue: { relationship: 'Arrivals and service capacity change waiting work and buffer overflow.', controls: ['Arrivals per tick', 'Workers', 'Service per worker', 'Buffer capacity', 'Step', 'Run or pause', 'Reset'], observations: ['Request flow', 'Queue size', 'Throughput', 'Rejected work', 'Conserved total'], evaluation: 'calculated' },
  'compound-interest': { relationship: 'Interest on past interest changes the gap between two growth curves.', controls: ['Starting amount', 'Annual interest rate', 'Years invested', 'Inspect year'], observations: ['Balance', 'Interest earned', 'Interest on prior interest'], evaluation: 'calculated' },
  'poker-decision': { relationship: 'Bet sizes change the pot and the price of calling; estimated win probability changes expected value.', controls: ['Bet size', 'Advance decision', 'Estimated win probability', 'Undo', 'Replay'], observations: ['Community cards', 'Pot and stacks', 'Required equity', 'Expected value'], evaluation: 'calculated' },
  decay: { relationship: 'The same fraction disappears during each equal half-life interval.', controls: ['Starting amount', 'Half-life', 'Elapsed time'], observations: ['Decay curve', 'Remaining amount'], evaluation: 'calculated' },
  proportional: { relationship: 'Output changes in direct proportion to input under a constant coefficient.', controls: ['Input', 'Coefficient'], observations: ['Line slope', 'Output'], evaluation: 'calculated' },
  ratio: { relationship: 'Changing a part or its whole changes the filled share.', controls: ['Part', 'Whole'], observations: ['Share bar', 'Percentage', 'Remainder'], evaluation: 'calculated' },
  events: { relationship: 'Changing individual events changes their count and proportion.', controls: ['Event status'], observations: ['Timeline', 'Positive count', 'Share'], evaluation: 'calculated' },
  representation: { relationship: 'Moving a boundary changes people per seat while preserving population.', controls: ['Boundary position'], observations: ['District populations', 'Representation per person'], evaluation: 'calculated' },
  states: { relationship: 'Stable objects and connections change across conditions or time.', controls: ['State selection'], observations: ['Object states', 'Counts', 'Active connections'], evaluation: 'schematic' },
  scenarios: { relationship: 'Compare saved illustrative conditions.', controls: ['Scenario selection'], observations: ['Saved explanation'], evaluation: 'schematic' },
};
export function planVisualization(exploration: InteractiveExploration): VisualizationPlan {
  const plan = { version: 1 as const, objective: exploration.question, representation: exploration.model.kind, ...toolkit[exploration.model.kind] };
  if(exploration.model.kind==='simulation')return {...plan,controls:['Adjust inputs',...(exploration.model.playback===false?[]:['Play or pause','Playback speed']),'Predict and test','Reset'],observations:['Linked geometry',...(exploration.model.readouts.length?['Computed readouts']:[]),...(exploration.model.plot?['Linked plot']:[])]};
  return exploration.model.kind === 'illustration' && exploration.model.parts?.length ? { ...plan, controls: [...plan.controls, 'Part inspection'] } : plan;
}
export function withVisualizationPlan(exploration: InteractiveExploration): InteractiveExploration {
  // Derive capabilities from trusted toolkit metadata, never from model-written code.
  const normalized = exploration.model.kind === 'simulation' ? { ...exploration, model: { ...exploration.model, marks: simulationFrame(exploration.model).marks } } : exploration;
  return { ...normalized, plan: planVisualization(normalized) };
}
export function planningInstruction(topic: string) {
  const required = /compound interest|compounding interest|interest[- ]on[- ]interest/i.test(topic) ? 'compound-interest'
    : /\bpoker\b|\bpot odds\b/i.test(topic) ? 'poker-decision'
    : /delimitation|redistricting|constituency boundar/i.test(topic) ? 'representation' : undefined;
  return `CONCEPT PLANNING: Identify the learning objective, relationship, controllable inputs and visible observations before choosing model parameters. ${required ? `This topic requires the ${required} model.` : 'For continuous mechanisms or mathematical relationships use simulation with linked values and geometry; for throughput, resource contention or backlogs use queue; use working interfaces for software experiences and concept-specific illustration geometry for physical or spatial mechanisms. For choices and trade-offs, draw the resource and competing uses directly. Use schematic states only when actor connections are themselves the subject. Prefer loan, inflation, budget and dice for their supported mathematics.'} The server attaches a versioned visualization plan from the chosen toolkit capabilities after validation. Choose the learner action and observable evidence; complementary supporting views may cover missing context or contrasts. Use only the supported declarative relationships, never executable code.`;
}

/** User instructions come from controls that actually exist, not model-promised gestures. */
export function actualLearnerAction(exploration?: InteractiveExploration): string | undefined {
  if (exploration?.model.kind === 'simulation') return 'Adjust the sliders, then play, pause, or scrub through the process. Predict a change and test it below.';
  if (exploration?.model.kind === 'illustration') return 'Choose a condition, inspect the parts, and compare what changes. Make a prediction before testing another condition.';
  return undefined;
}
