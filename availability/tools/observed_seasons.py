# Each campground's season as its Recreation.gov booking calendar shows it, kept year by year (data/observed.js).
#   python3 -I tools/observed_seasons.py data/bookable.js data/observed.js YYYY-MM-DD
# Run after tools/bookable_now.py every day. For each campground and calendar year it keeps:
#   f = the first night open for reservations (Available, Reserved or cut off) seen in that year
#   l = the last such night seen so far
#   x = 1 once the last night is final: the calendar has released nights at least 21 nights past it and none of them
#       opened, or the year is over
#   a = the day it was first read; a first night on or before it only means the season was already under way
#   s = the day it was last seen. Nights only ever widen the range, so a season read in December stays as the year goes on.
# Used for the First / Last date of season columns when no season is published for that year.
import json, re, sys, os, datetime as dt
src, out, today = sys.argv[1], sys.argv[2], dt.date.fromisoformat(sys.argv[3])
B = json.loads(re.search(r"window\.BOOKABLE = (\{.*?\});\n", open(src).read()).group(1))
O = {}
if os.path.exists(out):
    m = re.search(r"window\.OBSERVED = (\{.*?\});\n", open(out).read())
    if m: O = json.loads(m.group(1))
D = dt.date.fromisoformat
for k, b in B.items():
    yrs = b.get("y")
    if not yrs and b.get("o"):                           # older readings: rebuild from the runs
        yrs = {}
        for a, z in b["o"]:
            for y in range(int(a[:4]), int(z[:4]) + 1):
                lo, hi = max(a, f"{y}-01-01"), min(z, f"{y}-12-31")
                cur = yrs.setdefault(str(y), [lo, hi]); cur[0] = min(cur[0], lo); cur[1] = max(cur[1], hi)
    for y, (f, l) in (yrs or {}).items():
        c = O.setdefault(k, {}).setdefault(y, {"f": f, "l": l, "a": today.isoformat()})
        c["f"], c["l"], c["s"] = min(c["f"], f), max(c["l"], l), today.isoformat()
for k, ys in O.items():
    b = B.get(k, {})
    for y, c in ys.items():
        t = b.get("t")                                   # last night released on the calendar
        if int(y) < today.year or (t and D(t) >= D(c["l"]) + dt.timedelta(21)): c["x"] = 1
with open(out, "w") as fh:
    fh.write("/* Each campground's season as its Recreation.gov booking calendar shows it, by year (tools/observed_seasons.py; do not edit by hand).\n")
    fh.write("   f = first night open for reservations, l = last night seen so far, x = 1 when the last night is final, a = first read, s = last seen. */\n")
    fh.write("window.OBSERVED_CHECKED = " + json.dumps(today.isoformat()) + ";\n")
    fh.write("window.OBSERVED = " + json.dumps(O, separators=(",", ":"), sort_keys=True) + ";\n")
print(len(O), "campgrounds;", sum(len(v) for v in O.values()), "campground-years;", sum(1 for v in O.values() for c in v.values() if c.get("x")), "with a final last night")
