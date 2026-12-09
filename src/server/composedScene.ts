import { z } from 'zod';
import type { IllustrationModel, VectorMark } from '../types/visualLab';
import type { SimulationModel } from '../types/simulation';
import { vectorMarkSchema } from '../utils/visualLabValidation';
import { simulationSchema } from '../utils/simulationValidation';
import { validateVisualReferences, viewportViolations } from '../utils/visualGeometry';
import { bindingPropertiesFor } from '../utils/simulation';
import { BINDABLE_PROPERTIES } from '../types/simulation';

const short = z.string().trim().min(1).max(40);
const field = vectorMarkSchema.shape;
const style = { fill: field.fill, stroke: field.stroke, strokeWidth: field.strokeWidth, opacity: field.opacity };
const identity = { id: field.id };
// A shape-specific contract avoids dozens of irrelevant nullable properties per
// mark and prevents confusion between a canvas path and a local glyph path.
const drawingMarkSchema = z.discriminatedUnion('type', [
  z.strictObject({ ...identity, type: z.literal('path'), d: field.d.unwrap(), ...style }),
  z.strictObject({ ...identity, type: z.literal('rect'), x: field.x.unwrap(), y: field.y.unwrap(), width: field.width.unwrap(), height: field.height.unwrap(), rx: field.rx, ...style }),
  z.strictObject({ ...identity, type: z.literal('ellipse'), cx: field.cx.unwrap(), cy: field.cy.unwrap(), rx: field.rx.unwrap(), ry: field.ry.unwrap(), ...style }),
  z.strictObject({ ...identity, type: z.literal('circle'), cx: field.cx.unwrap(), cy: field.cy.unwrap(), r: field.r.unwrap(), ...style }),
  z.strictObject({ ...identity, type: z.literal('line'), x: field.x.unwrap(), y: field.y.unwrap(), x2: field.x2.unwrap(), y2: field.y2.unwrap(), stroke: field.stroke.unwrap(), strokeWidth: field.strokeWidth, opacity: field.opacity, arrow: field.arrow }),
  z.strictObject({ ...identity, type: z.literal('text'), x: field.x.unwrap(), y: field.y.unwrap(), text: field.text.unwrap(), fontSize: field.fontSize, anchor: field.anchor, opacity: field.opacity }),
  z.strictObject({ ...identity, type: z.literal('glyph'), x: field.x.unwrap(), y: field.y.unwrap(), width: field.width.unwrap(), height: field.height.unwrap(), paths: field.paths.unwrap(), rotation: field.rotation, opacity: field.opacity }),
]);
export const drawingChangeSchema = z.union([
  z.strictObject({ markId: field.id, property: z.enum(BINDABLE_PROPERTIES), value: z.number().finite().min(-10000).max(10000) }),
  z.strictObject({ markId: field.id, property: z.literal('d'), value: field.d.unwrap() }),
  z.strictObject({ markId: field.id, property: z.literal('text'), value: z.string().max(120) }),
]);
// Reuse the bounded arithmetic interpreter, never generated JavaScript or SVG markup.
const experimentSchema = z.strictObject({
  inputs: simulationSchema.shape.inputs,
  values: simulationSchema.shape.values,
  bindings: simulationSchema.shape.bindings,
  timeline: simulationSchema.shape.timeline,
  stages: simulationSchema.shape.stages,
  readouts: simulationSchema.shape.readouts,
  mode: z.enum(['comparison', 'time']),
  note: z.string().trim().min(1).max(180).describe('State the simplification. Relative schematic outputs are not measured performance or calibrated physics.'),
});

export const composedSceneSchema = z.strictObject({
  marks: z.array(drawingMarkSchema).min(3).max(64),
  parts: z.array(z.strictObject({
    id: short, label: short, explanation: z.string().trim().min(1).max(180),
    markIds: z.array(z.string().min(1).max(48)).min(1).max(24),
  })).min(2).max(8),
  experiment: experimentSchema.optional(),
}).superRefine((drawing, ctx) => {
  const fail = (message: string) => ctx.addIssue({ code: 'custom', message });
  const ids = new Set(drawing.marks.map(m => m.id));
  if (ids.size !== drawing.marks.length) fail('Drawing layers need unique IDs.');
  if (new Set(drawing.parts.map(p => p.id)).size !== drawing.parts.length || drawing.parts.some(p => p.markIds.some(id => !ids.has(id)))) fail('Inspectable parts must refer to existing drawing layers.');
  try {
    drawing.marks.forEach(mark => vectorMarkSchema.parse(mark));
    validateVisualReferences(drawing.marks);
    const overflow = viewportViolations(drawing.marks, 800, 420);
    if (overflow.length) fail(overflow[0]);
  } catch (error) { fail((error as Error).message); }
});

export type ComposedScene = z.infer<typeof composedSceneSchema>;
interface Step { label: string; caption: string; focus: string[]; connections: string[]; changes?: z.infer<typeof drawingChangeSchema>[] }
interface Practice { prediction: string; reflection: string; transfer: string }

export function compileComposedScene(drawing: ComposedScene, steps: Step[], practice: Practice): IllustrationModel | SimulationModel {
  if (drawing.experiment && steps.some(s => s.changes?.length)) throw new Error('Use continuous bindings or discrete drawing changes, not both.');
  if (drawing.experiment) {
    const { mode, note, ...experiment } = drawing.experiment;
    const input = experiment.inputs.find(i => i.id === experiment.timeline.inputId);
    if (!input) throw new Error('Experiment timeline must refer to a control.');
    return simulationSchema.parse({
      kind: 'simulation', width: 800, height: 420, marks: drawing.marks, ...experiment,
      playback: mode === 'time', disclaimer: `Conceptual experiment · ${note}`,
      challenge: { prompt: practice.prediction, inputId: input.id, target: input.value === input.max ? input.min : input.max, reflection: practice.reflection, transfer: practice.transfer },
    });
  }
  // Keep the complete physical context visible. Only focus layers are emphasized;
  // route arrows can disappear, while the enclosing subject never vanishes.
  const focal = new Set(steps.flatMap(s => s.focus));
  const routes = new Set(steps.flatMap(s => s.connections));
  const states = steps.map((step, i) => {
    const marks: VectorMark[] = drawing.marks.map(mark => ({ ...mark,
      opacity: (mark.opacity ?? 1) * (routes.has(mark.id) ? step.connections.includes(mark.id) ? 1 : 0.12 : focal.has(mark.id) && !step.focus.includes(mark.id) ? 0.55 : 1),
    }));
    const changed = new Set<string>();
    for (const change of step.changes || []) {
      const mark = marks.find(m => m.id === change.markId), target = `${change.markId}:${change.property}`;
      if (!mark || changed.has(target)) throw new Error('Drawing changes need existing layers and unique property targets.');
      changed.add(target);
      if (change.property === 'd') {
        if (mark.type !== 'path') throw new Error('Only paths accept a path change.');
        mark.d = change.value;
      } else if(change.property==='text') {
        if(mark.type!=='text')throw new Error('Only text marks accept a label change.');
        mark.text=change.value;
      } else {
        if (!bindingPropertiesFor(mark.type).includes(change.property)) throw new Error('Drawing change is incompatible with this shape.');
        mark[change.property] = change.value;
      }
      vectorMarkSchema.parse(mark);
    }
    const overflow = viewportViolations(marks, 800, 420);
    if (overflow.length) throw new Error(overflow[0]);
    return { id: `step${i}`, label: step.label, caption: step.caption, marks };
  });
  return {
    kind: 'illustration', width: 800, height: 420, controlLabel: 'Explore the mechanism',
    states,
    parts: drawing.parts,
    practice: { prompt: practice.prediction, targetStateId: 'step1', reflection: practice.reflection, transfer: practice.transfer },
  };
}

export const COMPOSITION_INSTRUCTIONS = `Choose drawing for a physical mechanism, anatomy, spatial relationship, or any subject whose shape matters. Draw ONE recognizable whole subject in a shared 800x420 canvas, then its internal parts in their real relative positions. This is an authored diagram, not a row of independent icons. Use the simpler objects/network path only for genuinely separate actors or an available native tool.
Use 18..40 concise vector marks: path for continuous outlines and anatomy, rect/ellipse for structural details, line with arrow for flows/forces, text for labels. Paths use absolute canvas coordinates; glyph uses a bounded local 0..100 frame. Do not put a long assembly into a square glyph. Use a coherent muted structural palette, blue incoming material, orange heat/energy, and a contrasting result. Draw shells/cutaways first, internal structures next, flows last. Keep the subject around x90..710,y110..305, with labels above/below and generous margins. Fill at least two thirds of the width for a long mechanism. Text should be 17..22px with short labels, separated from outlines. Place explicit leader lines when needed. Never use decorative background cards or paragraphs inside the drawing.
A section view must preserve the actual enclosing silhouette, functional component arrangement, relative scale, connected joints, and input/output locations. A fan-shaped icon is not a substitute for an axial compressor, a kidney silhouette is not a nephron, and a few arrows are not a working algorithm. Show missing necessary structure using paths, not a misleading catalog substitute. Think through the whole picture before emitting marks. Use drawing.parts to group multiple layers into inspectable components. objects, connections and arrows are empty arrays when using drawing; steps.focus and steps.connections reference drawing mark IDs.
For exploration, prefer a meaningful cause/effect control over a generic cycle scrubber. drawing.experiment uses the existing bounded arithmetic graph: values reference earlier values or inputs, bindings change named mark properties, and stages partition the entire timeline input range exactly. Use mode:comparison for a parameter such as opening, load, throttle or resistance; mode:time only for an actual evolving process. No automatic playback for comparisons. Readouts are relative, explicitly schematic, never fabricated real-world RPM, pressure, efficiency or clinical outputs. Explain the simplification in note. Prefer changing a visible opening, level, flow arrow, displaced object, or result bar over opacity alone. Keep connected rigid joints intact throughout the control range; use opacity for overlays rather than separating parts. Changing a control must change the explanatory drawing, not just text.
For qualitative stages, omit experiment and use steps.changes: each {markId,property,value} overrides a numeric geometric property (x,y,cx,cy,r,width,height,x2,y2,opacity,etc.), property:d with a safe SVG path string, or property:text with an escaped short label. Update visible values and condition labels when geometry changes: an open vent must not still say sealed, and an above-setpoint thermostat must not still display a lower room temperature. Text changes alone do not satisfy a state-change interaction. Each state starts from the original drawing; specify all changes needed for that state. When a caption describes motion or an opening/closing, the corresponding geometry MUST change visibly: for breathing change diaphragm curvature and lung volume and reverse the airway arrow; for a valve change its opening. Stage highlighting alone is suitable for inspecting simultaneous processes, not pretending an object moved. Path changes must preserve anatomical connections. Do not mix steps.changes with experiment bindings. Never invent laws to force every topic into a numeric simulation. Exact supported calculators/poker/interfaces still use native. Maximum 64 marks, 48 arithmetic operations; favor clarity over ornament.`;
