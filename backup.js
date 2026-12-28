/* Backup files, shared by the classic site (Settings drawer) and the Atlas (#settings), so a file saved in one restores in the other.
   The file carries everything either one needs: visited places, list edits, custom rows, saved parks and campgrounds, passes, trips,
   dashboard. It leaves out campground edits and photos (Camping tab) and any booking-site key ("integrations").
   To add something to backups, add it to SETTINGS.
   window.Backup: make(live), parse(text), restore(data) -> undo snapshot, undo(snapshot), count(data), download(data), RENAMED. */
(function(){
"use strict";
// key -> value written to the file when nothing is stored yet
const SETTINGS={dot:1,cols:4,showCA:false,dataset:"nps",theme:"system",dash:null,favorites:[],countdown:null,trips:[],myPasses:{},dashList:null,savedCamps:[],campDone:[]};
const LISTS=["favorites","trips","savedCamps","campDone"],OBJECTS=["dash","countdown","myPasses","dashList"];
// a park whose designation was corrected gets a new id; carry over what was saved under the old one
const RENAMED={"CA:Hearst San Simeon|State Park":"CA:Hearst San Simeon|State Historical Monument"};
const get=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k));return v==null?d:v}catch(e){return d}};
const isObj=v=>!!v&&typeof v==="object"&&!Array.isArray(v);

// live: values the page holds in memory, which win over storage (they still work when the browser blocks storage)
function make(live={}){
  const pick=(k,d)=>live[k]!==undefined?live[k]:get(k,d),settings={};
  for(const k in SETTINGS)settings[k]=pick(k,SETTINGS[k]);
  return {app:"parks-and-camping",v:1,savedAt:new Date().toISOString(),checked:pick("checked",[]),edits:pick("edits",{}),customRows:pick("customRows",[]),settings};
}
// reads a backup file; throws if it isn't one, or if any part has the wrong shape, so a bad file never replaces anything
function parse(text){
  const d=JSON.parse(text);
  if(!isObj(d)||d.app!=="parks-and-camping")throw new Error("not a backup");
  for(const k of ["checked","customRows"]){if(d[k]==null)d[k]=[];if(!Array.isArray(d[k]))throw new Error("damaged: "+k)}
  for(const k of ["edits","settings"]){if(d[k]==null)d[k]={};if(!isObj(d[k]))throw new Error("damaged: "+k)}
  const s=d.settings;
  for(const k of LISTS)if(s[k]!=null&&!Array.isArray(s[k]))throw new Error("damaged: "+k);
  for(const k of OBJECTS)if(s[k]!=null&&!isObj(s[k]))throw new Error("damaged: "+k);
  let t=JSON.stringify(d);for(const o in RENAMED)t=t.split(JSON.stringify(o)).join(JSON.stringify(RENAMED[o]));
  return JSON.parse(t);
}
// replaces what this browser holds. Settings an older file doesn't have are left as they are.
function restore(d){
  const s=d.settings,w={checked:d.checked,edits:d.edits,customRows:d.customRows};
  for(const k in SETTINGS)if(s[k]!=null||(k==="countdown"&&s[k]===null))w[k]=s[k];
  if(w.dashList)w.dashList={...w.dashList,at:Date.now()};
  // the restored saved list is the newest one, and saved.js must not add its starter places to it
  if(w.favorites||w.savedCamps){w.savedAt=Date.now();w.savedSeed1=true}
  const before={};for(const k in w)before[k]=localStorage.getItem(k);
  try{for(const k in w)localStorage.setItem(k,JSON.stringify(w[k]))}
  catch(e){undo(before);throw new Error("storage")}
  return before;
}
function undo(before){for(const k in before)if(before[k]==null)localStorage.removeItem(k);else localStorage.setItem(k,before[k])}
// how much there is to lose: the classic site's backup reminder compares this with the last backup
const count=d=>Object.keys(d.edits).length+d.checked.length+d.customRows.length+(d.settings.trips||[]).length;
function download(d){
  const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([JSON.stringify(d,null,1)],{type:"application/json"}));
  a.download="parks-backup-"+d.savedAt.slice(0,10)+".json";document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1000);
  try{localStorage.setItem("lastBackup",JSON.stringify({at:d.savedAt,n:count(d)}));localStorage.setItem("backupSnooze","0")}catch(e){}
}
window.Backup={make,parse,restore,undo,count,download,RENAMED};
})();
