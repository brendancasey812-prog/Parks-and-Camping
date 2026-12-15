/* Permits & lotteries view. Uses the shared date and time-zone choice from app.js (window.CC) and the Pacific-time helpers in engine.js. */
(function () {
const E = window.Engine, CC = window.CC, PERMITS = window.PERMITS;
if (!CC || !PERMITS) return;
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = CC.esc;
const pad = n => String(n).padStart(2, "0");
const dow = iso => { const p = E.parseISO(iso); return new Date(Date.UTC(p.y, p.m - 1, p.d)).getUTCDay(); };
const at = (iso, time) => { const p = E.parseISO(iso), [h, m] = (time || "00:00").split(":").map(Number); return E.ptInstant(p.y, p.m, p.d, h, m); };
const inRange = (iso, v) => { if (!v) return true; const md = iso.slice(5); return v.from <= v.to ? md >= v.from && md <= v.to : md >= v.from || md <= v.to; };
const when = d => CC.fmtAt(d), day = iso => CC.fmtShort(iso);
const conf = { good: ["Confirmed", "good"], check: ["Needs checking", "check"] };

// ---------- compute one phase for the chosen date ----------
// the date each step is worked out for: the first day of the step's season in the chosen Year (today if that has passed)
const tripFor = p => {
  const d = CC.st.year + "-" + (p.valid ? p.valid.from : "01-01"), t = CC.todayPT(), x = d < t ? t : d;
  if (p.kind === "monthsBefore" && !p.valid) return E.addDays(t, Math.round(p.closeMonths * 30.44) + 10);
  if (p.kind !== "weekly") return x;
  let now = E.addDays(t, -dow(t));                        // this week's lottery
  if (p.leftover) { now = E.addDays(now, -7); while (at(E.addDays(now, 12), "09:00") > new Date()) now = E.addDays(now, -7); }   // the latest leftovers already on sale (Friday 9:00 AM, 12 days after their lottery opened)
  const cur = E.addDays(now, p.leadDays); return cur > x ? cur : x;
};
function compute(p, D, now) {
  D = tripFor(p);
  const r = { phase: p, open: null, close: null, extra: [], approx: false, projected: false, na: "" };
  if (p.kind !== "oneTime" && D < CC.todayPT()) { r.na = "That date has passed."; return r; }
  if (p.kind !== "oneTime" && !inRange(D.slice(0, 10), p.valid)) { r.na = "Outside this permit's usual season, so this step does not apply yet this year."; return r; }
  if (p.kind === "annual") {
    const Y = E.parseISO(D).y, mk = (x, def) => { const t = x.time || def, d = at(Y + "-" + pad(x.m) + "-" + pad(x.d), t); return p.et ? new Date(d.getTime() - 3 * 36e5) : d; };   // et: the times are Eastern
    r.open = mk(p.open, "00:00"); r.close = mk(p.close, "23:59"); r.approx = !(p.open.time && p.close.time); r.projected = Y > p.announced;
  } else if (p.kind === "daily") {
    const d = E.addDays(D, -p.daysBefore); r.open = at(d, p.open); r.close = at(d, p.close);
  } else if (p.kind === "weekly") {
    const base = E.addDays(D, -p.leadDays), sun = E.addDays(base, -dow(base)), sunY = E.parseISO(sun), md = pad(sunY.m) + "-" + pad(sunY.d);
    const ss = pad(p.seasonStart.m) + "-" + pad(p.seasonStart.d), se = pad(p.seasonEnd.m) + "-" + pad(p.seasonEnd.d);
    if (!(md >= ss || md <= se)) { r.na = "The weekly lottery does not run in that week (it runs mid-November to early May)."; return r; }
    r.cover = [E.addDays(sun, p.leadDays), E.addDays(sun, p.leadDays + 6)];
    if (p.leftover) { r.open = at(E.addDays(sun, 12), "09:00"); r.close = null; r.week = "From the lottery of " + day(sun) + " – " + day(E.addDays(sun, 6)); return r; }
    r.open = at(sun, "00:01"); r.close = at(E.addDays(sun, 6), "23:59"); r.week = day(sun) + " – " + day(E.addDays(sun, 6));
    r.extra = [["Results", at(E.addDays(sun, 8), "00:00"), true], ["Accept and pay by", at(E.addDays(sun, 11), "23:59"), true], ["Leftovers open", at(E.addDays(sun, 12), "09:00"), false]];
    r.approx = true;
  } else if (p.kind === "days") {
    r.open = at(E.addDays(D, -p.days), p.time || "00:00"); if (!p.time) r.approx = true;
  } else if (p.kind === "monthsBefore") {                                         // e.g. a drawing: apply from N months before arrival until M months before
    const a = E.parseISO(D.slice(0, 10)), o = E.rollingReleaseDay(a.y, a.m, a.d, p.openMonths), c = E.rollingReleaseDay(a.y, a.m, a.d, p.closeMonths);
    r.open = at(E.iso(o.y, o.m, o.d), p.time || "00:00"); r.close = at(E.iso(c.y, c.m, c.d), p.time || "00:00"); r.approx = true;
    if (p.release) { const l = E.rollingReleaseDay(a.y, a.m, a.d, p.release.months); r.extra = [["Unclaimed sites open", at(E.iso(l.y, l.m, l.d), p.release.time), false]]; }
  } else if (p.kind === "oneTime") {
    const f = s => { const [d, t] = s.split("T"); return at(d, t); }; r.open = f(p.open); r.close = f(p.close);
  }
  return r;
}
function status(r, now) {
  if (r.na) return { k: "na", t: "Not this season" };
  if (now < r.open) return { k: "soon", t: "Opens " + CC.countdown(r.open) };
  if (r.close && now <= r.close) return { k: "open", t: "Open now" };
  if (!r.close) return { k: "open", t: "Open now" };
  return { k: "closed", t: "Closed" };
}

// ---------- search and filters (saved in this browser) ----------
const F = Object.assign({ q: "", cf: {}, sort: "ndate", dir: 1 }, (() => { try { return JSON.parse(localStorage.getItem("cc-pm3")) || {}; } catch (e) { return {}; } })());
Object.keys(F.cf || {}).forEach(k => { if (!["park", "name", "des", "city", "region", "first", "book", "thru", "ndate", "ntime", "last", "type", "sys", "num"].includes(k)) delete F.cf[k]; });   // filters on columns no longer shown
const saveF = () => { try { localStorage.setItem("cc-pm3", JSON.stringify(F)); } catch (e) {} };
const loc = perm => { const n = CC.splitName(perm.park); return n.name + (n.des ? " " + n.des : ""); };
const typeOf = p => p.kind === "days" || p.leftover ? "release" : /lottery/i.test(p.label) || ["weekly", "daily", "oneTime"].includes(p.kind) ? "lottery" : "window";
const TYPE = { lottery: "Lottery", release: "Rolling release", window: "Application window" };
const textOk = (perm, p) => { const q = F.q.trim().toLowerCase(); return !q || [perm.name, perm.park, loc(perm), perm.summary, perm.system, p && p.label, p && p.what].join(" ").toLowerCase().includes(q); };
const permOk = perm => textOk(perm) || perm.phases.some(p => textOk(perm, p));
const EV_PERM = { "hd-pre": "half-dome", "yw-weekly": "yose-wilderness" };
const dayT = d => CC.fmtDay(d), timeT = d => CC.fmtTime(d);

// ---------- render ----------
function phaseRow(perm, p, D, now) {
  const r = compute(p, D, now), st = status(r, now);
  const stat = '<span class="st ' + (st.k === "open" ? "open" : st.k === "soon" ? "later" : "none") + '"' + (st.k === "soon" ? ' data-pre="Opens " data-cd="' + r.open.getTime() + '"' : "") + ">" + esc(st.t) + "</span>";
  const proj = r.projected ? '<span class="when-t">Projected</span>' : "";
  let opens = "", closes = "", more = "";
  if (r.na) { opens = '<span class="muted">' + esc(r.na) + "</span>"; }
  else {
    opens = "<b>" + esc(when(r.open)) + "</b>" + (r.week ? '<span class="when-t">Week of ' + esc(r.week) + "</span>" : "") + ((r.approx && p.kind === "annual" || (!p.time && ["monthsBefore", "days"].includes(p.kind))) ? '<span class="when-t">Exact time not published</span>' : "") + proj;
    closes = r.close ? esc(when(r.close)) : "None";
    more = r.extra.map(x => '<span class="when-t">' + esc(x[0]) + ": " + esc(CC.fmtAt(x[1], !x[2])) + "</span>").join("");
  }
  const rem = !r.na && st.k === "soon" ? '<button type="button" class="btn sm" data-rem="' + esc(perm.id + "|" + p.id) + '">Add reminder</button>' : "";
  return '<tr><th scope="row" data-l="Step">' + esc(p.label) + '<span class="when-t">' + esc(p.what) + '</span></th><td data-l="Status">' + stat + '</td><td data-l="Opens">' + opens + '</td><td data-l="Closes">' + closes + '</td><td data-l="Results">' + esc(p.results) + more + (p.note ? '<span class="when-t">' + esc(p.note) + "</span>" : "") + '</td><td data-l="">' + rem + "</td></tr>";
}
// permit openings: one row each with open date and time, close, release date, hiking dates and permits
function openingsHtml(perm) {
  if (!perm.openings || !perm.openings.length) return "";
  const H = ["Permit", "Open date", "Open time (Pacific)", "Closes", "Release date", "Hiking dates", "Permits"], K = ["name", "open", "time", "close", "release", "hike", "permits"];
  return '<div class="tw"><table class="tbl stack pm-open"><caption>' + esc(perm.openingsYear || "") + '</caption><thead><tr>' + H.map(h => '<th scope="col">' + h + "</th>").join("") + "</tr></thead><tbody>" +
    perm.openings.map(o => "<tr>" + K.map((k, n) => n ? '<td data-l="' + H[n] + '">' + esc(o[k] || "") + "</td>" : '<th scope="row">' + esc(o[k]) + "</th>").join("") + "</tr>").join("") + "</tbody></table></div>";
}
function cardHtml(perm, D, now) {
  const b = conf[perm.conf] || conf.check;
  return '<article class="card flush pm-card" tabindex="-1" id="' + esc(perm.id) + '"><div class="card-h"><div><h2>' + esc(perm.name) + '</h2><p class="sub">' + esc(perm.park) + " &middot; " + esc(perm.system) + '</p></div><span class="badge ' + b[1] + '">' + b[0] + "</span></div>" +
    (perm.openings ? openingsHtml(perm) : '<div class="pm-body"><p>' + esc(perm.summary) + '</p><table class="tbl simple"><tbody><tr><th scope="row">Fees</th><td>' + esc(perm.fees) + "</td></tr>" + (perm.group ? '<tr><th scope="row">Group</th><td>' + esc(perm.group) + "</td></tr>" : "") + (perm.check.length ? '<tr><th scope="row">To verify</th><td>' + perm.check.map(esc).join("; ") + "</td></tr>" : "") + "</tbody></table></div>") +
    '<div class="tw" tabindex="-1"><table class="tbl stack"><thead><tr><th scope="col">Step</th><th scope="col">Status</th><th scope="col">Opens</th><th scope="col">Closes</th><th scope="col">Results and notes</th><th scope="col"><span class="sr">Actions</span></th></tr></thead><tbody>' + perm.phases.map(p => phaseRow(perm, p, D, now)).join("") + "</tbody></table></div>" +
    '<div class="pm-foot"><a class="btn" href="' + esc(perm.url) + '" target="_blank" rel="noopener">Open on the booking site</a><details><summary>Sources</summary><ul>' + perm.sources.map(s => '<li><a href="' + esc(s.u) + '" target="_blank" rel="noopener">' + esc(s.t) + "</a></li>").join("") + "</ul></details></div></article>";
}
// ---------- "coming up": the next open of each recurring lottery ----------
function nextEvents(now) {
  const out = [], hd = PERMITS.find(x => x.id === "half-dome").phases[0], y = E.parseISO(CC.todayPT()).y;
  for (const Y of [y, y + 1]) {
    const sh = hd.et ? 3 * 36e5 : 0, o = new Date(at(Y + "-" + pad(hd.open.m) + "-" + pad(hd.open.d), hd.open.time || "00:00").getTime() - sh), c = new Date(at(Y + "-" + pad(hd.close.m) + "-" + pad(hd.close.d), hd.close.time || "23:59").getTime() - sh);
    if (now <= c) { out.push({ id: "hd-pre", title: "Half Dome preseason lottery", sub: Y > hd.announced ? "Hiking about 05/15 – 10/13 (projected from 2026)" : "", open: o, close: c, rule: "Apply 03/01 - 03/31, Eastern time (opens 9:00 PM Pacific on 02/28, closes 8:59 PM Pacific on 03/31). Results mid-April.", url: PERMITS[0].url, park: "Yosemite" }); break; }
  }
  const yw = PERMITS.find(x => x.id === "yose-wilderness").phases[0];
  let sun = CC.todayPT(); sun = E.addDays(sun, -dow(sun));
  for (let i = 0; i < 60; i++, sun = E.addDays(sun, 7)) {
    const p = E.parseISO(sun), md = pad(p.m) + "-" + pad(p.d), inSeason = md >= pad(yw.seasonStart.m) + "-" + pad(yw.seasonStart.d) || md <= pad(yw.seasonEnd.m) + "-" + pad(yw.seasonEnd.d);
    const o = at(sun, "00:01"); if (!inSeason || o < now) continue;
    out.push({ id: "yw-weekly", title: "Yosemite wilderness permit weekly lottery", sub: "Start dates " + day(E.addDays(sun, 168)) + " – " + day(E.addDays(sun, 174)), open: o, close: at(E.addDays(sun, 6), "23:59"), rule: "Sunday 12:01 AM to Saturday 11:59 PM Pacific. Results Monday.", url: PERMITS[1].url, park: "Yosemite" }); break;
  }
  return out.sort((a, b) => a.open - b.open);
}
let events = [];
// ---------- the permits table: one row per step, columns like the camping table ----------
const STATB = { open: "Open now", soon: "Opens later", closed: "Closed", na: "Not this season" };
const mdyI = iso => iso.slice(5, 7) + "/" + iso.slice(8, 10) + "/" + iso.slice(0, 4);
// the trip dates a step covers in the chosen season: its own text, or its valid range in that year
function accessOf(perm, p, r) {
  if (p.access) return { t: p.access, n: p.accessNote || "" };
  if (r.cover) return { t: mdyI(r.cover[0]) + " – " + mdyI(r.cover[1]), n: p.accessNote || "" };
  if (p.valid) { const Y = CC.st.year, wrap = p.valid.from > p.valid.to; return { t: mdyI(Y + "-" + p.valid.from) + " – " + mdyI((wrap ? Y + 1 : Y) + "-" + p.valid.to) + (r.projected ? " (projected)" : ""), n: p.accessNote || "" }; }
  const o = perm.openings && perm.openings[0]; return { t: o ? o.hike : "", n: p.accessNote || "" };
}
const noTime = (p, r) => r.approx && p.kind === "annual" || (!p.time && ["monthsBefore", "days"].includes(p.kind));
const PM_PLACE = { "half-dome": ["Yosemite Valley", "Sierra Nevada"], "yose-wilderness": ["Park-wide (by trailhead)", "Sierra Nevada"], "yose-hsc-lottery": ["Tioga Road and Tuolumne Meadows", "Sierra Nevada"],
  "north-pines-early": ["Yosemite Valley", "Sierra Nevada"], "ca-drawings": ["Several parks", "Statewide"] };
const md10 = d => d ? d.toLocaleDateString("en-US", CC.tzOpt({ month: "2-digit", day: "2-digit", year: "numeric" })) : "";
const dRe = /(\d\d\/\d\d\/\d{4})/g;
// the trip dates this step covers, as [first, last] (MM/DD/YYYY), from its access period
function span(x) { const m = (x.a.t || "").match(dRe) || []; return m.length ? [m[0], m[m.length - 1]] : null; }
// the matching row of the permit's published summary (quota text)
function opening(x) {
  const O = x.perm.openings || [], w = s => String(s).toLowerCase().split(/[ (]/)[0];
  return O.find(o => o.name === x.p.label) || O.find(o => x.p.label.startsWith(o.name)) || O.find(o => w(o.name) === w(x.p.label)) || O[x.perm.phases.indexOf(x.p)] || {};
}
const isOpen = x => x.s.k === "open";
const PM_SHORT = { "half-dome": "Half Dome cables", "yose-wilderness": "Wilderness permit", "yose-hsc-lottery": "High Sierra Camps", "north-pines-early": "North Pines", "ca-drawings": "" };
const pmName = x => { const s = PM_SHORT[x.perm.id]; return s === undefined ? x.perm.name + ": " + x.p.label : s ? s + ": " + x.p.label : x.p.label; };
// the season this step covers: its valid range in the chosen year, else the dates in its access period
function season(x) {
  const v = x.p.valid; if (v) { const Y = CC.st.year, wrap = v.from > v.to; return [mdyI(Y + "-" + v.from), mdyI((wrap ? Y + 1 : Y) + "-" + v.to)]; }
  return span(x);
}
const PMCOL = {
  park: x => CC.splitName(x.perm.park).name, name: pmName, des: x => CC.splitName(x.perm.park).des || "",
  city: x => (PM_PLACE[x.perm.id] || ["Not found"])[0], region: x => (PM_PLACE[x.perm.id] || ["", "Not found"])[1],
  first: x => { const sp = season(x); return sp ? sp[0] : "Not published"; },
  book: x => isOpen(x) ? "Yes" : "No",
  thru: x => { if (!isOpen(x)) return x.s.k === "soon" ? "Not released yet" : x.r.na ? "Not this season" : "Closed";
    if (x.r.cover) return mdyI(x.r.cover[1]);
    if (x.p.kind === "days") return md10(new Date(Date.now() + x.p.days * 864e5));
    if (x.p.kind === "daily") return md10(new Date(Date.now() + (x.p.daysBefore || 2) * 864e5));
    const sp = span(x); return sp ? sp[1] : "Not published"; },
  ndate: x => x.r.na ? "Not this season" : x.s.k === "soon" ? md10(x.r.open) : isOpen(x) ? (x.r.close ? "Closes " + md10(x.r.close) : "Open now") : "Closed",
  ntime: x => x.r.na || x.s.k === "closed" ? "—" : x.s.k === "soon" ? (noTime(x.p, x.r) ? "Not published" : timeT(x.r.open)) : x.r.close ? timeT(x.r.close) : "—",
  last: x => { const sp = season(x); return sp ? sp[1] : "Not published"; },
  type: x => TYPE[typeOf(x.p)], sys: x => x.perm.system,
  num: x => { const t = opening(x).permits; return t ? t.split(/ \(|, /)[0] : "Not published"; }
};
const tKey = d => d ? d.getTime() : Infinity;
const LATE = { closed: 1e15, na: 2e15 };
const pDate = s => { const m = /(\d\d)\/(\d\d)\/(\d{4})/.exec(s || ""); return m ? Date.parse(m[3] + "-" + m[1] + "-" + m[2]) : Infinity; };
const PMSORT = { ndate: x => (LATE[x.s.k] || 0) + tKey(!x.r.na && (x.s.k === "soon" ? x.r.open : x.r.close)), first: x => pDate(PMCOL.first(x)), last: x => pDate(PMCOL.last(x)), thru: x => pDate(PMCOL.thru(x)), book: x => isOpen(x) ? 0 : 1 };
function stepRows(now) {
  const out = [];
  PERMITS.filter(permOk).forEach(perm => perm.phases.forEach(p => {
    if (!textOk(perm) && !textOk(perm, p)) return;
    const r = compute(p, null, now), s = status(r, now);
    out.push({ perm, p, r, s, a: accessOf(perm, p, r) });
  }));
  return out;
}
const passPM = (x, skip) => Object.keys(F.cf).every(k => k === skip || !F.cf[k] || !F.cf[k].length || !PMCOL[k] || !F.cf[k].includes(PMCOL[k](x)));
let pmAllRows = [];
function rowHtml(x) {
  const c = (k, l) => '<td data-l="' + l + '">' + esc(PMCOL[k](x)) + "</td>", nv = v => /^(Not |—|Closed)/.test(v);
  const cell = (k, l) => { const v = PMCOL[k](x); return '<td data-l="' + l + '">' + (nv(v) ? '<span class="nv">' + esc(v) + "</span>" : esc(v)) + "</td>"; };
  const yn = PMCOL.book(x);
  return '<tr><th scope="row" data-l="Park">' + esc(PMCOL.park(x)) + "</th>" +
    '<td data-l="Permit" class="pmn"><button type="button" class="nm" data-goperm="' + esc(x.perm.id) + '">' + esc(PMCOL.name(x)) + "</button></td>" +
    '<td data-l="Type">' + (PMCOL.des(x) ? '<abbr class="des">' + esc(PMCOL.des(x)) + "</abbr>" : "") + "</td>" +
    c("city", "City") + c("region", "Region") + cell("first", "First date of season") +
    '<td data-l="Bookable"><span class="st ' + (yn === "Yes" ? "open" : "none") + '">' + yn + "</span></td>" +
    cell("thru", "Released through") + cell("ndate", "Next release date") + cell("ntime", "Next release time") + cell("last", "Last date of season") +
    c("type", "How it opens") + c("sys", "Booking site") + cell("num", "Number of permits") + "</tr>";
}

// ---------- Yosemite wilderness: rolling schedule, one row per week of start dates (the weekly lottery covers start dates 24 weeks later) ----------
function ywRollRows(now) {
  const perm = PERMITS.find(x => x.id === "yose-wilderness"); if (!perm) return [];
  const lot = perm.phases.find(x => x.id === "yw-lottery"); if (!lot) return [];
  const t = CC.todayPT(), ty = E.parseISO(t), y0 = ty.m >= lot.seasonStart.m ? ty.y : ty.y - 1;          // the lottery season that is running or next
  let sun = E.iso(y0, lot.seasonStart.m, lot.seasonStart.d); sun = E.addDays(sun, (7 - dow(sun)) % 7);  // first Sunday of the season
  const last = E.iso(y0 + 1, lot.seasonEnd.m, lot.seasonEnd.d), out = [];
  for (; sun <= last && out.length < 14; sun = E.addDays(sun, 7)) {
    const from = E.addDays(sun, lot.leadDays), to = E.addDays(from, 6);
    if (to < E.addDays(t, 3)) continue;                                   // reservations close 3 days before the start date
    const lo = at(sun, "00:01"), lc = at(E.addDays(sun, 6), "23:59"), res = at(E.addDays(sun, 8), "18:00"), acc = at(E.addDays(sun, 11), "23:59"),
      left = at(E.addDays(sun, 12), "09:00"), rel = at(E.addDays(from, -7), "07:00");
    let k, txt;
    if (now < lo) { k = "soon"; txt = "Lottery opens " + CC.countdown(lo); }
    else if (now <= lc) { k = "open"; txt = "Lottery open now"; }
    else if (now < left) { k = "wait"; txt = "Lottery closed; leftovers " + CC.countdown(left); }
    else { k = "open"; txt = "Leftovers on sale now"; }
    out.push({ sun, from, to, lo, lc, res, acc, left, rel, k, txt });
  }
  return out;
}
function renderRoll(now) {
  const tb = document.querySelector("#ywRoll tbody"); if (!tb) return;
  const md = iso => iso.slice(5, 7) + "/" + iso.slice(8, 10) + "/" + iso.slice(0, 4);
  tb.innerHTML = ywRollRows(now).map(x => "<tr" + (x.k === "open" ? ' class="now"' : "") + '><th scope="row" data-l="Start dates"><b>' + esc(md(x.from)) + " – " + esc(md(x.to)) + "</b></th>" +
    '<td data-l="Now"><span class="st ' + (x.k === "open" ? "open" : x.k === "soon" ? "later" : "none") + '">' + esc(x.txt) + "</span></td>" +
    '<td data-l="Weekly lottery (apply)">' + esc(dayT(x.lo)) + '<span class="when-t">to ' + esc(dayT(x.lc)) + ", " + esc(timeT(x.lc)) + "</span></td>" +
    '<td data-l="Results / accept by">' + esc(dayT(x.res)) + ' evening<span class="when-t">accept and pay by ' + esc(dayT(x.acc)) + "</span></td>" +
    '<td data-l="Leftovers on sale (first come)">' + esc(dayT(x.left)) + '<span class="when-t">' + esc(timeT(x.left)) + "</span></td>" +
    '<td data-l="7-day release (40%)">From ' + esc(dayT(x.rel)) + '<span class="when-t">7:00 AM, 7 days before each start date</span></td></tr>').join("") ||
    '<tr><td colspan="6" class="empty">No weekly lottery is running for the coming start dates.</td></tr>';
}
function renderTrailheads() {
  const tb = document.querySelector("#ywTh tbody"), T = window.YOSE_TRAILHEADS || []; if (!tb) return;
  const q = F.q.trim().toLowerCase(), ok = t => !q || /yosemite|wilderness|trailhead|backpack/.test(q) || (t.area + " " + t.name + " " + t.camp).toLowerCase().includes(q);
  const rows = T.filter(ok);
  $("#ywThCard").hidden = !rows.length;
  const d = window.YOSE_TRAILHEADS_CHECKED; $("#ywThDay").textContent = d ? mdyI(d) : "";
  tb.innerHTML = rows.map(t => '<tr><td data-l="Area">' + esc(t.area) + '</td><th scope="row" data-l="Trailhead">' + esc(t.name) + '</th><td data-l="Daily quota" class="num">' + (t.quota == null ? "—" : esc(t.quota)) + "</td>" +
    '<td data-l="First night: where you can camp">' + esc(t.camp) + '</td><td data-l="John Muir Trail over Donohue Pass">' + (t.jmt === "Yes" ? "Yes" : "No") + '</td><td data-l="Road open">' + esc(t.road) + "</td></tr>").join("");
}
/* Yosemite wilderness map: loaded only when the card is opened (Leaflet + data/yose-gis.js), USGS topo base map */
const YM_COL = { campground: "#2563eb", horse: "#7c3aed", backpackers: "#ea580c", wilderness: "#16a34a" };
const YM_HOW = {
  campground: "Campground. Reserve on Recreation.gov; see the Camping tab for its release dates.",
  horse: "Horse camp, for groups with stock. Reserve on Recreation.gov.",
  backpackers: "Backpackers' campground: wilderness permit holders only, the night before and the night after a wilderness trip. No reservation; $8 per person per night, paid in the Recreation.gov app.",
  wilderness: "Backcountry backpacker camp, covered by your wilderness permit. Some trailheads require your first night here (see the trailhead rules)."
};
const ymKey = s => String(s).toLowerCase().replace(/\(.*?\)/g, "").replace(/trailhead|campground|\bof\b|\btrail\b/g, "").replace(/[^a-z]/g, "");
const YM_ALIAS = { baselinecamproad: ["Base Line Camp Road"], lukenstolukenslake: ["Luken → Lukens Lake"], lukenstoyosemitecreek: ["Lukens Lake → Yosemite Creek"], sunriselakes: ["Sunrise"],
  doglake: ["Young Lakes via Dog Lake"], gaylorlakes: ["Gaylor Creek/Lake (cross-country only)"], mirrorlake: ["Mirror Lake → Snow Creek"], ostrander: ["Ostrander (Lost Bear Meadow)"], pohono: ["Pohono Trail (Wawona Tunnel/Bridalveil Parking)"],
  glacierpoint: ["Glacier Point → Illilouette", "Glacier Point → Little Yosemite Valley", "Pohono Trail (Glacier Point)"], whitewolf: ["White Wolf Campground", "White Wolf → Aspen Valley", "White Wolf → Pate Valley", "White Wolf → Smith Meadow"],
  yosemitecreekcampground: ["Yosemite Creek"], glenaulin: ["Glen Aulin", "Glen Aulin → Cold Canyon/Waterwheel (pass through)", "Young Lakes via Glen Aulin Trail"], lyellcanyon: ["Lyell Canyon", "Lyell", "Rafferty Creek → Vogelsang"],
  maylaketosnowcreek: ["May Lake → Snow Creek"], maylake: ["May Lake"], hetchhetchy: ["Rancheria Falls", "Beehive Meadows"], sentineldome: ["Pohono Trail (Taft Point)"],
  cathedrallakes: ["Cathedral Lakes", "Budd Creek (cross-country only)"], elizabethlake: ["Nelson Lake (cross-country only)"] };
function ymPermits(gisName) {
  const T = window.YOSE_TRAILHEADS || [], base = ymKey(gisName);
  if (YM_ALIAS[base]) return T.filter(t => YM_ALIAS[base].includes(t.name));
  const hit = T.filter(t => { const k = ymKey(t.name.replace(/→.*/, "")); return k && (k === base || (base.length > 5 && k.startsWith(base))); });
  return hit;
}
function ymPopTh(t) {
  const P = ymPermits(t.name);
  if (!P.length) return "<b>" + esc(t.name) + "</b>Not a Yosemite wilderness permit trailhead. Day hikes start here; for a trail that starts outside the park, the permit comes from the national forest it starts in.";
  return "<b>" + esc(t.name) + "</b>Wilderness permit trailhead" + (P.length > 1 ? "s" : "") + ":<ul>" + P.map(p => "<li><b style=\"display:inline\">" + esc(p.name) + "</b>: " + (p.quota == null ? "" : esc(p.quota) + " people a day. ") + esc(p.camp) + "</li>").join("") + "</ul>";
}
let ymMap = null;
function ymLoad(src) { return new Promise((ok, no) => { const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s); }); }
async function openYoseMap() {
  if (ymMap) { ymMap.invalidateSize(); return; }
  const el = $("#ywMap"); if (!el) return;
  try {
    if (!window.L) { const css = document.createElement("link"); css.rel = "stylesheet"; css.href = "../vendor/leaflet.css"; document.head.appendChild(css); await ymLoad("../vendor/leaflet.js"); }
    if (!window.YOSE_GIS) await ymLoad("data/yose-gis.js");
  } catch (e) { el.textContent = "The map could not load. Check your connection and open it again."; return; }
  if (ymMap) return;
  const G = window.YOSE_GIS; $("#ywMapDay").textContent = window.YOSE_GIS_CHECKED ? mdyI(window.YOSE_GIS_CHECKED) : "";
  ymMap = L.map(el, { zoomControl: true, scrollWheelZoom: false, tap: true }).setView([37.83, -119.5], 10);
  L.tileLayer("https://basemap.nationalmap.gov/arcgis/rest/services/USGSTopo/MapServer/tile/{z}/{y}/{x}", { maxZoom: 16, attribution: "USGS The National Map" }).addTo(ymMap);
  const info = $("#ywMapInfo"), show = h => { info.innerHTML = h; };
  const zl = L.layerGroup().addTo(ymMap);
  G.zones.forEach(z => { const pg = L.polygon(z.rings.map(poly => poly.map(r => r.map(c => [c[1], c[0]]))), z.camp ? { color: "#15803d", weight: .6, opacity: .45, fill: false, interactive: false } : { color: "#dc2626", weight: 1, fillColor: "#dc2626", fillOpacity: .2 });
    if (!z.camp) pg.on("click", () => show("<b>" + esc(z.name || "No camping area") + "</b>No camping in this area" + (z.area ? " (" + esc(z.area) + ")" : "") + ".")); pg.addTo(zl); });
  const tl = L.layerGroup().addTo(ymMap);
  G.trailheads.forEach(t => L.circleMarker(t.ll, { radius: 5, color: "#fff", weight: 1.5, fillColor: "#111827", fillOpacity: 1 }).on("click", () => show(ymPopTh(t))).addTo(tl));
  const cl = L.layerGroup().addTo(ymMap);
  G.camps.forEach(c => { const nm = c.kind === "wilderness" && /High Sierra Camp/.test(c.name) ? c.name.replace(" High Sierra Camp", " backpacker camp (by the High Sierra Camp)") : c.name;
    L.circleMarker(c.ll, { radius: 7, color: "#fff", weight: 2, fillColor: YM_COL[c.kind], fillOpacity: 1 }).on("click", () => show("<b>" + esc(nm) + "</b>" + esc(YM_HOW[c.kind]))).addTo(cl); });
  L.control.layers(null, { "Campgrounds and camps": cl, "Trailheads": tl, "Wilderness zones": zl }, { collapsed: true }).addTo(ymMap);
  const all = L.latLngBounds(G.camps.map(c => c.ll)); ymMap.fitBounds(all.pad(.08));
}
document.addEventListener("toggle", e => { if (e.target && e.target.id === "ywMapCard" && e.target.open) openYoseMap(); }, true);
function render() {
  if ($("#vPermits").hidden) return;
  const D = CC.st.year, now = new Date(), steps = PERMITS.reduce((t, x) => t + x.phases.length, 0);
  pmAllRows = stepRows(now);
  const k = F.sort, key = PMSORT[k] || PMCOL[k] || PMSORT.ndate, rows = pmAllRows.filter(x => passPM(x)).sort((a, b) => { const va = key(a), vb = key(b); return (typeof va === "number" ? va - vb : String(va).localeCompare(String(vb), undefined, { numeric: true })) * F.dir; });
  $("#pmAll tbody").innerHTML = rows.map(rowHtml).join("") || '<tr><td colspan="14" class="empty">No permits match. Clear the search or a filter.</td></tr>';
  $("#pmCount").textContent = rows.length + " of " + steps + " steps";
  renderRoll(now);
  renderTrailheads();
  const on = Object.values(F.cf).some(v => v && v.length);
  $("#pmClear").hidden = !on && !F.q;
  $$("#pmAll thead th[data-k]").forEach(th => { th.classList.toggle("filtered", !!(F.cf[th.dataset.k] && F.cf[th.dataset.k].length)); if (th.dataset.k === F.sort) th.setAttribute("aria-sort", F.dir > 0 ? "ascending" : "descending"); else th.removeAttribute("aria-sort"); });
  events = nextEvents(now).filter(e => { const perm = PERMITS.find(x => x.id === EV_PERM[e.id]); return !perm || permOk(perm); });
  $("#pmSoon tbody").innerHTML = events.map((e, i) => { const perm = PERMITS.find(x => x.id === EV_PERM[e.id]); return '<tr><td data-l="Park">' + (perm ? esc(loc(perm)) : "") + '</td><th scope="row" data-l="Permit">' + esc(e.title) + '<span class="when-t">' + esc(e.sub) + '</span></th><td data-l="Opens date"><b>' + esc(dayT(e.open)) + '</b></td><td data-l="Opens time">' + esc(timeT(e.open)) + '</td><td data-l="Closes">' + esc(when(e.close)) + '</td><td data-l="Starts in"><span class="st later" data-cd="' + e.open.getTime() + '">' + esc(CC.countdown(e.open)) + '</span></td><td data-l=""><button type="button" class="btn sm" data-ev="' + i + '">Add reminder</button></td></tr>'; }).join("") || '<tr><td colspan="7" class="empty">Nothing coming up for this search.</td></tr>';
  $("#pmList").innerHTML = PERMITS.filter(permOk).map(p => cardHtml(p, D, now)).join("");
}
document.addEventListener("click", e => {
  const ev = e.target.closest("[data-ev]"); if (ev) { const x = events[+ev.dataset.ev]; CC.download("remind-" + x.id + ".ics", CC.ics(x.title + " opens", x.open, x.rule + " " + x.sub, x.url), "text/calendar"); CC.toast("Reminder saved. It rings 15 minutes before."); return; }
  const rem = e.target.closest("#pmList [data-rem]"); if (rem) {
    const [pid, phid] = rem.dataset.rem.split("|"), perm = PERMITS.find(x => x.id === pid), ph = perm.phases.find(x => x.id === phid), r = compute(ph, CC.st.year, new Date());
    if (r.open) { CC.download("remind-" + phid + ".ics", CC.ics(perm.name + ": " + ph.label + " opens", r.open, perm.park + ". " + ph.what + ". " + (ph.results || ""), perm.url), "text/calendar"); CC.toast("Reminder saved. It rings 15 minutes before."); }
  }
});
const sync = () => {};
$("#pmClear").onclick = () => { F.q = ""; F.cf = {}; saveF(); const q = document.querySelector("#q"); if (q) q.value = ""; render(); };
$$("#pmAll thead th[data-k]").forEach(th => {
  const k = th.dataset.k, label = th.textContent.trim();
  th.querySelector("button").onclick = () => { if (F.sort === k) F.dir = -F.dir; else { F.sort = k; F.dir = 1; } saveF(); render(); };
  th.insertAdjacentHTML("beforeend", '<button type="button" class="fb" aria-haspopup="dialog" aria-label="Sort and filter ' + esc(label) + '">▾</button>');
  th.querySelector(".fb").onclick = e => {
    e.stopPropagation(); const cnt = new Map();
    pmAllRows.filter(x => passPM(x, k)).forEach(x => { const v = PMCOL[k](x); cnt.set(v, (cnt.get(v) || 0) + 1); });
    (F.cf[k] || []).forEach(v => { if (!cnt.has(v)) cnt.set(v, 0); });
    const vals = [...cnt].sort((a, b) => String(a[0]).localeCompare(String(b[0]), undefined, { numeric: true }));
    CC.colMenu(k, e.currentTarget, { label, vals, hidden: F.cf[k] || [],
      sort: dir => { F.sort = k; F.dir = dir; saveF(); render(); },
      apply: hid => { if (hid.length) F.cf[k] = hid; else delete F.cf[k]; saveF(); render(); } });
  };
});
$("#pmAll").addEventListener("click", e => { const b = e.target.closest("[data-goperm]"); if (!b) return; const c = document.getElementById(b.dataset.goperm); if (c) { c.scrollIntoView({ behavior: "smooth", block: "start" }); c.focus({ preventScroll: true }); } });
sync();
CC.permitSearch = v => { F.q = v; saveF(); render(); };
CC.permitQuery = () => F.q;
CC.subs.push(render);
window.addEventListener("hashchange", render);
render();
// every permit step's next opening or closing, for the site's dashboard
function upcoming(now) { const out = [];
  PERMITS.forEach(perm => perm.phases.forEach(p => { const r = compute(p, null, now), s = status(r, now), x = { perm, p, r, s, a: accessOf(perm, p, r) };
    if (s.k === "soon" && r.open) out.push({ at: +r.open, kind: "opens", title: PMCOL.name(x), park: PMCOL.park(x), id: perm.id, approx: !!r.approx });
    else if (s.k === "open" && r.close) out.push({ at: +r.close, kind: "closes", title: PMCOL.name(x), park: PMCOL.park(x), id: perm.id, approx: !!r.approx }); }));
  return out.sort((a, b) => a.at - b.at); }
window.PermitsApp = { compute, nextEvents, ywRollRows, upcoming };
})();
