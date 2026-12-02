import { Type, type Schema } from '@google/genai';
const string = (description = ''): Schema => ({ type: Type.STRING, description });
const number = (description: string): Schema => ({ type: Type.NUMBER, description });
const object = (properties: Record<string, Schema>, required = Object.keys(properties)): Schema => ({ type: Type.OBJECT, properties, required });
const kind = (value: string): Schema => ({ type: Type.STRING, enum: [value] });
export const EXPLORATION_RESPONSE_SCHEMA: Schema = object({
  title: string('Specific experiment title <=72 chars'), question: string('What changing the input lets the reader understand; <=180 chars'),
  assumptions: { type: Type.ARRAY, minItems: '1', maxItems: '4', items: string('Model-specific assumption <=180 chars') },
  model: { anyOf: [
    object({ kind: kind('compound-interest'), principal: number('0..10000000'), annualRate: number('0..30, percentage per year'), years: { type: Type.INTEGER, description: '1..60' }, currency: { type: Type.STRING, enum: ['USD', 'INR', 'EUR', 'GBP'] } }),
    object({ kind: kind('decay'), initial: number('0..1000000'), halfLife: number('0.1..100'), duration: number('1..200'), amountLabel: string('<=48 chars'), amountUnit: string('<=20 chars'), timeUnit: string('<=16 chars') }),
    object({ kind: kind('proportional'), input: number('0..maxInput'), maxInput: number('1..1000'), coefficient: number('0..1000'), inputLabel: string('<=48 chars'), inputUnit: string('<=20 chars'), coefficientLabel: string('<=48 chars'), coefficientUnit: string('<=20 chars'), outputLabel: string('<=48 chars'), outputUnit: string('<=20 chars') }),
    object({ kind: kind('representation'), districts: { type: Type.ARRAY, minItems: '2', maxItems: '2', items: object({ name: string('Distinct name <=24 chars'), population: { type: Type.INTEGER, description: 'Positive, <=1 billion; the two populations sum to an even total' } }) } }),
    object({ kind: kind('scenarios'), choiceLabel: string('<=48 chars'), options: { type: Type.ARRAY, minItems: '2', maxItems: '4', items: object({ id: string('Unique, <=48 chars'), label: string('<=32 chars'), condition: string('<=180 chars'), mechanism: string('<=180 chars'), outcome: string('<=180 chars'), signal: { type: Type.STRING, enum: ['growth', 'blocked', 'steady', 'decline', 'change'] } }) } }),
  ] },
});
