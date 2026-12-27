# Map location of every campground row, from official sources.
#   node tools/camp_rows.cjs > /tmp/rows.json          (the rows as the site builds them)
#   python3 -I tools/camp_geo.py /tmp/rows.json data/camp-geo.js YYYY-MM-DD
# Sources, in order:
#   1. coordinates already in the row's data (Recreation.gov facility record in data/federal.js, Oregon State Parks page in data/oregon.js)
#   2. Recreation.gov campground record (www.recreation.gov/api/camps/campgrounds/<id>) for rows with a Recreation.gov id
#   3. park GIS: Yosemite (YOSE_POI_Campgrounds, YOSE_PointsOfInterest lodging and backcountry camps) and Joshua Tree (JOTR_Campgrounds) on NPS public ArcGIS services
#   4. California State Parks: the park's location on its own parks.ca.gov page (the "Directions" link) - a park point, not the campground itself (kind "p")
# Writes window.CAMP_GEO = { rowId: [lat, lng, kind, source] } with kind "c" (the campground) or "p" (the park's location).
import json, re, sys, time, unicodedata, urllib.request, urllib.parse, html as H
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
norm = lambda s: re.sub(r"[^a-z0-9]", "", unicodedata.normalize("NFKD", re.sub(r"\b(campground|campgrounds|camp|the|state park|state beach|state recreation area|national park)\b", "", H.unescape(str(s)).lower())).encode("ascii", "ignore").decode())
rows = [r for r in json.load(open(ROWS)) if not r["id"].startswith("sys-")]
CA_REG = {"North Coast", "Cascades", "Central Valley", "Desert", "Southern California", "Bay Area", "Central Coast", "Sierra Nevada", "Statewide", "Channel Islands", "Southern Oregon", "Central Oregon & Cascades"}
west = lambda r: r.get("region") in CA_REG   # California and Oregon rows: a point outside the two states is a wrong match
inbox = lambda v: (32 <= v[0] <= 46.5 and -125 <= v[1] <= -114) if v else False
inus = lambda v: (17 <= v[0] <= 72 and -180 <= v[1] <= -64) if v else False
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
# 2b. Recreation.gov campsite records: the middle of the campground's campsites (for campgrounds whose own record has no or a wrong location)
def sites_mid(rg):
    d = get("https://www.recreation.gov/api/search/campsites?fq=asset_id%3A" + rg + "&size=300") or {}
    c = [x for x in d.get("campsites") or [] if x.get("latitude") and x.get("longitude")]
    if not c: return None
    la, lo = sorted(float(x["latitude"]) for x in c), sorted(float(x["longitude"]) for x in c)
    return la[len(la) // 2], lo[len(lo) // 2]
def rgid(r): return r.get("rg") or (re.search(r"recreation\.gov/camping/campgrounds/(\d+)", r.get("src") or "") or [None, None])[1]
for r in rows:
    g = geo.get(r["id"]); rg = rgid(r)
    if (g and (inbox(g) if west(r) else inus(g))) or not rg: continue
    m = sites_mid(rg)
    if m: geo[r["id"]] = [r5(m[0]), r5(m[1]), "c", "https://www.recreation.gov/camping/campgrounds/" + rg + " (campsite locations)"]
    time.sleep(0.3)
# 2c. NPS park data (www.nps.gov/<park>/structured_data_<park>.json): the park's own campground list with locations
NPSCODE = {"Death Valley National Park": "deva", "Lava Beds National Monument": "labe", "Sequoia & Kings Canyon National Parks": "seki", "Lassen Volcanic National Park": "lavo",
           "Devils Postpile National Monument": "depo", "Whiskeytown National Recreation Area": "whis", "Yosemite National Park": "yose", "Joshua Tree National Park": "jotr",
           "Pinnacles National Park": "pinn", "Redwood National and State Parks": "redw", "Channel Islands National Park": "chis", "Point Reyes National Seashore": "pore",
           "Golden Gate National Recreation Area": "goga", "Mojave National Preserve": "moja", "Santa Monica Mountains National Recreation Area": "samo", "Crater Lake National Park": "crla"}
npsc = {}
def nps_camps(code):
    if code not in npsc:
        raw = get("https://www.nps.gov/" + code + "/structured_data_" + code + ".json", js=False) or ""
        out = []
        try:
            def walk(o):
                if isinstance(o, dict):
                    loc = o.get("location")
                    if isinstance(loc, dict) and loc.get("latitude") and "campgroundID" in o and o.get("name"):
                        out.append((o["name"], float(loc["latitude"]), float(loc["longitude"])))
                    for v in o.values(): walk(v)
                elif isinstance(o, list):
                    for v in o: walk(v)
            walk(json.loads(raw.lstrip("\ufeff")))
        except Exception:
            pass
        npsc[code] = out
    return npsc[code]
for r in rows:
    code = NPSCODE.get(r["park"])
    if r["id"] in geo or not code: continue
    k = norm(re.sub(r"\(.*?\)", "", r["name"]))
    if not k: continue
    C = nps_camps(code)
    hit = [p for p in C if norm(re.sub(r"\(.*?\)", "", p[0])) == k] or [p for p in C if norm(p[0]).startswith(k)]
    if hit: geo[r["id"]] = [r5(hit[0][1]), r5(hit[0][2]), "c", "https://www.nps.gov/" + code + "/planyourvisit/campgrounds.htm (NPS park data)"]
# 2c'. NPS rows the park data does not list as a campground: the park's visitor center from the same file (kind "p", a park point)
for r in rows:
    code = NPSCODE.get(r["park"])
    if r["id"] in geo or not code: continue
    raw = get("https://www.nps.gov/" + code + "/structured_data_" + code + ".json", js=False) or ""
    try: vc = [v for v in json.loads(raw.lstrip("\ufeff")).get("visitorCenters") or [] if (v.get("location") or {}).get("latitude")]
    except Exception: vc = []
    if vc: geo[r["id"]] = [r5(vc[0]["location"]["latitude"]), r5(vc[0]["location"]["longitude"]), "p", "https://www.nps.gov/" + code + "/ (NPS park data: visitor center)"]
# 2d. Forest Service campground pages ("Latitude / Longitude" under Getting There)
for r in rows:
    if r["id"] in geo: continue
    for u in dict.fromkeys(re.findall(r"https://www\.fs\.usda\.gov/[^\"\s]+", r.get("src") or "")):
        t = get(u, js=False) or ""
        m = re.search(r"Latitude:\s*</b>\s*(-?\d+\.\d+).*?Longitude:\s*</b>\s*(-?\d+\.\d+)", t, re.S)
        if m: geo[r["id"]] = [r5(m.group(1)), r5(m.group(2)), "c", u]; break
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
    cands = re.findall(r"https?://www\.parks\.ca\.gov/\?page_id=\d+", r.get("src") or "") + [pages.get(k) or next((v for n, v in pages.items() if n and (n.startswith(k) or k.startswith(n)) and min(len(n), len(k)) >= 6), None)]
    hit = None
    for u in dict.fromkeys(c for c in cands if c):                 # the row's own source pages first, then the park's page from the index
        if u not in cache:
            t = get(u, js=False) or ""
            g = re.search(r"daddr=(-?\d+\.\d+),\s*(-?\d+\.\d+)", t) or re.search(r"textField1=(-?\d+\.\d+)&(?:amp;)?textField2=(-?\d+\.\d+)", t) or re.search(r"maps/place/[^\"]*/@(-?\d+\.\d+),(-?\d+\.\d+)", t)
            cache[u] = (float(g.group(1)), float(g.group(2))) if g else None
            time.sleep(0.3)
        if cache[u]: hit = u; break
    if hit: geo[r["id"]] = [r5(cache[hit][0]), r5(cache[hit][1]), "p", hit]
    else: miss.append(r["park"] + " / " + r["name"])
miss += [r["park"] + " / " + r["name"] for r in rows if r["id"] not in geo and r["agency"] != "California State Parks"]
# 5. a record whose longitude lost its minus sign (120.29 for -120.29), and rows whose records carry no location at all,
#    placed on the named feature from USGS GNIS (kind "p", approximate)
for k, v in list(geo.items()):
    if v[1] > 0 and inus([v[0], -v[1]]): geo[k] = [v[0], -v[1], v[2], str(v[3]) + " (longitude sign corrected)"]
MANUAL_GEO = {
    "rg-10363742": [46.69205, -121.07445, "p", "USGS GNIS: Tieton Pond (lake), Yakima County, WA"],
    "rg-10196202": [37.63111, -107.88507, "p", "USGS GNIS: Sig Creek (stream), San Juan County, CO"],
    "rg-10325231": [40.80873, -109.46841, "p", "USGS GNIS: Red Spring, Daggett County, UT (US-191 north of Vernal, the record's address)"],
}
for k, v in MANUAL_GEO.items():
    if k not in geo and k in {r["id"] for r in rows}: geo[k] = v
# California and Oregon rows keep points inside the two states only; other rows keep points inside the U.S. (guards against a wrong match)
byid = {r["id"]: r for r in rows}
for k, v in list(geo.items()):
    r = byid.get(k, {})
    if not (inbox(v) if west(r) else inus(v)): miss.append(k + " (outside " + ("CA/OR" if west(r) else "the U.S.") + ")"); del geo[k]
with open(OUT, "w") as fh:
    fh.write("/* Map location of each campground row (tools/camp_geo.py; do not edit by hand).\n   [lat, lng, kind, source]: kind c = the campground itself, p = the park's location from its official page. */\n")
    fh.write("window.CAMP_GEO_CHECKED = " + json.dumps(DAY) + ";\n")
    fh.write("window.CAMP_GEO = " + json.dumps(geo, separators=(",", ":")) + ";\n")
print(len(geo), "of", len(rows), "rows placed;", sum(1 for v in geo.values() if v[2] == "p"), "at the park's location")
print("not placed (" + str(len(miss)) + "):", "; ".join(miss))
