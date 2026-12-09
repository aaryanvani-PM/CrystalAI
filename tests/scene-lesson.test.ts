import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compileSceneLesson, SCENE_LESSON_SCHEMA, type SceneLesson } from '../src/server/sceneLesson';
import { attachmentPoint, connectorPoints } from '../src/utils/visualGeometry';
import { simulationFrame } from '../src/utils/simulation';
import { renderToStaticMarkup } from 'react-dom/server';
import React from 'react';
import { IllustrationScene } from '../src/components/explorations/IllustrationScene';
import { parseTokenUsage } from '../src/server/aiProvider';
import { estimateTokenCost, generationMetrics } from '../src/server/generationMetrics';
export const vessel:SceneLesson={title:'From engine to water',takeaway:'A connected drive turns a propeller, pushing water backward.',definition:'An engine powers a propeller through a shaft.',why:'Accelerating water backward produces a forward reaction on the boat.',assumption:'This scene illustrates motion, not combustion or thrust magnitude.',example:'One connected vessel',prediction:'What changes when the crank turns halfway?',reflection:'Which parts stayed connected?',transfer:'What changes if the shaft disconnects?',continuous:true,objects:[{id:'boat',asset:'boat',label:'Boat',role:'Carries the engine and drive.',slot:'hero',size:'large',flipX:false,motion:'none'},{id:'engine',asset:'slider-crank',label:'Engine linkage',role:'Converts reciprocation into rotation.',slot:'center',size:'small',flipX:false,attach:{to:'boat',port:'engine',mode:'inside'},motion:'reciprocate'},{id:'propeller',asset:'rotor',label:'Propeller',role:'Accelerates water backward.',slot:'left',size:'small',flipX:false,attach:{to:'boat',port:'stern',mode:'outside'},motion:'spin'}],connections:[{id:'shaft',from:'engine',to:'propeller',fromPort:'drive',toPort:'center',kind:'shaft',label:'Drive shaft'}],arrows:[{id:'water',subject:'propeller',orientation:'boat',port:'left',direction:'backward',label:'Water backward',color:'#38bdf8'},{id:'thrust',subject:'boat',orientation:'boat',port:'bottom',direction:'forward',label:'Forward thrust',color:'#34d399'}],steps:[{label:'Connected motion',caption:'The crank and propeller turn together through the shaft.',focus:['engine','propeller'],connections:['shaft']},{label:'Cycle repeats',caption:'The linkage returns while the drive remains connected.',focus:['engine','propeller'],connections:['shaft']}]};
test('semantic layout docks a drive aft and preserves connected rigid motion without generated coordinates',()=>{
  for(const flipX of [false,true]){
    const scene=structuredClone(vessel);scene.objects[0].flipX=flipX;
    const lesson=compileSceneLesson(scene,'How does a boat drive work?'),model=lesson.exploration!.model;
    assert.equal(model.kind,'simulation');if(model.kind!=='simulation')return;
    const boat=model.marks.find(m=>m.id==='boat')!,prop=model.marks.find(m=>m.id==='propeller')!,stern=attachmentPoint(boat,'stern');
    assert.ok(flipX?prop.x!>stern.x:prop.x!+prop.width!<stern.x);
    for(const phase of [0,90,180,270,360]){
      const frame=simulationFrame(model,{phase});
      const points=connectorPoints(frame.marks.find(m=>m.id==='shaft')!,frame.marks);
      assert.deepEqual(points.from,attachmentPoint(frame.marks.find(m=>m.id==='boat')!,'stern'));
    }
    const water=model.marks.find(m=>m.id==='water')!,thrust=model.marks.find(m=>m.id==='thrust')!;
    assert.ok((water.x2!-water.x!)*(thrust.x2!-thrust.x!)<0);
    assert.ok(flipX?water.x2!>water.x!:water.x2!<water.x!);
  }
});
test('custom silhouettes remain bounded safe SVG, with unknown assets, recursive attachments and unsupported motion rejected',()=>{
  const scene=structuredClone(vessel);scene.continuous=false;scene.objects=[{id:'organ',asset:'custom',label:'An organ',role:'A schematic organ silhouette.',slot:'left',size:'large',flipX:false,motion:'none',paths:[{d:'M10 20Q70 0 90 50Q60 95 10 80Z',fill:'#38bdf8'}]},{...vessel.objects[0],id:'other',slot:'right'}];scene.connections=[];scene.arrows=[];scene.steps=[{label:'First',caption:'Inspect the organ.',focus:['organ'],connections:[]},{label:'Second',caption:'Inspect the other object.',focus:['other'],connections:[]}];
  const result=compileSceneLesson(scene,'Compare two objects.');assert.equal(result.exploration!.model.kind,'illustration');
  if(result.exploration!.model.kind==='illustration'){
    const html=renderToStaticMarkup(React.createElement(IllustrationScene,{model:result.exploration!.model,index:0}));
    assert.match(html,/overflow="hidden"/);assert.ok(!html.includes('<script')&&!html.includes('<image'));
  }
  const malicious=structuredClone(scene) as any;malicious.objects[0].paths[0].onload='evil';assert.throws(()=>SCENE_LESSON_SCHEMA.parse(malicious));
  malicious.objects[0].paths=[{d:'M1e999 0L0 2',fill:'#ffffff'}];assert.throws(()=>compileSceneLesson(malicious,'Bad paths'));
  const cycle=structuredClone(vessel);cycle.objects[0].attach={to:'propeller',port:'center',mode:'inside'};assert.throws(()=>compileSceneLesson(cycle,'Cycle'));
});
test('discounted cash flows use the trusted arithmetic graph and preserve fixed payments as market rates change',()=>{
  const scene=structuredClone(vessel);scene.calculator={kind:'discounted-cash-flows',amount:1000,rate:5,years:2,currency:'USD',cashFlows:[{period:1,amount:50},{period:2,amount:1050}]};
  const model=compileSceneLesson(scene,'Explain fixed cash flows.').exploration!.model;
  assert.equal(model.kind,'simulation');if(model.kind!=='simulation')return;
  const low=simulationFrame(model,{rate:0}),high=simulationFrame(model,{rate:10});
  const field=model.readouts[0].value;
  assert.equal(low.values.get(field),1100);assert.ok(Math.abs(high.values.get(field)!-(50/1.1+1050/1.1**2))<1e-8);
  assert.ok(high.values.get(field)!<low.values.get(field)!);
});
test('usage accounting includes cached inputs, reasoning already inside output, failed calls, and unknown costs',async()=>{
  const usage=parseTokenUsage({prompt_tokens:1000,prompt_tokens_details:{cached_tokens:400},completion_tokens:200,completion_tokens_details:{reasoning_tokens:80}},'default')!;
  assert.equal(estimateTokenCost('gpt-6.2-sol',usage),(600*2+400*.1+200*10)/1e6);
  assert.equal(parseTokenUsage({prompt_tokens:2,completion_tokens:1,prompt_tokens_details:{cached_tokens:3}}),undefined);
  assert.equal(estimateTokenCost('unknown',usage),undefined);assert.equal(estimateTokenCost('gpt-6.2-sol',{...usage,serviceTier:'priority'}),undefined);
  const trace=generationMetrics();trace.phase('drawing');await trace.wrap(async()=>({text:'{}',usage}))('gpt-6.2-sol','q',{});
  trace.phase('repair');await assert.rejects(trace.wrap(async()=>{throw Object.assign(new Error('secret upstream'),{status:429});})('gpt-6.2-sol','q',{}));
  const metrics=trace.snapshot();assert.equal(metrics.calls.length,2);assert.equal(metrics.repairCalls,1);assert.equal(metrics.costComplete,false);assert.ok(!JSON.stringify(metrics).includes('secret upstream'));
});

test('unrelated root assemblies avoid a docked mechanism without separating its physical joints',()=>{
  const scene=structuredClone(vessel);scene.objects.push({id:'supply',asset:'tank',label:'Supply',role:'An illustrative supply.',slot:'left',size:'medium',flipX:false,motion:'none'});
  const model=compileSceneLesson(scene,'Follow a supply.').exploration!.model;if(model.kind!=='simulation')return;
  const tank=model.marks.find(m=>m.id==='supply')!,prop=model.marks.find(m=>m.id==='propeller')!;
  assert.ok(tank.x!+tank.width!<=prop.x!||prop.x!+prop.width!<=tank.x!||tank.y!+tank.height!<=prop.y!||prop.y!+prop.height!<=tank.y!);
});
test('reverse information connections use distinct curves and correct label attachment points',()=>{
  const scene=structuredClone(vessel);scene.continuous=false;scene.objects=scene.objects.slice(0,1).map(o=>({...o,asset:'server' as const,slot:'left' as const}));scene.objects.push({...scene.objects[0],id:'peer',slot:'right'});
  scene.connections=[{id:'query',from:'boat',to:'peer',fromPort:'right',toPort:'left',kind:'signal',label:'Query'},{id:'answer',from:'peer',to:'boat',fromPort:'left',toPort:'right',kind:'signal',label:'Answer'}];scene.arrows=[];
  scene.steps=[{label:'Ask',caption:'One actor asks its peer.',focus:['boat'],connections:['query']},{label:'Answer',caption:'The peer returns an answer.',focus:['peer'],connections:['answer']}];
  const model=compileSceneLesson(scene,'Follow a query.').exploration!.model;if(model.kind!=='illustration')return;
  const marks=model.states[0].marks,query=marks.find(m=>m.id==='query')!,answer=marks.find(m=>m.id==='answer')!;
  assert.equal(query.bend,42);assert.equal(answer.bend,42);
});
test('single-request route returns validated lessons with usage metrics and preserves failures',async()=>{
  const {createApp}=await import('../server');const {createAIProvider}=await import('../src/server/aiProvider');
  let count=0;let reject=false;const reports:any[]=[];
  const provider=createAIProvider({AI_PROVIDER:'openai',AI_MODELS:'gpt-6-luna',OPENAI_API_KEY:'test'});
  const app=createApp({provider,generationMode:'scene',qualityReview:false,onGenerationMetrics:m=>reports.push(m),generate:async()=>{count++;return{text:JSON.stringify(reject?{...vessel,objects:[]}:vessel),usage:{inputTokens:100,cachedInputTokens:0,outputTokens:100,reasoningTokens:20}};}});
  const server=app.listen(0,'127.0.0.1');await new Promise<void>(r=>server.once('listening',r));
  try{
    const url=`http://127.0.0.1:${(server.address() as any).port}/api/infographic/generate`;
    const first=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({prompt:'How does a boat engine work?'})});
    assert.equal(first.status,200);const body=await first.json();assert.equal(count,1);assert.equal(body.generationInfo.performance.calls.length,1);assert.equal(body.generationInfo.performance.calls[0].phase,'drawing');assert.equal(body.generationInfo.performance.costComplete,true);
    reject=true;const second=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({prompt:'How does a boat engine work?'})});
    assert.equal(second.status,502);assert.equal((await second.json()).code,'INVALID_GENERATION');assert.equal(count,2);assert.equal(reports.length,2);
  }finally{server.close();server.closeAllConnections();}
});
test('native poker and software interfaces retain their real controls instead of scene stand-ins',()=>{
 const poker=structuredClone(vessel);poker.native={kind:'poker-decision',initialPot:100,startingStack:200,riverBet:40,winProbability:50};
 assert.equal(compileSceneLesson(poker,'Poker decision').exploration!.model.kind,'poker-decision');
 const software=structuredClone(vessel);software.native={kind:'interface',lab:'cache',examples:[{title:'First',input:'page',output:'Version 1'},{title:'Second',input:'other',output:'Version 2'}]};
 assert.equal(compileSceneLesson(software,'Cache').exploration!.model.kind,'interface');
});
test('open custom paths accept no fill and remain non-executable',()=>{
 const scene=structuredClone(vessel);scene.continuous=false;scene.objects=[{id:'pipe',asset:'custom',label:'Pipe',role:'Fluid passes through the pipe.',slot:'center',size:'medium',motion:'none',flipX:false,paths:[{d:'M0 25H100M0 75H100',fill:'none',stroke:'#38bdf8'}]},{...vessel.objects[0],id:'other',slot:'right'}];scene.connections=[];scene.arrows=[];scene.steps=[{label:'Pipe',caption:'Inspect the pipe.',focus:['pipe'],connections:[]},{label:'Other',caption:'Inspect the other part.',focus:['other'],connections:[]}];
 assert.doesNotThrow(()=>compileSceneLesson(scene,'Open tubing'));
});
test('streaming route emits a fully validated preview and completion as separate JSON lines',async()=>{
 const {createApp}=await import('../server');const {createAIProvider}=await import('../src/server/aiProvider');
 const provider=createAIProvider({AI_PROVIDER:'openai',AI_MODELS:'gpt-6-luna',OPENAI_API_KEY:'test'});
 const app=createApp({provider,generationMode:'scene',qualityReview:false,generate:async(_m,_p,config)=>{
   const core={title:vessel.title,takeaway:vessel.takeaway,continuous:vessel.continuous,objects:vessel.objects,connections:vessel.connections,arrows:vessel.arrows,steps:vessel.steps};
   config.onPartialText(JSON.stringify(core).slice(0,-1)+',"definition":"Partial');
   return{text:JSON.stringify(vessel)};
 }});
 const server=app.listen(0,'127.0.0.1');await new Promise<void>(r=>server.once('listening',r));
 try{const response=await fetch(`http://127.0.0.1:${(server.address() as any).port}/api/infographic/generate`,{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/x-ndjson'},body:JSON.stringify({prompt:'How does a boat engine work?'})});const events=(await response.text()).trim().split('\n').map(line=>JSON.parse(line));
 assert.deepEqual(events.map(e=>e.type),['preview','complete']);assert.equal(events[0].lesson.exploration.model.kind,'simulation');assert.ok(events[1].lesson.generationInfo.performance.firstValidatedVisualMs>=0);
 }finally{server.close();server.closeAllConnections();}
});
test('one complete subject with changing force arrows does not require artificial extra parts',()=>{
 const scene=structuredClone(vessel);scene.continuous=false;scene.objects=scene.objects.slice(0,1);scene.connections=[];scene.arrows=[{id:'up',subject:'boat',port:'top',direction:'up',label:'Up',color:'#38bdf8'},{id:'down',subject:'boat',port:'bottom',direction:'down',label:'Down',color:'#f87171'}];scene.steps=[{label:'Up',caption:'Inspect the upward arrow.',focus:['boat'],connections:['up']},{label:'Down',caption:'Inspect the downward arrow.',focus:['boat'],connections:['down']}];
 assert.equal(compileSceneLesson(scene,'Inspect forces.').exploration!.model.kind,'illustration');
});
