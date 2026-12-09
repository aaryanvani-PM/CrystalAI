import {test} from 'node:test';import assert from 'node:assert/strict';
import {readCompletionStream,completeObjectPrefix} from '../src/server/streaming';
import {postLessonStream} from '../src/utils/lessonStream';
import {SAMPLE_INFOGRAPHICS} from '../src/data/sampleInfographics';
const bytes=(parts:string[])=>new ReadableStream<Uint8Array>({start(c){for(const p of parts)c.enqueue(new TextEncoder().encode(p));c.close();}});
test('text event parsing survives chunk boundaries and keeps final usage and stop status',async()=>{
 const events=[{choices:[{delta:{content:'{"name":'}}]},{choices:[{delta:{content:'"leaf"}'},finish_reason:'stop'}]},{choices:[],usage:{prompt_tokens:10,completion_tokens:4}}].map(e=>`data: ${JSON.stringify(e)}\n\n`).join('')+'data: [DONE]\n\n';
 const seen:string[]=[];const result=await readCompletionStream(bytes([events.slice(0,19),events.slice(19,70),events.slice(70)]),t=>seen.push(t));
 assert.equal(result.choices[0].message.content,'{"name":"leaf"}');assert.equal(result.choices[0].finish_reason,'stop');assert.equal(result.usage.completion_tokens,4);assert.equal(seen.length,2);
});
test('only complete root fields can become a preview; braces, commas and escapes inside strings stay data',()=>{
 assert.deepEqual(completeObjectPrefix('{"label":"a, } \\\" b","marks":[{"x":1}],"tail":"unfinished'),{label:'a, } " b',marks:[{x:1}]});
 assert.equal(completeObjectPrefix('{"marks":[{"x":1'),undefined);
 assert.equal(completeObjectPrefix('evil({"marks":[],'),undefined);
});
test('one valid completed drawing may appear early without saving or accepting a later failed generation',async()=>{
 const original=globalThis.fetch;const lesson=SAMPLE_INFOGRAPHICS[0];let calls=0,previews=0;
 try{
  globalThis.fetch=(async()=>{calls++;return new Response(bytes([JSON.stringify({type:'preview',lesson})+'\n',JSON.stringify({type:'error',error:'The explanation did not finish. Your previous work is safe.'})+'\n']),{headers:{'Content-Type':'application/x-ndjson'}});}) as typeof fetch;
  await assert.rejects(postLessonStream('A one-line question',()=>{previews++;}),/did not finish/);assert.equal(calls,1);assert.equal(previews,1);
  globalThis.fetch=(async()=>new Response(bytes([JSON.stringify({type:'preview',lesson})+'\n'+JSON.stringify({type:'complete',lesson})+'\n']),{headers:{'Content-Type':'application/x-ndjson'}})) as typeof fetch;
  assert.equal((await postLessonStream('A one-line question',()=>{})).id,lesson.id);
  globalThis.fetch=(async()=>new Response(JSON.stringify(lesson),{headers:{'Content-Type':'application/json'}})) as typeof fetch;
  assert.equal((await postLessonStream('Legacy response',()=>{throw Error('No preview expected');})).id,lesson.id);
 }finally{globalThis.fetch=original;}
});
