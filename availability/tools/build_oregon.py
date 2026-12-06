# Build availability/data/oregon.js: every Oregon State Parks park with overnight camping, from the official sources.
#   python3 -I tools/build_oregon.py data/oregon.js YYYY-MM-DD [saved park-list json]
# Sources (all official, Oregon Parks and Recreation Department):
#   park list   https://stateparks.oregon.gov/services/park.cfc?method=getAll  (overnight / reservable / first-come flags, status, booking link)
#   park pages  https://stateparks.oregon.gov/index.cfm?do=park.profile&parkId=<id>  ("Open for camping" season, campsite list, notices)
#   rule        https://stateparks.oregon.gov/index.cfm?do=reserve.make  ("same day ... through six months in advance. New sites come online at 6 a.m. daily")
import json, re, html, sys, time, urllib.request
from concurrent.futures import ThreadPoolExecutor
OUT, DAY = sys.argv[1], sys.argv[2]
UA = {"User-Agent": "Mozilla/5.0"}
BASE = "https://stateparks.oregon.gov"

def get(u):
    for i in range(4):
        try:
            with urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=30) as r: return r.read().decode("utf-8", "replace")
        except Exception: time.sleep(2 * (i + 1))
    return ""

def text(h):
    h = re.sub(r"<script.*?</script>|<style.*?</style>", "", h, flags=re.S)
    h = re.sub(r"<(br|li|p|div|h\d|tr)[^>]*>", "\n", h)
    t = html.unescape(re.sub(r"<[^>]+>", " ", h))
    return [re.sub(r"\s+", " ", l).strip() for l in t.split("\n") if l.strip()]

def flat(m): return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", m.group(1)))).strip() if m else ""

MON = {m: i + 1 for i, m in enumerate("jan feb mar apr may jun jul aug sep oct nov dec".split())}
def months(season):
    if re.search(r"year[- ]?round", season, re.I): return list(range(1, 13))
    m = re.match(r"([A-Za-z]{3})[a-z]*\.? \d+\s*[–-]\s*([A-Za-z]{3})[a-z]*\.? \d+", season)
    if not m: return None
    a, b = MON.get(m.group(1).lower()), MON.get(m.group(2).lower())
    if not a or not b: return None
    return list(range(a, b + 1)) if a <= b else list(range(a, 13)) + list(range(1, b + 1))

WORDN = {"one": 1, "two": 2, "three": 3, "four": 4, "five": 5, "six": 6, "seven": 7, "eight": 8, "nine": 9, "ten": 10, "eleven": 11, "twelve": 12}
def site_lines(lines):
    """The campground's own list ("40 full-hookup sites", "Six walk-in tent sites", "16 yurts"): count campsites, list the rest."""
    out, n = [], 0
    for l in lines:
        m = re.match(r"^(\d+|" + "|".join(WORDN) + r")\b\s*(.{0,90}?)\b(sites?|yurts?|cabins?|tepees?|tipis?|camps?|areas?)\b(.*)$", l, re.I)
        if not m or len(l) > 160 or re.search(r"accessible|universal|ada\b|parking|picnic|day[- ]use|feet|ft\b|amp\b|miles?|vehicles?", m.group(2) + m.group(3), re.I): continue
        k = int(m.group(1)) if m.group(1).isdigit() else WORDN[m.group(1).lower()]
        if k > 600: continue
        out.append(l)
        if re.match(r"sites?", m.group(3), re.I) and not re.search(r"group|horse|hiker|boat|walk[- ]in group", m.group(2), re.I): n += k
    return n, out[:10]

def region(lat, lon):
    if lon < -123.55: return "Oregon Coast"
    if lon > -120.55: return "Eastern Oregon"
    if lat >= 45.45 and lon > -122.35: return "Columbia River Gorge"
    if lon < -122.35 and lat >= 43.7: return "Willamette Valley & Portland"
    if lat < 43.2: return "Southern Oregon"
    if lon < -122.35: return "Southern Oregon"
    return "Central Oregon & Cascades"

def notice_of(lines):
    """the newest 'Effective <date>' advisory that closes the campground, if any"""
    for i, l in enumerate(lines):
        if re.match(r"Effective [A-Z][a-z]{2} \d", l):
            body = " ".join(lines[i:i + 4])
            if re.search(r"\b(campground|loops?|campsites?)\b", body, re.I) and re.search(r"\bclos", body, re.I) and not re.search(r"Emerald Ash|quarantine", body, re.I):
                return re.sub(r"\s*mdi-[a-z-]+.*$", "", body)[:260]
    return ""

def one(p):
    u = f"{BASE}/index.cfm?do=park.profile&parkId={p['park_id']}"
    h = get(u); lines = text(h)
    camp = flat(re.search(r"Open for camping\s*<span>(.*?)</span>", h, re.S))
    if not camp:   # parks whose page states the season only in its text
        body = " ".join(lines)
        if re.search(r"(campground is open year[- ]round|Year-round Camping|open year-round for camping)", body, re.I): camp = "year round"
    n, sl = site_lines(lines)
    body = " ".join(lines)
    if not n:   # a campground described in a sentence ("Cascara Campground has 39 campsites")
        m = re.search(r"([A-Z][A-Za-z' ]+ Campground) has (\d+) campsites", body)
        if m: n, sl = int(m.group(2)), [m.group(0)]
    both = bool(camp and not re.search(r"year", camp, re.I) and re.search(r"Year-round Camping", body))
    return {"p": p, "url": u, "camp": camp, "sites": n, "siteLines": sl, "notice": notice_of(lines), "ok": len(lines) > 50, "both": both}

def main():
    lst = json.load(open(sys.argv[3])) if len(sys.argv) > 3 else json.loads(get(BASE + "/services/park.cfc?method=getAll"))
    parks = [p for p in lst["items"] if p.get("is_overnight") and not re.search(r"Hotel", p["park_name"])]
    with ThreadPoolExecutor(5) as ex: got = list(ex.map(one, parks))
    rows, seasons, miss = [], {}, []
    for g in got:
        p = g["p"]; pid = p["park_id"]; name = p["park_name"].strip()
        label = (p.get("park_name_identifier") or name).strip()
        if (p.get("park_parent_name") or "").strip():   # a campground inside a larger park (Jasper Point -> Prineville Reservoir State Park)
            label = re.sub(r"\s+Campground$", "", name); name = p["park_parent_name"].strip()
        elif not re.search(r"\bState\b", name): name += " (Oregon State Parks)"   # a stand-alone state campground
        sid = "or-" + re.sub(r"[^a-z0-9]+", "-", p["park_name"].lower()).strip("-")
        status = (p.get("park_status_descr") or "").strip()
        closed = status.startswith("Temporarily Closed")
        res, fc = p.get("is_reservable"), p.get("is_first_come")
        mo = months(g["camp"]) if g["camp"] else None
        season = "Year-round" if g["camp"] and re.search(r"year", g["camp"], re.I) else (g["camp"].replace(" – ", " – ") if g["camp"] else "")
        if not g["ok"]: miss.append(name)
        src = [{"t": "Oregon State Parks: " + name + " (camping season, campsites)", "u": g["url"]}]
        if res: src.append({"t": "Oregon State Parks reservations (ReserveAmerica)", "u": p.get("park_reservation_url") or "https://oregonstateparks.reserveamerica.com/"})
        note = []
        if status and status != "Open": note.append("Oregon State Parks status: " + status + (". " + p["park_status_narrative"].strip() if (p.get("park_status_narrative") or "").strip() else ""))
        if g["notice"]: note.append(g["notice"])
        if label == "Government Island": note.append("Boat-in camping only.")
        if g["both"]: note.append("The park page shows camping " + g["camp"] + " but also says \"Year-round Camping\"; confirm with the park.")
        row = {"id": sid, "name": label, "park": name, "region": region(p["park_latitude"], p["park_longitude"]), "agency": "Oregon State Parks",
               "system": "osp" if res else "fcfs", "rule": "OSP6" if res else {"kind": "none"},
               "open": [] if closed else (mo or None), "openNote": ("Temporarily closed" + (" — " + g["notice"] if g["notice"] else "")) if closed else (season + (" (camping)" if season and season != "Year-round" else "") if season else ""),
               "peak": None, "peakNote": "", "walkup": ("some" if res else "all"),
               "walkupNote": "Same-day online booking for any open site (no $10 fee)" if res else "First-come, first-served; self-register at the campground",
               "conf": "good" if (season or closed) and not g["both"] else "check", "check": ["peak"] + ([] if (season or closed) and not g["both"] else ["season"]), "notes": " ".join(note),
               "sources": src, "lat": p["park_latitude"], "lon": p["park_longitude"], "orParkId": pid}
        if closed: row["status"] = "closed"
        rows.append(row)
        seasons[sid] = {"openDates": row["openNote"] or "", "peakDates": "", "sites": g["sites"] or None,
                        "sitesNote": "; ".join(g["siteLines"]), "src": src, "checked": DAY}
    rows.sort(key=lambda r: r["park"])
    js = ["/* Oregon State Parks campgrounds, built " + DAY + " by tools/build_oregon.py from the official park list and park pages",
          "   (stateparks.oregon.gov). Booking rule from the official reservations page: same day through six months ahead,",
          "   new sites online at 6:00 AM Pacific daily, on oregonstateparks.reserveamerica.com. Do not edit by hand: re-run the tool. */",
          "(function () {",
          '  const OSP6 = { kind: "rolling", months: 6, time: "06:00" };',
          "  window.OREGON_CHECKED = " + json.dumps(DAY) + ";",
          "  const R = ["]
    for r in rows:
        s = json.dumps(r, ensure_ascii=False).replace('"rule": "OSP6"', '"rule": OSP6')
        js.append("    " + s + ",")
    js += ["  ];", "  const have = new Set(window.SITES.map(s => s.id));", "  R.forEach(r => { if (!have.has(r.id)) window.SITES.push(r); });",
           "  const SE = " + json.dumps(seasons, ensure_ascii=False, indent=None) + ";",
           "  Object.keys(SE).forEach(k => { if (!window.SEASONS[k]) window.SEASONS[k] = SE[k]; });", "})();", ""]
    open(OUT, "w").write("\n".join(js))
    print(len(rows), "campgrounds;", sum(1 for r in rows if r["system"] == "osp"), "reservable;", sum(1 for r in rows if r["system"] == "fcfs"), "first-come;",
          sum(1 for r in rows if r.get("status") == "closed"), "closed;", sum(1 for r in rows if r["openNote"]), "with a season;", sum(1 for s in seasons.values() if s["sites"]), "with a site count")
    if miss: print("pages not read:", ", ".join(miss))
main()
