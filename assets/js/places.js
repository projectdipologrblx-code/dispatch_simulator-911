// Hospitals and police: bundled research data first, then OpenStreetMap (Overpass) for extras.
import {openDB} from "./storage.js";
import {meters} from "./movement.js";
const WEEK=7*864e5,URLS=["https://overpass-api.de/api/interpreter","https://overpass.private.coffee/api/interpreter"];
const QUERY='[out:json][timeout:8];area["name"="Manila"]["boundary"="administrative"]["admin_level"="6"]->.m;nwr["amenity"~"^(hospital|police)$"]["name"](area.m);out center tags;';
async function cache(value){const db=await openDB();return new Promise((res,rej)=>{const tx=db.transaction("state",value?"readwrite":"readonly"),s=tx.objectStore("state"),q=value?s.put(value,"places"):s.get("places");tx.oncomplete=()=>{db.close();res(q.result)};tx.onerror=tx.onabort=()=>rej(tx.error);});}
async function bundled(){const files=[["hospitals","hospital"],["police-stations","police"]];
  const lists=await Promise.all(files.map(async([f,kind])=>(await(await fetch(new URL(`../data/${f}.json`,import.meta.url))).json()).filter(p=>p.lat!=null).map(p=>({kind,name:p.name,lat:p.lat,lng:p.lng,note:`Research data: ${p.coordinateStatus.replaceAll("_"," ")}`}))));
  return lists.flat();}
async function live(){for(const url of URLS){try{
  const res=await fetch(url,{method:"POST",body:new URLSearchParams({data:QUERY}),signal:AbortSignal.timeout(8000)});if(!res.ok)continue;
  const items=(await res.json()).elements.map(e=>({kind:e.tags.amenity,name:e.tags.name,lat:e.lat??e.center?.lat,lng:e.lon??e.center?.lon,note:"OpenStreetMap, unverified"})).filter(p=>p.lat!=null);
  if(items.length)return items;}catch{}}return null;}
// Calls draw() with the bundled points at once, then again with any OpenStreetMap extras.
export async function loadPlaces(draw){
  const base=await bundled().catch(()=>[]);draw(base);
  const saved=await cache().catch(()=>null);let extra=saved?.items;
  if(!saved||Date.now()-saved.at>WEEK){const fresh=await live();if(fresh){extra=fresh;await cache({at:Date.now(),items:fresh}).catch(()=>{});}}
  const added=(extra||[]).filter(p=>!base.some(q=>q.kind===p.kind&&meters([q.lng,q.lat],[p.lng,p.lat])<150));
  if(added.length)draw(added);
}
