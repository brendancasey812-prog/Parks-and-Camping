// Site integrity: every campground card is complete, clean and links to the right place.
//   node tests/integrity.cjs            (repo root, a few seconds, no network, no browser)
// Builds every campground's card facts exactly as the Atlas does (atlas/campfacts.js on the same data files, in the
// same order as atlas/index.html) and fails on anything a visitor should never see:
//   - a card row that is empty, or a date that is not MM/DD/YYYY;
//   - internal wording on the card ("assumed", "not confirmed", "unverified", "TODO", "undefined", "NaN");
//   - a Book button that goes to a homepage on Recreation.gov, to a Recreation.gov page that does not open
//     (RECGOV_DEAD in availability/data/links.js), or to a news/guide site;
//   - a source or alert link that is a bare agency homepage or a Recreation.gov page that does not open;
//   - duplicate campground ids, a campground with no map location, or a map location outside California/Oregon (rows there) or the U.S. (rows elsewhere)
//     (outside the United States for national park campgrounds in other states);
//   - a data file that the Atlas or the Camping table loads but that is missing, or one loaded by only one of them.
// Run daily (availability/docs/DAILY-SEARCH.md), before every push to main, and in CI (.github/workflows/checks.yml).
const fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, "..");
global.window = globalThis;
const fails = [], warn = [];
const scripts = f => { const t = fs.readFileSync(path.join(ROOT, f), "utf8"), j = /<script type="application\/json" id="campData">([^<]*)<\/script>/.exec(t);
  return [...t.matchAll(/<script src="([^"]+)"/g)].map(m => m[1]).concat(j ? JSON.parse(j[1]) : []); };   // the Atlas lists its campground data in #campData

// 1. data files: both pages load the same camping data, and every file exists
const camp = scripts("availability/index.html").filter(s => /^data\//.test(s)).map(s => "availability/" + s);
const atl = scripts("atlas/index.html").map(s => path.normalize(path.join("atlas", s))).filter(s => /^(availability\/data|data)\//.test(s));
[...new Set([...camp, ...atl])].forEach(f => { if (!fs.existsSync(path.join(ROOT, f))) fails.push("Missing data file " + f); });
const ONLY_CAMP = new Set(["availability/data/permits.js", "availability/data/yose-trailheads.js"]);
camp.filter(f => !atl.includes(f) && !ONLY_CAMP.has(f)).forEach(f => fails.push("Atlas does not load " + f));

// 2. load the data the way the Atlas does
atl.forEach(f => { try { require(path.join(ROOT, f)); } catch (e) { fails.push("Data file " + f + " does not load: " + e.message); } });
window.Engine = require(path.join(ROOT, "availability/engine.js"));
require(path.join(ROOT, "atlas/campfacts.js"));
const CF = window.CampFacts, rows = CF.prep(window.SITES), dead = window.RECGOV_DEAD || {}, GEO = window.CAMP_GEO || {};
// national park campgrounds in other states have their state as the region (tools/build_federal.py STATES)
const CA_OR_REGIONS = new Set(["Sierra Nevada", "Southern California", "North Coast", "Cascades", "Central Coast", "Desert", "Central Valley",
  "Bay Area", "Channel Islands", "Statewide", "Oregon Coast", "Columbia River Gorge", "Willamette Valley & Portland", "Central Oregon & Cascades",
  "Southern Oregon", "Eastern Oregon"]);
const OUTSIDE_CA_OR = s => s.region && !CA_OR_REGIONS.has(s.region);

const DATE = /\b\d{1,2}\/\d{1,2}\/\d{2,4}\b/g, GOOD = /^\d{2}\/\d{2}\/\d{4}$/;
const INTERNAL = /\bassum|not confirm|unverif|\bTODO\b|\bundefined\b|\bNaN\b|\[object |needs? check/i;
const HOME = /^https?:\/\/(www\.)?(parks\.ca\.gov|nps\.gov|recreation\.gov|reservecalifornia\.com)\/?$/;
const recDead = u => { const m = /recreation\.gov\/camping\/campgrounds\/(\d+)/.exec(u || ""); return !!(m && dead[m[1]]); };
const BOOK_OK = /^https:\/\/(www\.recreation\.gov\/camping\/campgrounds\/\d+|www\.reservecalifornia\.com\/|oregonstateparks\.reserveamerica\.com\/|([a-z0-9-]+\.)*(gov|ca\.gov)\/|(www\.)?(travelyosemite\.com|hearstcastle\.org|ebparks\.org|presidio\.gov)\/)/;
const ids = new Set(), RG = {}; (window.RECGOV || []).forEach(r => RG["rg-" + r.rg] = r);
const bad = (s, msg) => fails.push(s.name + " (" + s.id + "): " + msg);

for (const s of rows.filter(s => !/^sys-/.test(s.id))) {   // sys-* are the booking-system default rows, not campgrounds
  if (ids.has(s.id)) bad(s, "duplicate id"); ids.add(s.id);
  let f; try { f = CF.facts(s); } catch (e) { bad(s, "card facts throw " + e.message); continue; }
  // the rows of the card, in order (CLAUDE.md "Display decisions")
  const card = { Park: f.park, "Managed by": f.agency, "Nearest town": f.city, Campsites: f.sites, Season: f.season,
    "Bookable now": f.yn, "Bookable through": f.thru, "Next release": f.nextDate || (f.next && f.next.none) || "",
    "Nights it opens": (f.next && f.next.nights) || "", "Booking opens for next year": f.opensNext || "Not published", "How it books": f.rule };
  for (const [k, v] of Object.entries(card)) {
    const t = String(v == null ? "" : v).trim();
    if (!t && !(k === "Nights it opens" && !f.nextDate)) bad(s, k + " is empty");
    if (INTERNAL.test(t)) bad(s, k + " shows internal wording: " + t);
    (t.match(DATE) || []).forEach(d => { if (!GOOD.test(d)) bad(s, k + " date not MM/DD/YYYY: " + d); });
  }
  if (!["Yes", "No", "No info"].includes(f.yn)) bad(s, "Bookable now is not Yes/No/No info: " + f.yn);
  if (!/^\d+$|^Not published$/.test(f.sites)) bad(s, "Campsites is not a number: " + f.sites);
  // alerts: one clean line each
  (f.alertsSlim || []).forEach(a => {
    if (!a.item) bad(s, "alert with no item");
    if (a.u && (HOME.test(a.u) || recDead(a.u))) bad(s, "alert links to " + a.u);
    if (INTERNAL.test([a.item, a.dates, a.res].join(" "))) bad(s, "alert shows internal wording");
  });
  // links
  if (f.book) {
    if (!BOOK_OK.test(f.book)) bad(s, "Book button goes to a non-official page: " + f.book);
    if (/^https:\/\/www\.recreation\.gov\/?$/.test(f.book)) bad(s, "Book button goes to the Recreation.gov homepage");
    if (recDead(f.book)) bad(s, "Book button goes to a Recreation.gov page that does not open: " + f.book);
  } else if (s.system !== "fcfs") warn.push(s.id + ": no Book button");
  (f.sources || []).forEach(x => {
    if (HOME.test(x.u)) bad(s, "source is a bare homepage: " + x.u);
    if (recDead(x.u)) bad(s, "source is a Recreation.gov page that does not open: " + x.u);
    if (!/^https:\/\//.test(x.u)) bad(s, "source is not https: " + x.u);
  });
  // map location
  const g = GEO[s.id] || (window.CAMP_GEO_EXTRA || {})[s.id];
  if (!g) bad(s, "no map location");
  else if (OUTSIDE_CA_OR(s)) { if (!(g[0] > 17 && g[0] < 72 && g[1] > -180 && g[1] < -64)) bad(s, "map location outside the United States: " + g.slice(0, 2).join(", ")); }
  else if (!(g[0] > 32 && g[0] < 46.5 && g[1] > -125 && g[1] < -113.5)) bad(s, "map location outside California/Oregon: " + g.slice(0, 2).join(", "));
  else { const r = RG[s.id] || RG["rg-" + (window.RECGOV_MATCH || {})[s.id]];
    if (r && r.lat) { const la = +r.lat, ln = +r.lng, km = Math.hypot(la - g[0], (ln - g[1]) * Math.cos(la * Math.PI / 180)) * 111;
      if (km > 8 && !(la < 32.5)) bad(s, "map location is " + Math.round(km) + " km from Recreation.gov's own location (" + la.toFixed(3) + ", " + ln.toFixed(3) + ")"); } }
}

const n = rows.filter(s => !/^sys-/.test(s.id)).length;
if (n < 900) fails.push("Only " + n + " campgrounds loaded (expected 900+)");
if (warn.length) console.log("Notes (not failures):\n  " + warn.slice(0, 10).join("\n  ") + (warn.length > 10 ? "\n  … " + (warn.length - 10) + " more" : ""));
if (fails.length) {
  console.log("FAIL: " + fails.length + " problem(s) on " + n + " campgrounds");
  fails.slice(0, 60).forEach(x => console.log("  - " + x)); if (fails.length > 60) console.log("  … " + (fails.length - 60) + " more");
  process.exit(1);
}
console.log("PASS: " + n + " campground cards complete, clean and linked to official pages");
