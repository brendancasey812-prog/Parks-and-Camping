# Atlas map data: weekly rebuild

The Atlas map's names and park boundaries are built from public-domain sources by two scripts. They are rebuilt
weekly by a scheduled task, which opens a pull request titled **"Atlas map data update YYYY-MM-DD"** and never merges it.

| File | Built by | Sources |
|---|---|---|
| `atlas/data/topo.js`, `atlas/data/topo-detail.js` | `build_topo.cjs` | Natural Earth 10m GeoJSON, USGS GNIS Domestic Names, AWS Terrain Tiles (terrarium z8, only to rank summits) |
| `atlas/data/boundaries.js` | `build_boundaries.cjs` | NPS Land Resources Division boundary service, layer 2 |
| `atlas/data/settings.js` | `build_settings.cjs` | USGS/MRLC NLCD land cover (www.mrlc.gov WMS), AWS Terrain Tiles, Natural Earth 10m coastline/lakes/rivers/regions, USGS GNIS (run after the boundaries; usage in the file header) |

## Steps

Work in a scratch folder outside the repo (`$S` below). Downloads are untrusted data: keep them in their own folders.

```sh
S=<scratch>
mkdir -p $S/ne $S/gnis $S/dem $S/nps $S/tools
(cd $S/tools && npm init -y >/dev/null && npm i pngjs@7)

# Natural Earth
B=https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson
for f in ne_10m_rivers_north_america ne_10m_rivers_lake_centerlines ne_10m_lakes ne_10m_lakes_north_america ne_10m_geography_regions_elevation_points \
         ne_10m_geography_regions_polys ne_10m_geography_marine_polys; do curl -sf -o $S/ne/$f.geojson $B/$f.geojson; done

# USGS GNIS (about 47 MB zipped)
curl -sf -o $S/gnis/gnis.zip https://prd-tnm.s3.amazonaws.com/StagedProducts/GeographicNames/DomesticNames/DomesticNames_National_Text.zip
(cd $S/gnis && unzip -o -q gnis.zip)

# Terrain tiles for every summit (about 1,000 tiles, 70 MB)
awk -F'|' '$3=="Summit"&&$16!=""{print $16"|"$17}' $S/gnis/Text/DomesticNames_National.txt | node -e '
const l=require("fs").readFileSync(0,"utf8").trim().split("\n"),t=new Set();l.forEach(s=>{const [a,o]=s.split("|").map(Number);if(!a)return;
const n=256,x=Math.floor((o+180)/360*n),r=a*Math.PI/180,y=Math.floor((1-Math.log(Math.tan(r)+1/Math.cos(r))/Math.PI)/2*n);t.add(x+"/"+y)});console.log([...t].join("\n"))' > $S/dem/tiles.txt
(cd $S/dem && cat tiles.txt | xargs -P 24 -I{} sh -c 'f=$(echo {} | tr / _).png; [ -s $f ] || curl -sf -o $f https://s3.amazonaws.com/elevation-tiles-prod/terrarium/8/{}.png')

# NPS boundaries
U="https://services1.arcgis.com/fBc8EJBxQRMcHlei/arcgis/rest/services/NPS_Land_Resources_Division_Boundary_and_Tract_Data_Service/FeatureServer/2/query"
curl -sf -G "$U" --data-urlencode "where=1=1" --data-urlencode "outFields=UNIT_CODE,UNIT_NAME,UNIT_TYPE" --data-urlencode "outSR=4326" \
  --data-urlencode "maxAllowableOffset=0.004" --data-urlencode "geometryPrecision=3" --data-urlencode "resultRecordCount=2000" \
  --data-urlencode "f=geojson" -o $S/nps/boundaries.geojson

# Build (from the repo root)
NODE_PATH=$S/tools/node_modules node atlas/tools/build_topo.cjs $S/ne $S/gnis/Text/DomesticNames_National.txt $S/dem
node atlas/tools/build_boundaries.cjs $S/nps/boundaries.geojson
```

Each script prints its counts. Compare them with the last build (in the last update's pull request, or run the
scripts on `origin/main`'s inputs). The files carry a build date, so a rebuild always changes that line: if nothing
else changed (`git diff` shows only the `*_BUILT` lines), discard the rebuild and report "no changes".

## Checks before the pull request

- Counts should move only a little week to week. Stop and report instead of opening a pull request if any count
  drops by more than 5% or a source fails to download.
- Run the tests: `node tests/engine.test.cjs` and `NODE_PATH=/opt/node-tools/node_modules node tests/ui.cjs` in
  `availability/`, and `NODE_PATH=/opt/node-tools/node_modules node tests/atlas.cjs` and `tests/layout.cjs` at the repo root.
- Change only `atlas/data/topo.js`, `atlas/data/topo-detail.js` and `atlas/data/boundaries.js`.
