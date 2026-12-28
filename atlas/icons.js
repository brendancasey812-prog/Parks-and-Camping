/* Parks Atlas icon set: 24x24 line glyphs, one per signature landscape, plus colour themes.
   NP_ICON maps each national park (by NPS code) to its best-known feature; other units fall back to name and designation. */
(function(){
const spiral=(()=>{let d="";for(let t=0;t<=5.4*Math.PI;t+=.25){const r=.55*t,x=12+r*Math.cos(t),y=12+r*Math.sin(t);d+=(d?"L":"M")+x.toFixed(2)+" "+y.toFixed(2)}return d})();
const W="c2-1.5 4-1.5 6 0s4 1.5 6 0 4-1.5 6 0";              // water ripple, 18 wide
const I={
  mountain:"M2 20 9 8l4 6 3-4 6 10Z M7.2 11 9 8l1.8 3",
  snowpeak:"M2 20 12 5l10 15Z M8.7 10 12 5l3.3 5-1.8-1L12 10.5 10.5 9Z",
  glacier:"M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7M9.5 3.5 12 6l2.5-2.5M9.5 20.5 12 18l2.5 2.5M3.6 10.5 7 9.6 6.1 6.2M20.4 13.5 17 14.4l.9 3.4M3.6 13.5 7 14.4l-.9 3.4M20.4 10.5 17 9.6l.9-3.4",
  canyon:"M2 5h5l2 4-1 4 2 7M22 5h-5l-1 5 1 4-2 6M9.5 20c1-1.4 3.6-1.4 5 0",
  arch:"M3 20v-8a9 8 0 0 1 18 0v8h-4v-7a5 4.5 0 0 0-10 0v7Z",
  hoodoo:"M5 21v-9l1.5-2L8 12v9M11 21V7l1.5-3L14 7v14M16 21v-10l1.5-2 1.5 2v10M3 21h18",
  cave:"M2 20C3 10 7 5 12 5s9 5 10 15ZM8 20c0-5 2-8 4-8s4 3 4 8M10 5v2.5M14 5v2",
  geyser:"M12 20V9M12 9c-2-2-3-4-2-6M12 9c2-2 3-4 2-6M12 9c-3 0-5-1-6-3M12 9c3 0 5-1 6-3M5 20h14M8 20l1-2h6l1 2",
  volcano:"M3 20 9 9h6l6 11ZM10 6c1.5-1 .5-2.5 1.5-4M14 6c1.5-1 .5-2.5 1.5-4M12 9l-1 3 2 2-1 3",
  dunes:"M2 17c4-6 8-6 12 0M10 14c3-5 8-5 12 1M2 20h20M18 3.5a2 2 0 1 0 .01 0",
  wave:"M2 15c3 0 4-7 9-7 3 0 4 3 2 4-2 1-3-2-1-2M2 19"+W.replace("c","c")+"",
  island:"M3 18"+W+"M6 15.5c2-5 10-5 12 0M13 12V6M13 6c-2-1-4 0-5 1M13 6c1-2 3-2 5-1M13 6c2 0 3 1 4 3",
  palm:"M12 21c0-5-1-9-2-12M10 9C7 6 4 7 3 9M10 9C8 5 9 3 12 3M10 9c3-3 7-3 9-1M10 9c3 0 5 2 5 5M5 21h14",
  cactus:"M10 21V5a2 2 0 0 1 4 0v16M10 13H7a2 2 0 0 1-2-2V8M14 11h3a2 2 0 0 0 2-2V6M7 21h10",
  tree:"M12 2 6 10h3l-4 5h4l-5 5h16l-5-5h4l-4-5h3ZM12 20v2",
  bigtree:"M10 22l.5-10M14 22l-.5-10M12 2C8 3 7 6 8 8c-2 1-2 4 1 4h6c3 0 3-3 1-4 1-2 0-5-4-6ZM7 22h10",
  waterfall:"M3 3h18M7 3v12M12 3v14M17 3v12M3 20"+W,
  lake:"M3 14l5-7 3 4 3-5 7 8M3 18"+W,
  swamp:"M7 20V10M12 20V6M17 20v-8M7 10a1.2 2.2 0 1 0 .01 0M12 6a1.2 2.2 0 1 0 .01 0M12 13l3-3M7 15l-3-2M3 20h18",
  paw:"M12 21c-3 0-5-1-5-3.5S9.5 12 12 12s5 3 5 5.5-2 3.5-5 3.5ZM6 11a1.8 2.3 0 1 0 .01 0M10 7a1.8 2.3 0 1 0 .01 0M14 7a1.8 2.3 0 1 0 .01 0M18 11a1.8 2.3 0 1 0 .01 0",
  fish:"M3 12c3-5 10-5 14 0-4 5-11 5-14 0ZM17 12l4-3v6ZM7.5 11a.6.6 0 1 0 .01 0M11 9.5c.6 1.5.6 3.5 0 5",
  fort:"M3 21V9h3V7h2v2h3V7h2v2h3V7h2v2h3v12ZM10 21v-4a2 2 0 0 1 4 0v4",
  star:"M14 3l1.6 4.4 4.4.2-3.5 2.8 1.3 4.4L14 12.3l-3.8 2.5 1.3-4.4L8 7.6l4.4-.2ZM7 16a5 5 0 1 0 5 5 4 4 0 0 1-5-5ZM4 6h.01M20 19h.01",
  sun:"M12 7a5 5 0 1 0 .01 0M12 1.5v2.5M12 20v2.5M1.5 12H4M20 12h2.5M4.6 4.6l1.8 1.8M17.6 17.6l1.8 1.8M4.6 19.4l1.8-1.8M17.6 6.4l1.8-1.8",
  spring:"M4 15a8 5 0 0 0 16 0ZM8 11c-1-2 1-3 0-5M12 11c-1-2 1-3 0-5M16 11c-1-2 1-3 0-5",
  fossil:spiral,
  ruins:"M2 9c6-3 14-3 20-1M3 21v-8h6v8M9 21V11h7v10M16 21v-7h5v7M5.5 16h1.5v2H5.5ZM11.5 14h2v3h-2ZM2 21h20",
  bridge:"M2 18h20M2 14c5-6 15-6 20 0M6 11.5V18M10 9.8V18M14 9.8V18M18 11.5V18",
  canoe:"M2 13c4 4 16 4 20 0ZM16 3l-6 13M9 17.5l1.5-3.2",
  ridge:"M2 12c3-3 6-3 9-1 3-3 7-3 11 0M2 16c4-3 8-3 11-1 3-2 6-2 9 0M2 20h20M17 5a2 2 0 1 0 .01 0",
  history:"M3 9l9-5 9 5ZM5 9v9M9.5 9v9M14.5 9v9M19 9v9M3 18h18M2 21h20",
  flag:"M5 21V3M5 4h12l-2 3.5L17 11H5",
  trail:"M12 21V3M12 5h7l2 2-2 2h-7M12 11H5l-2 2 2 2h7M8 21h8",
  monument:"M10 21l.8-15L12 3l1.2 3L14 21ZM6 21h12",
  leaf:"M5 19C5 9 11 4 20 4c0 9-5 15-15 15ZM5 19l9-9",
  tent:"M3 20 12 5l9 15ZM12 5v15M9 20l3-6 3 6",
  river:"M7 2C5 6 13 8 11 12s-5 6-2 10M13 2c-2 4 6 6 4 10s-5 6-2 10",
  lighthouse:"M9 21l1-13h4l1 13ZM9.5 8h5V5h-5ZM12 5V3M10 13h4M10 17h4M6 6 3 5M18 6l3-1M6 9H3M18 9h3",
  badlands:"M2 20l3-6h3l2-4h4l2 4h2l4 6ZM4 17h16M8 13h8",
  dome:"M3 20C3 12 7 5 15 5v15M2 20h20M19 20l-1.5-3.5h3Z",
  cliff:"M3 21V7l3-3h3v17M15 21V9l2-3h4v15M9 21c2-2 4-2 6 0",
  heart:"M12 20s-8-5-8-11a4 4 0 0 1 8-1 4 4 0 0 1 8 1c0 6-8 11-8 11Z",
  check:"M5 12.5 10 17 19 7",
  dice:"M4 4h16v16H4ZM8.5 8.5h.01M15.5 8.5h.01M12 12h.01M8.5 15.5h.01M15.5 15.5h.01",
  search:"M10.5 4a6.5 6.5 0 1 0 .01 0M15.5 15.5 21 21",
  close:"M6 6l12 12M18 6 6 18",
  back:"M15 5l-7 7 7 7",
  home:"M3 11 12 4l9 7M5 10v10h5v-6h4v6h5V10",
  map:"M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2ZM9 4v14M15 6v14",
  rows:"M4 6h16M4 12h16M4 18h16",
  vicons:"M4 4h16v16H4ZM4 16l5-5 4 4 3-3 4 4M15.5 8.5h.01",
  vlist:"M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01",
  cols1:"M4 5h16v6H4ZM4 13h16v6H4Z",
  cols2:"M4 4h7v7H4ZM13 4h7v7h-7ZM4 13h7v7H4ZM13 13h7v7h-7Z",
  cols3:"M3.5 5h4.5v14H3.5ZM9.75 5h4.5v14h-4.5ZM16 5h4.5v14H16Z",
  cols4:"M3 5h3v14H3ZM8 5h3v14H8ZM13 5h3v14h-3ZM18 5h3v14h-3Z",
  colsauto:"M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5M9 9h6v6H9Z",
  reset:"M4 12a8 8 0 1 0 2.4-5.7M4 4v4h4",
  sliders:"M4 7h10M18 7h2M16 5v4M4 17h4M12 17h8M10 15v4",
  gear:"M10.3 5.2L10.5 2.5L13.5 2.5L13.7 5.2L15.6 6.0L17.6 4.2L19.8 6.4L18.0 8.4L18.8 10.3L21.5 10.5L21.5 13.5L18.8 13.7L18.0 15.6L19.8 17.6L17.6 19.8L15.6 18.0L13.7 18.8L13.5 21.5L10.5 21.5L10.3 18.8L8.4 18.0L6.4 19.8L4.2 17.6L6.0 15.6L5.2 13.7L2.5 13.5L2.5 10.5L5.2 10.3L6.0 8.4L4.2 6.4L6.4 4.2L8.4 6.0ZM12 9a3 3 0 1 0 .01 0",
  down:"M12 4v11M7 10.5l5 5 5-5M4 20h16",
  up:"M12 16V5M7 9.5l5-5 5 5M4 20h16",
  grid:"M4 4h7v7H4ZM13 4h7v7h-7ZM4 13h7v7H4ZM13 13h7v7h-7Z",
  pass:"M3 6h18v12H3ZM3 10h18M7 15h4",
  ext:"M14 4h6v6M20 4l-9 9M18 14v6H4V6h6",
  bell:"M6 16V11a6 6 0 0 1 12 0v5l2 2H4ZM10 20a2 2 0 0 0 4 0",
  pin:"M12 21s-7-6.5-7-12a7 7 0 0 1 14 0c0 5.5-7 12-7 12ZM12 6.5a2.5 2.5 0 1 0 .01 0",
  clock:"M12 3a9 9 0 1 0 .01 0M12 7v5l3 2",
  compass:"M12 3a9 9 0 1 0 .01 0M15.5 8.5l-2 5-5 2 2-5Z"
};
const THEME={alpine:["#4f7dff","#8fd3ff"],desert:["#ff6a3d","#ffc15e"],forest:["#1fae63","#a5e65a"],water:["#0fa3b8","#6ee7f0"],
  fire:["#ff3d6e","#ff9f43"],night:["#6d4dff","#c084fc"],history:["#c9962f","#f5d98a"],camp:["#9be15d","#00e3ae"]};
const OF={mountain:"alpine",snowpeak:"alpine",glacier:"alpine",ridge:"alpine",dome:"alpine",lake:"alpine",
  arch:"desert",canyon:"desert",hoodoo:"desert",cactus:"desert",dunes:"desert",sun:"desert",cliff:"desert",badlands:"desert",ruins:"desert",fossil:"desert",
  tree:"forest",bigtree:"forest",leaf:"forest",swamp:"forest",paw:"forest",trail:"forest",
  wave:"water",lighthouse:"water",river:"water",waterfall:"water",canoe:"water",fish:"water",palm:"water",spring:"water",island:"water",
  volcano:"fire",geyser:"fire",cave:"night",star:"night",history:"history",flag:"history",monument:"history",fort:"history",bridge:"history",tent:"camp"};
const NP_ICON={ACAD:"lighthouse",NPSA:"palm",ARCH:"arch",BADL:"badlands",BIBE:"cactus",BISC:"fish",BLCA:"canyon",BRCA:"hoodoo",CANY:"canyon",
  CARE:"cliff",CAVE:"cave",CHIS:"island",CONG:"swamp",CRLA:"lake",CUVA:"waterfall",DEVA:"sun",DENA:"snowpeak",DRTO:"fort",EVER:"swamp",
  GAAR:"mountain",JEFF:"arch",GLAC:"glacier",GLBA:"glacier",GRCA:"canyon",GRTE:"mountain",GRBA:"star",GRSA:"dunes",GRSM:"ridge",GUMO:"mountain",
  HALE:"volcano",HAVO:"volcano",HOSP:"spring",INDU:"dunes",ISRO:"paw",JOTR:"cactus",KATM:"paw",KEFJ:"glacier",KICA:"canyon",KOVA:"dunes",
  LACL:"lake",LAVO:"volcano",MACA:"cave",MEVE:"ruins",MORA:"snowpeak",NERI:"bridge",NOCA:"mountain",OLYM:"tree",PEFO:"fossil",PINN:"hoodoo",
  REDW:"bigtree",ROMO:"mountain",SAGU:"cactus",SEQU:"bigtree",SHEN:"ridge",THRO:"badlands",VIIS:"fish",VOYA:"canoe",WHSA:"dunes",WICA:"cave",
  WRST:"glacier",YELL:"geyser",YOSE:"dome",ZION:"cliff",GOGA:"bridge"};
const BY_NAME=[[/cave|cavern/i,"cave"],[/dune|sand/i,"dunes"],[/volcan|lava|crater|cinder/i,"volcano"],[/\bfort\b|presidio/i,"fort"],[/canyon|gorge/i,"canyon"],
  [/fossil|petrifi|dinosaur|mammoth/i,"fossil"],[/pueblo|cliff dwelling|ruins|chaco|aztec|mound|petroglyph/i,"ruins"],[/island|key|tortuga/i,"island"],
  [/bridge/i,"bridge"],[/redwood|sequoia|big tree|grove/i,"bigtree"],[/wood|forest|pine/i,"tree"],[/lighthouse|light station/i,"lighthouse"],
  [/falls|waterfall/i,"waterfall"],[/spring/i,"spring"],[/desert|joshua|anza|cactus/i,"cactus"],[/lake|reservoir/i,"lake"],
  [/beach|coast|bay|harbor|cove|shore|surf|ocean|point|reef/i,"wave"],[/river|creek/i,"river"],[/mount|peak|mountain|summit|ridge/i,"mountain"],
  [/marsh|slough|swamp|wetland/i,"swamp"],[/mission|adobe|house|mansion|castle|museum|station|mine|town|ranch|home|birthplace|mill/i,"history"]];
const BY_DESIG=[[/battle|military/i,"flag"],[/memorial/i,"monument"],[/seashore|lakeshore|beach/i,"wave"],[/river|riverway/i,"river"],
  [/trail|parkway/i,"trail"],[/vehicular/i,"trail"],[/recreation/i,"canoe"],[/preserve|reserve/i,"leaf"],[/histor|heritage|affiliated|site/i,"history"],
  [/monument/i,"monument"],[/national park|state park/i,"mountain"]];
const ART=window.NP_ART||{codes:[],std:[]};
ART.codes.forEach(c=>{OF["np-"+c]=OF[NP_ICON[c]]||{CONG:"forest",CHIR:"desert",WOTR:"history"}[c]||"forest"});
(ART.std||[]).forEach(k=>{OF["std-"+k]=OF[k]||"forest"});
const stdOf=k=>(ART.std||[]).includes(k)?"std-"+k:k;
function iconFor(p){
  if(p.code&&/National Park/.test(p.d)){if(ART.codes.includes(p.code))return "np-"+p.code;if(NP_ICON[p.code])return stdOf(NP_ICON[p.code])}
  for(const [re,k] of BY_NAME)if(re.test(p.name))return stdOf(k);
  for(const [re,k] of BY_DESIG)if(re.test(p.d))return stdOf(k);
  return stdOf("leaf");
}
const sprite=()=>(ART.sprite?ART.sprite():"")+`<svg xmlns="http://www.w3.org/2000/svg" style="display:none">${Object.entries(I).map(([k,d])=>
  `<symbol id="i-${k}" viewBox="0 0 24 24"><path d="${d}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></symbol>`).join("")}</svg>`;
const ico=(k,cls="")=>`<svg class="ic ${cls}" aria-hidden="true"><use href="#i-${k}"/></svg>`;
const theme=k=>THEME[OF[k]||"forest"];
window.ATLAS_ICONS={I,THEME,OF,NP_ICON,iconFor,sprite,ico,theme};
})();
