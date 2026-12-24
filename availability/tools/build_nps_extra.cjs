/* National park campgrounds that Recreation.gov does not list (first-come campgrounds, and ones booked through a park
   concessioner such as Denali's), read from each park's official nps.gov pages.
   Input:  availability/tools/sources/nps-campgrounds.tsv (one campground per line, with the nps.gov page it came from).
   Output: availability/data/nps-extra.js, loaded right after federal.js by the Camping table and the Atlas.
   Map locations: none of these campgrounds is in Recreation.gov's or RIDB's records, so each is placed on the named
   feature it sits by (USGS GNIS: "Bowman Lake", "Riley Creek"...) within 70 km of the park, or on the park itself,
   and marked approximate (kind "p"). Nearest town: the closest incorporated city in the same state (GNIS).
   Usage (repo root): node availability/tools/build_nps_extra.cjs <GNIS DomesticNames_National.txt> [YYYY-MM-DD]
   (GNIS download: see the top of availability/tools/build_towns.cjs.) */
const fs = require("fs"), path = require("path"), readline = require("readline");
const ROOT = path.join(__dirname, "..", ".."), SRC = path.join(ROOT, "availability/tools/sources/nps-campgrounds.tsv");
const OUT = path.join(ROOT, "availability/data/nps-extra.js");
const GNIS = process.argv[2], DAY = process.argv[3] || new Date().toLocaleDateString("en-CA", { timeZone: "America/Los_Angeles" });
global.window = globalThis;
require(path.join(ROOT, "data/parks.js")); require(path.join(ROOT, "atlas/data/boundaries.js"));
// park boundaries (NPS): a named feature counts only if it lies inside the park (or within about 3 km of its edge)
const decode = r => { const o = []; let x = 0, y = 0; for (let i = 0; i < r.length; i += 2) { x += r[i]; y += r[i + 1]; o.push([y / 1000, x / 1000]); } return o; };
const BOUND = {}; (window.NPS_BOUNDS || []).forEach(([c, n, rings]) => BOUND[c.toLowerCase()] = rings.map(decode));
const inRing = (lat, lng, ring) => { let ins = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [yi, xi] = ring[i], [yj, xj] = ring[j];
  if ((yi > lat) !== (yj > lat) && lng < (xj - xi) * (lat - yi) / (yj - yi) + xi) ins = !ins; } return ins; };
const nearEdge = (lat, lng, ring) => ring.some(([y, x]) => Math.hypot(y - lat, (x - lng) * Math.cos(lat * Math.PI / 180)) * 111 < 3);
// North Cascades' Stehekin and Lake Chelan camps are in Lake Chelan NRA, its Ross Lake camps in Ross Lake NRA (same park complex)
const ALSO = { noca: ["lach", "rola"] };
const inPark = (code, lat, lng) => { const R = [code, ...(ALSO[code] || [])].flatMap(c => BOUND[c] || []); if (!R.length) return null; return R.some(r => inRing(lat, lng, r) || nearEdge(lat, lng, r)); };
const ST = { AL: "Alabama", AK: "Alaska", AZ: "Arizona", AR: "Arkansas", CA: "California", CO: "Colorado", CT: "Connecticut", DE: "Delaware", FL: "Florida",
  GA: "Georgia", HI: "Hawaii", ID: "Idaho", IL: "Illinois", IN: "Indiana", IA: "Iowa", KS: "Kansas", KY: "Kentucky", LA: "Louisiana", ME: "Maine", MD: "Maryland",
  MA: "Massachusetts", MI: "Michigan", MN: "Minnesota", MS: "Mississippi", MO: "Missouri", MT: "Montana", NE: "Nebraska", NV: "Nevada", NH: "New Hampshire",
  NJ: "New Jersey", NM: "New Mexico", NY: "New York", NC: "North Carolina", ND: "North Dakota", OH: "Ohio", OK: "Oklahoma", OR: "Oregon", PA: "Pennsylvania",
  RI: "Rhode Island", SC: "South Carolina", SD: "South Dakota", TN: "Tennessee", TX: "Texas", UT: "Utah", VT: "Vermont", VA: "Virginia", WA: "Washington",
  WV: "West Virginia", WI: "Wisconsin", WY: "Wyoming", VI: "Virgin Islands", AS: "American Samoa" };
const P = {}; window.PARKS_RAW.forEach(r => P[r[5].toLowerCase()] = r);
const slug = s => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/['\u2019]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const km = (a, b, c, d) => Math.hypot(a - c, (b - d) * Math.cos(a * Math.PI / 180)) * 111;
const rows = fs.readFileSync(SRC, "utf8").split("\n").filter(l => l.trim() && !l.startsWith("#")).map(l => l.split("|").map(x => x.trim()));
(async () => {
  const states = new Set(rows.map(r => (P[r[1]] || [])[2]).flat().filter(Boolean).map(s => ST[s]));
  const feats = [], cities = [];
  for await (const line of readline.createInterface({ input: fs.createReadStream(GNIS) })) {
    const f = line.split("|"); if (!states.has(f[3])) continue;
    const lat = +f[15], lng = +f[16]; if (!lat || !lng) continue;
    const m = /^(?:City|Town|Borough) of (.+)$/.exec(f[1]);
    if (f[2] === "Civil" && m && !/\(historical\)/.test(m[1])) cities.push({ n: m[1], st: f[3], lat, lng });
    else if (f[2] !== "Civil" && f[2] !== "Census") feats.push({ n: f[1], cls: f[2], st: f[3], lat, lng });
  }
  const out = [], geo = {}, seasons = {}, notes = [];
  for (const [name, code, book, op, sites, season, status, url] of rows) {
    const p = P[code]; if (!p) { notes.push("unknown park code " + code); continue; }
    const st = ST[(Array.isArray(p[2]) ? p[2] : [p[2]])[0]] || "";
    const park = p[0] + " " + p[1], id = "npsx-" + code + "-" + slug(name.replace(/\s+(Campground|Campsites)$/i, ""));
    // location: the named feature the campground is on, near the park
    const base = name.replace(/\s*\(.*\)$/, "").replace(/\s+(Campground|Campsites|Group Campground|RV & Campground|RV Park)$/i, "").replace(/\/.*$/, "").trim();
    const cand = [base, base + " Lake", base + " Creek", base + " River", base + " Key", base + " Point", base + " Beach", "Lake " + base, base.replace(/^(.+?) (Lake|Creek|River)$/, "$1 $2"), base.replace(/ Sandbar$/, "")];
    let best = null;
    for (const f of feats) { if (f.st !== st || !cand.some(c => c.toLowerCase() === f.n.toLowerCase())) continue;
      const ip = inPark(code, f.lat, f.lng), d = km(f.lat, f.lng, p[3], p[4]);
      if (ip === false || (ip === null && d > 70)) continue;
      if (!best || d < best.d) best = { ...f, d }; }
    const lat = best ? best.lat : p[3], lng = best ? best.lng : p[4];
    geo[id] = [+lat.toFixed(5), +lng.toFixed(5), "p", best ? "Approximate: on " + best.n + " (USGS GNIS)" : "Approximate: the park's location"];
    if (!best) notes.push(name + " (" + code + "): placed on the park's location");
    let town = null, td = 1e9; for (const c of cities) { if (c.st !== st) continue; const d = km(lat, lng, c.lat, c.lng); if (d < td) { td = d; town = c.n; } }
    const sys = /^fcfs/.test(book) ? "fcfs" : /^rec/.test(book) ? "rec" : "other";
    const closed = /closed (until|indefinitely)/i.test(status || "");
    const bookUrl = (/(https?:\/\/\S+)/.exec(book) || [])[1];
    const row = { id, name: name.replace(/\s+Campground$/i, ""), park, region: st, agency: "NPS", system: sys,
      rule: sys === "rec" ? { kind: "rolling", months: 6, time: "07:00" } : { kind: "none" }, check: sys === "rec" ? ["rule"] : [],
      walkup: sys === "fcfs" ? "only" : null, sites: sites && /^\d+$/.test(sites) ? +sites : null, city: town && td < 120 ? town : "",
      notes: "", conf: "good", lat, lng, updated: DAY,
      sources: [{ t: "National Park Service: " + name + (op ? " (operated by " + op + ")" : ""), u: url }].concat(bookUrl ? [{ t: "Reservations (linked from the NPS page)", u: bookUrl }] : []) };
    if (sys === "other") { const host = bookUrl ? bookUrl.replace(/^https?:\/\/(www\.)?/, "").split("/")[0] : "";
      row.bookNote = op || host ? "Reserved through " + (op || host) + (op && host ? " (" + host + ")" : "") : "See the official page for how to reserve"; }
    if (closed) row.status = "closed";
    out.push(row);
    if (season || closed) seasons[id] = { openDates: closed ? "Closed until further notice (NPS)" : season, peakDates: "", sites: row.sites, src: [{ t: "National Park Service: " + name + (season ? ", \u201c" + season + "\u201d" : ", \u201c" + status + "\u201d"), u: url }] };
  }
  const js = `/* National park campgrounds not listed on Recreation.gov, read from each park's nps.gov pages (built ${DAY} by
   availability/tools/build_nps_extra.cjs from tools/sources/nps-campgrounds.tsv; edit the source list, not this file).
   Loaded right after federal.js. Map locations are approximate (on the named lake, creek or point, from USGS GNIS). */
window.NPS_EXTRA = ${JSON.stringify(out).replace(/\},\{"id"/g, '},\n{"id"')};
window.CAMP_GEO_EXTRA = ${JSON.stringify(geo)};
(function () {
  const S = window.SITES || [], SE = window.SEASONS || (window.SEASONS = {}), have = new Set(S.map(s => s.id));
  const SEA = ${JSON.stringify(seasons)};
  window.NPS_EXTRA.forEach(r => { if (have.has(r.id)) return; S.push(Object.assign({}, r)); if (SEA[r.id] && !SE[r.id]) SE[r.id] = SEA[r.id]; });
  if (window.CAMP_GEO) Object.assign(window.CAMP_GEO, window.CAMP_GEO_EXTRA);
})();
`;
  fs.writeFileSync(OUT, js);
  console.log(`nps extra: ${out.length} campgrounds` + (notes.length ? "\n  - " + notes.join("\n  - ") : ""));
})();
