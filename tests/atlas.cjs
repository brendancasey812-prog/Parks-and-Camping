// Atlas cross-check: the Parks Atlas must agree with the Camping table on every campground.
//   NODE_PATH=<dir containing playwright> node tests/atlas.cjs
// Serves the repo on a random local port (no network needed), runs the Camping table's own calculations
// (availability/app.js) and the Atlas's (atlas/campfacts.js) for every campground, and compares:
//   next release (time and nights), bookable now through, season first/last night, status.
// Also checks the Atlas loads every camping data file the Camping table loads, and that every campground
// has a map location. Exits 1 on any difference. Run daily (availability/docs/DAILY-SEARCH.md) and before pushes.
const http=require('http'),fs=require('fs'),path=require('path');
const {chromium}=require('playwright');
const ROOT=path.join(__dirname,'..');
const MIME={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2'};
// app.js keeps its functions private; for this test only, expose the ones we compare against
const EXPOSE='window.__T={BASE,eff,nextRel,thruOf,seasonEdges,bookOf,st};\n';
const srv=http.createServer((q,r)=>{let f=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(f.endsWith('/'))f+='index.html';
  fs.readFile(f,(e,d)=>{if(e){r.statusCode=404;return r.end()}
    if(f.endsWith(path.join('availability','app.js'))){let s=d.toString();const i=s.lastIndexOf('})();');d=s.slice(0,i)+EXPOSE+s.slice(i)}
    r.setHeader('content-type',MIME[path.extname(f)]||'application/octet-stream');r.end(d)})});
// data files the Atlas doesn't need (permits only)
const NOT_NEEDED=new Set(['data/permits.js','data/yose-trailheads.js']);
const scripts=html=>{const t=fs.readFileSync(html,'utf8'),j=/<script type="application\/json" id="campData">([^<]*)<\/script>/.exec(t);return [...t.matchAll(/<script src="([^"]+)"/g)].map(m=>m[1]).concat(j?JSON.parse(j[1]):[])};
const KEY={"Yes":"open","Booked up":"full","Not yet":"nyr","Closed":"closed","First-come only":"fcfs","Likely (not checked)":"likely","Not checked":"unknown"};
(async()=>{
  const fails=[];
  // 1. the Atlas loads every camping data file the Camping table loads
  const camp=scripts(path.join(ROOT,'availability/index.html')).filter(s=>/^data\//.test(s)&&!NOT_NEEDED.has(s));
  const atl=new Set(scripts(path.join(ROOT,'atlas/index.html')).map(s=>s.replace(/^\.\.\/availability\//,'')));
  camp.filter(s=>!atl.has(s)).forEach(s=>fails.push('Atlas does not load '+s+' (the Camping table does)'));
  if(!atl.has('engine.js'))fails.push('Atlas does not load availability/engine.js');
  await new Promise(r=>srv.listen(0,'127.0.0.1',r));const U=`http://127.0.0.1:${srv.address().port}/`;
  const b=await chromium.launch();const errs=[];
  const page=async url=>{const p=await b.newPage();p.on('pageerror',e=>errs.push(url+': '+e.message));await p.goto(U+url);return p};
  // 2. the Camping table's answers
  const a=await page('availability/');await a.waitForFunction(()=>window.__T,null,{timeout:30000});
  const app=await a.evaluate(()=>{const {BASE,eff,nextRel,thruOf,seasonEdges,bookOf,st}=window.__T,o={};
    BASE.forEach(s0=>{const s=eff(s0),n=nextRel(s),t=thruOf(s),e=seasonEdges(s,st.year);o[s.id]={n:n.at?[n.at.toISOString(),n.from,n.to]:n.t,t:[t.k,t.t,!!t.off],e:e?[e.first,e.last||'']:null,k:bookOf(s).k}});return {o,year:st.year}});
  // 3. the Atlas's answers
  const p=await page('atlas/#camping');await p.waitForFunction(()=>window.__campsReady&&window.CampFacts&&window.SITES,null,{timeout:30000});
  const atlas=await p.evaluate(()=>{const o={};CampFacts.prep(window.SITES).forEach(s=>{const r=CampFacts.raw(s);
    o[s.id]={n:r.nr.at?[r.nr.at.toISOString(),r.nr.from,r.nr.to]:r.nr.t,t:[r.th.k,r.th.t,!!r.th.off],e:r.e?[r.e.first,r.e.last||'']:null,k:r.bk.k}});
    const geo=window.CAMP_GEO||{},noGeo=window.SITES.filter(s=>!/^sys-/.test(s.id)&&!geo[s.id]&&!isFinite(parseFloat(s.lat))).map(s=>s.id);
    return {o,year:CampFacts.seasonYear(),noGeo}});
  await b.close();srv.close();
  // 4. compare
  if(app.year!==atlas.year)fails.push(`season year differs: Camping table ${app.year}, Atlas ${atlas.year}`);
  const ids=Object.keys(app.o);let n=0;const diff={n:0,t:0,e:0,k:0},ex=[];
  for(const id of ids){const x=app.o[id],y=atlas.o[id];if(!y){fails.push('missing in the Atlas: '+id);continue}n++;
    if(JSON.stringify(x.n)!==JSON.stringify(y.n)){diff.n++;ex.push(`${id} next release: table ${JSON.stringify(x.n)} / Atlas ${JSON.stringify(y.n)}`)}
    if(JSON.stringify(x.t)!==JSON.stringify(y.t)){diff.t++;ex.push(`${id} bookable through: table ${JSON.stringify(x.t)} / Atlas ${JSON.stringify(y.t)}`)}
    if(JSON.stringify(x.e)!==JSON.stringify(y.e)){diff.e++;ex.push(`${id} season: table ${JSON.stringify(x.e)} / Atlas ${JSON.stringify(y.e)}`)}
    if(KEY[x.k]!==y.k){diff.k++;ex.push(`${id} status: table ${x.k} / Atlas ${y.k}`)}}
  Object.keys(atlas.o).filter(id=>!app.o[id]).forEach(id=>fails.push('in the Atlas but not the Camping table: '+id));
  for(const [k,v] of Object.entries(diff))if(v)fails.push(`${v} campground(s) differ on ${{n:'next release',t:'bookable through',e:'season',k:'status'}[k]}`);
  atlas.noGeo.forEach(id=>fails.push('no map location: '+id));
  errs.forEach(e=>fails.push('page error: '+e));
  console.log(`Atlas cross-check: ${n} campgrounds compared (season ${app.year}); next release, bookable through, season and status`);
  if(fails.length){console.log('FAIL\n  '+fails.join('\n  ')+(ex.length?'\n  examples:\n    '+ex.slice(0,10).join('\n    '):''));process.exit(1)}
  console.log('PASS: the Atlas matches the Camping table on every campground');
})().catch(e=>{console.error('FAIL: '+e.message);process.exit(1)});
