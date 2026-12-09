import { test } from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { compileSceneLesson, generateSceneLesson, SCENE_LESSON_RESPONSE_SCHEMA, type SceneLesson } from '../src/server/sceneLesson';
import { strictOutputSchema, restoreOptionalFields } from '../src/server/aiProvider';
import { composedSceneSchema } from '../src/server/composedScene';
import { simulationFrame } from '../src/utils/simulation';
import { SimulationExploration } from '../src/components/explorations/SimulationExploration';

function scene(): SceneLesson {
  return { title:'An opening experiment',takeaway:'Changing an opening changes the visible pathway through the subject.',definition:'An opening lets material pass through a structure.',why:'A wider opening offers more space for material to pass.',assumption:'This is a qualitative comparison, not a calibrated flow law.',example:'One adjustable opening',prediction:'What changes when the opening becomes wider?',reflection:'Which visible feature changed?',transfer:'Where else could an opening control a route?', continuous: false, objects: [], connections: [], arrows: [],
    drawing: { marks: [
      { id: 'shell', type: 'path', d: 'M100 140Q400 90 700 140V300Q400 330 100 300Z', fill: '#334155', stroke: '#94a3b8' },
      { id: 'opening', type: 'rect', x: 200, y: 180, width: 100, height: 40, fill: '#38bdf8' },
      { id: 'flow', type: 'line', x: 300, y: 200, x2: 600, y2: 200, stroke: '#38bdf8', arrow: 'end' },
      { id: 'label', type: 'text', x: 400, y: 70, text: 'Opening and flow', anchor: 'middle' },
    ], parts: [
      { id: 'body', label: 'Whole subject', explanation: 'The outer shell keeps its shape.', markIds: ['shell'] },
      { id: 'aperture', label: 'Opening', explanation: 'The opening changes visibly.', markIds: ['opening', 'flow'] },
    ] },
    steps: [
      { label: 'Opening', caption: 'Inspect the opening inside the whole subject.', focus: ['opening'], connections: [] },
      { label: 'Flow', caption: 'Follow the material moving through the subject.', focus: ['flow'], connections: ['flow'] },
    ],
  };
}
test('whole-subject composition preserves shared geometry, context and inspectable multi-layer parts', () => {
  const model = compileSceneLesson(scene(), 'How does an opening affect flow?').exploration!.model;
  assert.equal(model.kind, 'illustration'); if (model.kind !== 'illustration') return;
  assert.equal(model.states[0].marks.find(m => m.id === 'shell')!.opacity, 1);
  assert.deepEqual(model.states[0].marks.find(m => m.id === 'shell'), model.states[1].marks.find(m => m.id === 'shell'));
  assert.equal(model.parts![1].markIds.length, 2);
  assert.notEqual(model.states[0].marks.find(m => m.id === 'flow')!.opacity, model.states[1].marks.find(m => m.id === 'flow')!.opacity);
});
test('a parameter experiment changes geometry, keeps the shell fixed, and has no meaningless playback controls', () => {
  const input = scene();
  input.drawing!.experiment = {
    mode: 'comparison', note: 'A relative opening comparison, not calibrated flow data.',
    inputs: [{ id: 'open', label: 'Opening', min: 0, max: 100, step: 1, value: 50, unit: '%' }],
    values: [{ id: 'height', op: 'multiply', args: ['open', 0.8] }, { id: 'y', op: 'subtract', args: [220, 'height'] }],
    bindings: [{ markId: 'opening', property: 'height', value: 'height' }, { markId: 'opening', property: 'y', value: 'y' }],
    timeline: { inputId: 'open', duration: 10, loop: false },
    stages: [{ label: 'Narrower', start: 0, end: 50, caption: 'A smaller opening.' }, { label: 'Wider', start: 50, end: 100, caption: 'A larger opening.' }], readouts: [],
  };
  const model = compileSceneLesson(input, 'Change an opening.').exploration!.model;
  assert.equal(model.kind, 'simulation'); if (model.kind !== 'simulation') return;
  const low = simulationFrame(model, { open: 0 }), high = simulationFrame(model, { open: 100 });
  assert.deepEqual(low.marks[0], high.marks[0]);
  assert.equal(high.marks.find(m => m.id === 'opening')!.height, 80);
  const html = renderToStaticMarkup(React.createElement(SimulationExploration, { model }));
  assert.ok(html.includes('Opening') && html.includes('not calibrated flow data'));
  assert.ok(!html.includes('Play simulation') && !html.includes('Playback speed'));
  const broken = structuredClone(input); broken.drawing!.experiment!.values[0].args = ['later', 2];
  assert.throws(() => compileSceneLesson(broken, 'Bad dependency.'));
});
test('composed scenes reject mixed renderers, missing references, overflow and executable attributes', () => {
  const mixed = scene(); mixed.objects = [{id:'other',asset:'tank',slot:'left',size:'small',flipX:false,motion:'none',label:'Other',role:'An unrelated object.'}]; assert.throws(() => compileSceneLesson(mixed, 'Mixed.'));
  const missing = scene(); missing.steps[0].focus = ['absent']; assert.throws(() => compileSceneLesson(missing, 'Missing.'));
  const overflow = scene(); const rect = overflow.drawing!.marks[1]; if(rect.type==='rect') rect.width = 800; assert.throws(() => compileSceneLesson(overflow, 'Overflow.'));
  const code = scene().drawing as any; code.marks[0].onload = 'alert(1)'; assert.equal(composedSceneSchema.safeParse(code).success, false);
  delete code.marks[0].onload; code.marks[0].d = 'javascript:alert(1)'; assert.equal(composedSceneSchema.safeParse(code).success, false);
});
test('provider drawing schema uses supported discriminated anyOf shapes and restores each nullable branch correctly', () => {
  const schema = strictOutputSchema(SCENE_LESSON_RESPONSE_SCHEMA);
  assert.ok(!JSON.stringify(schema).includes('"oneOf"'));
  const drawing = schema.properties.drawing.anyOf[0];
  const path = drawing.properties.marks.items.anyOf.find((s: any) => s.properties.type.enum[0] === 'path');
  assert.ok(path.required.includes('d') && !path.properties.paths);
  const raw = { ...scene(), drawing: { ...scene().drawing, experiment: null, marks: [{ id:'outline',type:'path',d:'M100 100H700V300H100Z',fill:'#334155',stroke:null,strokeWidth:null,opacity:null }] } };
  const restored = restoreOptionalFields(raw, SCENE_LESSON_RESPONSE_SCHEMA);
  assert.deepEqual(restored.drawing.marks[0], { id:'outline',type:'path',d:'M100 100H700V300H100Z',fill:'#334155' });
});
test('native tools do not require artificial picture placeholders', () => {
  const input = scene(); delete input.drawing;
  input.native = { kind:'compound-interest',principal:1000,annualRate:10,years:5,currency:'USD' };
  assert.equal(compileSceneLesson(input, 'How does compound interest work?').exploration!.model.kind,'compound-interest');
});
test('qualitative stages change actual geometry and reset to the authored base rather than accumulating changes', () => {
  const input = scene();
  input.steps[0].changes = [{markId:'opening',property:'height',value:80},{markId:'shell',property:'d',value:'M100 140Q400 100 700 140V300H100Z'}];
  input.steps[1].changes = [{markId:'flow',property:'x2',value:350},{markId:'flow',property:'x',value:600},{markId:'label',property:'text',value:'Changed opening and flow'}];
  const model = compileSceneLesson(input,'Compare the two physical conditions.').exploration!.model;
  assert.equal(model.kind,'illustration'); if(model.kind!=='illustration') return;
  assert.equal(model.states[0].marks.find(m=>m.id==='opening')!.height,80);
  assert.equal(model.states[1].marks.find(m=>m.id==='opening')!.height,40);
  assert.notEqual(model.states[0].marks[0].d,model.states[1].marks[0].d);
  assert.equal(model.states[1].marks.find(m=>m.id==='label')!.text,'Changed opening and flow');
  const unsafe = structuredClone(input); unsafe.steps[0].changes![1].value = 'M0 0<script>';
  assert.throws(()=>compileSceneLesson(unsafe,'Unsafe path.'));
  const wrong = structuredClone(input); wrong.steps[0].changes = [{markId:'shell',property:'height',value:20}];
  assert.throws(()=>compileSceneLesson(wrong,'Incompatible geometry.'));
  const out = structuredClone(input); out.steps[0].changes = [{markId:'opening',property:'x',value:799}];
  assert.throws(()=>compileSceneLesson(out,'Off screen.'));
});
test('whole-subject drawings can stream a validated preview before prose is complete', async () => {
  const input = scene(), previews: unknown[] = [];
  const result = await generateSceneLesson('Show an opening.',async(_model,_prompt,config)=>{
    const core={title:input.title,takeaway:input.takeaway,continuous:false,drawing:input.drawing,objects:[],connections:[],arrows:[],steps:input.steps};
    config.onPartialText(JSON.stringify(core).slice(0,-1)+',"definition":"Not finished');
    return {text:JSON.stringify(input)};
  },'test',1000,lesson=>previews.push(lesson));
  assert.equal(previews.length,1);
  assert.equal(result.exploration!.model.kind,'illustration');
  assert.equal((previews[0] as any).exploration.model.states[0].marks[0].id,'shell');
});
