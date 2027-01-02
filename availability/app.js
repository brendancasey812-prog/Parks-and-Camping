(function () {
const E = window.Engine, SYSTEMS = window.SYSTEMS;
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const store = { get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const MON3 = MONTHS.map(m => m.slice(0, 3));
const slug = s => String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const pad = n => String(n).padStart(2, "0");

// ---------- dates and formatting ----------
// date formatters are slow to create, so each one is made once and reused (a table redraw formats thousands of dates)
const DTFC = new Map(), DTF = (loc, o) => { const k = loc + JSON.stringify(o); let f = DTFC.get(k); if (!f) { f = new Intl.DateTimeFormat(loc || undefined, o); DTFC.set(k, f); } return f; };
const ptParts = d => { const p = {}; DTF("en-US", { timeZone: E.TZ, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(d).forEach(x => p[x.type] = +x.value); return p; };
const addDaysISO = (iso, n) => { const t = new Date(iso + "T12:00:00Z"); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };
let tdC = { t: 0, v: "" };   // today's date in Pacific time, worked out at most once a second
const todayPT = () => { const n = Date.now(); if (n - tdC.t < 1000) return tdC.v; const p = ptParts(new Date(n)); tdC = { t: n, v: E.iso(p.year, p.month, p.day) }; return tdC.v; };
const saved = store.get("cc-state", {});
const st = Object.assign({ year: 0, tz: "pt", q: "", kind: "", sys: "", region: "", avail: "", season: "", month: "", peak: "", walk: "", conf: "", saved: "", unk: true, sort: "name", dir: 1, des: "", csort: "name", cdir: 1, cq: "", cmode: "all", cf: {}, ccf: { park: "", f: {} } }, saved);
delete st.target;
Object.keys(st.cf || {}).forEach(k => { if (!["name", "camp", "done", "des", "city", "region", "first", "book", "stay", "thru", "ndate", "ntime", "last", "rule", "sys", "sites", "notes", "upd"].includes(k)) delete st.cf[k]; });   // filters on columns no longer shown   // no trip date any more: the Year picker sets which season the opening columns are for
const persist = () => store.set("cc-state", st);
function fmtAt(date, withTime = true) {
  const o = { weekday: "short", month: "2-digit", day: "2-digit", year: "numeric" };
  if (withTime) { o.hour = "numeric"; o.minute = "2-digit"; o.timeZoneName = "short"; }
  if (st.tz === "pt") o.timeZone = E.TZ;
  return DTF("en-US", o).format(date);
}
const tzOpt = o => (st.tz === "pt" ? Object.assign(o, { timeZone: E.TZ }) : o);
const fmtWd = d => DTF("", tzOpt({ weekday: "short" })).format(d);
const fmtDOnly = d => DTF("en-US", tzOpt({ month: "2-digit", day: "2-digit", year: "numeric" })).format(d);   // MM/DD/YYYY
const isoMdy = iso => { const [y, m, d] = iso.split("-"); return m + "/" + d + "/" + y; };
const fmtDay = d => DTF("en-US", tzOpt({ weekday: "short", month: "2-digit", day: "2-digit", year: "numeric" })).format(d);
const fmtTime = d => DTF("en-US", tzOpt({ hour: "numeric", minute: "2-digit", timeZoneName: "short" })).format(d);   // 5:00 AM PST
const timeKey = d => DTF("en-GB", tzOpt({ hour: "2-digit", minute: "2-digit", hourCycle: "h23" })).format(d);
const dateOf = iso => { const p = E.parseISO(iso); return new Date(p.y, p.m - 1, p.d, 12); };
const fmtShort = iso => isoMdy(iso);
const fmtDate = iso => dateOf(iso).toLocaleDateString("en-US", { weekday: "short", month: "2-digit", day: "2-digit", year: "numeric" });
function countdown(at) {
  const ms = at - new Date(); if (ms <= 0) return "now";
  const s = Math.floor(ms / 1000), d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60);
  if (d >= 60) return "in " + Math.round(d / 30.4) + " months";
  if (d >= 1) return "in " + d + " day" + (d > 1 ? "s" : "") + (d < 10 ? " " + h + " h" : "");
  if (h >= 1) return "in " + h + " h " + m + " min";
  return "in " + m + " min " + (s % 60) + " s";
}
function undoToast(m, canUndo) { toast(m); if (!canUndo) return; const t = $("#toast"); t.insertAdjacentHTML("beforeend", ' <button type="button" class="tbtn">Undo</button>'); t.querySelector(".tbtn").onclick = undoEdit; clearTimeout(toast.t); toast.t = setTimeout(() => t.hidden = true, 6000); }
function toast(m) { const t = $("#toast"); t.textContent = m; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => t.hidden = true, 3500); }
function download(name, text, type) { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click(); }
function ics(title, at, desc, url) {
  const z = d => d.toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z", end = new Date(at.getTime() + 30 * 60000);
  const e = s => String(s || "").replace(/,/g, "\\,").replace(/;/g, "\\;").replace(/\n/g, "\\n");
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//California camping//Release dates//EN", "BEGIN:VEVENT", "UID:" + Math.random().toString(36).slice(2) + "@camping-release", "DTSTAMP:" + z(new Date()), "DTSTART:" + z(at), "DTEND:" + z(end),
    "SUMMARY:" + e(title), "DESCRIPTION:" + e(desc), url ? "URL:" + url : "", "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:" + e(title), "TRIGGER:-PT15M", "END:VALARM", "END:VEVENT", "END:VCALENDAR"].filter(Boolean).join("\r\n");
}

// ---------- data: base rows, local edits, parks ----------
// researched season dates, peak season and site counts (data/seasons.js) ride on each row; peak months fill in where the row had none
function monthsFrom(t) {            // "May 15 – Sep 15" -> [5..9]; "Oct – Apr" wraps; "Mar – May, Oct" -> [3,4,5,10]
  const out = new Set();
  String(t || "").split(/[,;]/).forEach(part => {
    const ms = [...part.toLowerCase().matchAll(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/g)].map(m => MON3.map(x => x.toLowerCase()).indexOf(m[1]) + 1);
    if (ms.length >= 2) { let a = ms[0]; const b = ms[ms.length - 1]; for (let i = 0; i < 12; i++) { out.add(a); if (a === b) break; a = a === 12 ? 1 : a + 1; } } else if (ms.length === 1) out.add(ms[0]);
  });
  return out.size ? [...out].sort((a, b) => a - b) : null;
}
const SEAS = window.SEASONS || {};
const BASE = window.SITES.map(s => {
  const x = Object.assign({}, s, { updated: s.updated || window.DATA_CHECKED, openDates: "", peakDates: "", sites: null, sitesNote: "", seasonSrc: [] }), r = SEAS[s.id];
  if (r) {
    Object.assign(x, { openDates: r.openDates || "", peakDates: r.peakDates || "", sites: r.sites ?? null, sitesNote: r.sitesNote || "", seasonSrc: r.src || [], years: r.years || null });
    if (!x.peak && /\b[A-Z][a-z]{2}\b/.test(r.peakDates || "")) x.peak = monthsFrom(r.peakDates);
    if (!x.open && /^year-round/i.test(r.openDates || "")) x.open = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
    if (x.conf === "assumed" && (r.sites != null || r.openDates)) x.conf = "check";
    if (!x.open && s.rg && /^(?:Early |Mid-|Late )?[A-Z][a-z]{2}\b[^,]*–/.test(r.openDates || "")) x.open = monthsFrom(r.openDates);   // Recreation.gov season phrase
  }
  return x;
});
// nearest city / town: Recreation.gov's city for federal campgrounds; the site's California State Parks list (../data/details.js) for state parks;
// otherwise the city of another campground in the same park
{
  const RC = window.RECGOV_CITY || {}, CA = {};
  (window.CA_PARKS || []).forEach(p => { CA[(p[0] + " " + p[1]).toLowerCase()] = p[2]; });
  // parks whose name differs between the two lists, and a few the site's list does not have (city from the park's own page)
  Object.assign(CA, { "benbow lake state recreation area": CA["benbow state recreation area"], "el capitan state beach": CA["el capitán state beach"],
    "hearst san simeon state park": CA["san simeon state park"], "manresa uplands state beach": CA["manresa state beach"], "patrick's point state park": CA["sue-meg state park"],
    "sugar pine point state park": CA["ed z'berg sugar pine point state park"], "tahoe state recreation area": "Tahoe City", "tolowa dunes state park": "Crescent City",
    "devils postpile national monument": "Mammoth Lakes" });
  const byPark = {};
  BASE.forEach(x => { if (!x.city) x.city = RC[x.id] || CA[x.park.toLowerCase()] || CA[x.park.replace(/\s*\(.*\)$/, "").toLowerCase()] || ""; if (x.city && !byPark[x.park]) byPark[x.park] = x.city; });
  BASE.forEach(x => { if (!x.city && byPark[x.park]) x.city = byPark[x.park]; });
}
let edits = store.get("cc-edits", {});
{ // rows that grouped several campgrounds were split (data/campgrounds.js): an edit saved on the group moves to each campground
  const SF = window.SPLIT_FROM || {}; let moved = false;
  Object.keys(SF).forEach(nid => { const o = SF[nid]; if (edits[o]) { if (!edits[nid]) edits[nid] = JSON.parse(JSON.stringify(edits[o])); moved = true; } });
  if (moved) { Object.values(SF).forEach(o => delete edits[o]); store.set("cc-edits", edits); }
}
const FED = new Set(["BLM", "USACE", "BOR", "FWS", "Presidio Trust"]);
const kindOf = s => s.agency === "California State Parks" || s.agency === "Oregon State Parks" ? "state" : s.agency === "USFS" ? "forest" : s.agency === "NPS" ? "nps" : FED.has(s.agency) ? "fed" : "default";
function eff(s) { const e = edits[s.id]; return e ? Object.assign({}, s, e, { edited: true }) : Object.assign({}, s, { edited: false }); }
const rows = () => BASE.map(eff);
// "Yosemite National Park" -> name "Yosemite", designation NP (full name kept for tooltips and filters)
const DES = [["National and State Parks", "NP & SP"], ["National Parks", "NP"], ["National Park", "NP"], ["National Monument", "NM"], ["National Preserve", "NPres"], ["National Seashore", "NS"],
  ["National Recreation Area", "NRA"], ["National Forest", "NF"], ["State Vehicular Recreation Area", "SVRA"], ["State Recreation Area", "SRA"], ["State Historic Park", "SHP"],
  ["State Natural Reserve", "SNR"], ["State Beach", "SB"], ["State Recreation Site", "SRS"], ["State Heritage Area", "SHA"], ["State Natural Area", "SNA"], ["State Scenic Corridor", "SSC"], ["State Wayside", "SW"], ["State Park", "SP"]];
const AGENCY_DES = [[/\(BLM\)$|^Bureau of Land Management$/, "BLM", "Bureau of Land Management"], [/\(Oregon State Parks\)$/, "SC", "State campground"], [/\(Army Corps\)$/, "USACE", "US Army Corps of Engineers lake"], [/\(Reclamation\)$/, "BOR", "Bureau of Reclamation reservoir"]];
const DES_FULL = Object.assign(Object.fromEntries(DES.map(d => [d[1], d[0].replace(/s$/, "")])), Object.fromEntries(AGENCY_DES.map(d => [d[1], d[2]])));
function splitName(park) {
  const m = park.match(/^(.*?)\s*(\([^)]*\))?$/), base = m[1], extra = m[2] ? " " + m[2] : "";
  for (const [full, ab] of DES) if (base.endsWith(" " + full)) return { name: base.slice(0, -full.length - 1) + extra, des: ab };
  for (const [rx, ab] of AGENCY_DES) if (rx.test(park)) return { name: park.replace(/\s*\((?:BLM|Army Corps|Reclamation|Oregon State Parks)\)$/, ""), des: ab };
  if (/Management Unit$|National Grasslands?$|National Tallgrass Prairie$|National Scenic Area$| NFs?\b| Ng$|^USFS$/i.test(park)) return { name: park, des: "NF" };   // Forest Service units that aren't named "Forest"
  return { name: park, des: /forest/i.test(park) ? "NF" : /state park/i.test(park) ? "SP" : park.startsWith("All ") ? "All" : "" };   // statewide "All …" rows
}
const desOf = park => splitName(park).des;
function groupParks(list) {
  const m = new Map();
  list.forEach(r => { const k = slug(r.park); if (!m.has(k)) m.set(k, { key: k, name: r.park, region: r.region, agency: r.agency, kind: kindOf(r), rows: [] }); m.get(k).rows.push(r); });
  return [...m.values()];
}
const ALLPARKS = groupParks(BASE.map(s => s));        // for counts and lookups (base data)

// ---------- per-campground calculation ----------
const monthOf = iso => E.parseISO(iso).m;
// ---------- season year (the Year picker, top right): the next season and the one after, 2027 and 2028 now; they move on a year each October ----------
const SEASON_YEARS = (() => { const p = E.parseISO(todayPT()), y = p.m >= 10 ? p.y + 1 : p.y; return [y, y + 1]; })();
// season text for year Y: published for Y ("pub"), the same every year ("each"), or not published yet ("old", with the last year known)
function seasonFor(s, Y) {
  if (s.years && s.years[Y] && !userSet(s, "open")) return { t: s.years[Y], k: "pub" };
  const t = openTxt(s); if (!t) return { t: "", k: "none" };
  const ys = (t.match(/\b20\d\d\b/g) || []).map(Number);
  if (!ys.length) return { t, k: "each" };
  if (ys.includes(Y) || Math.max(...ys) > Y) return { t, k: "pub" };
  return { t, k: "old", last: Math.max(...ys) };
}
// the season's first night in year Y: the open months give the month, a "Mon D" in the season text gives the day; year-round starts Jan 1
function seasonStart(s, Y) {
  const sf = seasonFor(s, Y), ty = (window.YOSE_TYPICAL || {})[s.id];
  const ob = s.rg && ((window.OBSERVED || {})[s.rg] || {})[Y];
  if (sf.k === "old" && ob && ob.f > (ob.a || "") && ob.f !== Y + "-01-01") return ob.f;
  if ((sf.k === "old" || sf.k === "none") && planFirst(s, Y)) return planFirst(s, Y);          // this year's first night, from the booking calendar
  if (sf.k === "old" && ty && ty.open) return E.iso(Y, ty.open[0], ty.open[1]);   // not published yet: its usual opening (official history)
  const ms = s.resMonths || s.open, t = sf.t;
  const rg = String(t || "").match(/^(?:Early |Mid-|Late )?(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s*(\d{1,2})?\s*[–-]/);   // "Jul 1 – Sep 27, 2026": the season's own first night
  if (rg) return E.iso(Y, MON3.indexOf(rg[1]) + 1, Math.min(+(rg[2] || 1), 28));
  if (!ms || !ms.length || ms.length === 12) return E.iso(Y, 1, 1);
  const m = ms.find(x => !ms.includes(x === 1 ? 12 : x - 1)) || ms[0];
  const re = /\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s+(\d{1,2})\b(?!:)/g; let d = 1, hit;
  while ((hit = re.exec(String(t || "")))) if (MON3.indexOf(hit[1]) + 1 === m) { d = Math.min(+hit[2], 28); break; }
  return E.iso(Y, m, d);
}
if (!SEASON_YEARS.includes(st.year)) st.year = SEASON_YEARS[0];
// headings say which season the opening columns are for
function paintYear() { const b = $('#parksTable thead th[data-k="date"] button'); if (b) b.title = "When booking opens for the first night of the " + st.year + " season";
  const o = $('#campTable thead th[data-k="opens"] button'); if (o) o.textContent = "Opens for " + st.year; }
// a booking window no official source has confirmed yet: show "Not published" instead of computing dates from the usual rule
const unconf = s => !/^sys-/.test(s.id) && (s.check || []).includes("rule") && ["rolling", "days", "monthly"].includes(s.rule.kind);
function calc(s) {
  const first = seasonStart(s, st.year), arrival = first < todayPT() ? todayPT() : first, now = new Date(), sf = seasonFor(s, st.year);
  const r = { at: null, status: "unknown", from: arrival, to: arrival, first: arrival, est: sf.k === "old" };
  if (s.status === "closed") { r.status = "closed"; return r; }
  if (s.resMonths && !s.resMonths.includes(monthOf(arrival))) { r.status = "walk"; return r; }
  if (s.rule.kind === "lottery") { r.status = "lottery"; return r; }
  if (s.rule.kind === "none") { r.status = s.system === "fcfs" ? "fcfs" : "unknown"; return r; }
  if (s.rule.kind === "block") { r.status = s.rule.through && arrival <= s.rule.through ? "blockopen" : "notyet"; r.through = s.rule.through; return r; }   // released in fixed blocks
  if (unconf(s)) return r;
  const rel = E.releaseFor(s.rule, arrival); r.at = rel.at; r.from = rel.from; r.to = rel.to;
  r.status = rel.at <= now ? "open" : "later"; return r;
}
// how far ahead the public can book right now (the released dates), for one campground
function thruOf(s) {
  if (s.status === "closed") return { k: "closed", t: "Closed" };
  if (s.rule.kind === "lottery") return { k: "none", t: "By lottery" };
  if (s.system === "fcfs" || s.rule.kind === "none") return { k: "none", t: s.system === "fcfs" ? "No reservations (first-come)" : "Not known" };
  if (unconf(s)) return { k: "none", t: "Not published" };
  const d = E.bookableThrough(s.rule, new Date());
  if (!d) return { k: "none", t: "Not released yet" };
  return { k: "date", d, t: isoMdy(d), assumed: s.check.includes("rule"), off: offSeason(s, d) };
}
// true when every month from today through `thru` is outside the campground's open months: the window reaches those dates but nothing can be booked
function offSeason(s, thru) {
  if (!s.open || !s.open.length || s.open.length === 12) return false;
  const months = s.resMonths || s.open, t = E.parseISO(thru), g = {}; new Intl.DateTimeFormat("en-US", tzOpt({ year: "numeric", month: "numeric" })).formatToParts(new Date()).forEach(x => g[x.type] = +x.value);
  for (let y = g.year, m = g.month; y < t.y || (y === t.y && m <= t.m); m === 12 ? (y++, m = 1) : m++) if (months.includes(m)) return false;
  return true;
}
// the next arrival date(s) to open, and when
function nextOf(s) {
  if (s.status === "closed" || s.system === "fcfs" || !["rolling", "days", "monthly"].includes(s.rule.kind) || unconf(s)) return null;
  const n = E.nextReleases(s.rule, new Date(), 1)[0]; return n || null;
}
const reopens = s => E.monthsLabel(s.resMonths || s.open).split(/[–,]/)[0];
const nextCell = s => { const n = nextOf(s), x = n && thruOf(s); if (x && x.off) return '<span class="nv">Closed for the season</span><small>reopens ' + esc(reopens(s)) + "</small>"; if (!n) return '<span class="nv">' + (s.rule.kind === "block" ? "Not published" : "—") + "</span>";
  return "<b>" + esc(n.from === n.to ? isoMdy(n.from) : isoMdy(n.from) + " – " + isoMdy(n.to)) + "</b><small>opens " + esc(fmtDOnly(n.at) + " " + fmtTime(n.at)) + "</small>"; };
const thruCell = s => { if (isShut(s)) return '<span class="nv">Closed</span>'; const x = thruOf(s);
  const B = s.rg && (window.BOOKABLE || {})[s.rg];
  if (x.k === "date" && !x.off && B && B.st === "nyr" && !B.t) return '<span class="nv">Not released yet</span>';   // the calendar has no released nights at all
  return x.k !== "date" ? '<span class="nv">' + esc(x.t.replace(/ \(first-come\)$/, "")) + "</span>" : x.off ? '<span class="nv">Closed for the season</span>' : esc(x.t); };
const hoursUntil = at => (at - new Date()) / 36e5;
const STATUS_TEXT = { lottery: "By lottery (see Permits and lotteries)", blockopen: "Open now (released in a block)", notyet: "Not released yet; next release date not published", past: "That date has passed", closed: "Closed", walk: "No reservations that month", fcfs: "First-come, first-served", unknown: "Release rule not verified" };
function matches(s, c) {
  const q = st.q.trim().toLowerCase();
  if (q && !(s.name + " " + s.park + " " + s.region + " " + s.agency + " " + (s.city || "") + " " + SYSTEMS[s.system].name).toLowerCase().includes(q)) return false;
  if (st.saved && !(window.Saved && Saved.isCamp(s.id))) return false;
  if (st.kind && kindOf(s) !== st.kind) return false;
  if (st.des && desOf(s.park) !== st.des) return false;
  if (st.sys && s.system !== st.sys) return false;
  if (st.region && s.region !== st.region) return false;
  const m = monthOf(todayPT());
  if (st.avail) {
    const a = st.avail;
    if (a === "open" && c.status !== "open" && c.status !== "blockopen") return false;
    if (a === "7d" && !(c.status === "later" && hoursUntil(c.at) <= 168)) return false;
    if (a === "30d" && !(c.status === "later" && hoursUntil(c.at) <= 720)) return false;
    if (a === "later" && c.status !== "later") return false;
    if (a === "walk" && !["walk", "fcfs"].includes(c.status)) return false;
  }
  const unkSeason = !s.open, unkPeak = !s.peak, unkWalk = !s.walkup;
  if ((st.season || st.month) && unkSeason) { if (!st.unk) return false; }
  else {
    if (st.season === "on" && !s.open.includes(m)) return false;
    if (st.season === "year" && s.open.length !== 12) return false;
    if (st.season === "seasonal" && !(s.open.length > 0 && s.open.length < 12)) return false;
    if (st.month && !s.open.includes(+st.month)) return false;
  }
  if (st.peak && unkPeak) { if (!st.unk) return false; }
  else { if (st.peak === "on" && !s.peak.includes(m)) return false; if (st.peak === "off" && s.peak.includes(m)) return false; }
  if (st.walk && unkWalk) { if (!st.unk) return false; }
  else { if (st.walk === "any" && !["some", "only"].includes(s.walkup)) return false; if (st.walk === "none" && s.walkup !== "none") return false; if (st.walk === "only" && s.walkup !== "only") return false; }
  if (st.conf && s.conf !== st.conf) return false;
  return true;
}
const WALK = { none: "Reservation only", some: "Some walk-up", only: "Walk-up only" };
const CONF = { good: ["Verified", "good"], check: ["Needs checking", "check"], assumed: ["Not yet researched", ""] };
const confLabel = s => CONF[s.conf][0];
const seasonText = s => s.open ? E.monthsLabel(s.open) : "";
const userSet = (s, k) => !!(edits[s.id] && k in edits[s.id]);
const openTxt = s => s.openDates && !userSet(s, "open") ? s.openDates : seasonText(s);
const peakTxt = s => s.peakDates && !userSet(s, "peak") ? s.peakDates : (s.peak ? E.monthsLabel(s.peak) : "");
// peak season as dates (MM/DD/YYYY) for the season around the trip date: the one it falls in, else the next one
const mdy = d => pad(d.getMonth() + 1) + "/" + pad(d.getDate()) + "/" + d.getFullYear();
function peakDates(text) {
  const MO = "(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\\.?", trip = dateOf(E.iso(st.year, 1, 1) < todayPT() ? todayPT() : E.iso(st.year, 1, 1)), out = [];
  for (const part of String(text || "").split(/[,;]/)) {
    const m = part.trim().toLowerCase().match(new RegExp("^" + MO + "\\s*(\\d{1,2})?(?:\\s*[–-]\\s*" + MO + "\\s*(\\d{1,2})?)?$"));
    if (!m) return null;                                  // not a plain month range ("Varies by campground"): keep the words
    const mi = k => MON3.map(x => x.toLowerCase()).indexOf(k), sm = mi(m[1]), em = mi(m[3] || m[1]);
    const sd = +(m[2] || 1), ed = m[4] ? +m[4] : null, wrap = em < sm || (em === sm && ed && ed < sd);
    for (let Y = trip.getFullYear() - 1; Y <= trip.getFullYear() + 1; Y++) {
      const a = new Date(Y, sm, sd), eY = wrap ? Y + 1 : Y, b = ed ? new Date(eY, em, ed) : new Date(eY, em + 1, 0);
      if (b >= trip) { out.push({ a, b }); break; }
    }
  }
  return out.length ? out.sort((x, y) => x.a - y.a) : null;
}
const peakDatesTxt = text => { const r = peakDates(text); return r ? r.map(x => mdy(x.a) + " – " + mdy(x.b)).join(", ") : text; };
const peakCell = text => { const r = peakDates(text); return r ? '<span class="pk">' + r.map(x => esc(mdy(x.a)) + " –&nbsp;" + esc(mdy(x.b))).join("<br>") + "</span><small>" + esc(text) + " each year</small>" : esc(text); };
// season text that names a year before the trip year ("Apr 21 – Oct 25, 2026" for a 2027 trip) gets a note: that year's dates are not in yet
function staleNote(text) {
  const ys = (String(text || "").match(/\b20\d\d\b/g) || []).map(Number), ty = st.year;
  return ys.length && Math.max(...ys) < ty ? '<small class="stale">' + Math.max(...ys) + " dates; " + ty + " not published yet</small>" : "";
}
const openCell = text => esc(text) + staleNote(text);
// Yosemite seasonal campgrounds: NPS's history of opening and closing dates gives the usual season until the year is published
const MD3 = a => MON3[a[0] - 1] + " " + a[1];
// no published season: the nights its live Recreation.gov calendar has open for reservations, from today to the released edge
function calSeason(s) {
  const B = s.rg && (window.BOOKABLE || {})[s.rg]; if (!B || !B.o || !B.o.length) return "";
  const t = todayPT(), soon = E.addDays(t, 7), r = B.o.map(([a, b]) => (a <= soon ? "Open now" : "From " + isoMdy(a)) + " through " + (b === B.t ? "at least " : "") + isoMdy(b));
  return "<b>" + esc(r.join("; ")) + '</b><small class="typ">from the live booking calendar (' + esc(isoMdy(window.BOOKABLE_CHECKED || t)) + "); later nights are not released yet</small>";
}
function typicalNote(s) {
  const ty = (window.YOSE_TYPICAL || {})[s.id]; if (!ty || seasonFor(s, st.year).k !== "old") return "";
  return '<small class="typ">Usually opens about ' + MD3(ty.open) + (ty.close ? ", closes about " + MD3(ty.close) : "") + " (" + ty.years[0] + "–" + ty.years[1] + ": opened " + MD3(ty.openRange[0]) + " to " + MD3(ty.openRange[1]) +
    (ty.notOpened ? "; did not open " + ty.notOpened + " of " + (ty.seasons + ty.notOpened) + " years" : "") + ', <a href="https://www.nps.gov/yose/planyourvisit/seasonal.htm" target="_blank" rel="noopener">NPS history</a>)</small>';
}
const sitesTxt = s => s.sites == null ? "" : String(s.sites);
const peakText = s => s.peak ? E.monthsLabel(s.peak) : "";
const ruleTxt = s => s.bookNote ? s.bookNote : unconf(s) ? "Booking window not published" : E.ruleText(s.rule);
function opensCell(s, c) {
  if (c.at) {
    const span = (c.from !== c.to ? '<span class="when-t">Dates ' + esc(isoMdy(c.from)) + " to " + esc(isoMdy(c.to)) + "</span>" : '<span class="when-t">For ' + esc(isoMdy(c.first)) + "</span>") + (c.est ? '<span class="when-t est">Estimate: ' + st.year + " dates not published yet</span>" : "");
    if (c.status === "open") return '<span class="st open">Open now</span><span class="when-t">Opened ' + esc(fmtAt(c.at)) + "</span>" + span;
    return '<span class="st later" data-cd="' + c.at.getTime() + '" data-pre="Opens ">Opens ' + esc(countdown(c.at)) + '</span><span class="when-t">' + esc(fmtAt(c.at)) + "</span>" + span;
  }
  if (c.status === "blockopen") return '<span class="st open">Open now</span><span class="when-t">Released in a block through ' + esc(fmtShort(c.through)) + "</span>";
  return '<span class="st none">' + esc(STATUS_TEXT[c.status] || "") + "</span>";
}
const NV = '<span class="nv">Not researched</span>', NF = '<span class="nv">Not found</span>';
// ---------- column filters (Google Sheets style): per column, the values you untick are hidden ----------
function opensBucket(c) { if (c.at) { if (c.status === "open") return "Open now"; const h = hoursUntil(c.at); return h <= 168 ? "Opens within 7 days" : h <= 720 ? "Opens within 30 days" : "Opens later"; } return STATUS_TEXT[c.status] || ""; }
const PCOL_SHOWN = new Set(["name", "camp", "done", "des", "city", "region", "first", "book", "stay", "thru", "ndate", "ntime", "last", "rule", "sys", "sites", "notes", "upd"]);
// ---------- bookable today: read each morning from the campground's live Recreation.gov calendar (data/bookable.js) ----------
const BK = window.BOOKABLE || {}, BK_DAY = window.BOOKABLE_CHECKED || "";
function bookOf(s) {
  const B = s.rg && BK[s.rg], c = calc(s), n = nextOf(s), m = monthOf(todayPT()), now = new Date();
  const offSeason = s.open && s.open.length && s.open.length < 12 && !(s.resMonths || s.open).includes(m);
  const at = offSeason || !n || n.at <= now ? (c.at && c.at > now ? c.at : null) : n.at;   // off season: when next season's first night opens
  const when = at ? fmtDOnly(at) + " " + fmtTime(at) + " (" + countdown(at) + ")" : "";
  const next = at ? "next season's booking opens " + when : "";
  const closedTxt = /^closed\b|\bclosed (for|since|until|through)|closed;|^not opening/i.test(openTxt(s) || "");
  if (s.status === "closed" || closedTxt) return { k: "Closed", t: "Closed", n: (openTxt(s) || s.openNote || "no reopening date published").slice(0, 110) };
  if (s.system === "fcfs" || (B && B.st === "fcfs")) return { k: "First-come only", t: "No reservations", n: "first-come, first-served" };
  if (s.resMonths && !s.resMonths.includes(m) && s.open && s.open.includes(m)) { const r = c.at && c.at > now ? c.at : null; return { k: "First-come only", t: "First-come now", n: "no reservations this time of year" + (r ? "; reservations for " + isoMdy(c.first) + " open " + fmtDOnly(r) + " " + fmtTime(r) + " (" + countdown(r) + ")" : ""), ok: 1 }; }
  if (B) {
    if (B.st === "open") return { k: "Yes", t: "Yes", n: B.a.toLocaleString() + " site-night" + (B.a === 1 ? "" : "s") + " open, first " + isoMdy(B.f) + (B.t ? "; released through " + isoMdy(B.t) : ""), ok: 1 };
    if (B.st === "full") return { k: "Booked up", t: "Booked up", n: "every released night is taken" + (B.t ? " (through " + isoMdy(B.t) + ")" : "") + (at ? "; more open " + when : "") };
    if (B.st === "nyr") return { k: "Not yet", t: "Not yet", n: at ? (offSeason ? "off season; " + next : "opens " + when) : "next release not published" };
    if (B.st === "closed") return { k: "Closed", t: "Closed", n: B.n && B.n > addDaysISO(todayPT(), 380) ? "every night for the next year shows closed on the booking calendar" : next || "calendar shows closed" };
  }
  if (s.system === "rc" || s.system === "osp") { const t = thruOf(s); return t.k === "date" && !t.off && !offSeason ? { k: "Likely (not checked)", t: "Likely", n: SYSTEMS[s.system].name + " rule: booking through " + t.t + " (its live calendar can't be read from here)" } : { k: "Not yet", t: "Not yet", n: next || "off season" }; }
  return { k: "Not checked", t: "Not checked", n: (s.rg ? "no booking calendar on Recreation.gov" : "booked outside Recreation.gov") + (next ? "; " + next : "") };
}
const bkClass = yn => "bk bk-" + (yn === "Yes" ? "yes" : yn === "No" ? "no" : "unk");   // colored pill; the word stays, so color isn't the only signal
function bookCell(s) { const yn = bookYN(s); return '<span class="' + bkClass(yn) + '">' + esc(yn) + "</span>"; }
// ---------- season edges: the first and last night of the season for the year chosen in Year ----------
const MON_RE = "(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\\.?";
const EDGE_RE = new RegExp("(early |mid-|late )?" + MON_RE + "(?:\\s+(\\d{1,2}))?(?:,?\\s*(20\\d\\d))?\\s*[–-]\\s*(?:through\\s+)?(early |mid-|late )?" + MON_RE + "(?:\\s+(\\d{1,2}))?(?:,?\\s*(20\\d\\d))?", "i");
const capMon = m => m.charAt(0).toUpperCase() + m.slice(1, 3).toLowerCase();
const edgeLbl = (pre, mon, day, y) => day ? isoMdy(E.iso(y, MON3.indexOf(mon) + 1, +day)) : (pre ? pre.trim().replace(/^./, c => c.toUpperCase()) + (pre.trim().endsWith("-") ? "" : " ") : "") + mon + " " + y;
// closed with no season to book (fire, construction): not just closed for the winter
const isShut = s => s.status === "closed" || new RegExp("^(closed|not opening)\\b[^(]*\\b(for|in) (the )?" + todayPT().slice(0, 4) + "\\b", "i").test(String(openTxt(s) || "")) ||   // closed for this whole year
 (seasonEdges(s, st.year) || {}).first === "Closed" || (B => B.st === "closed" && B.n && B.n > addDaysISO(todayPT(), 380))((window.BOOKABLE || {})[s.rg] || {});   // the calendar shows every night of the next year closed
// Forest Service and BLM campgrounds whose official page says they are open all year: open to camp any day, per the agency's policy
// "Always open" only when the booking calendar doesn't contradict it: nothing released yet, booked up or closed shows "Year-round"
const calShut = s => { const B = s.rg && (window.BOOKABLE || {})[s.rg]; return !!B && !["open", "fcfs", "none"].includes(B.st); };   // nothing released, booked up or closed
const alwaysOpen = s => (s.agency === "USFS" || s.agency === "BLM") && !isShutRaw(s) && !calShut(s) && /year[- ]round/i.test(String(seasonFor(s, st.year).t || ""));
const isShutRaw = s => s.status === "closed" || /^closed\b/i.test(String(seasonFor(s, st.year).t || ""));
// The season as this year's booking calendar shows it (tools/observed_seasons.py): first and last nights open for reservations.
// The last night counts once nights well past it were released and none opened; until then it is "Not published".
// Recreation.gov has next season loaded on the calendar but none of it released yet: on a rolling window its first night is the season's first night
// (monthly or block releases load the calendar a block at a time, so their first loaded night is not the season's start;
// Yosemite loads its Tioga Road calendars in half-month blocks too, and NPS's own opening history is used there instead)
const planFirst = (s, Y) => { const B = s.rg && (window.BOOKABLE || {})[s.rg]; return (s.rule.kind === "rolling" || s.rule.kind === "days") && !(window.YOSE_TYPICAL || {})[s.id] && B && B.st === "nyr" && B.n && B.n.startsWith(Y + "-") ? B.n : null; };
function obsSeason(s, Y) {
  const o = s.rg && ((window.OBSERVED || {})[s.rg] || {})[Y];
  if (!o) { const fn = planFirst(s, Y); return fn ? { first: isoMdy(fn), last: "Not published", k: "plan" } : null; }
  const pv = ((window.OBSERVED || {})[s.rg] || {})[Y - 1];
  const carried = o.f === Y + "-01-01" && pv && pv.l === (Y - 1) + "-12-31";                  // open straight through New Year: the season began last year
  const fromStart = o.f > (o.a || "") && !carried, allYear = o.x && o.f === Y + "-01-01" && o.l === Y + "-12-31" && fromStart;
  if (allYear) return { first: "Year-round", last: "Year-round", k: "obs" };
  if (carried && !o.x) return { first: "Open now", last: "Not published", k: "obs" };
  return { first: fromStart ? isoMdy(o.f) : "Open now", last: o.x ? isoMdy(o.l) : "Not published", k: "obs" };
}
function seasonEdges(s, Y) {
  const sf = seasonFor(s, Y), t = String(sf.t || ""), ms = s.resMonths || s.open;
  const ty = (window.YOSE_TYPICAL || {})[s.id];
  const ob = obsSeason(s, Y);
  if ((sf.k === "old" || !t) && ob && ob.k !== "plan") return ob;                                                            // the booking calendar shows this year's season
  if (sf.k === "old" && ty && ty.open) return { first: "About " + isoMdy(E.iso(Y, ty.open[0], ty.open[1])), last: ty.close ? "About " + isoMdy(E.iso(Y, ty.close[0], ty.close[1])) : "Not published", k: "typ" };   // NPS history until the year is published
  if (sf.k === "old" && /^(closed|not opening)\b[^(]*\b(for|in) (the )?20\d\d\b/i.test(t)) return { first: "Not published", last: "Not published", k: "old" };   // closed for an earlier year only
  if (/^closed\b/i.test(t) && !EDGE_RE.test(t)) return { first: "Closed", last: "Closed", k: sf.k };
  if (/year[- ]round/i.test(t) || (!t && ms && ms.length === 12)) { const ao = alwaysOpen(s) ? "Always open" : "Year-round"; return { first: ao, last: ao, k: sf.k, src: t }; }
  const m = t.match(EDGE_RE);
  if (m) {
    const m1 = capMon(m[2]), m2 = capMon(m[6]), i1 = MON3.indexOf(m1), i2 = MON3.indexOf(m2);
    let y2 = m[8] ? +m[8] : m[4] ? +m[4] + (i2 < i1 ? 1 : 0) : Y + (i2 < i1 ? 1 : 0), y1 = m[4] ? +m[4] : y2 - (i2 < i1 ? 1 : 0);
    if (sf.k === "old") { const d = Y - y1, ab = v => /^\d/.test(v) ? "About " + v : v; return { first: ob && ob.k === "plan" ? ob.first : ab(edgeLbl(m[1], m1, m[3], y1 + d)), last: ab(edgeLbl(m[5], m2, m[7], y2 + d)), k: "est", src: t }; }   // not published for this year yet: last year's dates
    return { first: edgeLbl(m[1], m1, m[3], y1), last: edgeLbl(m[5], m2, m[7], y2), k: sf.k, src: t, old: sf.k === "old" };
  }
  if (t && ms && ms.length) { const a = ms.find(x => !ms.includes(x === 1 ? 12 : x - 1)) || ms[0], b = ms.find(x => !ms.includes(x === 12 ? 1 : x + 1)) || ms[ms.length - 1];
    return { first: MON3[a - 1] + " " + Y, last: MON3[b - 1] + " " + (b < a ? Y + 1 : Y), k: sf.k, src: t, months: 1 }; }
  const nd = sf.k === "old" && t.match(/(\d{1,2})\/(\d{1,2})\/(\d{2,4})\s*[-–]\s*(\d{1,2})\/(\d{1,2})\/(\d{2,4})/);   // "5/19/25-9/8/25": last year's dates
  if (nd && !ob) { const yy = v => +v < 100 ? 2000 + +v : +v, d = Y - yy(nd[3]); return { first: "About " + isoMdy(E.iso(yy(nd[3]) + d, +nd[1], +nd[2])), last: "About " + isoMdy(E.iso(yy(nd[6]) + d, +nd[4], +nd[5])), k: "est", src: t }; }
  if ((sf.k === "old" || !t) && ob) return ob;
  if (t && ob && !/closed/i.test(t)) return ob;                                                            // stated only in words: the calendar gives the dates
  if (t) return { first: t, last: "", k: sf.k, src: t, raw: 1, old: sf.k === "old" };   // stated, but not as dates ("Summer", "Varies")
  const B = s.rg && (window.BOOKABLE || {})[s.rg];
  if (B && B.o && B.o.length) return { first: B.o[0][0] <= E.addDays(todayPT(), 7) ? "Open now" : isoMdy(B.o[0][0]), last: "Not published", k: "cal" };
  return null;
}
function edgeCell(s, which) {
  const e = seasonEdges(s, st.year);
  if (!e) return NF;
  if (e.raw) return which === "first" ? esc(e.first) : '<span class="nv">—</span>';
  return esc(e[which].replace(/^At least /, ""));
}
const edgeKey = (x, which) => { const e = seasonEdges(x.r, st.year); if (!e) return "~"; const v = e[which]; if (v === "Year-round" || v === "Always open") return "0"; const d = v.match(/(\d\d)\/(\d\d)\/(\d{4})/); if (d) return d[3] + d[1] + d[2]; const mo = v.match(/([A-Z][a-z]{2}) (\d{4})/); return mo ? mo[2] + String(MON3.indexOf(mo[1]) + 1).padStart(2, "0") + "00" : "~"; };
// ---------- next release: the next time booking opens for new nights here ----------
function nextRel(s) {
  const c = calc(s), now = new Date();
  if (isShut(s)) return { t: "Closed" };
  if (s.system === "fcfs" || s.rule.kind === "none") return { t: s.system === "fcfs" ? "No reservations" : "Not known" };
  if (s.rule.kind === "lottery") return { t: "By lottery" };
  if (s.rule.kind === "block") return { t: "Not published", n: s.rule.through ? "released in a block through " + isoMdy(s.rule.through) : "released in blocks" };
  if (unconf(s)) return { t: "Not published", n: "booking window not published" };
  if (c.at && c.at > now) return { at: c.at, from: c.from, to: c.to, n: "first night of the season" };
  const th = thruOf(s);
  if (th.off) { const f = seasonStart(s, st.year + 1), r = E.releaseFor(s.rule, f); if (r && r.at > now) return { at: r.at, from: r.from, to: r.to, n: "first night of next season" }; }
  const n = nextOf(s); if (!n) return { t: "Not published" };
  return { at: n.at, from: n.from, to: n.to, n: s.rule.kind === "monthly" ? "monthly release" : "a new night every day" };
}
function nextRelCell(s, part) {
  const r = nextRel(s);
  if (!r.at) return part === "date" ? '<span class="nv">' + esc(r.t) + "</span>" : '<span class="nv">—</span>';
  if (part === "time") return s.rule.time ? esc(fmtTime(r.at)) : '<span class="nv">Not published</span>';
  return esc(fmtDOnly(r.at));
}
const shortRule = s => { const r = s.rule, k = r.kind, pl = (n, w) => n + " " + w + (n === 1 ? "" : "s");
  const t = k === "rolling" ? pl(r.months, "month") + " ahead, daily" : k === "days" ? pl(r.days, "day") + " ahead, daily" : k === "monthly" ? "Monthly on the " + r.blockStart + ((n => n % 100 >= 11 && n % 100 <= 13 ? "th" : ["th", "st", "nd", "rd"][n % 10] || "th")(r.blockStart)) + ", " + pl(r.monthsAhead, "month") + " ahead"
    : k === "block" ? (r.season ? "Whole season at once" : "In blocks") : k === "lottery" ? "Lottery" : s.system === "fcfs" ? "First-come only" : "Not known";
  return unconf(s) ? "Not published" : t; };
/* For your dates (availability/stay.js, shared with the Atlas): pick an arrival date and nights above the table */
const STAY_ORDER = { Available: 0, "Not available": 1, "Not released yet": 2, "Walk-in": 3, Closed: 4, "No info": 5, "Pick dates": 6 };
const stayOn = () => !!st.arr && st.arr >= todayPT() && !!window.OPEN_NIGHTS;   // free-night data loads when dates are picked
const stayKey = s => stayOn() ? StayFlag.flag(s, st.arr, st.nn || 1) : "";
const stayLabel = s => { const k = stayKey(s); return k ? StayFlag.LABEL[k] : "Pick dates"; };
function stayCell(s) { const k = stayKey(s); if (!k) return '<span class="nv">Pick dates</span>';
  const cls = { open: "bk-yes", full: "bk-no", nyr: "bk-unk", fcfs: "bk-unk", closed: "bk-no", info: "bk-unk" }[k];
  let sub = ""; if (k === "nyr") { const at = StayFlag.opensAt(s, st.arr, st.nn || 1); if (at && at > new Date()) sub = '<small class="typ">Opens ' + esc(fmtDOnly(at)) + "</small>"; }
  return '<span class="' + cls + '">' + esc(StayFlag.LABEL[k]) + "</span>" + sub; }
const bookYN = s => { const b = bookOf(s); if (b.k !== "Yes" && alwaysOpen(s) && (s.system === "fcfs" || b.k === "Not checked" || /first/i.test(b.k))) return "Yes"; return b.k === "Yes" ? "Yes" : b.k === "Likely (not checked)" || b.k === "Not checked" ? "No info" : "No"; };   // three answers: Yes, No, No info
const monYr = v => v === "Year-round" || v === "Always open" ? v : v.replace(/^At least /, "").replace(/^(\d\d)\/\d\d\/(\d{4})$/, (q, mm, yy) => MON3[+mm - 1] + " " + yy);
const PCOL = { notes: x => noteTxt(x.r) ? "Has notes" : "No notes", upd: x => updMdy(x.r), done: x => CampDone.has(x.r.id) ? "Yes" : "No", book: x => bookYN(x.r) === "Yes" ? "Yes" : "No", stay: x => stayLabel(x.r), first: x => { const e = seasonEdges(x.r, st.year); return e ? monYr(e.first) : "Not found"; }, last: x => { const e = seasonEdges(x.r, st.year); return e ? monYr(e.last) : "Not found"; }, ndate: x => { const r = nextRel(x.r); return r.at ? opensBucket({ at: r.at, status: "later" }) : r.t; }, ntime: x => { const r = nextRel(x.r); return r.at && x.r.rule.time ? fmtTime(r.at) : "—"; }, name: x => splitName(x.p.name).name, camp: x => x.r.name, city: x => x.r.city || "Not found", thru: x => thruOf(x.r).t, next: x => { const n = nextOf(x.r); return n ? isoMdy(n.from) : "—"; }, des: x => splitName(x.p.name).des || "—", region: x => x.p.region, sys: x => x.sys, rule: x => shortRule(x.r),
  days: x => opensBucket((x.first || x.calcs[0]).c), wday: x => x.first ? fmtWd(x.first.c.at) : "—", date: x => x.first ? fmtDOnly(x.first.c.at) : "—", time: x => x.first ? fmtTime(x.first.c.at) : "—",
  openD: x => x.openD || (calSeason(x.r) ? "From the booking calendar" : "Not found"), peakD: x => x.peakD ? peakDatesTxt(x.peakD) : "Not found", sites: x => x.sites == null ? "Not found" : String(x.sites),
  walk: x => x.walk || "Not researched", conf: x => confLabel(x.r) };
const CCOL = Object.assign({}, PCOL, { name: x => x.r.name });   // the park page table uses the Camping table's columns
const passCF = (x, cols, cf, skip) => Object.keys(cf).every(k => k === skip || !cols[k] || !cf[k] || !cf[k].length || !cf[k].includes(cols[k](x)));   // a saved filter on a column that no longer exists is ignored
const campCF = () => { if (st.ccf.park !== R.key) st.ccf = { park: R.key, f: {} }; return st.ccf.f; };   // campground filters belong to one park
let allParkSums = [], allCamps = [];

// ---------- routing ----------
function route() {
  const h = location.hash.replace(/^#\/?/, ""), parts = h.split("/");
  if (parts[0] === "park" && parts[1]) return { v: "park", key: parts[1], id: parts[2] || "" };
  if (parts[0] === "permits") return { v: "permits" };
  if (parts[0] === "data") return { v: "data" };
  return { v: "parks" };
}
let R = route();
function show() {
  R = route(); closeMenu(); closeEditor();
  ["parks", "park", "permits", "data"].forEach(v => $("#v" + v[0].toUpperCase() + v.slice(1)).hidden = v !== R.v);
  { const d = $("#dLink"); if (d) { const on = R.v === "data"; d.href = on ? "#/" : "#/data"; d.textContent = on ? "Back to table" : "Sources"; } } { const pb = $("#pinBtn"); if (pb) pb.hidden = !(R.v === "parks" || R.v === "permits"); } { const mb = $("#mapBtn"); if (mb) mb.hidden = R.v !== "parks"; }
  $$(".nav-i").forEach(a => { const on = a.dataset.nav === (R.v === "park" ? "parks" : R.v); on ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"); });
  $(".ask").style.visibility = R.v === "parks" || R.v === "permits" ? "visible" : "hidden";
  $("#q").placeholder = R.v === "permits" ? "Search permits, parks or steps" : (matchMedia("(max-width: 600px)").matches ? "Search" : "Search parks or campgrounds");
  $("#q").value = R.v === "permits" ? (CC.permitQuery ? CC.permitQuery() : "") : st.q;
  closeNav(); render();
  const titles = { parks: "Parks", permits: "Permits and lotteries", data: "Data and edits", park: "" };
  document.title = (R.v === "park" ? (ALLPARKS.find(p => p.key === R.key) || { name: "Park" }).name : titles[R.v]) + " | Campsite release dates: U.S. parks and forests";
}
function nav(hash) { if (location.hash === hash) show(); else location.hash = hash; }
window.addEventListener("hashchange", () => { show(); window.scrollTo(0, 0); $("#content").focus({ preventScroll: true }); });

// ---------- parks overview ----------
const AGG_WALK = rs => { const v = rs.map(r => r.walkup).filter(Boolean); if (!v.length) return ""; if (v.includes("some") || (v.includes("only") && v.includes("none"))) return "Some walk-up"; return v.every(x => x === "only") ? "Walk-up only" : v.every(x => x === "none") ? "Reservation only" : "Some walk-up"; };
function parkSummary(p) {
  const all = ALLPARKS.find(x => x.key === p.key).rows, match = p.rows;
  const calcs = match.map(r => ({ r, c: calc(r) })), ats = calcs.filter(x => x.c.at), first = ats.slice().sort((a, b) => a.c.at - b.c.at)[0];
  const sameAt = ats.length === calcs.length && ats.every(x => x.c.at.getTime() === ats[0].c.at.getTime());
  const sys = [...new Set(match.map(r => SYSTEMS[r.system].name))].join(", ");
  const rules = [...new Set(match.map(r => ruleTxt(r)))];
  const researched = match.filter(r => r.conf !== "assumed").length;
  const one = vals => { const v = [...new Set(vals.filter(Boolean))]; return v.length === 1 ? v[0] : v.length ? "Varies by campground" : ""; };
  const known = match.filter(r => r.sites != null), sites = known.reduce((t, r) => t + r.sites, 0);
  return { p, calcs, first, sameAt, sys, rules, all: all.length, n: match.length, walk: AGG_WALK(match), researched,
    openD: one(match.map(openTxt)), peakD: one(match.map(peakTxt)), sites: known.length ? sites : null, sitesMissing: match.length - known.length,
    opens: sameAt ? first.c : (first ? first.c : null), varies: !sameAt && ats.length > 1 };
}
function opensCells(x) {          // days out | date | time, for the first campground to open
  const varies = x.varies ? '<span class="when-t">Varies by campground</span>' : "";
  if (!x.first) { const c = x.calcs[0].c; return ['<span class="st none">' + esc(STATUS_TEXT[c.status] || "") + "</span>", '<span class="nv">—</span>', '<span class="nv">—</span>', '<span class="nv">—</span>']; }
  const c = x.first.c, d = c.status === "open" ? '<span class="st open">Open now</span>' : '<span class="st later" data-cd="' + c.at.getTime() + '" data-bare>' + esc(countdown(c.at).replace(/^in /, "")) + "</span>";
  const span = c.from !== c.to ? '<span class="when-t">Dates ' + esc(isoMdy(c.from)) + " to " + esc(isoMdy(c.to)) + "</span>" : '<span class="when-t">For ' + esc(isoMdy(c.first)) + "</span>";
  const est = c.est ? '<span class="when-t est">Estimate: ' + st.year + " dates not published yet</span>" : "";
  const tm = x.first.r.rule && x.first.r.rule.time ? esc(fmtTime(c.at)) : '<span class="nv">Not published</span>';
  return [d + varies, esc(fmtWd(c.at)), esc(fmtDOnly(c.at)) + span + est, tm];
}
function opensParkCell(x) {
  if (x.sameAt && x.first) return opensCell(x.first.r, x.first.c);
  if (x.first) { const c = x.first.c; return c.status === "open" ? '<span class="st open">Open now</span><span class="when-t">Some campgrounds open at different times</span>' : '<span class="st later" data-cd="' + c.at.getTime() + '" data-pre="Next: ">Next ' + esc(countdown(c.at)) + '</span><span class="when-t">' + esc(fmtAt(c.at)) + "</span><span class=\"when-t\">Varies by campground</span>"; }
  const c = x.calcs[0].c; return '<span class="st none">' + esc(STATUS_TEXT[c.status] || "") + "</span>";
}
const atOf = x => x.first ? x.first.c.at.getTime() : Infinity;
const WD = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], wdOf = x => x.first ? WD.indexOf(fmtWd(x.first.c.at).slice(0, 3)) : 9;
const SORTP = {
  notes: (a, b) => (!noteTxt(a.r)) - (!noteTxt(b.r)) || a.r.name.localeCompare(b.r.name), upd: (a, b) => String(b.r.updated).localeCompare(String(a.r.updated)) || a.r.name.localeCompare(b.r.name),
  done: (a, b) => CampDone.has(b.r.id) - CampDone.has(a.r.id) || a.r.name.localeCompare(b.r.name),
  first: (a, b) => edgeKey(a, "first").localeCompare(edgeKey(b, "first")) || a.r.name.localeCompare(b.r.name), last: (a, b) => edgeKey(a, "last").localeCompare(edgeKey(b, "last")) || a.r.name.localeCompare(b.r.name),
  ndate: (a, b) => { const k = x => { const r = nextRel(x.r); return r.at ? r.at.getTime() : Infinity; }; return k(a) - k(b) || a.r.name.localeCompare(b.r.name); },
  ntime: (a, b) => { const k = x => { const r = nextRel(x.r); return r.at ? (x.r.rule.time ? "1" + timeKey(r.at) : "2") : "3"; }, ka = k(a), kb = k(b); return (ka < kb ? -1 : ka > kb ? 1 : 0) || a.r.name.localeCompare(b.r.name); },
  book: (a, b) => { const o = { Yes: 0, No: 1, "No info": 2 }; return o[bookYN(a.r)] - o[bookYN(b.r)] || a.r.name.localeCompare(b.r.name); },
  stay: (a, b) => STAY_ORDER[stayLabel(a.r)] - STAY_ORDER[stayLabel(b.r)] || a.r.name.localeCompare(b.r.name),
  next: (a, b) => { const k = x => { const n = nextOf(x.r); return n ? n.at.getTime() : Infinity; }; return k(a) - k(b) || a.r.name.localeCompare(b.r.name); },
  thru: (a, b) => { const k = x => { const t = thruOf(x.r); return t.k === "date" ? t.d : "~"; }; return k(b).localeCompare(k(a)) || a.r.name.localeCompare(b.r.name); },
  name: (a, b) => splitName(a.p.name).name.localeCompare(splitName(b.p.name).name) || a.r.name.localeCompare(b.r.name), camp: (a, b) => a.r.name.localeCompare(b.r.name) || a.p.name.localeCompare(b.p.name), city: (a, b) => (a.r.city || "~").localeCompare(b.r.city || "~") || a.r.name.localeCompare(b.r.name), des: (a, b) => desOf(a.p.name).localeCompare(desOf(b.p.name)) || a.p.name.localeCompare(b.p.name),
  wday: (a, b) => wdOf(a) - wdOf(b) || atOf(a) - atOf(b), openD: (a, b) => (a.openD || "~").localeCompare(b.openD || "~"), peakD: (a, b) => { const k = x => { const r = peakDates(x.peakD); return r ? r[0].a.getTime() : Infinity; }; return k(a) - k(b) || (a.peakD || "~").localeCompare(b.peakD || "~"); },
  sites: (a, b) => (b.sites ?? -1) - (a.sites ?? -1),
  days: (a, b) => atOf(a) - atOf(b) || a.p.name.localeCompare(b.p.name), date: (a, b) => atOf(a) - atOf(b) || a.p.name.localeCompare(b.p.name),
  time: (a, b) => { const k = x => x.first ? timeKey(x.first.c.at) : null, ka = k(a), kb = k(b); return (ka === null) - (kb === null) || (ka && kb ? ka.localeCompare(kb) : 0) || atOf(a) - atOf(b); }, region: (a, b) => a.p.region.localeCompare(b.p.region) || a.p.name.localeCompare(b.p.name), sys: (a, b) => a.sys.localeCompare(b.sys) || a.p.name.localeCompare(b.p.name),
  rule: (a, b) => a.rules[0].localeCompare(b.rules[0]), opens: (a, b) => (a.first ? a.first.c.at.getTime() : Infinity) - (b.first ? b.first.c.at.getTime() : Infinity) || a.p.name.localeCompare(b.p.name),
  walk: (a, b) => a.walk.localeCompare(b.walk), n: (a, b) => b.n - a.n, conf: (a, b) => b.researched / b.n - a.researched / a.n
};
let shownParks = [];
// completed (camped here): localStorage "campDone" = [campground ids]; same origin as the main site, so its backup file carries it
window.CampDone = (() => {
  let memo = { raw: null, set: new Set() };   // parsed once per stored value, not once per table row
  const get = () => { try { const v = JSON.parse(localStorage.getItem("campDone") || "[]"); return Array.isArray(v) ? v : []; } catch (e) { return []; } };
  const has = id => { const raw = localStorage.getItem("campDone"); if (raw !== memo.raw) memo = { raw, set: new Set(get()) }; return memo.set.has(id); };
  return { ids: get, has,
    set(id, on) { const a = get().filter(x => x !== id); if (on) a.push(id); try { localStorage.setItem("campDone", JSON.stringify(a)); } catch (e) {} document.dispatchEvent(new CustomEvent("campdone", { detail: { id, on } })); } };
})();
const doneHtml = r => { const on = CampDone.has(r.id); return '<label class="donebox"><input type="checkbox" data-done="' + esc(r.id) + '"' + (on ? " checked" : "") + ' aria-label="Completed: ' + esc(r.name) + '"><span>' + (on ? "Yes" : "No") + "</span></label>"; };
document.addEventListener("change", e => { const c = e.target.closest("input[data-done]"); if (c) CampDone.set(c.dataset.done, c.checked); });
document.addEventListener("campdone", e => {
  $$('input[data-done="' + CSS.escape(e.detail.id) + '"]').forEach(c => { c.checked = e.detail.on; const s = c.nextElementSibling; if (s) s.textContent = e.detail.on ? "Yes" : "No"; });
  if (st.cf.done && st.cf.done.length && R.v === "parks" && !document.body.classList.contains("cmap-on")) renderParks();
});
window.addEventListener("storage", e => { if (e.key === "campDone" && R.v === "parks") renderParks(); });
// save star (../saved.js, shared with the rest of the site): one per campground, in the table, the park page and the details panel
const starHtml = r => window.Saved ? Saved.star(Saved.isCamp(r.id), r.name + (r.park ? ", " + r.park : "")) : "";
document.addEventListener("click", e => {
  const b = e.target.closest("[data-star]"); if (!b || !window.Saved) return;
  e.preventDefault(); e.stopPropagation();
  const id = b.dataset.sid || (b.closest("[data-id]") || {}).dataset?.id, r = id && BASE.find(x => x.id === id); if (!r) return;
  const on = Saved.toggleCamp({ id: r.id, name: eff(r).name, park: r.park, city: r.city });
  const t = $("#toast"); if (t) { t.textContent = on ? "Saved: " + eff(r).name : "Removed from saved"; t.hidden = false; clearTimeout(t._h); t._h = setTimeout(() => t.hidden = true, 2200); }
}, true);
function paintStars() { if (R.v === "park") { renderPark(); return; } $$("[data-star]").forEach(b => { const id = b.dataset.sid || (b.closest("[data-id]") || {}).dataset?.id, r = id && BASE.find(x => x.id === id); if (r) { const n = document.createElement("span"); n.innerHTML = starHtml(r); const nb = n.firstChild; if (b.dataset.sid) nb.dataset.sid = b.dataset.sid; b.replaceWith(nb); } });
  if (st.saved && R.v === "parks") renderParks(); }
// ---------- one standard set of campground fields, used by the Camping table, the park page table, the details panel and the map box ----------
const sumOf = r => Object.assign(parkSummary({ key: slug(r.park), name: r.park, region: r.region, agency: r.agency, kind: kindOf(r), rows: [r] }), { r });
const sitesHtml = x => x.sites == null ? NF : x.sites.toLocaleString() + (x.sitesMissing ? '<small>' + x.sitesMissing + " not counted</small>" : "");
// notes: closures and conditions from the season text, the season note and the campground notes, in one place
const noteTxt = s => { const o = openTxt(s) || "", parts = [];
  if (/\bclos|not opening|reopen|construction|repair|damage/i.test(o)) parts.push(o);
  [...((window.ALERTS || {})[s.id] || []).map(a => a.t), s.openNote, s.notes].forEach(t => { t = (t || "").trim(); if (t && !parts.some(p => p.includes(t))) parts.push(t); });
  return parts.join(" · "); };
const updMdy = s => isoMdy([s.updated, window.DATA_CHECKED, window.ALERTS_CHECKED].filter(Boolean).map(d => String(d).slice(0, 10)).sort().pop() || todayPT());   // the latest check of this row
// [key, label, html] in the Camping table's order, after Park and Campground
const stdFields = x => { const nm = splitName(x.p.name); return [
  ["done", "Completed", doneHtml(x.r)],
  ["des", "Type", nm.des ? '<abbr class="des" title="' + esc(DES_FULL[nm.des] || "Statewide") + '">' + esc(nm.des) + "</abbr>" : ""],
  ["city", "City", x.r.city ? esc(x.r.city) : NF], ["region", "Region", esc(x.p.region)],
  ["first", "First date of season", edgeCell(x.r, "first")], ["book", "Bookable", bookCell(x.r)], ["stay", "For your dates", stayCell(x.r)], ["thru", "Released through", thruCell(x.r)],
  ["ndate", "Next release date", nextRelCell(x.r, "date")], ["ntime", "Next release time", nextRelCell(x.r, "time")],
  ["last", "Last date of season", edgeCell(x.r, "last")], ["rule", "How it opens", esc(shortRule(x.r))], ["sys", "Booking site", esc(x.sys)], ["sites", "Number of sites", sitesHtml(x)], ["notes", "Notes", noteTxt(x.r) ? esc(noteTxt(x.r)) : "—"], ["upd", "Last updated", esc(updMdy(x.r))]]; };
function stdRow(x, withPark) {
  const nm = splitName(x.p.name), r = x.r;
  const parkTh = '<th scope="row" data-l="Park"><a class="nm link-cell" href="#/park/' + esc(x.p.key) + '" title="' + esc(x.p.name) + '">' + esc(nm.name) + "</a></th>";
  const campCell = withPark
    ? '<td data-l="Campground" class="cgc">' + starHtml(r) + '<a class="cg link-cell" href="#/park/' + esc(x.p.key) + "/" + esc(r.id) + '">' + esc(r.name) + "</a>" + (r.edited ? '<span class="tag edit">Edited</span>' : "") + "</td>"
    : '<th scope="row" data-l="Campground" class="cgc">' + starHtml(r) + '<button type="button" class="nm" data-pick="' + esc(r.id) + '" aria-pressed="' + (r.id === selId) + '">' + esc(r.name) + "</button>" + (r.edited ? '<span class="tag edit">Edited</span>' : "") + "</th>";
  const cells = stdFields(x).map(([k, l, h]) => {
    if (!withPark && (k === "first" || k === "last")) return edCell("season", l, h, r);   // double-click the season dates to edit the season
    return '<td data-l="' + l + '"' + (k === "done" ? ' class="donec"' : k === "sites" ? ' class="num"' : k === "notes" ? ' class="notec"' : "") + ">" + h + "</td>"; }).join("");
  return '<tr class="link' + (!withPark && r.id === selId ? " sel" : "") + '"' + (withPark ? ' data-park="' + esc(x.p.key) + '"' : "") + ' data-id="' + esc(r.id) + '">' + (withPark ? parkTh : "") + campCell + cells + "</tr>";
}
const PAGE = (() => { try { return localStorage.getItem("cc-allrows") ? 1e9 : 120; } catch (e) { return 120; } })();   // tests set cc-allrows to draw every row
let moreIO = null;
function moreRows() {   // a sentinel row at the end of the table: when it nears the screen, the next 120 rows are added
  const body = $("#parksBody"), n = +body.dataset.n || 0, old = body.querySelector("tr.more"); if (old) old.remove();
  if (n >= shownParks.length) return;
  body.insertAdjacentHTML("beforeend", '<tr class="more"><td colspan="17"><button type="button" class="morebtn">Showing ' + n + " of " + shownParks.length + " · show more</button></td></tr>");
  const tr = body.lastElementChild; tr.querySelector("button").onclick = addRows;
  if (!moreIO && "IntersectionObserver" in window) moreIO = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) addRows(); }, { rootMargin: "600px 0px" });
  if (moreIO) { moreIO.disconnect(); moreIO.observe(tr); }
}
function addRows() { const body = $("#parksBody"), n = +body.dataset.n || 0; if (n >= shownParks.length) return; const old = body.querySelector("tr.more"); if (old) old.remove();
  body.insertAdjacentHTML("beforeend", shownParks.slice(n, n + PAGE).map(x => stdRow(x, true)).join("")); body.dataset.n = Math.min(n + PAGE, shownParks.length); moreRows(); }
function renderParks() {
  const list = rows().filter(r => !/^sys-/.test(r.id)).map(r => ({ r, c: calc(r) })).filter(x => matches(x.r, x.c)).map(x => x.r);   // sys-* are booking-system default rules, not campgrounds
  // one row per campground: a one-campground park summary, so the park columns and menus work unchanged
  let sums = list.map(sumOf);
  const f = SORTP[st.sort] || SORTP.name; sums.sort((a, b) => f(a, b) * st.dir);
  allParkSums = sums; sums = sums.filter(x => passCF(x, PCOL, st.cf)); shownParks = sums;
  // draw the first 120 rows; more are added as the table is scrolled near its end (drawing all ~970 at once made every tap slow)
  const body = $("#parksBody");
  body.innerHTML = sums.slice(0, PAGE).map(x => stdRow(x, true)).join("") || '<tr><td colspan="17" class="empty">No parks match these filters. Clear a filter to see more.</td></tr>';
  body.dataset.n = Math.min(PAGE, sums.length); moreRows();
  markFiltered("#parksTable", st.cf);
  $$("#parksTable thead th[data-k]").forEach(th => { const on = th.dataset.k === st.sort; if (on) th.setAttribute("aria-sort", st.dir > 0 ? "ascending" : "descending"); else th.removeAttribute("aria-sort"); });
  $("#parksCount").textContent = sums.length + " campgrounds in " + new Set(sums.map(x => x.p.key)).size + " parks";
  $("#parksSub").textContent = ALLPARKS.filter(p => !(p.rows || []).every(r => /^sys-/.test(r.id))).length + " parks and forests with " + BASE.filter(r => !/^sys-/.test(r.id)).length + " campground listings. Open date and time are for the first night of each campground's " + st.year + " season.";
  renderChips(); renderSugg(); renderSide(); renderKinds();
}
window.Saved && Saved.on(() => paintStars());
const KINDS = [["", "All"], ["nps", "National parks & monuments"], ["state", "State parks"], ["forest", "National forests"], ["fed", "BLM & Army Corps"]];
function renderKinds() { $("#kindTabs").innerHTML = KINDS.map(k => '<button type="button" data-kind="' + k[0] + '" aria-pressed="' + (st.kind === k[0]) + '">' + esc(k[1]) + " <small>" + (k[0] ? ALLPARKS.filter(p => p.kind === k[0]).length : ALLPARKS.length) + "</small></button>").join(""); }
const FILT = { kind: "Type", sys: "Booking site", region: "Region", avail: "Date available", season: "Season", month: "Month", peak: "Peak season", walk: "Walk-up", conf: "Data" };
const LAB = {
  kind: v => ({ nps: "National parks and monuments", state: "State parks", forest: "National forests", fed: "BLM, Army Corps and Reclamation" })[v], saved: v => v ? "Saved only" : "", des: v => v + (DES_FULL[v] ? " (" + DES_FULL[v] + ")" : ""), sys: v => SYSTEMS[v].name, region: v => v,
  avail: v => ({ open: "Already open", "7d": "Opens within 7 days", "30d": "Opens within 30 days", later: "Opens later", walk: "No advance booking" })[v], season: v => ({ on: "Open this month", year: "Year-round", seasonal: "Seasonal only" })[v],
  month: v => "Open in " + MONTHS[v - 1], peak: v => ({ on: "Peak this month", off: "Not peak this month", has: "Has a defined peak" })[v], walk: v => ({ any: "Walk-up available", none: "Reservation only", only: "Walk-up only" })[v],
  conf: v => ({ good: "Verified", check: "Needs checking", assumed: "Not yet researched" })[v]
};
function activeFilters() { const o = Object.keys(LAB).filter(k => st[k] && String(st[k]).trim()).map(k => ({ k, t: LAB[k](st[k]) })); if (st.q.trim()) o.unshift({ k: "q", t: "Search: " + st.q.trim() });
  Object.keys(st.cf).filter(k => st.cf[k] && st.cf[k].length).forEach(k => { const kept = [...new Set(allParkSums.filter(x => passCF(x, PCOL, st.cf, k)).map(PCOL[k]))].filter(v => !st.cf[k].includes(v));
    o.push({ k: "cf:" + k, t: colName("#parksTable", k) + ": " + (kept.length <= 2 ? kept.join(", ") || "none" : kept.length + " selected") }); });
  return o; }
const colName = (tbl, k) => $(tbl + ' thead th[data-k="' + k + '"] button').textContent;
function renderChips() {
  const a = activeFilters();
  $("#chips").innerHTML = a.map(x => '<button type="button" class="chip" data-k="' + x.k + '" aria-label="Remove filter: ' + esc(x.t) + '">' + esc(x.t) + " <i aria-hidden=\"true\">x</i></button>").join("") +
    (a.length ? '<button type="button" class="chip clrall" data-k="__all">Clear all</button>' : ""); $("#chips").hidden = !a.length;
  const fc = $("#fsCount"); if (fc) { const k = a.filter(x => x.k !== "q").length; fc.hidden = !k; fc.textContent = k; }
  const n = a.filter(x => x.k !== "q").length; $("#fCount").hidden = !n; $("#fCount").textContent = n;
}
const SUGG = [["avail", "30d", "Opening within 30 days"], ["walk", "any", "Walk-up available"], ["season", "on", "Open this month"], ["peak", "on", "Peak season this month"], ["walk", "none", "Reservation only"], ["conf", "good", "Verified data"]];
function renderSugg() { $("#sugg").innerHTML = SUGG.map(s => '<button type="button" class="sg" data-f="' + s[0] + '" data-v="' + s[1] + '" aria-pressed="' + (st[s[0]] === s[1]) + '">' + s[2] + "</button>").join(""); }
function renderSide() {
  const kinds = [["nps", "National parks and monuments"], ["state", "State parks"], ["forest", "National forests"], ["fed", "BLM, Army Corps and reservoirs"]];
  const cnt = k => ALLPARKS.filter(p => p.kind === k).length, regions = [...new Set(BASE.map(s => s.region))].sort();
  $("#sideGroups").innerHTML = '<div class="side-h">Browse</div>' + kinds.map(k => '<a class="side-l" href="#/" data-side="kind:' + k[0] + '"' + (R.v === "parks" && st.kind === k[0] ? ' aria-current="true"' : "") + ">" + k[1] + " <small>" + cnt(k[0]) + "</small></a>").join("") +
    '<div class="side-h">Regions</div>' + regions.map(r => '<a class="side-l" href="#/" data-side="region:' + esc(r) + '"' + (R.v === "parks" && st.region === r ? ' aria-current="true"' : "") + ">" + esc(r) + "</a>").join("");
}

// ---------- one park ----------
let selId = "";
const SORTC = Object.assign({}, SORTP, { name: (a, b) => a.r.name.localeCompare(b.r.name) });   // park page: Campground sorts by campground
let shownCamps = [];
function renderPark() {
  const p = ALLPARKS.find(x => x.key === R.key);
  if (!p) { $("#parkName").textContent = "Park not found"; $("#campBody").innerHTML = ""; $("#panel").innerHTML = ""; return; }
  const all = rows().filter(r => slug(r.park) === p.key);
  $("#crumbName").textContent = p.name; $("#parkName").textContent = p.name;
  const sys = [...new Set(all.map(r => SYSTEMS[r.system].name))].join(", ");
  $("#parkMeta").textContent = p.agency + ", " + p.region + ". Booked through " + sys + ". " + all.length + " campground" + (all.length === 1 ? "" : "s") + " listed.";
  const q = st.cq.trim().toLowerCase();
  const list = all.map(s => Object.assign(sumOf(s), { s, c: calc(s) })).filter(x => matches(x.s, x.c)).filter(x => (!q || x.s.name.toLowerCase().includes(q)) && cmodeOk(x));
  const f = SORTC[st.csort] || SORTC.name; list.sort((a, b) => f(a, b) * st.cdir); allCamps = list;
  const cf = campCF(); shownCamps = list.filter(x => passCF(x, CCOL, cf)); markFiltered("#campTable", cf);
  if (R.id && all.some(r => r.id === R.id)) selId = R.id;
  if (!shownCamps.some(x => x.s.id === selId)) selId = shownCamps.length ? shownCamps[0].s.id : "";
  $("#campBody").innerHTML = shownCamps.map(x => stdRow(x, false)).join("") || '<tr><td colspan="16" class="empty">No campgrounds match. Clear a filter or the search.</td></tr>';
  $("#campTable").classList.add("stack");
  $$("#campTable thead th[data-k]").forEach(th => { const on = th.dataset.k === st.csort; if (on) th.setAttribute("aria-sort", st.cdir > 0 ? "ascending" : "descending"); else th.removeAttribute("aria-sort"); });
  $$("#cMode button").forEach(b => b.setAttribute("aria-pressed", b.dataset.m === st.cmode));
  $("#cq").value = st.cq;
  $("#campCount").textContent = shownCamps.length + " of " + all.length + " campgrounds";
  $("#cClear").hidden = !Object.values(cf).some(v => v && v.length);
  renderPanel(shownCamps.find(x => x.s.id === selId));
}
function cmodeOk(x) { const m = monthOf(todayPT()); if (st.cmode === "open") return x.s.open && x.s.open.includes(m); if (st.cmode === "peak") return x.s.peak && x.s.peak.includes(m); if (st.cmode === "walk") return ["some", "only"].includes(x.s.walkup); return true; }
const edCell = (k, label, html, s) => '<td data-l="' + label + '" class="edc" tabindex="0" data-ed="' + k + '" title="Double-click to edit">' + html +
  '<button type="button" class="pen" data-cedit="' + k + '" aria-label="Edit ' + label.toLowerCase() + " for " + esc(s.name) + '"><svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M11.5 2.5l2 2L6 12l-2.6.6L4 10z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg></button></td>';

// ---------- detail panel with photo and editing ----------
let editing = false;
function renderPanel(x) {
  const el = $("#panel");
  if (!x) { el.innerHTML = '<div class="empty">Select a campground to see its details.</div>'; return; }
  const { s, c } = x, sys = SYSTEMS[s.system];
  if (editing) { el.innerHTML = '<div class="photo" id="photo"></div><div class="pn-b">' + editHtml(s) + "</div>"; loadPhoto(s.id); return; }
  const src = [...((window.ALERTS || {})[s.id] || []).map(a => ({ u: a.u, t: "Notes: " + a.u.replace(/^https?:\/\/(www\.)?/, "").split(/[/?]/)[0] + " (checked " + isoMdy(window.ALERTS_CHECKED || todayPT()) + ")" })), ...s.sources].map(r => '<li><a href="' + esc(r.u) + '" target="_blank" rel="noopener">' + esc(r.t) + "</a></li>").join("");
  const verify = s.check.length ? esc(s.check.join(", ")) : "";
  const sx = Object.assign(sumOf(s), { s, c });
  const dl = [["Park", esc(s.park)], ...stdFields(sx).filter(f => f[0] !== "stay" || stayOn()).map(([k, l, h]) => [l, h]),
    ["Saved", starHtml(s).replace("data-star", 'data-star data-sid="' + esc(s.id) + '"') + (window.Saved && Saved.isCamp(s.id) ? "On your saved list (dashboard)" : "Star to add to your saved list")],
    ["Season", openTxt(s) ? openCell(openTxt(s)) + (s.openNote ? "<small>" + esc(s.openNote) + "</small>" : "") : NV],
    ["Peak season", peakTxt(s) ? peakCell(peakTxt(s)) + (s.peakNote ? "<small>" + esc(s.peakNote) + "</small>" : "") : NV],
    ["Walk-up", s.walkup ? esc(WALK[s.walkup]) + (s.walkupNote ? "<small>" + esc(s.walkupNote) + "</small>" : "") : NV],
    ["Release rule", esc(ruleTxt(s))]
  ];
  if (verify) dl.push(["To verify", verify]);
  dl.push(["Data", '<span class="dtl ' + CONF[s.conf][1] + '">' + esc(confLabel(s)) + "</span>" + (s.edited ? ' <span class="tag edit">Edited locally</span>' : "")]);
  el.innerHTML = '<div class="photo" id="photo"></div><div class="pn-b"><div><h2>' + esc(s.name) + '</h2><p class="sub">' + esc(s.park) + "</p></div>" +
    '<dl class="dl">' + dl.map(d => "<div><dt>" + d[0] + "</dt><dd>" + d[1] + "</dd></div>").join("") + "</dl>" +
    '<div class="pn-act">' + (c.at && c.status === "later" ? '<button type="button" class="btn primary" data-act="remind">Remind me</button>' : "") + '<button type="button" class="btn" data-act="edit">Edit details</button>' + (sys.url ? '<a class="btn" href="' + esc(sys.url) + '" target="_blank" rel="noopener">Booking site</a>' : "") + "</div>" +
    '<div><h3>Sources</h3><ul class="src">' + src + "</ul>" + (s.seasonSrc.length ? '<h3 class="h3s">Season, peak and sites (web search, ' + esc(isoMdy(String(window.DATA_SEASONS || todayPT()).slice(0, 10))) + ')</h3><ul class="src">' +
      s.seasonSrc.map(r => "<li>" + (r.u ? '<a href="' + esc(r.u) + '" target="_blank" rel="noopener">' + esc(r.t) + "</a>" : esc(r.t)) + "</li>").join("") + "</ul>" : "") + "</div></div>";
  loadPhoto(s.id);
}
function editHtml(s) {
  const mo = (name, arr) => '<div class="months">' + MON3.map((m, i) => '<label><input type="checkbox" name="' + name + '" value="' + (i + 1) + '"' + (arr && arr.includes(i + 1) ? " checked" : "") + "> " + m + "</label>").join("") + "</div>";
  const r = s.rule;
  return '<form class="ed" id="edForm" data-id="' + esc(s.id) + '"><h2>Edit ' + esc(s.name) + "</h2>" +
    "<fieldset><legend>Season (open months)</legend>" + mo("open", s.open) + '<label>Season note<input type="text" name="openNote" value="' + esc(s.openNote) + '"></label></fieldset>' +
    "<fieldset><legend>Peak season</legend>" + mo("peak", s.peak) + '<label>Peak note<input type="text" name="peakNote" value="' + esc(s.peakNote) + '"></label></fieldset>' +
    '<fieldset><legend>Walk-up</legend><label>Walk-up sites<select name="walkup"><option value="">Not known</option><option value="none"' + (s.walkup === "none" ? " selected" : "") + '>Reservation only</option><option value="some"' + (s.walkup === "some" ? " selected" : "") + '>Some walk-up</option><option value="only"' + (s.walkup === "only" ? " selected" : "") + '>Walk-up only</option></select></label><label>Walk-up note<input type="text" name="walkupNote" value="' + esc(s.walkupNote) + '"></label></fieldset>' +
    '<fieldset><legend>Release rule</legend><label>Type<select name="rkind"><option value="rolling"' + (r.kind === "rolling" ? " selected" : "") + '>Rolling (months ahead, daily)</option><option value="days"' + (r.kind === "days" ? " selected" : "") + '>Rolling (days ahead)</option><option value="monthly"' + (r.kind === "monthly" ? " selected" : "") + '>Monthly block</option><option value="none"' + (r.kind === "none" ? " selected" : "") + '>No advance booking</option></select></label>' +
    '<div class="r2"><label>Months or days ahead<input type="number" name="rn" min="0" max="400" value="' + (r.kind === "rolling" ? r.months : r.kind === "days" ? r.days : r.kind === "monthly" ? r.monthsAhead : "") + '"></label><label>Release time (Pacific)<input type="text" name="rtime" value="' + esc(r.time || "07:00") + '" placeholder="07:00"></label></div>' +
    '<label>Block starts on day (monthly only)<input type="number" name="rblock" min="1" max="28" value="' + (r.blockStart || 15) + '"></label></fieldset>' +
    '<label>Notes<textarea name="notes" rows="3">' + esc(s.notes) + '</textarea></label><div class="pn-act"><button type="submit" class="btn primary">Save</button><button type="button" class="btn" data-act="cancel">Cancel</button><button type="button" class="btn danger" data-act="reset">Reset to source</button></div></form>';
}
let lastEdit = null;
function commitEdit(id, next) {
  const base = BASE.find(b => b.id === id); lastEdit = { id, prev: edits[id] ? JSON.parse(JSON.stringify(edits[id])) : null };
  const diff = {}; Object.keys(next).forEach(k => { if (JSON.stringify(next[k] ?? null) !== JSON.stringify(base[k] ?? null)) diff[k] = next[k]; });
  if (Object.keys(diff).length) { diff.conf = base.conf === "assumed" ? "check" : base.conf; diff.updated = todayPT(); diff.check = base.check.filter(c => !["season", "peak", "walkup", "rule"].includes(c) || !(c === "season" && next.open) ); edits[id] = diff; } else delete edits[id];
  store.set("cc-edits", edits); return Object.keys(diff).length > 0;
}
function undoEdit() { if (!lastEdit) return; const { id, prev } = lastEdit; lastEdit = null; if (prev) edits[id] = prev; else delete edits[id]; store.set("cc-edits", edits); toast("Undone."); render(); }
function saveEdit(form) {
  const id = form.dataset.id, fd = new FormData(form), g = n => fd.get(n);
  const months = n => { const a = fd.getAll(n).map(Number).sort((x, y) => x - y); return a.length ? a : null; };
  const kind = g("rkind"), rn = +g("rn") || 0, time = /^\d{1,2}:\d{2}$/.test(g("rtime")) ? g("rtime").padStart(5, "0") : "07:00";
  const rule = kind === "rolling" ? { kind, months: rn || 6, time } : kind === "days" ? { kind, days: rn || 7, time } : kind === "monthly" ? { kind, blockStart: +g("rblock") || 15, monthsAhead: rn || 5, time } : { kind: "none" };
  const next = { open: months("open"), openNote: g("openNote").trim(), peak: months("peak"), peakNote: g("peakNote").trim(), walkup: g("walkup") || null, walkupNote: g("walkupNote").trim(), rule, notes: g("notes").trim() };
  const changed = commitEdit(id, next); editing = false; undoToast(changed ? "Saved. Marked as edited on this device." : "No changes.", changed); render();
}

// ---------- photos (IndexedDB, this browser only) ----------
const photoDB = () => new Promise((res, rej) => { const r = indexedDB.open("cc-photos", 1); r.onupgradeneeded = () => r.result.createObjectStore("p"); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
const dbGet = id => photoDB().then(db => new Promise(res => { const q = db.transaction("p").objectStore("p").get(id); q.onsuccess = () => res(q.result || null); q.onerror = () => res(null); })).catch(() => null);
const dbSet = (id, v) => photoDB().then(db => new Promise((res, rej) => { const t = db.transaction("p", "readwrite"); v ? t.objectStore("p").put(v, id) : t.objectStore("p").delete(id); t.oncomplete = res; t.onerror = () => rej(t.error); }));
function shrink(file) {
  return new Promise((res, rej) => { const img = new Image(), u = URL.createObjectURL(file); img.onload = () => { const k = Math.min(1, 1000 / Math.max(img.width, img.height)), c = document.createElement("canvas"); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(u); res(c.toDataURL("image/jpeg", 0.82)); }; img.onerror = () => rej(new Error("That file is not an image")); img.src = u; });
}
async function loadPhoto(id) {
  const box = $("#photo"); if (!box) return; const url = await dbGet(id); if (!$("#photo") || selId !== id) return;
  box.innerHTML = url ? '<img alt="Photo of the campground" src="' + url + '"><div class="photo-act"><label class="btn sm file">Replace<input type="file" accept="image/*" data-photo="' + esc(id) + '" hidden></label><button type="button" class="btn sm" data-act="rmphoto">Remove</button></div>' :
    '<div class="photo-empty"><span>No photo yet</span><label class="btn sm file">Add a photo<input type="file" accept="image/*" data-photo="' + esc(id) + '" hidden></label></div>';
}

// ---------- natural-language search: turns a phrase into filters ----------
const REGIONS = { "channel islands": "Channel Islands", "central valley": "Central Valley", "southern california": "Southern California", "north coast": "North Coast", "central coast": "Central Coast", "bay area": "Bay Area", "sierra nevada": "Sierra Nevada", "sierra": "Sierra Nevada", "oregon coast": "Oregon Coast", "columbia river gorge": "Columbia River Gorge", "columbia gorge": "Columbia River Gorge", "willamette valley": "Willamette Valley & Portland", "portland": "Willamette Valley & Portland", "central oregon": "Central Oregon & Cascades", "eastern oregon": "Eastern Oregon", "southern oregon": "Southern Oregon", "cascades": "Cascades", "desert": "Desert" };
function interpret(text) {
  let t = " " + text.toLowerCase().replace(/[?!.]/g, " ") + " ", set = {};
  const take = re => { const m = t.match(re); if (m) { t = t.replace(re, " "); return m; } return null; };
  if (take(/ reservations? only /)) set.walk = "none";
  if (take(/ walk[- ]?ups?(?: only)? | first[- ]come(?:,? first[- ]served)? | no reservations? needed /)) set.walk = "any";
  if (take(/ peak(?: season)? /)) set.peak = "on";
  if (take(/ year[- ]round /)) set.season = "year";
  if (take(/ in season | open this month | open now /)) set.season = "on";
  if (take(/ already open | open now | bookable now /)) set.avail = "open";
  if (take(/ (?:opens?|opening) (?:soon|this week|within (?:a|1) week) /)) set.avail = "7d";
  if (take(/ (?:opens?|opening) (?:this|next) month | within 30 days | opening soon /)) set.avail = "30d";
  if (take(/ verified /)) set.conf = "good";
  if (take(/ state parks? | state beaches? /)) set.kind = "state"; else if (take(/ national forests? | forests? /)) set.kind = "forest"; else if (take(/ national parks? | nps /)) set.kind = "nps";
  if (take(/ recreation\.gov /)) set.sys = "rec"; if (take(/ reservecalifornia | reserve california /)) set.sys = "rc"; if (take(/ oregon state parks? | reserveamerica | reserve america /)) set.sys = "osp";
  Object.keys(REGIONS).forEach(k => { if (take(new RegExp(" " + k + " "))) set.region = REGIONS[k]; });
  let m = take(/ (20\d\d) /); if (m && SEASON_YEARS.includes(+m[1])) set.year = +m[1];
  m = take(/ (jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)(?: (\d{1,2}))?(?:,? (\d{4}))? /);
  if (m) { set.month = String(MON3.findIndex(x => x.toLowerCase() === m[1].slice(0, 3)) + 1); if (m[3] && SEASON_YEARS.includes(+m[3])) set.year = +m[3]; }
  const stop = / (sites?|campgrounds?|campsites?|camping|for|in|on|the|a|an|with|and|at|near|show|me|find|that|are|is|have|has|available|options?|parks?) /g;
  const rest = t.replace(stop, " ").replace(stop, " ").replace(/\s+/g, " ").trim();
  return { set, rest };
}
function applyAsk(text) {
  const { set, rest } = interpret(text), keys = Object.keys(set);
  keys.forEach(k => { st[k] = set[k]; if (k === "year") $("#year").value = st.year; });
  st.q = rest; syncFields(); persist(); if (R.v !== "parks") nav("#/"); else render();
  if (keys.length) toast("Applied " + keys.map(k => k === "year" ? set[k] + " season" : LAB[k] ? LAB[k](set[k]) : k).join(", "));
}

// ---------- events ----------
$("#ask").addEventListener("submit", e => { e.preventDefault(); if (R.v === "permits" && CC.permitSearch) CC.permitSearch($("#q").value); else applyAsk($("#q").value); });
$("#q").addEventListener("input", e => { if (R.v === "permits" && CC.permitSearch) { CC.permitSearch(e.target.value); return; } if (!e.target.value.trim() && st.q) { st.q = ""; persist(); render(); } });
$("#sugg").addEventListener("click", e => { const b = e.target.closest(".sg"); if (!b) return; const k = b.dataset.f; st[k] = st[k] === b.dataset.v ? "" : b.dataset.v; persist(); syncFields(); render(); });
$("#chips").addEventListener("click", e => { const c = e.target.closest(".chip"); if (!c) return; if (c.dataset.k === "__all") { $("#clear").click(); return; } if (c.dataset.k.startsWith("cf:")) { delete st.cf[c.dataset.k.slice(3)]; persist(); render(); return; } st[c.dataset.k] = ""; if (c.dataset.k === "q") $("#q").value = ""; syncFields(); persist(); render(); });
$("#sideGroups").addEventListener("click", e => { const a = e.target.closest("[data-side]"); if (!a) return; e.preventDefault(); const [k, v] = a.dataset.side.split(":"); st.kind = k === "kind" ? (st.kind === v ? "" : v) : st.kind; st.region = k === "region" ? (st.region === v ? "" : v) : st.region; syncFields(); persist(); nav("#/"); });
const FIELD = { fSaved: "saved", fDes: "des", fSys: "sys", fRegion: "region", fAvail: "avail", fSeason: "season", fMonth: "month", fPeak: "peak", fWalk: "walk", fConf: "conf" };
Object.keys(FIELD).forEach(id => { $("#" + id).onchange = e => { st[FIELD[id]] = e.target.value; persist(); render(); }; });
$("#kindTabs").addEventListener("click", e => { const b = e.target.closest("[data-kind]"); if (!b) return; st.kind = b.dataset.kind; persist(); render(); });
$("#fName").addEventListener("input", e => { st.q = e.target.value; $("#q").value = st.q; persist(); render(); });
$("#fUnk").onchange = e => { st.unk = e.target.checked; persist(); render(); };
// your dates: arrival + nights; the "For your dates" column flags each campground for that stay
{ const a = $("#sArr"), n = $("#sN"); if (a) {
  const t = new Date(), iso = d => d.toISOString().slice(0, 10); a.min = iso(t); const mx = new Date(t); mx.setDate(mx.getDate() + 365); a.max = iso(mx);
  if (st.arr && st.arr < todayPT()) st.arr = ""; a.value = st.arr || ""; n.value = String(st.nn || 2);
  const nights = () => new Promise(ok => { if (window.OPEN_NIGHTS) return ok(); const sc = document.createElement("script"); sc.src = "data/open-nights.js"; sc.onload = ok; sc.onerror = ok; document.body.appendChild(sc); });
  const go = () => { st.arr = a.value || ""; st.nn = +n.value || 1; persist(); if (st.arr) nights().then(render); else render(); };
  if (st.arr) nights().then(render);
  a.addEventListener("change", go); n.addEventListener("change", go); } }
$("#clear").onclick = () => { Object.values(FIELD).concat("q", "kind").forEach(k => st[k] = ""); st.cf = {}; st.arr = ""; if ($("#sArr")) $("#sArr").value = ""; $("#q").value = ""; syncFields(); persist(); render(); };
$("#year").onchange = e => { st.year = +e.target.value; persist(); paintYear(); render(); };
$("#tz").onchange = e => { st.tz = e.target.value; persist(); render(); };
$$("#parksTable thead th[data-k] button").forEach(b => b.onclick = () => { const k = b.closest("th").dataset.k; if (st.sort === k) st.dir = -st.dir; else { st.sort = k; st.dir = 1; } persist(); render(); });
$$("#campTable thead th[data-k] button").forEach(b => b.onclick = () => { const k = b.closest("th").dataset.k; if (st.csort === k) st.cdir = -st.cdir; else { st.csort = k; st.cdir = 1; } persist(); render(); });
$("#parksBody").addEventListener("click", e => { if (e.target.closest("[data-star],.donebox")) return; const tr = e.target.closest("tr[data-park]"); if (tr && !e.target.closest("a")) nav("#/park/" + tr.dataset.park + "/" + tr.dataset.id); });
$("#campBody").addEventListener("click", e => { const pen = e.target.closest("[data-cedit]"); if (pen) { openEditor(pen.closest("tr").dataset.id, pen.dataset.cedit, pen.closest("td")); return; } const b = e.target.closest("[data-pick]"); const tr = e.target.closest("tr[data-id]"); const id = b ? b.dataset.pick : tr && tr.dataset.id; if (!id) return; selId = id; editing = false;
  $$("#campBody tr[data-id]").forEach(r => { const on = r.dataset.id === id; r.classList.toggle("sel", on); const p = r.querySelector("[data-pick]"); p && p.setAttribute("aria-pressed", on); });   // no redraw, so a double-click can land on the same cell
  renderPanel(shownCamps.find(x => x.s.id === id)); });
$("#cq").addEventListener("input", e => { st.cq = e.target.value; persist(); const pos = e.target.selectionStart; render(); const i = $("#cq"); i.focus(); i.setSelectionRange(pos, pos); });
$("#cMode").addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; st.cmode = b.dataset.m; persist(); render(); });
$("#panel").addEventListener("click", e => {
  const a = e.target.closest("[data-act]"); if (!a) return; const x = shownCamps.find(r => r.s.id === selId); if (!x) return;
  if (a.dataset.act === "edit") { editing = true; renderPanel(x); }
  else if (a.dataset.act === "cancel") { editing = false; renderPanel(x); }
  else if (a.dataset.act === "reset") { delete edits[selId]; store.set("cc-edits", edits); editing = false; toast("Reset to the original data."); render(); }
  else if (a.dataset.act === "remind") { download("remind-" + x.s.id + ".ics", ics("Book " + x.s.name + " (opens for " + fmtShort(x.c.from) + ")", x.c.at, x.s.park + ". " + E.ruleText(x.s.rule) + ". Log in 15 minutes early.", SYSTEMS[x.s.system].url), "text/calendar"); toast("Reminder saved. It rings 15 minutes before."); }
  else if (a.dataset.act === "rmphoto") { dbSet(selId, null).then(() => loadPhoto(selId)); }
});
$("#panel").addEventListener("submit", e => { if (e.target.id === "edForm") { e.preventDefault(); saveEdit(e.target); } });
$("#panel").addEventListener("change", e => { const f = e.target.closest("[data-photo]"); if (!f || !f.files[0]) return; shrink(f.files[0]).then(u => dbSet(f.dataset.photo, u)).then(() => { loadPhoto(f.dataset.photo); toast("Photo saved on this device."); }).catch(err => toast(err.message || "Could not save the photo.")); });
$("#csv").onclick = () => {
  const txt = h => { const d = document.createElement("div"); d.innerHTML = h; return d.textContent.trim(); };
  const head = ["Park", "Campground", "Type", "City", "Region", "First date of season (" + st.year + ")", "Bookable", "Released through", "Next release date", "Next release time (" + (st.tz === "pt" ? "Pacific" : "local") + ")", "Last date of season (" + st.year + ")", "How it opens", "Booking site", "Number of sites"];
  const out = []; shownParks.forEach(x => { const r = x.r; out.push([splitName(r.park).name, r.name, desOf(r.park), r.city || "Not found", x.p.region, txt(edgeCell(r, "first")), bookYN(r), txt(thruCell(r)), txt(nextRelCell(r, "date")), txt(nextRelCell(r, "time")), txt(edgeCell(r, "last")), shortRule(r), SYSTEMS[r.system].name, sitesTxt(r) || "Not found"]); });
  download("california-campsite-release-dates.csv", [head].concat(out).map(r => r.map(v => '"' + String(v ?? "").replace(/"/g, '""') + '"').join(",")).join("\r\n"), "text/csv");
};
if (document.documentElement.classList.contains("embed")) window.addEventListener("storage", e => { if (e.key !== "theme") return; let t = null; try { t = JSON.parse(e.newValue); } catch (x) {} if (t === "light" || t === "dark") document.documentElement.dataset.theme = t; else delete document.documentElement.dataset.theme; });   // follow the site's theme
$("#themeBtn").onclick = () => { const cur = document.documentElement.dataset.theme || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"), nx = cur === "dark" ? "light" : "dark"; document.documentElement.dataset.theme = nx; store.set("cc-theme", nx); };
const openNav = () => { $("#side").classList.add("open"); $("#scrim").hidden = false; $("#menuBtn").setAttribute("aria-expanded", "true"); };
function closeNav() { $("#side").classList.remove("open"); $("#scrim").hidden = true; $("#menuBtn").setAttribute("aria-expanded", "false"); }
$("#menuBtn").onclick = openNav; $("#scrim").onclick = closeNav;
document.addEventListener("keydown", e => { if (e.key === "Escape") closeNav(); });
// data page
function renderData() {
  const n = Object.keys(edits).length; $("#editSummary").textContent = n ? n + " campground" + (n > 1 ? "s" : "") + " edited on this device." : "No edits yet. Open a campground and choose Edit details to correct a date, season or note.";
  $("#aboutDate").textContent = isoMdy(window.DATA_CHECKED);
}
$("#exportEdits").onclick = () => { download("campsite-edits.json", JSON.stringify({ app: "california-camping", v: 1, savedAt: new Date().toISOString(), edits }, null, 1), "application/json"); };
$("#importEdits").onchange = async e => { const f = e.target.files[0]; if (!f) return; try { const d = JSON.parse(await f.text()); if (d.app !== "california-camping" || typeof d.edits !== "object") throw 0; if (!confirm("Replace your current edits with the " + Object.keys(d.edits).length + " in this file?")) return; edits = d.edits; store.set("cc-edits", edits); toast("Edits imported."); render(); } catch (err) { alert("That file is not an edits export from this site. Nothing changed."); } finally { e.target.value = ""; } };
$("#resetEdits").onclick = () => { if (!Object.keys(edits).length) return; if (confirm("Remove all " + Object.keys(edits).length + " edits and go back to the original data?")) { edits = {}; store.set("cc-edits", edits); toast("All edits removed."); render(); } };

// ---------- column menus: sort, search the values, tick which ones to show ----------
function markFiltered(tbl, cf) { $$(tbl + " thead th[data-k]").forEach(th => th.classList.toggle("filtered", !!(cf[th.dataset.k] && cf[th.dataset.k].length))); }
let M = null;
const FINE = matchMedia("(pointer:fine)");
const MENU_HTML = '<div class="cm-sort"><button type="button" data-cm="asc">Sort A → Z</button><button type="button" data-cm="desc">Sort Z → A</button></div>' +
    '<div class="cm-h">Filter by values</div><div class="cm-sa"><button type="button" data-cm="all">Select all</button><button type="button" data-cm="none">Clear</button><span class="cm-n"></span></div>' +
    '<input type="search" class="cm-q" placeholder="Search" aria-label="Search values"><ul class="cm-l"></ul>' +
    '<div class="cm-f"><button type="button" class="btn" data-cm="reset">Clear filter</button><button type="button" class="btn primary" data-cm="ok">Done</button></div>';
const menu = document.createElement("div"); menu.className = "cmenu"; menu.hidden = true; menu.setAttribute("role", "dialog"); document.body.appendChild(menu);
function place(el, anchor, maxW = 300) {
  const r = anchor.getBoundingClientRect(), w = Math.min(maxW, innerWidth - 16); el.style.width = w + "px";
  el.style.left = Math.max(8, Math.min(r.left, innerWidth - w - 8)) + "px";
  const h = el.offsetHeight, below = r.bottom + 4, above = r.top - 4 - h;   // under the cell if it fits, else above it, else as low as fits
  el.style.top = (below + h <= innerHeight - 8 ? below : above >= 8 ? above : Math.max(8, innerHeight - 8 - h)) + "px";
}
function openMenu(tbl, k, btn, ext) {
  if (ext) {          // another view's table (Permits): it supplies the values and what OK and Sort do
    M = { ext, k, btn, hidden: new Set(ext.hidden || []), vals: ext.vals };
    menu.setAttribute("aria-label", "Sort and filter " + ext.label);
    menu.innerHTML = MENU_HTML; drawMenu(); menu.hidden = false; place(menu, btn); if (FINE.matches) menu.querySelector(".cm-q").focus(); return;
  }
  const park = tbl === "p", cols = park ? PCOL : CCOL, cf = park ? st.cf : campCF(), src = park ? allParkSums : allCamps, cnt = new Map();
  src.filter(x => passCF(x, cols, cf, k)).forEach(x => { const v = cols[k](x); cnt.set(v, (cnt.get(v) || 0) + 1); });
  (cf[k] || []).forEach(v => { if (!cnt.has(v)) cnt.set(v, 0); });
  M = { park, k, btn, cf, hidden: new Set(cf[k] || []), vals: [...cnt].sort((a, b) => String(a[0]).localeCompare(String(b[0]), undefined, { numeric: true })) };
  menu.setAttribute("aria-label", "Sort and filter " + colName(park ? "#parksTable" : "#campTable", k));
  menu.innerHTML = MENU_HTML;
  drawMenu(); menu.hidden = false; place(menu, btn); if (FINE.matches) menu.querySelector(".cm-q").focus();
}
const menuShown = () => { const q = menu.querySelector(".cm-q").value.trim().toLowerCase(); return M.vals.map((v, i) => [v, i]).filter(([v]) => !q || String(v[0]).toLowerCase().includes(q)); };
function drawMenu() {
  const sh = menuShown();
  menu.querySelector(".cm-l").innerHTML = sh.map(([[v, n], i]) => '<li><label><input type="checkbox" value="' + i + '"' + (M.hidden.has(v) ? "" : " checked") + "><span>" + esc(v || "(blank)") + "</span><em>" + n + '</em></label><button type="button" class="cm-only" data-only="' + i + '">only</button></li>').join("") || '<li class="cm-none">No matches</li>';
  menu.querySelector(".cm-n").textContent = M.vals.filter(([v]) => !M.hidden.has(v)).length + " of " + M.vals.length;
}
function applyMenu() {          // filter as you tick: no OK needed
  if (!M) return; const hid = [...M.hidden];
  if (M.ext) { M.ext.apply(hid); return; }
  if (hid.length) M.cf[M.k] = hid; else delete M.cf[M.k]; persist(); render();
}
function closeMenu(focus) { if (menu.hidden) return; menu.hidden = true; if (focus && M) M.btn.focus(); M = null; }
menu.addEventListener("input", e => { if (e.target.matches(".cm-q")) drawMenu(); });
menu.addEventListener("keydown", e => { if (e.key === "Enter" && e.target.matches(".cm-q")) { e.preventDefault(); menu.querySelector('[data-cm="ok"]').click(); } });
menu.addEventListener("change", e => { const c = e.target; if (c.type !== "checkbox") return; const v = M.vals[+c.value][0]; c.checked ? M.hidden.delete(v) : M.hidden.add(v); drawMenu(); applyMenu(); });
menu.addEventListener("click", e => {
  const o = e.target.closest("[data-only]"); if (o) { const keep = M.vals[+o.dataset.only][0]; M.hidden = new Set(M.vals.map(x => x[0]).filter(v => v !== keep)); drawMenu(); applyMenu(); return; }
  const b = e.target.closest("[data-cm]"); if (!b) return; const a = b.dataset.cm;
  if (a === "all" || a === "none") { menuShown().forEach(([[v]]) => a === "all" ? M.hidden.delete(v) : M.hidden.add(v)); drawMenu(); applyMenu(); return; }
  if (a === "reset") { M.hidden = new Set(); drawMenu(); applyMenu(); }
  if (M.ext) { const x = M.ext, btn = M.btn; closeMenu(); if (a === "asc" || a === "desc") x.sort(a === "asc" ? 1 : -1); btn.focus(); return; }
  if (a === "asc" || a === "desc") { if (M.park) { st.sort = M.k; st.dir = a === "asc" ? 1 : -1; } else { st.csort = M.k; st.cdir = a === "asc" ? 1 : -1; } }
  if (a === "ok" || a === "reset") { if (M.hidden.size) M.cf[M.k] = [...M.hidden]; else delete M.cf[M.k]; }
  const btn = M.btn; closeMenu(); if (a !== "cancel") { persist(); render(); }
  const again = $((btn.closest("table").id ? "#" + btn.closest("table").id : "") + ' thead th[data-k="' + btn.closest("th").dataset.k + '"] .fb'); (again || btn).focus();
});
document.addEventListener("mousedown", e => { if (!menu.hidden && !menu.contains(e.target) && !e.target.closest(".fb")) closeMenu(); if (!ed.hidden && !ed.contains(e.target) && !e.target.closest("[data-cedit]")) closeEditor(); });
document.addEventListener("keydown", e => {
  if (e.key === "Escape") { if (!menu.hidden) closeMenu(true); if (!ed.hidden) closeEditor(true); }
  if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === "z" && lastEdit && !e.target.closest("input,textarea,select")) { e.preventDefault(); undoEdit(); }
});
["#parksTable", "#campTable"].forEach(t => $$(t + " thead th[data-k]").forEach(th => {
  th.insertAdjacentHTML("beforeend", '<button type="button" class="fb" aria-haspopup="dialog" aria-label="Sort and filter ' + esc(th.textContent.trim()) + '">▾</button>');
  th.querySelector(".fb").onclick = e => { e.stopPropagation(); const open = !menu.hidden && M && M.btn === e.currentTarget; closeMenu(); if (!open) openMenu(t === "#parksTable" ? "p" : "c", th.dataset.k, e.currentTarget); };
}));
$("#cClear").onclick = () => { st.ccf = { park: R.key, f: {} }; persist(); render(); };

// ---------- edit a campground cell in place (double-click, Enter or the pencil): Season, Peak season, Walk-up ----------
const ed = document.createElement("div"); ed.className = "cmenu ced"; ed.hidden = true; ed.setAttribute("role", "dialog"); document.body.appendChild(ed);
let ET = null;
function openEditor(id, k, td) {
  closeMenu(); const s = eff(BASE.find(b => b.id === id)); ET = { id, k, td };
  const mo = arr => '<div class="months">' + MON3.map((m, i) => '<label><input type="checkbox" name="m" value="' + (i + 1) + '"' + (arr && arr.includes(i + 1) ? " checked" : "") + "> " + m + "</label>").join("") + "</div>";
  const title = { season: "Season (open months)", peak: "Peak season", walk: "Walk-up" }[k];
  ed.setAttribute("aria-label", title + ", " + s.name);
  ed.innerHTML = '<form class="ed-f"><div class="cm-h">' + esc(title) + " · " + esc(s.name) + "</div>" +
    (k === "walk" ? '<label class="field">Walk-up sites<select name="walkup"><option value="">Not known</option>' + Object.keys(WALK).map(w => '<option value="' + w + '"' + (s.walkup === w ? " selected" : "") + ">" + WALK[w] + "</option>").join("") + "</select></label>" +
      '<label class="field">Note<input type="text" name="note" value="' + esc(s.walkupNote) + '"></label>'
    : mo(k === "season" ? s.open : s.peak) + '<div class="cm-sa"><button type="button" data-ea="all">All year</button><button type="button" data-ea="none">Not known</button></div>' +
      '<label class="field">Note<input type="text" name="note" value="' + esc(k === "season" ? s.openNote : s.peakNote) + '"></label>') +
    '<div class="cm-f"><button type="button" class="btn" data-ea="cancel">Cancel</button><button type="submit" class="btn primary">Save</button></div></form>';
  ed.hidden = false; place(ed, td, 360); (ed.querySelector("select,input")).focus();
}
function closeEditor(focus) { if (ed.hidden) return; ed.hidden = true; const t = ET; ET = null; if (focus && t) { const c = $('#campBody tr[data-id="' + CSS.escape(t.id) + '"] [data-ed="' + t.k + '"]'); c && c.focus(); } }
ed.addEventListener("click", e => { const b = e.target.closest("[data-ea]"); if (!b) return; const a = b.dataset.ea;
  if (a === "cancel") closeEditor(true); else ed.querySelectorAll('input[name="m"]').forEach(c => c.checked = a === "all"); });
ed.addEventListener("submit", e => {
  e.preventDefault(); const fd = new FormData(e.target), { id, k } = ET, s = eff(BASE.find(b => b.id === id)), note = String(fd.get("note") || "").trim();
  const ms = fd.getAll("m").map(Number).sort((a, b) => a - b), cur = { open: s.open, openNote: s.openNote, peak: s.peak, peakNote: s.peakNote, walkup: s.walkup, walkupNote: s.walkupNote, rule: s.rule, notes: s.notes };
  if (k === "season") Object.assign(cur, { open: ms.length ? ms : null, openNote: note }); else if (k === "peak") Object.assign(cur, { peak: ms.length ? ms : null, peakNote: note }); else Object.assign(cur, { walkup: fd.get("walkup") || null, walkupNote: note });
  const before = JSON.stringify(edits[id] || null), changed = commitEdit(id, cur) || before !== JSON.stringify(edits[id] || null);
  closeEditor(); undoToast(changed ? "Saved. Marked as edited on this device." : "No changes.", changed); render();
  const c = $('#campBody tr[data-id="' + CSS.escape(id) + '"] [data-ed="' + k + '"]'); c && c.focus();
});
$("#campBody").addEventListener("dblclick", e => { const td = e.target.closest("td[data-ed]"); if (td) openEditor(td.closest("tr").dataset.id, td.dataset.ed, td); });
$("#campBody").addEventListener("keydown", e => { const td = e.target.closest("td[data-ed]"); if (td && e.target === td && (e.key === "Enter" || e.key === "F2")) { e.preventDefault(); openEditor(td.closest("tr").dataset.id, td.dataset.ed, td); } });

// ---------- setup and render ----------
function syncFields() { Object.keys(FIELD).forEach(id => $("#" + id).value = st[FIELD[id]] || ""); $("#fName").value = st.q; $("#fUnk").checked = st.unk !== false; $("#q").value = st.q; }
// filters: every filter box gets a clear (x) button while it is set, and on phones the column filters fold behind a "Column filters" button
const FXSEL = ".frow select, .frow input, #filters select, #fsheet select:not(#tz):not(#year):not(#sN), #cq";   // Nights always has a value: no clear (x)
function decorateFilters() {
  $$(FXSEL).forEach(el => {
    let x = el.nextElementSibling; if (!x || !x.classList.contains("fx")) {
      x = document.createElement("button"); x.type = "button"; x.className = "fx"; x.innerHTML = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3 3l6 6M9 3l-6 6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
      x.setAttribute("aria-label", "Clear " + (el.getAttribute("aria-label") || (el.closest("label") || {}).textContent || "filter").trim().split("\n")[0]);
      el.after(x); (el.parentElement).classList.add("fxw");
    }
    const on = el.type === "checkbox" ? false : String(el.value || "").trim() !== ""; el.classList.toggle("set", on); x.hidden = !on;
  });
  const n = ["fSaved", "fDes", "fRegion", "fSys", "fAvail", "fWalk", "fConf"].filter(id => $("#" + id) && $("#" + id).value).length + (st.q.trim() ? 1 : 0) + Object.keys(st.cf).filter(k => st.cf[k] && st.cf[k].length).length;
  const m = ["fSeason", "fMonth", "fPeak"].filter(id => $("#" + id) && $("#" + id).value).length, c = $("#fhCount"); if (c) { c.hidden = !(n + m); c.textContent = n + m; }
  document.body.classList.toggle("has-filt", n + m > 0 || !!st.kind);
}
document.addEventListener("click", e => { const x = e.target.closest(".fx"); if (!x) return; const el = x.previousElementSibling; if (!el) return;
  el.value = ""; el.dispatchEvent(new Event(el.tagName === "SELECT" ? "change" : "input", { bubbles: true })); decorateFilters(); });
document.addEventListener("input", e => { if (e.target.matches && e.target.matches(FXSEL)) decorateFilters(); });
$("#fToggle").addEventListener("click", () => { const t = $("#parksTable"), on = !t.classList.contains("fopen"); t.classList.toggle("fopen", on); $("#fToggle").setAttribute("aria-expanded", String(on));
  if (matchMedia("(max-width:700px)").matches) $("#filters").open = on; });   // phones: one Filters button opens every filter (column filters and season / month / peak)
// ---------- one settings panel (gear) on every screen size ----------
// The trip date, park type tabs, quick picks, every column filter and the season filters are moved into #fsheet on phones,
// and back to their places on wider screens. Their own event handlers keep working because the elements themselves move.
const PHONE = matchMedia("(max-width:700px)");
const FS_PARTS = [];
function fsPart(el, sec, label) { if (!el) return; const home = document.createComment("fs-home"); el.before(home); FS_PARTS.push({ el, home, sec, label }); }
fsPart($(".bar .when"), "when"); fsPart($("#kindTabs"), "type"); fsPart($("#sugg"), "quick");
["fSaved", "fDes", "fRegion", "fSys", "fAvail", "fWalk", "fConf"].forEach(id => { const el = $("#" + id); if (el) fsPart(el.parentElement, "cols", el.getAttribute("aria-label")); });
fsPart($("#filters .more-b"), "more"); fsPart($("#csv"), "data");
function fsPlace() {
  FS_PARTS.forEach(p => {
    if (PHONE.matches || p.sec !== "when") {          // desktops keep the trip date in the top bar; everything else lives in the settings panel
      const sec = $('#fsheet [data-s="' + p.sec + '"]'), host = p.sec === "cols" ? sec.querySelector(".fs-grid") : sec;
      if (p.label && !p.wrap) { p.wrap = document.createElement("label"); p.wrap.className = "fs-field"; p.wrap.innerHTML = "<span>" + esc(p.label) + "</span>"; }
      if (p.wrap) { p.wrap.append(p.el); host.append(p.wrap); } else host.append(p.el);
    } else p.home.after(p.el);
  });
}
fsPlace(); PHONE.addEventListener("change", () => { fsPlace(); fsOpen(false); });
function fsOpen(on) { $("#fsheet").hidden = !on; $("#fsScrim").hidden = !on; document.documentElement.classList.toggle("fs-on", on); $("#fsBtn").setAttribute("aria-expanded", String(on)); if (on) $("#fsX").focus(); }
$("#fsBtn").addEventListener("click", () => fsOpen(true));
// Park + Campground (or Permit) columns: pinned at the left by default; one tap lets them scroll away with the rest of the table
function setPin(on) { document.documentElement.classList.toggle("unpin", !on); const b = $("#pinBtn"); if (!b) return; b.setAttribute("aria-pressed", String(on));
  b.querySelector(".pin-t").textContent = on ? "Pinned" : "Unpinned";
  b.title = on ? "Park and Campground stay at the left while you scroll sideways. Tap to let them scroll away" : "Park and Campground scroll away with the table. Tap to keep them at the left"; }
setPin(store.get("cc-pin", true));
$("#pinBtn").addEventListener("click", () => { const on = document.documentElement.classList.contains("unpin"); store.set("cc-pin", on); setPin(on); });
["#fsX", "#fsDone", "#fsScrim"].forEach(id => $(id).addEventListener("click", () => fsOpen(false)));
$("#fsClear").addEventListener("click", () => $("#clear").click());
document.addEventListener("keydown", e => { if (e.key === "Escape" && !$("#fsheet").hidden) fsOpen(false); });
function fsDoneText() { const t = $("#parksCount") ? $("#parksCount").textContent : ""; const m = t.match(/^(\d[\d,]*) campgrounds?/); $("#fsDone").textContent = m ? "Show " + m[1] + " campground" + (m[1] === "1" ? "" : "s") : "Done"; }
function render() {
  if (R.v === "parks") renderParks(); else if (R.v === "park") { renderPark(); renderSide(); } else if (R.v === "data") renderData(); else renderSide();
  decorateFilters(); fsDoneText();
  CC.subs.forEach(f => { try { f(); } catch (e) {} });
}
// short screens (a phone on its side): swiping the table up hides the site header and the search row so only the table shows;
// swiping back down (or reaching the top) brings them back. Only here: on taller screens the bars always stay.
{ const SHORT = matchMedia("(max-height:500px)"), RM = matchMedia("(prefers-reduced-motion: reduce)"), H = document.documentElement; let last = 0, acc = 0, on = false;
  const par = () => { try { return window.parent !== window ? window.parent.document.body : null; } catch (e) { return null; } };
  const set = v => { if (v === on) return; on = v; H.classList.toggle("immersive", v); const b = par(); if (b) b.classList.toggle("immersive", v); };
  document.addEventListener("scroll", e => { const t = e.target; if (!t || !t.closest || !(t.closest(".tw") || t.id === "content")) return;
    if (!SHORT.matches || RM.matches) { set(false); return; }
    const y = t.scrollTop, d = y - last; last = y;
    if (y < 8) { acc = 0; set(false); return; }
    if (Math.sign(d) !== Math.sign(acc)) acc = 0; acc += d;
    if (acc > 40 && y > 60) set(true); else if (acc < -70) set(false); }, { capture: true, passive: true });
  SHORT.addEventListener("change", () => { if (!SHORT.matches) set(false); });
  window.addEventListener("hashchange", () => set(false)); }
const CC = { tzOpt, subs: [], colMenu: (k, btn, ext) => { const open = !menu.hidden && M && M.btn === btn; closeMenu(); if (!open) openMenu("x", k, btn, ext); }, st, fmtAt, fmtShort, fmtDate, fmtDay, fmtTime, splitName, countdown, ics, download, toast, todayPT, esc };
window.CC = CC;
$("#fMonth").insertAdjacentHTML("beforeend", MONTHS.map((m, i) => '<option value="' + (i + 1) + '">' + m + "</option>").join(""));
$("#fDes").insertAdjacentHTML("beforeend", [...new Set(BASE.map(s => desOf(s.park)).filter(Boolean))].sort().map(d => '<option value="' + esc(d) + '">' + esc(d) + (DES_FULL[d] ? " · " + esc(DES_FULL[d]) : "") + "</option>").join(""));
$("#fRegion").insertAdjacentHTML("beforeend", [...new Set(BASE.map(s => s.region))].sort().map(r => '<option value="' + esc(r) + '">' + esc(r) + "</option>").join(""));
$("#year").innerHTML = SEASON_YEARS.map(y => '<option value="' + y + '">' + y + "</option>").join(""); $("#year").value = st.year; paintYear(); $("#tz").value = st.tz; syncFields();
if (matchMedia("(min-width: 861px)").matches) $("#filters").open = activeFilters().some(x => x.k !== "q");
show();
setInterval(() => { $$("[data-cd]").forEach(el => { const t = +el.dataset.cd; const cd = countdown(new Date(t)); el.textContent = (el.dataset.pre || "") + (el.dataset.bare !== undefined ? cd.replace(/^in /, "") : cd); if (t <= Date.now()) render(); }); }, 1000);
window.__app = { st, calc, render, interpret };
// for the site's dashboard (same origin): search the campgrounds and read one campground's standard fields and next release
window.CampAPI = {
  list: () => rows().map(r => ({ id: r.id, name: r.name, park: r.park, city: r.city || "" })),
  info(id) { const r = rows().find(x => x.id === id); if (!r) return null;
    const tmp = document.createElement("div"), x = sumOf(r);
    const fields = stdFields(x).filter(f => f[0] !== "done" && (f[0] !== "stay" || stayOn())).map(([k, l, h]) => { tmp.innerHTML = h; tmp.querySelectorAll("small").forEach(e => e.prepend(" · ")); return [k, l, tmp.textContent.replace(/\s+/g, " ").trim()]; });
    const n = nextRel(r);
    return { id: r.id, name: r.name, park: r.park, key: slug(r.park), fields, next: n.at ? +n.at : null, nextNote: n.n || n.t || "", nextTime: n.at && r.rule.time ? fmtTime(n.at) : "" }; }
};
try { if (window.parent !== window) window.parent.dispatchEvent(new Event("campapi-ready")); } catch (e) {}
})();
