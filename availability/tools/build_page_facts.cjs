#!/usr/bin/env node
/* Seasons and campsite counts read from each campground's own official page (blm.gov, nps.gov), for campgrounds that
   have none on the site.
     node availability/tools/build_page_facts.cjs [YYYY-MM-DD]    (repo root; writes availability/data/page-facts.js)
   Pages: availability/tools/sources/page-facts-urls.json ({campground id: official page}). Only blm.gov and nps.gov.
   Strict reading: a season only from a sentence that says the campground is open / its season with a month range, or
   "open year-round"; a campsite count only from one clear total ("TOTAL SITES: 12", "has 25 campsites", "Campsites: 6
   ... sites"), never a range or one of several counts. Fills gaps only; each value quotes the page and links it. */
const fs = require("fs"), path = require("path"), { execFileSync } = require("child_process");
const ROOT = path.join(__dirname, "..", ".."), OUT = path.join(ROOT, "availability/data/page-facts.js");
const SRC = path.join(ROOT, "availability/tools/sources/page-facts-urls.json");
const DAY = process.argv[2] || new Date().toLocaleDateString("en-CA", { timeZone: "America/Los_Angeles" });
const MDY = d => d.slice(5, 7) + "/" + d.slice(8, 10) + "/" + d.slice(0, 4);
global.window = globalThis;
["availability/data/sites.js", "availability/data/roster.js", "availability/data/seasons.js", "availability/data/campgrounds.js",
 "availability/data/federal.js", "availability/data/nps-extra.js", "availability/data/oregon.js", "availability/data/windows.js",
 "availability/data/verified.js", "availability/data/fs-open.js", "availability/data/observed.js"].forEach(f => require(path.join(ROOT, f)));

const URLS = JSON.parse(fs.readFileSync(SRC, "utf8"));
const get = u => { try { return execFileSync("curl", ["-s", "-L", "-m", "40", "-A", "parks-and-camping data check", u], { encoding: "utf8", maxBuffer: 1 << 26, stdio: ["ignore", "pipe", "ignore"] }); } catch (e) { return ""; } };
/* the page's own content: drop scripts, menus, header and footer; keep line breaks between blocks */
function pageText(h) {
  h = h.replace(/<(script|style|noscript|nav|header|footer)\b[\s\S]*?<\/\1>/gi, " ");
  const t = h.replace(/<(br|p|div|li|h\d|tr|dt|dd|section)\b[^>]*>/gi, "\n").replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;|\u00a0/g, " ").replace(/&amp;/g, "&").replace(/&#0?39;|&rsquo;|&#x27;/g, "'").replace(/&quot;|&ldquo;|&rdquo;/g, '"').replace(/&ndash;|&#8211;/g, "–")
    .split("\n").map(l => l.replace(/\s+/g, " ").trim()).filter(Boolean).join("\n");
  return t;
}
const MON = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"], Mon = m => MON[m][0].toUpperCase() + MON[m].slice(1);
const M = "(?:(early|mid|late)[- ])?((?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\\.?)(?:\\s+(\\d{1,2})(?:st|nd|rd|th)?)?";
const part = (q, m, d) => (q ? q[0].toUpperCase() + q.slice(1).toLowerCase() + (q.toLowerCase() === "mid" ? "-" : " ") + Mon(MON.indexOf(m.slice(0, 3).toLowerCase())).replace(/^./, c => q.toLowerCase() === "mid" ? c.toLowerCase() : c)
  : Mon(MON.indexOf(m.slice(0, 3).toLowerCase())) + (d ? " " + +d : ""));
const sentences = t => t.split(/\n|(?<=[.!?])\s+/).map(s => s.trim()).filter(Boolean);
const NOT_CAMP = /\b(road|roads|trail|trails|river|creek|water|visitor center|office|store|boat ramp|loop [a-z0-9]|portion|part of|some sites|except|day[- ]use|picnic|lodge|gate)\b/i;
function seasonOf(t) {
  for (const s of sentences(t)) {
    if (s.length > 300 || NOT_CAMP.test(s) || /\b(closed for|not open|until further notice|temporarily)\b/i.test(s)) continue;
    if (/\b(?:open|season|operat\w*)\b[^.]{0,30}\b(?:all year|year[- ]round)\b|^year[- ]round$/i.test(s)) return { season: "Year-round", q: s };
    const m = s.match(new RegExp("\\b(?:open|season|seasons|operat\\w*|use period)\\b[^.]{0,40}?\\b" + M + "\\s*(?:-|–|to|through|thru|until)\\s*" + M, "i"));
    if (m) return { season: part(m[1], m[2], m[3]) + " – " + part(m[4], m[5], m[6]), q: s };
  }
  return null;
}
function sitesOf(t) {
  let m = t.match(/TOTAL SITES:\s*(\d{1,3})\b/i);
  if (m && +m[1] > 0) return { sites: +m[1], q: m[0] };
  for (const s of sentences(t)) {
    if (s.length > 300 || /\d\s*(?:-|–|to|through)\s*\d/.test(s) || /\baccommodat/i.test(s)) continue;
    const all = s.match(/\b\d{1,3}\s+(?:[\w-]+\s){0,3}?(?:campsites|camp sites|sites|units|spaces)\b/gi) || [];
    if (all.length !== 1) continue;
    m = s.match(/^(?:campsites:\s*)?(?:.*?\b(?:has|have|features?|offers?|with|contains?|provides?|includes?|consists of|are)\s+(?:a total of\s+|approximately\s+|about\s+)?)?(\d{1,3})\s+(?:(?:designated|individual|developed|semi-developed|primitive|single|family|camp)\s+){0,2}(?:campsites|camp sites|sites)\b/i);
    if (!m) continue;
    const n = +m[1], at = s.indexOf(m[1], m.index);
    if (!(n > 0 && n < 600) || /\b(day[- ]use|picnic|parking|group|tent pads?|walk[- ]in|rv|trailer|electric|hook[- ]?ups?|accessible)\b/i.test(s.slice(Math.max(0, at - 30), at + m[1].length + 25))) continue;
    return { sites: n, q: s };
  }
  return null;
}

const SE = window.SEASONS || {}, OB = window.OBSERVED || {}, byId = new Map(window.SITES.map(s => [s.id, s]));
const out = {}; let read = 0;
for (const [id, u] of Object.entries(URLS)) {
  const s = byId.get(id); if (!s || s.status === "closed" || !/^https:\/\/www\.(blm|nps)\.gov\//.test(u)) continue;
  const r = SE[s.id] || {}, needSeason = !r.openDates && !OB[s.id], needSites = s.sites == null && r.sites == null;
  if (!needSeason && !needSites) continue;
  const h = get(u); if (!h || /Page Not Found|404 - File or directory/i.test(h.slice(0, 5000))) continue;
  read++;
  const t = pageText(h), who = /blm\.gov/.test(u) ? "BLM" : "National Park Service", title = (h.match(/<title>([^<|]*)/i) || [, s.name])[1].trim();
  const v = {}, se = needSeason && seasonOf(t), si = needSites && sitesOf(t);
  if (se) Object.assign(v, { season: se.season, t: who + ": " + title + ": \u201c" + se.q + "\u201d (read " + MDY(DAY) + ")" });
  if (si) Object.assign(v, { sites: si.sites, st: who + ": " + title + ": \u201c" + si.q + "\u201d (read " + MDY(DAY) + ")" });
  if (se || si) out[id] = Object.assign(v, { u });
}
const nS = Object.values(out).filter(v => v.season).length, nN = Object.values(out).filter(v => v.sites).length;
fs.writeFileSync(OUT, `/* Seasons and campsite counts from each campground's own blm.gov or nps.gov page (built ${DAY} by
   availability/tools/build_page_facts.cjs from tools/sources/page-facts-urls.json; do not edit by hand). Fills only
   campgrounds that have no season or count; each value quotes the page. Loaded right after fs-open.js. */
window.PAGE_FACTS_CHECKED = "${DAY}";
window.PAGE_FACTS = ${JSON.stringify(out).replace(/\},"/g, '},\n"')};
(function () {
  const F = window.PAGE_FACTS, SE = window.SEASONS || (window.SEASONS = {});
  (window.SITES || []).forEach(s => {
    const v = F[s.id]; if (!v) return;
    const r = SE[s.id] = Object.assign({}, SE[s.id] || {});
    if (v.season && !r.openDates) { r.openDates = v.season; r.src = [{ t: v.t, u: v.u }].concat(r.src || []); }
    if (v.sites && s.sites == null && r.sites == null) { r.sites = v.sites; r.sitesNote = ""; s.sources = (s.sources || []).concat([{ t: v.st, u: v.u }]); }
  });
})();
`);
console.log("pages read: " + read + " of " + Object.keys(URLS).length + "; filled seasons: " + nS + ", campsite counts: " + nN);
