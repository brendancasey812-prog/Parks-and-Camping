# Yosemite's official history of seasonal opening and closing dates (NPS "Historical Seasonal Opening and Closing Dates",
# https://www.nps.gov/yose/planyourvisit/seasonal.htm, downloadable tables for campgrounds, roads and trails since 2000).
#   python3 -I tools/yose_history.py <Campgrounds.csv> <Roads.csv> <Trails.csv> data/yose-history.js YYYY-MM-DD
# Writes every year's open/close for each seasonal campground, Tioga and Glacier Point roads and the Half Dome cables, plus
# a typical (median) opening and closing and the range over the last normal years, used when a coming year is not published.
import csv, json, re, sys, statistics, datetime as dt
cg_csv, rd_csv, tr_csv, out, day = sys.argv[1:6]
MON = {m: i + 1 for i, m in enumerate(["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"])}
SITE = {"Bridalveil Creek": "nps-yosemite-national-park-bridalveil-creek", "Crane Flat": "nps-yosemite-national-park-crane-flat",
        "Tamarack Flat": "nps-yosemite-national-park-white-tamarack-flat", "White Wolf": "nps-yosemite-national-park-white-wolf",
        "Yosemite Creek": "nps-yosemite-national-park-yosemite-creek", "Porcupine Flat": "nps-yosemite-national-park-porcupine-flat",
        "Tuolumne Meadows": "yose-tuolumne", "Half Dome Cables": "half-dome-cables", "Tioga": "tioga-road", "Glacier Pt": "glacier-point-road"}
SKIP = {2020, 2021}                        # COVID closures: not a normal season
def md(s):
    m = re.match(r"\s*([A-Za-z]{3})[a-z]*\.?\s+(\d{1,2})", s or "")
    return (MON[m.group(1).lower()], int(m.group(2))) if m and m.group(1).lower() in MON else None
def span(s):
    s = (s or "").strip()
    if not s or re.search(r"did not open|closed|n/a", s, re.I): return None
    parts = re.split(r"\s*[-–]\s*", s, 1)
    a = md(parts[0]); b = md(parts[1]) if len(parts) > 1 else None
    return [a, b] if a else None
def year(v):
    m = re.match(r"\s*(\d{4})", v or ""); return int(m.group(1)) if m else None
hist = {}
def add(key, y, rng):
    if y and key: hist.setdefault(key, {})[y] = rng
for row in csv.DictReader(open(cg_csv, encoding="utf-8-sig")):
    y = year(row.get("Year"))
    for col, key in SITE.items():
        if col in row: add(key, y, span(row[col]))
for row in csv.DictReader(open(tr_csv, encoding="utf-8-sig")):
    add("half-dome-cables", year(row.get("Year")), span(row.get("Half Dome Cables")))
for row in csv.DictReader(open(rd_csv, encoding="utf-8-sig")):
    y = year(row.get("Year"))
    for name, key in (("Tioga", "tioga-road"), ("Glacier Pt", "glacier-point-road")):
        a, b = md(row.get(name + " Opened")), md(row.get(name + " Closed"))
        add(key, y, [a, b] if a else None)
def doy(p): return (dt.date(2001, p[0], p[1]) - dt.date(2001, 1, 1)).days
def back(n): d = dt.date(2001, 1, 1) + dt.timedelta(days=int(round(n))); return [d.month, d.day]
typical = {}
for key, ys in hist.items():
    recent = sorted([y for y in ys if y not in SKIP], reverse=True)[:12]
    opens = [doy(ys[y][0]) for y in recent if ys[y] and ys[y][0]]
    closes = [doy(ys[y][1]) for y in recent if ys[y] and ys[y][1] and doy(ys[y][1]) > doy(ys[y][0])]
    if len(opens) >= 3:
        typical[key] = {"years": [min(recent), max(recent)], "seasons": len(opens), "notOpened": sum(1 for y in recent if ys[y] is None),
                        "open": back(statistics.median(opens)), "openRange": [back(min(opens)), back(max(opens))]}
        if len(closes) >= 3: typical[key].update({"close": back(statistics.median(closes)), "closeRange": [back(min(closes)), back(max(closes))]})
with open(out, "w") as f:
    f.write("/* Yosemite's official seasonal history (NPS Historical Seasonal Opening and Closing Dates, https://www.nps.gov/yose/planyourvisit/seasonal.htm),\n")
    f.write("   built by tools/yose_history.py. YOSE_HISTORY[key][year] = [[month, day] opened, [month, day] closed] or null (did not open).\n")
    f.write("   YOSE_TYPICAL[key]: median opening/closing and range over recent normal years (2020-21 left out), for years NPS has not published yet. */\n")
    f.write("window.YOSE_HISTORY_CHECKED = " + json.dumps(day) + ";\n")
    f.write("window.YOSE_HISTORY = " + json.dumps({k: {str(y): v for y, v in sorted(ys.items())} for k, ys in hist.items()}, separators=(",", ":")) + ";\n")
    f.write("window.YOSE_TYPICAL = " + json.dumps(typical, separators=(",", ":")) + ";\n")
for k, t in typical.items(): print(k, t)
