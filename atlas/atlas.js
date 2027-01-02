/* Parks Atlas: a map-first companion to the main site.
   Shares localStorage with it: "checked" (visited park ids), "favorites" (saved park ids), "myPasses" (passes held). */
(()=>{
"use strict";
const {iconFor,sprite,ico,theme,OF,THEME}=window.ATLAS_ICONS;
document.body.insertAdjacentHTML("afterbegin",sprite());
const paintIcons=root=>root.querySelectorAll("[data-ic]").forEach(e=>{e.outerHTML=ico(e.dataset.ic)});
paintIcons(document);

const $=s=>document.querySelector(s);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const store={get(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},
  set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const reduce=matchMedia("(prefers-reduced-motion: reduce)");
const narrow=matchMedia("(max-width: 760px)");
const pad=n=>String(n).padStart(2,"0");
const fmt=d=>`${pad(d.getMonth()+1)}/${pad(d.getDate())}/${d.getFullYear()}`;
const fmtISO=s=>{const [y,m,d]=String(s).split("-");return d?`${m}/${d}/${y}`:s};
const tm=s=>{const [h,m]=s.split(":").map(Number);return `${(h%12)||12}:${pad(m)} ${h<12?"AM":"PM"}`};
const ord=n=>n+(["th","st","nd","rd"][(n%100-20)%10]||["th","st","nd","rd"][n%100]||"th");
const hash=s=>{let h=0;for(const c of s)h=(h*31+c.charCodeAt(0))|0;return Math.abs(h)};
const km=(a,b,c,d)=>{const R=6371,r=Math.PI/180,x=Math.sin((c-a)*r/2)**2+Math.cos(a*r)*Math.cos(c*r)*Math.sin((d-b)*r/2)**2;return 2*R*Math.asin(Math.sqrt(x))};
const plural=(n,w)=>`${n.toLocaleString()} ${w}${n===1?"":"s"}`;
let toastT;
function toast(msg){const t=$("#toast");t.textContent=msg;t.classList.add("on");clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove("on"),2600)}

/* ---------- data ---------- */
const NB=s=>String(s).toLowerCase().replace(/[^a-z]/g,""),BLURB={},NDET=window.NAT_DETAILS||{};
Object.entries(window.PARK_BLURBS||{}).forEach(([k,v])=>BLURB[NB(k)]=v);
const BADGES=window.BADGES||{NP63:[],SHORT:{},has:()=>false,svg:()=>""};
const nps=(window.PARKS_RAW||[]).map(r=>{const det=NDET[r[5]]||[];const np=BADGES.NP63.length?BADGES.NP63.includes(r[5]):r[1]==="National Park";
  return {id:r[5],kind:"nps",name:r[0].replace(/(?!^) (Of|The|And|In|At|For|On) /g,m=>m.toLowerCase()).replace(/(?!^) (Of|The|And|In|At|For|On) /g,m=>m.toLowerCase()),d:r[1],np,states:r[2],lat:r[3],lng:r[4],code:r[5],url:r[6],approx:!!r[7],city:det[0]||"",hl:det[1]||"",blurb:np?BLURB[NB(r[0])]||BLURB[NB(r[0].replace(/^National Park of /,""))]||"":""}});
const ca=(window.CA_PARKS||[]).map(r=>({id:"CA:"+r[0]+"|"+r[1],key:r[0]+"|"+r[1],kind:"ca",name:r[0],d:r[1],np:false,states:["CA"],city:r[2],lat:r[3],lng:r[4],hl:r[5],approx:!!r[6],
  url:(window.PARK_PAGES||{})[r[0]+" "+r[1]]||"https://www.google.com/search?q="+encodeURIComponent(r[0]+" "+r[1]+" California State Parks")}));
const parks=[...nps,...ca].filter(p=>p.lat!=null&&p.lng!=null);
parks.forEach(p=>{p.icon=iconFor(p);p.th=OF[p.icon]||"forest";p.full=p.np?p.name+" National Park":p.name;});
const byId=new Map(parks.map(p=>[p.id,p]));
parks.forEach(p=>{p.short=p.np&&BADGES.SHORT[p.code]||p.name});
const nationalParks=parks.filter(p=>p.np).sort((a,b)=>a.short.localeCompare(b.short));

const PASSES=window.PASSES||[];
const passesFor=p=>p.kind!=="ca"?[]:PASSES.map(ps=>({ps,st:ps.parks[p.key]})).filter(x=>x.st);

/* campground data loads right after the first paint (the list of files is in index.html #campData), so the home page,
   parks and passes show at once; views that need campgrounds fill in when it arrives */
let GEO={},BOOK={},SYS={},CF=null,camps=[],campById=new Map(),campsReady=false;
const factCache=new Map(),factsOf=c=>{if(!factCache.has(c.id))factCache.set(c.id,CF.facts(c));return factCache.get(c.id)};
const campWaiters=[];const whenCamps=f=>campsReady?f():campWaiters.push(f);
/* in the iPhone app (app/, Capacitor) window.APP_LIVE is the live site: data files load from there so they are as fresh
   as the website, and fall back to the copy inside the app when offline */
const APP_LIVE=window.APP_LIVE||"";
function addScript(src,done){const live=APP_LIVE&&/^\.\.\//.test(src)?APP_LIVE+src.slice(3):"";
  const go=(u,fb)=>{const s=document.createElement("script");s.src=u;s.onload=done;s.onerror=fb||done;document.body.appendChild(s)};
  live?go(live,()=>go(src)):go(src)}
function loadCamps(){const list=JSON.parse(($("#campData")||{}).textContent||"[]");let i=0;
  const next=()=>{if(i>=list.length)return campsLoaded();addScript(list[i++],next)};next()}
function campsLoaded(){GEO=window.CAMP_GEO||{};BOOK=window.BOOKABLE||{};SYS=window.SYSTEMS||{};CF=window.CampFacts;
  // statuses for ~5,000 campgrounds, 400 at a time, so taps and scrolling stay smooth while they are worked out
  const src=CF.prep(window.SITES||[]),out=[];let i=0;
  const step=()=>{const end=Math.min(i+400,src.length);
    for(;i<end;i++){const s=src[i],g=GEO[s.id];const lat=g?g[0]:parseFloat(s.lat),lng=g?g[1]:parseFloat(s.lng);
      if(isFinite(lat)&&isFinite(lng))out.push(Object.assign(s,{lat,lng,st:CF.statusKey(s),yn:CF.ynOf(s),kind:"camp"}))}
    if(i<src.length)return setTimeout(step,0);camps=out;campsDone()};
  step()}
function campsDone(){
  campById=new Map(camps.map(c=>[c.id,c]));campsReady=true;window.__campsReady=true;
  if(map)buildCampMarkers();
  if(view==="home")renderHome();else if(view==="camping")route();else if(view==="map"&&mode==="parks"&&!$("#sideDetail").hidden&&selected)select(selected,{fly:false});
  campWaiters.splice(0).forEach(f=>f())}
/* campground status on the map and lists: the definite ones, plus "No info" where the live calendar isn't read */
const STATUS={open:["Sites open","#34d399"],full:["Booked up","#f87171"],nyr:["Not released yet","#60a5fa"],fcfs:["First come","#fbbf24"],
  closed:["Closed","#94a3b8"],info:["No info","#6b7a74"]};
const grp=c=>c.st==="likely"||c.st==="unknown"||!STATUS[c.st]?"info":c.st;
/* with dates picked, each campground is flagged for that stay instead of for today (same colours as the statuses):
/* with dates picked, each campground is flagged for that stay instead of for today (same colours as the statuses):
   open = Available (a campsite free every night, from the daily calendar read), full = Not available, nyr = Not released yet,
   fcfs = Walk-in, closed = Closed, info = No info (no live calendar to check) */
const AVAIL={open:"Available",full:"Not available",nyr:"Not released yet",fcfs:"Walk-in",closed:"Closed",info:"No info"};
const addISO=(iso,d)=>new Date(Date.parse(iso+"T12:00:00Z")+d*864e5).toISOString().slice(0,10);
const availKey=c=>StayFlag.flag(c,F.arr,F.n);   // availability/stay.js, shared with the Camping table
const byStay=()=>!!F.arr&&!!window.OPEN_NIGHTS;
const keyOf=c=>byStay()?availKey(c):grp(c);
const fmtMdy=d=>{const p=new Intl.DateTimeFormat("en-US",{timeZone:"America/Los_Angeles",month:"2-digit",day:"2-digit",year:"numeric"}).format(d);return p};
/* Not released yet, with dates picked: when the whole stay can be booked (its last night is released) */
const stayOpens=c=>{const at=StayFlag.opensAt(c,F.arr,F.n);return at&&at>new Date()?at:null};
const stOf=c=>{const k=keyOf(c);if(!byStay())return [STATUS[k][0],STATUS[k][1]];
  const at=k==="nyr"&&stayOpens(c);return [at?"Opens "+fmtMdy(at):AVAIL[k],STATUS[k][1]]};

/* ---------- saved state (kept in this browser) ---------- */
const visited=new Set(store.get("checked",[]));
const favs=new Set(store.get("favorites",[]));
let mine=store.get("myPasses",{});
const saveVisited=()=>store.set("checked",[...visited]);
const saveFavs=()=>store.set("favorites",[...favs]);
/* read it all again: after a restore, or when another tab changed it */
function reloadSaved(){visited.clear();store.get("checked",[]).forEach(v=>visited.add(v));favs.clear();store.get("favorites",[]).forEach(v=>favs.add(v));mine=store.get("myPasses",{});refreshAll()}
window.addEventListener("storage",e=>{if(["checked","favorites","myPasses"].includes(e.key))reloadSaved()});

/* ---------- shared bits ---------- */
const badge=(p,cls="")=>{const [a,b]=theme(p.icon);return `<span class="badge ${cls}" style="--a:${a};--b:${b}">${ico(p.icon)}</span>`};
const stateLine=p=>p.states.length>3?p.states.slice(0,3).join(", ")+" +"+(p.states.length-3):p.states.join(", ");
const MONTHS="JFMAMJJASOND";
const monthStrip=c=>Array.isArray(c.open)?`<div class="months" aria-label="Season">${[...MONTHS].map((m,i)=>{const o=c.open.includes(i+1),pk=false;
  return `<span class="${o?"o":""} ${pk?"pk":""}" title="${["January","February","March","April","May","June","July","August","September","October","November","December"][i]}${o?": open":": closed"}">${m}</span>`}).join("")}</div>`:"";

function slotEl(p){const on=visited.has(p.id);
  return `<button class="slot ${on?"on":""} ${on&&fresh===p.id?"fresh":""}" type="button" data-park="${esc(p.id)}" aria-label="${on&&BADGES.has(p.code)?"":esc(p.short)+": "}${esc(p.full)}${on?", visited":", not visited yet"}">${on&&BADGES.has(p.code)?BADGES.svg(p.code):`<span class="cork"><span>${esc(p.short)}</span></span>`}</button>`}
let fresh=null;
function toggleVisit(id,btn){const p=byId.get(id);if(!p)return;
  if(visited.has(id)){visited.delete(id);toast(`Removed from your board: ${p.name}`)}else{visited.add(id);fresh=id;toast(p.np?`${p.short} added to your board`:`Visited: ${p.full}`);
    if(btn&&!reduce.matches){btn.classList.remove("press");void btn.offsetWidth;btn.classList.add("press")}}
  saveVisited();refreshAll(id)}
function toggleFav(id){const p=byId.get(id);if(favs.has(id)){favs.delete(id);toast("Removed from saved")}else{favs.add(id);toast(`Saved: ${p.name}`)}saveFavs();refreshAll(id)}

/* ---------- detail ---------- */
function nearbyCamps(p,n=6){return camps.map(c=>({c,d:km(p.lat,p.lng,c.lat,c.lng)})).filter(x=>x.d<45).sort((a,b)=>a.d-b.d).slice(0,n)}
function nearestPark(c){let best=null;for(const p of parks){const d=km(c.lat,c.lng,p.lat,p.lng);if(d<40&&(!best||d<best.d))best={p,d}}return best}

/* standard panels: every park and every campground shows the same sections in the same order */
const NP_TXT="Not published";
const row=(k,v,cls="")=>`<div class="${cls}"><dt>${k}</dt><dd>${v==null||v===""||v===NP_TXT||v==="Not listed"?`<span class="nv">${esc(v||NP_TXT)}</span>`:v}</dd></div>`;
const sec=(title,body,cls="")=>`<section class="dsec ${cls}"><h3>${title}</h3>${body}</section>`;
const heroTop=(inMap)=>inMap?`<button class="iconbtn back" type="button" data-act="back" aria-label="Back to the list">${ico("back")}</button>`:`<button class="iconbtn back" type="button" data-act="close" aria-label="Close">${ico("close")}</button>`;
const passCell=st=>{if(!st)return ["none","Not on this pass's list"];const k=st==="yes"?"yes":/^limited/.test(st)?"lim":"no";
  return [k,k==="yes"?"Accepted":k==="lim"?"Limited: "+st.replace(/^limited:?\s*/,""):"Not accepted"+(st.replace(/^no:?\s*/,"")?": "+st.replace(/^no:?\s*/,""):"")]};
function campMini(c,d){const f=factsOf(c),[lab,col]=stOf(c);
  const mid=byStay()?"":` · ${f.next.when?"Next release "+esc(f.next.when.replace(/ at .*/,"")):esc(f.next.none)}`;   // with dates picked, the flag says it all
  return `<li><button type="button" data-camp="${esc(c.id)}"><i style="--s:${col}"></i><span>${esc(c.name)}<small>${esc(lab)}${mid} · ${Math.round(d*0.621)} mi</small></span></button></li>`}
/* your dates inside a park page: the same Arrive + Nights as the Camping map */
const stayPick=()=>`<div class="staypick"><label>Arrive <input type="date" data-stay-arr value="${esc(F.arr)}" min="${new Date().toISOString().slice(0,10)}"></label>
  <label>Nights <select data-stay-n>${Array.from({length:14},(_,i)=>`<option value="${i+1}" ${i+1===F.n?"selected":""}>${i+1}</option>`).join("")}</select></label>
  ${F.arr?`<button type="button" class="chip" data-stay-clear>Any dates</button>`:""}</div>`;

function parkDetail(p,{inMap}){
  const on=visited.has(p.id),fav=favs.has(p.id),near=nearbyCamps(p),[a,b]=theme(p.icon);
  const passes=p.kind==="ca"?`<ul class="passlist">${PASSES.map(ps=>{const [k,t]=passCell(ps.parks[p.key]);return `<li class="${k}"><b>${esc(ps.name)}</b><span>${esc(t)}</span>${mine[ps.id]&&mine[ps.id].own?`<em>You hold this</em>`:""}</li>`}).join("")}</ul>`
    :"";
  return `<article class="dt" data-park="${esc(p.id)}" style="--a:${a};--b:${b}">
  <div class="dt-hero">${heroTop(inMap)}
    ${p.np&&BADGES.has(p.code)?`<span class="dt-badge">${BADGES.svg(p.code)}</span>`:`<span class="dt-glyph">${ico(p.icon)}</span>`}
    <p class="eyebrow">${esc(p.d)} · ${esc(stateLine(p))}</p>
    <h2>${esc(p.full)}</h2>
  </div>
  <div class="dt-body">
    ${p.blurb?`<p class="blurb">${esc(p.blurb)}</p>`:""}
    <div class="acts">
      <button class="btn stampbtn ${on?"on":""}" type="button" data-act="visit" data-id="${esc(p.id)}">${on?ico("check")+"Visited":ico(p.icon)+(p.np?"Add to my board":"I've been here")}</button>
      <button class="iconbtn ${fav?"on":""}" type="button" data-act="fav" data-id="${esc(p.id)}" aria-pressed="${fav}" aria-label="Save park">${ico("heart")}</button>
      ${!inMap?`<button class="iconbtn" type="button" data-act="showmap" data-id="${esc(p.id)}" aria-label="Show on map">${ico("pin")}</button>`:""}
      <a class="iconbtn" href="${esc(p.url)}" target="_blank" rel="noopener" aria-label="Official page (opens in a new tab)">${ico("ext")}</a>
    </div>
    ${sec("About",`<dl class="facts">${row("Don't miss",esc(p.hl||"Not listed"))}${row("Designation",esc(p.d))}${row(p.states.length>1?"States":"State",esc(p.states.join(", ")))}${row("Nearest town",esc(p.city||"Not listed"))}${row("Map point",p.approx?"Approximate: this unit spans many sites":"Park location")}</dl>`)}
    ${p.kind==="ca"?sec("Passes",passes):""}
    ${sec("Camping nearby",near.length?stayPick()+`<ul class="mini">${near.map(({c,d})=>campMini(c,d)).join("")}</ul>`:`<p class="dnote">No campgrounds within 28 miles in our data.</p>`)}
    ${sec("Your trip",`<dl class="facts">${row("Visited",on?"Yes":"Not yet")}${row("Saved",fav?"Yes":"No")}</dl>`)}
    <p class="dfoot"><a href="${esc(p.url)}" target="_blank" rel="noopener">${p.kind==="nps"?"Official NPS page":/parks\.ca\.gov/.test(p.url)?"Official park page":"Search for the official page"} ${ico("ext")}</a></p>
  </div></article>`}

/* campground card: the same two sections and the same rows, in the same order, for every campground.
   1 "About this campground": facts that stay true.  2 "Booking": what changes day to day.
   A row that doesn't apply says "None" or "Not published"; it never disappears. */
function campDetail(c,{inMap}){
  const f=factsOf(c),[lab,col]=STATUS[grp(c)],np=nearestPark(c),fc=c.system==="fcfs"||c.rule.kind==="none";
  const NP="Not published",val=(v,none=NP)=>!v||v==="Not published"||v==="Not listed"?`<span class="nv">${none}</span>`:esc(v);
  const r=(k,v,sub="",cls="")=>`<div class="dr ${cls}"><dt>${k}</dt><dd>${v}${sub?`<small>${sub}</small>`:""}</dd></div>`;
  const season=f.first&&f.last&&f.first!==f.last?f.first+" – "+f.last:f.season;
  const town=[f.city!=="Not published"?f.city:"",f.region!=="Not published"?f.region:""].filter(Boolean).join(" · ");
  return `<article class="dt camp" style="--a:${THEME.camp[0]};--b:${THEME.camp[1]}">
  <div class="dt-hero slim">${heroTop(inMap)}
    <span class="dt-glyph">${ico("tent")}</span>
    <p class="eyebrow">Campground</p>
    <h2>${esc(c.name)}</h2>
  </div>
  <div class="dt-body">
    <section class="dsec2"><h3>About this campground</h3><dl class="dlist">
      ${r("Park",val(f.park))}
      ${r("Managed by",val(f.agency))}
      ${r("Nearest town",val(town))}
      ${r("Campsites",val(f.sites))}
      ${r("Season "+f.year,val(season),f.seasonNote?esc(f.seasonNote):"")}
      ${r("Alerts",f.alertsSlim.length?`<ul class="dnotes">${f.alertsSlim.map(x=>`<li><b>${esc(x.item)}</b>${x.dates?" · "+esc(x.dates):""} · ${esc(x.res)}${x.u?` · <a href="${esc(x.u)}" target="_blank" rel="noopener">Source</a>`:""}</li>`).join("")}</ul>`:`<span class="nv">None</span>`)}
    </dl></section>
    <section class="dsec2"><h3>Booking</h3><dl class="dlist">
      ${r("Bookable now",`<span class="yn yn-${f.yn==="No info"?"unknown":f.yn.toLowerCase()}">${f.yn}</span>`)}
      ${r("Bookable through",fc?`<span class="nv">None: no reservations</span>`:val(f.thru))}
      ${r("Next release",f.nextDate?esc(f.nextDate):`<span class="nv">${esc(fc?"None: no reservations":f.next.none)}</span>`)}
      ${r("Nights it opens",f.next.nights?esc(f.next.nights):`<span class="nv">None</span>`)}
      ${r("Booking opens for "+f.nextYr,f.opensNext?esc(f.opensNext):`<span class="nv">${fc?"None: no reservations":"Not published"}</span>`)}
      ${r("How it books",esc(fc?"No reservations: first come, first served":f.rule),fc?"":esc(f.system))}
    </dl>
    <div class="acts">${f.book?`<a class="btn primary" href="${esc(f.book)}" target="_blank" rel="noopener">${ico("ext")}${f.bookSite?"Book on "+esc(f.bookSite):"Official page"}</a>`:`<span class="nv">No booking link</span>`}${byStay()&&keyOf(c)==="nyr"&&stayOpens(c)?`<button type="button" class="btn" data-remind="${esc(c.id)}" data-stay="1">${ico("bell")}Remind me when ${esc(CF.isoMdy(F.arr))} opens</button>`:f.next&&f.next.at&&f.next.at>new Date()?`<button type="button" class="btn" data-remind="${esc(c.id)}">${ico("bell")}Remind me</button>`:""}
      ${!inMap?`<button class="iconbtn" type="button" data-act="showcamp" data-id="${esc(c.id)}" aria-label="Show on map">${ico("pin")}</button>`:""}</div></section>
    ${np?`<ul class="mini cpark"><li><button type="button" data-park-go="${esc(np.p.id)}">${badge(np.p,"sm")}<span>${esc(np.p.full)}<small>Nearby park · ${Math.round(np.d*0.621)} mi</small></span></button></li></ul>`:""}
    <details class="csrc"><summary>Checked ${esc(f.checked)}${f.sources.length?` · Sources (${f.sources.length})`:""}</summary>
      ${f.sources.length?`<ul class="srcs">${f.sources.slice(0,8).map(x=>`<li><a href="${esc(x.u)}" target="_blank" rel="noopener">${esc(x.t||x.u)}</a></li>`).join("")}</ul>`:""}</details>
  </div></article>`}

/* ---------- map ---------- */
let topo=null,map=null,mode="parks",parkLayer,campLayer,markers=new Map(),campMarkers=new Map(),selected=null;
const LOWER48=[[24.5,-124.8],[49.4,-66.9]];
function initMap(){
  if(map)return;
  map=L.map("map",{minZoom:3,maxZoom:16,zoomSnap:.5,zoomDelta:.5,wheelPxPerZoomLevel:110,wheelDebounceTime:16,worldCopyJump:true,
    inertiaDeceleration:2400,zoomControl:false,attributionControl:true,preferCanvas:false});
  map.attributionControl.setPrefix(false);
  L.control.zoom({position:"bottomright"}).addTo(map);
  topo=window.TopoMap?TopoMap.attach(map):null;
  const fullView=anim=>map.fitBounds(LOWER48,{animate:anim,paddingTopLeft:narrow.matches?[0,20]:[400,60],paddingBottomRight:narrow.matches?[0,290]:[0,0]});
  fullView(false);
  // small button under the layers menu: back to the whole-country map
  const Home=L.Control.extend({onAdd(){const d=L.DomUtil.create("div","layerctl mapreset");L.DomEvent.disableClickPropagation(d);
    d.innerHTML=`<button type="button" class="lc-btn" aria-label="Back to the full map" title="Back to the full map"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4h4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>`;
    d.querySelector("button").onclick=()=>{map.closePopup();fullView(!reduce.matches)};return d}});
  new Home({position:"topright"}).addTo(map);
  parkLayer=L.layerGroup().addTo(map);campLayer=L.layerGroup();
  const zc=()=>{const z=map.getZoom(),el=map.getContainer();el.classList.toggle("lbl-np",z>=5.2);el.classList.toggle("lbl-all",z>=7.2)};
  map.on("zoomend",zc);zc();
  // state lines, loaded after first paint
  setTimeout(()=>{const s=document.createElement("script");s.src="../vendor/topojson-client.min.js";s.onload=()=>{const g=document.createElement("script");g.src="../data/geo.js";
    g.onload=()=>{const G=window.GEO||{};map.createPane("lines").style.zIndex=250;const r=L.canvas({pane:"lines",padding:.4});
      if(G.statesTopo&&window.topojson)L.geoJSON(topojson.mesh(G.statesTopo,G.statesTopo.objects.states,(a,b)=>a!==b),{pane:"lines",renderer:r,interactive:false,style:{color:"#1d3a30",weight:1,opacity:.55,dashArray:"4 4"}}).addTo(map);
      if(G.borders)L.geoJSON(G.borders,{pane:"lines",renderer:r,interactive:false,style:{color:"#16302a",weight:1.4,opacity:.7}}).addTo(map)};document.head.appendChild(g)};document.head.appendChild(s)},400);
  window.__atlasMap=map;   // for the tap tests
  if(campsReady)buildCampMarkers();
  initYose();
}
/* Yosemite close-up: the park's own GIS points for campgrounds and trailheads, from zoom 10 */
const YOSE_BOX=L.latLngBounds([[37.49,-119.89],[38.19,-119.2]]);let yoseLayer=null,yoseLoading=false;
function initYose(){const sync=()=>{const on=map.getZoom()>=9.8&&map.getBounds().intersects(YOSE_BOX);
  if(on&&!yoseLayer&&!yoseLoading){yoseLoading=true;const sc=document.createElement("script");sc.src="../availability/data/yose-gis.js";sc.onload=buildYose;document.head.appendChild(sc);return}
  if(yoseLayer)on?yoseLayer.addTo(map):map.removeLayer(yoseLayer)};map.on("zoomend moveend",sync);sync()}
function buildYose(){const G=window.YOSE_GIS||{},grp=L.layerGroup(),r=L.canvas({padding:.3});
  const KIND={campground:["Campground","#34d399"],horse:["Horse camp","#d49a5c"],backpackers:["Backpackers camp","#60a5fa"],wilderness:["Wilderness camp","#a5b4c4"]};
  const norm=t=>String(t).toLowerCase().replace(/campground|backpackers?'? camp|camp/g,"").replace(/[^a-z]/g,"");
  // the park's own points never use the status colours: a campground already on the map is left to its status dot; the rest
  // (backpacker and wilderness camps) are hollow dashed rings, trailheads small dark dots with a white edge
  (G.camps||[]).forEach(c=>{const [lab]=KIND[c.kind]||KIND.campground;
    const match=camps.find(x=>/yosemite/i.test(x.park)&&norm(x.name)&&norm(x.name)===norm(c.name));if(match)return;
    const m=L.circleMarker(c.ll,{renderer:r,radius:6,weight:2,color:"#e8efe9",dashArray:"3 3",fill:true,fillColor:"#0b1411",fillOpacity:.35});
    m.bindTooltip(`<b>${esc(c.name)}</b><br>${lab} · Yosemite GIS`,{direction:"top",offset:[0,-6],className:"tip"});grp.addLayer(m)});
  (G.trailheads||[]).forEach(t=>{const m=L.circleMarker(t.ll,{renderer:r,radius:3.5,weight:1.5,color:"#e8efe9",fillColor:"#0b1411",fillOpacity:1});
    m.bindTooltip(`<b>${esc(t.name)}</b><br>Trailhead · Yosemite GIS`,{direction:"top",offset:[0,-5],className:"tip"});grp.addLayer(m)});
  yoseLayer=grp;yoseLoading=false;if(map.getZoom()>=9.8&&map.getBounds().intersects(YOSE_BOX))grp.addTo(map)}
function pinIcon(p){const [a,b]=theme(p.icon);return L.divIcon({className:"pinwrap",iconSize:[0,0],
  html:`<div class="pin ${p.np?"np":""} ${visited.has(p.id)?"vis":""}" style="--a:${a};--b:${b}"><span class="hex">${ico(p.icon)}</span><span class="lbl">${esc(p.short||p.name)}</span></div>`})}
function buildParkMarkers(list){
  parkLayer.clearLayers();markers.clear();
  list.forEach(p=>{const m=L.marker([p.lat,p.lng],{icon:pinIcon(p),keyboard:false,riseOnHover:true,zIndexOffset:p.np?500:0,title:p.full});
    m.on("click",()=>select(p.id));m.on("mouseover",()=>hot(p.id,true));m.on("mouseout",()=>hot(p.id,false));
    m.addTo(parkLayer);markers.set(p.id,m)});
  if(selected&&markers.has(selected))mark(selected,true);
}
/* campground dots: drawn on one canvas and picked by distance, so a tap selects the dot nearest the finger (not the last
   one drawn) and a near miss still counts: 22 px on touch screens, 12 px with a mouse */
const coarse=matchMedia("(pointer:coarse)");
const pickR=()=>coarse.matches?22:12;
function nearestCamp(pt){let best=null,bd=pickR();
  campLayer.eachLayer(m=>{const q=map.latLngToContainerPoint(m.getLatLng()),d=Math.hypot(q.x-pt.x,q.y-pt.y);if(d<bd){bd=d;best=m}});return best}
let campTip=null,hoverM=null;
function buildCampMarkers(){
  const r=L.canvas({padding:.4});
  camps.forEach(c=>{const m=L.circleMarker([c.lat,c.lng],{renderer:r,radius:coarse.matches?6.5:5.5,weight:1.5,color:"#0b1411",fillColor:stOf(c)[1],fillOpacity:.95,interactive:false});
    m.campId=c.id;campMarkers.set(c.id,m)});
  map.on("click",e=>{if(mode!=="camps")return;const m=nearestCamp(e.containerPoint);if(m)select(m.campId)});
  map.on("mousemove",e=>{if(mode!=="camps"||coarse.matches)return;const m=nearestCamp(e.containerPoint);if(m===hoverM)return;hoverM=m;
    map.getContainer().style.cursor=m?"pointer":"";
    if(!m){if(campTip){map.closeTooltip(campTip);campTip=null}return}
    const c=campById.get(m.campId);campTip=L.tooltip({direction:"top",offset:[0,-8],className:"tip"}).setLatLng(m.getLatLng()).setContent(`<b>${esc(c.name)}</b><br>${esc(stOf(c)[0])}`);map.openTooltip(campTip)});
  map.on("mouseout",()=>{hoverM=null;if(campTip){map.closeTooltip(campTip);campTip=null}map.getContainer().style.cursor=""});
}
function showCamps(list){campLayer.clearLayers();list.forEach(c=>{const m=campMarkers.get(c.id),col=stOf(c)[1];if(m.options.fillColor!==col)m.setStyle({fillColor:col});m.addTo(campLayer)});paintLegend()}
function paintLegend(){const L=byStay()?AVAIL:Object.fromEntries(Object.entries(STATUS).map(([k,v])=>[k,v[0]]));
  $("#legend").innerHTML=(byStay()?["open","full","nyr","fcfs","closed","info"]:["open","nyr","fcfs","full","closed","info"]).filter(k=>L[k]).map(k=>`<span><i style="--s:${STATUS[k][1]}"></i>${L[k]}</span>`).join("")}
function hot(id,on){const m=markers.get(id);m&&m.getElement()&&m.getElement().firstElementChild.classList.toggle("hot",on);
  const row=document.querySelector(`.row[data-id="${CSS.escape(id)}"]`);row&&row.classList.toggle("hot",on)}
let ring=null;
function mark(id,on){
  const m=markers.get(id);if(m&&m.getElement()){m.getElement().firstElementChild.classList.toggle("on",on);m.setZIndexOffset(on?2000:(byId.get(id)||{}).np?500:0)}
  const c=campMarkers.get(id);if(c){c.setStyle(on?{radius:9,weight:3,color:"#fff"}:{radius:5.5,weight:1.5,color:"#0b1411"});if(on)c.bringToFront()}
}
function flyTo(lat,lng){
  const z=Math.max(map.getZoom(),mode==="camps"?9:7.2),pt=map.project([lat,lng],z),side=$("#side");
  const d=narrow.matches?L.point(0,sheetVisible()/2-30):L.point(sideHidden()?0:-(side.offsetWidth+24)/2,0);
  const c=map.unproject(pt.add(d),z);
  if(topo&&topo.prefetch)topo.prefetch(c,z);
  if(reduce.matches)map.setView(c,z,{animate:false});else map.flyTo(c,z,{duration:1.1,easeLinearity:.2});
}

/* ---------- side list (map + camping) ---------- */
/* park filters: multi-select bubbles. Types widen the list (any picked type); Saved / Visited / Not yet narrow it. */
const ptype=p=>{const d=p.d||"";
  if(p.kind==="ca")return /Beach/.test(d)?"cbeach":/Histor|Museum/.test(d)?"chist":/Recreation/.test(d)?"crec":"csp";
  if(p.np)return "np";if(/Trail|Parkway/.test(d))return "trail";
  if(/Battle|Military|Memorial|Histor|Heritage|Cemetery|Affiliated|Landmark|Center/.test(d))return "hist";
  if(/Seashore|Lakeshore|River|Recreation/.test(d))return "water";if(/Monument|Preserve|Reserve/.test(d))return "mon";return "other"};
const PTYPES=[["np","National Parks"],["mon","Monuments & Preserves"],["hist","History"],["water","Water"],["trail","Trails"],["other","Other NPS"],
  ["csp","CA State Parks"],["cbeach","CA Beaches"],["chist","CA Historic Parks"],["crec","CA Rec Areas"]];
const PGROUP={nps:["np","mon","hist","water","trail","other"],ca:["csp","cbeach","chist","crec"]};
const PPERS=[["fav","Saved",p=>favs.has(p.id)],["vis","Visited",p=>visited.has(p.id)],["todo","Not yet",p=>p.np&&!visited.has(p.id)]];
const SETTINGS=[["m","Mountains","alpine"],["d","Desert","desert"],["c","Coast","water"],["l","Lakes & rivers","water"],["f","Forest","forest"]];
const PSET=window.PARK_SETTINGS||{};
/* filter state: {t:[types], p:[personal], s:[settings]}; an older single choice ("np", "nps", "ca", "fav"...) still loads */
const pfLoad=(k,def)=>{const v=store.get(k,def);if(v&&typeof v==="object"&&!Array.isArray(v))return {t:v.t||[],p:v.p||[],s:v.s||[],more:!!v.more};
  const o={t:[],p:[],s:[],more:false};if(PGROUP[v])o.t=[...PGROUP[v]];else if(PPERS.some(x=>x[0]===v))o.p=[v];else if(v)o.t=[v];return o};
const pfOk=(f,p,useSet)=>(!f.t.length||f.t.includes(ptype(p)))&&(!f.p.length||PPERS.some(([k,,fn])=>f.p.includes(k)&&fn(p)))&&
  (!useSet||!f.s.length||f.s.some(k=>(PSET[p.id]||"").includes(k)));
function pfChips(f,scope,{more=true,counts}={}){   // one row of bubbles: All, National Parks, All NPS units, All CA parks, More types, Saved, Visited, Not yet
  const on=k=>f.t.includes(k),grpOn=g=>PGROUP[g].every(on),b=(attr,k,l,pr,extra="")=>`<button type="button" class="chip${extra}" data-${attr}="${k}" data-scope="${scope}" aria-pressed="${pr}">${l}</button>`;
  const open=!more||f.more,sub=PTYPES.filter(([k])=>k!=="np");
  return b("pt","all","All",!f.t.length)+b("pt","np","National Parks",on("np"))+b("pg","nps","All NPS units",grpOn("nps"))+b("pg","ca","All CA parks",grpOn("ca"))+
    (more?`<button type="button" class="chip more" data-pmore="1" data-scope="${scope}" aria-expanded="${f.more}">${f.more?"Fewer types":"More types"}</button>`:"")+
    (open?`<span class="chip-sep" aria-hidden="true"></span>`+sub.map(([k,l])=>b("pt",k,l+(counts?` <small>${counts[k]||0}</small>`:""),on(k)," sub")).join(""):"")+
    `<span class="chip-sep" aria-hidden="true"></span>`+PPERS.map(([k,l])=>b("pp",k,l,f.p.includes(k))).join("")}
function pfClick(t,f){const d=t.dataset;
  if(d.pt==="all")f.t=[];else if(d.pt){f.t=f.t.includes(d.pt)?f.t.filter(x=>x!==d.pt):[...f.t,d.pt]}
  else if(d.pg){const g=PGROUP[d.pg],all=g.every(k=>f.t.includes(k));f.t=all?f.t.filter(k=>!g.includes(k)):[...new Set([...f.t,...g])]}
  else if(d.pp){f.p=f.p.includes(d.pp)?f.p.filter(x=>x!==d.pp):[...f.p,d.pp]}
  else if(d.pmore)f.more=!f.more;
  else if(d.ps){f.s=d.ps==="all"?[]:f.s.includes(d.ps)?f.s.filter(x=>x!==d.ps):[...f.s,d.ps]}}
const CAMP_CHIPS=[["all","All"],["open","Sites open"],["nyr","Not released"],["fcfs","First come"],["full","Booked up"],["closed","Closed"],["info","No info"]];
const STAY_CHIPS={all:"All",open:"Available",full:"Not available",nyr:"Not released",fcfs:"Walk-in",closed:"Closed",info:"No info"};
/* Bookable now (the card's Yes / No): a filter row on the Camping map */
const BKROW=[["all","All"],["Yes","Yes"],["No","No"]];   // No = not bookable now for any reason (incl. no information)
const F={bk:["all","Yes","No"].includes(store.get("atlas.bk","all"))?store.get("atlas.bk","all"):"all",parks:pfLoad("atlas.pf","np"),camps:store.get("atlas.cf","all"),mgr:store.get("atlas.mgr","all"),q:"",cq:""};
/* who runs the campground: a second filter row on the Camping map */
const mgrOf=c=>c.agency==="NPS"?"nps":/State Parks/.test(c.agency||"")?"sp":c.agency==="USFS"?"usfs":c.agency==="BLM"?"blm":/^(USACE|BOR)$/.test(c.agency||"")?"water":"other";
/* date search: one campsite free for every night of the stay (data/open-nights.js, read from the booking calendars each morning) */
F.arr="";F.n=+store.get("atlas.nights",2)||2;let nightsP=null;
const rgOf=c=>String(c.rg||(window.RECGOV_MATCH||{})[c.id]||(/^rg-\d+$/.test(c.id)?c.id:"")).replace(/^rg-/,"");
const loadNights=()=>nightsP||(nightsP=new Promise(ok=>{if(window.OPEN_NIGHTS)return ok();addScript("../availability/data/open-nights.js",ok)}));
const dayIdx=iso=>Math.round((Date.parse(iso+"T12:00:00Z")-Date.parse((window.OPEN_NIGHTS_FROM||iso)+"T12:00:00Z"))/864e5);
function syncDates(){$("#dClr").setAttribute("aria-pressed",String(!F.arr));$("#dNote").textContent=""}
const MGR=[["all","All"],["nps","National parks"],["sp","State parks"],["usfs","Forest Service"],["blm","BLM"],["water","Army Corps & Reclamation"]];
const parkMatch=(p,q)=>!q||(p.full+" "+p.d+" "+p.states.join(" ")+" "+p.hl+" "+p.city+" "+p.icon).toLowerCase().includes(q);
const campMatch=(c,q)=>!q||(c.name+" "+c.park+" "+c.region+" "+c.agency+" "+(c.city||"")).toLowerCase().includes(q);
function parkList(){const q=F.q.trim().toLowerCase();
  return parks.filter(p=>pfOk(F.parks,p,false)&&parkMatch(p,q)).sort((a,b)=>bySort(a,b,(x,y)=>(y.np-x.np)||x.name.localeCompare(y.name)))}
/* Sort: A–Z, or nearest to you (your location; the map's centre if location is off) */
F.sort="az";F.me=null;
const distTo=x=>F.me?km(F.me.lat,F.me.lng,x.lat,x.lng):0;
const bySort=(a,b,name)=>F.sort==="near"&&F.me?distTo(a)-distTo(b):name(a,b);
function nearMe(){const done=(lat,lng,how)=>{F.me={lat,lng,how};F.sort="near";renderSide()};
  const centre=msg=>{const c=map.getCenter();toast(msg);done(c.lat,c.lng,"map")};
  if(!navigator.geolocation)return centre("Location isn't available here: sorted by distance from the map's centre");
  navigator.geolocation.getCurrentPosition(p=>done(p.coords.latitude,p.coords.longitude,"you"),()=>centre("Location is off: sorted by distance from the map's centre"),{timeout:8000,maximumAge:600000})}
const campBase=()=>{const q=F.cq.trim().toLowerCase();return camps.filter(c=>(F.mgr==="all"||mgrOf(c)===F.mgr)&&(F.bk==="all"||(F.bk==="Yes")===(c.yn==="Yes"))&&campMatch(c,q))};
function campList(){return campBase().filter(c=>F.camps==="all"||keyOf(c)===F.camps).sort((a,b)=>bySort(a,b,(x,y)=>x.name.localeCompare(y.name)))}

/* view settings: Icons or List, and how many per line ("auto" fits the screen) */
const VIEW={gal:{mode:"icons",cols:"auto",...store.get("atlas.gview",{})},side:{mode:"list",cols:"2",...store.get("atlas.sview",{})}};
const COLS={gal:["1","2","3","4","auto"],side:["1","2","3"]};
const VOPEN={gal:false,side:false};
const COL_LABEL={"1":"One per line","2":"Two per line","3":"Three per line","4":"Four per line",auto:"Auto: fit the screen"};
function viewCtl(k){const v=VIEW[k],b=(attr,val,on,icon,label)=>`<button type="button" class="ib" ${attr}="${val}" data-vk="${k}" aria-pressed="${on}" aria-label="${label}" title="${label}">${ico(icon)}</button>`;
  return `<button type="button" class="setbtn" data-vset="${k}" aria-expanded="${VOPEN[k]}" aria-label="View settings" title="View settings">${ico("sliders")}${ico(v.mode==="list"?"vlist":"vicons")}${ico("cols"+v.cols)}</button>
  <div class="setbar ${v.mode==="list"&&k==="side"?"listmode":""}" ${VOPEN[k]?"":"hidden"} role="group" aria-label="View settings">
    <div class="ibg">${b("data-vmode","icons",v.mode==="icons","vicons","Icons")}${b("data-vmode","list",v.mode==="list","vlist","List")}</div>
    <div class="ibg">${COLS[k].map(c=>b("data-vcols",c,v.cols===c,"cols"+c,COL_LABEL[c])).join("")}</div>
    <div class="ibg">${b("data-vreset","1",false,"reset","Reset to default")}</div></div>`}
function setView(k,patch){Object.assign(VIEW[k],patch);store.set(k==="gal"?"atlas.gview":"atlas.sview",VIEW[k]);k==="gal"?renderGallery():renderSide()}
const CHUNK=150;let rowsData=[],rowsShown=0,rowObs;
function renderSide(){
  const isC=mode==="camps",list=isC?campList():parkList();rowsData=list;rowsShown=0;
  if(isC&&!campsReady){$("#sideTitle").textContent="Campgrounds";$("#sideCount").textContent="…";$("#rows").innerHTML=`<li class="loading" role="status">Loading campgrounds…</li>`;return}
  $("#sideTitle").textContent=isC?"Campgrounds":"Parks";
  $("#sideCount").textContent=list.length.toLocaleString();paintFab&&paintFab();
  $("#q").placeholder=isC?"Search campgrounds or parks":"Search parks, states, highlights";
  $("#q").value=isC?F.cq:F.q;
  $("#chips").classList.toggle("rows",isC);
  if(isC){const base=campBase(),cnt={all:base.length};base.forEach(c=>{const k=keyOf(c);cnt[k]=(cnt[k]||0)+1});
    $("#chips").innerHTML=`<h3 class="rowh">${byStay()?"For your dates":"Status today"}</h3>`+`<div class="bubs">`+(byStay()?["all","open","full","nyr","fcfs","closed","info"].map(k=>CAMP_CHIPS.find(c=>c[0]===k)):CAMP_CHIPS).filter(([k])=>!byStay()||(STAY_CHIPS[k]&&(k!=="info"||cnt.info))).map(([k,l])=>`<button type="button" class="chip" data-chip="${k}" aria-pressed="${k===F.camps}">${k!=="all"?`<i style="--s:${STATUS[k][1]}"></i>`:""}${byStay()?STAY_CHIPS[k]:l} <small>${(cnt[k]||0).toLocaleString()}</small></button>`).join("")+`</div>`}
  else $("#chips").innerHTML=pfChips(F.parks,"side");
  $("#datebar").hidden=!isC;if(isC){$("#dN").value=String(F.n);syncDates()}
  const bk=$("#bkrow");bk.hidden=!isC;if(isC){const n={all:0,Yes:0,No:0};camps.forEach(c=>{if((F.mgr==="all"||mgrOf(c)===F.mgr)){n.all++;n[c.yn==="Yes"?"Yes":"No"]++}});
    bk.innerHTML=`<h3 class="rowh">Bookable now</h3><div class="bubs">`+BKROW.map(([k,l])=>`<button type="button" class="chip" data-bk="${k}" aria-pressed="${k===F.bk}">${k!=="all"?`<i style="--s:${k==="Yes"?"#34d399":"#f87171"}"></i>`:""}${l} <small>${n[k].toLocaleString()}</small></button>`).join("")+`</div>`}
  $("#sortrow").innerHTML=`<h3 class="rowh">Sort</h3><div class="bubs"><button type="button" class="chip" data-sort="az" aria-pressed="${F.sort==="az"}">A–Z</button><button type="button" class="chip" data-sort="near" aria-pressed="${F.sort==="near"}">${ico("pin")}Near me</button></div>`;
  const mg=$("#mgr");mg.hidden=!isC;if(isC)mg.innerHTML=`<h3 class="rowh">Managed by</h3><div class="bubs">`+MGR.map(([k,l])=>`<button type="button" class="chip" data-mgr="${k}" aria-pressed="${k===F.mgr}">${l}</button>`).join("")+`</div>`;
  $("#sideView").innerHTML=viewCtl("side");const ul=$("#rows");ul.className="rows "+(VIEW.side.mode==="icons"?"tiles":"lines")+" c"+VIEW.side.cols;ul.innerHTML="";appendRows();
  if(isC){showCamps(list);$("#legend").hidden=false}else{buildParkMarkers(list);$("#legend").hidden=true}
}
function tileArt(x){return x.kind==="camp"?`<span class="cdot" style="--s:${stOf(x)[1]}">${ico("tent")}</span>`:x.np&&BADGES.has(x.code)?BADGES.svg(x.code,{label:false}):badge(x)}
function rowHTML(x){
  if(VIEW.side.mode==="icons")return `<li><button class="row tile ${visited.has(x.id)?"vis":""}" type="button" data-id="${esc(x.id)}"><span class="tart">${tileArt(x)}</span><span class="tn">${esc(x.short||x.name)}</span>${x.kind==="camp"?`<small style="--s:${stOf(x)[1]}">${esc(stOf(x)[0])}</small>`:visited.has(x.id)?`<span class="tick" title="Visited">${ico("check")}</span>`:""}</button></li>`;
  if(x.kind==="camp")return `<li><button class="row" type="button" data-id="${esc(x.id)}"><span class="cdot" style="--s:${stOf(x)[1]}">${ico("tent")}</span>
    <span class="rt"><b>${esc(x.name)}</b><small>${esc(x.park||x.region||"")}${F.me&&F.sort==="near"?" · "+Math.round(distTo(x)*0.621)+" mi":""}</small></span><span class="rs" style="--s:${stOf(x)[1]}">${esc(stOf(x)[0])}</span></button></li>`;
  return `<li><button class="row ${visited.has(x.id)?"vis":""}" type="button" data-id="${esc(x.id)}">${badge(x)}
    <span class="rt"><b>${esc(x.name)}</b><small>${esc(x.np?"National Park":x.d)} · ${esc(stateLine(x))}${F.me&&F.sort==="near"?" · "+Math.round(distTo(x)*0.621)+" mi":""}</small></span>
    ${visited.has(x.id)?`<span class="tick" title="Visited">${ico("check")}</span>`:favs.has(x.id)?`<span class="tick fav" title="Saved">${ico("heart")}</span>`:""}</button></li>`}
function appendRows(){const ul=$("#rows"),next=rowsData.slice(rowsShown,rowsShown+CHUNK);rowsShown+=next.length;
  ul.insertAdjacentHTML("beforeend",next.map(rowHTML).join("")||(!rowsShown?`<li class="empty">Nothing matches. Try another filter.</li>`:""));
  if(rowObs)rowObs.disconnect();
  if(rowsShown<rowsData.length){rowObs=new IntersectionObserver(e=>{if(e[0].isIntersecting)appendRows()},{root:$("#sideList"),rootMargin:"400px"});rowObs.observe(ul.lastElementChild)}}

function openSideDetail(html){if(sideHidden())showSide();const d=$("#sideDetail"),l=$("#sideList");d.innerHTML=html;d.hidden=false;l.hidden=true;d.scrollTop=0;
  d.classList.remove("in");void d.offsetWidth;d.classList.add("in");if(narrow.matches&&(sheetState()==="peek"||sheetState()==="hidden"))setSheet("half");
  const h=d.querySelector("h2");h&&h.setAttribute("tabindex","-1");h&&h.focus({preventScroll:true})}
function closeSideDetail(){const id=selected;if(selected)mark(selected,false);selected=null;if(topo)topo.highlight(null);$("#sideDetail").hidden=true;$("#sideList").hidden=false;
  setHash(mode==="camps"?"camping":"map");const r=id&&document.querySelector(`.row[data-id="${CSS.escape(id)}"]`);r&&r.focus({preventScroll:false})}
function select(id,{fly=true}={}){
  const p=byId.get(id),c=campById.get(id),x=p||c;if(!x)return;
  const want=c?"camps":"parks";if(mode!==want){go(c?"camping":"map",{keep:true})}
  if(p&&!markers.has(id)){F.parks.t=[];F.parks.p=[];F.q="";store.set("atlas.pf",F.parks);renderSide()}
  if(c&&!campLayer.hasLayer(campMarkers.get(id))){F.camps="all";F.cq="";F.arr="";$("#dArr").value="";renderSide()}
  if(selected&&selected!==id)mark(selected,false);selected=id;mark(id,true);const bb=topo?topo.highlight(p&&p.kind==="nps"?p.code:null):null;
  openSideDetail(p?parkDetail(p,{inMap:true}):campDetail(c,{inMap:true}));
  setHash((c?"camping/":"map/")+id);
  if(fly){if(bb&&bb.isValid()&&!reduce.matches){const side=$("#side");if(topo&&topo.prefetch)topo.prefetch(bb.getCenter(),Math.min(11,map.getBoundsZoom(bb)));map.flyToBounds(bb,{duration:1.1,maxZoom:11,paddingTopLeft:narrow.matches?[20,70]:[sideHidden()?40:side.offsetWidth+50,90],paddingBottomRight:narrow.matches?[20,sheetVisible()+20]:[70,50]})}else flyTo(x.lat,x.lng)}
}

/* mobile bottom sheet */
/* the list panel: phones get a bottom sheet (hidden / peek / half / full), wider screens a side panel that can slide away.
   Swipe it off (down on phones, left elsewhere, or the hide button); the small "Parks" button brings it back. */
const SHEET={hidden:0,peek:210},sideEl=$("#side"),fab=$("#sideFab");
const sheetState=()=>sideEl.dataset.s||"peek";
const sideHidden=()=>narrow.matches?sheetState()==="hidden":sideEl.classList.contains("away");
const sheetVisible=()=>{const h=sideEl.offsetHeight,st=sheetState();return st==="half"?h*.5:st==="full"?h:SHEET[st]??SHEET.peek};
function paintFab(){fab.hidden=!sideHidden();fab.querySelector("b").textContent=$("#sideTitle").textContent;fab.querySelector("small").textContent=$("#sideCount").textContent}
function setSheet(s){sideEl.dataset.s=s;paintFab();setTimeout(()=>map&&map.invalidateSize({pan:false}),350)}
function setAway(on){sideEl.classList.toggle("away",on);paintFab();if(!on)setTimeout(()=>{const h=sideEl.querySelector("h2");h&&h.focus({preventScroll:true})},300)}
function hideSide(){narrow.matches?setSheet("hidden"):setAway(true)}
function showSide(){narrow.matches?setSheet(sheetState()==="hidden"?"peek":sheetState()):setAway(false)}
$("#grab").onclick=()=>setSheet({hidden:"peek",peek:"half",half:"full",full:"peek"}[sheetState()]);
$("#sideHide").onclick=hideSide;fab.onclick=showSide;
(()=>{let x0=null,y0=null,s0,t0=0,base=null;
  const start=e=>{const t=e.touches?e.touches[0]:e;x0=t.clientX;y0=t.clientY;s0=sheetState();t0=Date.now();base=null};
  // phones: the sheet follows the finger while you drag it
  const move=e=>{if(y0==null||!narrow.matches||!e.touches)return;const t=e.touches[0],dy=t.clientY-y0;if(Math.abs(t.clientX-x0)>Math.abs(dy))return;
    if(base==null){base=new DOMMatrix(getComputedStyle(sideEl).transform).m42;sideEl.style.transition="none"}
    sideEl.style.transform=`translateY(${Math.max(0,base+dy)}px)`;if(e.cancelable)e.preventDefault()};
  const end=e=>{if(y0==null)return;const t=e.changedTouches?e.changedTouches[0]:e,dx=t.clientX-x0,dy=t.clientY-y0,v=Math.abs(dy)/Math.max(1,Date.now()-t0);x0=y0=null;
    if(narrow.matches){sideEl.style.transition="";sideEl.style.transform="";if(Math.abs(dy)<28||Math.abs(dx)>Math.abs(dy))return;
      // a quick flick or a long drag goes all the way (down: off the screen, up: full); a short slow one moves one step
      if(v>.6||Math.abs(dy)>sideEl.offsetHeight*.35){setSheet(dy>0?"hidden":"full");return}
      const order=["hidden","peek","half","full"],i=order.indexOf(s0);setSheet(order[Math.max(0,Math.min(3,i+(dy<0?1:-1)))]);return}
    if(dx<-60&&Math.abs(dx)>Math.abs(dy)*1.5)hideSide()};
  // touch swipes on the handle and the header; mouse drags on the header (not on its controls)
  for(const el of [$("#grab"),sideEl.querySelector(".side-head")]){el.addEventListener("touchstart",start,{passive:true});el.addEventListener("touchmove",move,{passive:false});el.addEventListener("touchend",end);el.addEventListener("touchcancel",()=>{y0=null;sideEl.style.transition="";sideEl.style.transform=""})}
  sideEl.querySelector(".side-head").addEventListener("pointerdown",e=>{if(e.pointerType==="mouse"&&!e.target.closest("button"))start(e)});
  window.addEventListener("pointerup",e=>{if(e.pointerType==="mouse")end(e)});
  // two-finger sideways swipe on a trackpad over the panel
  let acc=0,accT=0;sideEl.addEventListener("wheel",e=>{if(narrow.matches||Math.abs(e.deltaX)<=Math.abs(e.deltaY))return;const n=Date.now();if(n-accT>300)acc=0;accT=n;acc+=e.deltaX;if(acc>90){acc=0;hideSide()}},{passive:true});
})();
narrow.addEventListener("change",()=>{sideEl.classList.remove("away");if(sheetState()==="hidden")sideEl.dataset.s="peek";paintFab()});

/* ---------- gallery ---------- */
const G={f:pfLoad("atlas.gf","np"),q:""};
let galGen=0;
function renderGallery(){
  const q=G.q.trim().toLowerCase(),f=G.f,typed=parks.filter(p=>parkMatch(p,q)&&(!f.p.length||pfOk({t:[],p:f.p,s:[]},p,false)));
  const tc={};typed.forEach(p=>{const k=ptype(p);tc[k]=(tc[k]||0)+1});
  $("#gchips").innerHTML=pfChips(f,"gal",{more:false,counts:tc});
  const base=typed.filter(p=>!f.t.length||f.t.includes(ptype(p)));
  const sc={};base.forEach(p=>[...(PSET[p.id]||"")].forEach(k=>sc[k]=(sc[k]||0)+1));
  $("#themes").innerHTML=`<span class="themes-l">Setting</span>`+[["all","All"],...SETTINGS].map(([k,l,th])=>{const [a,b]=k==="all"?["#e8efe9","#e8efe9"]:THEME[th];
    const pr=k==="all"?!f.s.length:f.s.includes(k);
    return `<button type="button" class="theme" data-ps="${k}" data-scope="gal" aria-pressed="${pr}" style="--a:${a};--b:${b}"><i></i>${l}<small>${k==="all"?base.length:sc[k]||0}</small></button>`}).join("");
  const list=base.filter(p=>!f.s.length||f.s.some(k=>(PSET[p.id]||"").includes(k))).sort((a,b)=>a.name.localeCompare(b.name));
  const v=VIEW.gal,g=$("#gallery");$("#galView").innerHTML=viewCtl("gal");
  g.className="gallery "+(v.mode==="list"?"glist":"gicons")+" c"+v.cols;
  const art=p=>p.np&&BADGES.has(p.code)?BADGES.svg(p.code):ico(p.icon),hasB=p=>p.np&&BADGES.has(p.code);
  const item=(p,i)=>{const [a,b]=theme(p.icon),vis=visited.has(p.id),sub=`${esc(p.np?"National Park":p.d)} · ${esc(stateLine(p))}`;
    if(v.mode==="list")return `<button class="lrow ${vis?"vis":""}" type="button" data-park="${esc(p.id)}" style="--a:${a};--b:${b}">
      <span class="lart">${hasB(p)?BADGES.svg(p.code,{label:false}):badge(p)}</span><span class="ltxt"><b>${esc(p.name)}</b><small>${sub}</small>${p.hl?`<em>${esc(p.hl)}</em>`:""}</span>
      ${vis?`<span class="tick" title="Visited">${ico("check")}</span>`:favs.has(p.id)?`<span class="tick fav" title="Saved">${ico("heart")}</span>`:""}</button>`;
    return `<button class="card ${vis?"vis":""}" type="button" data-park="${esc(p.id)}" style="--a:${a};--b:${b};--i:${Math.min(i,24)}">
      <span class="card-art ${hasB(p)?"has-badge":""}">${art(p)}</span>
      ${vis?`<span class="card-stamp" title="Visited">${ico("check")}</span>`:""}
      <span class="card-txt"><b>${esc(p.name)}</b><small>${sub}</small>${p.blurb||p.hl?`<em>${esc(p.blurb||p.hl)}</em>`:""}</span></button>`};
  const FIRST=36,gen=++galGen;g.innerHTML=list.slice(0,FIRST).map(item).join("")||`<p class="empty">Nothing matches.</p>`;
  if(list.length>FIRST)requestAnimationFrame(()=>setTimeout(()=>{if(gen===galGen)g.insertAdjacentHTML("beforeend",list.slice(FIRST).map((p,i)=>item(p,i+FIRST)).join(""))},0));
}

/* ---------- sheet (detail outside the map) ---------- */
const sheet=$("#sheet");
function openSheet(html,from){
  const show=()=>{$("#sheetIn").innerHTML=html;if(!sheet.open)sheet.showModal();$("#sheetIn").scrollTop=0};
  const art=from&&from.querySelector(".card-art,.npbadge,.cork");
  if(art&&document.startViewTransition&&!reduce.matches){art.style.viewTransitionName="hero";
    const t=document.startViewTransition(()=>{art.style.viewTransitionName="";show();const g=$("#sheetIn .dt-badge,#sheetIn .dt-glyph");g&&(g.style.viewTransitionName="hero")});
    t.finished.finally(()=>{const g=$("#sheetIn .dt-badge,#sheetIn .dt-glyph");g&&(g.style.viewTransitionName="")})}
  else show();
}
sheet.addEventListener("click",e=>{if(e.target===sheet)sheet.close()});
/* one swipe down closes a card: the campground / park card in the side panel or bottom sheet, and every pop-up sheet.
   Only when the card is scrolled to its top; it follows the finger and snaps back on a short or sideways swipe. */
function swipeDown(el,scroller,dismiss){let y0=null,x0=0,t0=0,dy=0,on=false;
  const reset=anim=>{el.style.transition=anim?"transform .22s ease":"";el.style.transform="";setTimeout(()=>{el.style.transition=""},240)};
  el.addEventListener("touchstart",e=>{if(e.touches.length!==1||scroller().scrollTop>2||e.target.closest("input,select,textarea,.leaflet-container")){y0=null;return}
    y0=e.touches[0].clientY;x0=e.touches[0].clientX;t0=Date.now();dy=0;on=false},{passive:true});
  el.addEventListener("touchmove",e=>{if(y0==null)return;const t=e.touches[0],d=t.clientY-y0,dx=t.clientX-x0;
    if(!on){if(Math.abs(dx)>Math.abs(d)||d<6){if(d<-6||Math.abs(dx)>12)y0=null;return}on=true}
    dy=Math.max(0,d);el.style.transition="none";el.style.transform=`translateY(${dy}px)`;if(e.cancelable)e.preventDefault()},{passive:false});
  el.addEventListener("touchend",()=>{if(y0==null)return;y0=null;if(!on)return;const v=dy/Math.max(1,Date.now()-t0);
    if(dy>90||(dy>40&&v>.5)){el.style.transition="transform .2s ease, opacity .2s ease";el.style.transform=`translateY(${Math.max(dy,el.offsetHeight*.6)}px)`;el.style.opacity="0";
      setTimeout(()=>{dismiss();el.style.transition="";el.style.transform="";el.style.opacity=""},190)}
    else reset(true)});
  el.addEventListener("touchcancel",()=>{y0=null;reset(true)})}
swipeDown($("#sheetIn"),()=>$("#sheetIn"),()=>sheet.close());
swipeDown($("#sideDetail"),()=>$("#sideDetail"),()=>closeSideDetail());
sheet.addEventListener("close",()=>{if(/^#parks\//.test(location.hash))setHash("parks")});

/* ---------- home ---------- */
function ringSVG(v,t,[a,b]){const r=26,c=2*Math.PI*r,f=t?v/t:0;
  return `<svg viewBox="0 0 64 64" class="ringsvg" aria-hidden="true"><circle cx="32" cy="32" r="${r}" class="track"/><circle cx="32" cy="32" r="${r}" class="fill" stroke="${a}"
    stroke-dasharray="${(c*f).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 32 32)"/></svg>`}
function renderHome(){
  const d=new Date();$("#heroDate").textContent=d.toLocaleDateString("en-US",{weekday:"long"})+" · "+fmt(d);
  $(".lede").textContent=`${nps.length} national park units, ${ca.length} California state parks, ${campsReady?camps.length.toLocaleString():"about 4,900"} campgrounds and the passes that get you in, all on one map.`;
  const vNP=nationalParks.filter(p=>visited.has(p.id)).length,vN=nps.filter(p=>visited.has(p.id)).length,vC=ca.filter(p=>visited.has(p.id)).length;
  const held=PASSES.filter(p=>mine[p.id]&&mine[p.id].own).length,open=camps.filter(c=>c.st==="open").length;
  const S=[["National Parks",vNP,nationalParks.length,THEME.alpine,"#parks"],["All NPS units",vN,nps.length,THEME.forest,"#map"],
    ["CA State Parks",vC,ca.length,THEME.desert,"#passes"],["Passes held",held,PASSES.length,THEME.history,"#passes"]];
  $("#stats").innerHTML=S.map(([l,v,t,th,h])=>`<a class="stat" href="${h}">${ringSVG(v,t,th)}<span><b>${v}<small>/${t}</small></b>${l}</span></a>`).join("");
  $("#ppNote").textContent=vNP?`${vNP} of ${nationalParks.length} collected. ${vNP===nationalParks.length?"You've seen them all.":"Keep going."}`:"Mark a national park visited and its badge lands on the board.";
  $("#passport").innerHTML=`<div class="board-head"><b>National Parks</b><span>of the United States</span></div><div class="board-grid">
    <div class="slot emblem" aria-hidden="true"><span class="cork"><b>${vNP}</b><span>of ${nationalParks.length}</span><small>parks</small></span></div>${nationalParks.map(slotEl).join("")}</div>
    <div class="board-foot">Keep exploring</div>`;
  const J=[["#map","map","The map","Every park, pinned and named",THEME.alpine,`${nationalParks.length} national parks`],
    ["#parks","grid","Park guide","Browse by landscape",THEME.forest,`${parks.length} parks`],
    ["#camping","tent","Camping","When sites open, and where",THEME.camp,`${open} with open sites`],
    ["#passes","pass","Passes","What your pass gets you into",THEME.history,`${PASSES.length} passes`]];
  $("#jump").innerHTML=J.map(([h,i,t,s,[a,b],n])=>`<a class="jcard" href="${h}" style="--a:${a};--b:${b}"><span class="jglyph">${ico(i)}</span><b>${t}</b><span>${s}</span><small>${n}</small></a>`).join("");
}
$("#surprise").onclick=()=>{const pool=nationalParks.filter(p=>!visited.has(p.id));const list=pool.length?pool:nationalParks;
  const p=list[Math.floor(Math.random()*list.length)];location.hash="map";setTimeout(()=>{select(p.id);toast(`Off to ${p.full}`)},narrow.matches?60:250)};

/* ---------- passes ---------- */
let curPass=store.get("atlas.pass",PASSES[0]&&PASSES[0].id),passQ="";
const PASS_ART={explorer:["#1f8f5f","#9be15d"],poppy:["#ff7a2f","#ffc15e"],tahoe:["#1784c7","#6ee7f0"],historian:["#9a6b1f","#f5d98a"]};
function renderPasses(){
  $("#passCards").innerHTML=PASSES.map(ps=>{const own=mine[ps.id]&&mine[ps.id].own,ids=Object.keys(ps.parks).filter(k=>!/^no/.test(ps.parks[k])).map(k=>"CA:"+k),
    v=ids.filter(i=>visited.has(i)).length,[a,b]=PASS_ART[ps.id]||THEME.history;
    return `<div class="pcard ${ps.id===curPass?"on":""} ${own?"own":""}" style="--a:${a};--b:${b}">
      <button class="pcard-main" type="button" data-pass="${esc(ps.id)}" aria-pressed="${ps.id===curPass}">
        <span class="chipline"><i class="chipgold"></i><small>${esc(ps.kind)}</small></span>
        <b>${esc(ps.name)}</b>
        <span class="pmeta">${plural(ids.length,"park")} · ${v} visited</span>
        <span class="bar"><i style="width:${ids.length?Math.round(v/ids.length*100):0}%"></i></span>
      </button>
      <label class="own"><input type="checkbox" data-own="${esc(ps.id)}" ${own?"checked":""}><span class="sw"></span>I hold this</label></div>`}).join("");
  const ps=PASSES.find(p=>p.id===curPass);if(!ps){$("#passPanel").innerHTML="";return}
  const rows=Object.entries(ps.parks).map(([k,st])=>({p:byId.get("CA:"+k),k,st})).filter(x=>x.p&&(!passQ||x.p.name.toLowerCase().includes(passQ)))
    .sort((a,b)=>(/^no/.test(a.st)-/^no/.test(b.st))||a.p.name.localeCompare(b.p.name));
  $("#passPanel").innerHTML=`<div class="pp-info"><h2>${esc(ps.name)}</h2><p>${esc(ps.covers)}</p><ul class="rules">${ps.rules.map(r=>`<li>${esc(r)}</li>`).join("")}</ul><p class="form">Source: ${esc(ps.form)}</p></div>
    <div class="pp-list"><div class="pp-head"><h3>Where it works</h3><label class="search sm">${ico("search")}<input id="passq" type="search" placeholder="Filter parks" value="${esc(passQ)}"></label></div>
    <ul class="checks">${rows.map(({p,st})=>{const k=st==="yes"?"yes":/^limited/.test(st)?"lim":"no",v=visited.has(p.id);
      return `<li class="${k}"><button type="button" class="chk ${v?"on":""}" data-visit="${esc(p.id)}" aria-pressed="${v}" aria-label="Visited ${esc(p.name)}">${ico("check")}</button>
        <button type="button" class="pname" data-park="${esc(p.id)}">${badge(p,"sm")}<span><b>${esc(p.name)}</b><small>${esc(p.d)}${k!=="yes"?" · "+esc(st.replace(/^(limited|no):?\s*/,k==="lim"?"Limited: ":"Not accepted ")):""}</small></span></button></li>`}).join("")}</ul></div>`;
}

/* ---------- settings: backup and restore (file format in ../backup.js) ---------- */
let bkFile=null,bkUndo=null;   // the file waiting for a yes, and what was here before the last restore
const currentBackup=()=>Backup.make({checked:[...visited],favorites:[...favs],myPasses:mine});
const usDate=s=>{const d=new Date(s);return s&&!isNaN(d)?fmt(d):"Unknown date"};
// label, how many, and the setting it comes from: an older file may not have it, and then what is here stays
const COUNTS=[["Visited places",d=>d.checked.filter(id=>!String(id).startsWith("T:")).length],["Saved parks",d=>(d.settings.favorites||[]).length,"favorites"],
  ["Saved campgrounds",d=>(d.settings.savedCamps||[]).length,"savedCamps"],["Passes held",d=>Object.values(d.settings.myPasses||{}).filter(p=>p&&p.own).length,"myPasses"]];
function renderSettings(){
  const now=currentBackup(),lb=store.get("lastBackup",null),r=(k,v)=>`<div class="dr"><dt>${k}</dt><dd>${v}</dd></div>`;
  $("#setCounts").innerHTML=COUNTS.map(([k,f])=>r(k,f(now).toLocaleString())).join("")+r("Last backup",lb?usDate(lb.at):`<span class="nv">None</span>`);
  $("#bkPanel").innerHTML=bkFile?`<div class="bkbox"><h3>Replace what's in this browser?</h3><p>Backup from ${usDate(bkFile.savedAt)}. It replaces what is here now; the two are not combined.</p>
      <table><thead><tr><th></th><th>Here now</th><th>In the file</th></tr></thead><tbody>${COUNTS.map(([k,f,key])=>`<tr><th>${k}</th><td>${f(now).toLocaleString()}</td><td>${key&&bkFile.settings[key]==null?"No change":f(bkFile).toLocaleString()}</td></tr>`).join("")}</tbody></table>
      <div class="acts"><button class="btn primary" type="button" data-backup="yes">Replace</button><button class="btn" type="button" data-backup="no">Cancel</button></div></div>`
    :bkUndo?`<div class="bkbox ok"><p><b>Backup restored.</b> You can undo this until you close or reload the page.</p><button class="btn" type="button" data-backup="undo">Undo restore</button></div>`:"";
}
const bkFail=msg=>{$("#bkPanel").innerHTML=`<div class="bkbox bad"><p><b>Nothing was changed.</b> ${msg}</p></div>`};
$("#bkSave").onclick=()=>{Backup.download(currentBackup());renderSettings();toast("Backup file saved")};
$("#bkPick").onclick=()=>$("#bkFile").click();
$("#bkFile").addEventListener("change",async e=>{const f=e.target.files[0];if(!f)return;
  try{bkFile=Backup.parse(await f.text());renderSettings();$("[data-backup=yes]").focus()}
  catch(err){bkFile=null;renderSettings();bkFail("That file is not a Parks & Camping backup, or it is damaged.")}
  finally{e.target.value=""}});
$("#bkPanel").addEventListener("click",e=>{const b=e.target.closest("[data-backup]");if(!b)return;const act=b.dataset.backup;
  try{if(act==="yes"){bkUndo=Backup.restore(bkFile);bkFile=null;reloadSaved();$("[data-backup=undo]").focus()}
    else if(act==="undo"){Backup.undo(bkUndo);bkUndo=null;reloadSaved();toast("Restore undone");$("#bkPick").focus()}
    else{bkFile=null;renderSettings();$("#bkPick").focus()}}
  catch(err){bkFile=null;renderSettings();bkFail("This browser is blocking storage or is out of space.")}});

/* ---------- router ---------- */
let view="home";
function setHash(h){history.replaceState(null,"","#"+h)}
function go(v,{keep=false}={}){
  const isMap=v==="map"||v==="camping";
  document.body.dataset.view=isMap?"map":v;view=v;
  document.querySelectorAll(".view").forEach(s=>s.classList.toggle("active",s.id==="v-"+(isMap?"map":v)));
  document.querySelectorAll("#nav a,.topgear").forEach(a=>a.setAttribute("aria-current",a.dataset.v===v?"page":"false"));
  if(sheet.open)sheet.close();
  if(isMap){initMap();const m=v==="camping"?"camps":"parks";
    if(m!==mode||!keep){if(selected)mark(selected,false);selected=null;$("#sideDetail").hidden=true;$("#sideList").hidden=false}
    if(m!==mode){mode=m;if(m==="camps"){map.removeLayer(parkLayer);campLayer.addTo(map)}else{map.removeLayer(campLayer);parkLayer.addTo(map)}
      const b=L.latLngBounds(LOWER48);   // campgrounds now cover every state: open on the lower 48
      if(!keep)reduce.matches?map.fitBounds(b,{animate:false}):map.flyToBounds(b,{duration:.9,padding:narrow.matches?[10,10]:[20,20],paddingTopLeft:narrow.matches?[0,60]:[$("#side").offsetWidth+30,0],paddingBottomRight:narrow.matches?[0,290]:[0,0]})}
    renderSide();requestAnimationFrame(()=>map.invalidateSize({pan:false}))}
  else if(v==="parks")renderGallery();else if(v==="passes")renderPasses();else if(v==="settings")renderSettings();else renderHome();
  if(!keep)window.scrollTo({top:0});
}
function route(){
  const [v,...rest]=decodeURIComponent(location.hash.slice(1)).split("/"),id=rest.join("/");
  const ok=["home","map","parks","camping","passes","settings"].includes(v)?v:"home";
  go(ok);
  if(id&&(ok==="map"||ok==="camping")){if(byId.get(id))setTimeout(()=>select(id),80);else whenCamps(()=>setTimeout(()=>select(id),80))}
  if(id&&ok==="parks"&&byId.get(id))openSheet(parkDetail(byId.get(id),{inMap:false}));
}
window.addEventListener("hashchange",route);

/* ---------- events ---------- */
function refreshAll(id){
  if(view==="home")renderHome();
  if(view==="parks")renderGallery();
  if(view==="passes")renderPasses();
  if(view==="settings")renderSettings();
  if(map&&mode==="parks"&&id&&markers.has(id)){const m=markers.get(id),p=byId.get(id);m.setIcon(pinIcon(p));if(selected===id)mark(id,true)}
  if((view==="map")&&id){const r=document.querySelector(`.row[data-id="${CSS.escape(id)}"]`);if(r){const li=r.parentElement;li.outerHTML=rowHTML(byId.get(id))}}
  const p=byId.get(id);
  if(p&&selected===id&&!$("#sideDetail").hidden){const sc=$("#sideDetail").scrollTop;$("#sideDetail").innerHTML=parkDetail(p,{inMap:true});$("#sideDetail").scrollTop=sc;pressBtn($("#sideDetail"))}
  if(p&&sheet.open&&$("#sheetIn [data-act=visit]")&&$("#sheetIn [data-act=visit]").dataset.id===id){const sc=$("#sheetIn").scrollTop;$("#sheetIn").innerHTML=parkDetail(p,{inMap:false});$("#sheetIn").scrollTop=sc;pressBtn($("#sheetIn"))}
}
let pressNext=false;
function pressBtn(root){if(!pressNext)return;pressNext=false;const b=root.querySelector(".stampbtn.on");if(b&&!reduce.matches)b.classList.add("press")}
/* "Remind me": a calendar event at the campground's next release, with an alert 15 minutes before */
function icsFile(title,at,desc,url){const z=d=>d.toISOString().replace(/[-:]/g,"").slice(0,15)+"Z",end=new Date(at.getTime()+30*60000);
  const e=s=>String(s||"").replace(/\\/g,"\\\\").replace(/,/g,"\\,").replace(/;/g,"\\;").replace(/\n/g,"\\n");
  return ["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Parks Atlas//Release reminder//EN","BEGIN:VEVENT","UID:"+Math.random().toString(36).slice(2)+"@parks-atlas","DTSTAMP:"+z(new Date()),
    "DTSTART:"+z(at),"DTEND:"+z(end),"SUMMARY:"+e(title),"DESCRIPTION:"+e(desc),url?"URL:"+url:"","BEGIN:VALARM","ACTION:DISPLAY","DESCRIPTION:"+e(title),"TRIGGER:-PT15M","END:VALARM","END:VEVENT","END:VCALENDAR"].filter(Boolean).join("\r\n")}
async function remind(id,stay){const c=campById.get(id);if(!c)return;let f=factsOf(c);
  if(stay){const at=stayOpens(c);if(!at)return;const nights=CF.isoMdy(F.arr)+(F.n>1?" – "+CF.isoMdy(StayFlag.addISO(F.arr,F.n)):"");
    f=Object.assign({},f,{next:{at,when:fmtMdy(at)+" "+at.toLocaleTimeString("en-US",{timeZone:"America/Los_Angeles",hour:"numeric",minute:"2-digit"})+" PT",nights}})}
  if(!f.next||!f.next.at)return;
  const title="Booking opens: "+c.name+(f.next.nights?" ("+f.next.nights+")":"");
  const desc=[f.park,"Next release "+f.next.when,f.next.nights?"Nights it opens: "+f.next.nights:"",f.rule,"Log in a few minutes early.",f.book].filter(Boolean).join("\n");
  // iPhone app: a native notification 15 minutes before booking opens
  const LN=window.Capacitor&&Capacitor.isNativePlatform&&Capacitor.isNativePlatform()&&Capacitor.Plugins&&Capacitor.Plugins.LocalNotifications;
  if(LN){try{let p=await LN.checkPermissions();if(p.display!=="granted")p=await LN.requestPermissions();
    if(p.display!=="granted"){toast("Allow notifications in Settings to get reminders");return}
    await LN.schedule({notifications:[{id:Math.floor(Math.random()*2e9),title,body:"Opens "+f.next.when+(f.park?" · "+f.park:""),schedule:{at:new Date(f.next.at.getTime()-15*60000),allowWhileIdle:true},extra:{url:f.book||""}}]});
    toast("Reminder set: you'll get a notification 15 minutes before booking opens");return}catch(e){}}
  const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([icsFile(title,f.next.at,desc,f.book)],{type:"text/calendar"}));
  a.download="remind-"+c.id+".ics";document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1000);
  toast("Reminder added: it alerts 15 minutes before booking opens")}
document.addEventListener("click",e=>{
  const t=e.target.closest("button,a");if(!t)return;
  if(t.dataset.remind){remind(t.dataset.remind,!!t.dataset.stay);return}
  const act=t.dataset.act;
  if(act==="visit"){pressNext=!visited.has(t.dataset.id);toggleVisit(t.dataset.id);return}
  if(act==="fav"){toggleFav(t.dataset.id);return}
  if(act==="back"){closeSideDetail();return}
  if(act==="close"){sheet.close();return}
  if(act==="showmap"){const id=t.dataset.id;sheet.close();location.hash="map";setTimeout(()=>select(id),120);return}
  if(act==="showcamp"){const id=t.dataset.id;sheet.close();location.hash="camping";setTimeout(()=>select(id),120);return}
  if(t.dataset.camp){const id=t.dataset.camp;if(view==="map"){select(id)}else{sheet.close();location.hash="camping";setTimeout(()=>select(id),120)}return}
  if(t.dataset.parkGo){select(t.dataset.parkGo);return}
  if(t.classList.contains("row")){select(t.dataset.id);return}
  if(t.dataset.sort){if(t.dataset.sort==="near")nearMe();else{F.sort="az";renderSide()}return}
  if("stayClear" in t.dataset){F.arr="";$("#dArr").value="";F.camps="all";refreshStay();return}
  if(t.dataset.bk){F.bk=t.dataset.bk;store.set("atlas.bk",F.bk);renderSide();return}
  if(t.dataset.mgr){F.mgr=t.dataset.mgr;store.set("atlas.mgr",F.mgr);renderSide();return}
  if(t.dataset.chip){F.camps=t.dataset.chip;store.set("atlas.cf",F.camps);renderSide();return}
  if(t.dataset.scope){const g=t.dataset.scope==="gal",f=g?G.f:F.parks;pfClick(t,f);store.set(g?"atlas.gf":"atlas.pf",f);g?renderGallery():renderSide();return}
  if(t.dataset.vset){const k=t.dataset.vset;VOPEN[k]=!VOPEN[k];$(k==="gal"?"#galView":"#sideView").innerHTML=viewCtl(k);return}
  if(t.dataset.vreset){const k=t.dataset.vk;setView(k,k==="gal"?{mode:"icons",cols:"auto"}:{mode:"list",cols:"2"});toast("View reset");return}
  if(t.dataset.vmode){setView(t.dataset.vk,{mode:t.dataset.vmode});return}
  if(t.dataset.vcols){setView(t.dataset.vk,{cols:t.dataset.vcols});return}
  if(t.dataset.pass){curPass=t.dataset.pass;store.set("atlas.pass",curPass);passQ="";renderPasses();if(narrow.matches)$("#passPanel").scrollIntoView({behavior:reduce.matches?"auto":"smooth"});return}
  if(t.dataset.visit){const id=t.dataset.visit;toggleVisit(id);return}
  if(t.dataset.park){const p=byId.get(t.dataset.park);if(!p)return;
    if(view==="home"&&t.classList.contains("slot")){openSheet(parkDetail(p,{inMap:false}),t);return}
    if(view==="parks")setHash("parks/"+p.id);
    openSheet(parkDetail(p,{inMap:false}),t);return}
});
document.addEventListener("change",e=>{const t=e.target;if(t.dataset.own){const id=t.dataset.own;mine={...mine,[id]:{...(mine[id]||{}),own:t.checked}};store.set("myPasses",mine);
  toast(t.checked?"Added to your passes":"Removed from your passes");renderPasses()}});
let qT;
$("#q").addEventListener("input",e=>{clearTimeout(qT);qT=setTimeout(()=>{if(mode==="camps")F.cq=e.target.value;else F.q=e.target.value;renderSide()},120)});
$("#gq").addEventListener("input",e=>{clearTimeout(qT);qT=setTimeout(()=>{G.q=e.target.value;renderGallery()},120)});
document.addEventListener("input",e=>{if(e.target.id==="passq"){passQ=e.target.value.trim().toLowerCase();const pos=e.target.selectionStart;renderPasses();const n=$("#passq");n.focus();n.setSelectionRange(pos,pos)}});
document.addEventListener("mouseover",e=>{const r=e.target.closest&&e.target.closest(".row");if(r&&r.dataset.id!==hot.last){if(hot.last)hot(hot.last,false);hot.last=r.dataset.id;hot(r.dataset.id,true);
  const c=campMarkers.get(r.dataset.id);if(c&&mode==="camps"&&selected!==r.dataset.id)c.setStyle({radius:8})}});
document.addEventListener("mouseout",e=>{const r=e.target.closest&&e.target.closest(".row");if(r&&!r.contains(e.relatedTarget)){hot(r.dataset.id,false);
  const c=campMarkers.get(r.dataset.id);if(c&&selected!==r.dataset.id)c.setStyle({radius:5.5});hot.last=null}});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&view!=="home"&&!sheet.open&&selected)closeSideDetail()});

paintLegend();
if("serviceWorker" in navigator&&location.protocol==="https:")navigator.serviceWorker.register("../sw.js").catch(()=>{});
/* new version check: the site's release number lives in sw.js; when it changes while the Atlas is open, offer a one-tap update.
   The daily data update doesn't change that number, and an installed app can stay open for days with no reload button, so also
   compare the date of the booking calendars (at most every 15 minutes) */
{const getV=()=>fetch("../sw.js",{cache:"no-store"}).then(r=>r.text()).then(t=>(t.match(/const V="([^"]+)"/)||[])[1]||null).catch(()=>null);
  let V0=null;getV().then(v=>V0=v);
  const offer=msg=>{if(document.querySelector(".updbar"))return;
    const b=document.createElement("div");b.className="updbar";b.setAttribute("role","status");
    b.innerHTML=`<span>${msg}</span><button type="button">Update</button><button type="button" class="ghost" aria-label="Later">Later</button>`;
    b.querySelector("button").onclick=()=>location.reload();b.querySelector(".ghost").onclick=()=>b.remove();document.body.appendChild(b)};
  let dataAt=0;
  const checkData=()=>{const have=window.BOOKABLE_CHECKED;if(!have||Date.now()-dataAt<15*60e3)return;dataAt=Date.now();
    fetch("../availability/data/bookable.js",{cache:"no-cache"}).then(r=>r.ok?r.text():"").then(t=>{
      const d=(t.match(/BOOKABLE_CHECKED = "([^"]+)"/)||[])[1];if(d&&d>have)offer("Newer campsite data is ready.")}).catch(()=>{dataAt=0})};
  const check=()=>{getV().then(v=>{if(V0&&v&&v!==V0)offer("A new version of the Atlas is ready.")});checkData()};
  setInterval(check,15*60e3);document.addEventListener("visibilitychange",()=>{if(!document.hidden)check()});window.addEventListener("focus",check)}
/* date search controls */
(()=>{const arr=$("#dArr"),n=$("#dN"),clr=$("#dClr");if(!arr)return;
  const t=new Date(),iso=d=>d.toISOString().slice(0,10);arr.min=iso(t);const mx=new Date(t);mx.setDate(mx.getDate()+365);arr.max=iso(mx);
  const go=()=>{const had=!!F.arr;F.arr=arr.value||"";F.n=+n.value||1;if(F.arr&&!had)F.camps="open";if(!F.arr&&had)F.camps="all";store.set("atlas.nights",F.n);syncDates();if(F.arr)loadNights().then(()=>{syncDates();renderSide()});else renderSide()};
  arr.addEventListener("change",go);n.addEventListener("change",go);clr.addEventListener("click",()=>{arr.value="";go()})})();
/* dates picked inside a park page: same state as the Camping map; redraw the open park page */
function refreshStay(){syncDates();const go=()=>{renderSide();if(selected&&byId.has(selected)&&!$("#sideDetail").hidden)openSideDetail(parkDetail(byId.get(selected),{inMap:true}));
  const sh=$(".sheet[open] .dt");if(sh&&sh.dataset.park&&byId.has(sh.dataset.park))openSheet(parkDetail(byId.get(sh.dataset.park),{inMap:false}))};
  if(F.arr)loadNights().then(go);else go()}
document.addEventListener("change",e=>{const t=e.target;
  if(t.matches("[data-stay-arr]")){const had=!!F.arr;F.arr=t.value||"";$("#dArr").value=F.arr;if(F.arr&&!had)F.camps="open";if(!F.arr)F.camps="all";refreshStay()}
  else if(t.matches("[data-stay-n]")){F.n=+t.value||1;$("#dN").value=String(F.n);store.set("atlas.nights",F.n);refreshStay()}});
route();
requestAnimationFrame(()=>setTimeout(loadCamps,0));
})();
