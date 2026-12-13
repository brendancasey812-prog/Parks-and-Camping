# Yosemite map layers from the park's own GIS data (NPS public ArcGIS services, organization fBc8EJBxQRMcHlei).
#   python3 -I tools/yose_gis.py data/yose-gis.js YYYY-MM-DD
# Layers read:
#   YOSE_POI_Campgrounds        campgrounds, horse camps and the backpackers' campgrounds (night before / after a wilderness trip)
#   YOSE_PointsOfInterest       "Backcountry Campsite" points: Little Yosemite Valley and the High Sierra Camps' backpacker camps
#   YOSE_POI_Trailheads         trailhead points
#   YOSE_WildernessItineraries  wilderness zones, each marked camping allowed or not (simplified for the web)
# Writes window.YOSE_GIS. Needs network access to services1.arcgis.com.
import json, sys, time, urllib.request, urllib.parse
OUT, DAY = sys.argv[1], sys.argv[2]
BASE = "https://services1.arcgis.com/fBc8EJBxQRMcHlei/arcgis/rest/services/"
def layer(name, fields="*", where="1=1"):
    u = BASE + name + "/FeatureServer/0/query?" + urllib.parse.urlencode({"where": where, "outFields": fields, "outSR": 4326, "f": "geojson"})
    for i in range(4):
        try:
            with urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": "Mozilla/5.0"}), timeout=90) as r: return json.load(r)["features"]
        except Exception:
            time.sleep(3 + 3 * i)
    raise SystemExit("could not read " + name)
r5 = lambda c: [round(c[0], 5), round(c[1], 5)]
def simplify(pts, tol):                                   # Douglas-Peucker on lon/lat
    if len(pts) < 4: return pts
    a, b = pts[0], pts[-1]; dmax, idx = 0, 0
    dx, dy = b[0] - a[0], b[1] - a[1]; L = (dx * dx + dy * dy) ** 0.5 or 1e-12
    for i in range(1, len(pts) - 1):
        d = abs(dy * pts[i][0] - dx * pts[i][1] + b[0] * a[1] - b[1] * a[0]) / L
        if d > dmax: dmax, idx = d, i
    if dmax <= tol: return [a, b]
    return simplify(pts[:idx + 1], tol)[:-1] + simplify(pts[idx:], tol)
def ring(r):
    h = len(r) // 2                                       # a closed ring starts and ends on one point: simplify each half
    s = [r5(c) for c in simplify(r[:h + 1], 0.0006)[:-1] + simplify(r[h:], 0.0006)]
    return s if len(s) >= 4 else None
camps = []
for f in layer("YOSE_POI_Campgrounds"):
    p = f["properties"]; n = p["POINAME"]; note = p.get("NOTES") or ""
    if "admin use" in note: continue
    kind = "backpackers" if "Backpackers" in n else "horse" if "Horse" in n else "campground"
    camps.append({"name": n, "kind": kind, "ll": r5(f["geometry"]["coordinates"])[::-1]})
for f in layer("YOSE_PointsOfInterest", "POINAME,POITYPE", "POITYPE='Backcountry Campsite'"):
    camps.append({"name": f["properties"]["POINAME"].replace("Little Yosemite Valley Campground", "Little Yosemite Valley Backpackers Campground"),
                  "kind": "wilderness", "ll": r5(f["geometry"]["coordinates"])[::-1]})
ths = [{"name": f["properties"]["POINAME"].strip(), "ll": r5(f["geometry"]["coordinates"])[::-1]} for f in layer("YOSE_POI_Trailheads", "POINAME")]
zones = []
for f in layer("YOSE_WildernessItineraries", "ZONE_NUM,ZONE_NAME,ItinLocaName,CampingAllowed"):
    p, g = f["properties"], f["geometry"]
    if not g: continue
    polys = [g["coordinates"]] if g["type"] == "Polygon" else g["coordinates"]
    rings = [[x for x in (ring(r) for r in poly) if x] for poly in polys]
    rings = [r for r in rings if r]
    if rings: zones.append({"zone": p["ZONE_NUM"], "name": p["ZONE_NAME"], "area": p["ItinLocaName"], "camp": p["CampingAllowed"] == "Yes", "rings": rings})
with open(OUT, "w") as fh:
    fh.write("/* Yosemite map layers from the park's GIS data (NPS public ArcGIS services; tools/yose_gis.py; do not edit by hand).\n")
    fh.write("   camps: kind = campground | horse | backpackers (night before/after a wilderness trip) | wilderness (backcountry backpacker camp).\n")
    fh.write("   zones: wilderness itinerary zones; camp = camping allowed. Coordinates [lat, lng]; zone rings are [lng, lat] (GeoJSON order). */\n")
    fh.write("window.YOSE_GIS_CHECKED = " + json.dumps(DAY) + ";\n")
    fh.write("window.YOSE_GIS = " + json.dumps({"camps": camps, "trailheads": ths, "zones": zones}, separators=(",", ":")) + ";\n")
print(len(camps), "camps;", len(ths), "trailheads;", len(zones), "zones")
