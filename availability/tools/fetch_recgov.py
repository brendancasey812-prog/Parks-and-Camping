# All California campgrounds on Recreation.gov, every Forest Service and BLM campground on it in the other
# states, and every National Park Service campground in the other states:
# list, then details (booking rules, season text). Writes fed.json. The nationwide Park Service list comes from the
# official RIDB API (organization 128, facility type Campground) and needs RIDB_API_KEY; without it, only California is read.
import json,sys,time,re,urllib.request
S=sys.argv[1]; UA={"User-Agent":"Mozilla/5.0 (parks-and-camping catalog)"}
def get(url):
  for i in range(4):
    try:
      with urllib.request.urlopen(urllib.request.Request(url,headers=UA),timeout=15) as r: return json.load(r)
    except Exception as e: err=str(e); time.sleep(2*(i+1))
  return {"_error":err}
rows=[];start=0
while True:
  d=get(f"https://www.recreation.gov/api/search?fq=entity_type%3Acampground&fq=state_code%3ACalifornia&size=50&start={start}")
  res=d.get("results") or []
  for r in res: rows.append({k:r.get(k) for k in ["entity_id","name","parent_name","parent_type","org_name","campsites_count","reservable","latitude","longitude","city","type","description","campsite_reserve_type","has_lottery"]})
  start+=50
  if not res or start>=(d.get("total") or 0): break
  time.sleep(0.3)
# Forest Service and BLM campgrounds in every other state
ST={"Alabama":"AL","Alaska":"AK","Arizona":"AZ","Arkansas":"AR","Colorado":"CO","Connecticut":"CT","Delaware":"DE","District of Columbia":"DC",
  "Florida":"FL","Georgia":"GA","Hawaii":"HI","Idaho":"ID","Illinois":"IL","Indiana":"IN","Iowa":"IA","Kansas":"KS","Kentucky":"KY","Louisiana":"LA",
  "Maine":"ME","Maryland":"MD","Massachusetts":"MA","Michigan":"MI","Minnesota":"MN","Mississippi":"MS","Missouri":"MO","Montana":"MT","Nebraska":"NE",
  "Nevada":"NV","New Hampshire":"NH","New Jersey":"NJ","New Mexico":"NM","New York":"NY","North Carolina":"NC","North Dakota":"ND","Ohio":"OH",
  "Oklahoma":"OK","Oregon":"OR","Pennsylvania":"PA","Rhode Island":"RI","South Carolina":"SC","South Dakota":"SD","Tennessee":"TN","Texas":"TX","Utah":"UT",
  "Vermont":"VT","Virginia":"VA","Washington":"WA","West Virginia":"WV","Wisconsin":"WI","Wyoming":"WY","Puerto Rico":"PR"}
FSBLM=("USDA Forest Service","Bureau of Land Management")
have={str(r["entity_id"]) for r in rows}; start=0; n0=len(rows)
while True:
  d=get(f"https://www.recreation.gov/api/search?fq=entity_type%3Acampground&size=100&start={start}")
  res=d.get("results") or []
  for r in res:
    st=ST.get(r.get("state_code") or "")
    if r.get("org_name") not in FSBLM or not st or str(r.get("entity_id")) in have: continue
    have.add(str(r["entity_id"]))
    rows.append({k:r.get(k) for k in ["entity_id","name","parent_name","parent_type","org_name","campsites_count","reservable","latitude","longitude","city","type","description","campsite_reserve_type","has_lottery"]}|{"state":st})
  start+=100
  if not res or start>=(d.get("total") or 0): break
  time.sleep(0.3)
print("Forest Service and BLM outside California",len(rows)-n0,flush=True)
# National Park Service campgrounds outside California (RIDB, organization 128)
import os
K=os.environ.get("RIDB_API_KEY","")
def ridb(path):
  for i in range(4):
    try:
      with urllib.request.urlopen(urllib.request.Request("https://ridb.recreation.gov/api/v1/"+path,headers={"apikey":K,"accept":"application/json"}),timeout=60) as r: return json.load(r)
    except Exception as e: time.sleep(2*(i+1))
  return {}
# RIDB lists some campgrounds the public search does not (mostly first-come Forest Service ones): add those too.
# National Park Service: outside California (California comes from the search above); Forest Service and BLM: every state.
areas={}
def area_state(aid):
  if aid not in areas:
    a=(ridb(f"recareas/{aid}/recareaaddresses").get("RECDATA") or [])
    areas[aid]=next((x.get("AddressStateCode") for x in a if x.get("AddressStateCode")),"")
  return areas[aid]
def ridb_rows(org, org_name, skip_ca, only=None):
  have={str(r["entity_id"]) for r in rows}; off=0; us=[]
  while True:
    d=ridb(f"organizations/{org}/facilities?limit=50&offset={off}&full=true"); R=d.get("RECDATA") or []
    us+=[f for f in R if (f.get("FacilityTypeDescription") or "").lower()=="campground"]; off+=len(R)
    if not R or off>=((d.get("METADATA") or {}).get("RESULTS") or {}).get("TOTAL_COUNT",0): break
  n0=len(rows)
  for f in us:
    fid=str(f["FacilityID"])
    if fid in have or not f.get("Enabled",True) or (only and fid not in only): continue
    ad=[x for x in f.get("FACILITYADDRESS") or [] if x.get("AddressStateCode")]
    ra=(f.get("RECAREA") or [{}])[0]
    st=(ad[0]["AddressStateCode"] if ad else "") or area_state(f.get("ParentRecAreaID") or ra.get("RecAreaID") or "")
    st=(st or "").upper()[:2]
    if not st or (skip_ca and st=="CA"): continue
    rows.append({"entity_id":fid,"name":f.get("FacilityName") or "","parent_name":ra.get("RecAreaName") or "","parent_type":"recarea",
      "org_name":org_name,"campsites_count":len(f.get("CAMPSITE") or []) or None,"reservable":bool(f.get("Reservable")),
      "latitude":f.get("FacilityLatitude"),"longitude":f.get("FacilityLongitude"),"city":(ad[0].get("City") if ad else "") or "",
      "type":"STANDARD","description":re.sub(r"<[^>]+>"," ",f.get("FacilityDescription") or "")[:2000],"state":st})
  print(org_name,"from RIDB",len(rows)-n0,flush=True)
if K:
  for org,name,skip in ((128,"National Park Service",True),(131,"USDA Forest Service",False),(126,"Bureau of Land Management",False)): ridb_rows(org,name,skip)
print("listed",len(rows),flush=True)
from concurrent.futures import ThreadPoolExecutor
def det(r):
  cg=get(f"https://www.recreation.gov/api/camps/campgrounds/{r['entity_id']}").get("campground",{}) or {}
  fr=cg.get("facility_rules") or {}; rw=fr.get("reservationWindow") or {}
  txt=re.sub(r"\s+"," "," ".join(re.sub(r"<[^>]+>"," ",v or "") for v in (cg.get("facility_description_map") or {}).values()))
  if not r.get("campsites_count"):   # campsite count from Recreation.gov's campsite search, when the list didn't give one
    t=get(f"https://www.recreation.gov/api/search/campsites?fq=asset_id%3A{r['entity_id']}&size=1").get("total")
    if t: r["campsites_count"]=t
  r.update(got=bool(cg),window=[rw.get("value"),rw.get("units")],block_day=(fr.get("blockReleaseDay") or {}).get("value"),deactivated=cg.get("is_deactivated"),
    org=cg.get("org_code") or r.get("org_name"),text=txt[:4000],notices=[re.sub(r"<[^>]+>"," ",n.get("notice_text",""))[:300] for n in (cg.get("notices") or []) if n.get("active")][:6])
  return 1
n=0
with ThreadPoolExecutor(6) as ex:
  for _ in ex.map(det,rows):
    n+=1
    if n%100==0: print("details",n,flush=True)
json.dump(rows,open(S+"/fed.json","w"))
print("done",len(rows))
