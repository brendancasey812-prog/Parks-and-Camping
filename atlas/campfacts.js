/* Parks Atlas: one standard set of facts for every campground, computed the same way as the Camping table
   (availability/app.js): next release, the nights it opens, how far ahead you can book now, season, status.
   Needs availability/engine.js and the camping data files (seasons, observed, bookable, yose-history, alerts). */
(function(){
"use strict";
const E=window.Engine,SEAS=window.SEASONS||{},SYS=window.SYSTEMS||{},RC=window.RECGOV_CITY||{};
const OBS=()=>window.OBSERVED||{},BK=()=>window.BOOKABLE||{},TY=()=>window.YOSE_TYPICAL||{};
const MON3=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const pad=n=>String(n).padStart(2,"0");
const DTF=new Map(),dtf=o=>{const k=JSON.stringify(o);if(!DTF.has(k))DTF.set(k,new Intl.DateTimeFormat("en-US",Object.assign({timeZone:E.TZ},o)));return DTF.get(k)};
const ptParts=d=>{const g={};dtf({hourCycle:"h23",year:"numeric",month:"numeric",day:"numeric",hour:"numeric",minute:"numeric"}).formatToParts(d).forEach(x=>g[x.type]=+x.value);return g};
let tdC={t:0,v:""};const todayPT=()=>{const n=Date.now();if(n-tdC.t<60000)return tdC.v;const p=ptParts(new Date(n));tdC={t:n,v:E.iso(p.year,p.month,p.day)};return tdC.v};
const isoMdy=iso=>{const [y,m,d]=String(iso).split("-");return m+"/"+d+"/"+y};
const addDaysISO=(iso,n)=>{const t=new Date(iso+"T12:00:00Z");t.setUTCDate(t.getUTCDate()+n);return t.toISOString().slice(0,10)};
const fDate=d=>dtf({month:"2-digit",day:"2-digit",year:"numeric"}).format(d);
const fWd=d=>dtf({weekday:"short"}).format(d);
const fTime=d=>dtf({hour:"numeric",minute:"2-digit",timeZoneName:"short"}).format(d);
function countdown(at){const ms=at-new Date();if(ms<=0)return "now";const s=Math.floor(ms/1000),d=Math.floor(s/86400),h=Math.floor(s%86400/3600),m=Math.floor(s%3600/60);
  if(d>=60)return "in "+Math.round(d/30.4)+" months";if(d>=1)return "in "+d+" day"+(d>1?"s":"")+(d<10?" "+h+" h":"");if(h>=1)return "in "+h+" h "+m+" min";return "in "+m+" min"}
function monthsFrom(t){const out=new Set();String(t||"").split(/[,;]/).forEach(part=>{const ms=[...part.toLowerCase().matchAll(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/g)].map(m=>MON3.map(x=>x.toLowerCase()).indexOf(m[1])+1);
  if(ms.length>=2){let a=ms[0];const b=ms[ms.length-1];for(let i=0;i<12;i++){out.add(a);if(a===b)break;a=a===12?1:a+1}}else if(ms.length===1)out.add(ms[0])});return out.size?[...out].sort((a,b)=>a-b):null}

/* the row as the Camping table builds it: researched season, peak and site count merged in, nearest town filled */
const CA={};(window.CA_PARKS||[]).forEach(p=>{CA[(p[0]+" "+p[1]).toLowerCase()]=p[2]});
Object.assign(CA,{"benbow lake state recreation area":CA["benbow state recreation area"],"el capitan state beach":CA["el capitán state beach"],"hearst san simeon state park":CA["san simeon state park"],
  "manresa uplands state beach":CA["manresa state beach"],"patrick's point state park":CA["sue-meg state park"],"sugar pine point state park":CA["ed z'berg sugar pine point state park"],
  "tahoe state recreation area":"Tahoe City","tolowa dunes state park":"Crescent City","devils postpile national monument":"Mammoth Lakes"});
function prep(list){
  const out=list.map(s=>{const x=Object.assign({},s,{updated:s.updated||window.DATA_CHECKED,openDates:"",peakDates:"",sites:null,sitesNote:"",seasonSrc:[]}),r=SEAS[s.id];
    if(r){Object.assign(x,{openDates:r.openDates||"",peakDates:r.peakDates||"",sites:r.sites??null,sitesNote:r.sitesNote||"",seasonSrc:r.src||[],years:r.years||null});
      if(!x.peak&&/\b[A-Z][a-z]{2}\b/.test(r.peakDates||""))x.peak=monthsFrom(r.peakDates);
      if(!x.open&&/^year-round/i.test(r.openDates||""))x.open=[1,2,3,4,5,6,7,8,9,10,11,12];
      if(x.conf==="assumed"&&(r.sites!=null||r.openDates))x.conf="check";
      if(!x.open&&s.rg&&/^(?:Early |Mid-|Late )?[A-Z][a-z]{2}\b[^,]*–/.test(r.openDates||""))x.open=monthsFrom(r.openDates)}
    return x});
  const byPark={};out.forEach(x=>{if(!x.city)x.city=RC[x.id]||CA[x.park.toLowerCase()]||CA[x.park.replace(/\s*\(.*\)$/,"").toLowerCase()]||"";if(x.city&&!byPark[x.park])byPark[x.park]=x.city});
  out.forEach(x=>{if(!x.city&&byPark[x.park])x.city=byPark[x.park]});return out}

const seasonYear=()=>{const p=E.parseISO(todayPT());return p.m>=10?p.y+1:p.y};
const openTxt=s=>s.openDates?s.openDates:(s.open?E.monthsLabel(s.open):"");
const peakTxt=s=>s.peakDates?s.peakDates:(s.peak?E.monthsLabel(s.peak):"");
function seasonFor(s,Y){
  if(s.years&&s.years[Y])return {t:s.years[Y],k:"pub"};
  const t=openTxt(s);if(!t)return {t:"",k:"none"};
  const ys=(t.match(/\b20\d\d\b/g)||[]).map(Number);if(!ys.length)return {t,k:"each"};
  if(ys.includes(Y)||Math.max(...ys)>Y)return {t,k:"pub"};return {t,k:"old",last:Math.max(...ys)}}
const planFirst=(s,Y)=>{const B=s.rg&&BK()[s.rg];return (s.rule.kind==="rolling"||s.rule.kind==="days")&&!TY()[s.id]&&B&&B.st==="nyr"&&B.n&&B.n.startsWith(Y+"-")?B.n:null};
function seasonStart(s,Y){
  const sf=seasonFor(s,Y),ty=TY()[s.id],ob=s.rg&&(OBS()[s.rg]||{})[Y];
  if(sf.k==="old"&&ob&&ob.f>(ob.a||"")&&ob.f!==Y+"-01-01")return ob.f;
  if((sf.k==="old"||sf.k==="none")&&planFirst(s,Y))return planFirst(s,Y);
  if(sf.k==="old"&&ty&&ty.open)return E.iso(Y,ty.open[0],ty.open[1]);
  const ms=s.resMonths||s.open,t=sf.t;
  const rg=String(t||"").match(/^(?:Early |Mid-|Late )?(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s*(\d{1,2})?\s*[–-]/);
  if(rg)return E.iso(Y,MON3.indexOf(rg[1])+1,Math.min(+(rg[2]||1),28));
  if(!ms||!ms.length||ms.length===12)return E.iso(Y,1,1);
  const m=ms.find(x=>!ms.includes(x===1?12:x-1))||ms[0];
  const re=/\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s+(\d{1,2})\b(?!:)/g;let d=1,hit;
  while((hit=re.exec(String(t||""))))if(MON3.indexOf(hit[1])+1===m){d=Math.min(+hit[2],28);break}
  return E.iso(Y,m,d)}
const monthOf=iso=>E.parseISO(iso).m;
/* a booking window no official source has confirmed yet: "Not published" instead of dates computed from the usual rule (as the Camping table) */
const unconf=s=>!/^sys-/.test(s.id)&&(s.check||[]).includes("rule")&&["rolling","days","monthly"].includes(s.rule.kind);
function calc(s,Y){
  const first=seasonStart(s,Y),arrival=first<todayPT()?todayPT():first,now=new Date();
  const r={at:null,status:"unknown",from:arrival,to:arrival,first:arrival};
  if(s.status==="closed"){r.status="closed";return r}
  if(s.resMonths&&!s.resMonths.includes(monthOf(arrival))){r.status="walk";return r}
  if(s.rule.kind==="lottery"){r.status="lottery";return r}
  if(s.rule.kind==="none"){r.status=s.system==="fcfs"?"fcfs":"unknown";return r}
  if(s.rule.kind==="block"){r.status=s.rule.through&&arrival<=s.rule.through?"blockopen":"notyet";return r}
  if(unconf(s))return r;
  const rel=E.releaseFor(s.rule,arrival);r.at=rel.at;r.from=rel.from;r.to=rel.to;r.status=rel.at<=now?"open":"later";return r}
function offSeason(s,thru){
  if(!s.open||!s.open.length||s.open.length===12)return false;
  const months=s.resMonths||s.open,t=E.parseISO(thru),g=ptParts(new Date());
  for(let y=g.year,m=g.month;y<t.y||(y===t.y&&m<=t.m);m===12?(y++,m=1):m++)if(months.includes(m))return false;return true}
function thruOf(s){
  if(s.status==="closed")return {k:"closed",t:"Closed"};
  if(s.rule.kind==="lottery")return {k:"none",t:"By lottery"};
  if(s.system==="fcfs"||s.rule.kind==="none")return {k:"none",t:s.system==="fcfs"?"No reservations (first-come)":"Not known"};
  if(unconf(s))return {k:"none",t:"Not published"};
  const d=E.bookableThrough(s.rule,new Date());if(!d)return {k:"none",t:"Not released yet"};
  return {k:"date",d,t:isoMdy(d),assumed:(s.check||[]).includes("rule"),off:offSeason(s,d)}}
function nextOf(s){if(s.status==="closed"||s.system==="fcfs"||!["rolling","days","monthly"].includes(s.rule.kind)||unconf(s))return null;return E.nextReleases(s.rule,new Date(),1)[0]||null}
/* season edges (first and last night) for year Y */
const MON_RE="(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\\.?";
const EDGE_RE=new RegExp("(early |mid-|late )?"+MON_RE+"(?:\\s+(\\d{1,2}))?(?:,?\\s*(20\\d\\d))?\\s*[–-]\\s*(?:through\\s+)?(early |mid-|late )?"+MON_RE+"(?:\\s+(\\d{1,2}))?(?:,?\\s*(20\\d\\d))?","i");
const capMon=m=>m.charAt(0).toUpperCase()+m.slice(1,3).toLowerCase();
const edgeLbl=(pre,mon,day,y)=>day?isoMdy(E.iso(y,MON3.indexOf(mon)+1,+day)):(pre?pre.trim().replace(/^./,c=>c.toUpperCase())+(pre.trim().endsWith("-")?"":" "):"")+mon+" "+y;
const isShutRaw=(s,Y)=>s.status==="closed"||/^closed\b/i.test(String(seasonFor(s,Y).t||""));
const calShut=s=>{const B=s.rg&&BK()[s.rg];return !!B&&!["open","fcfs","none"].includes(B.st)};   // the calendar says it isn't open now
const alwaysOpen=(s,Y)=>(s.agency==="USFS"||s.agency==="BLM")&&!isShutRaw(s,Y)&&!calShut(s)&&/year[- ]round/i.test(String(seasonFor(s,Y).t||""));
function obsSeason(s,Y){
  const o=s.rg&&(OBS()[s.rg]||{})[Y];
  if(!o){const fn=planFirst(s,Y);return fn?{first:isoMdy(fn),last:"Not published",k:"plan"}:null}
  const pv=(OBS()[s.rg]||{})[Y-1],carried=o.f===Y+"-01-01"&&pv&&pv.l===(Y-1)+"-12-31";
  const fromStart=o.f>(o.a||"")&&!carried,allYear=o.x&&o.f===Y+"-01-01"&&o.l===Y+"-12-31"&&fromStart;
  if(allYear)return {first:"Year-round",last:"Year-round",k:"obs"};
  if(carried&&!o.x)return {first:"Open now",last:"Not published",k:"obs"};
  return {first:fromStart?isoMdy(o.f):"Open now",last:o.x?isoMdy(o.l):"Not published",k:"obs"}}
function seasonEdges(s,Y){
  const sf=seasonFor(s,Y),t=String(sf.t||""),ms=s.resMonths||s.open,ty=TY()[s.id],ob=obsSeason(s,Y);
  if((sf.k==="old"||!t)&&ob&&ob.k!=="plan")return ob;
  if(sf.k==="old"&&ty&&ty.open)return {first:"About "+isoMdy(E.iso(Y,ty.open[0],ty.open[1])),last:ty.close?"About "+isoMdy(E.iso(Y,ty.close[0],ty.close[1])):"Not published",k:"typ"};
  if(sf.k==="old"&&/^(closed|not opening)\b[^(]*\b(for|in) (the )?20\d\d\b/i.test(t))return {first:"Not published",last:"Not published",k:"old"};
  if(/^closed\b/i.test(t)&&!EDGE_RE.test(t))return {first:"Closed",last:"Closed",k:sf.k};
  if(/year[- ]round/i.test(t)||(!t&&ms&&ms.length===12)){const ao=alwaysOpen(s,Y)?"Always open":"Year-round";return {first:ao,last:ao,k:sf.k}}
  const m=t.match(EDGE_RE);
  if(m){const m1=capMon(m[2]),m2=capMon(m[6]),i1=MON3.indexOf(m1),i2=MON3.indexOf(m2);
    let y2=m[8]?+m[8]:m[4]?+m[4]+(i2<i1?1:0):Y+(i2<i1?1:0),y1=m[4]?+m[4]:y2-(i2<i1?1:0);
    if(sf.k==="old"){const d=Y-y1,ab=v=>/^\d/.test(v)?"About "+v:v;return {first:ob&&ob.k==="plan"?ob.first:ab(edgeLbl(m[1],m1,m[3],y1+d)),last:ab(edgeLbl(m[5],m2,m[7],y2+d)),k:"est"}}
    return {first:edgeLbl(m[1],m1,m[3],y1),last:edgeLbl(m[5],m2,m[7],y2),k:sf.k}}
  if(t&&ms&&ms.length){const a=ms.find(x=>!ms.includes(x===1?12:x-1))||ms[0],b=ms.find(x=>!ms.includes(x===12?1:x+1))||ms[ms.length-1];return {first:MON3[a-1]+" "+Y,last:MON3[b-1]+" "+(b<a?Y+1:Y),k:sf.k}}
  const nd=sf.k==="old"&&t.match(/(\d{1,2})\/(\d{1,2})\/(\d{2,4})\s*[-–]\s*(\d{1,2})\/(\d{1,2})\/(\d{2,4})/);
  if(nd&&!ob){const yy=v=>+v<100?2000+ +v:+v,d=Y-yy(nd[3]);return {first:"About "+isoMdy(E.iso(yy(nd[3])+d,+nd[1],+nd[2])),last:"About "+isoMdy(E.iso(yy(nd[6])+d,+nd[4],+nd[5])),k:"est"}}
  if((sf.k==="old"||!t)&&ob)return ob;
  if(t&&ob&&!/closed/i.test(t))return ob;
  if(t)return {first:t,last:"",k:sf.k,raw:1};
  const B=s.rg&&BK()[s.rg];
  if(B&&B.o&&B.o.length)return {first:B.o[0][0]<=E.addDays(todayPT(),7)?"Open now":isoMdy(B.o[0][0]),last:"Not published",k:"cal"};
  return null}
const isShut=(s,Y)=>s.status==="closed"||new RegExp("^(closed|not opening)\\b[^(]*\\b(for|in) (the )?"+todayPT().slice(0,4)+"\\b","i").test(String(openTxt(s)||""))||
  (seasonEdges(s,Y)||{}).first==="Closed"||(B=>B.st==="closed"&&B.n&&B.n>addDaysISO(todayPT(),380))(BK()[s.rg]||{});
function nextRel(s,Y){
  const c=calc(s,Y),now=new Date();
  if(isShut(s,Y))return {t:"Closed"};
  if(s.system==="fcfs"||s.rule.kind==="none")return {t:s.system==="fcfs"?"No reservations":"Not known"};
  if(s.rule.kind==="lottery")return {t:"By lottery"};
  if(s.rule.kind==="block")return {t:"Not published",n:s.rule.through?"released in a block through "+isoMdy(s.rule.through):"released in blocks"};
  if(unconf(s))return {t:"Not published",n:"booking window not published"};
  if(c.at&&c.at>now)return {at:c.at,from:c.from,to:c.to,n:"first night of the season"};
  const th=thruOf(s);
  if(th.off){const f=seasonStart(s,Y+1),r=E.releaseFor(s.rule,f);if(r&&r.at>now)return {at:r.at,from:r.from,to:r.to,n:"first night of next season"}}
  const n=nextOf(s);if(!n)return {t:"Not published"};
  return {at:n.at,from:n.from,to:n.to,n:s.rule.kind==="monthly"?"monthly release":"a new night every day"}}
/* live status, as the Camping table's "Bookable now" column */
function bookOf(s,Y){
  const B=s.rg&&BK()[s.rg],c=calc(s,Y),n=nextOf(s),m=monthOf(todayPT()),now=new Date();
  const off=s.open&&s.open.length&&s.open.length<12&&!(s.resMonths||s.open).includes(m);
  const at=off||!n||n.at<=now?(c.at&&c.at>now?c.at:null):n.at,when=at?fDate(at)+" "+fTime(at)+" ("+countdown(at)+")":"",next=at?"next season's booking opens "+when:"";
  const closedTxt=/^closed\b|\bclosed (for|since|until|through)|closed;|^not opening/i.test(openTxt(s)||"");
  if(s.status==="closed"||closedTxt)return {k:"closed",t:"Closed",n:(openTxt(s)||s.openNote||"No reopening date published").slice(0,110)};
  if(s.system==="fcfs"||(B&&B.st==="fcfs"))return {k:"fcfs",t:"First come, first served",n:"No reservations"};
  if(s.resMonths&&!s.resMonths.includes(m)&&s.open&&s.open.includes(m))return {k:"fcfs",t:"First come now",n:"No reservations this time of year"};
  if(B){
    if(B.st==="open")return {k:"open",t:"Sites open",n:B.a.toLocaleString()+" site-night"+(B.a===1?"":"s")+" open, first "+isoMdy(B.f)+(B.t?"; released through "+isoMdy(B.t):"")};
    if(B.st==="full")return {k:"full",t:"Booked up",n:"Every released night is taken"+(B.t?" (through "+isoMdy(B.t)+")":"")+(at?"; more open "+when:"")};
    if(B.st==="nyr")return {k:"nyr",t:"Not released yet",n:at?(off?"Off season; "+next:"Opens "+when):"Next release not published"};
    if(B.st==="closed")return {k:"closed",t:"Closed",n:B.n&&B.n>addDaysISO(todayPT(),380)?"Every night for the next year shows closed on the booking calendar":next||"Calendar shows closed"};
  }
  if(s.system==="rc"||s.system==="osp"){const t=thruOf(s);return t.k==="date"&&!t.off&&!off?{k:"likely",t:"Likely open",n:(SYS[s.system]||{}).name+" rule: booking through "+t.t+" (live calendar not read)"}:{k:"nyr",t:"Not released yet",n:next||"Off season"}}
  return {k:"unknown",t:"Not checked",n:(s.rg?"No booking calendar on Recreation.gov":"Booked outside Recreation.gov")+(next?"; "+next:"")}}
/* "Bookable now" in three words, as the Camping table: Yes (open nights on the live calendar, or a year-round first-come
   campground), No (booked up, not released yet, first-come only, closed) or No info (live calendar not read) */
function ynFrom(s,bk,Y){if(bk.k!=="open"&&alwaysOpen(s,Y)&&(s.system==="fcfs"||bk.k==="unknown"||bk.k==="fcfs"))return "Yes";
  return bk.k==="open"?"Yes":bk.k==="likely"||bk.k==="unknown"?"No info":"No"}
const ynOf=s=>{const Y=seasonYear();return ynFrom(s,bookOf(s,Y),Y)};
function statusKey(s){
  const B=s.rg&&BK()[s.rg],m=monthOf(todayPT()),off=s.open&&s.open.length&&s.open.length<12&&!(s.resMonths||s.open).includes(m);
  if(s.status==="closed"||/^closed\b|\bclosed (for|since|until|through)|closed;|^not opening/i.test(openTxt(s)||""))return "closed";
  if(s.system==="fcfs"||(B&&B.st==="fcfs"))return "fcfs";
  if(s.resMonths&&!s.resMonths.includes(m)&&s.open&&s.open.includes(m))return "fcfs";
  if(B&&["open","full","nyr","closed"].includes(B.st))return B.st;
  if(s.system==="rc"||s.system==="osp"){const t=thruOf(s);return t.k==="date"&&!t.off&&!off?"likely":"nyr"}
  return "unknown"}
/* alerts in one short line: item, dates, expected resolution, source */
const pad2=n=>String(n).padStart(2,"0"),mdyFix=t=>t.replace(/\b(\d{1,2})\/(\d{1,2})\/(\d{2,4})\b/g,(q,m,d,y)=>pad2(m)+"/"+pad2(d)+"/"+(y.length===2?"20"+y:y));
function slimAlert(a){const t=String(a.t||""),lo=t.toLowerCase();
  const item=/fire (ban|restriction)|campfire|fires? (are )?(prohibited|not allowed)/.test(lo)?"Fire restrictions":/dump station/.test(lo)?"Dump station closed":/restroom|shower|water (system|is off)/.test(lo)?"Facilities closed":
    /road[^.]{0,40}clos|clos[^.]{0,40}road/.test(lo)?"Road closed":/boating/.test(lo)?"Boating closed":/construction|repair|renovat|improvement/.test(lo)?"Construction":/clos/.test(lo)?"Closed":"Notice";
  const D="(\\d{1,2}\\/\\d{1,2}\\/\\d{2,4})",rg=t.match(new RegExp(D+"\\s*[–-]\\s*"+D)),one=t.match(new RegExp(D));
  const M="(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\\.?\\s+(\\d{1,2})",mr=t.match(new RegExp(M+"[^.]{0,20}?(?:through|to|–|-)\\s*"+M,"i"));
  const yearly=/each year|every year|annually/.test(lo);
  let dates="",res="Not announced";
  let end="";if(rg){dates=mdyFix(rg[1])+" – "+mdyFix(rg[2]);end=mdyFix(rg[2]);res=(/^(Closed|Road closed)$/.test(item)?"Reopens about ":"Ends about ")+end}
  else if(mr){dates=mr[1].slice(0,3)+" "+mr[2]+" – "+mr[3].slice(0,3)+" "+mr[4]+(yearly?" each year":"");res=yearly?"Every year":"Ends "+mr[3].slice(0,3)+" "+mr[4]}
  else if(one){dates="Since "+mdyFix(one[1])}
  if(/until further notice|no estimated|indefinite|no (re-?)?opening date/.test(lo))res="No reopening date";
  const endIso=end?end.slice(6)+"-"+end.slice(0,2)+"-"+end.slice(3,5):"";
  return {item,dates,res,u:a.u||"",expired:!!endIso&&endIso<todayPT(),raw:t}}
const WALK={none:"Reservation only",some:"Some walk-up sites",only:"Walk-up only"};
/* Book button target: the campground's own booking page on its booking site, never a news or guide page.
   Recreation.gov pages that do not open (RECGOV_DEAD, from data/links.js) are skipped; first-come campgrounds
   get their official page. */
const OFFICIAL=/(^|\.)(gov|ca\.gov)$|(^|\.)(reservecalifornia\.com|reserveamerica\.com|travelyosemite\.com|hearstcastle\.org|ebparks\.org)$/;
const hostOf=u=>{try{return new URL(u).host.replace(/^www\./,"")}catch(e){return ""}};
function bookSite(s,sys,src){const u=bookLink(s,sys,src);return /recreation\.gov\/camping\/campgrounds\/|reservecalifornia\.com|reserveamerica\.com/.test(u)?sys.name||"":""}
function bookLink(s,sys,src){
  const dead=window.RECGOV_DEAD||{},rgDead=u=>{const m=/recreation\.gov\/camping\/campgrounds\/(\d+)/.exec(u||"");return !!(m&&dead[m[1]])},rgOk=u=>{const m=/recreation\.gov\/camping\/campgrounds\/(\d+)/.exec(u||"");return m&&!dead[m[1]]};
  const off=src.filter(x=>x&&x.u&&OFFICIAL.test(hostOf(x.u)));
  if(s.system==="rec"){const r=src.find(x=>rgOk(x.u));if(r)return r.u;if(s.rg&&!dead[String(s.rg).replace(/^rg-/,"")])return "https://www.recreation.gov/camping/campgrounds/"+String(s.rg).replace(/^rg-/,"")}
  if(s.system==="osp"){const r=src.find(x=>/reserveamerica\.com/.test(x.u));return r?r.u:sys.url||""}
  if(s.system==="rc")return (window.RC_PARKS||{})[s.park]||sys.url||"https://www.reservecalifornia.com/";
  const page=off.find(x=>!/^https:\/\/www\.(parks\.ca\.gov|nps\.gov|recreation\.gov|reservecalifornia\.com)\/?$/.test(x.u)&&!rgDead(x.u));
  return page?page.u:sys.url||"";
}
/* M/D/YY or M/D/YYYY inside text from an official page -> MM/DD/YYYY (the site's date format) */
const mdyAll=t=>String(t).replace(/\b(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})\b/g,(m,a,b,c)=>a.padStart(2,"0")+"/"+b.padStart(2,"0")+"/"+(c.length===2?"20"+c:c)).replace(/(\d{4})-(\d{2}\/)/g,"$1 – $2");
const AGENCY={NPS:"National Park Service",USFS:"Forest Service",BLM:"Bureau of Land Management",USACE:"U.S. Army Corps of Engineers",BOR:"Bureau of Reclamation","NPS / USFS / BLM":"National Park Service, Forest Service and BLM"};
const CONF={good:"Verified",check:"Needs checking",assumed:"Not yet researched (default rule)"};
const ruleLine=s=>s.bookNote?s.bookNote:s.system==="fcfs"&&s.rule.kind==="none"?"No reservations: first come, first served":unconf(s)?((SYS[s.system]||{}).name||"Booking site")+": booking window not published":E.ruleText(s.rule);

/* the standard facts for one campground */
function facts(s){
  const Y=seasonYear(),nr=nextRel(s,Y),th=thruOf(s),e=seasonEdges(s,Y),bk=bookOf(s,Y),sys=SYS[s.system]||{},src=s.sources||[];
  const range=(a,b)=>a===b?isoMdy(a):isoMdy(a)+" – "+isoMdy(b);
  const B=s.rg&&BK()[s.rg],soon=E.addDays(todayPT(),7);
  const calRanges=B&&B.o&&B.o.length?B.o.map(([a,b])=>(a<=soon?"Open now":"From "+isoMdy(a))+" through "+(b===B.t?"at least ":"")+isoMdy(b)):[];
  const c=calc(s,Y),opens=c.at&&c.at>new Date()&&(!nr.at||c.at.getTime()!==nr.at.getTime())?fWd(c.at)+" "+fDate(c.at)+(s.rule.time?" at "+fTime(c.at):""):"";
  const nextYr=Y+1,okRule=["rolling","days","monthly"].includes(s.rule.kind)&&s.system!=="fcfs"&&!isShut(s,Y)&&!unconf(s);
  let opensNext="";if(okRule){const r=E.releaseFor(s.rule,seasonStart(s,nextYr));if(r&&r.at)opensNext=fDate(r.at)}
  const yn=ynFrom(s,bk,Y);
  const seen=new Set(),alertsAll=((window.ALERTS||{})[s.id]||[]).map(slimAlert),alertsSlim=alertsAll.filter(x=>!x.expired).filter(x=>{const k=x.item+x.dates;if(seen.has(k))return false;seen.add(k);return true});
  return {
    year:Y,status:bk,yn,nextYr,opensNext,alertsSlim,alertsExpired:alertsAll.filter(x=>x.expired),nextDate:nr.at?fDate(nr.at):"",calRanges,seasonOpens:opens,first:e&&!e.raw?e.first:"",last:e&&!e.raw?e.last:"",
    next:nr.at?{when:fWd(nr.at)+" "+fDate(nr.at)+(s.rule.time?" at "+fTime(nr.at):""),countdown:countdown(nr.at),why:nr.n,nights:range(nr.from,nr.to),at:nr.at}:{none:nr.t,why:nr.n||""},
    thru:isShut(s,Y)?"Closed":th.k!=="date"?th.t.replace(/ \(first-come\)$/,""):th.off?"Closed for the season":th.t,
    rule:ruleLine(s),
    season:e?(e.raw?mdyAll(e.first):e.first===e.last?e.first:e.first+" – "+(e.last||"Not published")):"Not published",
    seasonNote:e&&(e.k==="est"||e.k==="typ")?"Estimated from past years":e&&e.k==="obs"?"From the booking calendar":e&&e.k==="cal"?"From the live booking calendar":"",
    peak:peakTxt(s)||"Not published",
    walk:(s.walkup?WALK[s.walkup]||s.walkup:"Not published")+(s.walkupNote?": "+s.walkupNote:""),walkLabel:s.walkup?WALK[s.walkup]||s.walkup:"",walkNote:s.walkupNote||"",
    sites:s.sites!=null?String(s.sites):"Not published",sitesNote:s.sitesNote||"",
    city:s.city||"Not published",park:s.park||"Not published",region:s.region||"Not published",agency:AGENCY[s.agency]||s.agency||"Not published",
    system:sys.name||"Not published",book:bookLink(s,sys,src),bookSite:bookSite(s,sys,src),
    alerts:(window.ALERTS||{})[s.id]||[],notes:s.notes||"",
    checked:isoMdy(String(s.updated||window.DATA_CHECKED||todayPT()).slice(0,10)),conf:CONF[s.conf]||"Not yet researched",
    sources:[...src,...(s.seasonSrc||[])].filter((x,i,a)=>x&&x.u&&a.findIndex(y=>y.u===x.u)===i)
  }}
window.CampFacts={raw:s=>{const Y=seasonYear();return {nr:nextRel(s,Y),th:thruOf(s),e:seasonEdges(s,Y),bk:bookOf(s,Y)}},prep,facts,statusKey,ynOf,isoMdy,todayPT,seasonYear};
})();
