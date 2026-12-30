// Used when MapLibre or WebGL is unavailable, so calls, units and radio keep working.
function noMap(){
 document.getElementById("map").innerHTML='<p class="map-unavailable">Map unavailable. Check your connection and reload. Dispatching still works.</p>';
 const skip=()=>{};
 return {available:false,map:{flyTo:skip,once:skip},drawPlaces:skip,drawStations:skip,drawUnits:skip,drawIncidents:skip,drawRoutes:skip,toggleStreets:()=>false,fit:skip};
}
export function createMap(){
 if(typeof maplibregl==="undefined")return noMap();
 try{return buildMap();}catch(e){console.error("Map failed to start",e);return noMap();}
}
function buildMap(){
 const map=new maplibregl.Map({container:"map",center:[120.982,14.5995],zoom:12.4,pitch:0,bearing:0,style:{version:8,sources:{sat:{type:"raster",tiles:["https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"],tileSize:256,attribution:"Tiles © Esri — Source: Esri, Maxar, Earthstar Geographics, and the GIS User Community"},osm:{type:"raster",tiles:["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],tileSize:256,attribution:"© OpenStreetMap contributors"}},layers:[{id:"satellite",type:"raster",source:"sat"},{id:"osm-labels",type:"raster",source:"osm",layout:{visibility:"none"},paint:{"raster-opacity":0.45}}]}});
 map.addControl(new maplibregl.NavigationControl({showCompass:true}),"bottom-right");
 map.addControl(new maplibregl.ScaleControl({unit:"metric"}),"bottom-left");
 const markers=new Map();
 map.on("load",()=>{map.addSource("routes",{type:"geojson",data:{type:"FeatureCollection",features:[]}});map.addLayer({id:"routes-line",type:"line",source:"routes",paint:{"line-color":"#f2c15e","line-width":3,"line-dasharray":[2,1]}});});
 function marker(id,coords,html,cls){if(markers.has(id)){markers.get(id).setLngLat(coords);return}const el=document.createElement("div");el.className="map-marker "+cls;el.innerHTML=html;const m=new maplibregl.Marker({element:el,anchor:"center"}).setLngLat(coords).addTo(map);markers.set(id,m);}
 function drawPlaces(places){places.forEach(p=>{const el=document.createElement("button");el.className="map-marker place-marker "+p.kind;el.textContent=p.kind==="hospital"?"H":"P";el.title=p.name;const body=document.createElement("div");body.innerText=p.name+"\n"+p.note;markers.set(`p-${p.kind}-${p.lng},${p.lat}`,new maplibregl.Marker({element:el}).setLngLat([p.lng,p.lat]).setPopup(new maplibregl.Popup().setDOMContent(body)).addTo(map));});}
 function drawStations(stations,html){stations.filter(s=>s.lat!=null).forEach(s=>{const id="s-"+s.id;if(markers.has(id))return;const el=document.createElement("button");el.className="map-marker station-marker "+(s.type==="BFP"?"bfp":"vol")+(s.verification_status==="mapped_location_found"?"":" unsure");el.textContent=s.type==="BFP"?"B":"V";el.title=s.name;const popup=new maplibregl.Popup({maxWidth:"260px"});popup.on("open",()=>popup.setHTML(html(s)));markers.set(id,new maplibregl.Marker({element:el}).setLngLat([s.lng,s.lat]).setPopup(popup).addTo(map));});}
 function drawUnits(units){units.forEach(u=>{const id="u-"+u.id;if(!u.incidentId&&u.status!=="Returning"){markers.get(id)?.remove();markers.delete(id);return;}marker(id,[u.lng,u.lat],`<span title="${u.name}">${u.type==="ambulance"?"A":u.type==="police"?"P":u.type==="rescue"?"R":"F"}</span>`,"unit-marker");});}
 function drawIncidents(incidents,onSelect){incidents.forEach(i=>{const key="i-"+i.id;if(i.status==="Closed"){markers.get(key)?.remove();markers.delete(key);return;}if(markers.has(key))return;const el=document.createElement("button");el.className="incident-marker "+i.type;el.textContent={fire:"F",medical:"M",collision:"C",hazmat:"H"}[i.type]||"!";el.title=i.title;el.addEventListener("click",()=>onSelect(i.id));markers.set(key,new maplibregl.Marker({element:el}).setLngLat([i.lng,i.lat]).addTo(map));});}
 function drawRoutes(lines){map.getSource("routes")?.setData({type:"Feature",geometry:{type:"MultiLineString",coordinates:lines},properties:{}});}
 function toggleStreets(){if(!map.getLayer("osm-labels"))return false;const on=map.getLayoutProperty("osm-labels","visibility")==="none";map.setLayoutProperty("osm-labels","visibility",on?"visible":"none");return on;}
 function fit(points){const coords=points.map(x=>[x.lng,x.lat]);if(coords.length)map.fitBounds(coords.reduce((b,c)=>b.extend(c),new maplibregl.LngLatBounds(coords[0],coords[0])),{padding:55,maxZoom:13.5});}
 return {available:true,map,drawPlaces,drawStations,drawUnits,drawIncidents,drawRoutes,toggleStreets,fit};
}