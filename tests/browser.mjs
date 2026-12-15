import {chromium} from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml'};
const root=process.cwd();
const server=http.createServer((q,r)=>{let name=decodeURIComponent(new URL(q.url,'http://x').pathname).replace(/^\/codex-smoothing-pilot/,'');if(name.endsWith('/'))name+='index.html';const file=path.resolve(root,'.'+name);if(!file.startsWith(root+path.sep)){r.writeHead(403).end();return;}fs.readFile(file,(e,b)=>{if(e)r.writeHead(404).end();else r.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream'}).end(b);});});
await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
const base=`http://127.0.0.1:${server.address().port}`;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']});
const page=await browser.newPage({viewport:{width:1240,height:800}}),errors=[];
page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
const checks=[];
try {
 for(const route of ['/','/codex-smoothing-pilot/']){
 await page.goto(base+route);await page.waitForFunction(()=>document.documentElement.dataset.ready&&app.debug().corpus>0);checks.push(`Static load ${route}`);
 }
 await page.getByRole('slider',{name:'Position',exact:true}).fill('83');await page.getByRole('slider',{name:'Pressure',exact:true}).fill('17');
 await page.getByRole('button',{name:'Careful round',exact:true}).click();
 await page.waitForFunction(()=>app.snapshot().currentBrushId==='eraser'&&document.querySelector('input[type=range][aria-label=Position]')?.value==='60');
 assert.equal(await page.getByRole('slider',{name:'Position',exact:true}).inputValue(),'60');
 await page.getByRole('slider',{name:'Pressure',exact:true}).fill('74');
 await page.getByRole('button',{name:'Sketch round',exact:true}).click();
 await page.waitForFunction(()=>document.querySelector('input[type=range][aria-label=Position]')?.value==='83');
 assert.equal(await page.getByRole('slider',{name:'Position',exact:true}).inputValue(),'83');
 assert.equal(await page.getByRole('slider',{name:'Pressure',exact:true}).inputValue(),'17');
 await page.reload();await page.waitForFunction(()=>document.documentElement.dataset.ready&&app.debug().corpus>0);
 await page.waitForFunction(()=>document.querySelector('input[type=range][aria-label=Position]')?.value==='83');
 assert.equal(await page.getByRole('slider',{name:'Position',exact:true}).inputValue(),'83');checks.push('Independent settings in shell and across reload');
 const draw=async ({pressure=.5,x=90,y=300,dx=180,mode='filter',position=0,cancel=false}={})=>page.evaluate(({pressure,x,y,dx,mode,position,cancel})=>{
 app.setValue('brush.current','round');app.setValue('brush.size',24);app.setValue('brush.position',position);app.setValue('brush.pressure',0);app.setValue('brush.mode',mode);
 const canvas=document.querySelector('.lab-canvas'),r=canvas.getBoundingClientRect();
 function event(type,sx,sy,p){canvas.dispatchEvent(new PointerEvent(type,{bubbles:true,pointerType:'pen',pointerId:41,button:0,buttons:type==='pointerup'?0:1,clientX:r.x+sx,clientY:r.y+sy,pressure:p}));}
 event('pointerdown',x,y,pressure);for(let i=1;i<=20;i++)event('pointermove',x+dx*i/20,y,pressure);
 event(cancel?'pointercancel':'pointerup',x+dx+200,y+200,0);
 const s=app.debug().state.strokes.at(-1);return {end:s.out.at(-1),last:s.raw.at(-1),count:app.debug().state.strokes.length};
 },{pressure,x,y,dx,mode,position,cancel});
 const end=await draw({position:80});assert.equal(end.end.x,end.last.x);assert.equal(end.end.y,end.last.y);checks.push('Last contact endpoint; release coordinates ignored');
 await page.evaluate(()=>app.run('edit.clear'));
 await draw({pressure:.2,y:300});await draw({pressure:.8,y:400});
 const widths=await page.evaluate(()=>{const c=document.querySelector('.lab-canvas'),ctx=c.getContext('2d');return [300,400].map(y=>{let n=0;for(let yy=y-20;yy<y+20;yy++)if(ctx.getImageData(150,yy,1,1).data[3]>0)n++;return n;});});
 assert.ok(widths[1]>widths[0]*2);checks.push('Pressure changes raster diameter');
 const count=await page.evaluate(()=>app.debug().state.strokes.length);await page.keyboard.press('Control+z');assert.equal(await page.evaluate(()=>app.debug().state.strokes.length),count-1);await page.keyboard.press('Control+Shift+z');assert.equal(await page.evaluate(()=>app.debug().state.strokes.length),count);checks.push('Undo and redo through shell shortcuts');
 const cancelled=await draw({cancel:true});assert.equal(cancelled.end.x,cancelled.last.x);checks.push('Cancellation finishes last contact');
 await page.evaluate(()=>{app.run('edit.clear');app.setValue('brush.mode','string');app.setValue('brush.position',80);});
 const box=await page.locator('.lab-canvas').first().boundingBox();await page.mouse.move(box.x+100,box.y+350);await page.mouse.down();await page.mouse.move(box.x+130,box.y+350);
 const aid=await page.evaluate(()=>{const c=document.querySelector('.lab-aid');return c.getContext('2d').getImageData(0,0,c.width,c.height).data.some((v,i)=>i%4===3&&v>0);});assert.ok(aid);await page.mouse.up();checks.push('Pulled string tether visibly rendered');
 await page.evaluate(()=>{app.run('edit.clear');app.setValue('brush.mode','filter');app.setValue('brush.position',80);});
 const started=Date.now();await page.getByRole('button',{name:'Replay',exact:true}).click();await page.waitForFunction(()=>app.debug().state.replaying);await page.waitForFunction(()=>!app.debug().state.replaying);
 assert.ok(Date.now()-started>=150);
 const replay=await page.evaluate(()=>{const s=app.debug().state.strokes.at(-1);return {replay:s.replay,points:s.raw.length,different:s.raw.some((p,i)=>Math.hypot(p.x-s.out[i].x,p.y-s.out[i].y)>.1),end:s.out.at(-1),last:s.raw.at(-1)};});assert.ok(replay.replay&&replay.points>3&&replay.different);assert.equal(replay.end.x,replay.last.x);checks.push('Timed corpus replay shows recorded and smoothed paths');
 await page.getByRole('button',{name:'Replay',exact:true}).click();await page.getByRole('button',{name:'Stop',exact:true}).click();assert.equal(await page.evaluate(()=>app.debug().state.replaying),false);checks.push('Replay can be stopped');
 await page.screenshot({path:'results/app.png'});assert.deepEqual(errors,[]);checks.push('No browser errors');
 fs.writeFileSync('results/browser.json',JSON.stringify({date:new Date().toISOString(),checks,widths,pass:true},null,2)+'\n');console.log(checks.join('\n'));
}finally{await browser.close();server.close();}
