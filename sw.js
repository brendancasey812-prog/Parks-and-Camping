// Offline-first cache so the map and app load instantly on repeat visits (and with no connection).
const V="parks-v114";
// map tiles never change between versions: they live in their own caches, which an update keeps
const TILES="parks-tiles-v1",USGS="parks-usgs-v1",USGS_MAX=4000;
const CORE=["./","index.html","style.css","app.js","saved.js","backup.js","tablekit.js","dashboard.js","trips.js","cloud-config.js","cloud.js","passes.js","data/parks.js","data/details.js","data/passes.js","data/geo.js","vendor/leaflet.js","vendor/leaflet.css","vendor/topojson-client.min.js",
  "fonts/inter-latin-wght-normal.woff2","fonts/fraunces-latin-wght-normal.woff2","manifest.webmanifest","icon.svg","icon-180.png"];
self.addEventListener("install",e=>{
  e.waitUntil((async()=>{
    const c=await caches.open(V);
    await Promise.allSettled(CORE.map(u=>c.add(u)));
    const t=await caches.open(TILES);
    const urls=[];for(let z=0;z<=4;z++)for(let x=0;x<2**z;x++)for(let y=0;y<2**z;y++)urls.push(`tiles/${z}/${x}/${y}.webp`);
    const missing=[];for(const u of urls)if(!(await t.match(u)))missing.push(u);
    for(let i=0;i<missing.length;i+=40)await Promise.allSettled(missing.slice(i,i+40).map(u=>t.add(u)));   // whole-world overview tiles
    self.skipWaiting();
  })());
});
self.addEventListener("activate",e=>{e.waitUntil((async()=>{for(const k of await caches.keys())if(![V,TILES,USGS].includes(k))await caches.delete(k);await self.clients.claim()})())});
self.addEventListener("fetch",e=>{
  const r=e.request,u=new URL(r.url);
  if(r.method!=="GET")return;
  // USGS Topo and imagery tiles: keep the ones you've seen (up to USGS_MAX), so revisits are instant and work offline
  if(u.host==="basemap.nationalmap.gov"&&/\/tile\//.test(u.pathname)){e.respondWith((async()=>{const c=await caches.open(USGS);const hit=await c.match(r);if(hit)return hit;
    try{const res=await fetch(r);if(res.ok||res.type==="opaque"){c.put(r,res.clone());trim(c)}return res}catch(err){return new Response("",{status:504})}})());return}
  if(u.origin!==location.origin)return;
  const tile=/\/tiles\//.test(u.pathname),stat=tile||/\/(fonts|vendor)\//.test(u.pathname);
  e.respondWith((async()=>{
    const c=await caches.open(tile?TILES:V);
    if(stat){const hit=await c.match(r);if(hit)return hit;
      try{const res=await fetch(r);if(res.ok)c.put(r,res.clone());return res}catch(err){return new Response("",{status:504})}}
    // app files and data: always ask the server (a quick "not changed" when nothing changed), so a reload never mixes old and new files
    const fresh=r.mode==="navigate"?new Request(r.url,{cache:"no-cache",credentials:"same-origin"}):new Request(r,{cache:"no-cache"});
    try{const res=await fetch(fresh);if(res.ok)c.put(r,res.clone());return res}
    catch(err){return (await c.match(r))||(await c.match("index.html"))||new Response("offline",{status:503})}
  })());
});
let trimming=false;
async function trim(c){if(trimming)return;trimming=true;try{const k=await c.keys();if(k.length>USGS_MAX)for(const x of k.slice(0,k.length-USGS_MAX+200))await c.delete(x)}finally{trimming=false}}
