"""Closures and conditions for every campground, from the official sources, into data/alerts.js.

Usage: python3 -I tools/alerts.py <rows.json from tools/camp_rows.cjs> data/alerts.js YYYY-MM-DD

Sources, per row:
  - Recreation.gov campground record: active "notices" that describe a closure or condition (booking boilerplate is skipped)
  - NPS park data (www.nps.gov/<code>/structured_data_<code>.json): campground schedule exceptions that end today or later,
    matched to the row by its Recreation.gov campground id in the NPS reservation link
  - parks.ca.gov park page: the red alert boxes (they apply to every campground in that park)
  - Forest Service campground page: the "Site Temporarily Closed" banner and its reason
Output: window.ALERTS = {id: [{t: text, u: source url}]}; window.ALERTS_CHECKED = run date.
Nothing here edits seasons or rules; the site shows these in the Notes column.
"""
import html
import json
import re
import sys
import time
import urllib.request

ROWS, OUT, DAY = sys.argv[1], sys.argv[2], sys.argv[3]
UA = {"User-Agent": "Mozilla/5.0 (parks-and-camping data check)"}
COND = re.compile(r"\bclos(ed|ure|ing|es)\b|construction|repair|re-?open|water (system|is (not|off|turned off)|not available|unavailable|outage)|"
                  r"boil water|fire (restriction|ban)|flood|storm damage|damage|evacuat|outage|maintenance|road (is )?(closed|work)|detour", re.I)
SKIP = re.compile(r"drone|unmanned aircraft|wheelchair|general plan|travel (option|information)|bear-?proof|juvenile|under 18|kiosk|"
                  r"electric vehicle|\bEV\b|lost, stolen|trees:|vehicle length|does not have|freaking out|fix it|lorem|covid|shelter in place|hard closure|"
                  r"primitive camp|arrival will be delayed|pet information|exact change|you are responsible|arriving one or more days late|check-?in at|check in at|cancel+ation|"
                  r"reservations? (are|is) required|bear|quiet hours|pets? (must|are)|stay limit|max(imum)? (of )?\d+ (people|vehicles)|"
                  r"site alerts|equipment|occupancy|discount|pass holders", re.I)


def get(u, tries=3):
    for i in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=40) as r:
                return r.read().decode("utf-8-sig", "replace")
        except Exception:
            time.sleep(1.5 * (i + 1))
    return None


def text(h):
    t = re.sub(r"<script.*?</script>|<style.*?</style>", "", h, flags=re.S)
    t = html.unescape(re.sub(r"<[^>]+>", " ", t))
    return re.sub(r"\s+", " ", t).strip()


PICTO = re.compile("[\U0001F000-\U0001FAFF\u2600-\u27BF\u2B50\u23F0\uFE0F\u200D]")   # the site shows no emoji


def clip(t, n=420):
    t = re.sub(r"\s+", " ", PICTO.sub("", t)).strip(" .")
    return t if len(t) <= n else t[:n].rsplit(" ", 1)[0] + "…"


# a note must state a closure or condition in effect (or announced), not a standing rule
NOW = re.compile(r"(is|are|remains?|will (be|remain)|currently|temporarily|now) (currently |temporarily |now )?(closed|closing)|"
                 r"closed (until|through|thru|for|due|indefinitely|since|from)|temporar(y|ily) clos|\bclosure\b|\bclosures\b|reopen|re-open|"
                 r"under construction|construction (is|will|has|project)|repairs? (are|is|will|to)|damage[ds]? (from|by|caused)|storm damage|"
                 r"fire (restrictions|ban)s? (are|is) (now |currently )?in effect|now in effect|water (system|is (off|out|unavailable|turned off))|"
                 r"not (currently )?taking reservations|closed for the season|new management|evacuat", re.I)
STANDING = re.compile(r"may (be|not be) (imposed|in effect|enforced|allowed)|subject to closure|check (current|with|in)|"
                      r"gate (closes|code|is|will|remain)|closes (daily|at \d)|longer than \d+ days|prohibited within|for recreational camping only|"
                      r"posted with|closed to crossing|closed to public use|after hours|gates? (are|is) closed (from|daily|nightly|between)|"
                      r"closed and locked|closed outside (of )?(these|business|operating|office) hours|transportation remain|sometimes has closures|announced the approval|obey all closure orders", re.I)


def keep(t):
    t = t[:450]                                          # judge the part the site shows
    if not (COND.search(t) and NOW.search(t)) or SKIP.search(t) or STANDING.search(t):
        return False
    yrs = [int(y) for y in re.findall(r"\b(20[12]\d)\b", t)] + [2000 + int(y) for y in re.findall(r"\b\d{1,2}/\d{1,2}/(\d{2})\b", t)]
    return not yrs or max(yrs) >= int(DAY[:4])          # a note that only names past years is stale


if len(sys.argv) > 4 and sys.argv[4] == "--refilter":   # re-apply the filter to an existing alerts.js without fetching
    old = json.loads(re.search(r"window\.ALERTS = (.*);\s*$", open(OUT).read(), re.S).group(1))
    new = {k: [dict(a, t=clip(a["t"])) for a in v if keep(a["t"]) or "www.nps.gov" in a["u"]] for k, v in old.items()}
    new = {k: v for k, v in new.items() if v}
    open(OUT, "w").write("/* Closures and conditions from official sources (tools/alerts.py). Shown in the Notes column. */\n"
                         "window.ALERTS_CHECKED = " + json.dumps(DAY) + ";\nwindow.ALERTS = " + json.dumps(new, ensure_ascii=False, separators=(",", ":")) + ";\n")
    print(len(new), "campgrounds with notes;", sum(len(v) for v in new.values()), "notes", file=sys.stderr)
    sys.exit(0)

rows = json.load(open(ROWS))
alerts = {}


def add(i, t, u):
    t = clip(t)
    if not t:
        return
    a = alerts.setdefault(i, [])
    if not any(t[:80] == x["t"][:80] for x in a):
        a.append({"t": t, "u": u})


# 1) Recreation.gov notices
for r in rows:                       # Recreation.gov id: the row's rg field, or its "rg-<id>" row id
    if not r.get("rg"):
        m = re.match(r"rg-(\d+)$", r["id"])
        if m:
            r["rg"] = m.group(1)
rg_rows = [r for r in rows if r.get("rg")]
for n, r in enumerate(rg_rows):
    d = get("https://www.recreation.gov/api/camps/campgrounds/" + str(r["rg"]))
    time.sleep(0.25)
    if not d:
        continue
    try:
        c = json.loads(d)["campground"]
    except Exception:
        continue
    u = "https://www.recreation.gov/camping/campgrounds/" + str(r["rg"])
    for no in c.get("notices") or []:
        if not no.get("active", True):
            continue
        t = text(no.get("notice_text") or "")
        if t and keep(t):
            add(r["id"], t, u)
    if n % 100 == 0:
        print("recreation.gov", n, "of", len(rg_rows), file=sys.stderr)

# 2) NPS campground schedule exceptions (closures with dates), matched by Recreation.gov id
MON = ["", "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
by_rg = {str(r["rg"]): r for r in rows if r.get("rg")}
codes = sorted({m.group(1) for r in rows for m in re.finditer(r"www\.nps\.gov/([a-z]{4})/", r.get("src") or "")})
y, mo, dd = (int(x) for x in DAY.split("-"))
for code in codes:
    d = get("https://www.nps.gov/%s/structured_data_%s.json" % (code, code))
    time.sleep(0.3)
    if not d:
        continue
    try:
        p = json.loads(d)
    except Exception:
        continue
    for cg in p.get("campgrounds") or []:
        m = re.search(r"campgrounds/(\d+)", cg.get("reservationURL") or "")
        r = by_rg.get(m.group(1)) if m else None
        if not r:
            continue
        for oh in (cg.get("operatingHours") or {}).values():
            for ex in (oh or {}).get("exceptions") or []:
                try:
                    me, de = int(ex.get("month_end_unformatted") or 0), int(ex.get("day_end_unformatted") or 0)
                    ms, ds = int(ex.get("month_start_unformatted") or 0), int(ex.get("day_start_unformatted") or 0)
                except Exception:
                    continue
                if not me:
                    continue
                import datetime as _dt
                today = _dt.date(y, mo, dd)
                hit = None
                for ys in (y - 1, y):
                    ye = ys if (ms, ds) <= (me, de) else ys + 1
                    try:
                        d0, d1 = _dt.date(ys, ms, ds), _dt.date(ye, me, de)
                    except Exception:
                        continue
                    if d0 <= today + _dt.timedelta(days=30) and d1 >= today:
                        hit = (d0, d1)
                if not hit:
                    continue
                (d0, d1) = hit
                ys, ye = d0.year, d1.year
                desc = (ex.get("description") or "").strip()
                t = (ex.get("name") or "Schedule change").strip() + " (%02d/%02d/%d – %02d/%02d/%d)" % (ms, ds, ys, me, de, ye) + (": " + desc if desc else "")
                if COND.search(t) or "clos" in t.lower():
                    add(r["id"], t, "https://www.nps.gov/%s/planyourvisit/campgrounds.htm" % code)

# 3) parks.ca.gov alert boxes, per park page
ca = {}
for r in rows:
    m = re.search(r"https?://www\.parks\.ca\.gov/\?page_id=\d+", r.get("src") or "")
    if m:
        ca.setdefault(m.group(0), []).append(r)
for k, (u, rs) in enumerate(ca.items()):
    h = get(u)
    time.sleep(0.3)
    if not h:
        continue
    for m in re.finditer(r'<div[^>]*class="[^"]*\balert-(?:danger|warning)\b[^"]*"[^>]*>(.*?)</div>\s*(?:</div>)?', h, re.S):
        t = re.sub(r"^\s*(Close|×)\s*", "", text(m.group(1)))
        if len(t) > 20 and keep(t):
            for r in rs:
                add(r["id"], t, u)

# 4) Forest Service: "Site Temporarily Closed" and its reason
for r in rows:
    m = re.search(r"https://www\.fs\.usda\.gov/[^\s\"']+", r.get("src") or "")
    if not m or "camping-cabins" in m.group(0):
        continue
    h = get(m.group(0))
    time.sleep(0.3)
    if not h:
        continue
    t = text(h)
    c = re.search(r"Site Temporarily Closed\s*(.{0,300}?)(?:Recreation Region|General Camping Info|Know Before You Go|$)", t)
    if c:
        add(r["id"], "Temporarily closed" + (": " + c.group(1).strip() if c.group(1).strip() else ""), m.group(0))

open(OUT, "w").write("/* Closures and conditions from official sources (tools/alerts.py). Shown in the Notes column. */\n"
                     "window.ALERTS_CHECKED = " + json.dumps(DAY) + ";\nwindow.ALERTS = " + json.dumps(alerts, ensure_ascii=False, separators=(",", ":")) + ";\n")
print(len(alerts), "campgrounds with notes;", sum(len(v) for v in alerts.values()), "notes", file=sys.stderr)
