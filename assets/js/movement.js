// Road routing and time-based movement. OSRM's public demo server is for light use only.
const OSRM="https://router.project-osrm.org/route/v1/driving/";
export const TIME_SCALE=6; // game runs 6x faster than the estimated drive
export function meters(a,b){const r=Math.PI/180,x=(b[0]-a[0])*r*Math.cos((a[1]+b[1])*r/2),y=(b[1]-a[1])*r;return Math.hypot(x,y)*6371000;}
export async function planRoute(from,to){
  try{
    const res=await fetch(`${OSRM}${from.join(",")};${to.join(",")}?overview=full&geometries=geojson`,{signal:AbortSignal.timeout(6000)});
    const r=(await res.json()).routes[0];
    return {coords:r.geometry.coordinates,seconds:Math.max(r.duration,30),road:true};
  }catch{
    return {coords:[from,to],seconds:Math.max(meters(from,to)*1.3/(25/3.6),30),road:false};
  }
}
export function startTrip(plan){return {...plan,startedAt:Date.now(),duration:plan.seconds*1000/TIME_SCALE};}
export function positionAt(trip,now=Date.now()){
  const f=Math.min(1,Math.max(0,(now-trip.startedAt)/trip.duration)),c=trip.coords;
  const lengths=c.slice(1).map((p,i)=>meters(c[i],p));
  let left=f*lengths.reduce((a,b)=>a+b,0),i=0;
  while(i<lengths.length-1&&left>lengths[i])left-=lengths[i++];
  const t=lengths[i]?Math.min(1,left/lengths[i]):1,a=c[i],b=c[i+1]||a;
  return {lng:a[0]+(b[0]-a[0])*t,lat:a[1]+(b[1]-a[1])*t,done:f>=1,remaining:[[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t],...c.slice(i+1)]};
}
