import fs from 'node:fs';
import path from 'node:path';
import { parseInfographic } from '../utils/infographicValidation';
/** Opt-in local development reader. Never accepts a filesystem path from an HTTP request. */
export function readBenchmarkRuns(directory:string) {
  const records:any[]=[];
  if(!fs.existsSync(directory))return records;
  for(const run of fs.readdirSync(directory,{withFileTypes:true}).filter(e=>e.isDirectory()).slice(0,12)){
    const root=path.join(directory,run.name);
    const manifestFile=path.join(root,'manifest.json');
    if(!fs.existsSync(manifestFile))continue;
    const manifest=JSON.parse(fs.readFileSync(manifestFile,'utf8'));
    for(const name of fs.readdirSync(root).filter(f=>/^[a-z0-9.-]+\.json$/i.test(f)&&!['manifest.json','results.json'].includes(f)).slice(0,60)){
      try{
        const file=path.join(root,name);if(fs.statSync(file).size>1e6)continue;
        const row=JSON.parse(fs.readFileSync(file,'utf8'));
        if(typeof row.id!=='string'||typeof row.model!=='string'||!['generated','failed'].includes(row.status))continue;
        const lesson=row.lesson?parseInfographic(row.lesson):undefined;
        records.push({run:run.name,startedAt:manifest.startedAt,pipeline:manifest.pipeline||'baseline',id:row.id,model:row.model,prompt:row.prompt,status:row.status,elapsedMs:row.elapsedMs,metrics:row.metrics,error:row.error,lesson});
      }catch{/* Partial files and invalid model output cannot become preview lessons. */}
    }
  }
  return records;
}
