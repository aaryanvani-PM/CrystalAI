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
  return { version: 1, objective: exploration.question, representation: exploration.model.kind, ...toolkit[exploration.model.kind] };
}
export function withVisualizationPlan(exploration: InteractiveExploration): InteractiveExploration {
  // Derive capabilities from trusted toolkit metadata, never from model-written code.
  return { ...exploration, plan: planVisualization(exploration) };
}
export function planningInstruction(topic: string) {
  const required = /compound interest|compounding interest|interest[- ]on[- ]interest/i.test(topic) ? 'compound-interest'
    : /\bpoker\b|\bpot odds\b/i.test(topic) ? 'poker-decision'
    : /delimitation|redistricting|constituency boundar/i.test(topic) ? 'representation' : undefined;
  return `CONCEPT PLANNING: Identify the learning objective, relationship, controllable inputs and visible observations before choosing model parameters. ${required ? `This topic requires the ${required} model.` : 'For throughput, resource contention or backlogs use queue; for system architecture compose stable objects and changing connections with states. Choose the supported representation that faithfully shows the relationship; use schematic states when no supported calculation fits.'} The server attaches a versioned visualization plan from the chosen toolkit capabilities after validation. Never invent execution logic or formulas.`;
}
