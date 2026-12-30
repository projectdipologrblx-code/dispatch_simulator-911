// Geography comes only from ../data/manila-stations.json; vehicles are in fleet.js.
export async function loadStations(){
 const res=await fetch(new URL("../data/manila-stations.json",import.meta.url));if(!res.ok)throw new Error("Station data failed to load");
 return (await res.json()).records.map(r=>({...r,type:r.agency_type==="volunteer"?"Volunteer":"BFP",lat:r.coordinates?.latitude??null,lng:r.coordinates?.longitude??null}));
}
export const seedIncidents = [
 {id:"INC-1001",type:"fire",title:"Reported structural fire",location:"Tondo, Manila",description:"Caller reports smoke and visible flames from a mixed-use building. Occupancy and persons inside are unconfirmed.",severity:"High",lng:120.9765,lat:14.6132,status:"Open",createdAt:Date.now()-240000,progress:0},
 {id:"INC-1002",type:"medical",title:"Medical emergency",location:"Ermita, Manila",description:"Caller reports an adult collapsed in a public area. Patient condition needs assessment.",severity:"Moderate",lng:120.9820,lat:14.5818,status:"Open",createdAt:Date.now()-90000,progress:0}
];