// Prints every campground row as the site builds it (id, park, name, agency, Recreation.gov id, known coordinates, sources) as JSON.
//   NODE_PATH=/opt/node-tools/node_modules node tools/camp_rows.cjs > /tmp/rows.json      (run from availability/)
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '../..'), T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(root, p);
  fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': T[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); }).listen(0);
(async () => {
  const b = await chromium.launch(), pg = await (await b.newContext()).newPage();
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/, r => r.abort());
  await pg.goto('http://localhost:' + srv.address().port + '/availability/'); await pg.waitForFunction(() => window.SITES && window.SITES.length > 100);
  const o = await pg.evaluate(() => { const rg = {}; (window.RECGOV || []).forEach(r => rg[r.id] = r);
    return window.SITES.map(s => { const id = window.RECGOV_MATCH[s.id], r = id && rg[id];
      const ll = r && r.lat ? [r.lat, r.lng] : s.lat ? [s.lat, s.lon || s.lng] : null;
      return { id: s.id, park: s.park, name: s.name, agency: s.agency, region: s.region, rg: id || null, ll, llsrc: r && r.lat ? 'https://www.recreation.gov/camping/campgrounds/' + id : s.lat ? (s.url || (/^rg-/.test(s.id) ? 'https://www.recreation.gov/camping/campgrounds/' + s.id.slice(3) : 'Oregon State Parks')) : null,
        src: JSON.stringify((s.sources || []).concat(((window.SEASONS || {})[s.id] || {}).src || [])) }; }); });
  process.stdout.write(JSON.stringify(o)); await b.close(); srv.close();
})();
