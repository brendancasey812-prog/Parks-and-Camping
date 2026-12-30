# Newly available: nights that opened up at each Recreation.gov campground since the previous calendar read
# (cancellations), not nights released for the first time today.
#   python3 -I tools/new_nights.py <previous open-nights.js> <previous bookable.js> <current open-nights.js> data/new-nights.js
# A night counts when one campsite is free on it today, none was yesterday, and it was already released yesterday
# (before yesterday's last released night, and not on a 6- or 12-month release edge). bookable_now.py runs this before it overwrites open-nights.js.
import json, sys, datetime as dt

def load(path, name):
    try: s = open(path).read()
    except OSError: return None
    i = s.find("window." + name + " = ")
    if i < 0: return None
    j = s.index("\n", i)
    return json.loads(s[i + len("window." + name + " = "):j].rstrip().rstrip(";"))

def nights(path):
    start, runs = load(path, "OPEN_NIGHTS_FROM"), load(path, "OPEN_NIGHTS")
    if not start or runs is None: return None, {}
    d0 = dt.date.fromisoformat(start)
    return d0, {k: {d0 + dt.timedelta(days=a + i) for a, n in v for i in range(n)} for k, v in runs.items()}

def add_months(d, n):
    y, m = divmod(d.month - 1 + n, 12)
    y, m = d.year + y, m + 1
    for day in (d.day, 30, 29, 28):
        try: return dt.date(y, m, day)
        except ValueError: pass

def at_edge(d, p0, c0):
    # some sites in a campground release on a 6- or 12-month rolling window while others go further, so each day
    # one more night opens there: a first release, not a cancellation
    return any(add_months(p0, n) <= d <= add_months(c0, n) + dt.timedelta(days=1) for n in (6, 12))

def build(prev_open, prev_book, cur_open):
    p0, prev = nights(prev_open)
    c0, cur = nights(cur_open)
    book = load(prev_book, "BOOKABLE") or {}
    if not p0 or not c0 or c0 <= p0: return None, {}
    out = {}
    for k, ds in cur.items():
        last = (book.get(k) or {}).get("t")
        if not last or k not in book: continue          # no calendar yesterday: nothing to compare with
        last = dt.date.fromisoformat(last)
        new = [d for d in ds if d >= c0 and d < last and d not in prev.get(k, set()) and not at_edge(d, p0, c0)]
        if new: out[k] = [len(new), min(new).isoformat()]
    return p0, out

def write(path, since, out):
    with open(path, "w") as f:
        f.write("/* Newly available (tools/new_nights.py): nights that opened up at each Recreation.gov campground since the previous\n")
        f.write("   calendar read (cancellations; nights released for the first time are not counted).\n")
        f.write("   NEW_NIGHTS[id] = [nights that opened up, first such night]. Used by the Atlas \"New openings\" bubble. */\n")
        f.write("window.NEW_NIGHTS_SINCE = " + json.dumps(since.isoformat() if since else None) + ";\n")
        f.write("window.NEW_NIGHTS = " + json.dumps(out, separators=(",", ":"), sort_keys=True) + ";\n")

if __name__ == "__main__":
    since, out = build(sys.argv[1], sys.argv[2], sys.argv[3])
    write(sys.argv[4], since, out)
    print("new openings:", len(out), "campgrounds since", since)
