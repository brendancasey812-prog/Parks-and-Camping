/* Parks Atlas map layers: base map choice (our terrain, USGS Topo, USGS Imagery), river lines and a "Names" layer
   (rivers, lakes, peaks, ranges, seas, waterfalls, glaciers) drawn on one canvas with collision so labels never overlap.
   Data: data/topo.js (loads with the map) and data/topo-detail.js (loads the first time you zoom in to 9). */
(function(){
"use strict";
const store={get(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const load=src=>new Promise((ok,no)=>{const s=document.createElement("script");s.src=src;s.onload=ok;s.onerror=no;document.head.appendChild(s)});
const USGS=s=>`https://basemap.nationalmap.gov/arcgis/rest/services/${s}/MapServer/tile/{z}/{y}/{x}`;
const USGS_ATTR='<a href="https://www.usgs.gov/programs/national-geospatial-program/national-map" target="_blank" rel="noopener">USGS The National Map</a>';

/* our own terrain tiles (512 px). Pyramid level = map zoom - 1. Levels 0-7 cover the West; levels 8-10 cover
   California and Oregon (DETAIL box), so outside it we go straight to level 7 instead of asking for tiles that
   don't exist. On high-density screens (iPhone, iPad, Retina) a tile is drawn from the 4 tiles one level down,
   so it is as sharp as the screen. Missing tiles fall back to a scaled parent. */
const DETAIL={max:10,w:-124.8,e:-114.0,n:46.35,s:32.4};
const tx=(lon,z)=>Math.floor((lon+180)/360*2**z),ty=(lat,z)=>{const r=lat*Math.PI/180;return Math.floor((1-Math.log(Math.tan(r)+1/Math.cos(r))/Math.PI)/2*2**z)};
const inDetail=(z,x,y)=>z<=7||(z<=DETAIL.max&&x>=tx(DETAIL.w,z)&&x<=tx(DETAIL.e,z)&&y>=ty(DETAIL.n,z)&&y<=ty(DETAIL.s,z));
const tileUrl=(z,x,y)=>`../tiles/${z}/${x}/${y}.webp`;
const DPR=Math.min(2,Math.round(window.devicePixelRatio||1));
const Terrain=L.GridLayer.extend({createTile(co,done){const size=this.getTileSize(),t=document.createElement("canvas");t.width=size.x*DPR;t.height=size.y*DPR;
  const g=t.getContext("2d"),W=t.width,z=co.z-1;
  // the level to start from: never above what exists here
  let top=z;while(top>7&&!inDetail(top,co.x>>(z-top),co.y>>(z-top)))top--;
  const parent=lv=>{const zz=top-lv;if(zz<0){done(null,t);return}const im=new Image();im.decoding="async";
    im.onload=()=>{const n=2**(z-zz),s=im.width/n;g.drawImage(im,(co.x%n)*s,(co.y%n)*s,s,s,0,0,W,W);done(null,t)};
    im.onerror=()=>parent(lv+1);im.src=tileUrl(zz,co.x>>(z-zz),co.y>>(z-zz))};
  // sharp path: 4 children one level down (high-density screens, where they exist)
  if(DPR>1&&top===z&&inDetail(z+1,co.x*2,co.y*2)){let left=4,bad=false;const h=W/2;
    for(let i=0;i<4;i++){const dx=i&1,dy=i>>1,im=new Image();im.decoding="async";
      im.onload=()=>{if(bad)return;g.drawImage(im,dx*h,dy*h,h,h);if(--left===0)done(null,t)};
      im.onerror=()=>{if(bad)return;bad=true;g.clearRect(0,0,W,W);parent(0)};
      im.src=tileUrl(z+1,co.x*2+dx,co.y*2+dy)}}
  else parent(0);
  return t}});
const BASES={
  terrain:{label:"Terrain",note:"Fast, works offline",max:16,make:()=>new Terrain({tileSize:512,minZoom:3,maxZoom:16,maxNativeZoom:11,keepBuffer:4,updateWhenZooming:false,className:"terrain",
    attribution:'Terrain: <a href="https://registry.opendata.aws/terrain-tiles/" target="_blank" rel="noopener">AWS Terrain Tiles</a> · Natural Earth · USGS GNIS'})},
  topo:{label:"Topo",note:"USGS contours, trails, names",max:16,make:()=>L.tileLayer(USGS("USGSTopo"),{maxZoom:16,maxNativeZoom:16,keepBuffer:3,updateWhenZooming:false,attribution:USGS_ATTR,className:"usgs",crossOrigin:true})},
  imagery:{label:"Satellite",note:"USGS imagery, our names on top",max:16,make:()=>L.tileLayer(USGS("USGSImageryOnly"),{maxZoom:16,maxNativeZoom:16,keepBuffer:3,updateWhenZooming:false,attribution:USGS_ATTR,className:"usgs",crossOrigin:true})}
};

/* label styles: priority (lower first), font, colors */
const ST={S:{p:0,f:"italic 600 13px Fraunces,Georgia,serif",c:"#2b6a93",h:"rgba(235,244,250,.9)",sp:2},
  R:{p:1,f:"600 11px Inter,system-ui,sans-serif",c:"#6b4a2c",h:"rgba(250,243,232,.85)",sp:2.2,up:1},
  L:{p:2,f:"italic 500 12px Fraunces,Georgia,serif",c:"#1d6696",h:"rgba(235,244,250,.9)"},
  V:{p:3,f:"italic 500 11.5px Fraunces,Georgia,serif",c:"#1f6f9e",h:"rgba(235,244,250,.9)"},
  P:{p:4,f:"600 11px Inter,system-ui,sans-serif",c:"#3b2b1d",h:"rgba(255,250,240,.9)",mark:"▲"},
  G:{p:5,f:"italic 500 10.5px Inter,system-ui,sans-serif",c:"#2f7fa6",h:"rgba(240,248,252,.9)",mark:"❄"},
  W:{p:6,f:"italic 500 10.5px Inter,system-ui,sans-serif",c:"#2f7fa6",h:"rgba(240,248,252,.9)",mark:"≋"}};

function attach(map,{onReady}={}){
  const st={base:store.get("atlas.base","terrain"),names:store.get("atlas.names",true)};
  let autoTopo=null,baseLayer=null,riversLayer=null,ready=false,detail=false,detailLoading=false;
  map.createPane("rivers").style.zIndex=240;map.createPane("names").style.zIndex=420;
  const names=map.getPane("names");names.style.pointerEvents="none";
  const cv=document.createElement("canvas");cv.className="namescv";map.getContainer().appendChild(cv);
  const ctx=cv.getContext("2d");

  function setBase(k){if(!BASES[k])k="terrain";st.base=k;store.set("atlas.base",k);
    if(baseLayer)map.removeLayer(baseLayer);baseLayer=BASES[k].make().addTo(map);baseLayer.bringToBack();
    map.setMaxZoom(BASES[k].max);map.getContainer().dataset.base=k;if(typeof syncAuto==="function")syncAuto();syncRivers();draw();paintCtl()}
  const showsTopo=()=>st.base==="topo"||!!autoTopo;
  const syncRivers=()=>{if(!riversLayer)return;st.names&&!showsTopo()?riversLayer.addTo(map):map.removeLayer(riversLayer)};
  function setNames(on){st.names=on;store.set("atlas.names",on);syncRivers();draw();paintCtl()}

  /* rivers: one canvas renderer, line weight by importance, hidden below each river's own zoom */
  function buildRivers(){const r=L.canvas({pane:"rivers",padding:.3}),grp=L.layerGroup();
    (window.TOPO.rivers||[]).forEach(([n,mz,c])=>{const ll=[];for(let i=0;i<c.length;i+=2)ll.push([c[i+1],c[i]]);
      const pl=L.polyline(ll,{renderer:r,interactive:false,color:"#4f93bf",opacity:.85,weight:mz<=4?2.2:mz<=6?1.5:1});pl._mz=mz;pl._name=n;pl._ll=ll;pl._bb=L.latLngBounds(ll);grp.addLayer(pl)});
    riversLayer=grp;
    // these lines are country-scale: past zoom 10 the Topo map is the accurate one
    const vis=()=>{const z=map.getZoom();grp.eachLayer(l=>l.setStyle({opacity:l._mz<=z+.5&&z<=10.2?.85:0}))};map.on("zoomend",vis);vis();
    syncRivers()}

  /* names: candidates in view, by priority, placed only where they don't collide */
  let raf=0;const draw=()=>{if(raf)return;raf=requestAnimationFrame(()=>{raf=0;paint()})};
  const grid=new Map(),addGrid=list=>list.forEach(l=>{const k=Math.floor(l[2])+"_"+Math.floor(l[3]);if(!grid.has(k))grid.set(k,[]);grid.get(k).push(l)});
  let gridBase=false,gridDetail=false;
  const inView=(W,E,S,N)=>{const out=[];for(let x=Math.floor(W);x<=Math.floor(E);x++)for(let y=Math.floor(S);y<=Math.floor(N);y++){const c=grid.get(x+"_"+y);if(c)out.push(...c)}return out};
  let paintedAt=null;
  function paint(){
    const s=map.getSize(),dpr=window.devicePixelRatio||1;
    if(cv.width!==s.x*dpr||cv.height!==s.y*dpr){cv.width=s.x*dpr;cv.height=s.y*dpr;cv.style.width=s.x+"px";cv.style.height=s.y+"px"}
    ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,s.x,s.y);cv.style.transform="";paintedAt=map.containerPointToLayerPoint([0,0]);
    if(!ready||!st.names||showsTopo())return;                      // the USGS Topo map carries its own names
    const z=map.getZoom(),b=map.getBounds().pad(.05),W=b.getWest(),E=b.getEast(),Sb=b.getSouth(),N=b.getNorth(),boxes=[];
    const free=(x,y,w,h)=>{if(x<2||y<2||x+w>s.x-2||y+h>s.y-2)return false;for(const q of boxes)if(x<q[2]&&x+w>q[0]&&y<q[3]&&y+h>q[1])return false;return true};
    // keep clear of the park pins and the side panel
    const m0=map.getContainer().getBoundingClientRect();
    document.querySelectorAll(".leaflet-marker-icon .pin").forEach(pin=>{for(const el of [pin.querySelector(".hex"),pin.querySelector(".lbl")]){if(!el)continue;
      if(el.classList.contains("lbl")&&getComputedStyle(el).opacity==="0")continue;const r=el.getBoundingClientRect();const x=r.left-m0.left,y=r.top-m0.top;boxes.push([x-6,y-4,x+r.width+6,y+r.height+4])}});
    const side=document.getElementById("side");if(side&&side.offsetParent){const r=side.getBoundingClientRect(),m=map.getContainer().getBoundingClientRect();boxes.push([r.left-m.left-6,r.top-m.top,r.right-m.left+6,r.bottom-m.top])}
    if(!gridBase){addGrid(window.TOPO.labels||[]);gridBase=true}if(detail&&!gridDetail){addGrid(window.TOPO_DETAIL||[]);gridDetail=true}
    const cand=[];const pool=(E-W)*(N-Sb)>900?(window.TOPO.labels||[]):inView(W,E,Sb,N);
    for(const l of pool){if(l[4]>z+.25)continue;if(l[2]<W||l[2]>E||l[3]<Sb||l[3]>N)continue;cand.push(l)}
    cand.sort((a,b)=>ST[a[0]].p-ST[b[0]].p||a[4]-b[4]);
    let n=0;const MAX=z<6?60:z<8?140:260;
    // river names along their line
    if(riversLayer&&z>=4.5&&z<=10.2){const vb=map.getBounds(),named=[];for(const pl of riversLayer.getLayers()){if(!pl._name||pl._mz>z||!vb.intersects(pl._bb))continue;if(n>MAX)break;
      const pts=pl._ll.filter(p=>p[0]>Sb&&p[0]<N&&p[1]>W&&p[1]<E);if(pts.length<3)continue;
      const i=Math.floor(pts.length/2),a=map.latLngToContainerPoint(pts[i-1]),c=map.latLngToContainerPoint(pts[Math.min(pts.length-1,i+1)]);
      let ang=Math.atan2(c.y-a.y,c.x-a.x);if(ang>Math.PI/2)ang-=Math.PI;if(ang<-Math.PI/2)ang+=Math.PI;if(Math.abs(ang)>1.1)continue;
      const p=map.latLngToContainerPoint(pts[i]),t=/river|creek|fork|run/i.test(pl._name)?pl._name:pl._name+" River";if(named.some(q=>q[0]===t&&Math.hypot(q[1]-p.x,q[2]-p.y)<260))continue;
      ctx.font=ST.V.f;const w=ctx.measureText(t).width+8,ca=Math.abs(Math.cos(ang)),sa=Math.abs(Math.sin(ang)),hx=ca*w/2+sa*8,hy=sa*w/2+ca*8,bx=[p.x-hx,p.y-hy,p.x+hx,p.y+hy];if(!free(bx[0],bx[1],bx[2]-bx[0],bx[3]-bx[1]))continue;boxes.push(bx);
      named.push([t,p.x,p.y]);ctx.save();ctx.translate(p.x,p.y);ctx.rotate(ang);ctx.textAlign="center";ctx.textBaseline="middle";ctx.lineWidth=3;ctx.strokeStyle=ST.V.h;ctx.strokeText(t,0,0);ctx.fillStyle=ST.V.c;ctx.fillText(t,0,0);ctx.restore();n++}}
    for(const l of cand){if(n>MAX)break;const S=ST[l[0]],p=map.latLngToContainerPoint([l[3],l[2]]);
      let t=S.up?l[1].toUpperCase():l[1];ctx.font=S.f;
      const sp=S.sp||0,w=ctx.measureText(t).width+sp*t.length+(S.mark?13:0),h=14,x=p.x-w/2,y=p.y-h/2;
      if(!free(x-3,y-2,w+6,h+4))continue;boxes.push([x-3,y-2,x+w+3,y+h+2]);
      ctx.textBaseline="middle";ctx.lineJoin="round";ctx.lineWidth=3;ctx.strokeStyle=S.h;ctx.fillStyle=S.c;
      let cx=x;if(S.mark){ctx.font="10px Inter,system-ui,sans-serif";ctx.strokeText(S.mark,cx,p.y);ctx.fillText(S.mark,cx,p.y);cx+=13;ctx.font=S.f}
      if(sp){for(const ch of t){ctx.strokeText(ch,cx,p.y);ctx.fillText(ch,cx,p.y);cx+=ctx.measureText(ch).width+sp}}
      else{ctx.strokeText(t,cx,p.y);ctx.fillText(t,cx,p.y)}n++}
    if(z>=8.6&&!detail&&!detailLoading){detailLoading=true;load("data/topo-detail.js").then(()=>{detail=true;draw()}).catch(()=>{detailLoading=false})}
  }
  map.on("move",()=>{if(!paintedAt||map._animatingZoom)return;const o=map.containerPointToLayerPoint([0,0]);cv.style.transform=`translate(${paintedAt.x-o.x}px,${paintedAt.y-o.y}px)`});
  map.on("resize viewreset moveend zoomend",draw);
  map.on("zoomstart",()=>{cv.style.opacity="0"});map.on("zoomend",()=>{cv.style.opacity="1"});

  /* park boundaries (NPS): load when zoomed in to park level or when a park is picked; the picked park is highlighted */
  let bounds=null,bLoading=false,hiCode=null;const bLayers=new Map();
  map.createPane("bounds").style.zIndex=235;
  const decode=r=>{const out=[];let x=0,y=0;for(let i=0;i<r.length;i+=2){x+=r[i];y+=r[i+1];out.push([y/1000,x/1000])}return out};
  function buildBounds(){const rd=L.canvas({pane:"bounds",padding:.3}),grp=L.layerGroup();
    (window.NPS_BOUNDS||[]).forEach(([code,name,rings])=>{const pg=L.polygon(rings.map(decode),{renderer:rd,interactive:false,color:"#2f7d4f",weight:1.4,opacity:.8,dashArray:"5 4",fillColor:"#3f9d5f",fillOpacity:.08});bLayers.set(code,pg);grp.addLayer(pg)});
    bounds=grp;syncBounds();if(hiCode)highlight(hiCode)}
  const wantBounds=()=>st.bounds&&(map.getZoom()>=5.5||hiCode);
  function syncBounds(){if(wantBounds()&&!bounds&&!bLoading){bLoading=true;load("data/boundaries.js").then(buildBounds).catch(()=>{bLoading=false});return}
    if(bounds)wantBounds()?bounds.addTo(map):map.removeLayer(bounds)}
  function highlight(code){const prev=hiCode&&bLayers.get(hiCode);if(prev)prev.setStyle({color:"#2f7d4f",weight:1.4,dashArray:"5 4",fillOpacity:.08});
    hiCode=code||null;const pg=code&&bLayers.get(code);if(pg){pg.setStyle({color:"#c6f36b",weight:3,dashArray:null,fillOpacity:.14});pg.bringToFront()}syncBounds();return pg?pg.getBounds():null}
  st.bounds=store.get("atlas.bounds",true);map.on("zoomend",syncBounds);
  function setBounds(on){st.bounds=on;store.set("atlas.bounds",on);syncBounds();paintCtl()}

  /* layers menu */
  const Ctl=L.Control.extend({onAdd(){const d=L.DomUtil.create("div","layerctl");L.DomEvent.disableClickPropagation(d);L.DomEvent.disableScrollPropagation(d);return d}});
  const ctl=new Ctl({position:"topright"}).addTo(map),el=ctl.getContainer();let open=false;
  function paintCtl(){el.innerHTML=`<button type="button" class="lc-btn" aria-expanded="${open}" aria-label="Map layers" title="Map layers"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 2 8.5 12 14l10-5.5Zm-10 9L12 18l10-5.5M2 16.5 12 22l10-5.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg></button>
    <div class="lc-pop" ${open?"":"hidden"}><p class="lc-h">Base map</p>${Object.entries(BASES).map(([k,b])=>`<button type="button" class="lc-opt" data-base="${k}" aria-pressed="${st.base===k}"><b>${b.label}</b><small>${b.note}</small></button>`).join("")}
      <label class="lc-sw"><input type="checkbox" data-names ${st.names?"checked":""}><span>Rivers and names</span></label><label class="lc-sw"><input type="checkbox" data-bounds ${st.bounds?"checked":""}><span>Park boundaries</span></label>${st.base==="terrain"?`<label class="lc-sw"><input type="checkbox" data-auto ${st.auto?"checked":""}><span>Switch to Topo up close</span></label>`:""}${st.base==="topo"?`<p class="lc-note">USGS Topo shows its own names, so ours are hidden.</p>`:""}</div>`}
  el.addEventListener("click",e=>{const t=e.target.closest("button");if(!t)return;if(t.classList.contains("lc-btn")){open=!open;paintCtl();return}if(t.dataset.base)setBase(t.dataset.base)});
  el.addEventListener("change",e=>{if(e.target.dataset.names!==undefined)setNames(e.target.checked);if(e.target.dataset.bounds!==undefined)setBounds(e.target.checked);if(e.target.dataset.auto!==undefined)setAuto(e.target.checked)});

  /* up close on Terrain (past zoom 11, where our tiles end), USGS Topo is laid over it automatically; zooming back
     out removes it. "Switch to Topo up close" in the layers menu turns this off. */
  const AUTO_Z=11.25;st.auto=store.get("atlas.autoTopo",true);
  function syncAuto(){const want=st.auto&&st.base==="terrain"&&map.getZoom()>=AUTO_Z;
    if(want&&!autoTopo){autoTopo=BASES.topo.make();autoTopo.addTo(map);autoTopo.bringToBack();if(baseLayer)baseLayer.bringToBack();map.getContainer().dataset.auto="topo";syncRivers();draw()}
    else if(!want&&autoTopo){map.removeLayer(autoTopo);autoTopo=null;delete map.getContainer().dataset.auto;syncRivers();draw()}}
  map.on("zoomend",syncAuto);
  function setAuto(on){st.auto=on;store.set("atlas.autoTopo",on);syncAuto();paintCtl()}
  /* load the tiles for where the map is about to fly, so they are there when it lands */
  function prefetch(center,zoom){try{const z=Math.round(zoom),size=map.getSize(),p=map.project(center,z),
      lv=z-1,ts=512,x0=Math.floor((p.x-size.x/2)/ts),x1=Math.floor((p.x+size.x/2)/ts),y0=Math.floor((p.y-size.y/2)/ts),y1=Math.floor((p.y+size.y/2)/ts);
    if(st.base!=="terrain")return;
    for(let x=x0;x<=x1;x++)for(let y=y0;y<=y1;y++){let top=Math.min(lv,DETAIL.max);while(top>7&&!inDetail(top,x>>(lv-top),y>>(lv-top)))top--;
      const im=new Image();im.src=tileUrl(top,x>>(lv-top),y>>(lv-top))}}catch(e){}}
  setBase(st.base);
  setTimeout(()=>load("data/topo.js").then(()=>{ready=true;buildRivers();draw();onReady&&onReady()}).catch(()=>{}),250);
  return {redraw:draw,setBase,setNames,highlight,prefetch,boundsOf:code=>{const pg=bLayers.get(code);return pg?pg.getBounds():null}};
}
window.TopoMap={attach};
})();
