import {test} from 'node:test';
import assert from 'node:assert/strict';
import {initialRouting,routeAction,routingSchema} from '../src/utils/routing';
import {interactionIssues,type InteractionContract} from '../src/utils/interactionContract';
import {compileSceneLesson,generateSceneLesson,type SceneLesson} from '../src/server/sceneLesson';
import {renderReviewFrames,reviewLesson} from '../src/server/lessonReview';
import {LessonQualityError,LessonReviewTimeoutError,generationFailure} from '../src/utils/generationErrors';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {IllustrationScene} from '../src/components/explorations/IllustrationScene';
import {createAIProvider} from '../src/server/aiProvider';
import {normalizeReview} from '../src/utils/lessonReview';
import {auditRenderedSvg} from '../src/utils/renderedVisualAudit';
const routing=routingSchema.parse({kind:'routing',sourceLabel:'Clients',dispatcherLabel:'Dispatcher',unit:'jobs',strategy:'round-robin',backends:[{id:'a',label:'A',online:true},{id:'b',label:'B',online:true}]});
const contract:InteractionContract={mode:'routing',action:'Send a request after taking a backend offline.',outcome:'The next request reaches a healthy backend.',reason:'Routing decisions change when availability changes.',controlIds:[],markIds:[]};
function draft():SceneLesson{return{title:'Work dispatch',takeaway:'A dispatcher sends new work to an available backend.',definition:'A dispatcher assigns incoming work among available backends.',why:'Availability and the selected strategy determine each new assignment.',assumption:'This local model does not predict real network timing.',example:'Two available backends',prediction:'Where will work go when one backend is offline?',reflection:'Which backend received the next job?',transfer:'What happens when every backend becomes unavailable?',continuous:false,interaction:contract,native:routing,objects:[],connections:[],arrows:[],steps:[{label:'Send',caption:'Send work to one available backend.',focus:['send'],connections:[]},{label:'Fail over',caption:'Take a backend offline and send new work.',focus:['availability'],connections:[]}]};}
const pass={summary:'The reviewed behavior agrees with the interaction.',issues:[]};
const block={summary:'The promised behavior is missing.',issues:[{category:'interaction' as const,severity:'blocking' as const,detail:'The lesson only highlights an arrow.',fix:'Use the supported routing lab.'}]};
test('dispatch excludes failed backends, restores them and preserves every numbered job',()=>{
 let s=initialRouting(routing);s=routeAction(s,{type:'send'});assert.equal(s.last!.backendId,'a');
 s=routeAction(s,{type:'toggle',id:'b'});s=routeAction(s,{type:'send'});assert.equal(s.last!.backendId,'a');
 s=routeAction(s,{type:'toggle',id:'a'});s=routeAction(s,{type:'send'});assert.equal(s.rejected,1);
 assert.equal(routeAction(s,{type:'complete'}).completed,0);
 s=routeAction(s,{type:'toggle',id:'b'});s=routeAction(s,{type:'send'});assert.equal(s.last!.backendId,'b');
 for(let i=0;i<250;i++){s=routeAction(s,i%5===0?{type:'complete'}:{type:'send'});assert.equal(s.sent,s.completed+s.rejected+s.backends.reduce((n,b)=>n+b.jobs.length,0));assert.ok(s.backends.every(b=>b.jobs.length<=50));}
 assert.ok(s.sent<=200);
});
test('least-queued dispatch responds to actual backlog with deterministic round-robin tie breaks',()=>{
 let s=initialRouting(routing);s=routeAction(s,{type:'toggle',id:'b'});for(let i=0;i<4;i++)s=routeAction(s,{type:'send'});
 s=routeAction(s,{type:'toggle',id:'b'});s=routeAction(s,{type:'strategy',strategy:'least-queued'});
 s=routeAction(s,{type:'send'});assert.equal(s.last!.backendId,'b');
 assert.throws(()=>routingSchema.parse({...routing,backends:[routing.backends[0],routing.backends[0]]}));
});
test('the declared interaction cannot silently become a picture or opacity-only sequence',()=>{
 const lesson=compileSceneLesson(draft(),'How does dispatch work?');assert.deepEqual(interactionIssues(lesson.exploration!,contract),[]);
 const marks=[{id:'box',type:'rect' as const,x:20,y:20,width:80,height:40,fill:'#38bdf8'},{id:'other',type:'circle' as const,cx:160,cy:80,r:20},{id:'name',type:'text' as const,x:20,y:100,text:'Box'}];
 const e:any={title:'A structure',question:'Inspect a change.',assumptions:['Schematic.'],model:{kind:'illustration',width:300,height:180,controlLabel:'State',states:[{id:'a',label:'A',caption:'First',marks},{id:'b',label:'B',caption:'Second',marks:marks.map(m=>({...m,opacity:.4}))}]}};
 assert.ok(interactionIssues(e,contract).length);
 assert.ok(interactionIssues(e,{...contract,mode:'state-change'}).some(s=>s.includes('opacity')));
 e.model.states[1].marks[0].width=130;assert.deepEqual(interactionIssues(e,{...contract,mode:'state-change'}),[]);
});
test('every declared parameter must move real geometry, not just another control or a readout',()=>{
 const e:any={model:{kind:'simulation',width:800,height:420,inputs:[{id:'cause',label:'Cause',min:0,max:100,step:1,value:50,unit:'%'},{id:'unused',label:'Unused',min:0,max:100,step:1,value:50,unit:'%'}],values:[],marks:[{id:'bar',type:'rect',x:100,y:100,width:100,height:40}],bindings:[{markId:'bar',property:'width',value:'cause'}],timeline:{inputId:'cause',duration:10,loop:false},stages:[{label:'Small',start:0,end:50,caption:'Small'},{label:'Large',start:50,end:100,caption:'Large'}],readouts:[]}};
 assert.deepEqual(interactionIssues(e,{...contract,mode:'parameter',controlIds:['cause'],markIds:['bar']}),[]);
 assert.ok(interactionIssues(e,{...contract,mode:'parameter',controlIds:['unused'],markIds:['bar']}).some(s=>s.includes('no meaningful')));
});
test('rendered review receives a real PNG of different routing conditions',async()=>{
 const lesson=compileSceneLesson(draft(),'How does dispatch work?'),frames=renderReviewFrames(lesson);
 assert.equal(frames.count,3);const png=Buffer.from(frames.dataUrl!.split(',')[1],'base64');assert.deepEqual([...png.subarray(0,8)],[137,80,78,71,13,10,26,10]);assert.ok(png.length>1000);
 let seen=false;
 const result=await reviewLesson(lesson,'How does dispatch work?',async(_m,_p,c)=>{seen=Boolean(c.reviewImageDataUrl?.startsWith('data:image/png;base64,'));return{text:JSON.stringify(pass)};},'test',1000);
 assert.ok(seen);assert.equal(result.frames,3);
});
test('one blocking review causes one repair and a second independent review',async()=>{
 let draws=0,reviews=0;const phases:string[]=[];
 const lesson=await generateSceneLesson('How does dispatch work?',async()=>{draws++;return{text:JSON.stringify(draft())};},'test',10000,undefined,{qualityReview:true,onPhase:p=>phases.push(p),reviewer:async()=>({review:++reviews===1?block:pass,frames:3})});
 assert.equal(draws,2);assert.equal(reviews,2);assert.equal(lesson.generationInfo!.quality!.repaired,true);assert.deepEqual(phases,['drawing','review','repair','review']);
});
test('persistent review failures stop after the bounded repair and never return a completed lesson',async()=>{
 let draws=0;
 await assert.rejects(generateSceneLesson('How does dispatch work?',async()=>{draws++;return{text:JSON.stringify(draft())};},'test',10000,undefined,{qualityReview:true,reviewer:async()=>({review:block,frames:3})}),LessonQualityError);
 assert.equal(draws,2);assert.equal(generationFailure(new LessonQualityError(block)).code,'QUALITY_REVIEW');
});
test('reviewed native calculators do not pretend a rendered UI was examined',async()=>{
 const d=draft();d.native={kind:'compound-interest',principal:1000,annualRate:5,years:10,currency:'USD'};d.interaction={...contract,mode:'calculation'};
 const lesson=compileSceneLesson(d,'Compound interest');assert.equal(renderReviewFrames(lesson).count,0);
});
test('browser and rasterizer share explicit colored auto-oriented arrowheads',()=>{
 const html=renderToStaticMarkup(React.createElement(IllustrationScene,{index:0,model:{kind:'illustration',width:800,height:420,controlLabel:'Direction',states:[{id:'one',label:'One',caption:'A backward force.',marks:[{id:'force',type:'line',x:300,y:200,x2:100,y2:200,stroke:'#34d399',arrow:'both'}]}]}}));
 assert.ok(html.includes('orient="auto"')&&html.includes('fill="#34d399"'));
 assert.ok(!html.includes('auto-start-reverse')&&!html.includes('context-stroke'));
});
test('review image requests are bounded OpenAI content parts and respect their smaller output cap',async()=>{
 let body:any;
 const provider=createAIProvider({AI_PROVIDER:'openai',AI_MODELS:'test',OPENAI_API_KEY:'test-only',AI_MAX_OUTPUT_TOKENS:'12288'},{fetch:async(_url,init)=>{
   body=JSON.parse(String(init!.body));return new Response(JSON.stringify({choices:[{finish_reason:'stop',message:{content:'{"ok":true}'}}]}),{status:200});
 }});
 await provider.generate('test','Review this generated visual.',{responseJsonSchema:{type:'object',properties:{ok:{type:'boolean'}},required:['ok']},reviewImageDataUrl:'data:image/png;base64,aGVsbG8=',maxOutputTokens:1800},0,1000);
 assert.equal(body.max_completion_tokens,1800);assert.equal(body.messages[1].content[1].type,'image_url');
 await assert.rejects(provider.generate('test','q',{responseJsonSchema:{},reviewImageDataUrl:'https://untrusted.invalid/image.png'},0,1000));
});
test('a model cannot waive a factual contradiction as an advisory improvement',()=>{
 const review=normalizeReview({summary:'A contradiction was found.',issues:[{category:'consistency',severity:'advisory',detail:'The above-setpoint state still shows a lower temperature.',fix:'Update the displayed value with the geometry.'}]});
 assert.equal(review.issues[0].severity,'blocking');
});
test('reviewed HTTP generations preserve review metadata and stop persistent failures before completion',async()=>{
 const {createApp}=await import('../server');let reject=false;
 const provider=createAIProvider({AI_PROVIDER:'openai',AI_MODELS:'test',OPENAI_API_KEY:'test-only'});
 const app=createApp({provider,generationMode:'scene',qualityReview:true,generate:async(_m,_p,config)=>({text:JSON.stringify(config.responseJsonSchema.properties.issues?(reject?block:pass):draft())})});
 const server=app.listen(0,'127.0.0.1');await new Promise<void>(r=>server.once('listening',r));
 try{
  const request=()=>fetch(`http://127.0.0.1:${(server.address() as any).port}/api/infographic/generate`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({prompt:'How does a load balancer work?'})});
  const success=await request();assert.equal(success.status,200);const lesson=await success.json();
  assert.equal(lesson.generationInfo.quality.frames,3);assert.deepEqual(lesson.generationInfo.performance.calls.map((c:any)=>c.phase),['drawing','review']);
  reject=true;const failure=await request();assert.equal(failure.status,502);assert.equal((await failure.json()).code,'QUALITY_REVIEW');
 }finally{server.close();server.closeAllConnections();}
});
test('a review timeout is distinguished from drawing failure and cannot complete a lesson',async()=>{
 await assert.rejects(generateSceneLesson('How does dispatch work?',async()=>({text:JSON.stringify(draft())}),'test',10000,undefined,{qualityReview:true,reviewer:async()=>{throw Object.assign(new Error('slow review'),{name:'TimeoutError'});}}),LessonReviewTimeoutError);
 assert.equal(generationFailure(new LessonReviewTimeoutError()).code,'REVIEW_TIMEOUT');
});
test('rendered measurements detect clipping and real text overlap without reporting hidden labels',()=>{
 const old=globalThis.getComputedStyle;
 const box=(left:number,top:number,width:number,height:number)=>({left,top,width,height,right:left+width,bottom:top+height});
 const root:any={getBoundingClientRect:()=>box(0,0,800,420)};
 const element=(id:string,rect:any,hidden=false)=>({dataset:{labelId:id,markId:id},parentElement:root,getBoundingClientRect:()=>rect,hidden});
 const labels=[element('a',box(10,10,90,20)),element('b',box(60,10,90,20)),element('hidden',box(790,10,90,20),true)];
 const marks=[element('outside',box(770,100,80,80))];
 root.querySelectorAll=(selector:string)=>selector.startsWith('text')?labels:marks;
 globalThis.getComputedStyle=((el:any)=>({opacity:el.hidden?'0':'1',display:'block'})) as any;
 try{const result=auditRenderedSvg(root);assert.ok(result.issues.some(i=>i.code==='label-overlap'));assert.ok(result.issues.some(i=>i.code==='shape-clipped'));assert.ok(!result.issues.some(i=>i.ids.includes('hidden')));}finally{globalThis.getComputedStyle=old;}
});
