export const distance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
export const responseMs = strength => 1.5 * strength;
// Exact first-order response to a linear ramp between reports. Milliseconds, document pixels.
function filter(previous, start, end, dt, tau) {
  if (!tau) return end;
  if (dt <= 0) return previous;
  const a = -Math.expm1(-dt/tau);
  return previous + (start-previous)*a + (end-start)*(1-tau*a/dt);
}
export class Smoother {
  constructor({position=6, pressure=20, mode='filter'}={}, fault='') {
    Object.assign(this,{position,pressure,mode,fault});
  }
  push(raw) {
    let position=this.position;
    if(this.fault==='neverOff' && !position) position=30;
    if(this.fault==='coupled' && this.pressure) position=this.pressure;
    if(this.fault==='noEffect') position=0;
    if(!this.raw) {this.raw={...raw}; this.out={...raw};return {...this.out, ink:this.mode!=='string'||!position};}
    const dt=Math.max(0,raw.t-this.raw.t);
    const tau=this.fault==='roundCorner'?600:responseMs(position);
    const out={...raw};
    for(const axis of ['x','y']) {
      out[axis]=this.fault==='sampleRate' && tau ? this.out[axis]+(raw[axis]-this.out[axis])*0.1 : filter(this.out[axis],this.raw[axis],raw[axis],dt,tau);
    }
    out.ink=true;
    if(this.mode==='string' && position) {
      const radius=position/2, d=distance(raw,this.out), f=d>radius ? (d-radius)/d : 0;
      out.x=this.out.x+(raw.x-this.out.x)*f;out.y=this.out.y+(raw.y-this.out.y)*f;out.ink=d>radius;
    }
    out.p=filter(this.out.p,this.raw.p,raw.p,dt,responseMs(this.pressure));
    this.raw={...raw};this.out={...out};return out;
  }
  finish() {
    if(!this.out) return null;
    return this.fault==='shortEnd'?{...this.out}: {...this.out,x:this.raw.x,y:this.raw.y,ink:true};
  }
}
export function metrics(raw,out,previous,fault='') {
  return {lag:fault==='timeLag'?responseMs(50):distance(raw,out),speed:previous && raw.t>previous.t?distance(raw,previous)*1000/(raw.t-previous.t):0};
}
export class Brushes {
  constructor(fault='') {
    this.fault=fault;this.current='round';
    this.values={round:{size:12,position:6,pressure:20,mode:'filter'},eraser:{size:24,position:60,pressure:40,mode:'filter'}};
  }
  get value(){return this.values[this.fault==='globalBrush'?'round':this.current];}
  select(id){if(id in this.values)this.current=id;}
  set(key,value){this.value[key]=value;}
}
export function processStroke(points,settings,fault='') {
  const smoother=new Smoother(settings,fault), path=points.map(p=>smoother.push(p));
  if(points.length) path.push(smoother.finish());
  return path;
}
