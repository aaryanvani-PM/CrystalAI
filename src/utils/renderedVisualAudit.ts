export interface RenderedAudit {version:1;status:'checked'|'unavailable';issues:Array<{code:string;ids:string[]}>;marks:number;labels:number}
/** Browser measurements supplement server geometry checks with actual laid-out
 * text and curve bounds. Diagnostics are local DOM attributes, never telemetry. */
export function auditRenderedSvg(svg:SVGSVGElement):RenderedAudit{
  const root=svg.getBoundingClientRect();
  const report:RenderedAudit={version:1,status:root.width&&root.height?'checked':'unavailable',issues:[],marks:0,labels:0};
  if(report.status==='unavailable')return report;
  const visible=(el:Element)=>{let node:Element|null=el;while(node&&node!==svg){if(Number(getComputedStyle(node).opacity)<.2||getComputedStyle(node).display==='none')return false;node=node.parentElement;}return true;};
  const outside=(r:DOMRect)=>r.left<root.left-3||r.top<root.top-3||r.right>root.right+3||r.bottom>root.bottom+3;
  const labels=Array.from(svg.querySelectorAll<SVGTextElement>('text[data-label-id]')).filter(visible).map(el=>({id:el.dataset.labelId!,rect:el.getBoundingClientRect()}));
  report.labels=labels.length;
  for(const l of labels)if(outside(l.rect))report.issues.push({code:'label-clipped',ids:[l.id]});
  for(let i=0;i<labels.length;i++)for(let j=i+1;j<labels.length;j++){
    const a=labels[i].rect,b=labels[j].rect,overlap=Math.max(0,Math.min(a.right,b.right)-Math.max(a.left,b.left))*Math.max(0,Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top));
    if(overlap>Math.min(a.width*a.height,b.width*b.height)*.12)report.issues.push({code:'label-overlap',ids:[labels[i].id,labels[j].id]});
  }
  for(const el of svg.querySelectorAll<SVGGElement>('[data-mark-id]')){
    if(!visible(el))continue;report.marks++;const rect=el.getBoundingClientRect();
    if(outside(rect))report.issues.push({code:'shape-clipped',ids:[el.dataset.markId!]});
  }
  report.issues=report.issues.slice(0,30);return report;
}
