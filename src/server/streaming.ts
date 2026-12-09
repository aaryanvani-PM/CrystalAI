/** Read OpenAI text events without executing content or exposing upstream diagnostics. */
export async function readCompletionStream(body:ReadableStream<Uint8Array>,onText:(text:string)=>void){
 const reader=body.getReader(),decoder=new TextDecoder();let pending='',text='',finish:string|undefined,refusal=false,usage:any,serviceTier:unknown;
 const consume=(line:string)=>{
  if(!line.startsWith('data:'))return;const data=line.slice(5).trim();if(!data||data==='[DONE]')return;
  const chunk=JSON.parse(data);if(chunk.usage)usage=chunk.usage;if(chunk.service_tier)serviceTier=chunk.service_tier;
  const choice=chunk.choices?.[0];if(!choice)return;
  if(choice.finish_reason)finish=choice.finish_reason;if(choice.delta?.refusal)refusal=true;
  if(typeof choice.delta?.content==='string'){text+=choice.delta.content;if(text.length>2_000_000)throw Error('Generation output too large.');onText(text);}
 };
 try{for(;;){const next=await reader.read();if(next.done)break;pending+=decoder.decode(next.value,{stream:true});if(pending.length>2_000_000)throw Error('Generation event too large.');let end;while((end=pending.indexOf('\n'))>=0){consume(pending.slice(0,end).replace(/\r$/,''));pending=pending.slice(end+1);}}pending+=decoder.decode();if(pending.trim())consume(pending.trim());}
 finally{await reader.cancel().catch(()=>{});reader.releaseLock();}
 return{choices:[{finish_reason:finish,message:{content:text,...(refusal?{refusal:true}:{})}}],usage,service_tier:serviceTier};
}
/** Parse only completed top-level fields; incomplete strings/arrays never become a preview. */
export function completeObjectPrefix(text:string):Record<string,unknown>|undefined{
 let depth=0,inString=false,escape=false,last=-1;
 for(let i=0;i<text.length;i++){const c=text[i];if(inString){if(escape)escape=false;else if(c==='\\')escape=true;else if(c==='"')inString=false;continue;}if(c==='"'){inString=true;continue;}if(c==='{'||c==='[')depth++;else if(c==='}'||c===']')depth--;else if(c===','&&depth===1)last=i;}
 if(last<0)return;try{return JSON.parse(text.slice(0,last)+'}');}catch{return;}
}
