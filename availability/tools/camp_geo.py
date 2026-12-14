# Map location of every campground row, from official sources.
#   node tools/camp_rows.cjs > /tmp/rows.json          (the rows as the site builds them)
#   python3 -I tools/camp_geo.py /tmp/rows.json data/camp-geo.js YYYY-MM-DD
# Sources, in order:
#   1. coordinates already in the row's data (Recreation.gov facility record in data/federal.js, Oregon State Parks page in data/oregon.js)
#   2. Recreation.gov campground record (www.recreation.gov/api/camps/campgrounds/<id>) for rows with a Recreation.gov id
#   3. park GIS: Yosemite (YOSE_POI_Campgrounds, YOSE_PointsOfInterest lodging and backcountry camps) and Joshua Tree (JOTR_Campgrounds) on NPS public ArcGIS services
#   4. California State Parks: the park's location on its own parks.ca.gov page (the "Directions" link) - a park point, not the campground itself (kind "p")
# Writes window.CAMP_GEO = { rowId: [lat, lng, kind, source] } with kind "c" (the campground) or "p" (the park's location).
import json, re, sys, time, urllib.request, urllib.parse, html as H
ROWS, OUT, DAY = sys.argv[1], sys.argv[2], sys.argv[3]
UA = {"User-Agent": "Mozilla/5.0"}
def get(u, js=True):
    for i in range(4):
        try:
            with urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=60) as r:
                b = r.read(); return json.loads(b) if js else b.decode("utf-8", "replace")
        except Exception:
            time.sleep(2 + 3 * i)
    return None
r5 = lambda x: round(float(x), 5)
norm = lambda s: re.sub(r"[^a-z0-9]", "", re.sub(r"\b(campground|campgrounds|camp|the|state park|state beach|state recreation area|national park)\b", "", H.unescape(str(s)).lower()))
rows = [r for r in json.load(open(ROWS)) if not r["id"].startswith("sys-")]
geo, miss = {}, []
for r in rows:
    if r.get("ll"): geo[r["id"]] = [r5(r["ll"][0]), r5(r["ll"][1]), "c", r.get("llsrc") or "Recreation.gov / Oregon State Parks record"]
# 2. Recreation.gov campground records
for r in rows:
    if r["id"] in geo: continue
    rg = r.get("rg") or (re.search(r"recreation\.gov/camping/campgrounds/(\d+)", r.get("src") or "") or [None, None])[1]
    if not rg: continue
    d = get("https://www.recreation.gov/api/camps/campgrounds/" + rg)
    c = d and d.get("campground") or {}
    if c.get("facility_latitude"):
        geo[r["id"]] = [r5(c["facility_latitude"]), r5(c["facility_longitude"]), "c", "https://www.recreation.gov/camping/campgrounds/" + rg]
    time.sleep(0.3)
# 3. park GIS
NPS = "https://services1.arcgis.com/fBc8EJBxQRMcHlei/arcgis/rest/services/"
def layer(name, where="1=1", field="POINAME"):
    d = get(NPS + name + "/FeatureServer/0/query?" + urllib.parse.urlencode({"where": where, "outFields": field, "outSR": 4326, "f": "json"})) or {}
    return [(f["attributes"][field], f["geometry"]["y"], f["geometry"]["x"]) for f in d.get("features", []) if f.get("geometry")]
pts = {"Yosemite National Park": layer("YOSE_POI_Campgrounds") + layer("YOSE_PointsOfInterest", "POITYPE IN ('Lodging','Backcountry Campsite')"),
       "Joshua Tree National Park": layer("JOTR_Campgrounds_AGOL_20220112", field="NAME")}
SRC = {"Yosemite National Park": "Yosemite National Park GIS (NPS)", "Joshua Tree National Park": "Joshua Tree National Park GIS (NPS)"}
for r in rows:
    if r["id"] in geo or r["park"] not in pts: continue
    k = norm(re.sub(r"\(.*?\)", "", r["name"]))
    if not k: continue
    hit = [p for p in pts[r["park"]] if norm(p[0]) == k] or [p for p in pts[r["park"]] if norm(p[0]).startswith(k) or k.startswith(norm(p[0]))]
    if hit: geo[r["id"]] = [r5(hit[0][1]), r5(hit[0][2]), "c", SRC[r["park"]]]
# 4. California State Parks: the park's own page
idx = get("https://www.parks.ca.gov/?page_id=21805", js=False) or ""
pages = {norm(n): "https://www.parks.ca.gov/?page_id=" + i for i, n in re.findall(r'href="[^"]*\?page_id=(\d+)"[^>]*>([^<]{3,90})<', idx)}
ALIAS = {"patrickspoint": "suemeg", "redwoodnationalandstateparks": "jedediahsmithredwoods", "sugarpinepoint": "edzbergsugarpinepoint"}
cache = {}
for r in rows:
    if r["id"] in geo or r["agency"] != "California State Parks": continue
    k = norm(r["park"]); k = ALIAS.get(k, k)
    m = re.search(r"https?://www\.parks\.ca\.gov/\?page_id=\d+", r.get("src") or "")
    u = m.group(0) if m else pages.get(k) or next((v for n, v in pages.items() if n and (n.startswith(k) or k.startswith(n)) and min(len(n), len(k)) >= 6), None)
    if not u: miss.append(r["park"] + " / " + r["name"]); continue
    if u not in cache:
        t = get(u, js=False) or ""
        g = re.search(r"daddr=(-?\d+\.\d+),\s*(-?\d+\.\d+)", t) or re.search(r"textField1=(-?\d+\.\d+)&(?:amp;)?textField2=(-?\d+\.\d+)", t)
        cache[u] = (float(g.group(1)), float(g.group(2))) if g else None
        time.sleep(0.3)
    if cache[u]: geo[r["id"]] = [r5(cache[u][0]), r5(cache[u][1]), "p", u]
    else: miss.append(r["park"] + " / " + r["name"])
miss += [r["park"] + " / " + r["name"] for r in rows if r["id"] not in geo and r["agency"] != "California State Parks"]
# keep points inside California and Oregon only (guards against a wrong match)
for k, v in list(geo.items()):
    if not (32 <= v[0] <= 46.5 and -125 <= v[1] <= -114): miss.append(k + " (outside CA/OR)"); del geo[k]
with open(OUT, "w") as fh:
    fh.write("/* Map location of each campground row (tools/camp_geo.py; do not edit by hand).\n   [lat, lng, kind, source]: kind c = the campground itself, p = the park's location from its official page. */\n")
    fh.write("window.CAMP_GEO_CHECKED = " + json.dumps(DAY) + ";\n")
    fh.write("window.CAMP_GEO = " + json.dumps(geo, separators=(",", ":")) + ";\n")
print(len(geo), "of", len(rows), "rows placed;", sum(1 for v in geo.values() if v[2] == "p"), "at the park's location")
print("not placed (" + str(len(miss)) + "):", "; ".join(miss))
