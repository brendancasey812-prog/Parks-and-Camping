/* Dashboard: an iPhone-style home screen of widgets and app shortcuts.
   Layout (columns 1-4, order, sizes) is saved in localStorage under "dash"; favorites under "favorites"; trip countdown under "countdown". */
(function(){
const A=window.DashAPI;if(!A)return;
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
const root=$("#dashGrid");if(!root)return;
const reduce=matchMedia("(prefers-reduced-motion: reduce)");

// ---------- widget catalogue ----------
const APPS=[["explore","▦","Explore","Table and map together"],["trips","▣","Trip Planner","Camping & hiking calendar"],["grid","▤","Park Info","Park cards"],["list","≡","Park List","Editable list"],["map","◉","Park Map","Full-screen map"],["visited","✓","Visited","Everything you've checked"],["about","⋯","Settings","Settings, backup, about"],["backup","⇩","Backup","Save a backup file"]];
const T={
  list:{name:"My list",desc:"A small list you can edit; syncs to the cloud when you sign in",sizes:[[4,2],[2,2],[4,3],[2,3]],def:[4,2]},
  clock:{name:"Clock & date",desc:"Time and today's date",sizes:[[2,1],[4,1],[2,2]],def:[2,1]},
  calendar:{name:"Calendar",desc:"This month",sizes:[[2,2],[4,2]],def:[2,2]},
  progress:{name:"National parks progress",desc:"Visited of the national parks",sizes:[[2,2],[2,1],[4,2]],def:[2,2]},
  statVisited:{name:"Visited overall",desc:"Every place you've checked",sizes:[[1,1],[2,1]],def:[1,1]},
  statLeft:{name:"Parks left",desc:"National parks still to go",sizes:[[1,1],[2,1]],def:[1,1]},
  statStates:{name:"States visited",desc:"States with a visited place",sizes:[[1,1],[2,1]],def:[1,1]},
  favorites:{name:"Saved parks & campgrounds",desc:"Everything you've starred in the park list and the Camping tab",sizes:[[2,2],[2,3],[4,2],[4,3],[2,1]],def:[2,2]},
  potd:{name:"Park of the day",desc:"A new national park every day",sizes:[[2,2],[4,2]],def:[2,2]},
  camping:{name:"Camping plan",desc:"Your next camping and hiking plans; opens the Trip Planner",sizes:[[2,2],[2,1],[4,2]],def:[2,2]},
  countdown:{name:"Trip countdown",desc:"Days until your next trip",sizes:[[2,1],[1,1],[4,1]],def:[2,1]},
  recent:{name:"Recently visited",desc:"Latest years from your list",sizes:[[2,2],[4,2]],def:[2,2]},
  topStates:{name:"Top states",desc:"Where you've visited most",sizes:[[2,2],[4,2]],def:[2,2]},
  events:{name:"Upcoming events",desc:"Your trips, booking releases for saved and watched campgrounds, and permit deadlines, in date order",sizes:[[4,3],[4,2],[2,2],[2,3]],def:[4,3]},
  watch:{name:"Campground watch",desc:"Pick any campground: when its next dates open and what's bookable now",sizes:[[2,2],[4,2],[2,3]],def:[2,2]},
  app:{name:"App shortcut",desc:"Jump to a part of the site",sizes:[[2,1],[1,1]],def:[2,1]}
};
const uid=()=>Math.random().toString(36).slice(2,8);
const mk=(type,cfg)=>({id:type+"-"+uid(),type,w:T[type].def[0],h:T[type].def[1],cfg:cfg||{}});
const DEFAULT=()=>({v:6,cols:4,items:[mk("clock"),mk("events"),mk("watch"),mk("favorites"),mk("list"),mk("statVisited"),mk("statStates"),mk("camping"),mk("progress"),mk("calendar"),mk("potd"),mk("recent"),mk("topStates"),mk("countdown"),
  ...APPS.map(a=>{const it=mk("app",{target:a[0]});if(a[0]==="backup")it.w=1;return it})]});   // the main apps are large, Backup is the small one
let st=A.store.get("dash",null);if(!st||!Array.isArray(st.items)||![1,2,3,4].includes(st.cols))st=DEFAULT();
if((st.v||1)<4){st.v=4;if(!st.items.some(i=>i.type==="list"))st.items.splice(Math.min(1,st.items.length),0,mk("list"));A.store.set("dash",st)}
if((st.v||1)<3){st.v=3;if(!st.items.some(i=>i.type==="camping"))st.items.splice(Math.min(3,st.items.length),0,mk("camping"));if(!st.items.some(i=>i.type==="app"&&i.cfg.target==="trips"))st.items.push(mk("app",{target:"trips"}));A.store.set("dash",st)}
if((st.v||1)<2){st.v=2;st.items.forEach(it=>{if(it.type==="app"&&it.cfg&&it.cfg.target!=="backup"){it.w=2;it.h=1}});A.store.set("dash",st)}   // v2: main app shortcuts became large tiles
if((st.v||1)<5){   // v5: the favorites tile became "Saved parks & campgrounds"; put it near the top
  const i=st.items.findIndex(x=>x.type==="favorites"),it=i<0?mk("favorites"):st.items.splice(i,1)[0];it.w=2;it.h=2;st.items.splice(Math.min(1,st.items.length),0,it);st.v=5;A.store.set("dash",st)}
if((st.v||1)<6){st.v=6;let at=Math.min(1,st.items.length);if(!st.items.some(i=>i.type==="events"))st.items.splice(at++,0,mk("events"));if(!st.items.some(i=>i.type==="watch"))st.items.splice(at,0,mk("watch"));A.store.set("dash",st)}
const save=()=>A.store.set("dash",st);
const nameOf=it=>(it.cfg&&it.cfg.title)||(it.type==="app"?(APPS.find(x=>x[0]===it.cfg.target)||APPS[0])[2]:T[it.type].name);
const HAS_TITLE=new Set(["list","favorites","potd","countdown","recent","topStates","camping","events","watch"]);
let editing=false,visible=false,timer=0;

// ---------- data helpers ----------
const nps63=()=>A.parks.filter(p=>p.np63);
const visitedAll=()=>A.visited();
const yearOf=s=>Math.max(0,...(String(s||"").match(/\b(?:19|20)\d\d\b/g)||[0]).map(Number));
const favs=()=>A.store.get("favorites",[]).filter(id=>A.byId.has(id));
function openPark(id){A.focusOnMap(id)}
const pad=n=>String(n).padStart(2,"0");

// ---------- my list: saved in this browser, and in the cloud when signed in (cloud.js); newest copy wins ----------
const C=window.Cloud;
let myList=A.store.get("dashList",null);if(!myList||!Array.isArray(myList.items))myList={items:[],at:0};
let cloudSt=C?C.state():"off",pushT=0,listStale=false;
function saveList(added){myList.at=Date.now();A.store.set("dashList",myList);updateList(added);
  if(C&&cloudSt==="in"){clearTimeout(pushT);pushT=setTimeout(()=>C.put("list",myList),400)}}
function updateList(added){               // patch list tiles in place; wait while someone is typing in one (an item, or a new item)
  $$(".dw-list").forEach(t=>{const a=document.activeElement;if(t.contains(a)&&(a.matches("[data-ltext]")||(!added&&a.matches("[data-ladd] input")))){listStale=true;const s=t.querySelector("[data-sync]");if(s)s.outerHTML=syncHtml();return}
    const w=t.querySelector(".w-list");if(w)w.outerHTML=body.list()})}
const syncHtml=()=>({off:`<span class="w-sync" data-sync>This browser</span>`,loading:`<span class="w-sync" data-sync>Connecting…</span>`,
  out:`<button type="button" class="w-sync on" data-sync data-act="signin">Sign in to sync</button>`,in:`<span class="w-sync ok" data-sync title="Saved to your account">Synced</span>`,
  error:`<span class="w-sync bad" data-sync title="Saved in this browser; see Settings">Sync problem</span>`}[cloudSt]||"");
if(C){C.on(s=>{cloudSt=s;updateList()});
  C.watch("list",r=>{if(!r||!Array.isArray(r.items)){if(myList.at)C.put("list",myList);return}       // nothing in the cloud yet: upload this browser's list
    if(r.at>myList.at){myList=r;A.store.set("dashList",myList);updateList()}else if(r.at<myList.at)C.put("list",myList)})}
document.addEventListener("focusout",()=>{if(listStale)setTimeout(()=>{if(!document.activeElement||!document.activeElement.closest(".dw-list")){listStale=false;updateList()}},0)});

// ---------- campground and permit data from the Camping app (loaded in its frame only when a widget needs it) ----------
let CA=null,PA=null,campP=null;
function ensureCamp(){if(CA||campP)return;const f=document.getElementById("campFrame");if(!f)return;
  const get=()=>{try{return f.contentWindow&&f.contentWindow.CampAPI}catch(e){return null}};
  campP=new Promise(ok=>{const done=()=>{const a=get();if(a){window.removeEventListener("campapi-ready",done);ok(a)}};
    window.addEventListener("campapi-ready",done);f.addEventListener("load",()=>setTimeout(done,30));if(!f.src)f.src=f.dataset.src.split("#")[0];else done()});
  campP.then(a=>{CA=a;if(visible&&!editing)renderSoon()});
  f.addEventListener("load",()=>setTimeout(()=>{if(CA&&visible&&!editing)renderSoon()},50),{once:true})}
// a redraw triggered by data arriving waits while someone is typing in the dashboard (it would drop their text)
let renderPending=false;
function renderSoon(){const a=document.activeElement;if(a&&root.contains(a)&&a.matches("input,textarea,select")){renderPending=true;return}renderPending=false;render()}
document.addEventListener("focusout",()=>{if(renderPending)setTimeout(()=>{const a=document.activeElement;if(!(a&&root.contains(a)&&a.matches("input,textarea,select"))&&renderPending){renderPending=false;if(visible&&!editing)render()}},0)});   // the permits code loads just after the campgrounds
const getPA=()=>{if(!PA)try{PA=document.getElementById("campFrame").contentWindow.PermitsApp||null}catch(e){}return PA};
const DAY=864e5,today0=()=>{const d=new Date();d.setHours(0,0,0,0);return d.getTime()};
const PT={timeZone:"America/Los_Angeles"};   // release and permit times are Pacific, wherever this device is
const fmtD=(ms,pt)=>new Date(ms).toLocaleDateString("en-US",Object.assign({weekday:"short",month:"2-digit",day:"2-digit",year:"numeric"},pt?PT:{}));
const fmtT=(ms,pt)=>new Date(ms).toLocaleTimeString("en-US",Object.assign({hour:"numeric",minute:"2-digit"},pt?PT:{}))+(pt?" PT":"");
const ymd=(ms,pt)=>new Date(ms).toLocaleDateString("en-CA",pt?PT:{});
const inDays=(ms,pt)=>{const n=Math.round((Date.parse(ymd(ms,pt))-Date.parse(ymd(Date.now(),pt)))/DAY);return n<=0?"today":n===1?"tomorrow":"in "+n+" days"};
const tripAt=(d,t)=>new Date(d+"T"+(t||"00:00")).getTime();
const W_FIELDS=[["book","Bookable"],["thru","Released through"],["ndate","Next release date"],["ntime","Next release time"],["first","First date of season"],["last","Last date of season"],["rule","How it opens"],["sys","Booking site"],["sites","Number of sites"],["city","City"],["region","Region"],["notes","Notes"],["upd","Last updated"]];
const W_DEF=["book","thru","ndate","ntime","first","last","rule"];
const watchedIds=()=>{const s=new Set(st.items.filter(i=>i.type==="watch"&&i.cfg.camp).map(i=>i.cfg.camp));if(window.Saved)Saved.camps().forEach(c=>s.add(c.id));return[...s]};
function eventsOf(cfg){
  const days=cfg.days||90,inc=Object.assign({trips:true,releases:true,permits:true},cfg.inc||{}),t0=today0(),lim=t0+(days+1)*DAY,now=Date.now(),ev=[];
  if(inc.trips&&window.Trips)Trips.all().filter(t=>t.status!=="cancelled"&&t.status!=="done").forEach(t=>{const L=Trips.label,nm=L.titleOf(t),pk=L.parkName(t),site=t.res&&t.res.site?"Site "+t.res.site:"";
    const s=tripAt(t.start,t.startTime),e=tripAt(t.end||t.start,t.endTime),sub=[pk,site,t.res&&t.res.confirmation?"Res. "+t.res.confirmation:""].filter(Boolean).join(" · ");
    if(s>=t0&&s<lim)ev.push({at:s,timed:!!t.startTime,ic:L.TYPES[t.type].icon,k:"trip",t:(t.type==="camp"?"Check in: ":"")+nm,sub,trip:t.id});
    if(t.type==="camp"&&t.end&&t.end>t.start&&e>=t0&&e<lim)ev.push({at:e,timed:!!t.endTime,ic:"⇥",k:"trip",t:"Check out: "+nm,sub,trip:t.id})});
  if(inc.releases&&CA)watchedIds().forEach(id=>{const i=CA.info(id);if(i&&i.next&&i.next>=now&&i.next<lim&&!/every day/.test(i.nextNote))ev.push({at:i.next,pt:true,timed:!!i.nextTime,ic:"⏰",k:"rel",t:"Booking opens: "+i.name,sub:[i.park,i.nextNote].filter(Boolean).join(" · "),camp:id,park:i.park})});
  if(inc.permits&&getPA()&&PA.upcoming)PA.upcoming(new Date()).forEach(x=>{if(x.at>=now&&x.at<lim)ev.push({at:x.at,pt:true,timed:!x.approx,ic:"✎",k:"pm",t:(x.kind==="opens"?"Opens: ":"Closes: ")+x.title,sub:x.park,go:"permits"})});
  const seen=new Set();return ev.sort((a,b)=>a.at-b.at).filter(e=>{const k=e.t+e.at;if(seen.has(k))return false;seen.add(k);return true})}

// ---------- rendering ----------
const body={
  list(){const n=myList.items.length,d=myList.items.filter(i=>i.done).length;
    return `<div class="w-list"><div class="w-h w-list-h"><span>My list${n?` <em>${d}/${n}</em>`:""}</span>${syncHtml()}</div>
      <ul class="w-list-l">${myList.items.map(i=>`<li data-li="${esc(i.id)}"${i.done?' class="done"':""}><input type="checkbox" data-ldone ${i.done?"checked":""} aria-label="Done: ${esc(i.text)}"><input type="text" data-ltext value="${esc(i.text)}" maxlength="200" aria-label="Edit item"><button type="button" class="x" data-ldel aria-label="Delete ${esc(i.text)}">✕</button></li>`).join("")}</ul>
      ${n?"":`<p class="w-empty">Nothing yet. Add campsites to book, gear to buy, parks to see…</p>`}
      <form class="w-list-add" data-ladd><input type="text" maxlength="200" placeholder="Add an item…" aria-label="Add an item to my list"><button type="submit" class="w-btn">Add</button></form></div>`},
  clock(){return `<div class="w-clock"><div class="w-time" data-live="time"></div><div class="w-date" data-live="date"></div></div>`},
  calendar(){const d=new Date(),y=d.getFullYear(),m=d.getMonth(),first=new Date(y,m,1).getDay(),n=new Date(y,m+1,0).getDate();
    let cells="";for(let i=0;i<first;i++)cells+="<i></i>";for(let k=1;k<=n;k++)cells+=`<b${k===d.getDate()?' class="today" aria-current="date"':""}>${k}</b>`;
    return `<div class="w-cal"><div class="w-cal-h">${esc(d.toLocaleDateString([],{month:"long",year:"numeric"}))}</div><div class="w-cal-g" aria-hidden="true">${"SMTWTFS".split("").map(c=>`<span>${c}</span>`).join("")}${cells}</div></div>`},
  progress(){const np=nps63(),v=np.filter(p=>A.isChecked(p.id)).length,pc=np.length?v/np.length:0,R=42,C=2*Math.PI*R;
    return `<div class="w-prog"><svg viewBox="0 0 100 100" role="img" aria-label="${v} of ${np.length} national parks visited"><circle cx="50" cy="50" r="${R}" class="trk"/><circle cx="50" cy="50" r="${R}" class="bar" stroke-dasharray="${(C*pc).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 50 50)"/><text x="50" y="49" text-anchor="middle" class="big">${v}</text><text x="50" y="65" text-anchor="middle" class="sm">of ${np.length}</text></svg>
      <div class="w-prog-t"><b>National parks</b><span>${Math.round(pc*100)}% visited</span><span>${np.length-v} to go</span></div></div>`},
  statVisited(){return `<div class="w-stat"><b>${visitedAll().length}</b><span>Visited overall</span></div>`},
  statLeft(){const np=nps63();return `<div class="w-stat"><b>${np.filter(p=>!A.isChecked(p.id)).length}</b><span>Parks left</span></div>`},
  statStates(){const s=new Set();visitedAll().forEach(p=>p.states.forEach(x=>s.add(x)));return `<div class="w-stat"><b>${s.size}</b><span>States visited</span></div>`},
  favorites(tile){const SV=window.Saved,f=favs().map(id=>A.byId.get(id)).filter(Boolean),cs=SV?SV.camps():[];
    const star=(on,l)=>SV?SV.star(on,l):"";
    const pk=f.map(p=>`<li data-sv-park="${esc(p.id)}">${star(true,A.disp(p))}<button type="button" class="go" data-open="${esc(p.id)}"><b>${esc(A.disp(p))}</b><span>${esc([A.fld(p,"d"),A.fld(p,"city")||p.states.slice(0,1).join("")].filter(Boolean).join(" · "))}</span></button></li>`).join("");
    const cg=cs.map(c=>`<li data-sv-camp="${esc(c.id)}">${star(true,c.name)}<button type="button" class="go" data-camp="${esc(c.id)}" data-park="${esc(c.park)}"><b>${esc(c.name)}</b><span>${esc([c.park,c.city].filter(Boolean).join(" · "))}</span></button></li>`).join("");
    return `<div class="w-fav w-sv"><div class="w-h">Saved <em>${f.length+cs.length}</em></div>
      <div class="w-sv-b"><div class="w-sv-sec">Campgrounds (${cs.length})</div>${cg?`<ul class="w-sv-l">${cg}</ul>`:`<p class="w-empty">Star a campground on the Camping tab.</p>`}
      <div class="w-sv-sec">Parks (${f.length})</div>${pk?`<ul class="w-sv-l">${pk}</ul>`:`<p class="w-empty">Star a park in the Park List.</p>`}</div>
      <div class="w-row"><button type="button" class="w-btn" data-act="addfav">+ Add park</button><button type="button" class="w-btn" data-go="camping">Find campgrounds</button></div></div>`},
  potd(){const np=nps63(),d=new Date(),i=(d.getFullYear()*372+d.getMonth()*31+d.getDate())%np.length,p=np[i];
    return `<div class="w-potd"><div class="w-h">Park of the day</div><b>${esc(A.disp(p))}</b><span>${esc(p.states.slice(0,2).join(", "))}</span><p>${esc((A.fld(p,"hl")||p.blurb||"").slice(0,140))}</p><div class="w-row"><button type="button" class="w-btn" data-open="${esc(p.id)}">Show on map</button><button type="button" class="w-btn" data-fav="${esc(p.id)}">${favs().includes(p.id)?"✓ Favorite":"+ Favorite"}</button></div></div>`},
  countdown(tile){const c=A.store.get("countdown",null);let main='<p class="w-empty">No trip planned yet.</p>';
    const pin=tile&&tile.cfg&&tile.cfg.trip&&window.Trips?Trips.all().find(t=>t.id===tile.cfg.trip):null;
    const nx=pin||(!(c&&c.date)&&window.Trips&&Trips.upcoming(1)[0]);if(nx){const days=Trips.daysUntil(nx);main=`<div class="w-cd"><b>${Math.max(0,days)}</b><span>${days===1?"day":"days"} until</span></div><div class="w-cd-t">${esc(Trips.label.titleOf(nx))}</div>`}
    if(!pin&&c&&c.date){const days=Math.round((new Date(c.date+"T00:00:00")-new Date(new Date().toDateString()))/864e5);
      main=days>=0?`<div class="w-cd"><b>${days}</b><span>${days===1?"day":"days"} until</span></div><div class="w-cd-t">${esc(c.title||"Your trip")}</div>`:`<div class="w-cd-t">${esc(c.title||"Your trip")} was ${-days} day${days===-1?"":"s"} ago</div>`}
    return `<div class="w-count"><div class="w-h">Trip countdown</div>${main}<button type="button" class="w-btn" data-act="trip">${c&&c.date?"Change trip":"Set a trip"}</button></div>`},
  recent(){const l=visitedAll().map(p=>({p,y:yearOf(A.fld(p,"year"))})).filter(x=>x.y).sort((a,b)=>b.y-a.y).slice(0,5);
    return `<div class="w-rec"><div class="w-h">Recently visited</div>${l.length?`<ul>${l.map(x=>`<li><button type="button" data-open="${esc(x.p.id)}">${esc(A.disp(x.p))}</button><span>${x.y}</span></li>`).join("")}</ul>`:`<p class="w-empty">Add a year in the list's "Year Last Visited" column to see your latest trips here.</p>`}</div>`},
  topStates(){const m=new Map();visitedAll().forEach(p=>{const s=p.states[0];if(s)m.set(s,(m.get(s)||0)+1)});const l=[...m].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])).slice(0,5),mx=l[0]?l[0][1]:1;
    return `<div class="w-top"><div class="w-h">Top states</div>${l.length?`<ul>${l.map(([s,n])=>`<li><span>${esc(s)}</span><i style="--w:${Math.round(n/mx*100)}%"></i><b>${n}</b></li>`).join("")}</ul>`:`<p class="w-empty">Mark places as visited to see your top states.</p>`}</div>`},
  camping(tile){const Tr=window.Trips;if(!Tr)return `<div class="w-camp"><p class="w-empty">Trip Planner is loading…</p></div>`;
    const up=Tr.upcoming((tile&&tile.cfg&&tile.cfg.n)||3),L=Tr.label;
    const row=t=>{const d=Tr.daysUntil(t);return `<li><button type="button" data-trip="${esc(t.id)}"><span>${L.TYPES[t.type].icon}</span><b>${esc(L.titleOf(t))}</b><i>${esc(L.fmtRange(t.start,t.end))}</i><em>${d<=0?"now":d===1?"tomorrow":"in "+d+" days"}</em></button></li>`};
    const big=up[0];
    return `<div class="w-camp"><div class="w-h">Camping plan</div>${big?`<div class="w-camp-top"><button type="button" class="w-camp-name" data-trip="${esc(big.id)}">${L.TYPES[big.type].icon} ${esc(L.titleOf(big))}</button><span>${esc(L.fmtRange(big.start,big.end))}${big.type==="camp"&&L.nights(big)?` · ${L.nights(big)} night${L.nights(big)>1?"s":""}`:""}</span><span>${esc(L.parkName(big)||big.place||"")}</span><em class="pill st-${big.status}">${L.STATUS[big.status]}</em><b class="w-camp-d">${Tr.daysUntil(big)<=0?"Happening now":Tr.daysUntil(big)===1?"Tomorrow":"In "+Tr.daysUntil(big)+" days"}</b></div>${up.length>1?`<ul class="w-camp-l">${up.slice(1).map(row).join("")}</ul>`:""}`:`<p class="w-empty">No upcoming plans. Start one and it shows up here and on the calendar.</p>`}
      <div class="w-row"><button type="button" class="w-btn" data-act="openplanner">Open planner</button><button type="button" class="w-btn" data-act="newcamp">+ Camping</button><button type="button" class="w-btn" data-act="newhike">+ Hike</button></div></div>`},
  events(tile){const c=tile.cfg||{},days=c.days||90,inc=Object.assign({trips:true,releases:true,permits:true},c.inc||{});if((inc.releases||inc.permits)&&!CA)ensureCamp();
    const ev=eventsOf(c),wait=(inc.releases||inc.permits)&&!CA;
    const li=e=>{const tg=e.trip?`data-trip="${esc(e.trip)}"`:e.camp?`data-camp="${esc(e.camp)}" data-park="${esc(e.park)}"`:e.go?`data-go="${esc(e.go)}"`:"";
      return `<li class="ev-${e.k}"><button type="button" ${tg}><span class="ev-ic" aria-hidden="true">${esc(e.ic)}</span><span class="ev-d"><b>${esc(fmtD(e.at,e.pt))}</b>${e.timed?`<i>${esc(fmtT(e.at,e.pt))}</i>`:""}</span><span class="ev-t"><b>${esc(e.t)}</b>${e.sub?`<i>${esc(e.sub)}</i>`:""}</span><em>${esc(inDays(e.at,e.pt))}</em></button></li>`};
    return `<div class="w-ev"><div class="w-h">Upcoming events <em>next ${days} days</em></div>
      ${ev.length?`<ul class="w-ev-l">${ev.map(li).join("")}</ul>`:`<p class="w-empty">${wait?"Loading release dates…":"Nothing in the next "+days+" days. Add trips in the Trip Planner, or star or watch a campground."}</p>`}
      ${wait&&ev.length?`<p class="w-note">Loading release dates…</p>`:""}</div>`},
  watch(tile){const id=tile.cfg&&tile.cfg.camp;
    if(!id)return `<div class="w-watch"><div class="w-h">Campground watch</div><p class="w-empty">Pick a campground to see when its dates open and what's bookable now.</p><div class="w-row"><button type="button" class="w-btn" data-act="wset">Choose a campground</button></div></div>`;
    if(!CA){ensureCamp();return `<div class="w-watch"><div class="w-h">Campground watch</div><p class="w-empty">Loading…</p></div>`}
    const i=CA.info(id);if(!i)return `<div class="w-watch"><div class="w-h">Campground watch</div><p class="w-empty">That campground is no longer listed.</p><div class="w-row"><button type="button" class="w-btn" data-act="wset">Choose another</button></div></div>`;
    const F=Object.fromEntries(i.fields.map(f=>[f[0],f])),keys=(tile.cfg.fields&&tile.cfg.fields.length?tile.cfg.fields:W_DEF).filter(k=>F[k]);
    const bk=F.book?F.book[2]:"";
    return `<div class="w-watch"><div class="w-h">Campground watch</div>
      <button type="button" class="w-watch-n" data-camp="${esc(i.id)}" data-park="${esc(i.park)}"><b>${esc(i.name)}</b><span>${esc(i.park)}</span></button>
      ${i.next?`<div class="w-watch-next"><b>${esc(inDays(i.next,true))}</b><span>next dates open ${esc(fmtD(i.next,true))}${i.nextTime?" at "+esc(fmtT(i.next,true)):""}</span></div>`:""}
      <dl class="w-watch-f">${keys.map(k=>`<div${k==="notes"?' class="wide"':""}><dt>${esc(F[k][1])}</dt><dd${k==="book"?` class="bk ${bk==="Yes"?"yes":"no"}"`:""}>${esc(F[k][2]||"—")}</dd></div>`).join("")}</dl>
      <div class="w-row"><button type="button" class="w-btn" data-camp="${esc(i.id)}" data-park="${esc(i.park)}">Open on Camping tab</button><button type="button" class="w-btn" data-act="wset">Change</button></div></div>`},
  app(tile){const a=APPS.find(x=>x[0]===tile.cfg.target)||APPS[0],lg=tile.w>=2;return `<button type="button" class="w-app${lg?" lg":""}" data-go="${a[0]}"><span class="ico">${a[1]}</span><span class="alb">${esc(a[2])}${lg?`<small>${esc(a[3])}</small>`:""}</span></button>`}
};
function tileHtml(it,i,n){
  const t=T[it.type],name=nameOf(it);
  const w=Math.min(it.w,st.cols),h=it.h;
  return `<section class="dw dw-${it.type}${it.type==="app"&&it.w>=2?" lg":""}" data-id="${esc(it.id)}" style="grid-column:span ${w};grid-row:span ${h}" aria-label="${esc(name)}">
    ${body[it.type](it)}
    <div class="dw-edit"><button type="button" class="dw-rm" data-edit="rm" aria-label="Remove ${esc(name)}">−</button><button type="button" class="dw-set" data-edit="set" aria-label="Settings for ${esc(name)}">⚙</button>
      ${t.sizes.length>1?`<button type="button" class="dw-sz" data-edit="size" aria-label="Change size of ${esc(name)}">⤡</button>`:""}
      <span class="dw-mv"><button type="button" data-edit="prev" aria-label="Move ${esc(name)} earlier"${i===0?" disabled":""}>‹</button><button type="button" data-edit="next" aria-label="Move ${esc(name)} later"${i===n-1?" disabled":""}>›</button></span></div></section>`}
function layout(){
  const wrap=$("#dashWrap"),W=wrap.clientWidth||360,gap=10,cols=st.cols;
  const cell=(W-gap*(cols-1))/cols,rowh=Math.min(cell,cols>=3?132:118);
  root.style.setProperty("--cols",cols);root.style.setProperty("--rowh",Math.max(64,rowh).toFixed(1)+"px");
  wrap.style.maxWidth={1:"430px",2:"600px",3:"720px",4:"820px"}[cols];
}
function render(){
  root.innerHTML=st.items.map((it,i)=>tileHtml(it,i,st.items.length)).join("");
  root.classList.toggle("editing",editing);layout();tick();
  st.items.forEach(it=>{const ttl=it.cfg&&it.cfg.title;if(!ttl||!HAS_TITLE.has(it.type))return;const h=root.querySelector(`[data-id="${CSS.escape(it.id)}"] .w-h`);if(!h)return;
    const w=document.createTreeWalker(h,NodeFilter.SHOW_TEXT);let n;while((n=w.nextNode())&&!n.textContent.trim());if(n)n.textContent=ttl+(n.nextSibling?" ":"")});
  drawMgr();
  $$("#dashCols button").forEach(b=>{const on=+b.dataset.c===st.cols;b.classList.toggle("on",on);b.setAttribute("aria-pressed",on)});
}
function tick(){
  const d=new Date();
  $$("[data-live=time]").forEach(e=>e.textContent=d.toLocaleTimeString([],{hour:"numeric",minute:"2-digit"}));
  $$("[data-live=date]").forEach(e=>e.textContent=d.toLocaleDateString("en-US",{weekday:"long",month:"2-digit",day:"2-digit",year:"numeric"}));
}

// ---------- editing ----------
function setEditing(on){editing=on;document.body.classList.toggle("dash-editing",on);$("#dashEdit").textContent=on?"Done":"Edit";$("#dashEdit").setAttribute("aria-pressed",on);
  $("#dashTools").hidden=!on;render()}
$("#dashEdit").onclick=()=>setEditing(!editing);
$$("#dashCols button").forEach(b=>b.onclick=()=>{st.cols=+b.dataset.c;save();render();toast(`${st.cols} across`)});
const toast=m=>{const t=$("#toast");t.innerHTML="<span></span>";t.firstChild.textContent=m;t.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(()=>t.hidden=true,2500)};
$("#dashReset").onclick=()=>{if(confirm("Put the dashboard back to the default layout? Your favorites and trip stay."))  {st=DEFAULT();save();render()}};
root.addEventListener("click",e=>{
  const ed=e.target.closest("[data-edit]");
  if(ed){const tile=ed.closest(".dw"),i=st.items.findIndex(x=>x.id===tile.dataset.id),it=st.items[i],k=ed.dataset.edit;
    if(k==="set"){openSet(it.id);return}
    if(k==="rm"){const sn=st.items.slice();st.items.splice(i,1);save();render();const tt=$("#toast");tt.innerHTML='<span>Removed</span><button type="button">Undo</button>';tt.querySelector("button").onclick=()=>{st.items=sn;save();render();tt.hidden=true};tt.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(()=>tt.hidden=true,6000);return}
    if(k==="size"){const sz=T[it.type].sizes,j=sz.findIndex(s=>s[0]===it.w&&s[1]===it.h),nx=sz[(j+1)%sz.length];it.w=nx[0];it.h=nx[1];save();render();return}
    if(k==="prev"||k==="next"){const j=i+(k==="prev"?-1:1);if(j<0||j>=st.items.length)return;[st.items[i],st.items[j]]=[st.items[j],st.items[i]];save();render();const nb=root.querySelector(`[data-id="${CSS.escape(it.id)}"] [data-edit=${k}]`)||root.querySelector(`[data-id="${CSS.escape(it.id)}"] [data-edit]`);nb&&nb.focus();return}
  }
  if(editing)return;                       // controls only act outside edit mode
  const go=e.target.closest("[data-go]");if(go){const t=go.dataset.go;if(t==="backup")A.backup();else A.showTab(t);return}
  const sv=e.target.closest("[data-star]");if(sv&&window.Saved){const lp=sv.closest("[data-sv-park]"),lc=sv.closest("[data-sv-camp]");
    if(lp)Saved.togglePark(lp.dataset.svPark);else if(lc)Saved.removeCamp(lc.dataset.svCamp);A.toast("Removed from saved");return}
  const cb=e.target.closest("[data-camp]");if(cb){A.openCamp(cb.dataset.camp,cb.dataset.park);return}
  const op=e.target.closest("[data-open]");if(op){openPark(op.dataset.open);return}
  const uf=e.target.closest("[data-unfav]");if(uf){if(window.Saved&&Saved.isPark(uf.dataset.unfav))Saved.togglePark(uf.dataset.unfav);render();return}
  const fv=e.target.closest("[data-fav]");if(fv){const id=fv.dataset.fav,f=favs();if(window.Saved)Saved.togglePark(id);else A.store.set("favorites",f.includes(id)?f.filter(x=>x!==id):[...f,id]);render();return}
  const tr=e.target.closest("[data-trip]");if(tr){window.Trips&&Trips.open(tr.dataset.trip);return}
  const li=e.target.closest("[data-li]");if(li&&e.target.closest("[data-ldel]")){const i=myList.items.findIndex(x=>x.id===li.dataset.li),gone=myList.items[i];
    myList.items.splice(i,1);saveList();const tt=$("#toast");tt.innerHTML='<span>Deleted</span><button type="button">Undo</button>';tt.querySelector("button").onclick=()=>{myList.items.splice(i,0,gone);saveList();tt.hidden=true};tt.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(()=>tt.hidden=true,4000);return}
  const ac=e.target.closest("[data-act]");if(ac&&ac.dataset.act==="signin"){C&&C.signIn();return}
  if(ac&&ac.dataset.act==="wset"){const tile=ac.closest(".dw");if(tile)openSet(tile.dataset.id);return}
  if(ac){const k=ac.dataset.act;if(k==="addfav")openPicker();else if(k==="trip")openTrip();else if(k==="openplanner")window.Trips&&Trips.open();else if(k==="newcamp")window.Trips&&Trips.create("camp");else if(k==="newhike")window.Trips&&Trips.create("hike")}
});

root.addEventListener("change",e=>{const li=e.target.closest("[data-li]");if(!li)return;const it=myList.items.find(x=>x.id===li.dataset.li);if(!it)return;
  if(e.target.matches("[data-ldone]"))it.done=e.target.checked;
  else if(e.target.matches("[data-ltext]")){const v=e.target.value.trim();if(!v){e.target.value=it.text;return}it.text=v}
  saveList()});
root.addEventListener("keydown",e=>{if(e.key==="Enter"&&e.target.matches("[data-ltext]"))e.target.blur()});
root.addEventListener("submit",e=>{const f=e.target.closest("[data-ladd]");if(!f)return;e.preventDefault();const inp=f.querySelector("input"),v=inp.value.trim();if(!v)return;
  myList.items.push({id:uid()+uid(),text:v,done:false});saveList(true);setTimeout(()=>{const n=$(".dw-list [data-ladd] input");n&&n.focus()},0)});

// drag to reorder (edit mode): grab a tile and move it over another
{let drag=null;
  root.addEventListener("pointerdown",e=>{if(!editing||e.button>0||e.target.closest("button"))return;const tile=e.target.closest(".dw");if(!tile)return;
    drag={tile,x:e.clientX,y:e.clientY,moved:false,id:e.pointerId};tile.setPointerCapture(e.pointerId)});
  root.addEventListener("pointermove",e=>{if(!drag||e.pointerId!==drag.id)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(!drag.moved&&Math.hypot(dx,dy)<8)return;if(!drag.moved){drag.moved=true;drag.tile.classList.add("dragging")}
    drag.tile.style.transform="";const r=drag.tile.getBoundingClientRect();drag.tile.style.transform=`translate(${e.clientX-drag.x}px,${e.clientY-drag.y}px) scale(1.04)`;
    const under=[...root.querySelectorAll(".dw")].find(t=>{if(t===drag.tile)return false;const b=t.getBoundingClientRect();return e.clientX>b.left&&e.clientX<b.right&&e.clientY>b.top&&e.clientY<b.bottom});
    if(under){const kids=[...root.children],a=kids.indexOf(drag.tile),b=kids.indexOf(under);
      const before=r.left,beforeT=r.top;root.insertBefore(drag.tile,a<b?under.nextSibling:under);
      drag.tile.style.transform="";const r2=drag.tile.getBoundingClientRect();drag.x+=r2.left-before;drag.y+=r2.top-beforeT;   // keep the tile under the finger after the grid reflows
      drag.tile.style.transform=`translate(${e.clientX-drag.x}px,${e.clientY-drag.y}px) scale(1.04)`}});
  const end=e=>{if(!drag||e.pointerId!==drag.id)return;const d=drag;drag=null;d.tile.classList.remove("dragging");d.tile.style.transform="";
    if(d.moved){const order=[...root.children].map(t=>t.dataset.id);st.items.sort((a,b)=>order.indexOf(a.id)-order.indexOf(b.id));save();render()}};
  root.addEventListener("pointerup",end);root.addEventListener("pointercancel",end)}

// ---------- dialogs ----------
const addDlg=$("#dashAdd");
$("#dashAddBtn").onclick=()=>{
  const w=Object.entries(T).filter(([k])=>k!=="app").map(([k,t])=>`<li><div><b>${esc(t.name)}</b><span>${esc(t.desc)}</span></div><button type="button" data-add="${k}">Add</button></li>`).join("");
  const a=APPS.map(x=>`<li><div><b>${x[1]} ${esc(x[2])}</b><span>${esc(x[3])}</span></div><button type="button" data-addapp="${x[0]}">Add</button></li>`).join("");
  $("#dashAddList").innerHTML=`<h3>Widgets</h3><ul>${w}</ul><h3>App shortcuts</h3><ul>${a}</ul>`;addDlg.showModal()};
addDlg.addEventListener("click",e=>{const b=e.target.closest("button[data-add],button[data-addapp]");if(!b)return;
  st.items.push(b.dataset.add?mk(b.dataset.add):mk("app",{target:b.dataset.addapp}));save();render();addDlg.close();toast("Added to the end of your dashboard");
  setTimeout(()=>{const last=root.lastElementChild;last&&last.scrollIntoView({block:"center",behavior:reduce.matches?"auto":"smooth"})},60)});
const pick=$("#dashPick");
function openPicker(){$("#dashPickQ").value="";drawPick();pick.showModal();setTimeout(()=>$("#dashPickQ").focus(),30)}
function drawPick(){const q=$("#dashPickQ").value.toLowerCase().trim(),f=new Set(favs());
  const list=[...A.parks,...A.caParks].filter(p=>!q||(A.disp(p)+" "+A.fld(p,"state")).toLowerCase().includes(q)).sort((a,b)=>(b.np63-a.np63)||A.disp(a).localeCompare(A.disp(b))).slice(0,150);
  $("#dashPickList").innerHTML=list.map(p=>`<li><button type="button" data-pick="${esc(p.id)}" aria-pressed="${f.has(p.id)}"><span>${f.has(p.id)?"✓":"+"}</span><b>${esc(A.disp(p))}</b><i>${esc(A.fld(p,"d"))} · ${esc(A.fld(p,"state")||p.states[0]||"")}</i></button></li>`).join("")||"<li class='w-empty'>No matches</li>"}
$("#dashPickQ").oninput=drawPick;
$("#dashPickList").onclick=e=>{const b=e.target.closest("[data-pick]");if(!b)return;const id=b.dataset.pick,f=favs();if(window.Saved)Saved.togglePark(id);else A.store.set("favorites",f.includes(id)?f.filter(x=>x!==id):[...f,id]);drawPick();render()};
$("#dashPickDone").onclick=()=>pick.close();
const trip=$("#dashTrip");
function openTrip(){const c=A.store.get("countdown",{})||{};$("#tripTitle").value=c.title||"";$("#tripDate").value=c.date||"";trip.showModal()}
$("#tripSave").onclick=e=>{e.preventDefault();const date=$("#tripDate").value;if(!date){$("#tripDate").focus();return}A.store.set("countdown",{title:$("#tripTitle").value.trim(),date});trip.close();render()};
$("#tripClear").onclick=()=>{A.store.set("countdown",null);trip.close();render()};
$("#tripCancel").onclick=()=>trip.close();

// ---------- widget manager in the edit toolbar: every widget, with move, settings and remove ----------
function drawMgr(){const m=$("#dashMgr");if(!m)return;if(!editing){m.innerHTML="";return}const n=st.items.length;
  m.innerHTML=`<div class="dm-h">Your widgets (${n})</div><ol>${st.items.map((it,i)=>`<li data-mid="${esc(it.id)}"><span class="dm-n">${esc(nameOf(it))}${it.type==="watch"&&it.cfg.camp&&CA&&CA.info(it.cfg.camp)?` <i>${esc(CA.info(it.cfg.camp).name)}</i>`:""}</span>
    <button type="button" data-m="up" aria-label="Move ${esc(nameOf(it))} up"${i===0?" disabled":""}>↑</button><button type="button" data-m="down" aria-label="Move ${esc(nameOf(it))} down"${i===n-1?" disabled":""}>↓</button>
    <button type="button" data-m="set" aria-label="Settings for ${esc(nameOf(it))}">⚙</button><button type="button" data-m="rm" class="rm" aria-label="Remove ${esc(nameOf(it))}">✕</button></li>`).join("")}</ol>`}
function moveItem(id,to){const i=st.items.findIndex(x=>x.id===id);if(i<0)return;const j=Math.max(0,Math.min(st.items.length-1,to==="top"?0:to==="bottom"?st.items.length-1:to==="up"?i-1:i+1));if(j===i)return;
  const [it]=st.items.splice(i,1);st.items.splice(j,0,it);save();render()}
document.getElementById("dashTools").insertAdjacentHTML("beforeend",'<div id="dashMgr" class="dash-mgr"></div>');
$("#dashMgr").addEventListener("click",e=>{const b=e.target.closest("[data-m]");if(!b)return;const id=b.closest("[data-mid]").dataset.mid,k=b.dataset.m;
  if(k==="set")openSet(id);else if(k==="rm"){const sn=st.items.slice();st.items=st.items.filter(x=>x.id!==id);save();render();A.toast("Removed","Undo",()=>{st.items=sn;save();render()})}
  else{moveItem(id,k);const nb=$(`#dashMgr [data-mid="${CSS.escape(id)}"] [data-m="${k}"]`);nb&&!nb.disabled&&nb.focus()}});

// ---------- one settings box per widget: name, size, position, and its own options ----------
document.body.insertAdjacentHTML("beforeend",`<dialog id="dashSet" class="tdlg"><form method="dialog"><button class="tdlg-x" aria-label="Close">✕</button></form><div class="in"><h2 id="dashSetH">Widget settings</h2><div id="dashSetB" class="dset"></div>
  <div class="act"><button type="button" id="dashSetRm" class="ghost">Remove widget</button><button type="button" id="dashSetDone" class="pri">Done</button></div></div></dialog>`);
const setDlg=$("#dashSet");let setId=null;
const sizeLbl=s=>`${s[0]} wide × ${s[1]} tall`;
function openSet(id){setId=id;drawSet();if(!setDlg.open)setDlg.showModal();const f=setDlg.querySelector(".dset input[type=search]")||setDlg.querySelector(".dset input,.dset select");f&&setTimeout(()=>f.focus(),30)}
function drawSet(q){const it=st.items.find(x=>x.id===setId);if(!it){setDlg.close();return}const t=T[it.type],c=it.cfg||(it.cfg={}),i=st.items.indexOf(it),n=st.items.length;
  $("#dashSetH").textContent=nameOf(it)+": settings";let h="";
  if(HAS_TITLE.has(it.type))h+=`<label>Name<input data-s="title" value="${esc(c.title||"")}" placeholder="${esc(t.name)}" maxlength="60"></label>`;
  if(t.sizes.length>1)h+=`<label>Size<select data-s="size">${t.sizes.map((s,k)=>`<option value="${k}"${s[0]===it.w&&s[1]===it.h?" selected":""}>${sizeLbl(s)}</option>`).join("")}</select></label>`;
  h+=`<div class="dset-pos"><span>Position: ${i+1} of ${n}</span><button type="button" data-pos="top"${i===0?" disabled":""}>Move to top</button><button type="button" data-pos="up"${i===0?" disabled":""}>Up</button><button type="button" data-pos="down"${i===n-1?" disabled":""}>Down</button><button type="button" data-pos="bottom"${i===n-1?" disabled":""}>Move to bottom</button></div>`;
  if(it.type==="events"){const inc=Object.assign({trips:true,releases:true,permits:true},c.inc||{});
    h+=`<label>Show the next<select data-s="days">${[7,14,30,60,90,180,365].map(d=>`<option value="${d}"${(c.days||90)===d?" selected":""}>${d} days</option>`).join("")}</select></label>
      <fieldset><legend>Include</legend>${[["trips","My trips (check-in and check-out)"],["releases","Booking releases for saved and watched campgrounds"],["permits","Permit and lottery openings and deadlines"]].map(([k,l])=>`<label class="chk"><input type="checkbox" data-inc="${k}"${inc[k]?" checked":""}> ${l}</label>`).join("")}</fieldset>`}
  if(it.type==="watch"){ensureCamp();const cur=c.camp&&CA&&CA.info(c.camp);q=q==null?"":q;
    h+=`<label>Campground<input type="search" data-s="q" value="${esc(q)}" placeholder="Search campgrounds, parks or towns…" autocomplete="off"></label>
      <p class="dset-cur">${cur?`Watching: <b>${esc(cur.name)}</b> · ${esc(cur.park)}`:c.camp?"Loading…":"No campground chosen yet."}</p><ul class="dash-picklist dset-res" id="dashSetRes">${watchRes(q,c.camp)}</ul>
      <fieldset><legend>Show</legend>${W_FIELDS.map(([k,l])=>`<label class="chk"><input type="checkbox" data-fld="${k}"${(c.fields&&c.fields.length?c.fields:W_DEF).includes(k)?" checked":""}> ${l}</label>`).join("")}</fieldset>`}
  if(it.type==="countdown"&&window.Trips){const l=Trips.all().filter(x=>x.status!=="cancelled").sort((a,b)=>a.start.localeCompare(b.start));
    h+=`<label>Count down to<select data-s="trip"><option value="">My next trip</option>${l.map(x=>`<option value="${esc(x.id)}"${c.trip===x.id?" selected":""}>${esc(Trips.label.titleOf(x))} · ${esc(Trips.label.fmtRange(x.start,x.end))}</option>`).join("")}</select></label>`}
  if(it.type==="camping")h+=`<label>Plans shown<select data-s="n">${[1,2,3,4,5,6].map(k=>`<option value="${k}"${(c.n||3)===k?" selected":""}>${k}</option>`).join("")}</select></label>`;
  if(it.type==="app")h+=`<label>Opens<select data-s="target">${APPS.map(a=>`<option value="${a[0]}"${c.target===a[0]?" selected":""}>${esc(a[2])}</option>`).join("")}</select></label>`;
  $("#dashSetB").innerHTML=h}
function watchRes(q,sel){if(!CA)return `<li class="w-empty">Loading campgrounds…</li>`;q=(q||"").toLowerCase().trim();if(!q)return "";
  const w=q.split(/\s+/),l=CA.list().filter(r=>{const s=(r.name+" "+r.park+" "+r.city).toLowerCase();return w.every(x=>s.includes(x))}).slice(0,40);
  return l.map(r=>`<li><button type="button" data-wpick="${esc(r.id)}" aria-pressed="${r.id===sel}"><span>${r.id===sel?"✓":"+"}</span><b>${esc(r.name)}</b><i>${esc([r.park,r.city].filter(Boolean).join(" · "))}</i></button></li>`).join("")||`<li class="w-empty">No matches</li>`}
const setIt=()=>st.items.find(x=>x.id===setId);
$("#dashSetB").addEventListener("input",e=>{const it=setIt();if(!it)return;const k=e.target.dataset.s;
  if(k==="q"){$("#dashSetRes").innerHTML=watchRes(e.target.value,it.cfg.camp);return}
  if(k==="title"){it.cfg.title=e.target.value.trim();save();render();$("#dashSetH").textContent=nameOf(it)+": settings"}});
$("#dashSetB").addEventListener("change",e=>{const it=setIt();if(!it)return;const g=e.target,k=g.dataset.s,c=it.cfg;
  if(k==="size"){const s=T[it.type].sizes[+g.value];it.w=s[0];it.h=s[1]}
  else if(k==="days"||k==="n")c[k]=+g.value;else if(k==="trip"||k==="target")c[k]=g.value;
  else if(g.dataset.inc){c.inc=Object.assign({trips:true,releases:true,permits:true},c.inc||{});c.inc[g.dataset.inc]=g.checked}
  else if(g.dataset.fld){c.fields=[...$$("#dashSetB [data-fld]")].filter(x=>x.checked).map(x=>x.dataset.fld)}
  else return;save();render()});
$("#dashSetB").addEventListener("click",e=>{const it=setIt();if(!it)return;const p=e.target.closest("[data-pos]");if(p){moveItem(it.id,p.dataset.pos);drawSet();return}
  const w=e.target.closest("[data-wpick]");if(w){it.cfg.camp=w.dataset.wpick;save();render();const q=($("#dashSetB [data-s=q]")||{}).value;drawSet(q);A.toast("Watching "+((CA&&CA.info(it.cfg.camp)||{}).name||"campground"))}});
$("#dashSetDone").onclick=()=>setDlg.close();
$("#dashSetRm").onclick=()=>{const it=setIt();if(!it)return;const sn=st.items.slice();st.items=st.items.filter(x=>x!==it);save();setDlg.close();render();A.toast("Removed","Undo",()=>{st.items=sn;save();render()})};
setDlg.addEventListener("close",()=>{setId=null});

// ---------- lifecycle ----------
window.Dashboard={
  show(){visible=true;render();clearInterval(timer);let k=0;timer=setInterval(()=>{tick();if(++k%60===0&&!editing&&!document.querySelector("#tab-dashboard dialog[open],#dashSet[open]")&&!root.contains(document.activeElement))render()},1000)},
  hide(){visible=false;clearInterval(timer);if(editing)setEditing(false)}
};
A.subscribe(()=>{if(visible&&!editing)render()});
window.Saved&&Saved.on(()=>{if(visible&&!editing)render()});
setTimeout(()=>{window.Trips&&Trips.subscribe(()=>{if(visible&&!editing)render()});if(visible&&!editing)render()},0);
if(document.body.classList.contains("dash"))window.Dashboard.show();   // app.js may have opened this tab before this file loaded
window.addEventListener("resize",()=>{if(visible)layout()});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&editing&&visible&&!document.querySelector("dialog[open]"))setEditing(false)});
})();
