import {createShell} from '../shell/src/shell.js';
import {Brushes,Smoother,metrics,distance} from './smoothing.js';
import {decodeTake} from './corpus.js';
const bank=new Brushes();
try {const kept=JSON.parse(localStorage.getItem('smoothingLab.brushes'));for(const id of Object.keys(bank.values))for(const key of ['size','position','pressure','mode']){
 const v=kept?.[id]?.[key];if(key==='mode'?['filter','string'].includes(v):Number.isFinite(v)&&v>=0&&v<=(key==='size'?1000:100)) bank.values[id][key]=v;
}}catch{}
const state={strokes:[],redo:[],revision:0,fg:'#096b70',tool:'brush',paintOrErase:'paint',lag:0,speed:0,view:{zoom:1,angle:0},replaying:false};
let host,shell,canvas,aid,ctx,ax,active=null,replayTimer=0,replayIndex=0,corpus=[],select,play,stop,hint;
const settings=()=>bank.value;
function changed(parts=['all']) {shell?.changed(parts);}
function store(){try{localStorage.setItem('smoothingLab.brushes',JSON.stringify(bank.values));}catch{} }
function slider(path,label,value,min,max,unit=''){return {path,label,value,min,max,unit,step:1,kind:'slider',promoted:true};}
function snapshot(){const b=settings();return {
 stage:'2B',documents:[{id:'lab',name:'Smoothing lab',dirty:state.strokes.length>0}],currentDocumentId:'lab',revision:state.revision,
 tool:state.tool,brushes:[{id:'round',name:'Sketch round',icon:'brush'},{id:'eraser',name:'Careful round',icon:'eraser',erases:false}],currentBrushId:bank.current,paintOrErase:state.paintOrErase,
 settings:[slider('brush.size','Size',b.size,1,1000,'px'),slider('brush.position','Position',b.position,0,100),slider('brush.pressure','Pressure',b.pressure,0,100),{path:'brush.mode',label:'Method',kind:'choice',value:b.mode,options:[{value:'filter',label:'Filtering'},{value:'string',label:'Pulled string'}],promoted:true}],
 color:{fg:state.fg,bg:'#ffffff',favorites:Array(8).fill(null)},
 layers:[{id:'ink',kind:'paint',name:'Experiments',visible:true,locked:false,opacity:1,blend:'normal',changed:state.revision}],currentLayerId:'ink',paper:{color:'#ffffff',visible:true},
 view:state.view,status:[`Lag ${state.lag.toFixed(1)} px`,`Speed ${state.speed.toFixed(0)} px/s`,state.replaying?'Replay · host arrival clock':'Draw · pressure → width'],
 };}
function isEnabled(id){let enabled=false;
 if(id==='edit.undo') enabled=!!state.strokes.length&&!active&&!state.replaying;
 else if(id==='edit.redo') enabled=!!state.redo.length&&!active&&!state.replaying;
 else if(['edit.clear','layer.clear'].includes(id)) enabled=!!state.strokes.length&&!active&&!state.replaying;
 else enabled=['tool.brush','tool.eraser','brush.larger','brush.smaller'].includes(id)||shell?.handles(id)||false;
 return {enabled,reason:enabled?'':'Not available in this smoothing lab'};
}
function run(id){
 if(!isEnabled(id).enabled)return;
 if(id==='tool.brush'||id==='tool.eraser'){state.tool=id==='tool.brush'?'brush':'eraser';bank.select(id==='tool.brush'?'round':'eraser');state.paintOrErase=id==='tool.brush'?'paint':'erase';}
 if(id==='brush.larger')bank.set('size',Math.min(1000,settings().size+1));
 if(id==='brush.smaller')bank.set('size',Math.max(1,settings().size-1));
 if(id==='edit.undo')state.redo.push(state.strokes.pop());
 if(id==='edit.redo')state.strokes.push(state.redo.pop());
 if(['edit.clear','layer.clear'].includes(id)){state.strokes=[];state.redo=[];state.revision++;}
 redraw();changed();store();
}
function setValue(path,value){
 if(active||state.replaying){shell.notice('Finish the stroke or stop replay before changing settings.');changed();return;}
 if(path==='brush.current'){bank.select(value);state.tool='brush';state.paintOrErase='paint';}
 else if(path==='brush.paintOrErase')state.paintOrErase=value;
 else if(path.startsWith('brush.')){
 const key=path.slice(6);if(['size','position','pressure'].includes(key)){const n=Number(value);if(Number.isFinite(n))bank.set(key,Math.max(key==='size'?1:0,Math.min(key==='size'?1000:100,n)));}
 if(key==='mode'&&['filter','string'].includes(value))bank.set(key,value);
 } else if(path==='color.fg')state.fg=value;
 else if(path==='view.zoom'||path==='view.angle'){shell.notice('Replay distances use a fixed 100% view.');}
 store();changed();
}
function dab(context,p,size){if(p.p<=0)return;context.beginPath();context.arc(p.x,p.y,Math.max(.25,size*p.p)/2,0,Math.PI*2);context.fill();}
function drawPath(context,points,size,color,erase=false){
 context.save();context.fillStyle=color;context.globalCompositeOperation=erase?'destination-out':'source-over';let previous=null;
 for(const p of points){if(p.ink===false){previous=null;continue;}
 if(previous){const n=Math.max(1,Math.ceil(distance(previous,p)/.35));for(let i=1;i<=n;i++){const f=i/n;dab(context,{x:previous.x+(p.x-previous.x)*f,y:previous.y+(p.y-previous.y)*f,p:previous.p+(p.p-previous.p)*f},size);}}
 else dab(context,p,size);previous=p;
 }context.restore();
}
function rawPath(context,points){if(!points.length)return;context.save();context.strokeStyle='#929ca6';context.lineWidth=1;context.setLineDash([3,3]);context.beginPath();points.forEach((p,i)=>context[i?'lineTo':'moveTo'](p.x,p.y));context.stroke();context.restore();}
function redraw(){if(!ctx)return;ctx.clearRect(0,0,host.size.width,host.size.height);for(const stroke of [...state.strokes,...(active?[active]:[])]){
 drawPath(ctx,stroke.out,stroke.size,stroke.color,stroke.erase);if(stroke.replay)rawPath(ctx,stroke.raw);
 }drawAid();}
function drawAid(){ax.clearRect(0,0,host.size.width,host.size.height);if(!active||active.config.mode!=='string'||!active.config.position||!active.raw.length)return;
 const p=active.raw.at(-1),q=active.out.at(-1);ax.strokeStyle='#d97817';ax.lineWidth=1;ax.beginPath();ax.arc(q.x,q.y,active.config.position/2,0,Math.PI*2);ax.moveTo(q.x,q.y);ax.lineTo(p.x,p.y);ax.stroke();}
function begin(replay=false){const config={...settings()};active={raw:[],out:[],config,size:config.size,color:state.fg,erase:!replay&&state.paintOrErase==='erase',replay,smoother:new Smoother(config)};}
function add(p){const previous=active.raw.at(-1),out=active.smoother.push(p);active.raw.push(p);active.out.push(out);Object.assign(state,metrics(p,out,previous));}
function finish(){if(!active)return;if(active.raw.length){active.out.push(active.smoother.finish());delete active.smoother;state.strokes.push(active);state.redo=[];state.revision++;}active=null;redraw();changed();}
function sample(e){const r=canvas.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top,p:e.pointerType==='mouse'?.5:Math.max(0,Math.min(1,e.pressure)),t:e.timeStamp};}
let pointer=null;
function attachCanvas(h,s){host=h;shell=s;canvas=document.createElement('canvas');canvas.className='lab-canvas';canvas.setAttribute('aria-label','Draw with pressure');aid=document.createElement('canvas');aid.className='lab-canvas lab-aid';host.el.append(canvas,aid);ctx=canvas.getContext('2d');ax=aid.getContext('2d');
 const resize=()=>{for(const [c,x]of [[canvas,ctx],[aid,ax]]){c.width=host.size.deviceWidth;c.height=host.size.deviceHeight;x.setTransform(host.size.scale,0,0,host.size.scale,0,0);}redraw();};host.onResize(resize);resize();
 canvas.addEventListener('pointerdown',e=>{if(!host.owns(e)||active||state.replaying||e.button!==0||e.pointerType==='touch')return;e.preventDefault();pointer=e.pointerId;begin();add(sample(e));try{canvas.setPointerCapture(pointer);}catch{}redraw();changed(['status']);});
 canvas.addEventListener('pointermove',e=>{if(e.pointerId!==pointer||!active)return;const events=e.getCoalescedEvents?.();for(const p of events?.length?events:[e])add(sample(p));redraw();changed(['status']);});
 for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,e=>{if(e.pointerId!==pointer)return;pointer=null;finish();});
 buildReplayBar();
}
function buildReplayBar(){const bar=document.createElement('div');bar.className='lab-bar';select=document.createElement('select');select.setAttribute('aria-label','Recorded stroke');play=document.createElement('button');play.textContent='Replay';stop=document.createElement('button');stop.textContent='Stop';stop.disabled=true;play.disabled=true;
 const clear=document.createElement('button');clear.textContent='Clear';clear.onclick=()=>run('edit.clear');
 hint=document.createElement('p');hint.className='lab-hint';hint.innerHTML='Draw below, or replay the same stroke at different strengths. <span class="lab-raw">Dashed grey: recorded</span> · <span class="lab-smoothed">Solid: smoothed</span>. 100% scale; replay paths are translated, never resized.';
 const credit=document.createElement('a');credit.href='https://github.com/TheSevenPens/StrokeCorpus';credit.textContent='Stroke Corpus · CC BY 4.0';credit.target='_blank';credit.rel='noreferrer';
 bar.append(select,play,stop,clear,credit,hint);host.el.append(bar);play.onclick=()=>replay(Number(select.value));stop.onclick=stopReplay;
 loadCorpus().catch(e=>{hint.textContent=`Recordings could not load: ${e.message}. Drawing still works.`;});
}
async function loadCorpus(){const catalog=await(await fetch(new URL('../data/catalog.json',import.meta.url))).json();for(const entry of catalog){const take=await(await fetch(new URL('../data/'+entry.file,import.meta.url))).json();for(const [i,points]of decodeTake(take).entries()){if(points.length<3)continue;corpus.push({label:`${entry.label} · ${i+1}`,points});}}
 for(const [i,s]of corpus.entries()){const option=document.createElement('option');option.value=i;option.textContent=s.label;select.append(option);}play.disabled=!corpus.length;}
function stopReplay(){if(!state.replaying)return;cancelAnimationFrame(replayTimer);finish();state.replaying=false;play.disabled=false;stop.disabled=true;changed();}
function replay(index){if(active||state.replaying||!corpus[index])return;
 const points=corpus[index].points,minX=Math.min(...points.map(p=>p.x)),minY=Math.min(...points.map(p=>p.y));
 const translated=points.map(p=>({...p,x:p.x-minX+35,y:p.y-minY+125}));begin(true);state.replaying=true;play.disabled=true;stop.disabled=false;replayIndex=0;const start=performance.now();
 function frame(now){while(replayIndex<translated.length&&translated[replayIndex].t<=now-start)add(translated[replayIndex++]);redraw();changed(['status']);if(replayIndex<translated.length)replayTimer=requestAnimationFrame(frame);else stopReplay();}replayTimer=requestAnimationFrame(frame);
}
export const app={snapshot,isEnabled,run,setValue,attachCanvas,thumbnail:()=>null,keyHeld:()=>{},notes:()=> 'Compare filtering and pulled string with independent pressure smoothing. Strength maps to 1.5 ms per point for filtering, 0.5 px per point for string radius. Catch-up ends at the last contact received; release coordinates are ignored. Replay uses host arrival timing, including batched samples. No automatic speed adaptation. Real pen feel still needs human assessment.',debug:()=>({state,active,corpus:corpus.length}),replay,stopReplay};
window.app=app;window.shell=await createShell({root:document.body,app,stage:'2B'});document.documentElement.dataset.ready='true';
