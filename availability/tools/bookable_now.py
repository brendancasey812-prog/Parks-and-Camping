# Is each Recreation.gov campground bookable today? Reads its booking calendar from today to the edge of the released window.
#   python3 -I tools/bookable_now.py tools/readings/<latest>.jsonl data/bookable.js YYYY-MM-DD [data/open-nights.js]
# It also writes data/open-nights.js: for each campground, every run of consecutive nights that ONE campsite has free
# (so a stay inside a run needs no site change), used by the Atlas date search.
# For each campground (facility id) it records, from the public availability calendar:
#   a  = nights (campsite-nights) that are "Available" right now, from today on
#   f  = the first night with an "Available" site
#   t  = the last night already released (Available / Reserved / cut off)
#   n  = the first night "NYR" (not yet released) after today
#   st = open (something can be booked now) | full (released but nothing available) | nyr (nothing released yet)
#        | fcfs (every night "Not Reservable") | closed (only Closed / Not Available) | none (no calendar)
import json, sys, time, datetime as dt, urllib.request, urllib.error
from concurrent.futures import ThreadPoolExecutor
readings, out, today = sys.argv[1], sys.argv[2], dt.date.fromisoformat(sys.argv[3])
out_nights = sys.argv[4] if len(sys.argv) > 4 else "data/open-nights.js"
rows = [json.loads(l) for l in open(readings)]
UA = {"User-Agent": "Mozilla/5.0 (parks-and-camping catalog)"}
def get(url):
    for i in range(5):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=25) as r: return json.load(r)
        except urllib.error.HTTPError as e:
            if 400 <= e.code < 500 and e.code != 429: return {}
            time.sleep(3 * (i + 1))
        except Exception:
            time.sleep(2 * (i + 1))
    return None
def months_from(d, last):
    y, m = d.year, d.month
    while (y, m) <= (last.year, last.month):
        yield f"{y}-{m:02d}"; y, m = (y + 1, 1) if m == 12 else (y, m + 1)
def probe(row):
    eid, r = row["id"], row["r"]
    st = set(r.get("statuses") or [])
    if not st: return eid, {"st": "none"}
    if not (st & {"Available", "Reserved", "NYR", "Not Available Cutoff"}): return eid, {"st": "fcfs" if "Not Reservable" in st else "closed"}
    last = dt.date.fromisoformat(r["last_released"]) if r.get("last_released") else None
    nyr = dt.date.fromisoformat(r["first_nyr"]) if r.get("first_nyr") else None
    end = max([x for x in (last, nyr) if x] or [today + dt.timedelta(days=200)])
    end = min(end + dt.timedelta(days=1), today + dt.timedelta(days=400))
    avail, first_av, last_rel, first_nyr, seen = 0, None, None, None, set()
    open_days, walk = set(), False                       # nights some site can be (or has been) reserved; first-come sites seen
    site_free = {}                                       # campsite id -> nights it is "Available"
    for ym in months_from(today, end):
        d = get(f"https://www.recreation.gov/api/camps/availability/campground/{eid}/month?start_date={ym}-01T00%3A00%3A00.000Z")
        if d is None: return eid, {"st": "err"}
        for sid, s in (d.get("campsites") or {}).items():
            for day, v in (s.get("availabilities") or {}).items():
                k = day[:10]
                if k < today.isoformat(): continue
                seen.add(v)
                if v == "Available":
                    avail += 1; first_av = min(first_av or k, k); site_free.setdefault(sid, set()).add(k)
                if v in ("Available", "Reserved", "Not Available Cutoff"): last_rel = max(last_rel or k, k)
                if v in ("Available", "Reserved", "Not Available Cutoff"): open_days.add(k)
                if v in ("Not Reservable", "Open"): walk = True
                if v == "NYR": first_nyr = min(first_nyr or k, k)
        time.sleep(0.15)
    if avail: s = "open"
    elif last_rel: s = "full"
    elif first_nyr and first_nyr > (today + dt.timedelta(days=380)).isoformat(): s = "closed"   # every night for the next year is closed; the next unreleased night is over a year out
    elif first_nyr: s = "nyr"
    elif "Not Reservable" in seen: s = "fcfs"
    else: s = "closed"
    o = {"st": s}
    if avail: o["a"] = avail; o["f"] = first_av
    if last_rel: o["t"] = last_rel
    if first_nyr: o["n"] = first_nyr
    # the reservable season seen in the live calendar: runs of open nights (gaps of up to 3 nights joined), today to the released edge
    runs, prev = [], None
    for k in sorted(open_days):
        d = dt.date.fromisoformat(k)
        if prev and (d - prev).days <= 4: runs[-1][1] = k
        else: runs.append([k, k])
        prev = d
    if runs: o["o"] = runs[:6]
    yrs = {}
    for k in sorted(open_days): yrs.setdefault(k[:4], [k, k])[1] = k
    if yrs: o["y"] = yrs                                 # per year: [first, last] night open for reservations in what was read
    if walk and (avail or last_rel): o["w"] = 1          # some sites are first-come ("Not Reservable" / "Open") beside reservable ones
    # runs of consecutive free nights at a single site, as [first night offset from today, number of nights];
    # a run inside a longer one is dropped (it adds no stay the longer one doesn't allow)
    runs1 = set()
    for nights in site_free.values():
        ds = sorted(dt.date.fromisoformat(k) for k in nights); start = prev = None
        for d in ds:
            if prev and (d - prev).days == 1: prev = d; continue
            if start: runs1.add(((start - today).days, (prev - start).days + 1))
            start = prev = d
        if start: runs1.add(((start - today).days, (prev - start).days + 1))
    keep = sorted(r for r in runs1 if not any(q != r and q[0] <= r[0] and q[0] + q[1] >= r[0] + r[1] for q in runs1))
    if keep: o["_runs"] = [list(r) for r in keep]
    return eid, o
res = {}
with ThreadPoolExecutor(6) as ex:
    for i, (eid, o) in enumerate(ex.map(probe, rows)):
        res[eid] = o
        if i % 100 == 0: print(i, len(rows), flush=True)
nights = {eid: o.pop("_runs") for eid, o in res.items() if "_runs" in o}
# keep yesterday's files to work out which nights opened up since then (tools/new_nights.py -> data/new-nights.js)
import os, shutil, tempfile, importlib.util
_tmp = tempfile.mkdtemp(); _po, _pb = os.path.join(_tmp, "open.js"), os.path.join(_tmp, "book.js")
for a, b in ((out_nights, _po), (out, _pb)):
    if os.path.exists(a): shutil.copy(a, b)
with open(out_nights, "w") as f:
    f.write("/* Free nights at each Recreation.gov campground, read from its public booking calendar (tools/bookable_now.py).\n")
    f.write("   OPEN_NIGHTS[id] = runs of consecutive nights one campsite has free: [first night as days after OPEN_NIGHTS_FROM, nights].\n")
    f.write("   A stay fits when a run starts on or before arrival and lasts through the last night. Loaded by the Atlas date search. */\n")
    f.write("window.OPEN_NIGHTS_FROM = " + json.dumps(today.isoformat()) + ";\n")
    f.write("window.OPEN_NIGHTS = " + json.dumps(nights, separators=(",", ":"), sort_keys=True) + ";\n")
print("open nights:", len(nights), "campgrounds with free stays")
_spec = importlib.util.spec_from_file_location("new_nights", os.path.join(os.path.dirname(os.path.abspath(__file__)), "new_nights.py"))
_nn = importlib.util.module_from_spec(_spec); _spec.loader.exec_module(_nn)
_since, _new = _nn.build(_po, _pb, out_nights)
_nn.write(os.path.join(os.path.dirname(out_nights), "new-nights.js"), _since, _new)
print("new openings:", len(_new), "campgrounds since", _since)
cnt = {}
for o in res.values(): cnt[o["st"]] = cnt.get(o["st"], 0) + 1
print(cnt)
with open(out, "w") as f:
    f.write("/* Is each Recreation.gov campground bookable today? Read from its public booking calendar (tools/bookable_now.py).\n")
    f.write("   st: open = some nights can be booked now (a = campsite-nights available, f = first such night); full = released but booked up;\n")
    f.write("   nyr = nothing released yet; fcfs = not reservable; closed; none = no calendar. t = last released night, n = first not-yet-released night.\n")
    f.write("   o = runs of nights open for reservations in the released window ([from, to] ...); y = per year, [first, last] open night read;\n   w = 1 when first-come sites sit beside reservable ones. */\n")
    f.write("window.BOOKABLE_CHECKED = " + json.dumps(today.isoformat()) + ";\n")
    f.write("window.BOOKABLE = " + json.dumps(res, separators=(",", ":"), sort_keys=True) + ";\n")
