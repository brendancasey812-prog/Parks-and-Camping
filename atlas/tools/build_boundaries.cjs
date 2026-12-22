/* Builds atlas/data/boundaries.js: National Park Service unit boundaries for the Atlas map.
   Source (public domain): NPS Land Resources Division boundary service, layer 2 (nps_boundary)
     https://services1.arcgis.com/fBc8EJBxQRMcHlei/arcgis/rest/services/NPS_Land_Resources_Division_Boundary_and_Tract_Data_Service/FeatureServer/2
     queried as GeoJSON with outSR=4326, maxAllowableOffset=0.004, geometryPrecision=3.
   Usage: node atlas/tools/build_boundaries.cjs <boundaries.geojson>
   Output: B = [[unitCode, unitName, [ring, ring, ...]], ...]; each ring is delta-encoded integers (degrees x 1000),
   first pair absolute. Rings smaller than about 0.25 km2 are dropped. */
const fs=require("fs"),path=require("path");
const src=process.argv[2];if(!src){console.error("usage: build_boundaries.cjs <geojson>");process.exit(1)}
const g=JSON.parse(fs.readFileSync(src,"utf8"));
const area=r=>{let a=0;for(let i=0,j=r.length-1;i<r.length;j=i++)a+=r[j][0]*r[i][1]-r[i][0]*r[j][1];return Math.abs(a/2)};
const enc=r=>{const out=[];let px=0,py=0;r.forEach(([x,y],i)=>{const ix=Math.round(x*1000),iy=Math.round(y*1000);if(i&&ix===px&&iy===py)return;out.push(ix-px,iy-py);px=ix;py=iy});return out};
const B=[];
for(const f of g.features){if(!f.geometry)continue;const p=f.properties,polys=f.geometry.type==="Polygon"?[f.geometry.coordinates]:f.geometry.type==="MultiPolygon"?f.geometry.coordinates:[];
  const rings=[];polys.forEach(pl=>pl.forEach(r=>{if(r.length>=4&&area(r)>0.00003)rings.push(enc(r))}));
  if(rings.length)B.push([p.UNIT_CODE,p.UNIT_NAME,rings])}
const out=`/* National Park Service unit boundaries (atlas/tools/build_boundaries.cjs; do not edit by hand).
   Source: NPS Land Resources Division boundary service (public domain). [unitCode, unitName, [delta-encoded rings, degrees x 1000]] */
window.NPS_BOUNDS_BUILT="${new Date().toISOString().slice(0,10)}";
window.NPS_BOUNDS=${JSON.stringify(B)};
`;
fs.writeFileSync(path.join(__dirname,"..","data","boundaries.js"),out);
console.log("units",B.length,"rings",B.reduce((a,b)=>a+b[2].length,0),"size",(out.length/1024).toFixed(0)+" KB");
