/* Park settings for the Atlas "Setting" filter: Mountains, Desert, Coast, Lakes & rivers, Forest.
   Writes atlas/data/settings.js: window.PARK_SETTINGS = { parkId: "mdclf" letters }, parkId as the Atlas uses it
   (NPS unit code, or "CA:<name>|<designation>" for California State Parks).
   Measured inside each park, never guessed from the name:
     - the park's area: its NPS boundary (atlas/data/boundaries.js); a 3 km circle around the park point when there is none
       (California State Parks, small NPS sites). Route units drawn at a representative point (trails, heritage areas) get none.
     - land cover: USGS/MRLC National Land Cover Database (www.mrlc.gov WMS; 2021 lower 48, 2016 Alaska, 2001 Hawaii)
     - relief: AWS Terrain Tiles (terrarium), the elevation range inside the area
     - coast and big lakes/rivers: Natural Earth 10m coastline, lakes and rivers; small lakes, falls and rapids: USGS GNIS
   Rules (shares are of the area's undeveloped land-cover pixels):
     m Mountains  elevation range >= 450 m (>= 400 m in a 3 km circle), or highest point >= 2,400 m with a range >= 300 m
     d Desert     in an arid region (Natural Earth deserts, Great Basin, Colorado Plateau, the Mojave, the low Southwest), shrub/scrub + barren
                  (+ half the grassland) >= 55% and forest < 25% (sky-island pines allowed)
     c Coast      ocean (incl. minor islands) or Great Lakes shoreline within 2 km of the boundary (1.5 km of the point when there is none)
     l Lakes & rivers  open water >= 2%, a Natural Earth lake or river in the area, a river/lakeshore designation, or 3+ GNIS
                  lakes, reservoirs, falls or rapids in the area (1+ in a 3 km circle) with some open water (>= 0.2%)
     f Forest     forest + woody wetland >= 30%
   Usage (repo root; downloads go to a scratch folder, never the repo):
     S=<scratch>; mkdir -p $S/ne $S/dem $S/nlcd $S/tools && (cd $S/tools && npm init -y >/dev/null && npm i pngjs@7)
     B=https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson
     for f in ne_10m_coastline ne_10m_minor_islands_coastline ne_10m_geography_regions_polys ne_10m_lakes ne_10m_rivers_north_america ne_10m_rivers_lake_centerlines; do curl -sf -o $S/ne/$f.geojson $B/$f.geojson; done
     (GNIS: see atlas/tools/README.md)
     NODE_PATH=$S/tools/node_modules node atlas/tools/build_settings.cjs $S <gnis DomesticNames_National.txt> [YYYY-MM-DD]
   Tiles are cached in $S/dem and $S/nlcd, so a rerun only fetches what is missing. */
const fs = require("fs"), path = require("path"), { execFileSync } = require("child_process"), { PNG } = require("pngjs");
const ROOT = path.join(__dirname, "..", ".."), OUT = path.join(ROOT, "atlas/data/settings.js");
const S = process.argv[2], GNIS = process.argv[3], DAY = process.argv[4] || new Date().toLocaleDateString("en-CA", { timeZone: "America/Los_Angeles" });
if (!S || !GNIS) { console.error("usage: build_settings.cjs <scratch> <DomesticNames_National.txt> [YYYY-MM-DD]"); process.exit(1); }
global.window = globalThis;
require(path.join(ROOT, "data/parks.js")); require(path.join(ROOT, "data/details.js")); require(path.join(ROOT, "atlas/data/boundaries.js"));

const curl = (url, out) => { try { execFileSync("curl", ["-sf", "-m", "90", "-A", "parks-and-camping atlas build", "-o", out, url], { stdio: "ignore" }); return fs.existsSync(out) && fs.statSync(out).size > 0; } catch (e) { return false; } };
const KM = 111.32, R2 = 3;   // km per degree of latitude; circle radius (km)
const kmx = (lat) => KM * Math.cos(lat * Math.PI / 180);

/* ---- park areas ---- */
const decode = r => { const out = []; let x = 0, y = 0; for (let i = 0; i < r.length; i += 2) { x += r[i]; y += r[i + 1]; out.push([x / 1000, y / 1000]); } return out; };   // [lng, lat]
const BOUNDS = new Map((window.NPS_BOUNDS || []).map(([c, n, rings]) => [c, rings.map(decode)]));
const circle = (lat, lng, km) => [Array.from({ length: 24 }, (_, i) => { const a = i / 24 * 2 * Math.PI; return [lng + Math.cos(a) * km / kmx(lat), lat + Math.sin(a) * km / KM]; })];
const parks = [];
(window.PARKS_RAW || []).forEach(r => { if (r[3] == null || r[7]) return; const b = BOUNDS.get(r[5]); parks.push({ id: r[5], d: r[1], lat: r[3], lng: r[4], rings: b || circle(r[3], r[4], R2), small: !b, states: r[2] }); });
(window.CA_PARKS || []).forEach(r => { if (r[3] == null || r[6]) return; parks.push({ id: "CA:" + r[0] + "|" + r[1], d: r[1], lat: r[3], lng: r[4], rings: circle(r[3], r[4], R2), small: true, states: ["CA"] }); });
parks.forEach(p => { let a = 180, b = 90, c = -180, d = -90; p.rings.forEach(r => r.forEach(([x, y]) => { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); })); p.bb = [a, b, c, d]; });
const inside = (p, x, y) => { if (x < p.bb[0] || x > p.bb[2] || y < p.bb[1] || y > p.bb[3]) return false; let o = false;
  for (const r of p.rings) for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, yi] = r[i], [xj, yj] = r[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) o = !o; } return o; };
const near = (p, x, y, km) => { if (x < p.bb[0] - km / kmx(y) || x > p.bb[2] + km / kmx(y) || y < p.bb[1] - km / KM || y > p.bb[3] + km / KM) return false;
  if (inside(p, x, y)) return true;
  for (const r of p.rings) for (let i = 0, j = r.length - 1; i < r.length; j = i++) {   // distance to each edge, in km
    const ax = (r[j][0] - x) * kmx(y), ay = (r[j][1] - y) * KM, bx = (r[i][0] - x) * kmx(y), by = (r[i][1] - y) * KM, dx = bx - ax, dy = by - ay;
    const t = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / (dx * dx + dy * dy || 1))); if (Math.hypot(ax + t * dx, ay + t * dy) <= km) return true; }
  return false; };
const AK = p => p.states.includes("AK"), HI = p => p.states.includes("HI") || p.states.includes("AS") || p.states.includes("GU");

/* ---- land cover (NLCD WMS, a small image of each area's box; colours are NLCD's legend) ---- */
const CLASS = { "476ba0": "w", "d1ddf9": "i", "ddc9c9": "u", "d89382": "u", "ed0000": "u", "aa0000": "u", "b2ada3": "b", "68ab5f": "f", "1c6330": "f", "b5c98e": "f",
  "a58c30": "s", "ccba7c": "s", "e2e2c1": "g", "c9c977": "g", "d1d182": "g", "a3cc51": "g", "82ba9e": "g", "dbd83d": "a", "ab6c28": "a", "bad8ea": "f", "70a3ba": "v" };
const KEYS = Object.keys(CLASS).map(k => [k, [0, 2, 4].map(i => parseInt(k.slice(i, i + 2), 16))]);
const classOf = (r, g, b) => { let best = "", bd = 1e9; for (const [k, c] of KEYS) { const d = (c[0] - r) ** 2 + (c[1] - g) ** 2 + (c[2] - b) ** 2; if (d < bd) { bd = d; best = k; } } return bd < 1200 ? CLASS[best] : ""; };
fs.mkdirSync(path.join(S, "nlcd"), { recursive: true });
function cover(p) {
  const layer = AK(p) ? "NLCD_2016_Land_Cover_AK" : HI(p) ? "NLCD_2001_Land_Cover_HI" : "NLCD_2021_Land_Cover_L48";
  const [a, b, c, d] = p.bb, w = Math.max(16, Math.min(160, Math.round((c - a) * kmx(p.lat) / 0.3))), h = Math.max(16, Math.min(160, Math.round((d - b) * KM / 0.3)));
  const f = path.join(S, "nlcd", p.id.replace(/[^A-Za-z0-9]/g, "_") + ".png");
  const url = `https://www.mrlc.gov/geoserver/mrlc_display/wms?SERVICE=WMS&VERSION=1.1.1&REQUEST=GetMap&LAYERS=${layer}&STYLES=&SRS=EPSG:4326&BBOX=${a},${b},${c},${d}&WIDTH=${w}&HEIGHT=${h}&FORMAT=image/png&TRANSPARENT=true`;
  if (!fs.existsSync(f) && !curl(url, f)) return null;
  let png; try { png = PNG.sync.read(fs.readFileSync(f)); } catch (e) { fs.unlinkSync(f); return null; }
  const n = {}; let tot = 0;
  for (let j = 0; j < png.height; j++) for (let i = 0; i < png.width; i++) {
    const x = a + (i + .5) / png.width * (c - a), y = d - (j + .5) / png.height * (d - b); if (!inside(p, x, y)) continue;
    const o = (j * png.width + i) * 4; if (png.data[o + 3] < 128) continue; const k = classOf(png.data[o], png.data[o + 1], png.data[o + 2]); if (!k || k === "u") continue; n[k] = (n[k] || 0) + 1; tot++; }
  if (tot < 20) return null; for (const k in n) n[k] /= tot; return n;
}

/* ---- relief (terrarium tiles) ---- */
fs.mkdirSync(path.join(S, "dem"), { recursive: true });
const tiles = new Map();
const tile = (z, x, y) => { const k = z + "/" + x + "/" + y; if (tiles.has(k)) return tiles.get(k); const f = path.join(S, "dem", z + "_" + x + "_" + y + ".png");
  if (!fs.existsSync(f)) curl(`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${z}/${x}/${y}.png`, f);
  let t = null; try { t = PNG.sync.read(fs.readFileSync(f)); } catch (e) {} tiles.set(k, t); if (tiles.size > 400) tiles.delete(tiles.keys().next().value); return t; };
function relief(p) {
  const [a, b, c, d] = p.bb, span = Math.max((c - a) * kmx(p.lat), (d - b) * KM);
  const z = span < 8 ? 12 : span < 30 ? 10 : span < 120 ? 9 : 8, n = 2 ** z, e = [];
  const N = 48; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = a + (i + .5) / N * (c - a), y = b + (j + .5) / N * (d - b); if (!inside(p, x, y)) continue;
    const fx = (x + 180) / 360 * n, r = y * Math.PI / 180, fy = (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * n;
    const t = tile(z, Math.floor(fx), Math.floor(fy)); if (!t) continue;
    const px = Math.min(255, Math.floor((fx % 1) * 256)), py = Math.min(255, Math.floor((fy % 1) * 256)), o = (py * 256 + px) * 4;
    const v = t.data[o] * 256 + t.data[o + 1] + t.data[o + 2] / 256 - 32768; if (v > -500) e.push(v); }
  if (e.length < 10) return null; e.sort((u, v) => u - v); const lo = e[Math.floor(e.length * .02)], hi = e[Math.floor(e.length * .98)];
  return { range: hi - lo, max: hi };
}

/* ---- coast, lakes, rivers ---- */
const gj = f => JSON.parse(fs.readFileSync(path.join(S, "ne", f + ".geojson"), "utf8")).features;
const pts = g => { const o = []; const walk = c => { if (typeof c[0] === "number") o.push(c); else c.forEach(walk); }; walk(g.coordinates); return o; };
const densify = l => { const o = []; for (let i = 1; i < l.length; i++) { const [x0, y0] = l[i - 1], [x1, y1] = l[i], k = Math.max(1, Math.ceil(Math.hypot((x1 - x0) * kmx(y0), (y1 - y0) * KM) / 1)); for (let s = 0; s < k; s++) o.push([x0 + (x1 - x0) * s / k, y0 + (y1 - y0) * s / k]); } return o; };
const lines = g => { const o = []; if (!g) return o; const walk = c => { if (!c || !c.length) return; if (typeof c[0][0] === "number") o.push(c); else c.forEach(walk); }; walk(g.coordinates); return o; };
const US = ([x, y]) => x > -180 && x < -60 && y > 13 && y < 72 || (x > 140 && y > 10 && y < 20) || (x < -165 && y < -10 && y > -16);   // U.S. incl. Guam/Samoa
const coast = [], lakePts = [], riverPts = [];
["ne_10m_coastline", "ne_10m_minor_islands_coastline"].forEach(n => gj(n).forEach(f => lines(f.geometry).forEach(l => densify(l).forEach(q => { if (US(q)) coast.push(q); }))));
const GREAT = /^Lake (Superior|Michigan|Huron|Erie|Ontario)$/;
gj("ne_10m_lakes").forEach(f => { const big = GREAT.test(f.properties.name || ""); lines(f.geometry).forEach(l => densify(l).forEach(q => { if (US(q)) (big ? coast : lakePts).push(q); })); });
["ne_10m_rivers_north_america", "ne_10m_rivers_lake_centerlines"].forEach(n => gj(n).forEach(f => lines(f.geometry).forEach(l => densify(l).forEach(q => { if (US(q)) riverPts.push(q); }))));
// arid regions: Natural Earth deserts plus the Great Basin and Colorado Plateau; the Mojave is not in Natural Earth, so its
// extent is given as a box (its usual bounds: 33.5-37.2°N, 118.3-114°W), and the low Southwest east of the coastal ranges (31-37.5°N, 116.8-103°W),
// whose Sonoran and Chihuahuan polygons in Natural Earth stop short of Tucson and the Guadalupe Mountains
const DES = gj("ne_10m_geography_regions_polys").filter(f => f.properties.FEATURECLA === "Desert" || /^(GREAT BASIN|COLORADO PLATEAU)$/i.test(f.properties.NAME || ""))
  .map(f => (f.geometry.type === "MultiPolygon" ? f.geometry.coordinates : [f.geometry.coordinates]).map(poly => poly[0]));
const inRing = (r, x, y) => { let o = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, yi] = r[i], [xj, yj] = r[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) o = !o; } return o; };
const arid = (x, y) => (x > -118.3 && x < -114 && y > 33.5 && y < 37.2) || (x > -116.8 && x < -103 && y > 31 && y < 37.5) || DES.some(polys => polys.some(r => inRing(r, x, y)));
const grid = a => { const m = new Map(); a.forEach(q => { const k = Math.floor(q[0]) + "," + Math.floor(q[1]); if (!m.has(k)) m.set(k, []); m.get(k).push(q); }); return m; };
const GC = grid(coast), GL = grid(lakePts), GR = grid(riverPts);
const anyIn = (G, p, test) => { for (let x = Math.floor(p.bb[0]) - 1; x <= Math.floor(p.bb[2]) + 1; x++) for (let y = Math.floor(p.bb[1]) - 1; y <= Math.floor(p.bb[3]) + 1; y++) for (const q of G.get(x + "," + y) || []) if (test(q)) return true; return false; };

/* ---- GNIS water features ---- */
const gw = [];
fs.readFileSync(GNIS, "utf8").split("\n").forEach(l => { const c = l.split("|"); if (/^(Lake|Reservoir|Falls|Rapids)$/.test(c[2])) { const y = +c[15], x = +c[16]; if (y && x) gw.push([x, y]); } });
const GW = grid(gw);
const gnisCount = p => { let n = 0; for (let x = Math.floor(p.bb[0]); x <= Math.floor(p.bb[2]); x++) for (let y = Math.floor(p.bb[1]); y <= Math.floor(p.bb[3]); y++) for (const q of GW.get(x + "," + y) || []) if (inside(p, q[0], q[1])) n++; return n; };

/* ---- classify ---- */
const out = {}, stat = { m: 0, d: 0, c: 0, l: 0, f: 0, nocover: 0, norelief: 0 };
const DEBUG = new Set((process.env.DEBUG_IDS || "").split(",").filter(Boolean));
parks.forEach((p, i) => {
  const lc = cover(p), rl = relief(p), t = [];
  if (!lc) stat.nocover++; if (!rl) stat.norelief++;
  const share = k => lc ? (lc[k] || 0) : 0;
  if (rl && (rl.range >= (p.small ? 400 : 450) || (rl.max >= 2400 && rl.range >= 300))) t.push("m");
  if (lc && !AK(p) && !HI(p) && arid(p.lng, p.lat) && share("s") + share("b") + (arid(p.lng, p.lat) ? share("g") * .5 : 0) >= .55 && share("f") < .25) t.push("d");
  if (p.small ? anyIn(GC, p, q => Math.hypot((q[0] - p.lng) * kmx(p.lat), (q[1] - p.lat) * KM) <= 1.5) : anyIn(GC, p, q => near(p, q[0], q[1], 2))) t.push("c");
  const gn = gnisCount(p), nel = anyIn(GL, p, q => inside(p, q[0], q[1])), ner = anyIn(GR, p, q => inside(p, q[0], q[1]));
  if (share("w") >= .02 || /River|Riverway|Lakeshore/.test(p.d) || nel || ner || (share("w") >= .002 && gn >= (p.small ? 1 : 3))) t.push("l");
  if (share("f") >= .3) t.push("f");
  if (DEBUG.has(p.id)) console.log(p.id, p.lat, p.lng, JSON.stringify(lc), JSON.stringify(rl), "arid", arid(p.lng, p.lat), t.join(""));
  t.forEach(k => stat[k]++); if (t.length) out[p.id] = t.join("");
  if (i % 100 === 99) console.log(i + 1, "of", parks.length);
});
fs.writeFileSync(OUT, `/* Park settings for the Atlas "Setting" filter (atlas/tools/build_settings.cjs, built ${DAY}; do not edit by hand).
   Letters: m Mountains, d Desert, c Coast, l Lakes & rivers, f Forest. Measured inside each park's boundary (or a 3 km circle) from
   USGS/MRLC NLCD land cover, AWS Terrain Tiles, Natural Earth and USGS GNIS (public domain). */
window.PARK_SETTINGS_BUILT=${JSON.stringify(DAY)};
window.PARK_SETTINGS=${JSON.stringify(out)};
`);
console.log("settings:", parks.length, "parks", JSON.stringify(stat));
