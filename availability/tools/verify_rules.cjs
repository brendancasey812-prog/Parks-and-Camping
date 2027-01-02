/* Booking rules, checked against official sources: replaces every "assumed" booking rule it can confirm.
   Writes availability/data/verified.js, which both the Camping table and the Atlas load right after windows.js.
   For each campground whose rule is still assumed (check includes "rule"), in this order of trust:
     1. MANUAL below: facts read by hand from the campground's or park's own official page (quoted).
     2. Recreation.gov's own campground record (www.recreation.gov/api/camps/campgrounds/<id>, public):
        - facility_rules.reservationWindow  -> that window;
        - facility_rules.scanAndPay with no reservation window -> first-come ("Scan & Pay": pay on site, no reservations).
     2b. The campground's own live booking calendar (data/bookable.js, read each morning): when the last released night is
        exactly 6 or 12 months ahead (to the day, as of the reading) the rolling window is confirmed by the calendar itself.
     3. The agency's published rule, quoted from its own page, when Recreation.gov sets no window of its own:
        Forest Service: "Standard campsites can be reserved up to 6 months in advance." / "Group campgrounds can be
        reserved up to 12 months in advance." (fs.usda.gov Inyo camping page; same rule on Recreation.gov).
   Anything still unconfirmed stays assumed and is listed in docs/TRACKER.md for the daily run.
   Usage (repo root): node availability/tools/verify_rules.cjs [YYYY-MM-DD]   (network: www.recreation.gov only) */
const fs = require("fs"), path = require("path"), { execFileSync } = require("child_process");
const ROOT = path.join(__dirname, "..", ".."), OUT = path.join(ROOT, "availability/data/verified.js");
const DAY = process.argv[2] || new Date().toLocaleDateString("en-CA", { timeZone: "America/Los_Angeles" });
const MDY = d => d.slice(5, 7) + "/" + d.slice(8, 10) + "/" + d.slice(0, 4);
global.window = globalThis;
["availability/data/sites.js", "availability/data/roster.js", "availability/data/seasons.js", "availability/data/campgrounds.js",
 "availability/data/federal.js","availability/data/nps-extra.js", "availability/data/oregon.js", "availability/data/windows.js",
 "availability/data/bookable.js"].forEach(f => require(path.join(ROOT, f)));
const Eng = require(path.join(ROOT, "availability/engine.js"));
/* 2b: does the live calendar's last released night match a rolling N-month window as of the morning it was read? */
function calendarMonths(rg) {
  const B = (window.BOOKABLE || {})[rg], day = window.BOOKABLE_CHECKED; if (!B || !B.t || !day || B.st === "closed") return null;
  for (const n of [6, 12]) { const thru = Eng.bookableThrough({ kind: "rolling", months: n, time: "07:00" }, new Date(day + "T20:00:00Z"));
    if (thru && String(thru).slice(0, 10) === B.t) return { n, thru: B.t }; }
  return null;
}

const FS_PAGE = "https://www.fs.usda.gov/r05/inyo/recreation/camping-cabins";
const CHIS = { u: "https://www.nps.gov/chis/planyourvisit/camping.htm", q: "Reservations can be made up to six months in advance on recreation.gov." };
const LAVO = { u: "https://www.nps.gov/lavo/planyourvisit/camping-in-campgrounds.htm" };
/* read by hand from official pages (12/23/2026); each entry quotes the page */
const MANUAL = {
  "nps-lassen-volcanic-national-park-butte-juniper-lake": { system: "fcfs", t: "National Park Service (Lassen): \u201cJuniper Lake and Southwest Walk-in campgrounds are available first-come, first-served and cannot be reserved.\u201d", u: LAVO.u },
  "nps-sequoia-kings-canyon-national-parks-south-fork": { closed: "Closed indefinitely (NPS)", t: "National Park Service (Sequoia & Kings Canyon): \u201cSouth Fork Campground (Closed Indefinitely) South Fork Campground and its access road were heavily and extensively damaged by floods and landslides from winter storms.\u201d", u: "https://www.nps.gov/seki/planyourvisit/campgrounds.htm" },
  "nps-channel-islands-national-park-santa-barbara-island-landing-cove": { rule: { kind: "rolling", months: 6, time: "07:00" }, t: "National Park Service (Channel Islands): \u201c" + CHIS.q + "\u201d", u: CHIS.u },
  "nps-devils-postpile-national-monument-devils-postpile-campground": { closed: "Closed since 2016 (NPS)", t: "National Park Service (Devils Postpile): \u201cThe 20-site campground has been closed since 2016 to address infrastructure repairs, safety needs, and the impacts of intense winters.\u201d", u: "https://www.nps.gov/depo/planyourvisit/camping.htm" },
  ...Object.fromEntries(["yose-ahwahnee", "yose-valley-lodge", "yose-curry-village", "yose-housekeeping-camp"].map(id => [id, { rule: { kind: "days", days: 366 },
    t: "National Park Service (Yosemite lodging): \u201cReservations are available 366 days in advance and are strongly recommended, especially from spring through fall and during holidays.\u201d", u: "https://www.nps.gov/yose/planyourvisit/lodging.htm" }])),
  ...Object.fromEntries([["rg-10382266", "junction-city-campground"], ["rg-10382318", "steel-bridge-campground"]].map(([id, slug]) => [id, { season: "Closed 11/01/2026 – April 2027 (BLM)",
    t: "Bureau of Land Management: \u201cThe campground will close on Wednesday 11/1/2026 and reopen in April, 2027.\u201d", u: "https://www.blm.gov/visit/" + slug }])),
  "rg-15181": { season: "Sep 15 – Apr 15 (BLM seasonal use period)", t: "Bureau of Land Management: \u201cSeasonal Use Period: September 15-April 15\u201d", u: "https://www.blm.gov/visit/wileys-well-campground" },
  "rg-261700": { rule: { kind: "rolling", months: 6, time: "07:00" }, t: "National Park Service (Channel Islands): \u201c" + CHIS.q + "\u201d", u: CHIS.u }
};

/* campsite counts read by hand from the official page (12/23/2026), with the sentence they come from */
const SITES_MANUAL = {
  "rg-15083": [25, "BLM: \u201cCottonwood Campground is a year-round facility with 25 developed campsites.\u201d", "https://www.blm.gov/visit/cottonwood-campground"],
  "rg-14792": [13, "BLM: \u201cThe campground contains 13 sites, picnic tables, fire rings, and primitive pit toilets.\u201d", "https://www.blm.gov/visit/long-valley-campground"],
  "rg-14804": [12, "BLM: \u201cThe campground has 12 campsites, 3 with elevated tent pads.\u201d", "https://www.blm.gov/visit/kcl-campground"],
  "rg-262791": [8, "BLM: \u201c\u2026connect the campground\u2019s 8 campsites.\u201d", "https://www.blm.gov/visit/nadelos-campground"],
  "rg-15172": [22, "BLM: \u201cOwl Canyon Campground is a first-come first-served campground with 22 campsites (no hookups).\u201d", "https://www.blm.gov/visit/rainbow-basin-natural-area"],
  "rg-14770": [8, "BLM: \u201cThe campground has 8 campsites, 7 of them single sites and 1 a group site.\u201d", "https://www.blm.gov/visit/pit-river-campground"],
  "rg-262793": [13, "BLM: \u201cA packed-gravel road connects the campground\u2019s 13 individual campsites\u2026\u201d", "https://www.blm.gov/visit/wailaki-campground"],
  "rg-262792": [9, "BLM: \u201cThe campground has 4 tent sites and 5 trailer sites.\u201d", "https://www.blm.gov/visit/tolkan-campground"],
  "rg-14791": [36, "BLM: \u201cThe campground contains 36 sites and is nestled among beautiful pinyon pines, grey pines, and oaks along Chimney Creek at 5,700 feet in elevation.\u201d", "https://www.blm.gov/visit/chimney-creek-campground"],
  "rg-262790": [23, "BLM: \u201cOf the 23 campsites, which can be used either for tent or trailer camping, campsites 21 and 22 are designated as accessible.\u201d", "https://www.blm.gov/visit/mattole-campground"],
  "rg-274437": [13, "BLM: \u201cSawtooth has 13 campsites\u2026\u201d", "https://www.blm.gov/visit/sawtooth-canyon-campground"],
  "rg-15072": [8, "BLM: \u201cCamp on the edge of the Trinity River in one of 8 primitive camping sites, suitable for tent camping or small trailers.\u201d", "https://www.blm.gov/visit/steiner-flat-primitive-campground"],
  "sp-hearst-san-simeon-state-park-washburn-san-simeon-creek--san-simeon-creek": [134, "California State Parks: \u201cThe San Simeon Creek Campground offers 134 campsites for tent camping or recreational vehicles.\u201d", "https://www.parks.ca.gov/?page_id=590"]
};
const curl = url => { try { return execFileSync("curl", ["-s", "-L", "-m", "40", "-A", "Mozilla/5.0", url], { encoding: "utf8", maxBuffer: 1 << 26, stdio: ["ignore", "pipe", "ignore"] }); } catch (e) { return ""; } };
const S = window.SITES, M = window.RECGOV_MATCH || {};
const todo = S.filter(s => (s.check || []).includes("rule") || /window not confirmed|assumed/i.test(s.notes || ""));
const out = {}, left = [];
for (const s of todo) {
  if (MANUAL[s.id]) { out[s.id] = MANUAL[s.id]; if (!MANUAL[s.id].season) continue; }
  const rg = String(s.rg || M[s.id] || "").replace(/^rg-/, "");
  if (s.system === "rc" && s.rule.kind === "rolling" && s.rule.months === 6) {
    out[s.id] = { rule: s.rule, t: "California State Parks: \u201cMany campgrounds fill up fast, so be sure to make your reservation up to six months in advance.\u201d (ReserveCalifornia opens each new date at 8:00 AM)", u: "https://www.parks.ca.gov/?page_id=737" };
    continue;
  }
  if (out[s.id] && out[s.id].season) { left.push(s.id + " (" + s.agency + "): season recorded; booking window not published"); continue; }
  if (s.system !== "rec" || !rg) { left.push(s.id + ": not on Recreation.gov (" + s.system + ")"); continue; }
  let c = null; try { c = JSON.parse(curl("https://www.recreation.gov/api/camps/campgrounds/" + rg)).campground; } catch (e) {}
  /* a record that didn't load (timeout, rate limit) still gets the calendar check and the agency's published rule */
  const fr = (c && c.facility_rules) || {}, w = fr.reservationWindow, url = "https://www.recreation.gov/camping/campgrounds/" + rg;
  if (w && w.value > 0 && /^(months?|days?)$/i.test(w.units || "")) {
    const months = /^month/i.test(w.units), n = +w.value;
    out[s.id] = { rule: months ? { kind: "rolling", months: n, time: "07:00" } : { kind: "days", days: n, time: "07:00" },
      t: "Recreation.gov campground rules: reservation window " + n + " " + w.units.toLowerCase() + " (read " + MDY(DAY) + ")", u: url };
  } else if (fr.scanAndPay && !w) {
    out[s.id] = { system: "fcfs", t: "Recreation.gov: \u201cScan & Pay\u201d only (pay on site with the Recreation.gov app; no reservations) (read " + MDY(DAY) + ")", u: url };
  } else if (calendarMonths(rg)) {
    const m = calendarMonths(rg);
    out[s.id] = { rule: { kind: "rolling", months: m.n, time: "07:00" },
      t: "Recreation.gov booking calendar: released through " + MDY(m.thru) + ", exactly " + m.n + " months ahead (read " + MDY(window.BOOKABLE_CHECKED) + ")", u: url };
  } else if (s.agency === "USFS") {
    const group = /\bgroup\b/i.test(s.name + " " + ((c && c.facility_name) || "")) || !!fr.groupReservationWindow;
    out[s.id] = { rule: { kind: "rolling", months: group ? 12 : 6, time: "07:00" },
      t: "Forest Service: \u201c" + (group ? "Group campgrounds can be reserved up to 12 months in advance." : "Standard campsites can be reserved up to 6 months in advance.") + "\u201d" + (c ? " (Recreation.gov sets no other window for this campground)" : "") + "", u: FS_PAGE };
  } else if (!c) left.push(s.id + ": Recreation.gov record did not load");
  else left.push(s.id + " (" + s.agency + "): Recreation.gov sets no window and the agency publishes none; confirm from the park's page or the booking calendar");
}
for (const [id, v] of Object.entries(MANUAL)) if (!out[id] && S.some(s => s.id === id)) out[id] = v;
/* keep earlier confirmations: a campground whose rule the day's data now supplies (calendar-measured windows,
   release rules) is no longer "unconfirmed", but its confirmed rule and quoted source stay in this file */
const before = (() => { try { const w = {}; new Function("window", fs.readFileSync(OUT, "utf8").replace(/\(function \(\) \{[\s\S]*$/, ""))(w); return w.VERIFIED || {}; } catch (e) { return {}; } })();
const todoIds = new Set(todo.map(s => s.id)), onSite = new Set(S.map(s => s.id));
let kept = 0;
for (const [id, v] of Object.entries(before)) {
  if (!onSite.has(id) || out[id] || todoIds.has(id)) continue;
  out[id] = v; kept++;
}
/* campsite counts: campgrounds with none get the number of campsites in their Recreation.gov campsite records */
const SE0 = window.SEASONS || {};
let counted = 0;
for (const s of S) {
  if (s.status === "closed" || /^sys-/.test(s.id)) continue;
  const have = s.sites != null || (SE0[s.id] && SE0[s.id].sites != null);
  const rg = String(s.rg || M[s.id] || (/^rg-\d+$/.test(s.id) ? s.id : "")).replace(/^rg-/, "");
  if (have || !rg) continue;
  let d = null; try { d = JSON.parse(curl("https://www.recreation.gov/api/search/campsites?fq=asset_id%3A" + rg + "&size=500")); } catch (e) {}
  const n = d && (d.total || (d.campsites || []).length);
  if (n > 0) { out[s.id] = Object.assign(out[s.id] || {}, { sites: n, sitesSrc: { t: "Recreation.gov campsite list: " + n + " campsites (read " + MDY(DAY) + ")", u: "https://www.recreation.gov/camping/campgrounds/" + rg } }); counted++; }
}
for (const [id, v] of Object.entries(before)) if (v.sites && onSite.has(id) && !(out[id] && out[id].sites))
  out[id] = Object.assign(out[id] || {}, { sites: v.sites, sitesSrc: v.sitesSrc, ...(v.sitesOverride ? { sitesOverride: true } : {}) });
for (const [id, [n, t, u]] of Object.entries(SITES_MANUAL)) out[id] = Object.assign(out[id] || {}, { sites: n, sitesOverride: true, sitesSrc: { t, u } });
console.log("campsite counts filled from Recreation.gov: " + counted + "; read by hand: " + Object.keys(SITES_MANUAL).length);
const js = `/* Booking rules confirmed from official sources (built ${DAY} by availability/tools/verify_rules.cjs; edit MANUAL there,
   not this file). Loaded right after windows.js by the Camping table and the Atlas. */
window.VERIFIED_CHECKED = "${DAY}";
window.VERIFIED = ${JSON.stringify(out, null, 0).replace(/\},"/g, '},\n"')};
(function () {
  const V = window.VERIFIED;
  (window.SITES || []).forEach(s => {
    const v = V[s.id]; if (!v) return;
    if (v.sites) { s.sites = v.sites; const SE = window.SEASONS || (window.SEASONS = {}); SE[s.id] = Object.assign({}, SE[s.id] || {});
      if (SE[s.id].sites == null || v.sitesOverride) { SE[s.id].sites = v.sites; SE[s.id].sitesNote = ""; }
      s.sources = (s.sources || []).concat([v.sitesSrc]); if (!v.t) return; }
    if (v.closed) { s.status = "closed"; s.rule = { kind: "none" }; const SE = window.SEASONS || (window.SEASONS = {});
      SE[s.id] = Object.assign({}, SE[s.id] || {}, { openDates: v.closed, src: [{ t: v.t, u: v.u }] }); }
    if (v.system === "fcfs") { s.system = "fcfs"; s.rule = { kind: "none" }; s.walkup = "only"; }
    if (v.rule) s.rule = v.rule;
    if (v.season) { const SE = window.SEASONS || (window.SEASONS = {}); SE[s.id] = Object.assign({}, SE[s.id] || {}, { openDates: v.season, src: [{ t: v.t, u: v.u }].concat((SE[s.id] || {}).src || []) }); }
    if (v.rule || v.system || v.closed) s.check = (s.check || []).filter(c => c !== "rule");
    if (/window not confirmed|assumed/i.test(s.notes || "")) s.notes = "";
    s.sources = [{ t: v.t, u: v.u }].concat((s.sources || []).filter(x => x.u !== v.u));
  });
})();
`;
/* safety: never replace the file with one that has far fewer confirmed entries (a partial or mis-loaded run) */
const confirmed = o => Object.values(o).filter(v => v.rule || v.system || v.closed).length;
console.log("loaded " + S.length + " campgrounds; " + todo.length + " with an unconfirmed rule; kept " + kept + " earlier confirmations; confirmed now " + confirmed(out) + " (file had " + confirmed(before) + ")");
if (confirmed(out) < 0.8 * confirmed(before) && !process.env.VERIFY_FORCE) {
  console.error("NOT WRITTEN: this run confirmed " + confirmed(out) + " rules, the current file has " + confirmed(before) +
    ". Check the data files loaded above (run from the repo's own checkout, after the day's data files are in place). VERIFY_FORCE=1 overrides.");
  process.exit(2);
}
fs.writeFileSync(OUT, js);
console.log(`verified: ${todo.length} assumed rules checked, ${Object.values(out).filter(v => v.rule || v.system || v.closed).length} confirmed from official sources, ${left.length} left` + (left.length ? "\n" + left.map(x => "  - " + x).join("\n") : ""));
