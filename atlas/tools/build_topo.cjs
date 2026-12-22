/* Builds atlas/data/topo.js: river lines and place names for the Atlas map's "Names" layer.
   Sources (public domain):
     Natural Earth 10m (https://github.com/nvkelso/natural-earth-vector/tree/master/geojson):
       ne_10m_rivers_north_america, ne_10m_rivers_lake_centerlines, ne_10m_lakes_north_america, ne_10m_lakes, ne_10m_geography_regions_polys,
       ne_10m_geography_regions_elevation_points, ne_10m_geography_marine_polys
     USGS GNIS Domestic Names, national text file (https://prd-tnm.s3.amazonaws.com/StagedProducts/GeographicNames/DomesticNames/)
       summits, ranges, falls, glaciers
     AWS Terrain Tiles, terrarium zoom 8 (https://registry.opendata.aws/terrain-tiles/): only to rank summits by height
       (GNIS has no elevations); the elevations themselves are not shown.
   Usage: node atlas/tools/build_topo.cjs <natural-earth-dir> <gnis-txt> <terrarium-z8-dir>
   (needs the pngjs package; the downloads are not kept in the repo) */
const fs=require("fs"),path=require("path"),{PNG}=require("pngjs");
const [NE,GNIS,DEM]=process.argv.slice(2);
if(!NE||!GNIS||!DEM){console.error("usage: build_topo.cjs <ne-dir> <gnis-txt> <dem-dir>");process.exit(1)}
const ne=f=>JSON.parse(fs.readFileSync(path.join(NE,f+".geojson"),"utf8")).features;
const BOX=[[-126,24,-65,50],[-170,51,-129,72],[-161,18,-154,23]];          // lower 48, Alaska, Hawaii
const inBox=([x,y])=>BOX.some(([a,b,c,d])=>x>=a&&x<=c&&y>=b&&y<=d);
const r3=v=>Math.round(v*1000)/1000;
function dp(pts,tol){if(pts.length<3)return pts;const keep=new Uint8Array(pts.length);keep[0]=keep[pts.length-1]=1;const st=[[0,pts.length-1]];
  while(st.length){const [a,b]=st.pop();let md=0,mi=0;const [x1,y1]=pts[a],[x2,y2]=pts[b],dx=x2-x1,dy=y2-y1,L=dx*dx+dy*dy||1e-12;
    for(let i=a+1;i<b;i++){const [x,y]=pts[i];let t=((x-x1)*dx+(y-y1)*dy)/L;t=Math.max(0,Math.min(1,t));const ex=x1+t*dx-x,ey=y1+t*dy-y,d=ex*ex+ey*ey;if(d>md){md=d;mi=i}}
    if(md>tol*tol){keep[mi]=1;st.push([a,mi],[mi,b])}}return pts.filter((_,i)=>keep[i])}
const flat=pts=>pts.flatMap(([x,y])=>[r3(x),r3(y)]);
const lines=g=>g.type==="LineString"?[g.coordinates]:g.type==="MultiLineString"?g.coordinates:[];
const rings=g=>g.type==="Polygon"?[g.coordinates[0]]:g.type==="MultiPolygon"?g.coordinates.map(p=>p[0]):[];
function centroid(ring){let a=0,cx=0,cy=0;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const f=ring[j][0]*ring[i][1]-ring[i][0]*ring[j][1];a+=f;cx+=(ring[j][0]+ring[i][0])*f;cy+=(ring[j][1]+ring[i][1])*f}
  return a?[cx/(3*a),cy/(3*a),Math.abs(a/2)]:[ring[0][0],ring[0][1],0]}
const biggest=g=>rings(g).map(centroid).sort((p,q)=>q[2]-p[2])[0];
const mzOf=(p,def)=>Math.max(3,Math.round(+(p.min_label??p.MIN_LABEL??p.min_zoom??def)));

/* rivers: lines (drawn) + name; tolerance grows for minor rivers */
const rivers=[];
for(const f of ne("ne_10m_rivers_north_america")){const p=f.properties;if(!f.geometry)continue;
  for(const l of lines(f.geometry)){const pts=l.filter(inBox);if(pts.length<2)continue;const s=dp(pts,p.scalerank<=7?0.008:0.015);if(s.length<2)continue;
    rivers.push([p.name||"",Math.max(4,Math.round(+(p.min_zoom||p.scalerank||6))),flat(s)])}}

// the major rivers (Mississippi, Colorado, Columbia...) so the country view has its big rivers
for(const f of ne("ne_10m_rivers_lake_centerlines")){const p=f.properties;if(!f.geometry||p.featurecla!=="River"||+p.scalerank>7)continue;
  for(const l of lines(f.geometry)){const pts=l.filter(inBox);if(pts.length<2)continue;const s=dp(pts,0.01);if(s.length<2)continue;
    rivers.push([p.name||"",Math.max(3,Math.min(6,Math.round(+(p.min_zoom||p.scalerank||5)))),flat(s)])}}

/* labels: [type, name, lng, lat, minZoom] ; types: L lake, R range/region, S sea, P peak, W waterfall, G glacier */
const labels=[],seen=new Set();
const add=(t,n,x,y,mz)=>{if(!n||!inBox([x,y]))return;const k=t+n.toLowerCase()+Math.round(x*5)+"_"+Math.round(y*5);if(seen.has(k))return;seen.add(k);labels.push([t,n,r3(x),r3(y),mz])};
for(const f of [...ne("ne_10m_lakes"),...ne("ne_10m_lakes_north_america")]){const p=f.properties;if(!f.geometry||!p.name)continue;const c=biggest(f.geometry);if(c)add("L",p.name,c[0],c[1],mzOf(p,7))}
for(const f of ne("ne_10m_geography_regions_polys")){const p=f.properties;const n=p.NAME||p.name;if(!f.geometry||!n)continue;
  const cl=String(p.FEATURECLA||p.featurecla||"").toLowerCase();if(/continent|island|isthmus|peninsula|delta/.test(cl))continue;const c=biggest(f.geometry);if(c)add("R",n,c[0],c[1],mzOf(p,5))}
for(const f of ne("ne_10m_geography_marine_polys")){const p=f.properties;if(!f.geometry||!p.name)continue;const c=biggest(f.geometry);if(c&&(inBox([c[0],c[1]])||/Ocean|Gulf of Mexico|Gulf of Alaska/.test(p.name)))labels.push(["S",p.name,r3(c[0]),r3(c[1]),mzOf(p,3)])}
for(const f of ne("ne_10m_geography_regions_elevation_points")){const p=f.properties;if(p.name)add("P",p.name,f.geometry.coordinates[0],f.geometry.coordinates[1],5)}

/* GNIS: summits ranked by height from the terrain tiles, plus ranges, falls and glaciers */
const tileCache=new Map();
function elev(lat,lng){const n=256,fx=(lng+180)/360*n,r=lat*Math.PI/180,fy=(1-Math.log(Math.tan(r)+1/Math.cos(r))/Math.PI)/2*n,tx=Math.floor(fx),ty=Math.floor(fy);
  const k=tx+"_"+ty;if(!tileCache.has(k)){const fp=path.join(DEM,k+".png");tileCache.set(k,fs.existsSync(fp)?PNG.sync.read(fs.readFileSync(fp)):null)}
  const t=tileCache.get(k);if(!t)return null;const px=Math.floor((fx-tx)*t.width),py=Math.floor((fy-ty)*t.height);let best=-1e9;
  for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const x=Math.min(t.width-1,Math.max(0,px+dx)),y=Math.min(t.height-1,Math.max(0,py+dy)),i=(y*t.width+x)*4;
    const e=t.data[i]*256+t.data[i+1]+t.data[i+2]/256-32768;if(e>best)best=e}return best}
const G=fs.readFileSync(GNIS,"utf8").split("\n"),summits=[];
for(const line of G){const c=line.split("|");if(c.length<17)continue;const cls=c[2],n=c[1],la=+c[15],lo=+c[16];if(!la||!lo||!inBox([lo,la]))continue;
  if(cls==="Summit"){const e=elev(la,lo);if(e!=null)summits.push([n,lo,la,e])}
  else if(cls==="Range")add("R",n,lo,la,9);
  else if(cls==="Falls")add("W",n,lo,la,10);
  else if(cls==="Glacier")add("G",n,lo,la,9)}
// the highest summit in each grid cell, at three sizes: they show from zoom 6, 8 and 10
const tiers=[[2,6],[0.6,8],[0.2,10]],placed=new Set();
for(const [cell,mz] of tiers){const best=new Map();
  for(const s of summits){const k=Math.floor(s[1]/cell)+"_"+Math.floor(s[2]/cell);const b=best.get(k);if(!b||s[3]>b[3])best.set(k,s)}
  for(const s of best.values()){const k=s[0]+s[1]+s[2];if(placed.has(k))continue;placed.add(k);add("P",s[0],s[1],s[2],mz)}}

labels.sort((a,b)=>a[4]-b[4]);
// two files: the base (rivers and names shown when zoomed out) loads with the map; the detail names load from zoom 9
const head=`/* River lines and place names for the Atlas map (atlas/tools/build_topo.cjs; do not edit by hand).
   Natural Earth and USGS GNIS (public domain). rivers: [name, minZoom, [lng,lat,...]]; labels: [type, name, lng, lat, minZoom]
   types: L lake, R mountain range or region, S sea, P peak, W waterfall, G glacier */\n`;
const dir=path.join(__dirname,"..","data");fs.mkdirSync(dir,{recursive:true});
const base=head+`window.TOPO_BUILT="${new Date().toISOString().slice(0,10)}";\nwindow.TOPO=${JSON.stringify({rivers,labels:labels.filter(l=>l[4]<9)})};\n`;
const detail=head+`window.TOPO_DETAIL=${JSON.stringify(labels.filter(l=>l[4]>=9))};\n`;
fs.writeFileSync(path.join(dir,"topo.js"),base);fs.writeFileSync(path.join(dir,"topo-detail.js"),detail);
const cnt={};labels.forEach(l=>cnt[l[0]]=(cnt[l[0]]||0)+1);
console.log("rivers",rivers.length,"labels",labels.length,JSON.stringify(cnt),"base",(base.length/1024).toFixed(0)+" KB","detail",(detail.length/1024).toFixed(0)+" KB");
