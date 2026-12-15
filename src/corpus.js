// Only the bundled recordings are supported: desktop physical pixels, contact readings, host clock.
export function decodeTake(take) {
  const index=Object.fromEntries(take.columns.map((name,i)=>[name,i]));
  if(index.arrived===undefined) throw Error('This replay needs a host arrival clock.');
  if(!take.device.fullScalePressure) throw Error('Pressure scale is missing.');
  return take.strokes.map(stroke=>{
    const points=stroke.readings.map(row=>({x:row[index.x],y:row[index.y],t:row[index.arrived]/1000,p:row[index.pressure]/take.device.fullScalePressure}));
    if(!points.length)return points;
    const t0=points[0].t;
    return points.map(p=>({...p,t:Math.max(0,p.t-t0)}));
  }).filter(s=>s.length);
}
