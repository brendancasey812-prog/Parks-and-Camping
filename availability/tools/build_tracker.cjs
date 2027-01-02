/* Internal data tracker: every campground whose information is assumed, unverified, missing or stale.
   It is a worklist for the daily data run (availability/docs/DAILY-SEARCH.md), kept separate from what the site shows.
   Usage (repo root): node availability/tools/build_tracker.cjs [YYYY-MM-DD]
   Writes availability/docs/TRACKER.md. Uses the same merged rows and calculations as the Camping table and the Atlas. */
const fs=require("fs"),path=require("path");
const ROOT=path.join(__dirname,"..","..");
global.window=globalThis;
const R=p=>require(path.join(ROOT,p));
["data/details.js","availability/data/sites.js","availability/data/roster.js","availability/data/seasons.js","availability/data/campgrounds.js",
 "availability/data/federal.js","availability/data/nps-extra.js","availability/data/oregon.js","availability/data/windows.js","availability/data/verified.js","availability/data/fs-open.js","availability/data/page-facts.js","availability/data/camp-geo.js","availability/data/bookable.js",
 "availability/data/observed.js","availability/data/yose-history.js","availability/data/alerts.js","availability/data/links.js","availability/data/towns.js"].forEach(R);
window.Engine=R("availability/engine.js");R("atlas/campfacts.js");
const CF=window.CampFacts,today=process.argv[2]||CF.todayPT(),GEO=window.CAMP_GEO||{},BK=window.BOOKABLE||{};
const rows=CF.prep(window.SITES).filter(s=>!/^sys-/.test(s.id));
const NP="Not published",soon=new Date(Date.now()+60*864e5);
const S={};const add=(sec,s,detail,extra={})=>{(S[sec]=S[sec]||[]).push({id:s.id,name:s.name,park:s.park,detail,...extra})};
for(const s of rows.filter(s=>s.status!=="closed"&&!/^sys-/.test(s.id))){const f=CF.facts(s),note=String(s.notes||""),nextSoon=f.next.at&&f.next.at<soon;
  if((s.check||[]).includes("rule")||/assum/i.test(note))add("rule",s,(f.rule||"")+(note&&/assum/i.test(note)?" · note: "+note:""),{soon:nextSoon,when:f.nextDate});
  if((window.GUIDE_SOURCED||[]).includes(s.id))add("notes",s,"Cited a guide or news site (now dropped): re-confirm its season, sites and notes from the official page");
  if(s.system==="rec"&&!f.bookSite)add("unverified",s,"Marked as booked on Recreation.gov, but no Recreation.gov listing matched");
  if((s.rule.kind==="none"&&s.system!=="fcfs")||/not verified|unverified/i.test(note))add("unverified",s,s.rule.kind==="none"?"Booking rule not known":note);
  const B=s.rg&&BK[s.rg];if(s.rg&&(!B||B.st==="err"))add("calendar",s,B?"Calendar read failed":"No reading for Recreation.gov "+s.rg);
  if(f.season===NP)add("season",s,"No season for "+f.year);
  else{const ys=(String(f.season).match(/\b20\d\d\b/g)||[]).map(Number);if(ys.length&&Math.max(...ys)<f.year)add("season",s,"Season shown is from "+Math.max(...ys)+": "+f.season)}
  if(f.sites===NP)add("sites",s,"No campsite count");else if(/(dyrt|hipcamp|aaa|campendium|campflare)\b[^;]*lists \d/i.test(f.sitesNote))add("sites",s,"Counts disagree: "+f.sitesNote);
  if(!f.book)add("link",s,"No Book button or official page: "+(s.rg&&(window.RECGOV_DEAD||{})[String(s.rg).replace(/^rg-/,"")]?"Recreation.gov page "+s.rg+" does not open and RIDB lists no page for it or its area":"no official page in the sources"));
  if(f.city===NP||/national park|national forest|state park/i.test(f.city))add("town",s,f.city===NP?"No nearest town":"Nearest town is a park name: "+f.city);
  const g=GEO[s.id],rl=parseFloat(s.lat),rn=parseFloat(s.lng);
  if(g&&isFinite(rl)&&Math.abs(rl)>0.01&&(Math.abs(g[0]-rl)>0.5||Math.abs(g[1]-rn)>0.5))add("location",s,`Row says ${rl.toFixed(3)}, ${rn.toFixed(3)}; map location ${g[0]}, ${g[1]}`);
  f.alertsExpired.forEach(a=>add("alerts",s,`${a.item} ${a.dates} has ended: "${a.raw.slice(0,90)}${a.raw.length>90?"…":""}"`));
  if(/not confirm|unknown|not identif|error|to be checked|needs? check|^confirm|one source|sources (describe|say|differ)|third-party|reported as|not verified/i.test(note)&&!/assum/i.test(note))add("notes",s,note)}
const TITLES={location:"Map location doesn't match the row",alerts:"Alerts that have ended",calendar:"Live booking calendar not read",
  unverified:"Booking rule not verified or not known",rule:"Booking rule or release time assumed",notes:"Notes that still need confirming",
  season:"Season not published",sites:"Campsite count missing or sources disagree",town:"Nearest town missing or generic",link:"No official page to link (no Book button)"};
const ORDER=["location","alerts","link","calendar","unverified","rule","notes","season","sites","town"];
const esc=t=>String(t||"").replace(/\|/g,"\\|").replace(/\n/g," ");
let md=`# Internal data tracker\n\nBuilt ${today.replace(/(\d{4})-(\d\d)-(\d\d)/,"$2/$3/$1")} by \`availability/tools/build_tracker.cjs\` from the same data as the site. `+
`This is a worklist for the daily data run, not shown on the site. Fix an item only from an official source, then rebuild this file.\n\n`;
md+=`| Section | Campgrounds |\n|---|---|\n`+ORDER.map(k=>`| ${TITLES[k]} | ${(S[k]||[]).length} |`).join("\n")+"\n\n";
const first=[...(S.location||[]),...(S.alerts||[]),...(S.calendar||[]),...(S.unverified||[]),...(S.rule||[]).filter(x=>x.soon).sort((a,b)=>String(a.when).localeCompare(String(b.when)))].slice(0,25);
md+=`## Work these first (${first.length})\nWrong locations, ended alerts and unread calendars, then assumed rules at campgrounds with a release in the next 60 days.\n\n| Campground | Park | Issue |\n|---|---|---|\n`+
  first.map(x=>`| ${esc(x.name)} (\`${x.id}\`) | ${esc(x.park)} | ${esc(x.detail)}${x.when?" · next release "+x.when:""} |`).join("\n")+"\n\n";
for(const k of ORDER){const L=(S[k]||[]).sort((a,b)=>a.park.localeCompare(b.park)||a.name.localeCompare(b.name));
  md+=`## ${TITLES[k]} (${L.length})\n\n`+(L.length?`| Campground | Park | Detail |\n|---|---|---|\n`+L.map(x=>`| ${esc(x.name)} (\`${x.id}\`) | ${esc(x.park)} | ${esc(x.detail)} |`).join("\n")+"\n\n":"None.\n\n")}
fs.writeFileSync(path.join(ROOT,"availability","docs","TRACKER.md"),md);
console.log("tracker: "+ORDER.map(k=>k+"="+(S[k]||[]).length).join(" ")+" · first "+first.length);
