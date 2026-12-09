import type { IllustrationModel, VectorMark } from '../types/visualLab';
const c = { green:'#34d399', pale:'#a7f3d0', blue:'#38bdf8', yellow:'#fbbf24', rose:'#fb7185', muted:'#52525b', white:'#e4e4e7', dark:'#18181b' };
const path=(id:string,d:string,fill='none',stroke?:string,strokeWidth=3):VectorMark=>({id,type:'path',d,fill,...(stroke?{stroke}:{}),strokeWidth});
const circle=(id:string,cx:number,cy:number,r:number,fill:string,opacity=1):VectorMark=>({id,type:'circle',cx,cy,r,fill,opacity});
const ellipse=(id:string,cx:number,cy:number,rx:number,ry:number,fill:string,opacity=1):VectorMark=>({id,type:'ellipse',cx,cy,rx,ry,fill,opacity});
const text=(id:string,x:number,y:number,value:string,fill=c.white,fontSize=22):VectorMark=>({id,type:'text',x,y,text:value,fill,fontSize,anchor:'middle'});
const rect=(id:string,x:number,y:number,width:number,height:number,fill:string,rx=0):VectorMark=>({id,type:'rect',x,y,width,height,fill,rx});
const label=(id:string,x:number,y:number,value:string)=>text(id,x,y,value,c.white,20);
function illustration(controlLabel:string, states:Array<{label:string;caption:string;marks:VectorMark[]}>):IllustrationModel { return {kind:'illustration',width:600,height:360,controlLabel,states:states.map((s,i)=>({...s,id:`view-${i}`}))}; }
const sun=(dim=false):VectorMark[]=>[circle('sun',85,65,28,c.yellow,dim?.12:1),...Array.from({length:8},(_,i)=>{const a=i*Math.PI/4;return {id:`ray-${i}`,type:'line' as const,x:85+Math.cos(a)*37,y:65+Math.sin(a)*37,x2:85+Math.cos(a)*48,y2:65+Math.sin(a)*48,stroke:c.yellow,opacity:dim?.1:1};})];

export const ILLUSTRATIONS: Record<string,IllustrationModel> = {
  photosynthesis: illustration('Supply light energy', [false,true].map(dark=>({label:dark?'Dark':'Light available',caption:dark?'With no continuing light input, the illustrated photosynthesis pathway cannot be sustained.':'Light energy helps a leaf combine water and carbon dioxide into sugar, releasing oxygen.',marks:[
    ...sun(dark),path('stem','M260 315 Q310 240 370 130','none','#15803d',10),path('leaf','M285 250 C220 120 290 100 420 90 C420 205 370 260 285 250 Z',dark?'#14532d':'#22c55e','#4ade80',3),path('vein','M288 248 L407 102 M326 207 L284 163 M350 177 L388 180','none','#bbf7d0',3),
    path('water','M105 220 C95 242 80 252 80 266 A25 25 0 0 0 130 266 C130 250 115 236 105 220 Z',c.blue),label('water-label',105,317,'Water'),
    circle('co2-a',493,83,15,c.rose),circle('co2-b',515,83,12,c.white),circle('co2-c',471,83,12,c.white),label('co2-label',493,130,'Carbon dioxide'),
    path('energy','M135 80 Q205 75 255 155','none',dark?c.muted:c.yellow,5),
    ...[0,1,2].map(i=>circle(`oxygen-${i}`,455+i*34,dark?245:180-i*22,10,dark?c.muted:c.blue,dark?.2:1)),
    rect('sugar',449,243,56,48,dark?'#27272a':'#fbbf24',9),text('sugar-text',477,275,'Sugar',dark?c.muted:c.dark,16),label('products',480,326,dark?'No new light input':'Sugar + oxygen'),
  ]}))),
  'water-cycle': illustration('Follow a water parcel', ['Evaporate','Condense','Precipitate'].map((phase,index)=>({label:phase,caption:['Surface water can evaporate into the air as vapor.','Vapor can condense into cloud droplets when conditions allow.','Precipitation returns water to the surface; the wider cycle also includes runoff and groundwater.'][index],marks:[
    rect('sky',0,0,600,360,'#082f49'),...sun(false),path('mountains','M320 290 L430 100 L535 290 Z','#64748b'),path('snow','M399 155 L430 100 L463 159 L441 150 L426 170 L414 151 Z','#e2e8f0'),path('ground','M0 283 Q155 245 280 288 Q440 244 600 282 L600 360 L0 360 Z','#14532d'),ellipse('lake',170,300,145,30,'#0284c7'),
    ...[0,1,2].map(i=>ellipse(`cloud-${i}`,340+i*40,70+(i%2)*10,45,28,index===0?'#64748b':'#e0f2fe')),
    ...[0,1,2].map(i=>({...path(`vapor-${i}`,`M${100+i*40} 260 Q${70+i*40} 220 ${110+i*40} 185 Q${140+i*40} 145 ${125+i*40} 110`,'none',c.blue,5),opacity:index===0?1:.15})),
    ...Array.from({length:8},(_,i)=>({...path(`rain-${i}`,`M${320+i%4*28} ${130+Math.floor(i/4)*55} l-12 30`,'none',c.blue,4),opacity:index===2?1:.08})),
    text('phase',160,205,phase,c.pale,25),label('cloud-label',390,35,'Cloud droplets'),label('lake-label',170,345,'Surface water'),
  ]}))),
  greenhouse: illustration('Change infrared interaction',[false,true].map(absorb=>({label:absorb?'Absorb and emit':'Transparent comparison',caption:absorb?'Greenhouse gases absorb and emit infrared energy, including downward and toward space.':'A hypothetical comparison: outgoing infrared passes through without atmospheric absorption.',marks:[
    rect('space',0,0,600,360,'#090f25'),...Array.from({length:12},(_,i)=>circle(`star-${i}`,25+i*49,25+(i%3)*23,2,'#94a3b8')),
    ellipse('atmosphere',300,360,265,235,'#38bdf8',absorb?.17:.03),ellipse('earth',300,365,220,155,'#0369a1'),path('land','M120 283 L175 245 L210 260 L235 226 L289 250 L270 295 L315 320 L277 355 L160 350 Z','#22c55e'),
    path('surface-ray','M260 250 Q225 220 265 180 Q305 140 270 110','none',c.rose,6),
    {...path('escape','M270 110 Q240 70 285 20','none',c.rose,5),opacity:absorb?.3:1},
    {...path('downward','M285 110 Q350 145 325 225 M315 213 L325 225 L338 211','none',c.yellow,5),opacity:absorb?1:0},
    {...path('upward','M295 110 Q355 80 350 20 M340 33 L350 20 L362 32','none',c.yellow,5),opacity:absorb?1:0},
    ...[0,1,2,3,4].map(i=>circle(`gas-${i}`,140+i*75,140-Math.sin(i/4*Math.PI)*35,8,c.blue,absorb?1:.1)),
    label('earth-label',440,310,'Earth'),text('infrared',130,218,'Infrared',c.rose,22),text('gas-label',420,155,absorb?'Absorb + emit':'No absorption',c.blue,20),
  ]}))),
  circuit: illustration('Open or close the switch',[true,false].map(closed=>({label:closed?'Closed switch':'Open switch',caption:closed?'A complete conducting loop allows current and the bulb transfers electrical energy into light and heat.':'The switch breaks the conducting loop. Steady current stops and the bulb goes out.',marks:[
    path('wire','M135 165 L135 75 L270 75 M340 75 L465 75 L465 165 M465 235 L465 295 L135 295 L135 215','none',closed?c.green:c.muted,6),
    path('battery-long','M103 175 L167 175','none',c.white,7),path('battery-short','M116 205 L154 205','none',c.white,7),text('positive',82,180,'+',c.white,24),
    circle('contact-a',275,75,6,c.white),circle('contact-b',335,75,6,c.white),path('switch',closed?'M275 75 L335 75':'M275 75 L322 34','none',c.white,7),
    circle('glow',465,195,65,c.yellow,closed?.15:0),circle('bulb',465,195,38,closed?'#fde68a':'#27272a'),path('filament','M450 222 L450 194 L480 194 L480 222','none',closed?'#b45309':c.muted,4),
    ...[0,1,2,3].map(i=>circle(`charge-${i}`,[200,410,340,135][i],[75,295,295,120][i],5,closed?c.green:c.muted,closed?1:.2)),
    label('battery-label',130,340,'Battery'),label('switch-label',305,120,'Switch'),label('bulb-label',470,340,closed?'Bulb lit':'Bulb off'),
  ]}))),
  caffeine: illustration('Add or remove caffeine',[false,true].map(blocked=>({label:blocked?'Caffeine present':'Without caffeine',caption:blocked?'Caffeine occupies adenosine receptors and can mask sleepiness; it does not replace sleep.':'Adenosine receptor signaling contributes to the drive for sleep.',marks:[
    path('cell','M110 280 C125 165 200 125 300 145 C425 115 485 190 500 280 Z','#172554','#818cf8',3),
    ...[0,1,2].map(i=>path(`receptor-${i}`,`M${195+i*85} 164 v35 q15 22 30 0 v-35`,'none',c.pale,7)),
    ...[0,1,2].map(i=>circle(`adenosine-${i}`,210+i*85,blocked?83-i%2*20:174,12,c.blue)),
    ...[0,1,2].map(i=>({...path(`caffeine-${i}`,`M${198+i*85} 168 l24 0 l-12 23 Z`,c.yellow),opacity:blocked?1:0})),
    ...[0,1,2].map(i=>circle(`signal-${i}`,215+i*85,247,7,c.green,blocked?.12:1)),
    text('adenosine-label',295,45,'Adenosine',c.blue,24),text('receptor-label',300,320,'Receptor sites on a cell',c.pale,22),
    text('caffeine-label',470,120,blocked?'Caffeine':'',c.yellow,22),text('signal-label',300,355,blocked?'Signal blocked at these sites':'Sleepiness signaling',blocked?c.yellow:c.green,22),
  ]}))),
  sleep: illustration('Explore sleep pressure',['After waking','Later awake','After sleep'].map((stage,i)=>({label:stage,caption:['Sleep pressure is relatively lower after sleep; the body clock provides a separate timing signal.','Time awake builds sleep pressure while the circadian clock continues its cycle.','Sleep reduces sleep pressure; this schematic does not predict an individual sleep outcome.'][i],marks:[
    circle('clock-face',135,145,85,'#172554'),circle('clock-ring',135,145,77,'#09090b'),
    ...Array.from({length:12},(_,j)=>{const a=j*Math.PI/6;return circle(`tick-${j}`,135+Math.sin(a)*67,145-Math.cos(a)*67,3,c.white);}),
    path('hand',i===1?'M135 145 L95 107':'M135 145 L175 107','none',c.yellow,5),circle('pivot',135,145,7,c.yellow),
    text('clock-label',135,270,'Body clock',c.white,24),text('clock-note',135,303,'Separate timing signal',c.muted,18),
    path('axes','M285 70 L285 245 L565 245','none',c.muted,2),
    path('pressure','M295 225 Q365 195 420 135 Q470 85 550 65','none',c.yellow,5),
    circle('position',i===1?510:310,i===1?84:217,10,c.yellow),
    text('pressure-label',430,35,'Sleep pressure',c.yellow,24),text('pressure-low',322,277,'Lower',c.white,18),text('pressure-high',538,277,'Higher',c.white,18),text('pressure-note',430,321,'Schematic · no measured scale',c.muted,17),
  ]}))),
  habits: illustration('Practice the routine',['Plan a cue','Try the action','Repeat and adjust'].map((stage,index)=>({label:stage,caption:['Link a concrete cue, such as finishing lunch, with a manageable action.','Try the short walk when the cue occurs; the action still requires a choice.','Repeated practice and adjustments can make a routine easier to maintain; no fixed deadline is implied.'][index],marks:[
    rect('calendar',45,90,510,205,'#18181b',18),rect('calendar-header',45,90,510,42,'#064e3b',18),text('calendar-title',300,120,'After lunch → a short walk',c.pale,22),
    ...['Mon','Tue','Wed','Thu','Fri'].flatMap((day,i)=>[text(`day-${i}`,100+i*100,165,day,c.white,20),rect(`cell-${i}`,70+i*100,185,60,65,i<(index===0?0:index===1?1:4)?'#065f46':'#27272a',9),... (i<(index===0?0:index===1?1:4)?[path(`check-${i}`,`M${84+i*100} 216 l10 10 l20 -25`,'none',c.green,5)]:[])]),
    text('title',300,45,'Build a repeatable routine',c.white,25),text('note',300,335,'An illustrative calendar, not a health score',c.muted,18),
  ]}))),
  vaccines: illustration('Follow immune learning',['Recognize','Respond','Remember'].map((stage,index)=>({label:stage,caption:['Immune cells recognize a vaccine target; different vaccine types present that target in different ways.','The immune response can develop target-specific defenses, including antibodies.','Some cells retain recognition, helping the immune system respond on a later encounter.'][index],marks:[
    circle('cell',390,180,95,index===2?'#064e3b':'#172554'),circle('nucleus',405,190,38,'#4338ca'),
    circle('target',160,160,40,c.rose,index===2?.15:1),...Array.from({length:10},(_,j)=>{const a=j*Math.PI/5;return {...path(`spike-${j}`,`M${160+Math.cos(a)*38} ${160+Math.sin(a)*38} L${160+Math.cos(a)*53} ${160+Math.sin(a)*53}`,'none',c.rose,5),opacity:index===2?.15:1};}),
    ...Array.from({length:index===0?1:4},(_,i)=>path(`antibody-${i}`,`M${230+i*47} ${95+i%2*85} l0 -25 m0 8 l-15 -15 m15 15 l15 -15`,'none',c.yellow,5)),
    ...Array.from({length:index===2?3:0},(_,i)=>circle(`memory-${i}`,310+i*65,285,18,c.green)),
    text('target-label',150,260,'Vaccine target',c.rose,23),text('cell-label',400,65,'Immune cell',c.white,23),text('stage-label',400,335,index===2?'Recognition retained':index===1?'Developing defenses':'Recognition begins',c.pale,22),
  ]}))),
};
