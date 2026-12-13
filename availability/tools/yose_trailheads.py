# Yosemite wilderness permit trailheads (entry points), from Recreation.gov's own permit data (permit 445859).
#   python3 -I tools/yose_trailheads.py data/yose-trailheads.js YYYY-MM-DD
# Reads https://www.recreation.gov/api/permitcontent/445859 (every trailhead, its description and camping rules)
# and the daily quotas for July of the coming season (https://www.recreation.gov/api/permitinyo/445859/availabilityv2).
# Writes window.YOSE_TRAILHEADS for the Permits tab. Winter-only and admin entry points are left out.
import json, re, sys, html, time, datetime as dt, urllib.request
OUT, DAY = sys.argv[1], sys.argv[2]
UA = {"User-Agent": "Mozilla/5.0", "Accept": "application/json"}
def get(u):
    for i in range(4):
        try:
            with urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=60) as r: return json.load(r)
        except Exception:
            time.sleep(2 + 3 * i)
    raise SystemExit("could not read " + u)
P = get("https://www.recreation.gov/api/permitcontent/445859")["payload"]
y = dt.date.fromisoformat(DAY).year + (1 if dt.date.fromisoformat(DAY).month >= 8 else 0)
Q = get(f"https://www.recreation.gov/api/permitinyo/445859/availabilityv2?start_date={y}-07-01&end_date={y}-07-31&commercial_acct=false")["payload"]
quota = {}
for d in Q.values():
    for k, v in d.items():
        t = ((v or {}).get("quota_usage_by_member_daily") or {}).get("total")
        if t is not None: quota[k] = max(quota.get(k, 0), t)

# Where each trailhead starts, by its code (the area names follow the park's roads; codes are Recreation.gov's)
AREA = [("Yosemite Valley", "Open all year", [411, 641, 701, 702, 703, 711, 721]),
        ("Wawona", "Open all year", [611, 621]),
        ("Glacier Point Road", "Usually mid-May", [631, 651, 652, 653, 661, 671, 681, 691, 692, 693]),
        ("Big Oak Flat Road", "Open all year", [421]),
        ("Tioga Road (west)", "Usually late May", [731, 741, 761, 762, 763, 771, 781, 782, 791]),
        ("Tioga Road (Tenaya Lake and May Lake)", "Usually late May", [801, 811, 821, 831, 851, 861]),
        ("Tuolumne Meadows", "Usually late May", [871, 872, 881, 882, 883, 884, 885, 886, 887, 888]),
        ("Tioga Pass", "Usually late May", [891, 901]),
        ("Hetch Hetchy and Evergreen Road", "Open all year", [751, 921, 922, 931, 941, 942, 951, 952, 953])]
AREA_OF = {c: (i, a, r) for i, (a, r, cs) in enumerate(AREA) for c in cs}
cl = lambda t: re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", t or ""))).strip()
BOILER = re.compile(r"(Along the Tuolumne Watershed|Please follow Leave No Trace|Half Dome is NOT available|If you want to)", re.I)
def rules(v):
    m = v.get("description_map") or {}
    t = cl(m.get("site_details")) or " ".join(s for s in re.split(r"(?<=\.)\s+", cl(m.get("need_to_know"))) if re.search(r"camp", s, re.I))
    t = " ".join(s for s in re.split(r"(?<=\.)\s+", t) if s and not BOILER.search(s) and not re.search(r"^(No (Donohue Pass|JMT)[^.]*|Donohue Pass Eligible)\.?$|trailhead is ", s.strip(), re.I))
    t = re.sub(r"^No Donoh?ue Pass/ ?JMT\.\s*|^No JMT/PCT\.\s*|^Donohue Pass Eligible\.\s*", "", t)
    t = re.sub(r"\bLYV\b", "Little Yosemite Valley", t).replace("HSC BP", "High Sierra Camp backpacker camp").replace("HSC", "High Sierra Camp")
    t = t.replace("Donoue", "Donohue").replace("Tavel", "Travel").replace("prhoibited", "prohibited")
    return t or "General rules: camp at least 1 air mile from any road"
rows, miss = [], []
for k, v in P["divisions"].items():
    if v.get("is_hidden") or not v.get("code"): continue
    c = int(v["code"]); n = v["name"]
    if c not in AREA_OF: miss.append(n); continue
    i, area, road = AREA_OF[c]
    jmt = "Yes" if re.search(r"Donohue Pass Eligible", n) else "No" if re.search(r"No Donohue", n) or re.search(r"No (Donohue|JMT)", rules(v)) else "—"
    name = re.sub(r"\bLYV\b", "Little Yosemite Valley", re.sub(r"\s*\((No Donohue Pass|Donohue Pass Eligible)\)", "", n).replace("->", " → "))
    rows.append({"i": i, "area": area, "name": name, "code": str(c), "quota": quota.get(k), "camp": rules(v), "jmt": jmt,
                 "xc": bool(re.search(r"cross-country", n, re.I)), "road": road, "id": k})
if miss: print("not placed in an area (add its code to AREA):", miss)
rows.sort(key=lambda r: (r["i"], r["name"]))
for r in rows: r.pop("i")
with open(OUT, "w") as fh:
    fh.write("/* Yosemite wilderness permit trailheads from Recreation.gov's permit data (tools/yose_trailheads.py; do not edit by hand).\n")
    fh.write(f"   quota = people a day who can start there (July {y}); camp = where the first night may be; jmt = Donohue Pass / John Muir Trail allowed. */\n")
    fh.write("window.YOSE_TRAILHEADS_CHECKED = " + json.dumps(DAY) + ";\n")
    fh.write("window.YOSE_TRAILHEADS = " + json.dumps(rows, ensure_ascii=False, separators=(",", ":")) + ";\n")
print(len(rows), "trailheads;", sum(1 for r in rows if r["quota"] is not None), "with a quota")
