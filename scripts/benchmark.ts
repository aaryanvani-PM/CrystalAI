import {INTERACTION_BENCHMARK_PROMPTS} from '../src/data/interactionBenchmarks';
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { createApp } from '../server.ts';
import { createAIProvider, strictOutputSchema, type Generate, type TokenUsage } from '../src/server/aiProvider.ts';
import { estimateTokenCost, generationMetrics, TOKEN_PRICES, type GenerationMetrics } from '../src/server/generationMetrics.ts';
import { BENCHMARK_PROMPTS } from '../src/data/benchmarkPrompts.ts';

const args = Object.fromEntries(process.argv.slice(2).map(arg => { const [key,...value] = arg.replace(/^--/, '').split('='); return [key,value.join('=') || 'true']; }));
const models = (args.models || 'gpt-6-luna,gpt-6.1-terra,gpt-6.2-sol').split(',');
const maxUsd = Number(args['max-usd'] || '5'), concurrency = Number(args.concurrency || '2');
if (!Number.isFinite(maxUsd) || maxUsd <= 0 || ![1,2,3].includes(concurrency) || models.some(m => !TOKEN_PRICES[m])) throw new Error('Use priced model IDs, positive --max-usd and --concurrency=1..3.');
const output = path.resolve(args.out || `work/benchmark/${new Date().toISOString().replace(/[:.]/g,'-')}`);
fs.mkdirSync(output,{recursive:true});
const cases = (args.suite==='interaction'?INTERACTION_BENCHMARK_PROMPTS:BENCHMARK_PROMPTS).filter(p => !args.cases || args.cases.split(',').includes(p.id));
let charged = 0, reserved = 0, stopped: string | undefined;
const results: any[] = [];
const sourceFiles=['server.ts','src/server/aiProvider.ts','src/server/conceptDesign.ts','src/server/explorationSchema.ts','src/server/sceneLesson.ts','src/server/composedScene.ts','src/server/lessonReview.ts','src/utils/lessonReview.ts','src/components/explorations/IllustrationScene.tsx','src/data/interactionBenchmarks.ts','src/utils/interactionContract.ts','src/utils/routing.ts','src/utils/exploration.ts'];
const sourceHashes=Object.fromEntries(sourceFiles.map(file=>[file,createHash('sha256').update(fs.readFileSync(file)).digest('hex')]));
// Freeze metadata before running. Change prompts or code only in a different run directory.
fs.writeFileSync(path.join(output,'manifest.json'),JSON.stringify({ startedAt: new Date().toISOString(), models, reasoningEffort: 'low', outputTokenCap: 12288, sourceHashes, concurrency, maxEstimatedUsd: maxUsd, pipeline: args.pipeline || 'baseline', qualityReview:args.review==='on', reviewPolicy:'facts-and-consistency-block', interactionContractVersion:1, cases, prices: TOKEN_PRICES, note: 'One attempt per model/question; interleaved with bounded concurrency. Timing includes planning and any repair. Not a statistical or blinded learning benchmark.' },null,2));
const jobs = cases.flatMap((spec,i) => models.map((_,j) => ({ spec, model: models[(i+j)%models.length] })));
let cursor = 0;
async function runJob({ spec,model }: typeof jobs[number]) {
  const key = `${spec.id}-${model}`;
  if (fs.existsSync(path.join(output,`${key}.json`))) throw new Error('Refuse to overwrite a completed comparison run.');
  if (stopped) { results.push({id:spec.id,model,status:'skipped',reason:stopped}); return; }
  const provider = createAIProvider({ ...process.env, AI_PROVIDER:'openai', AI_MODELS:model, AI_REASONING_EFFORT:'low', AI_MAX_OUTPUT_TOKENS:'12288' });
  const usageTrace=generationMetrics(), observe=usageTrace.wrap(provider.generate);
  let callIndex=0;
  const budgeted: Generate = async (...call) => {
    if (stopped) throw new Error('Benchmark stopped.');
    const serialized = JSON.stringify({ contents:call[1], config:call[2], schema:strictOutputSchema(call[2].responseJsonSchema || call[2].responseSchema || {}) });
    // UTF-8 bytes plus framing are a deliberately conservative input-token bound.
    const bound: TokenUsage = { inputTokens:Buffer.byteLength(serialized)+2048, cachedInputTokens:0,outputTokens:12288,reasoningTokens:0 };
    const reserve = estimateTokenCost(model,bound)!;
    if (charged + reserved + reserve > maxUsd) { stopped='Conservative spend cap reached'; throw new Error(stopped); }
    reserved += reserve;
    const properties=(call[2].responseJsonSchema||call[2].responseSchema||{}).properties||{};
    usageTrace.phase(properties.issues?'review':properties.motionEssential?'planning':properties.repairs?'repair':'drawing');
    const thisCall=++callIndex;
    try { const value = await observe(...call);
      if(args.pipeline==='scene') { try { fs.writeFileSync(path.join(output,`${key}.candidate${thisCall}.json`),JSON.stringify(JSON.parse(value.text||''),null,2)); } catch {} }
      charged += estimateTokenCost(model,value.usage) ?? reserve; return value; }
    catch (error:any) { charged += estimateTokenCost(model,error?.usage) ?? reserve; if ([401,402,403,429].includes(error?.status)) stopped=`Account/provider HTTP ${error.status}`; throw error; }
    finally { reserved -= reserve; }
  };
  let metrics: GenerationMetrics | undefined;
  const app = createApp({ provider, generate:budgeted, generationMode:args.pipeline === 'scene' ? 'scene' : 'legacy', qualityReview:args.review==='on', storageDirectory:path.join(output,'storage'), onGenerationMetrics:m => { metrics=m; } });
  const server = app.listen(0,'127.0.0.1');
  await new Promise<void>(resolve => server.once('listening',resolve));
  const start = performance.now();
  let row:any;
  try {
    const response = await fetch(`http://127.0.0.1:${(server.address() as any).port}/api/infographic/generate`, { method:'POST', headers:{'Content-Type':'application/json'},body:JSON.stringify({prompt:spec.prompt}),signal:AbortSignal.timeout(135000) });
    const body = await response.json();
    const elapsedMs = Math.round(performance.now()-start);
    row = { id:spec.id,category:spec.category,prompt:spec.prompt,model,status:response.ok?'generated':'failed',httpStatus:response.status,elapsedMs,metrics:{...(metrics||usageTrace.snapshot()),elapsedMs},...(response.ok?{lesson:body}:{error:body.code || 'FAILED'}) };
  } catch { row={id:spec.id,prompt:spec.prompt,model,status:'failed',elapsedMs:Math.round(performance.now()-start),error:'REQUEST_FAILED',metrics:usageTrace.snapshot()}; }
  finally { server.close(); server.closeAllConnections(); }
  fs.writeFileSync(path.join(output,`${key}.json`),JSON.stringify(row,null,2));
  results.push(row);
  fs.writeFileSync(path.join(output,'results.json'),JSON.stringify(results.map(({lesson,...row})=>row),null,2));
  console.log(JSON.stringify({id:spec.id,model,status:row.status,elapsedMs:row.elapsedMs,calls:row.metrics?.calls?.length,estimatedUsd:row.metrics?.estimatedUsd,budgetChargedOrReservedUsd:Number(charged.toFixed(5))}));
}
await Promise.all(Array.from({length:concurrency},async()=>{ while(cursor<jobs.length) await runJob(jobs[cursor++]); }));
fs.writeFileSync(path.join(output,'results.json'),JSON.stringify(results.map(({lesson,...row})=>row),null,2));
console.log(JSON.stringify({done:true,runs:results.length,chargedOrConservativelyReservedUsd:charged,stopped:stopped || null,output}));
