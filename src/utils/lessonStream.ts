import { parseInfographic } from './infographicValidation';
import type { MinimalInfographicData } from '../types/infographic';
/** One request, no automatic retries. Previews are ephemeral; only completion can be saved. */
export async function postLessonStream(prompt:string,onPreview:(lesson:MinimalInfographicData)=>void):Promise<MinimalInfographicData>{
 const response=await fetch('/api/infographic/generate',{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/x-ndjson'},body:JSON.stringify({prompt}),signal:AbortSignal.timeout(130000)});
 if(!response.headers.get('content-type')?.includes('application/x-ndjson')){
  const data=await response.json();if(!response.ok)throw Error(typeof data.error==='string'?data.error:'Generation failed.');return parseInfographic(data);
 }
 if(!response.ok||!response.body)throw Error('The generation stream is unavailable.');
 const reader=response.body.getReader(),decoder=new TextDecoder();let pending='',received=0;
 const consume=(line:string):MinimalInfographicData|undefined=>{
  if(!line.trim())return;const event=JSON.parse(line);
  if(event.type==='error')throw Error(typeof event.error==='string'?event.error:'Generation failed. Your previous work is safe.');
  if(event.type==='preview')onPreview(parseInfographic(event.lesson));
  if(event.type==='complete')return parseInfographic(event.lesson);
 };
 try{for(;;){const next=await reader.read();if(next.done)break;received+=next.value.length;if(received>5_000_000)throw Error('Generation output is too large.');pending+=decoder.decode(next.value,{stream:true});let end;while((end=pending.indexOf('\n'))>=0){const complete=consume(pending.slice(0,end));pending=pending.slice(end+1);if(complete)return complete;}}
  pending+=decoder.decode();if(pending.trim()){const complete=consume(pending);if(complete)return complete;}
  throw Error('The visual did not finish. Your previous work is safe.');
 }finally{await reader.cancel().catch(()=>{});reader.releaseLock();}
}
