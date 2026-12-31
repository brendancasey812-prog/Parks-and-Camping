#!/usr/bin/env node
/* Forest Service seasons and campsite counts from the Forest Service's own open data (EDW "Recreation Opportunities",
   apps.fs.usda.gov), for Forest Service campgrounds that have none on the site. www.fs.usda.gov pages refuse
   automated reads; this is the same agency's published data behind those pages.
     node availability/tools/build_fs_open.cjs [YYYY-MM-DD]    (repo root; writes availability/data/fs-open.js)
   A campground matches a record with the same name (one contains the other, ignoring "Campground" etc.) within 5 km.
   Season: open_season_start/end, else a season stated in the record's hours or description. Campsites: "N campsites"
   in the description. Values fill only what the site lacks; each keeps the record's own words and its fs.usda.gov page. */
const fs = require("fs"), path = require("path"), { execFileSync } = require("child_process");
const ROOT = path.join(__dirname, "..", ".."), OUT = path.join(ROOT, "availability/data/fs-open.js");
const DAY = process.argv[2] || new Date().toLocaleDateString("en-CA", { timeZone: "America/Los_Angeles" });
const MDY = d => d.slice(5, 7) + "/" + d.slice(8, 10) + "/" + d.slice(0, 4);
global.window = globalThis;
["availability/data/sites.js", "availability/data/roster.js", "availability/data/seasons.js", "availability/data/campgrounds.js",
 "availability/data/federal.js", "availability/data/nps-extra.js", "availability/data/oregon.js", "availability/data/windows.js",
 "availability/data/verified.js", "availability/data/camp-geo.js", "availability/data/observed.js"].forEach(f => require(path.join(ROOT, f)));

const API = "https://apps.fs.usda.gov/arcx/rest/services/EDW/EDW_RecreationOpportunities_01/MapServer/0/query";
const get = url => JSON.parse(execFileSync("curl", ["-s", "-m", "120", "-A", "parks-and-camping data check", url], { encoding: "utf8", maxBuffer: 1 << 28 }));
const rows = [];
for (let off = 0; ; ) {
  const q = new URLSearchParams({ where: "markeractivity LIKE '%Camp%' OR markeractivitygroup LIKE '%Camp%'", returnGeometry: "false", f: "json",
    outFields: "recareaname,recareaurl,open_season_start,open_season_end,forestname,recareadescription,operational_hours,latitude,longitude",
    resultOffset: off, resultRecordCount: 2000 });
  const d = get(API + "?" + q), f = (d.features || []).map(x => x.attributes);
  rows.push(...f); off += f.length;
  if (f.length < 2000) break;
}
if (rows.length < 4000) { console.error("Forest Service data returned only " + rows.length + " records; nothing written"); process.exit(2); }

const text = h => String(h || "").replace(/<[^>]+>/g, " ").replace(/&nbsp;|\u00a0/g, " ").replace(/&amp;/g, "&").replace(/&#39;|&rsquo;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, " ").trim();
const N = s => text(s).toLowerCase().replace(/\b(campground|campgrounds|cg|camp|recreation area|group sites?|group area|horse camp|area|the)\b/g, " ").replace(/[^a-z0-9]+/g, " ").trim();
const km = (a, b, c, d) => { const x = (d - b) * Math.PI / 180 * Math.cos((a + c) / 2 * Math.PI / 180), y = (c - a) * Math.PI / 180; return 6371 * Math.hypot(x, y); };
const MON = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"], Mon = m => MON[m][0].toUpperCase() + MON[m].slice(1);
/* "May 1", "October 31", "3/31", "05/15/2025", "May" -> [month, day|null] */
function md(s) {
  s = String(s || "").trim().toLowerCase(); let m;
  if ((m = s.match(/^(\d{1,2})\/(\d{1,2})(?:\/\d{2,4})?$/))) return +m[1] >= 1 && +m[1] <= 12 ? [+m[1] - 1, +m[2]] : null;
  if ((m = s.match(/^([a-z]{3})[a-z]*\.?\s*(\d{1,2})?(?:st|nd|rd|th)?$/)) && MON.includes(m[1])) return [MON.indexOf(m[1]), m[2] ? +m[2] : null];
  return null;
}
const fmt = ([m, d]) => Mon(m) + (d ? " " + d : "");
function seasonOf(e) {
  const a = md(e.open_season_start), b = md(e.open_season_end);
  if (a && b) {
    const t = "Open season: " + text(e.open_season_start) + " – " + text(e.open_season_end);
    if (a[0] === 0 && (a[1] || 1) === 1 && b[0] === 11 && (b[1] || 31) === 31) return { season: "Year-round", q: t };
    return { season: fmt(a) + " – " + fmt(b), q: t };
  }
  const all = text(e.operational_hours) + " | " + text(e.recareadescription);
  let m = all.match(/[^.|]*\b(?:open|season|operating)\b[^.|]{0,25}\b(?:all year|year[- ]round)\b[^.|]*/i);
  if (m && !/\b(closed|except|not open|no services|day use only|road|trail|creek|river|water|loop|portion|part of|some sites)\b/i.test(m[0])) return { season: "Year-round", q: m[0].trim() };
  m = all.match(/[^.|]*\bopen\b[^.|]*?\b((?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?(?: \d{1,2})?)\s*(?:-|–|to|through|thru)\s*((?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?(?: \d{1,2})?)[^.|]*/i);
  if (m) { const x = md(m[1]), y = md(m[2]); if (x && y) return { season: fmt(x) + " – " + fmt(y), q: m[0].trim() }; }
  return null;
}
function sitesOf(e) {
  /* one clear statement of the total ("has 25 campsites", "25 sites"): no ranges, no second count in the sentence */
  for (const m of text(e.recareadescription).matchAll(/[^.]*?\b(\d{1,3})\s+(?:(?:designated|individual|developed|single|family|camp)\s+){0,2}(?:campsites|camp sites|sites)\b[^.]*/gi)) {
    const q = m[0].trim(), n = +m[1], at = q.indexOf(m[1]);
    if (!(n > 0 && n < 600)) continue;
    if (/\d\s*(?:-|–|to|through)\s*\d/.test(q) || (q.match(/\b\d{1,3}\s+(?:[\w-]+\s){0,3}?(?:campsites|sites|units|spaces)\b/gi) || []).length > 1) continue;
    if (/\b(day[- ]use|picnic|parking|group|tent pads?|walk[- ]in|rv|trailer|electric|hook[- ]?ups?|accessible)\b/i.test(q.slice(Math.max(0, at - 30), at + m[1].length + 25))) continue;
    if (at > 0 && !/\b(has|have|had|features?|offers?|with|contains?|hosting|provides?|includes?|of|are|consists of)\s+(?:a total of\s+|approximately\s+|about\s+)?$/i.test(q.slice(0, at))) continue;
    return { sites: n, q };
  }
  return null;
}

const recs = rows.filter(r => r.latitude !== "" && r.latitude != null).map(r => Object.assign(r, { lat: +r.latitude, lng: +r.longitude, n: N(r.recareaname) }));
const GEO = window.CAMP_GEO || {}, SE = window.SEASONS || {}, OB = window.OBSERVED || {};
const out = {}; let seen = 0, matched = 0;
for (const s of window.SITES) {
  if (s.agency !== "USFS" || s.status === "closed" || /^sys-/.test(s.id)) continue;
  const r = SE[s.id] || {}, needSeason = !r.openDates && !OB[s.id], needSites = s.sites == null && r.sites == null;
  if (!needSeason && !needSites) continue;
  seen++;
  const g = GEO[s.id], lat = g ? g[0] : +s.lat, lng = g ? g[1] : +s.lng, n = N(s.name); if (!isFinite(lat) || !n) continue;
  let best = null;
  for (const e of recs) {
    if (!e.n || !(e.n === n || e.n.includes(n) || n.includes(e.n))) continue;
    const d = km(lat, lng, e.lat, e.lng); if (d <= 5 && (!best || d < best[0])) best = [d, e];
  }
  if (!best) continue;
  matched++;
  const e = best[1], name = text(e.recareaname), forest = text(e.forestname), u = String(e.recareaurl || "").replace(/^http:/, "https:");
  if (!/^https:\/\/www\.fs\.usda\.gov\//.test(u)) continue;
  const v = {}, se = needSeason && seasonOf(e), si = needSites && sitesOf(e);
  if (se) Object.assign(v, { season: se.season, t: "Forest Service: " + name + " (" + forest + "): \u201c" + se.q + "\u201d (Forest Service recreation data, read " + MDY(DAY) + ")" });
  if (si) Object.assign(v, { sites: si.sites, st: "Forest Service: " + name + ": \u201c" + si.q + "\u201d (Forest Service recreation data, read " + MDY(DAY) + ")" });
  if (se || si) out[s.id] = Object.assign(v, { u });
}
const nS = Object.values(out).filter(v => v.season).length, nN = Object.values(out).filter(v => v.sites).length;
fs.writeFileSync(OUT, `/* Forest Service seasons and campsite counts from the Forest Service's own recreation data (built ${DAY} by
   availability/tools/build_fs_open.cjs; do not edit by hand). Fills only campgrounds that have no season or count;
   each value quotes the Forest Service record and links its fs.usda.gov page. Loaded right after verified.js. */
window.FS_OPEN_CHECKED = "${DAY}";
window.FS_OPEN = ${JSON.stringify(out).replace(/\},"/g, '},\n"')};
(function () {
  const F = window.FS_OPEN, SE = window.SEASONS || (window.SEASONS = {});
  (window.SITES || []).forEach(s => {
    const v = F[s.id]; if (!v) return;
    const r = SE[s.id] = Object.assign({}, SE[s.id] || {});
    if (v.season && !r.openDates) { r.openDates = v.season; r.src = [{ t: v.t, u: v.u }].concat(r.src || []); }
    if (v.sites && s.sites == null && r.sites == null) { r.sites = v.sites; r.sitesNote = ""; s.sources = (s.sources || []).concat([{ t: v.st, u: v.u }]); }
  });
})();
`);
console.log("Forest Service records: " + rows.length + "; campgrounds needing a season or count: " + seen + "; matched: " + matched +
  "; filled seasons: " + nS + ", campsite counts: " + nN);
