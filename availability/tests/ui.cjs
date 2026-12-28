// UI tests: NODE_PATH=<playwright dir> node tests/ui.cjs   (serves the whole site on a random port; the tracker is at /availability/ and uses ../saved.js and ../data/details.js)
const http=require('http'),fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const ROOT=path.join(__dirname,'..','..'),MIME={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.woff2':'font/woff2'};
const srv=http.createServer((q,r)=>{let f=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(f.endsWith('/'))f+='index.html';fs.readFile(f,(e,d)=>{if(e){r.statusCode=404;return r.end()}r.setHeader('content-type',MIME[path.extname(f)]||'application/octet-stream');r.end(d)})});
let n=0,bad=0;const check=async(name,fn)=>{let ok=false,err='';try{ok=!!(await fn())}catch(e){err=e.message.split('\n')[0]}n++;if(!ok)bad++;console.log((ok?'PASS':'FAIL')+' | '+name+(err?' | '+err:''))};
(async()=>{await new Promise(r=>srv.listen(0,'127.0.0.1',r));const URL_=`http://127.0.0.1:${srv.address().port}/availability/`;const b=await chromium.launch();
 const open=async(o={},st)=>{const paged=o.paged;o={...o};delete o.paged;const ctx=await b.newContext({viewport:{width:1280,height:900},acceptDownloads:true,...o});const p=await ctx.newPage();await p.route(/basemap\.nationalmap\.gov/,r=>r.fulfill({status:200,contentType:'image/png',body:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=','base64')}));p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));p.on('console',m=>m.type()==='error'&&p.errs.push(m.text()));
  await p.goto(URL_);await p.evaluate(s=>{localStorage.clear();if(!s||!s.__paged)localStorage.setItem('cc-allrows','1');if(s)localStorage.setItem('cc-state',JSON.stringify(s))},paged?{...(st||{}),__paged:1}:st);await p.reload();await p.waitForTimeout(400);return p};
 const rows=p=>p.$$eval('#parksBody tr',e=>e.map(r=>({id:r.dataset.id,t:r.textContent})));
 const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');const plus=n=>{const d=new Date();d.setDate(d.getDate()+n);return iso(d)};
 const parks=p=>p.$$eval('#parksBody tr',e=>e.map(r=>r.textContent));
 const camps=p=>p.$$eval('#campBody tr',e=>e.map(r=>r.textContent));
 const PARK='#/park/yosemite-national-park/x';
 let p=await open({},{target:plus(240)});
 await check('overview loads without errors',async()=>(await parks(p)).length>=30&&p.errs.length===0);
 await check('no emoji or pictographs on any view',async()=>{let ok=true;for(const h of ['#/','#/permits','#/data',PARK]){await p.goto(URL_+h);await p.waitForTimeout(250);const t=await p.evaluate(()=>document.body.innerText);if(/[\u{1F300}-\u{1FAFF}☀-➿⭐⏰]/u.test(t))ok=false}return ok});
 await p.goto(URL_);await p.waitForTimeout(300);await p.evaluate(()=>document.getElementById('filters').open=true);
 // extra filters live behind the settings (gear) button; column filters stay in the headings
 const gear=async q=>{if(await q.$eval('#fsheet',e=>e.hidden))await q.click('#fsBtn');await q.waitForTimeout(120)};
 const ungear=async q=>{if(!(await q.$eval('#fsheet',e=>e.hidden)))await q.click('#fsDone');await q.waitForTimeout(120)};
 const clearAll=async q=>{await gear(q);await q.click('#fsClear');await ungear(q)};
 const find=async(q,t)=>{await q.fill('#q',t);await q.press('#q','Enter');await q.waitForTimeout(150)};
 const unfind=async q=>{await q.fill('#q','');await q.waitForTimeout(120)};
 await check('one settings (gear) button holds the extra filters; no filter row or filter bar in the page',async()=>{
   const page=!(await p.isVisible('#parksTable tr.frow'))&&!(await p.isVisible('#fWalk'))&&!(await p.isVisible('#vParks .tbl-top'));await gear(p);
   const inPanel=await p.isVisible('#fsheet #fWalk')&&await p.isVisible('#fsheet #kindTabs')&&await p.isVisible('#fsheet #sugg')&&await p.isVisible('#fsheet #csv')&&!(await p.isVisible('#fsheet #year'));await ungear(p);
   return page&&inPanel&&await p.isVisible('#year')});
 await check('walk-up filter keeps only parks with walk-up',async()=>{await gear(p);await p.uncheck('#fUnk');const n0=(await parks(p)).length;await p.selectOption('#fWalk','any');await ungear(p);await p.waitForTimeout(150);const r=await parks(p);return r.length>0&&r.length<n0});
 await check('clear filters restores all',async()=>{const a=(await parks(p)).length;await clearAll(p);await p.waitForTimeout(150);return (await parks(p)).length>a});
 await check('search text filters parks',async()=>{await p.fill('#q','yosemite');await p.press('#q','Enter');await p.waitForTimeout(200);const r=await parks(p);return r.length>=1&&r.every(t=>/yosemite/i.test(t))});
 await check('natural-language search sets filters',async()=>{await p.fill('#q','walk-up sites in July');await p.press('#q','Enter');await p.waitForTimeout(200);return (await p.inputValue('#fWalk'))==='any'&&(await p.$$('#chips *')).length>0});
 await clearAll(p);
 await check('column sort toggles',async()=>{await p.click('#parksTable th[data-k=name] button');await p.waitForTimeout(100);return (await p.getAttribute('#parksTable th[data-k=name]','aria-sort'))==='descending'||(await p.getAttribute('#parksTable th[data-k=name]','aria-sort'))==='ascending'});
 await check('CSV export downloads',async()=>{const [d]=await Promise.all([p.waitForEvent('download'),(async()=>{await gear(p);await p.click('#csv')})()]);await ungear(p);return /\.csv$/.test(d.suggestedFilename())});
 await p.goto(URL_+PARK);await p.waitForTimeout(300);
 await check('park page lists campgrounds in a table',async()=>(await camps(p)).length>=8&&/Yosemite/.test(await p.textContent('#parkName')));
 await check('campground name filter',async()=>{await p.fill('#cq','pines');await p.waitForTimeout(150);const r=await camps(p);return r.length>=2&&r.every(t=>/pines/i.test(t))});
 await check('campground mode: walk-up',async()=>{await p.fill('#cq','');await p.click('#cMode [data-m=walk]');await p.waitForTimeout(150);const r=await camps(p);return r.length>=1&&r.length<12});
 await p.click('#cMode [data-m=all]');
 await check('picture slot present with add-photo control',async()=>(await p.$('#panel .photo'))&&/Add a photo/.test(await p.textContent('#panel')));
 await check('photo upload shows an image',async()=>{const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==','base64');await p.setInputFiles('#panel input[type=file]',{name:'a.png',mimeType:'image/png',buffer:png});await p.waitForTimeout(600);return !!(await p.$('#panel .photo img'))});
 await check('edit and save a campground marks it edited',async()=>{await p.click('#panel [data-act=edit]');await p.waitForTimeout(150);const walk=await p.$('#panel select');if(walk)await p.selectOption('#panel select',{index:1}).catch(()=>{});await p.fill('#panel textarea','Test note');await p.click('#panel button[type=submit]');await p.waitForTimeout(200);return /Test note/.test(await p.textContent('#panel'))});
 await check('edits persist after reload',async()=>{await p.reload();await p.waitForTimeout(400);await p.locator('#campBody tr').first().click();await p.waitForTimeout(150);return /Test note/.test(await p.textContent('#panel'))||(await p.evaluate(()=>localStorage.getItem('cc-edits')||'')).includes('Test note')});
 await check('reset restores original data',async()=>{await p.click('#panel [data-act=edit]');await p.click('#panel [data-act=reset]');await p.waitForTimeout(200);return !/Test note/.test(await p.textContent('#panel'))});
 await p.goto(URL_+'#/permits');await p.waitForTimeout(300);
 await check('permits: coming-up table and per-permit tables',async()=>(await p.$$('#pmSoon tbody tr')).length>=2&&(await p.$$('#pmList .pm-card')).length===5);   // Half Dome, Yosemite wilderness, High Sierra Camps, North Pines, State Parks drawings
 await check('half dome preseason is March 1 to 31 Eastern (Feb 28/29, 9:00 PM Pacific to Mar 31)',async()=>{const t=await p.textContent('#half-dome');return /02\/2[89]/.test(t)&&/03\/31/.test(t)&&/Eastern/.test(t)});
 await check('permits: reminder downloads .ics',async()=>{const [d]=await Promise.all([p.waitForEvent('download'),p.click('#pmSoon [data-ev="0"]')]);return /\.ics$/.test(d.suggestedFilename())});
 await p.goto(URL_+'#/data');await p.waitForTimeout(200);
 await check('data page shows edit summary and export',async()=>{const [d]=await Promise.all([p.waitForEvent('download'),p.click('#exportEdits')]);return /\.json$/.test(d.suggestedFilename())});
 await check('theme toggle switches',async()=>{await p.click('#themeBtn');return ['light','dark'].includes(await p.evaluate(()=>document.documentElement.dataset.theme))});
 // ---- search finds campgrounds; Google Sheets-style column menus; in-cell editing
 const g=await open({},{target:plus(240)});
 await check('search "camp 4" shows Camp 4 under Yosemite and opens it',async()=>{await g.fill('#q','camp 4');await g.press('#q','Enter');await g.waitForTimeout(200);
   const l=g.locator('#parksBody tr[data-park=yosemite-national-park] a.cg',{hasText:'Camp 4'});const ok=await l.count()===1;await l.click();await g.waitForTimeout(300);return ok&&/#\/park\/yosemite-national-park\/yose-camp4/.test(g.url())&&/Camp 4/.test(await g.textContent('#panel h2'))});
 await g.goto(URL_+'#/');await g.fill('#q','');await g.evaluate(()=>{const c=document.querySelector('.chip[data-k=q]');c&&c.click()});await g.waitForTimeout(200);
 const sites=()=>g.$$eval('#parksBody tr td[data-l="Booking site"]',a=>[...new Set(a.map(x=>x.textContent))]);
 await check('column menu: search values, "only" filters the table at once, Done closes',async()=>{await g.click('#parksTable th[data-k=sys] .fb');await g.fill('.cmenu .cm-q','reserve');const shown=await g.$$eval('.cmenu .cm-l li label',a=>a.map(x=>x.textContent));
   await g.fill('.cmenu .cm-q','');await g.click('.cmenu .cm-l li:has-text("ReserveCalifornia") .cm-only');await g.waitForTimeout(200);const live=JSON.stringify(await sites());await g.click('.cmenu [data-cm=ok]');await g.waitForTimeout(150);
   return shown.length===1&&/ReserveCalifornia/.test(shown[0])&&live==='["ReserveCalifornia"]'&&await g.isVisible('#parksTable th.filtered[data-k=sys]')&&/ReserveCalifornia/.test(await g.textContent('#chips'))});
 await check('column filter survives reload; chip removes it',async()=>{await g.reload();await g.waitForTimeout(400);const kept=JSON.stringify(await sites())==='["ReserveCalifornia"]';await g.click('.chip[data-k="cf:sys"]');await g.waitForTimeout(200);return kept&&(await sites()).length>2});
 await check('column menu: Sort Z → A',async()=>{await g.click('#parksTable th[data-k=name] .fb');await g.click('.cmenu [data-cm=desc]');await g.waitForTimeout(200);const n=await g.$$eval('#parksBody tr th a.nm',a=>a.map(x=>x.textContent));return n.length>5&&n[0].localeCompare(n[n.length-1])>0});
 await check('Escape closes the menu',async()=>{await g.click('#parksTable th[data-k=sys] .fb');const o=await g.isVisible('.cmenu');await g.keyboard.press('Escape');return o&&!(await g.isVisible('.cmenu'))});
 await g.goto(URL_+PARK);await g.waitForTimeout(300);
 const cell=(id,k)=>`#campBody tr[data-id="${id}"] td[data-ed=${k}]`;
 await check('campground table has column menus too (How it opens)',async()=>{const all=(await camps(g)).length;await g.click('#campTable th[data-k=rule] .fb');await g.click('.cmenu [data-cm=none]');await g.check('.cmenu .cm-l label:has-text("7 days ahead") input');await g.click('.cmenu [data-cm=ok]');await g.waitForTimeout(200);
   const n=(await camps(g)).length,ok=n>=1&&n<all&&await g.isVisible('#cClear');await g.click('#cClear');await g.waitForTimeout(200);return ok&&(await camps(g)).length===all});
 await check('double-click a Season cell, change months, Save; Edited tag shows',async()=>{await g.dblclick(cell('yose-camp4','season'));await g.click('.ced [data-ea=none]');for(const m of ['Jun','Jul'])await g.check(`.ced .months label:has-text("${m}") input`);await g.fill('.ced input[name=note]','Test note');await g.click('.ced button[type=submit]');await g.waitForTimeout(250);
   const nt=await g.textContent('#campBody tr[data-id=yose-camp4] td[data-l=Notes]');return /Test note/.test(nt)&&/Edited/.test(await g.textContent('#campBody tr[data-id=yose-camp4] th'))&&!!(await g.evaluate(()=>JSON.parse(localStorage.getItem('cc-edits'))['yose-camp4']))});
 await check('Undo (Ctrl+Z) puts it back',async()=>{await g.click('#campTable thead th[data-k=name] button');await g.keyboard.press('Control+z');await g.waitForTimeout(250);return !/Test note/.test(await g.textContent('#campBody tr[data-id=yose-camp4] td[data-l=Notes]'))&&!(await g.evaluate(()=>(JSON.parse(localStorage.getItem('cc-edits'))||{})['yose-camp4']))});
 await check('Enter on a focused season date cell opens its editor; Save changes it',async()=>{await g.focus(cell('yose-camp4','season'));await g.keyboard.press('Enter');await g.click('.ced [data-ea=none]');for(const m of ['Jun','Jul'])await g.check(`.ced .months label:has-text("${m}") input`);await g.fill('.ced input[name=note]','Walk note');await g.click('.ced button[type=submit]');await g.waitForTimeout(250);return /Walk note/.test(await g.textContent('#campBody tr[data-id=yose-camp4] td[data-l=Notes]'))});
 await check('the edit also shows in the details panel and Data page count',async()=>{await g.click('#campBody tr[data-id=yose-camp4] [data-pick]');await g.waitForTimeout(200);const pn=/Walk note/.test(await g.textContent('#panel'));await g.goto(URL_+'#/data');await g.waitForTimeout(200);return pn&&/1 campground edited/.test(await g.textContent('#editSummary'))});
 await check('no errors in column menu / editing session',async()=>g.errs.length===0);
 // ---- parks table layout: name / type split, opening in three columns, type tabs, filters in the header row
 const h=await open({},{target:plus(240)});
 // one campground row, by column name (data-l), so the tests do not depend on the column order
 const prow=(q,id)=>q.$eval(`#parksBody tr[data-id="${id}"]`,r=>Object.fromEntries([...r.children].map(c=>[c.dataset.l,c.textContent.trim()])));
 await check('one row per campground: park, type, campground, city and region columns (Yosemite | NP | Upper Pines | Yosemite | Sierra Nevada)',async()=>{const r=await prow(h,'yose-upper-pines');return /^Yosemite/.test(r.Park)&&!/National Park/.test(r.Park)&&r.Type==='NP'&&/^Upper Pines/.test(r.Campground)&&/Yosemite/.test(r.City)&&r.Region==='Sierra Nevada'});
 await check('every campground of a park is listed (Joshua Tree has at least 9, incl. Belle and Sheep Pass)',async()=>{const n=await h.$$eval('#parksBody tr[data-park=joshua-tree-national-park] td[data-l=Campground]',a=>a.map(x=>x.textContent));return n.length>=9&&n.some(x=>/^Belle/.test(x))&&n.some(x=>/Sheep Pass/.test(x))});
 await check('next release is split into a date and a time, each cell only its value (MM/DD/YYYY; h:mm AM PT)',async()=>{const r=await prow(h,'yose-upper-pines');return /^\d\d\/\d\d\/20\d\d$/.test(r['Next release date'])&&/^\d{1,2}:\d\d [AP]M P[SD]T$/.test(r['Next release time'])&&r.Bookable==='Yes'});
 await check('first and last date of season and number of sites (Pinnacles year-round; North Pines 04/15 – 10/31/2027)',async()=>{const p=await prow(h,'pinn-campground'),n=await prow(h,'yose-north-pines');
   return p['First date of season']==='Year-round'&&p['Last date of season']==='Year-round'&&/^149/.test(p['Number of sites'])&&n['First date of season']==='04/15/2027'&&n['Last date of season']==='10/31/2027'});
 await check('Year picker: the next season and the one after; season and release columns follow the year (Tuolumne: usual dates from NPS history until published)',async()=>{
   const ys=await h.$$eval('#year option',a=>a.map(x=>+x.value)),now=new Date(),y0=now.getMonth()>=9?now.getFullYear()+1:now.getFullYear();
   const ok1=ys.length===2&&ys[0]===y0&&ys[1]===y0+1;
   const a=await prow(h,'yose-tuolumne');await h.selectOption('#year',String(y0+1));await h.waitForTimeout(250);const b=await prow(h,'yose-tuolumne');await h.selectOption('#year',String(y0));await h.waitForTimeout(250);
   return ok1&&a['Next release date']==='04/15/'+y0&&b['Next release date']==='04/15/'+(y0+1)&&a['First date of season'].startsWith('About ')&&a['First date of season'].endsWith('/'+y0)&&b['First date of season'].endsWith('/'+(y0+1))});
 await check('a season published for the year shows its dates; a year not published yet shows the usual date from NPS history (About) or the last published dates with their own year (North Pines 2027 vs 2028)',async()=>{const r=await prow(h,'yose-north-pines');await h.selectOption('#year',String(+(await h.inputValue('#year'))+1));await h.waitForTimeout(250);const b=await prow(h,'yose-north-pines');await h.selectOption('#year',(await h.$$eval('#year option',a=>a[0].value)));await h.waitForTimeout(250);
   return r['First date of season']==='04/15/2027'&&/^(About \d\d\/\d\d\/2028|\d\d\/\d\d\/2026)$/.test(b['First date of season'])});
 await check('seasons: Forest Service and BLM campgrounds open all year read Always open and Bookable Yes; calendar seasons fill unpublished years',async()=>{
   const ao=await h.$$eval('#parksBody tr',tr=>tr.map(r=>Object.fromEntries([...r.children].map(c=>[c.dataset.l,c.textContent.trim()]))).filter(x=>x['First date of season']==='Always open'));
   if(ao.length<10) throw new Error('only '+ao.length+' Always open rows');
   if(!ao.every(x=>x['Last date of season']==='Always open'&&x['Bookable']==='Yes'&&/^(NF|BLM)$/.test(x['Type']))) throw new Error(JSON.stringify(ao.find(x=>!(x['Bookable']==='Yes'&&/^(NF|BLM)$/.test(x['Type'])))));
   const cl=await prow(h,'rg-232336'); if(cl['First date of season']!=='Open now') throw new Error('Crystal Lake first '+cl['First date of season']);
   const ob=await h.evaluate(()=>Object.values(window.OBSERVED||{}).filter(v=>v['2027']&&v['2027'].f).length);
   if(ob<100) throw new Error('only '+ob+' observed 2027 seasons');
   return true;
 });
 await check('Sequoia: a season not yet published for the year shows the first night Recreation.gov has loaded, or last year\'s dates as About; a closure for an earlier year does not carry over',async()=>{
   const a=await prow(h,'nps-sequoia-kings-canyon-national-parks-atwell-mill'),b=await prow(h,'nps-sequoia-kings-canyon-national-parks-buckeye-flat'),sf=await prow(h,'nps-sequoia-kings-canyon-national-parks-south-fork');
   const fn=await h.evaluate(()=>(window.BOOKABLE['10044710']||{}).n),want=fn&&fn.slice(5,7)+'/'+fn.slice(8,10)+'/'+fn.slice(0,4);
   return (a['First date of season']===want||/^About 05\/20\/20\d\d$/.test(a['First date of season']))&&/^About 10\/13\/20\d\d$/.test(a['Last date of season'])&&b['First date of season']==='Not published'&&sf['First date of season']==='Closed'});
 await check('Permits: Yosemite wilderness trailheads list every summer trailhead with quota and first-night rule (May Lake: High Sierra Camp backpackers camp)',async()=>{
   await h.evaluate(()=>{location.hash='#/permits'});await h.waitForSelector('#ywTh tbody tr');
   const r=await h.$$eval('#ywTh tbody tr',tr=>tr.map(x=>Object.fromEntries([...x.children].map(c=>[c.dataset.l,c.textContent.trim()]))));
   await h.evaluate(()=>{location.hash='#/parks'});await h.waitForTimeout(200);
   const ml=r.find(x=>x.Trailhead==='May Lake'),ly=r.find(x=>x.Trailhead==='Lyell Canyon');
   return r.length>=50&&ml&&/Backpackers Campground/.test(ml['First night: where you can camp'])&&/^\d+$/.test(ml['Daily quota'])&&ly&&ly['John Muir Trail over Donohue Pass']==='Yes'});
 await check('Permits: Yosemite wilderness map opens from the park GIS data (campgrounds, backpacker camps, trailheads, no-camping zones) and a tapped trailhead shows its quota and first-night rule',async()=>{
   await h.evaluate(()=>{location.hash='#/permits'});await h.waitForSelector('#ywMapCard');
   const pre=await h.evaluate(()=>!!window.YOSE_GIS);
   await h.evaluate(()=>{const d=document.querySelector('#ywMapCard');d.open=true});
   await h.waitForFunction(()=>document.querySelectorAll('#ywMap path.leaflet-interactive').length>=100,{timeout:15000});
   const g=await h.evaluate(()=>({c:YOSE_GIS.camps.length,bp:YOSE_GIS.camps.filter(x=>x.kind==='backpackers').length,w:YOSE_GIS.camps.filter(x=>x.kind==='wilderness').length,t:YOSE_GIS.trailheads.length,z:YOSE_GIS.zones.filter(z=>!z.camp).length}));
   const ml=await h.evaluate(()=>{const i=YOSE_GIS.trailheads.findIndex(x=>x.name==='May Lake Trailhead');return i});
   await h.locator('#ywMap path.leaflet-interactive[fill="#111827"]').nth(ml).dispatchEvent('click');await h.waitForTimeout(150);
   const info=await h.$eval('#ywMapInfo',e=>e.textContent);
   await h.evaluate(()=>{document.querySelector('#ywMapCard').open=false;location.hash='#/parks'});await h.waitForTimeout(200);
   return !pre&&g.c>=20&&g.bp===4&&g.w===6&&g.t>=70&&g.z>=5&&/May Lake/.test(info)&&/people a day/.test(info)&&/Backpackers Campground/.test(info)});
 await check('Camping map: the Map button shows the table rows on a map (official coordinates), follows the search, and Table brings the table back',async()=>{
   await h.evaluate(()=>{location.hash='#/'});await h.waitForTimeout(300);await h.click('#mapBtn');
   await h.waitForFunction(()=>/on the map/.test(document.querySelector('#campMapN').textContent),{timeout:15000});
   const all=await h.textContent('#campMapN'),tbl=await h.isVisible('#parksTable');
   await h.fill('#q','yosemite');await h.press('#q','Enter');await h.waitForTimeout(600);const yo=await h.textContent('#campMapN');
   await h.fill('#q','');await h.press('#q','Enter');await h.waitForTimeout(300);await h.click('#mapBtn');await h.waitForTimeout(200);
   const back=await h.isVisible('#parksTable')&&await h.evaluate(()=>!localStorage.getItem('cc-map'));
   const a=+all.split(' ')[0],y=+yo.split(' ')[0];return !tbl&&a>=900&&y>=20&&y<a&&back});
 await check('official corrections: Crane Flat books 2 weeks ahead; Seacliff shows closed; Whiskeytown lists Oak Bottom',async()=>{const c=await prow(h,'nps-yosemite-national-park-crane-flat'),sc=await prow(h,'sp-seacliff-state-beach-seacliff');
   const wk=await h.$$eval('#parksBody tr[data-park=whiskeytown-national-recreation-area] td[data-l=Campground]',a=>a.map(x=>x.textContent));return c['How it opens']==='14 days ahead, daily'&&/^148/.test(c['Number of sites'])&&sc['First date of season']==='Closed'&&sc['Next release date']==='Closed'&&wk.some(x=>/Oak Bottom Tent/.test(x))});
 await check('campgrounds named by their own name (Montaña de Oro → Islay Creek, 47 sites; Hazard Canyon horse camp listed)',async()=>{const r=await prow(h,'sp-monta-a-de-oro-state-park-monta-a-de-oro');
   const n=await h.$$eval('#parksBody tr[data-park=monta-a-de-oro-state-park] td[data-l=Campground]',a=>a.map(x=>x.textContent));return /^Islay Creek/.test(r.Campground)&&/^47/.test(r['Number of sites'])&&n.some(x=>/Hazard Canyon/.test(x))});
 await check('City column: state park from the site list (Big Basin → Boulder Creek); Recreation.gov city for a forest campground',async()=>{const b=await prow(h,'sp-big-basin-redwoods-state-park-big-basin');
   const f=await h.$eval('#parksBody tr[data-id^="rg-"] td[data-l=City]',x=>x.textContent.trim());return b.City==='Boulder Creek'&&f.length>1&&f!=='Not found'});
 await check('every Recreation.gov campground is listed (800+ campgrounds; BLM & Army Corps tab; forest-wide rows gone)',async()=>{const t=await h.textContent('#parksSub'),k=await h.textContent('#kindTabs');
   return +t.match(/with (\d+) campground/)[1]>=800&&/BLM & Army Corps/.test(k)&&!(await h.$('#parksBody tr[data-id^="usfs-all-campgrounds"]'))});
 await check('star saves a campground; "Saved only" shows the saved list; star again removes it',async()=>{await find(h,'pinnacles');
   const was=(await h.evaluate(()=>JSON.parse(localStorage.getItem('savedCamps')||'[]').length));await h.click('#parksBody tr[data-id=pinn-campground] [data-star]');await h.waitForTimeout(100);
   const on=await h.getAttribute('#parksBody tr[data-id=pinn-campground] [data-star]','aria-pressed'),n1=await h.evaluate(()=>JSON.parse(localStorage.getItem('savedCamps')).length);
   await unfind(h);await gear(h);await h.selectOption('#fSaved','1');await ungear(h);await h.waitForTimeout(150);const ids=await h.$$eval('#parksBody tr[data-id]',a=>a.map(r=>r.dataset.id));
   await h.click('#parksBody tr[data-id=pinn-campground] [data-star]');await h.waitForTimeout(100);const gone=!(await h.$('#parksBody tr[data-id=pinn-campground]'));await gear(h);await h.selectOption('#fSaved','');await ungear(h);await h.waitForTimeout(100);
   return on==='true'&&n1===was+1&&ids.includes('pinn-campground')&&ids.includes('chis-scorpion')&&gone});
 await check('Released through: furthest bookable date per campground (rolling moves daily; Furnace Creek block through 11/21/2027; first-come says no reservations)',async()=>{
   const v=await h.evaluate(()=>{const g=id=>{const c=document.querySelector('#parksBody tr[data-id="'+id+'"] td[data-l="Released through"]');return c?c.textContent:null};return [g('deva-furnace-creek'),g('nps-joshua-tree-national-park-ryan'),g('jotr-fcfs--belle')]});
   const want=await h.evaluate(()=>{const d=Engine.bookableThrough({kind:'rolling',months:6,time:'07:00'},new Date());const [y,m,dd]=d.split('-').map(Number);return String(m).padStart(2,'0')+'/'+String(dd).padStart(2,'0')+'/'+y});
   return v[0]==='11/21/2027'&&v[1]===want&&v[2]==='No reservations'});
 await check('column order: park, campground, completed, type, city, region, first date of season, bookable, for your dates, released through, next release date, next release time, last date of season, how it opens, booking site, number of sites, notes, last updated',async()=>{
   const hs=await h.$$eval('#parksTable thead th[data-k]',a=>a.map(x=>x.dataset.k));return hs.join('|')==='name|camp|done|des|city|region|first|book|stay|thru|ndate|ntime|last|rule|sys|sites|notes|upd'});
 await check('Completed box: ticking it says Yes, is saved, survives a re-render and does not open the campground',async()=>{
   const id='yose-upper-pines',sel='#parksBody tr[data-id="'+id+'"] input[data-done]';await h.waitForSelector(sel);
   const before=h.url();await h.click(sel);await h.waitForTimeout(200);
   const saved=await h.evaluate(()=>JSON.parse(localStorage.getItem('campDone')||'[]'));
   const txt=await h.$eval('#parksBody tr[data-id="'+id+'"] td[data-l="Completed"]',e=>e.innerText.trim());
   await h.fill('#q','pines');await h.press('#q','Enter');await h.waitForTimeout(300);
   const still=await h.$eval(sel,e=>e.checked);await h.click(sel);await h.fill('#q','');await h.press('#q','Enter');await h.waitForTimeout(300);
   const after=await h.evaluate(()=>JSON.parse(localStorage.getItem('campDone')||'[]'));
   return saved.includes(id)&&txt==='Yes'&&still&&!after.includes(id)&&h.url()===before});
 await check('Bookable: one answer from the live calendar (Yes / No / No info), no notes under it; closed parks say No',async()=>{
   const g=id=>h.$eval('#parksBody tr[data-id="'+id+'"] td[data-l="Bookable"]',e=>e.innerText.trim()).catch(()=>'');
   const up=await g('yose-upper-pines'),bb=await g('sp-big-basin-redwoods-state-park-big-basin'),c4=await g('yose-camp4');const all=await h.$$eval('#parksBody td[data-l="Bookable"]',a=>a.map(x=>x.innerText.trim()));
   return /^(Yes|No)$/.test(up)&&bb==='No'&&c4==='No'&&all.length>800&&all.every(x=>/^(Yes|No|No info)$/.test(x))});
 await check('dates are MM/DD/YYYY',async()=>{const r=await prow(h,'nps-joshua-tree-national-park-ryan');
   return /^\d\d\/\d\d\/20\d\d$/.test(r['Released through'])&&/^\d\d\/\d\d\/20\d\d$/.test(r['Next release date'])});
 await check('a campground closed for the season says so instead of a bookable date',async()=>{const r=await prow(h,'nps-yosemite-national-park-crane-flat');
   return r['Released through']==='Closed for the season'});
 await check('North Pines: nothing on general sale until the 02/15/2027 release after the lottery',async()=>{const r=await prow(h,'yose-north-pines');
   return r['Released through']==='Not released yet'&&r['Next release date']==='02/15/2027'});
 await check('sorting by Next release time puts campgrounds with no time last',async()=>{const q=await open();await q.click('#parksTable thead th[data-k="ntime"] button');await q.waitForTimeout(150);
   const t=await q.$$eval('#parksBody tr[data-id] td[data-l="Next release time"]',a=>a.map(x=>x.textContent.trim()));const i=t.indexOf('—');await q.context().close();
   return i>0&&t.slice(i).every(x=>x==='—')});
 await check('sort by Sites puts the biggest first',async()=>{await h.click('#parksTable th[data-k=sites] .fb');await h.click('.cmenu [data-cm=asc]');await h.waitForTimeout(150);const n=await h.$$eval('#parksBody td[data-l="Number of sites"]',a=>a.slice(0,3).map(x=>parseInt(x.childNodes[0].textContent.replace(/,/g,''))));
   await h.click('#parksTable th[data-k=name] .fb');await h.click('.cmenu [data-cm=asc]');return n[0]>=n[1]&&n[1]>=n[2]&&n[0]>300});
 await check('type tabs (in settings): State parks shows only state designations',async()=>{await gear(h);await h.click('#kindTabs [data-kind=state]');await ungear(h);await h.waitForTimeout(150);const t=await h.$$eval('#parksBody td[data-l=Type]',a=>[...new Set(a.map(x=>x.textContent))]);
   const ok=t.length>0&&t.every(x=>/^S/.test(x)||x==='NP & SP');await gear(h);await h.click('#kindTabs [data-kind=""]');await ungear(h);return ok&&await h.getAttribute('#kindTabs [data-kind=""]','aria-pressed')==='true'});
 await check('settings: Region narrows rows',async()=>{await gear(h);await h.selectOption('#fRegion','Bay Area');await ungear(h);await h.waitForTimeout(150);const r=await h.$$eval('#parksBody td[data-l=Region]',a=>[...new Set(a.map(x=>x.textContent))]);await gear(h);await h.selectOption('#fRegion','');await ungear(h);return JSON.stringify(r)==='["Bay Area"]'});
 await check('settings: Type (NF), and the search box',async()=>{await gear(h);await h.selectOption('#fDes','NF');await ungear(h);await h.waitForTimeout(150);const n=(await parks(h)).length;await gear(h);await h.selectOption('#fDes','');await ungear(h);
   await find(h,'pinnacles');const m=await parks(h);await unfind(h);return n>=1&&m.length>=1&&m.every(x=>/Pinnacles/.test(x))});   // Pinnacles NP, plus Pinnacles campground (Shoshone NF, WY)
 await check('campground table: researched dates and sites; panel lists the sources',async()=>{await h.goto(URL_+'#/park/yosemite-national-park/yose-camp4');await h.waitForTimeout(300);
   const r=await h.$eval('#campBody tr[data-id=yose-camp4]',r=>[...r.children].map(c=>c.textContent));const pn=await h.textContent('#panel');await h.goto(URL_+'#/');await h.waitForTimeout(250);
   return /Year-round/.test(r[5])&&/^61/.test(r[14])&&/Numberofsites61/.test(pn.replace(/\s/g,''))&&/NPS Yosemite campgrounds table/.test(pn)});
 await check('settings has Season / month / peak',async()=>{await gear(h);const ok=await h.isVisible('#fSeason')&&await h.isVisible('#fMonth');await ungear(h);return ok});
 // ---- permits: search, location, status
 await h.goto(URL_+'#/permits');await h.waitForTimeout(300);
 const pm=()=>h.$$eval('#pmAll tbody tr',a=>a.map(r=>r.textContent));
 await check('permits: one row per step, with the same columns as the Camping table (Park, Permit, Type, City, Region, First date of season, Bookable, Released through, Next release date and time, Last date of season, How it opens, Booking site, Number of permits)',async()=>{const r=await pm();
   const ks=await h.$$eval('#pmAll thead th[data-k]',a=>a.map(x=>x.dataset.k).join(','));
   return r.length===8&&r.filter(t=>/^Yosemite/.test(t)&&/NP/.test(t)).length===7&&r.some(t=>/California State Parks/.test(t))&&ks==='park,name,des,city,region,first,book,thru,ndate,ntime,last,type,sys,num'&&(await h.$$('#pmAll thead .fb')).length===14&&!(await h.$('#pmLoc'))});
 await check('permits: Yosemite wilderness shows the weekly lottery and the leftovers on sale',async()=>{const r=(await pm()).filter(t=>/wilderness/i.test(t));
   return r.some(t=>/Weekly lottery/.test(t)&&/\d\d\/\d\d\/20\d\d/.test(t))&&r.some(t=>/Lottery leftovers/.test(t)&&/Open now/.test(t))});
 await check('permits: Yosemite wilderness rolling schedule: one row per start week, 24 weeks after its lottery; leftovers 12 days after; 7-day release 7 days before',async()=>{
   const rows=await h.evaluate(()=>PermitsApp.ywRollRows(new Date()));const shown=await h.$$eval('#ywRoll tbody tr',a=>a.length);
   const ok=rows.every(x=>{const d=(a,b)=>Math.round((Date.parse(b)-Date.parse(a))/864e5);return d(x.sun,x.from)===168&&d(x.from,x.to)===6})&&rows.every((x,i)=>!i||Date.parse(x.from)-Date.parse(rows[i-1].from)===7*864e5);
   return rows.length>=10&&shown===rows.length&&ok&&rows.some(x=>/on sale now|open now|opens/i.test(x.txt))});
 await check('permits: Half Dome preseason runs on Eastern time (opens 9:00 PM Pacific the day before)',async()=>{const r=(await pm()).filter(t=>/Half Dome/.test(t)&&/Preseason/.test(t))[0]||'';
   return /02\/2[89]\/20\d\d/.test(r)&&/9:00 PM P[SD]T/.test(r)});
 await check('permits: Half Dome access dates are the cables-up season (May 15 – Oct 13)',async()=>{const r=(await pm()).filter(t=>/Half Dome/.test(t));return r.length===2&&r.every(t=>/05\/15\/20\d\d/.test(t)&&/10\/13\/20\d\d/.test(t))});
 await check('permits: the top-bar search narrows to Half Dome',async()=>{await h.fill('#q','half dome');await h.waitForTimeout(150);const r=await pm();return r.length===2&&r.every(t=>/Half Dome/.test(t))&&(await h.$$('#pmList .pm-card')).length===1});
 await check('permits: heading filter (Booking site, "only") narrows rows; Clear filters restores',async()=>{await h.fill('#q','');await h.waitForTimeout(100);
   await h.click('#pmAll thead th[data-k="sys"] .fb');await h.click('.cmenu .cm-l li:has-text("Recreation.gov") .cm-only');await h.waitForTimeout(150);await h.click('.cmenu [data-cm="ok"]');
   const n=(await pm()).length,mark=await h.$eval('#pmAll thead th[data-k="sys"]',e=>e.classList.contains('filtered'));await h.click('#pmClear');await h.waitForTimeout(150);
   return n===6&&mark&&(await pm()).length===8&&!(await h.isVisible('#pmClear'))});
 await check('permits: clicking a permit jumps to its card',async()=>{await h.click('#pmAll [data-goperm=yose-wilderness]');await h.waitForTimeout(500);return await h.evaluate(()=>document.activeElement.id)==='yose-wilderness'});
 // ---- embedded (inside the Parks & Camping site)
 await h.goto(URL_+'?embed=1#/');await h.waitForTimeout(400);
 await check('pin button: Park and Campground stay at the left by default; one tap lets them scroll away, and the choice is remembered',async()=>{await h.evaluate(()=>{location.hash='#/'});await h.waitForTimeout(250);const pos=()=>h.$eval('#parksBody td[data-l=Campground]',e=>getComputedStyle(e).position);const a=await pos(),pa=await h.getAttribute('#pinBtn','aria-pressed');await h.click('#pinBtn');await h.waitForTimeout(100);const b=await pos(),pb=await h.getAttribute('#pinBtn','aria-pressed');const kept=await h.evaluate(()=>localStorage.getItem('cc-pin'));await h.click('#pinBtn');return a==='sticky'&&pa==='true'&&b==='static'&&pb==='false'&&kept==='false'&&await pos()==='sticky'});
 await check('embedded: no sidebar and no second row of tabs (the site has Camping and Permits); Sources opens the data page and goes back; #/permits shows permits',async()=>{const side=await h.isVisible('#side'),vt=await h.isVisible('.vtabs');await h.click('#dLink');await h.waitForTimeout(250);const data=await h.isVisible('#vData')&&(await h.textContent('#dLink'))==='Back to table';await h.click('#dLink');await h.waitForTimeout(250);const back=await h.isVisible('#vParks');await h.evaluate(()=>{location.hash='#/permits'});await h.waitForTimeout(250);return !side&&!vt&&data&&back&&await h.isVisible('#vPermits')});
 await check('no errors in layout / permits / embed session',async()=>{if(h.errs.length)console.log(h.errs);return h.errs.length===0});
 await check('no runtime errors across session',async()=>p.errs.length===0);
 const m=await open({viewport:{width:390,height:800},isMobile:true,hasTouch:true},{target:plus(240)});
 await check('mobile: no horizontal scroll on overview',async()=>m.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 await m.goto(URL_+PARK);await m.waitForTimeout(300);
 await check('mobile: park page no horizontal scroll, rows stack',async()=>m.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 await check('mobile: menu opens drawer',async()=>{await m.click('#menuBtn');await m.waitForTimeout(300);return (await m.getAttribute('#menuBtn','aria-expanded'))==='true'});
 await check('mobile: no errors',async()=>{if(m.errs.length)console.log(m.errs);return m.errs.length===0});
 {const q=await open({paged:true});
  await check('long tables draw 120 rows first, then more as you scroll (or tap Show more); search still finds any campground',async()=>{
   const n0=await q.$$eval('#parksBody tr[data-id]',e=>e.length),lbl=await q.textContent('#parksBody tr.more');
   await q.$eval('#parksBody tr.more',e=>e.scrollIntoView());await q.waitForTimeout(400);const n1=await q.$$eval('#parksBody tr[data-id]',e=>e.length);
   await q.click('#parksBody tr.more button');await q.waitForTimeout(200);const n2=await q.$$eval('#parksBody tr[data-id]',e=>e.length);
   await q.fill('#q','north pines');await q.press('#q','Enter');await q.waitForTimeout(400);const f=await q.$$('#parksBody tr[data-id="yose-north-pines"]');
   if(!(n0===120&&/Showing 120 of \d+/.test(lbl)&&n1===240&&n2===360&&f.length===1))throw new Error([n0,lbl,n1,n2,f.length].join(' | '));return true});
  await q.context().close()}
 await b.close();srv.close();console.log(`\n${n-bad}/${n} passed`);process.exit(bad?1:0)})();
