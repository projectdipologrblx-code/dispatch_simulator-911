// FICTIONAL gameplay resources. Nothing here describes a real inventory. Edit TYPES and FLEET to tune.
export const FLEET_VERSION=2;
export const TYPES={ // turnout is game seconds before the vehicle leaves
  engine:{label:"Fire engine",crew:5,turnout:5,can:["suppression","search"],cannot:["patient transport"]},
  light:{label:"Light pumper",crew:4,turnout:9,can:["suppression"],cannot:["heavy rescue","high-rise attack"]},
  tanker:{label:"Water tanker",crew:2,turnout:8,can:["water supply"],cannot:["interior search"]},
  rescue:{label:"Rescue vehicle",crew:5,turnout:7,can:["rescue","search","hazmat isolation"],cannot:["sustained suppression"]},
  ambulance:{label:"Ambulance",crew:3,turnout:4,can:["medical"],cannot:["suppression"]},
  police:{label:"Police patrol",crew:2,turnout:4,can:["police"],cannot:["suppression","extrication"]},
};
// Station id -> vehicle types. A "!" suffix means out of service at campaign start.
const FLEET={
  bfp_tondo:["engine","tanker","ambulance"],bfp_intramuros:["engine","ambulance"],bfp_arroceros:["engine","rescue","ambulance"],
  bfp_malacanang:["engine","rescue"],bfp_paco:["engine","tanker"],bfp_san_nicolas:["engine","ambulance"],bfp_santa_mesa:["engine","tanker!"],
  vfb_arranque:["light","ambulance"],vfb_binondo_paco:["light","light","tanker"],vfb_paco:["light"],vfb_chinatown:["light","ambulance"],
  vfb_central_tondo:["light","tanker"],vfb_dagupan:["light"],vfb_west_tondo:["light","rescue!"],vfb_north_tondo:["light","tanker"],
  vfb_ogt:["light"],vfb_new_market:["tanker"],vfb_hometown:["light"],vfb_setba:["light","ambulance!"],vfb_dj_zone31:["light"],
};
// Police origin is not in the fire dataset: MPD headquarters, single map reference.
const POLICE={id:"mpd_hq",name:"Manila Police District HQ",lat:14.58366,lng:120.98628};
export function buildUnits(stations){
  const count={};
  const make=(s,spec,agency)=>{const type=spec.replace("!",""),t=TYPES[type],n=count[type]=(count[type]||0)+1;
    const volunteer=agency==="Volunteer";
    return {id:`${type}-${n}`,type,name:`${t.label} ${n}`,kind:t.label,agency,station:s.id,stationName:s.name,
      crew:volunteer?Math.max(2,t.crew-1):t.crew,turnout:volunteer?t.turnout+6:t.turnout,can:t.can,cannot:t.cannot,
      home:s.lat==null?null:{lng:s.lng,lat:s.lat},lng:s.lng,lat:s.lat,
      status:s.lat==null?"No map position":spec.endsWith("!")?"Out of service":"Available"};};
  const units=stations.flatMap(s=>(FLEET[s.id]||["light"]).map(x=>make(s,x,s.type)));
  return [...units,make(POLICE,"police","PNP"),make(POLICE,"police","PNP")];
}
const NEEDS={fire:{suppression:2,"water supply":1},medical:{medical:1},collision:{police:1,medical:1},rescue:{rescue:1},flood:{rescue:1},hazmat:{"hazmat isolation":1,police:1}};
const EXTRA={High:{medical:1},Critical:{medical:1,rescue:1,suppression:2}};
// Capabilities still short, given the units already assigned.
export function shortfall(incident,units){
  const need={...NEEDS[incident.type]};
  for(const [k,v] of Object.entries(EXTRA[incident.severity]||{}))if(k!=="suppression"||incident.type==="fire")need[k]=(need[k]||0)+v;
  return Object.entries(need).map(([k,v])=>[k,v-units.filter(u=>u.incidentId===incident.id&&u.can.includes(k)).length]).filter(([,v])=>v>0);
}
