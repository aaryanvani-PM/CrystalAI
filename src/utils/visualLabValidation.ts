import { VISUAL_OBJECTS, OBJECT_PORTS } from '../types/visualObjects';
import { validateVisualReferences } from './visualGeometry';
import { z } from 'zod';
const number = z.number().finite().min(-10000).max(10000);
const positive = z.number().finite().min(0).max(10000);
const color = z.string().regex(/^(?:#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})|none)$/);
export const vectorMarkSchema = z.strictObject({
  id: z.string().min(1).max(48), type: z.enum(['rect', 'circle', 'ellipse', 'line', 'path', 'text', 'object', 'connector', 'glyph']),
  x: number.optional(), y: number.optional(), width: positive.optional(), height: positive.optional(), rx: positive.optional(),
  cx: number.optional(), cy: number.optional(), r: positive.optional(), ry: positive.optional(), x2: number.optional(), y2: number.optional(),
  paths: z.array(z.strictObject({ d: z.string().min(1).max(1500).regex(/^[MmLlHhVvCcSsQqTtAaZz0-9.,eE+\-\s]+$/), fill: color, stroke: color.optional(), strokeWidth: z.number().min(0).max(8).optional() })).min(1).max(12).optional(),
  object: z.enum(VISUAL_OBJECTS).optional(), flipX: z.boolean().optional(), rotation: z.number().finite().min(-1e6).max(1e6).optional(), phase: z.number().finite().min(-1e6).max(1e6).optional(),
  fromId: z.string().min(1).max(48).optional(), toId: z.string().min(1).max(48).optional(), fromPort: z.enum(OBJECT_PORTS).optional(), toPort: z.enum(OBJECT_PORTS).optional(),
  bend: z.number().finite().min(-80).max(80).optional(),
  arrow: z.enum(['none', 'end', 'both']).optional(), route: z.enum(['straight', 'elbow']).optional(),
  targetId: z.string().min(1).max(48).optional(), targetPort: z.enum(OBJECT_PORTS).optional(), labelSide: z.enum(['top', 'right', 'bottom', 'left']).optional(),
  d: z.string().min(1).max(6000).regex(/^[MmLlHhVvCcSsQqTtAaZz0-9.,eE+\-\s]+$/).optional(),
  text: z.string().max(120).optional(), fontSize: z.number().min(8).max(72).optional(), anchor: z.enum(['start', 'middle', 'end']).optional(),
  fill: color.optional(), stroke: color.optional(), strokeWidth: z.number().min(0).max(20).optional(), opacity: z.number().min(0).max(1).optional(),
}).superRefine((m, ctx) => {
  const required = { rect: ['x', 'y', 'width', 'height'], circle: ['cx', 'cy', 'r'], ellipse: ['cx', 'cy', 'rx', 'ry'], line: ['x', 'y', 'x2', 'y2'], path: ['d'], text: ['x', 'y', 'text'], object: ['object', 'x', 'y', 'width', 'height'], connector: ['fromId', 'toId'], glyph: ['x', 'y', 'width', 'height', 'paths'] }[m.type];
  if (required.some(key => m[key as keyof typeof m] === undefined)) ctx.addIssue({ code: 'custom', message: 'Missing geometry.' });
  if (['object', 'glyph'].includes(m.type) && (!m.width || !m.height)) ctx.addIssue({ code: 'custom', message: 'Objects need positive sizes.' });
  if (m.type !== 'object' && (m.type !== 'glyph' && m.rotation !== undefined || m.phase !== undefined || m.object !== undefined || m.flipX !== undefined)) ctx.addIssue({ code: 'custom', message: 'Only diagram objects have rotation and phase.' });
  if (m.bend !== undefined && m.type !== 'connector') ctx.addIssue({ code: 'custom', message: 'Bends belong to connections.' });
  if (m.type !== 'glyph' && m.paths !== undefined) ctx.addIssue({ code: 'custom', message: 'Custom paths belong to a bounded glyph.' });
  for (const path of m.paths || []) if ((path.d.match(/[MmLlHhVvCcSsQqTtAaZz]/g)?.length || 0) > 100 || (path.d.match(/[-+]?(?:\d*\.)?\d+(?:[eE][-+]?\d+)?/g) || []).some(n => !Number.isFinite(+n) || Math.abs(+n) > 120)) ctx.addIssue({ code: 'custom', message: 'Glyph paths use a bounded local 100 by 100 frame.' });
  if (m.phase && !['rotor', 'gear', 'slider-crank'].includes(m.object || '')) ctx.addIssue({ code: 'custom', message: 'Phase drives a rotary or slider-crank object.' });
  if (m.d && ((m.d.match(/[MmLlHhVvCcSsQqTtAaZz]/g)?.length || 0) > 200 || (m.d.match(/[-+]?(?:\d*\.)?\d+(?:[eE][-+]?\d+)?/g) || []).some(n => !Number.isFinite(+n) || Math.abs(+n) > 10000))) ctx.addIssue({ code: 'custom', message: 'Path is unbounded.' });
});
export const illustrationSchema = z.strictObject({
  kind: z.literal('illustration'), width: z.number().min(200).max(1200), height: z.number().min(160).max(1000), controlLabel: z.string().min(1).max(48),
  states: z.array(z.strictObject({ id: z.string().min(1).max(48), label: z.string().min(1).max(32), caption: z.string().min(1).max(180), marks: z.array(vectorMarkSchema).min(3).max(100) })).min(2).max(6),
  parts: z.array(z.strictObject({ id: z.string().min(1).max(48), label: z.string().min(1).max(40), explanation: z.string().min(1).max(240), markIds: z.array(z.string().min(1).max(48)).min(1).max(24) })).min(2).max(8).optional(),
  practice: z.strictObject({ prompt: z.string().min(1).max(180), targetStateId: z.string().min(1).max(48), reflection: z.string().min(1).max(180), transfer: z.string().min(1).max(180) }).optional(),
}).superRefine((m, ctx) => {
  if (new Set(m.states.map(s => s.id)).size !== m.states.length || m.states.some(s => new Set(s.marks.map(mark => mark.id)).size !== s.marks.length)) ctx.addIssue({ code: 'custom', message: 'State and mark IDs must be unique.' });
  for (const state of m.states) { try { validateVisualReferences(state.marks); } catch (error) { ctx.addIssue({ code: 'custom', message: (error as Error).message }); } }
  const geometry = m.states.map(s => JSON.stringify(s.marks.filter(mark => mark.type !== 'text')));
  if (new Set(geometry).size < 2) ctx.addIssue({ code: 'custom', message: 'Controls must change visible geometry, not just captions.' });
  const ids = new Set(m.states.flatMap(s => s.marks.map(mark => mark.id)));
  if (m.parts && (new Set(m.parts.map(p => p.id)).size !== m.parts.length || m.parts.some(p => new Set(p.markIds).size !== p.markIds.length || p.markIds.some(id => !ids.has(id))))) ctx.addIssue({ code: 'custom', message: 'Inspectable parts need unique IDs and existing mark references.' });
  if (m.practice && (!m.states.some(s => s.id === m.practice!.targetStateId) || m.practice.targetStateId === m.states[0].id)) ctx.addIssue({ code: 'custom', message: 'The practice target must reference a different existing condition.' });
});
const money = z.number().finite().min(0).max(1e7), rate = z.number().finite().min(0).max(30), currency = z.enum(['USD', 'INR', 'EUR', 'GBP']);
export const interfaceSchema = z.strictObject({ kind: z.literal('interface'), lab: z.enum(['tokens', 'retrieval', 'api', 'cache']), endpoint: z.string().regex(/^\/[a-zA-Z0-9/_-]{0,64}$/).optional(), inputLabel: z.string().min(1).max(32).optional(), parameter: z.string().regex(/^[a-zA-Z][a-zA-Z0-9_]{0,31}$/).optional(), examples: z.array(z.strictObject({ title: z.string().min(1).max(48), input: z.string().min(1).max(400), output: z.string().min(1).max(1600) })).min(2).max(6) });
export const loanSchema = z.strictObject({ kind: z.literal('loan'), principal: money.min(1), annualRate: rate, years: z.number().int().min(1).max(40), currency });
export const inflationSchema = z.strictObject({ kind: z.literal('inflation'), budget: money.min(1), annualRate: rate, years: z.number().int().min(1).max(40), currency });
export const budgetSchema = z.strictObject({ kind: z.literal('budget'), income: money.min(1), currency, expenses: z.array(z.strictObject({ label: z.string().min(1).max(24), amount: money })).min(2).max(6) }).superRefine((m, ctx) => { if (new Set(m.expenses.map(e => e.label)).size !== m.expenses.length) ctx.addIssue({ code: 'custom', message: 'Expense labels must be unique.' }); });
export const diceSchema = z.strictObject({ kind: z.literal('dice'), seed: z.number().int().min(1).max(0xffffffff) });
