/* Official links: makes every campground and park link go to its own page.
   Writes availability/data/links.js, which both the Camping table and the Atlas load after the other camping data:
   - RECGOV_DEAD: Recreation.gov listings whose page shows "Please Bear With Us" (the public campground API answers 404,
     usually a first-come campground Recreation.gov lists but does not book). Each gets the official page from the
     facility's own RIDB record (BLM, NPS or Forest Service), or a hand-checked page from MANUAL below.
   - PARK_PAGES: park name -> the park's own page (parks.ca.gov page from the official "Find a Park" directory, or the
     NPS unit page from data/parks.js), used in place of bare homepages such as https://www.parks.ca.gov/.
   Usage (repo root): node availability/tools/build_links.cjs [YYYY-MM-DD]
   Network: www.recreation.gov (public API), ridb.recreation.gov (RIDB_API_KEY, sent only as an apikey header; never
   printed), www.parks.ca.gov. Never contacts calirdr.usedirect.com. */
const fs = require("fs"), path = require("path"), { execFileSync } = require("child_process");
const ROOT = path.join(__dirname, "..", ".."), OUT = path.join(ROOT, "availability/data/links.js");
const DAY = process.argv[2] || new Date().toLocaleDateString("en-CA", { timeZone: "America/Los_Angeles" });
global.window = globalThis;
["data/parks.js", "data/details.js", "availability/data/sites.js", "availability/data/roster.js", "availability/data/seasons.js",
 "availability/data/campgrounds.js", "availability/data/federal.js","availability/data/nps-extra.js", "availability/data/oregon.js", "availability/data/windows.js","availability/data/verified.js",
 "availability/data/alerts.js"].forEach(f => require(path.join(ROOT, f)));

/* Pages checked by hand where the RIDB record has no usable link (12/23/2026). */
const MANUAL = {
  "14888": "https://www.blm.gov/visit/ramhorn-springs-campground",
  "15083": "https://www.blm.gov/visit/cottonwood-campground",
  "201883": "https://www.blm.gov/visit/tk-jones-campground-and-boat-launch",
  "262791": "https://www.blm.gov/visit/nadelos-campground",
  "262792": "https://www.blm.gov/visit/tolkan-campground",
  "262793": "https://www.blm.gov/visit/wailaki-campground",
  "274437": "https://www.blm.gov/visit/sawtooth-canyon-campground",
  "272108": "https://www.blm.gov/visit/gecko-campground",
  "272177": "https://www.blm.gov/visit/keyhole-campground",
  "272179": "https://www.blm.gov/visit/roadrunner-campground",
  "272178": "https://www.blm.gov/visit/midway-campground",
  "15172": "https://www.blm.gov/visit/rainbow-basin-natural-area"
};
/* Park names on the site that the parks.ca.gov directory lists under another name. */
const ALIAS = { "Patrick's Point State Park": "Sue-meg State Park", "Benbow Lake State Recreation Area": "Benbow State Recreation Area",
  "Manresa Uplands State Beach": "Manresa State Beach", "San Simeon State Park": "Hearst San Simeon State Park",
  "Burleigh H. Murray Ranch State Park": "Burleigh H. Murray Ranch Park Property", "California State Mining and Mineral Museum Museum": "California State Mining and Mineral Museum Park Property",
  "California State Railroad Museum State Historic Park": "California State Railroad Museum Point of Interest", "Wildwood Canyon State Park": "Wildwood Canyon Park Property",
  "Atascadero State Beach": "Morro Strand State Beach", "McNee Ranch State Park": "Montara State Beach", "Negro Bar State Park": "Folsom Lake State Recreation Area", "Sugar Pine Point State Park": "Ed Z'berg Sugar Pine Point State Park" };

const curl = (url, headers = []) => { try { return execFileSync("curl", ["-s", "-L", "-m", "40", "-A", "Mozilla/5.0", ...headers.flatMap(h => ["-H", h]), "-w", "\n%{http_code}", url],
  { encoding: "utf8", maxBuffer: 1 << 26, stdio: ["ignore", "pipe", "ignore"] }); } catch (e) { return "\n000"; } };
const get = (url, headers) => { const r = curl(url, headers), i = r.lastIndexOf("\n"); return { code: +r.slice(i + 1), body: r.slice(0, i) }; };
const he = s => s.replace(/&nbsp;/g, " ").replace(/&([a-zA-Z])(acute|grave|tilde|uml|circ);/g, "$1").replace(/&ntilde;/g, "ñ").replace(/&aacute;/g, "á").replace(/&eacute;/g, "é").replace(/&amp;/g, "&").replace(/&#0?39;|&rsquo;/g, "'").trim();
const N = s => he(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, "");
const old = (() => { try { const w = {}; new Function("window", fs.readFileSync(OUT, "utf8"))(w); return w; } catch (e) { return {}; } })();

/* 1. Recreation.gov pages that do not open */
const S = window.SITES, ids = new Set();
S.forEach(s => (s.sources || []).forEach(x => { const m = /recreation\.gov\/camping\/campgrounds\/(\d+)/.exec(x.u || ""); if (m) ids.add(m[1]); }));
const dead = {}, problems = [];
const official = (links, name) => {
  const ok = links.filter(([t, u]) => /^https:\/\/(www\.)?(blm\.gov|nps\.gov|fs\.usda\.gov|parks\.ca\.gov)\//.test(u) && !/\.pdf$|\/visit\/?$/.test(u));
  return (ok.find(([t]) => N(t).includes(N(name).slice(0, 10))) || ok.find(([t]) => /official website/i.test(t)) || ok[0] || [])[1];
};
let n = 0;
const only = process.env.ONLY_IDS ? new Set(fs.readFileSync(process.env.ONLY_IDS, "utf8").split(/\s+/).filter(Boolean)) : null;   // quick re-check of some ids
if (only) for (const [k, v] of Object.entries(old.RECGOV_DEAD || {})) if (!only.has(k)) dead[k] = v;
for (const id of [...ids].sort()) {
  if (only && !only.has(id)) continue;
  const r = get("https://www.recreation.gov/api/camps/campgrounds/" + id); n++;
  if (r.code === 200) continue;
  if (r.code !== 404) { problems.push(id + ": Recreation.gov answered " + r.code + " (kept as is)"); if (old.RECGOV_DEAD && old.RECGOV_DEAD[id]) dead[id] = old.RECGOV_DEAD[id]; continue; }
  let name = "", u = MANUAL[id];
  if (process.env.RIDB_API_KEY) {
    const f = get("https://ridb.recreation.gov/api/v1/facilities/" + id + "?full=true", ["apikey: " + process.env.RIDB_API_KEY]);
    try { const d = JSON.parse(f.body); name = d.FacilityName || ""; u = u || official((d.LINK || []).map(l => [l.Title || "", l.URL || ""]), name);
      // no page for the campground itself: the official page of the recreation area it belongs to (BLM area, national forest, NPS unit)
      const ra = (d.RECAREA || [])[0];
      if (!u && ra && ra.RecAreaID) { const a = get("https://ridb.recreation.gov/api/v1/recareas/" + ra.RecAreaID + "?full=true", ["apikey: " + process.env.RIDB_API_KEY]);
        try { const A = JSON.parse(a.body); u = official((A.LINK || []).map(l => [l.Title || "", l.URL || ""]), A.RecAreaName || ""); if (u) name = (name || "campground") + " (" + (A.RecAreaName || "area") + " page)"; } catch (e) {} }
    } catch (e) {}
  }
  if (u && !MANUAL[id]) { const c = get(u); if (c.code === 404 || c.code === 410 || /Page Not Found/i.test(c.body.slice(0, 3000))) { problems.push(id + " (" + name + "): official page from RIDB does not open (" + u + "); add one to MANUAL"); u = ""; } }
  if (!u && old.RECGOV_DEAD && old.RECGOV_DEAD[id]) u = old.RECGOV_DEAD[id].u;
  // still none: listed as dead with no page, so the card never links the page that does not open (the tracker lists it)
  if (!u) { problems.push(id + " (" + name + "): Recreation.gov page does not open and no official page found"); dead[id] = { t: "", u: "" }; continue; }
  const host = /blm\.gov/.test(u) ? "BLM" : /nps\.gov/.test(u) ? "National Park Service" : /fs\.usda\.gov/.test(u) ? "Forest Service" : "Official page";
  dead[id] = { t: host + ": " + (name || "campground page"), u };
}

/* 2. Park pages */
const pages = {};
const dir = get("https://www.parks.ca.gov/?page_id=21805");
const list = [...dir.body.matchAll(/<a [^>]*href="[^"]*\?page_id=(\d+)"[^>]*>([^<]+)</g)].map(m => ({ id: m[1], n: he(m[2]), k: N(m[2]) })).filter(x => x.n.length > 3);
if (list.length < 250) problems.push("parks.ca.gov park directory read only " + list.length + " parks; kept the previous park pages");
const find = name => { const k = N(ALIAS[name] || name); return list.find(x => x.k === k) || list.find(x => x.k.startsWith(k) || (k.startsWith(x.k) && x.k.length > 12)); };
const caNames = new Set([...S.filter(s => s.system === "rc" || /State (Park|Beach|Recreation Area|Historic Park|Reserve|Seashore|Vehicular)/.test(s.park)).map(s => s.park), ...(window.CA_PARKS || []).map(r => r[0] + " " + r[1])]);
for (const p of caNames) { if (list.length < 250) break; const h = find(p); if (h) pages[p] = "https://www.parks.ca.gov/?page_id=" + h.id; }
if (list.length < 250 && old.PARK_PAGES) Object.entries(old.PARK_PAGES).forEach(([k, v]) => { if (/parks\.ca\.gov/.test(v)) pages[k] = v; });
const nps = {}; (window.PARKS_RAW || []).forEach(r => { if (r[6]) nps[N(r[0] + " " + r[1])] = r[6]; });
for (const p of new Set(S.filter(s => s.agency === "NPS" || /National (Park|Monument|Recreation Area|Preserve|Seashore)/.test(s.park)).map(s => s.park))) {
  const base = p.replace(/\s*\(.*\)$/, "").replace(/^Sequoia & Kings Canyon National Parks$/, "Sequoia National Park"), k = N(base);
  const hit = nps[k] || nps[N(base.replace(/ National Parks$/, " National Park"))] || Object.entries(nps).find(([n]) => n.startsWith(k) || k.startsWith(n))?.[1]
    || Object.entries(nps).find(([n]) => n.startsWith(k.slice(0, 8)))?.[1];
  if (hit) pages[p] = hit;
}
/* 3. ReserveCalifornia park pages, read from each state park's own parks.ca.gov page (its "ReserveCalifornia" link).
   Where a page links more than one park, the link labeled "ReserveCalifornia (opens in new tab)" is the park's own. */
const rc = {};
for (const p of new Set(S.filter(s => s.system === "rc").map(s => s.park))) {
  const u = pages[p]; if (!u || !/parks\.ca\.gov/.test(u)) continue;
  const r = get(u); if (r.code !== 200) { if (old.RC_PARKS && old.RC_PARKS[p]) rc[p] = old.RC_PARKS[p]; continue; }
  const a = [...r.body.replace(/\s+/g, " ").matchAll(/<a [^>]*href="https?:\/\/(?:www\.)?reservecalifornia\.com\/park\/(\d+)[^"]*"[^>]*>(.*?)<\/a>/gi)].map(m => ({ id: m[1], t: m[2].replace(/<[^>]+>/g, " ") }));
  const hit = a.find(x => /opens in new tab/i.test(x.t)) || a[0];
  if (hit) rc[p] = "https://www.reservecalifornia.com/park/" + hit.id;
}
const missing = [...new Set(S.filter(s => (s.sources || []).some(x => /^https:\/\/www\.(parks\.ca\.gov|nps\.gov)\/?$/.test(x.u))).map(s => s.park))].filter(p => !pages[p]);
missing.forEach(p => problems.push("No own page found for " + p + " (still links to the agency homepage)"));

const sorted = o => Object.fromEntries(Object.entries(o).sort(([a], [b]) => a.localeCompare(b)));
const js = `/* Official links (built ${DAY} by availability/tools/build_links.cjs; do not edit by hand, edit MANUAL or ALIAS there).
   RECGOV_DEAD: Recreation.gov listings whose page does not open, with the campground's official page instead.
   PARK_PAGES: each park's own page, used in place of bare agency homepages.
   RC_PARKS: each state park's own ReserveCalifornia page, as linked from its parks.ca.gov page (the Book button).
   Loaded last, after the other camping data. */
window.LINKS_CHECKED = "${DAY}";
window.RECGOV_DEAD = ${JSON.stringify(sorted(dead))};
window.PARK_PAGES = ${JSON.stringify(sorted(pages))};
window.RC_PARKS = ${JSON.stringify(sorted(rc))};
(function () {
  const S = window.SITES || [], D = window.RECGOV_DEAD, P = window.PARK_PAGES;
  const HOME = /^https:\\/\\/www\\.(parks\\.ca\\.gov|nps\\.gov|recreation\\.gov|reservecalifornia\\.com)\\/?$/;
  const fix = (s, x) => {
    const m = /recreation\\.gov\\/camping\\/campgrounds\\/(\\d+)/.exec(x.u || "");
    if (m && D[m[1]]) return D[m[1]].u ? Object.assign({}, x, { t: D[m[1]].t, u: D[m[1]].u }) : null;   // no official page: drop the dead link
    if (/^https:\\/\\/www\\.(parks\\.ca\\.gov|nps\\.gov)\\/?$/.test(x.u || "") && P[s.park]) return Object.assign({}, x, { t: x.t + ": " + s.park, u: P[s.park] });
    return x;
  };
  // sources must be official: a guide, blog or news page is dropped when an official source remains (the tracker
  // lists those rows so the daily run re-confirms their facts from the official page)
  const OFF = /^https:\\/\\/([a-z0-9-]+\\.)*(gov|reservecalifornia\\.com|reserveamerica\\.com|travelyosemite\\.com|hearstcastle\\.org|ebparks\\.org|islandpackers\\.com|mendocinowoodlands\\.org)(\\/|$)/;
  const clean = l => { if (!l.some(x => x.u && OFF.test(x.u))) return l; return l.filter(x => !x.u || OFF.test(x.u)); };
  window.GUIDE_SOURCED = [];
  Object.entries(window.SEASONS || {}).forEach(([id, r]) => { if (r && r.src) { const a = r.src.map(x => fix({ park: "" }, x)).filter(Boolean), b = clean(a); if (b.length < a.length) window.GUIDE_SOURCED.push(id); r.src = b; } });
  S.forEach(s => {
    if (!s.sources) return;
    let src = s.sources.map(x => fix(s, x)).filter(Boolean);
    src = src.filter((x, i) => src.findIndex(y => y.u === x.u) === i);
    if (src.some(x => !HOME.test(x.u))) src = src.filter(x => !HOME.test(x.u));
    const c = clean(src); if (c.length < src.length) window.GUIDE_SOURCED.push(s.id);
    s.sources = c;
  });
})();
`;
fs.writeFileSync(OUT, js);
console.log(`links: checked ${n} Recreation.gov pages, ${Object.keys(dead).length} do not open (official page used); ${Object.keys(pages).length} park pages; ${Object.keys(rc).length} ReserveCalifornia park pages` +
  (problems.length ? "\n" + problems.map(p => "  - " + p).join("\n") : ""));
