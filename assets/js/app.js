import {loadStations,seedIncidents} from "./data.js";
import {loadPlaces} from "./places.js";
import {buildUnits,shortfall,FLEET_VERSION} from "./fleet.js";
import {saveState,loadState,requestPersistence} from "./storage.js";
import {createMap} from "./map.js";
import {planRoute,startTrip,positionAt,meters,TIME_SCALE} from "./movement.js";
const $=id=>document.getElementById(id);
let stations=[],canSave=true,incidents=[],units=[],selectedIncident=null,selectedUnit=null,radio=[],ready=false;
const cleared=new WeakSet(); // entries hidden by "Clear view" (still saved)
const mapUI=createMap();
const now=()=>new Date().toLocaleTimeString("en-PH",{hour12:false});
function toast(msg){$("toast").textContent=msg;$("toast").classList.add("show");setTimeout(()=>$("toast").classList.remove("show"),2200)}
function log(sender,message,player=false){radio.unshift({time:now(),sender,message,player});radio=radio.slice(0,80);renderRadio();}
function renderRadio(){$("radioLog").innerHTML=radio.filter(r=>!cleared.has(r)).map(r=>`<div class="radio-entry ${r.player?"player":""}"><span class="radio-time">${r.time}</span><b>${escapeHTML(r.sender)}</b><span>${escapeHTML(r.message)}</span></div>`).join("");}
function escapeHTML(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function renderCalls(){$("callCount").textContent=incidents.filter(i=>i.status!=="Closed").length;$("callList").innerHTML=incidents.filter(i=>i.status!=="Closed").map(i=>`<button class="call-card ${selectedIncident===i.id?"selected":""}" data-id="${i.id}"><div class="card-top"><strong>${escapeHTML(i.title)}</strong><span class="tag ${i.severity.toLowerCase()}">${i.severity}</span></div><p>${escapeHTML(i.location)} • ${i.id}</p><span class="muted">${i.status} · ${i.type.toUpperCase()}</span></button>`).join("")||'<div class="empty-state">No active calls. Create a new emergency report.</div>';document.querySelectorAll(".call-card").forEach(b=>b.onclick=()=>selectIncident(b.dataset.id));}
const current=()=>incidents.find(x=>x.id===selectedIncident);
const away=(p,i)=>meters([p.lng,p.lat],[i.lng,i.lat]);
function renderUnits(){const i=current(),list=$("unitList"),top=list.scrollTop;const rank=u=>(u.status==="Available"?0:u.incidentId?-1:1)*1e7+(i&&u.lat!=null?away(u,i):0);$("unitCount").textContent=units.filter(u=>u.status==="Available").length+" available";list.innerHTML=[...units].sort((a,b)=>rank(a)-rank(b)).map(u=>`<button class="unit-card ${selectedUnit===u.id?"selected":""}" data-id="${u.id}"><div><strong>${escapeHTML(u.name)}</strong><small>${escapeHTML(u.stationName)} · crew ${u.crew}${i&&u.lat!=null?` · ${(away(u,i)/1000).toFixed(1)} km direct`:""}</small></div><span class="unit-status ${u.status!=="Available"?"busy":""}">${u.status}</span></button>`).join("");list.scrollTop=top;list.querySelectorAll(".unit-card").forEach(b=>b.onclick=()=>{selectedUnit=b.dataset.id;renderUnits();renderDetails();});}
const needText=list=>list.map(([k,v])=>`${v} × ${k}`).join(", ");
function requestResources(i,from){const short=shortfall(i,units);if(!short.length)return;const near=short.map(([k])=>units.filter(u=>u.status==="Available"&&u.can.includes(k)).sort((a,b)=>away(a,i)-away(b,i))[0]).filter(Boolean);log(from,`Requesting ${needText(short)}.${near.length?" Nearest available: "+[...new Set(near.map(u=>`${u.name} (${u.stationName})`))].join(", ")+".":" None available."}`);}
function stationHTML(s){return `<strong>${escapeHTML(s.name)}</strong><br>${escapeHTML(s.agency)}<br>${escapeHTML(s.address||"Address not listed")}<br><em>Location: ${escapeHTML(String(s.verification_status).replaceAll("_"," "))}, ${escapeHTML(s.confidence||"unrated")} confidence. Not officially confirmed.</em><br><b>Fictional game resources</b><ul>${units.filter(u=>u.station===s.id).map(u=>`<li>${escapeHTML(u.name)}, crew ${u.crew}: ${u.can.join(", ")}. No ${u.cannot.join(", ")}. ${u.status}</li>`).join("")}</ul>`;}
function renderDetails(){const i=incidents.find(x=>x.id===selectedIncident);$("dispatchBtn").disabled=!i||i.status==="Closed"||!selectedUnit||units.find(u=>u.id===selectedUnit)?.status!=="Available";$("closeIncidentBtn").disabled=!i||i.status==="Closed";if(!i){$("detailTitle").textContent="No incident selected";$("detailPriority").textContent="—";$("incidentDetails").className="incident-details empty-state";$("incidentDetails").textContent="Select an incident from the call queue or map.";drawRoutes();return;}$("detailTitle").textContent=i.title;$("detailPriority").textContent=i.severity.toUpperCase();$("incidentDetails").className="incident-details";$("incidentDetails").innerHTML=`<div><strong>${escapeHTML(i.location)}</strong><p>${escapeHTML(i.description)}</p><span class="muted">${i.id} · ${i.status}</span><div class="detail-grid"><div class="detail-box"><small>INCIDENT TYPE</small><strong>${i.type.toUpperCase()}</strong></div><div class="detail-box"><small>UNITS ASSIGNED</small><strong>${units.filter(u=>u.incidentId===i.id).length}</strong></div><div class="detail-box"><small>STILL NEEDED</small><strong>${needText(shortfall(i,units))||"Covered"}</strong></div></div></div>`;drawRoutes();}
function drawRoutes(){mapUI.drawRoutes(units.filter(u=>u.trip).map(u=>positionAt(u.trip).remaining));}
function selectIncident(id){selectedIncident=id;selectedUnit=null;renderCalls();renderUnits();renderDetails();const i=incidents.find(x=>x.id===id);mapUI.map.flyTo({center:[i.lng,i.lat],zoom:14});}
function renderMap(){mapUI.drawStations(stations,stationHTML);mapUI.drawUnits(units);mapUI.drawIncidents(incidents,selectIncident);}
function snapshot(){return {fleetVersion:FLEET_VERSION,incidents,units,radio,selectedIncident};}
async function persist(quiet){if(!ready)return;if(!canSave)return toast("Saving is off: the existing save could not be read. Reload to retry.");try{await saveState(snapshot());if(quiet!==true)toast("Campaign saved locally");}catch(e){toast("Save failed: "+e.message)}}
function makeIncident(type,location,description,severity){const spots=[{lng:120.9765,lat:14.6132},{lng:120.982,lat:14.5818},{lng:120.993,lat:14.6001},{lng:120.968,lat:14.598},{lng:120.985,lat:14.606}];const p=spots[Math.floor(Math.random()*spots.length)];let n;do n=1000+Math.floor(Math.random()*8999);while(incidents.some(x=>x.id==="INC-"+n));return{id:"INC-"+n,type,title:({fire:"Reported structural fire",medical:"Medical emergency",collision:"Road collision",rescue:"Rescue request",flood:"Flooding report",hazmat:"Hazardous material report"})[type],location,description,severity,lng:p.lng+(Math.random()-.5)*.004,lat:p.lat+(Math.random()-.5)*.004,status:"Open",createdAt:Date.now(),progress:0};}
$("newCallBtn").onclick=()=>$("callDialog").showModal();
document.querySelectorAll("[data-close]").forEach(b=>b.onclick=()=>$("callDialog").close());
$("callForm").addEventListener("submit",e=>{e.preventDefault();if(!ready)return;const i=makeIncident($("newType").value,$("newLocation").value,$("newDescription").value,$("newSeverity").value);incidents.unshift(i);log("CALL TAKER",`New ${i.type} report received for ${i.location}. Initial severity: ${i.severity}.`);$("callDialog").close();selectIncident(i.id);renderMap();persist();});
const eta=t=>Math.max(1,Math.round(t.seconds/60));
const via=t=>t.road?"by road":"straight-line estimate, routing unavailable";
function refresh(){renderCalls();renderUnits();renderDetails();renderMap();}
$("dispatchBtn").onclick=async()=>{const i=incidents.find(x=>x.id===selectedIncident),u=units.find(x=>x.id===selectedUnit);if(!i||!u||u.status!=="Available")return;u.status="Responding";u.incidentId=i.id;if(i.status==="Open")i.status="Dispatched";log("DISPATCH",`${u.name}, respond to ${i.location} for ${i.title}. Acknowledge.`);refresh();await send(u,i);};
async function send(u,i){const plan=await planRoute([u.lng,u.lat],[i.lng,i.lat]);if(u.incidentId!==i.id||u.status!=="Responding")return;u.trip=startTrip(plan);u.trip.startedAt+=u.turnout*1000/TIME_SCALE;log(u.name,`Copy. En route to ${i.location}, ETA about ${eta(plan)} min (${via(plan)}).`);refresh();persist(true);}
async function recall(u){const home=u.home;u.status="Returning";delete u.incidentId;delete u.trip;const plan=await planRoute([u.lng,u.lat],[home.lng,home.lat]);u.trip=startTrip(plan);log(u.name,`Returning to station, about ${eta(plan)} min.`);refresh();persist(true);}
$("closeIncidentBtn").onclick=()=>{const i=incidents.find(x=>x.id===selectedIncident);if(!i)return;i.status="Closed";log("DISPATCH",`${i.id} closed. Assigned units return to station.`);units.filter(u=>u.incidentId===i.id).forEach(recall);refresh();persist();};
function tick(){let changed=false,moving=false;for(const u of units){if(!u.trip)continue;moving=true;const p=positionAt(u.trip);u.lng=p.lng;u.lat=p.lat;if(!p.done)continue;delete u.trip;changed=true;if(u.status==="Responding"){u.status="On scene";const i=incidents.find(x=>x.id===u.incidentId);if(i){i.status="On scene";log(u.name,`On scene at ${i.location}. Conducting initial assessment.`);requestResources(i,u.name);}}else{u.status="Available";if(u.home){u.lng=u.home.lng;u.lat=u.home.lat;}log(u.name,"Back at station and available.");}}if(moving){mapUI.drawUnits(units);drawRoutes();}if(changed){refresh();persist(true);}}
$("radioForm").onsubmit=e=>{e.preventDefault();if(!ready)return;const msg=$("radioInput").value.trim();if(!msg)return;log("DISPATCH",msg,true);$("radioInput").value="";persist();};
$("clearRadioBtn").onclick=()=>{radio.forEach(r=>cleared.add(r));renderRadio();};
$("saveBtn").onclick=persist;
$("fitBtn").onclick=()=>mapUI.fit(units.filter(u=>u.lat!=null));
$("layerBtn").onclick=()=>toast(!mapUI.available?"Map unavailable":mapUI.toggleStreets()?"Street overlay on":"Satellite only");
$("menuBtn").onclick=()=>toast(`Saved on this device. Travel runs at ${TIME_SCALE}x.`);
$("clock").textContent=now();setInterval(()=>$("clock").textContent=now(),1000);
async function init(){
 let saved=null;try{saved=await loadState();}catch{canSave=false;toast("Could not read your save. Saving is off so it isn't overwritten.");}
 try{stations=await loadStations();}catch(e){canSave=false;$("loading")?.remove();toast(e.message+". Reload while online.");return;}
 const current_=saved?.fleetVersion===FLEET_VERSION;
 incidents=saved?.incidents??structuredClone(seedIncidents);units=current_?saved.units:buildUnits(stations);
 radio=saved?.radio??[];if(saved&&!current_){incidents.forEach(i=>{if(i.status!=="Closed")i.status="Open";});radio=[];}if(saved&&!current_)log("SYSTEM","Station roster updated. Open incidents need units dispatched again.");selectedIncident=saved?.selectedIncident??null;
 if(!saved)log("SYSTEM","Manila dispatch console online. Local campaign initialized.");
 // Saves from the first build, or closed mid-routing, can hold units with no trip.
 for(const u of units){if(u.trip)continue;const i=incidents.find(x=>x.id===u.incidentId);if(u.status==="Responding"&&i)send(u,i);else if(u.status==="Returning")recall(u);}
 refresh();renderRadio();mapUI.map.once("load",drawRoutes);setInterval(tick,500);requestPersistence();
 ready=true;$("newCallBtn").disabled=$("saveBtn").disabled=false;$("loading")?.remove();
 // Optional reference points load in the background so third-party services never block play.
 loadPlaces(mapUI.drawPlaces).catch(()=>toast("Hospital and police data unavailable"));
}
init();
if("serviceWorker"in navigator&&location.protocol!=="file:")window.addEventListener("load",()=>navigator.serviceWorker.register("./service-worker.js").catch(()=>{}));