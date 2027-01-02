// Offline-first cache so the map and app load instantly on repeat visits (and with no connection).
const V="parks-v134";
// map tiles never change between versions: they live in their own caches, which an update keeps
const TILES="parks-tiles-v1",USGS="parks-usgs-v1",USGS_MAX=4000;
const CORE=["./","index.html","saved.js","backup.js","data/parks.js","data/details.js","data/passes.js","data/geo.js","vendor/leaflet.js","vendor/leaflet.css","vendor/topojson-client.min.js",
  "fonts/inter-latin-wght-normal.woff2","fonts/fraunces-latin-wght-normal.woff2","manifest.webmanifest","icon.svg","icon-180.png","icon-192.png","icon-512.png",
  // the Atlas: every file it can ask for, so it opens offline after one visit (tests/offline.cjs fails when one is missing here)
  "atlas/","atlas/privacy.html","atlas/atlas.css","atlas/atlas.js","atlas/badges.js","atlas/campfacts.js","atlas/icons.js","atlas/np-icons.js","atlas/topomap.js",
  "atlas/data/topo.js","atlas/data/topo-detail.js","atlas/data/boundaries.js","atlas/data/settings.js","fonts/fraunces-latin-ext-wght-normal.woff2","availability/engine.js","availability/stay.js",
  ...["sites","roster","seasons","campgrounds","federal","nps-extra","oregon","windows","verified","fs-open","page-facts","camp-geo","bookable","observed","yose-history","alerts","links","towns","open-nights","yose-gis"].map(n=>`availability/data/${n}.js`)];
// changes every day but loads only when someone picks a date: refreshed each time the Atlas opens, so the offline copy matches the rest
const DAILY="availability/data/open-nights.js";
const ask=u=>new Request(u,{cache:"no-cache"});
self.addEventListener("install",e=>{
  e.waitUntil((async()=>{
    const c=await caches.open(V);
    await c.addAll(CORE.map(ask));   // all or nothing: if the connection drops, the version already installed keeps working and this one is tried again later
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
  const page=r.mode==="navigate",atlas=/\/atlas\/(index\.html)?$/.test(u.pathname);
  if(page&&atlas)e.waitUntil(caches.open(V).then(c=>c.add(ask(DAILY))).catch(()=>{}));
  e.respondWith((async()=>{
    const c=await caches.open(tile?TILES:V);
    if(stat){const hit=await c.match(r);if(hit)return hit;
      try{const res=await fetch(r);if(res.ok)c.put(r,res.clone());return res}catch(err){return new Response("",{status:504})}}
    // app files and data: always ask the server (a quick "not changed" when nothing changed), so a reload never mixes old and new files
    const fresh=page?new Request(r.url,{cache:"no-cache",credentials:"same-origin"}):new Request(r,{cache:"no-cache"});
    try{const res=await fetch(fresh);if(res.ok)c.put(r,res.clone());return res}
    // offline: the saved copy; a page that was never saved opens the Atlas or the classic site, whichever it belongs to
    catch(err){return (await c.match(r))||(page&&await c.match(atlas?"atlas/":"index.html"))||new Response("offline",{status:503})}
  })());
});
let trimming=false;
async function trim(c){if(trimming)return;trimming=true;try{const k=await c.keys();if(k.length>USGS_MAX)for(const x of k.slice(0,k.length-USGS_MAX+200))await c.delete(x)}finally{trimming=false}}
