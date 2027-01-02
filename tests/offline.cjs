// Install and offline checks for the Parks Atlas (manifest.webmanifest, sw.js).
//   NODE_PATH=<dir containing playwright> node tests/offline.cjs [--shots=<folder>]
// Serves the repo over https on a random local port, under /Parks-and-Camping/ like the live site (the Atlas only starts its
// service worker on https). "Offline" here means the server is really stopped. No network access is needed; needs openssl.
const https=require('https'),fs=require('fs'),os=require('os'),path=require('path'),{execFileSync}=require('child_process');
const {chromium}=require('playwright');
const ROOT=path.join(__dirname,'..'),BASE='/Parks-and-Camping/';
const SHOTS=(process.argv.find(a=>a.startsWith('--shots='))||'').slice(8);
const MIME={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2','.webmanifest':'application/manifest+json'};
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'offline-'));
execFileSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-days','2','-subj','/CN=localhost','-keyout',path.join(tmp,'k.pem'),'-out',path.join(tmp,'c.pem')],{stdio:'ignore'});
const tls={key:fs.readFileSync(path.join(tmp,'k.pem')),cert:fs.readFileSync(path.join(tmp,'c.pem'))};
const edit={};   // file -> function that changes what the server sends (a stand-in for a merged data update)
const make=()=>https.createServer(tls,(q,r)=>{let u=decodeURIComponent(q.url.split('?')[0]);if(!u.startsWith(BASE)){r.statusCode=404;return r.end()}
  let f=u.slice(BASE.length);if(!f||f.endsWith('/'))f+='index.html';
  fs.readFile(path.join(ROOT,f),(e,d)=>{if(e){r.statusCode=404;return r.end()}r.setHeader('content-type',MIME[path.extname(f)]||'application/octet-stream');r.end(edit[f]?edit[f](d.toString()):d)})});
let srv,port=0;
const up=()=>new Promise(ok=>{srv=make();srv.listen(port,'127.0.0.1',()=>{port=srv.address().port;ok()})});
const down=()=>new Promise(ok=>{srv.close(ok);srv.closeAllConnections()});
const pngSize=f=>{const d=fs.readFileSync(f);return d.readUInt32BE(16)+'x'+d.readUInt32BE(20)};
let bad=0,n=0;const check=async(name,fn)=>{n++;let ok=false,err='';try{const v=await fn();ok=v===true;if(!ok)err=JSON.stringify(v)}catch(e){err=e.message.split('\n')[0]}if(!ok)bad++;console.log((ok?'PASS':'FAIL')+' | '+name+(ok?'':' | '+err))};
(async()=>{
  await up();const U=`https://localhost:${port}${BASE}`;
  // a normal (not private) browser profile, so the browser's own "can this be installed?" check gives a real answer
  const ctx=await chromium.launchPersistentContext(path.join(tmp,'profile'),{args:['--ignore-certificate-errors'],viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2,ignoreHTTPSErrors:true,reducedMotion:'reduce'});
  await ctx.route('**/basemap.nationalmap.gov/**',r=>r.abort());
  let errs=[];const open=async(u,c=ctx)=>{const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));await p.goto(U+u,{timeout:20000});return p};
  const camps=p=>p.waitForFunction(()=>window.__campsReady,null,{timeout:30000}).then(()=>p.evaluate(()=>[window.SITES.length,window.BOOKABLE_CHECKED]));
  const shot=async(p,f)=>{if(SHOTS){await p.waitForTimeout(900);await p.screenshot({path:path.join(SHOTS,f)})}};

  // ---- install details
  let p=await open('atlas/');const online=await camps(p);
  const cdp=await ctx.newCDPSession(p),am=await cdp.send('Page.getAppManifest'),m=am.data?JSON.parse(am.data):{};
  await check('the Atlas links an install manifest the browser reads without errors',()=>am.url===U+'manifest.webmanifest'&&!am.errors.length||[am.url,am.errors]);
  await check('it installs as Parks Atlas and opens the Atlas, in its own window',()=>m.name==='Parks Atlas'&&m.short_name==='Parks Atlas'&&new URL(m.start_url,am.url).href===U+'atlas/'&&m.display==='standalone'||m);
  await check('links from the Atlas to the classic site stay inside the installed app',()=>new URL(m.scope||'.',new URL(m.scope?am.url:m.start_url,am.url)).href===U||m.scope);
  await check('icons: 192 and 512, plus a 512 maskable one, each really that size',()=>{const i=(m.icons||[]).filter(x=>x.type==='image/png');
    const has=(s,pu)=>i.some(x=>x.sizes===s&&(x.purpose||'any')===pu);return i.every(x=>pngSize(path.join(ROOT,x.src))===x.sizes)&&has('192x192','any')&&has('512x512','any')&&has('512x512','maskable')||i});
  await check('the browser reports nothing that stops an install',async()=>{const {installabilityErrors:e}=await cdp.send('Page.getInstallabilityErrors');return !e.length||e});
  await check('iPhone: home-screen name and icon',()=>p.evaluate(()=>(document.querySelector('meta[name=apple-mobile-web-app-title]')||{}).content==='Parks Atlas'&&!!document.querySelector('link[rel=apple-touch-icon]')));

  // ---- offline after one visit to the Atlas (home page only: nothing else was opened)
  await p.evaluate(()=>navigator.serviceWorker.ready.then(r=>r.active.state==='activated'||new Promise(ok=>r.active.addEventListener('statechange',()=>r.active.state==='activated'&&ok()))));
  await p.close();await down();errs=[];
  await check('offline: the Atlas opens, not the classic site',async()=>{p=await open('atlas/');await shot(p,'offline-home.png');return await p.title()==='Parks Atlas'&&await p.isVisible('#v-home h1')});
  await check('offline: every campground is there',async()=>{const o=await camps(p);return JSON.stringify(o)===JSON.stringify(online)||{online,offline:o}});
  await check('offline: Camping map, list and a campground card open',async()=>{await p.goto(U+'atlas/#camping');await p.waitForSelector('#rows .row',{timeout:10000});await shot(p,'offline-camping.png');
    await p.evaluate(()=>document.querySelector('#rows .row').click());await p.waitForSelector('#sideDetail:not([hidden])',{timeout:5000});await shot(p,'offline-campground.png');return true});
  await check('offline: every file the Atlas can ask for is saved (date search, map layers, borders)',async()=>{
    const src=['atlas/index.html','atlas/atlas.js','atlas/topomap.js','atlas/atlas.css'].map(f=>fs.readFileSync(path.join(ROOT,f),'utf8')).join('\n');
    const want=[...new Set([...src.matchAll(/["'(]((?:\.\.\/|data\/)?[\w\-\/.]+\.(?:js|css|woff2|png|svg|webmanifest))["')]/g)].map(x=>new URL(x[1],U+'atlas/').href))].filter(u=>!u.endsWith('/sw.js'));
    const miss=await p.evaluate(async w=>{const o=[];for(const u of w)if(!(await caches.match(u)))o.push(u);return o},want);return want.length>25&&!miss.length||{checked:want.length,miss}});
  await check('offline: a file that was never saved fails cleanly instead of returning a web page',async()=>await p.evaluate(()=>fetch('nope.js').then(r=>r.status))===503);
  await check('offline: the site\'s home page opens the Atlas',async()=>{const c=await open('');await c.waitForURL(/\/atlas\//,{timeout:15000});const ok=await c.title()==='Parks Atlas'&&await c.isVisible('#v-home h1');await shot(c,'offline-root.png');await c.close();return ok});
  await check('offline: no page errors',()=>!errs.length||errs);

  // ---- a daily data update (data files change, sw.js does not)
  const D='2031-01-02',swap=k=>s=>s.replace(new RegExp(`(window\\.${k} = ")[^"]+`),'$1'+D);
  await p.close();await up();p=await open('atlas/');await camps(p);
  await check('daily data: an app left open offers the new data when you come back to it, and one tap loads it',async()=>{
    edit['availability/data/bookable.js']=swap('BOOKABLE_CHECKED');edit['availability/data/open-nights.js']=swap('OPEN_NIGHTS_FROM');
    await p.waitForTimeout(500);await p.evaluate(()=>window.dispatchEvent(new Event('focus')));await p.waitForSelector('.updbar',{timeout:8000});await shot(p,'new-data.png');
    await Promise.all([p.waitForNavigation(),p.click('.updbar button')]);return (await camps(p))[1]===D});
  await check('daily data: a fresh open gets it, and offers nothing more',async()=>{await p.close();p=await open('atlas/');const d=(await camps(p))[1];await p.waitForTimeout(500);await p.evaluate(()=>window.dispatchEvent(new Event('focus')));await p.waitForTimeout(1500);return d===D&&!(await p.$('.updbar'))});
  await check('daily data: offline afterwards shows the new data, date search included',async()=>{await p.waitForTimeout(1500);await p.close();await down();p=await open('atlas/');const d=(await camps(p))[1];
    const nights=await p.evaluate(()=>new Promise(ok=>{const s=document.createElement('script');s.src='../availability/data/open-nights.js';s.onload=()=>ok(window.OPEN_NIGHTS_FROM);s.onerror=()=>ok('failed');document.body.appendChild(s)}));return d===D&&nights===D||{d,nights}});
  await ctx.close();fs.rmSync(tmp,{recursive:true,force:true});
  console.log(`\n${n-bad}/${n} passed`);process.exit(bad?1:0);
})().catch(e=>{console.error('FAIL: '+e.message);process.exit(1)});
