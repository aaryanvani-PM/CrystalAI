import { VISUAL_OBJECTS, OBJECT_PORTS } from '../types/visualObjects.ts';
import { BINDABLE_PROPERTIES, SIMULATION_OPERATIONS } from '../types/simulation.ts';
import { Type, type Schema } from '@google/genai';
import { SCENE_ICONS } from '../types/infographic.ts';
const string = (description = ''): Schema => {
  const limit = description.match(/<=\s*(\d+)/);
  return { type: Type.STRING, description, ...(limit ? { maxLength: limit[1] } : {}) };
};
const number = (description: string): Schema => ({ type: Type.NUMBER, description });
const object = (properties: Record<string, Schema>, required = Object.keys(properties)): Schema => ({ type: Type.OBJECT, properties, required });
const kind = (value: string): Schema => ({ type: Type.STRING, enum: [value] });
const currency: Schema = { type: Type.STRING, enum: ['USD', 'INR', 'EUR', 'GBP'] };
const paint = { fill: string('Hex color or none'), stroke: string('Hex color or none'), strokeWidth: number('0..20'), opacity: number('0..1') };
const vector = (type: string, geometry: Record<string, Schema>, optional: Record<string, Schema> = {}) =>
  object({ id: string('Stable mark ID'), type: kind(type), ...geometry, ...optional, ...paint }, ['id', 'type', ...Object.keys(geometry)]);
// Discriminated shapes avoid dozens of irrelevant null attributes in strict output.
const mark: Schema = { anyOf: [
  vector('rect', { x: number('Coordinate'), y: number('Coordinate'), width: number('Size'), height: number('Size') }, { rx: number('Radius') }),
  vector('circle', { cx: number('Center'), cy: number('Center'), r: number('Radius') }),
  vector('ellipse', { cx: number('Center'), cy: number('Center'), rx: number('Radius'), ry: number('Radius') }),
  vector('line', { x: number('Start'), y: number('Start'), x2: number('End'), y2: number('End') }, { arrow: { type: Type.STRING, enum: ['none', 'end', 'both'] } }),
  vector('path', { d: string('SVG geometry commands only; no markup') }),
  vector('text', { x: number('Coordinate'), y: number('Coordinate'), text: string('Text <=120 chars') }, { fontSize: number('8..72'), anchor: { type: Type.STRING, enum: ['start', 'middle', 'end'] }, targetId: string('Existing object or connector ID to label; use x=0,y=0 when attached'), targetPort: { type: Type.STRING, enum: [...OBJECT_PORTS] }, labelSide: { type: Type.STRING, enum: ['top', 'right', 'bottom', 'left'] } }),
  object({ id: string('Stable object ID <=48'), type: kind('object'), object: { type: Type.STRING, enum: [...VISUAL_OBJECTS] }, x: number('Left'), y: number('Top'), width: number('Positive width'), height: number('Positive height'), rotation: number('Whole-object rotation in degrees; default0'), flipX: { type: Type.BOOLEAN, description: 'Mirror the object horizontally before rotating it; default false' }, phase: number('Rotary or slider-crank phase in degrees; default0'), opacity: number('0..1'), fill: string('Optional hex accent color') }, ['id', 'type', 'object', 'x', 'y', 'width', 'height']),
  object({ id: string('Stable connector ID <=48'), type: kind('connector'), fromId: string('Existing non-text object ID'), toId: string('Different existing non-text object ID'), fromPort: { type: Type.STRING, enum: [...OBJECT_PORTS] }, toPort: { type: Type.STRING, enum: [...OBJECT_PORTS] }, arrow: { type: Type.STRING, enum: ['none', 'end', 'both'] }, route: { type: Type.STRING, enum: ['straight', 'elbow'] }, stroke: string('Hex color'), strokeWidth: number('0..20'), opacity: number('0..1') }, ['id', 'type', 'fromId', 'toId']),
] };
export const EXPLORATION_RESPONSE_SCHEMA: Schema = object({
  title: string('Specific experiment title <=72 chars'), question: string('What changing the input lets the reader understand; <=180 chars'),
  assumptions: { type: Type.ARRAY, minItems: '1', maxItems: '4', items: string('Model-specific assumption <=180 chars') },
  example: object({ title: string('One concrete illustrative case, <=48 chars'), context: string('One short setup using the same actors and starting values as model, <=160 chars. Never a separate visual.') }),
  model: { anyOf: [
    object({ kind: kind('simulation'), width: number('200..1200'), height: number('160..1000'),
      inputs: { type: Type.ARRAY, minItems: '1', maxItems: '3', items: object({ id: string('Identifier <=48'), label: string('<=48 chars'), min: number('Range minimum'), max: number('Greater than min'), step: number('Positive; no greater than range'), value: number('Within range'), unit: string('<=20 chars') }) },
      values: { type: Type.ARRAY, maxItems: '48', items: object({ id: string('Unique identifier <=48'), op: { type: Type.STRING, enum: [...SIMULATION_OPERATIONS] }, args: { type: Type.ARRAY, minItems: '1', maxItems: '3', items: { anyOf: [number('Finite constant -1e6..1e6'), string('Earlier input/value identifier, not an expression')] } } }) },
      constraints: { type: Type.ARRAY, maxItems: '8', items: object({ kind: { type: Type.STRING, enum: ['distance', 'sum', 'equal'] }, args: { type: Type.ARRAY, minItems: '2', maxItems: '4', items: { anyOf: [number('Finite constant'), string('Existing input/value identifier')] } }, expected: number('Expected distance, sum or difference'), tolerance: number('0.000001..1; use 0.01 for rigid geometry') }) },
      marks: { type: Type.ARRAY, minItems: '3', maxItems: '64', items: mark },
      bindings: { type: Type.ARRAY, minItems: '1', maxItems: '96', items: object({ markId: string('Existing mark ID'), property: { type: Type.STRING, enum: [...BINDABLE_PROPERTIES] }, value: string('Input/value identifier') }) },
      timeline: object({ inputId: string('Existing input ID'), duration: number('2..60 demonstration seconds per pass'), loop: { type: Type.BOOLEAN } }),
      stages: { type: Type.ARRAY, minItems: '2', maxItems: '8', items: object({ label: string('<=32 chars'), start: number('Inclusive'), end: number('Exclusive except final endpoint'), caption: string('Explain visible mechanism <=180 chars') }) },
      readouts: { type: Type.ARRAY, maxItems: '4', items: object({ label: string('<=48 chars'), value: string('Existing input/value identifier'), unit: string('<=20 chars') }) },
      plot: object({ inputId: string('Existing input ID'), value: string('Existing value ID'), label: string('<=48 chars'), unit: string('<=20 chars') }),
      challenge: object({ prompt: string('Prediction about a visible change <=180 chars'), inputId: string('Existing input ID'), target: number('Different from default; inside allowed range'), reflection: string('Ask for visual evidence <=180 chars'), transfer: string('New situation using same relationship <=180 chars') }),
    }, ['kind', 'width', 'height', 'inputs', 'values', 'constraints', 'marks', 'bindings', 'timeline', 'stages', 'readouts', 'challenge']),
    object({ kind:kind('illustration'),width:number('200..1200'),height:number('160..1000'),controlLabel:string('<=48 chars'),states:{type:Type.ARRAY,minItems:'2',maxItems:'6',items:object({id:string(),label:string('<=32 chars'),caption:string('<=180 chars'),marks:{type:Type.ARRAY,minItems:'3',maxItems:'100',items:mark}})},
      parts: { type: Type.ARRAY, minItems: '2', maxItems: '8', items: object({ id: string('Unique part ID <=48'), label: string('Part name <=40'), explanation: string('Explain this part’s causal role in plain language <=240'), markIds: { type: Type.ARRAY, minItems: '1', maxItems: '24', items: string('Existing SVG mark ID <=48') } }) },
      practice: object({ prompt: string('Ask for a specific prediction about a visible change <=180'), targetStateId: string('Existing state ID other than the first state <=48'), reflection: string('Ask learner to explain evidence and mechanism after testing <=180'), transfer: string('Ask learner to apply the same mechanism to a new situation <=180') }),
    }),
    object({ kind:kind('interface'),lab:{type:Type.STRING,enum:['tokens','retrieval','api','cache']},endpoint:string('Optional local /path only'),inputLabel:string('Optional input label'),parameter:string('Optional query parameter identifier'),examples:{type:Type.ARRAY,minItems:'2',maxItems:'6',items:object({title:string('<=48 chars'),input:string('<=400 chars'),output:string('<=1600 chars')})} },['kind','lab','examples']),
    object({ kind:kind('loan'),principal:number('1..10000000'),annualRate:number('0..30'),years:number('Integer 1..40'),currency }),
    object({ kind:kind('inflation'),budget:number('1..10000000'),annualRate:number('0..30'),years:number('Integer 1..40'),currency }),
    object({ kind:kind('budget'),income:number('1..10000000'),currency,expenses:{type:Type.ARRAY,minItems:'2',maxItems:'6',items:object({label:string('Unique <=24 chars'),amount:number('0..10000000')})} }),
    object({ kind:kind('dice'),seed:number('Positive integer 1..4294967295') }),
    object({kind:kind('routing'),sourceLabel:string('<=24 chars'),dispatcherLabel:string('<=24 chars'),unit:string('<=16 chars'),strategy:{type:Type.STRING,enum:['round-robin','least-queued']},backends:{type:Type.ARRAY,minItems:'2',maxItems:'4',items:object({id:string('Unique ID'),label:string('<=24 chars'),online:{type:Type.BOOLEAN}})}}),
    object({ kind: kind('queue'), sourceLabel: string('<=16 chars'), workerLabel: string('<=12 chars'), unit: string('<=16 chars'), arrivalsPerTick: number('Integer 0..1000'), servicePerWorker: number('Integer 1..1000'), workers: number('Integer 1..8'), bufferCapacity: number('Integer 0..10000') }),
    object({ kind: kind('poker-decision'), initialPot: number('Integer 1..100000'), startingStack: number('Integer 10..100000'), riverBet: number('Positive integer strictly less than startingStack'), winProbability: number('0..100 percent; estimate, never inferred equity') }),
    object({ kind: kind('ratio'), part: number('0..whole'), whole: number('1..maxWhole'), maxWhole: number('whole..10000000'), partLabel: string('Short label for the part <=48 chars'), wholeLabel: string('Short label for the total <=48 chars'), remainderLabel: string('Short label for unused/remainder <=48 chars'), unit: string('<=20 chars') }),
    object({ kind: kind('events'), itemLabel: string('Timeline title <=48 chars'), positiveLabel: string('Positive status <=24 chars'), negativeLabel: string('Other status <=24 chars'), events: { type: Type.ARRAY, minItems: '4', maxItems: '36', items: object({ label: string('Short period or item label <=16 chars'), positive: { type: Type.BOOLEAN } }) } }),
    object({ kind: kind('states'), mode: { type: Type.STRING, enum: ['sequence', 'comparison'] }, controlLabel: string('<=48 chars'),
      objects: { type: Type.ARRAY, minItems: '2', maxItems: '6', items: object({ id: string('Unique stable ID'), label: string('<=24 chars'), icon: { type: Type.STRING, enum: [...SCENE_ICONS] } }) },
      states: { type: Type.ARRAY, minItems: '2', maxItems: '5', items: object({ id: string('Unique ID'), label: string('<=32 chars'), caption: string('One short observation <=110 chars'),
        objects: { type: Type.ARRAY, minItems: '2', maxItems: '6', items: object({ id: string('One entry for EVERY shared object ID in every state'), status: { type: Type.STRING, enum: ['active', 'inactive', 'blocked', 'changed'] }, count: { type: Type.INTEGER, description: '0..1000 schematic items; above 8 shown as one symbol with an explicit multiplier, never an invented measurement' }, note: string('Short annotation <=48 chars; may be empty') }) },
        connections: { type: Type.ARRAY, maxItems: '8', items: object({ from: string('Object ID'), to: string('Different object ID'), label: string('Short action <=20 chars'), active: { type: Type.BOOLEAN } }) },
      }) },
    }),
    object({ kind: kind('compound-interest'), principal: number('0..10000000'), annualRate: number('0..30, percentage per year'), years: { type: Type.INTEGER, description: '1..60' }, currency: { type: Type.STRING, enum: ['USD', 'INR', 'EUR', 'GBP'] } }),
    object({ kind: kind('decay'), initial: number('0..1000000'), halfLife: number('0.1..100'), duration: number('1..200'), amountLabel: string('<=48 chars'), amountUnit: string('<=20 chars'), timeUnit: string('<=16 chars') }),
    object({ kind: kind('proportional'), input: number('0..maxInput'), maxInput: number('1..1000'), coefficient: number('0..1000'), inputLabel: string('<=48 chars'), inputUnit: string('<=20 chars'), coefficientLabel: string('<=48 chars'), coefficientUnit: string('<=20 chars'), outputLabel: string('<=48 chars'), outputUnit: string('<=20 chars') }),
    object({ kind: kind('representation'), districts: { type: Type.ARRAY, minItems: '2', maxItems: '2', items: object({ name: string('Distinct name <=24 chars'), population: { type: Type.INTEGER, description: 'Positive, <=1 billion; the two populations sum to an even total' } }) } }),
  ] },
});
