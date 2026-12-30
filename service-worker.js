const CACHE="dispatch-simulator-shell-v4";
const CDN=["https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.js","https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.css"];
const SHELL=["./","./index.html","./manifest.json","./assets/css/main.css","./assets/css/map-markers.css","./assets/js/app.js","./assets/js/data.js","./assets/js/fleet.js","./assets/js/places.js","./assets/data/hospitals.json","./assets/data/police-stations.json","./assets/data/manila-stations.json","./assets/js/map.js","./assets/js/movement.js","./assets/js/storage.js",...CDN];
self.addEventListener("install",e=>{self.skipWaiting();e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)));});
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==CACHE).map(x=>caches.delete(x))))));
// Network first so updates arrive; cache only covers offline. Map tiles and routes are not cached.
self.addEventListener("fetch",e=>{const r=e.request;if(r.method!=="GET"||(new URL(r.url).origin!==location.origin&&!CDN.includes(r.url)))return;e.respondWith(fetch(r).then(res=>{if(res.ok){const copy=res.clone();caches.open(CACHE).then(c=>c.put(r,copy));}return res;}).catch(()=>caches.match(r).then(hit=>hit||(r.mode==="navigate"?caches.match("./index.html"):Response.error()))));});
