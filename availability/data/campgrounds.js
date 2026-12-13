/* One row per campground. Some rows in sites.js / roster.js grouped several campgrounds of a park ("Hidden Valley, Belle,
   White Tank"); this file splits them, adds campgrounds that were missing, and moves the season research (data/seasons.js)
   onto the new rows. Loaded after seasons.js and before app.js.
   Each split part copies its group's row (booking rule, walk-up, sources) and may set its own name, site count and dates.
   window.SPLIT_FROM maps each new id to the grouped id it came from, so edits saved under the old id carry over. */
(function () {
  const S = window.SITES, SEAS = window.SEASONS || (window.SEASONS = {});
  const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const from = window.SPLIT_FROM = {};
  // part: [name, sites, openDates, peakDates, sitesNote] (empty = use the group's value)
  function split(id, parts) {
    const i = S.findIndex(s => s.id === id); if (i < 0) return;
    const base = S[i], seas = SEAS[id] || {};
    const rows = parts.map(([name, sites, open, peak, note]) => {
      const nid = id + "--" + slug(name); from[nid] = id;
      SEAS[nid] = Object.assign({}, seas, { sites: sites ?? null, sitesNote: note || "" }, open ? { openDates: open } : {}, peak ? { peakDates: peak } : {});
      return Object.assign({}, base, { id: nid, name });
    });
    S.splice(i, 1, ...rows); delete SEAS[id];
  }
  // a campground that was missing: copies a row of the same park (booking rule, region, sources), then sets its own fields
  function add(likeId, name, o, seas) {
    const like = S.find(s => s.id === likeId); if (!like) return;
    const id = likeId.replace(/--.*$/, "").replace(/-[^-]+$/, "") + "-" + slug(name);
    S.push(Object.assign({}, like, { id, name, open: null, openNote: "", peak: null, peakNote: "", walkup: null, walkupNote: "", conf: "check", check: ["rule", "season", "peak", "walkup"], notes: "" }, o || {}));
    SEAS[id] = seas;
  }
  const SP = "May 15 – Sep 15";

  // ---------- national parks ----------
  split("jotr-fcfs", [["Hidden Valley", 44], ["Belle", 18], ["White Tank", 15]]);
  add("nps-joshua-tree-national-park-ryan", "Sheep Pass (group)", { notes: "Group sites" }, { openDates: "Year-round", peakDates: "Oct – May", sites: 6, sitesNote: "group sites, reservations required", src: [{ t: "parkrangerjohn joshua tree camping" }] });
  split("deva-fcfs", [["Sunset", 270, "Oct – Apr", "Nov – Mar", "first-come; about 270"], ["Stovepipe Wells", 190, "Oct – Apr", "Nov – Mar", "28 tent-only"], ["Texas Springs", 92, "Nov – Apr", "Nov – Mar"]]);
  split("nps-death-valley-national-park-thorndike-mahogany-flat", [["Thorndike", 6, "", "", "tent-only"], ["Mahogany Flat", null, "", "", "count not found"]]);
  split("moja-fcfs", [["Mid Hills", 26, "", "", "first-come"], ["Hole-in-the-Wall", 37, "", "", "first-come; listings 35–38"]]);
  split("pore-backcountry", [["Coast Camp", 12, "", "", "plus 2 group sites"], ["Glen Camp", 12], ["Sky Camp", 11, "", "", "plus 1 group site"], ["Wildcat Camp", 5, "", "", "plus 3 group sites"]]);
  split("lavo-summit", [["Summit Lake North", 46, "Summer (about late Jun – Sep)", "", "NPS 2026"], ["Summit Lake South", 48, "", "", "NPS 2026"]]);
  add("nps-lassen-volcanic-national-park-butte-lake", "Juniper Lake", {}, { openDates: "Closed; work in progress to reopen", peakDates: "Jul – Aug", sites: 18, sitesNote: "plus 2 group sites (also closed)", src: [{ t: "NPS Lassen campgrounds", u: "https://www.nps.gov/lavo/planyourvisit/camping-in-campgrounds.htm" }] });
  add("nps-yosemite-national-park-white-wolf", "Tamarack Flat", { rule: { kind: "days", days: 14, time: "07:00" }, conf: "good", check: [] }, { openDates: "Jun 22 – Oct 12, 2026", peakDates: "Jul – Aug", sites: 52, sitesNote: "tent-only; booked 2 weeks ahead", src: [{ t: "NPS Yosemite campgrounds table (2026)", u: "https://www.nps.gov/yose/planyourvisit/campgrounds.htm" }] });
  add("nps-sequoia-kings-canyon-national-parks-sentinel", "Atwell Mill", { rule: { kind: "rolling", months: 1, time: "07:00" } }, { openDates: "May 20 – Oct 13, 2026", peakDates: "Jun – Aug", sites: 19, sitesNote: "tent-only; Mineral King; Recreation.gov inventory", src: [{ t: "Recreation.gov: Atwell Mill", u: "https://www.recreation.gov/camping/campgrounds/10044710" }, { t: "thedyrt sequoia kings canyon guide" }] });
  add("nps-channel-islands-national-park-santa-barbara-island-landing-cove", "Anacapa Island", { park: "Channel Islands National Park (Anacapa Island)" }, { openDates: "Year-round", peakDates: "Jun – Sep", sites: 7, sitesNote: "no water", src: [{ t: "hipcamp channel islands" }] });
  split("nps-whiskeytown-national-recreation-area-brandy-creek-dry-creek-group", [["Brandy Creek RV", 15, "Year-round", "", "all reservable"], ["Brandy Creek Primitive", 2, "Mid-Apr – Oct", "", "tent-only"], ["Dry Creek Group", 2, "Early Apr – Oct", "", "group sites for 20–50 people"]]);

  add("chis-scorpion", "Prisoners Harbor (Santa Cruz Island)", { walkup: "none", walkupNote: "Reservations required" }, { openDates: "Year-round", peakDates: "Jun – Sep", sites: 6, sitesNote: "no drinking water", src: [{ t: "NPS Channel Islands camping", u: "https://www.nps.gov/chis/planyourvisit/camping.htm" }] });
  // Whiskeytown campgrounds that were missing (NPS camping table, 2026)
  [["Oak Bottom Tent", 94, "Year-round", "reservable through Whiskeytown Marinas"], ["Oak Bottom RV", 22, "Year-round", "no hook-ups; reservable through Whiskeytown Marinas"],
   ["Sheep Camp", 4, "Mid-Apr – Oct", ""], ["Peltier Bridge", 9, "Year-round", ""], ["Horse Camp", 2, "Year-round", "only campground for camping with horses"], ["Crystal Creek", 2, "May – Oct", ""]]
    .forEach(([n, sites, open, note]) => add("nps-whiskeytown-national-recreation-area-brandy-creek-dry-creek-group--brandy-creek-primitive", n, {}, { openDates: open, peakDates: "Jun – Aug", sites, sitesNote: note, src: [{ t: "NPS Whiskeytown camping", u: "https://www.nps.gov/whis/planyourvisit/whiskeytown-camping.htm" }] }));
  // Oak Bottom is booked through the concessioner, Whiskeytown Marinas LLC, not Recreation.gov (NPS camping table, checked 11/24/2026)
  ["oak-bottom-tent", "oak-bottom-rv"].forEach(k => { const r = S.find(x => x.id === "nps-whiskeytown-national-recreation-area-brandy-creek-dry-creek-" + k);
    if (r) Object.assign(r, { system: "other", rule: { kind: "none" }, check: ["rule"], notes: "Reservations through Whiskeytown Marinas LLC (the park concessioner), not Recreation.gov" }); });

  // ---------- booking rules corrected from official sources (audit 2026-11-02, docs/AUDIT-2026-11-02.md) ----------
  const fix = (id, o) => { const r = S.find(s => s.id === id); if (r) Object.assign(r, o); };
  ["crane-flat", "white-wolf", "yosemite-creek", "porcupine-flat", "bridalveil-creek"].forEach(k =>
    fix("nps-yosemite-national-park-" + k, { rule: { kind: "days", days: 14, time: "07:00" }, conf: "good", check: [], sources: [{ t: "NPS Yosemite campgrounds table (2026)", u: "https://www.nps.gov/yose/planyourvisit/campgrounds.htm" }] }));
  ["yose-upper-pines", "yose-lower-pines", "yose-north-pines", "yose-wawona", "yose-hodgdon", "yose-tuolumne", "yose-camp4"].forEach(id => { const r = S.find(s => s.id === id); if (r) { r.conf = "good"; r.check = r.check.filter(c => c !== "season"); r.sources = [{ t: "NPS Yosemite campgrounds table (2026)", u: "https://www.nps.gov/yose/planyourvisit/campgrounds.htm" }].concat(r.sources); } });
  // Sequoia & Kings Canyon: Recreation.gov booking windows (rolling; release time 7:00 AM Pacific, as Recreation.gov publishes)
  const SEKI = "nps-sequoia-kings-canyon-national-parks-";
  [["seki-lodgepole", 4], [SEKI + "potwisha", 4], ["seki-azalea", 4], [SEKI + "canyon-view", 4], [SEKI + "sentinel", 4],
   ["seki-dorst", 1], ["seki-cold-springs", 1], [SEKI + "buckeye-flat", 1], [SEKI + "sunset", 1], [SEKI + "sheep-creek", 1], [SEKI + "moraine", 1]]
    .forEach(([id, m]) => fix(id, { rule: { kind: "rolling", months: m, time: "07:00" }, check: ["rule"] }));
  // Crystal Springs (Grant Grove): Recreation.gov's booking rules publish a 2-day reservation window (checked 11/19/2026); its group sites stay 4 months
  fix(SEKI + "crystal-springs", { rule: { kind: "days", days: 2, time: "07:00" }, check: ["rule"], sources: [{ t: "Recreation.gov: Crystal Springs booking rules (2-day window)", u: "https://www.recreation.gov/camping/campgrounds/10124445" }] });

  // booking windows measured on the Recreation.gov booking calendar (read 11/09 and 11/17/2026: the last night open for booking vs the first not yet released, and whether that edge moved day by day)
  const CAL = (id, rg, note) => [{ t: "Recreation.gov booking calendar, read 11/09 and 11/17/2026: " + note, u: "https://www.recreation.gov/camping/campgrounds/" + rg }];
  const calFix = (id, rule, rg, note, o) => { const r = S.find(s => s.id === id); if (!r) return; Object.assign(r, { rule, check: r.check.filter(c => c !== "rule") }, o || {}); r.sources = CAL(id, rg, note).concat(r.sources); };
  calFix("pinn-campground", { kind: "rolling", months: 12, time: "07:00" }, "234015", "rolling 12 months, a new night each day (open through 11/08/2027 on 11/09 and through 11/16/2027 on 11/17)");
  calFix("nps-golden-gate-national-recreation-area-kirby-cove", { kind: "rolling", months: 6, time: "07:00" }, "232491", "rolling 6 months, a new night each day (the edge moved forward day by day between 11/09 and 11/17)");
  calFix("deva-furnace-creek", { kind: "block", through: "2027-11-21" }, "232496", "released in a block: open through 11/21/2027 on both 11/09 and 11/17/2026, so the edge does not move daily; the date the next block (from 11/22/2027) opens is not published");
  ["moja-fcfs--mid-hills", "moja-fcfs--hole-in-the-wall"].forEach((id, i) => calFix(id, { kind: "rolling", months: 6, time: "07:00" }, ["10332703", "10332664"][i],
    "sites can be reserved 6 months ahead (open through 05/08/2027)", { system: "rec", walkup: "some", walkupNote: "Some sites may still be first-come; check the campground page" }));

  { const jc = S.find(s => s.id === "nps-joshua-tree-national-park-cottonwood"); if (jc) { jc.check = jc.check.filter(c => c !== "rule");
      jc.sources = [{ t: "Recreation.gov: Cottonwood (Joshua Tree): reservations \"can be made the same day or up to 6 months in advance\"; calendar open through mid-May 2027 on 11/17/2026", u: "https://www.recreation.gov/camping/campgrounds/272299" }].concat(jc.sources); } }
  // audit 2026-11-17 (docs/AUDIT-2026-11-17-columns.md): each campground's own Recreation.gov record publishes its reservation window
  const RGW = (rg, w) => ({ t: "Recreation.gov campground record: reservation window " + w + " (read 11/17/2026)", u: "https://www.recreation.gov/camping/campgrounds/" + rg });
  [["seki-dorst", "232460", 1], ["nps-sequoia-kings-canyon-national-parks-atwell-mill", "10044710", 1], ["nps-sequoia-kings-canyon-national-parks-buckeye-flat", "249982", 1],
   [SEKI + "moraine", "10044761", 1], [SEKI + "sheep-creek", "10044765", 1], [SEKI + "sunset", "234752", 1],
   ["seki-lodgepole", "232461", 4], ["seki-azalea", "10124502", 4], [SEKI + "sentinel", "253917", 4], [SEKI + "canyon-view", "234753", 4], [SEKI + "potwisha", "249979", 4]].forEach(([id, rg, m]) => {
    const r = S.find(s => s.id === id); if (!r || r.rule.kind !== "rolling" || r.rule.months !== m) return;
    r.check = r.check.filter(c => c !== "rule"); r.sources = [RGW(rg, m + (m === 1 ? " month" : " months"))].concat(r.sources); });
  { const cr = S.find(s => s.id === SEKI + "crystal-springs"); if (cr && cr.rule.kind === "days" && cr.rule.days === 2) { cr.check = cr.check.filter(c => c !== "rule"); cr.sources = [{ t: "Recreation.gov campground record: reservation window 2 days (read 12/13/2026)", u: "https://www.recreation.gov/camping/campgrounds/10124445" }].concat(cr.sources); } }
  { const cs = S.find(s => s.id === "seki-cold-springs"); if (cs) { Object.assign(cs, { system: "rec", rule: { kind: "rolling", months: 1, time: "07:00" }, walkup: undefined, walkupNote: "" });
      cs.check = cs.check.filter(c => c !== "rule"); if (!cs.check.includes("walkup")) cs.check.push("walkup"); cs.sources = [RGW("246864", "1 month; the 2027 calendar lists every night from 07/01/2027 as not yet released")].concat(cs.sources); } }
  { const np = S.find(s => s.id === "yose-north-pines"); if (np) { np.rule = Object.assign({}, np.rule, { holdUntil: "2027-02-15", holdFrom: "2027-04-15" });
      np.sources = [{ t: "NPS North Pines early access lottery: lottery 11/23-12/14/2026, early access 01/02-02/01/2027, remaining sites on general sale 02/15/2027 (arrivals 04/15 – 07/14/2027), then 03/15, 04/15, 05/15 and 06/15 (arrivals through 10/31/2027); page updated 12/02/2026", u: "https://www.nps.gov/yose/planyourvisit/lottery.htm" }].concat(np.sources); } }
  [["yose-camp4", "Camp 4: one week ahead on a rolling daily window (7 days before arrival), mid-April to late November"],
   ["yose-tuolumne", "Tuolumne Meadows: half the sites released two months ahead on the 15th, the other half on a rolling 14-day window"]].forEach(([id, t]) => {
    const r = S.find(s => s.id === id); if (r) { r.check = r.check.filter(c => c !== "rule"); r.sources = [{ t: "NPS Yosemite campground reservations (read 11/17/2026): " + t, u: "https://www.nps.gov/yose/planyourvisit/camping.htm" }].concat(r.sources); } });
  { const c4 = S.find(s => s.id === "yose-camp4"); if (c4) { c4.open = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]; c4.openNote = "Open all year: first-come about mid-November to mid-April (NPS)"; c4.walkup = "some"; c4.resMonths = [4, 5, 6, 7, 8, 9, 10, 11]; c4.walkupNote = "Reservations one week ahead from mid-April through mid to late November; first-come the rest of the year (NPS)"; } }

  // ---------- state parks ----------
  // campgrounds named on each park's parks.ca.gov page that were missing, and rows that carried the park's name instead of the campground's (2026-11-02)
  const PCS = (pid, park) => [{ t: "parks.ca.gov: " + park, u: "https://www.parks.ca.gov/?page_id=" + pid }];
  const rename = (id, name) => { const r = S.find(s => s.id === id); if (r) r.name = name; };
  rename("sp-monta-a-de-oro-state-park-monta-a-de-oro", "Islay Creek");
  rename("sp-china-camp-state-park-china-camp", "Back Ranch Meadows");
  rename("sp-austin-creek-state-recreation-area-austin-creek", "Bullfrog Pond");
  rename("sp-red-rock-canyon-state-park-red-rock-canyon", "Ricardo");
  rename("sp-plumas-eureka-state-park-plumas-eureka", "Upper Jamison Creek");
  rename("sp-andrew-molera-state-park-andrew-molera", "Andrew Molera Trail Camp");
  rename("sp-mount-diablo-state-park-mount-diablo--junction", "Junction");
  const more = (likeId, pid, park, list) => list.forEach(([n, note, open]) => add(likeId, n, {}, { openDates: open || "", peakDates: SP, sites: null, sitesNote: note || "count not found", src: PCS(pid, park) }));
  more("sp-monta-a-de-oro-state-park-monta-a-de-oro", 592, "Montaña de Oro State Park", [["Hazard Canyon Horse Camp", "equestrian sites"]]);
  more("sp-borrego-palm", 638, "Anza-Borrego Desert State Park", [["Vern Whitaker Horse Camp", "equestrian sites"], ["Blair Valley", "primitive, first-come"], ["Culp Valley", "primitive, first-come"], ["Mountain Palm Springs", "primitive, first-come"], ["Sheep Canyon", "primitive, first-come"]]);
  // daily check 11/24/2026 (parks.ca.gov 592 and 638)
  Object.assign(SEAS["sp-monta-a-de-oro-state-park-monta-a-de-hazard-canyon-horse-camp"] || {}, { sites: 4, sitesNote: "equestrian only; a horse must be present to camp" });
  Object.assign(SEAS["sp-borrego-vern-whitaker-horse-camp"] || {}, { openDates: "Oct 1 – May 31 (closed Jun 1 – Sep 30; reservations on ReserveCalifornia)" });
  Object.assign(SEAS["sp-borrego-sheep-canyon"] || {}, { openDates: "Oct 1 – May 31 (closed Jun 1 – Sep 30)", sitesNote: "primitive, first-come; Coyote Canyon road closed at the 3rd crossing (park notice 11/24/2026)" });
  ["blair-valley", "culp-valley", "mountain-palm-springs", "sheep-canyon"].forEach(k => { const r = S.find(s => s.id === "sp-borrego-palm-" + k) || S.find(s => s.id.endsWith("-" + k) && /Anza-Borrego/.test(s.park));
    if (r) Object.assign(r, { system: "fcfs", rule: { kind: "none" }, walkup: "only", walkupNote: "Primitive camp: first-come, no reservations (parks.ca.gov)", check: r.check.filter(c => c !== "rule" && c !== "walkup") }); });
  // 11/23/2026: these campgrounds have no reservation system (park pages: "first-come, first served; there is no reservation system" / "first-come, first-served only")
  [["sp-red-rock-canyon-state-park-red-rock-canyon", 631, "Ricardo Campground: first-come, no reservations; self-register on arrival (parks.ca.gov)"],
   ["sp-saddleback-butte-state-park-saddleback-butte", 618, "Family campground first-come only; Joshua Group Camp is reserved on ReserveCalifornia (parks.ca.gov)"]].forEach(([id, pid, note]) => {
    const r = S.find(s => s.id === id); if (r) Object.assign(r, { system: "fcfs", rule: { kind: "none" }, walkup: "only", walkupNote: note, conf: "good", check: r.check.filter(c => c !== "rule" && c !== "walkup"),
      sources: (r.sources || []).concat([{ t: "parks.ca.gov: " + r.park + " (checked 11/23/2026)", u: "https://www.parks.ca.gov/?page_id=" + pid }]) }); });
  more("sp-butano-state-park-butano", 536, "Butano State Park", [["Butano Trail Camp", "8 backcountry sites"]]);
  Object.assign(SEAS["sp-butano-state-park-butano-trail-camp"] || {}, { openDates: "Open to backpackers (reservations required)", sites: 8 });   // parks.ca.gov 536, 11/25/2026
  more("sp-cuyamaca-rancho-state-park-paso-picacho-green-valley--paso-picacho", 667, "Cuyamaca Rancho State Park", [["Los Caballos Horse Camp", "equestrian sites"]]);
  more("sp-emerald-bay-state-park-eagle-point", 506, "Emerald Bay State Park", [["Boat-in Campground", "boat-in only", "Summer (closed for the 2026 season)"]]);
  more("sp-folsom-lake-state-recreation-area-beals-point-peninsula--beals-point", 500, "Folsom Lake SRA", [["Black Miners Bar"]]);
  more("sp-henry-w-coe-state-park-dowdy-ranch-hunting-hollow--dowdy-ranch", 561, "Henry W. Coe State Park", [["Coe Ranch (Headquarters)", "drive-in sites"], ["Manzanita Point Group (hike-in)", "group sites"], ["Poverty Flat Group (hike-in)", "group sites"], ["Coe Horse Camp", "equestrian sites"]]);
  more("sp-lake-oroville-state-recreation-area-lake-oroville--loafer-creek", 462, "Lake Oroville SRA", [["Lime Saddle"]]);
  more("sp-mount-tamalpais-state-park-pantoll-steep-ravine--pantoll", 471, "Mount Tamalpais State Park", [["Bootjack", "walk-in, first-come"], ["Alice Eastwood Group Camp", "group sites"], ["Frank Valley Horse Camp", "equestrian sites"]]);
  more("sp-plumas-eureka-state-park-plumas-eureka", 507, "Plumas-Eureka State Park", [["Camp Lisa Group Camp", "group site"]]);
  more("sp-point-mugu-state-park-thornhill-broome-sycamore-canyon--sycamore-canyon", 630, "Point Mugu State Park", [["La Jolla Group Camp", "walk-in group site"]]);
  more("sp-portola-redwoods-state-park-portola-redwoods", 539, "Portola Redwoods State Park", [["Slate Creek Trail Camp", "backcountry"]]);
  more("sp-saddleback-butte-state-park-saddleback-butte", 618, "Saddleback Butte State Park", [["Joshua Group Camp", "group site"]]);
  // 11/25/2026: the group camp is reserved on ReserveCalifornia (it copied the family campground's first-come rule above)
  { const r = S.find(s => s.id === "sp-saddleback-butte-state-park-saddleback-joshua-group-camp"); if (r) Object.assign(r, { system: "rc", rule: { kind: "rolling", months: 6, time: "08:00" }, walkup: "none", walkupNote: "Reservations required (parks.ca.gov)", notes: "Group camp, 9–30 people, up to 12 vehicles" });
    Object.assign(SEAS[r ? r.id : ""] || {}, { openDates: "Year-round (reservations required)", sites: 1, sitesNote: "one group camp, 9–30 people" }); }
  more("sp-salton-sea-state-recreation-area-mecca-beach-corvina-beach--corvina-beach", 639, "Salton Sea SRA", [["Bombay Beach", "", "Closed"], ["Salt Creek", "primitive"]]);
  more("sp-samuel-p-taylor-state-park-samuel-p-taylor", 469, "Samuel P. Taylor State Park", [["Madrone Group Camp", "group site"]]);
  more("sp-silverwood-lake-state-recreation-area-silverwood-lake", 650, "Silverwood Lake SRA", [["Miller Canyon Group Camps", "3 group sites"]]);
  more("sp-sonoma-coast-state-park-bodega-dunes-wright-s-beach--bodega-dunes", 451, "Sonoma Coast State Park", [["Pomo Canyon Environmental", "walk-in environmental sites"], ["Willow Creek Environmental", "walk-in environmental sites; closed in winter"]]);
  split("sp-richardson-grove-state-park-richardson-grove", [["Huckleberry", null, "Week before Memorial Day – fall"], ["Madrone", null, "Year-round"], ["Oak Flat", null, "Summer only"], ["Dawn Redwood Group Camp", null, "Week before Memorial Day – fall", "", "group site"]]);

  split("sp-patrick-s-point-state-park-patrick-s-point", [["Abalone", 70, "", "", "from site-number range"], ["Agate", 39, "Late May – early Sep", ""], ["Penn Creek", 15, "Year-round (reservations May – Sep)", "", "tent only"]]);
  split("sp-humboldt-redwoods-state-park-burlington-albee-creek-hidden-springs", [["Burlington", 57, "Year-round"], ["Albee Creek", null, "Mid-May – mid-Oct", "", "count not confirmed"], ["Hidden Springs", 146, "Mid-Apr – Labor Day"]]);
  split("sp-standish-hickey-state-recreation-area-standish-hickey", [["Rock Creek", 35, "Year-round (closed Dec 6 – 7, 2026 for work in the campground)"], ["Hickey", 63, "May 1 – Oct 15 (reservations)"], ["Redwood", 62, "Jul 1 – Sep 15"]]);
  split("sp-salt-point-state-park-salt-point", [["Gerstle Cove", 30, "Year-round"], ["Woodside", 79, "Seasonal (closed in winter)"]]);
  split("sp-sonoma-coast-state-park-bodega-dunes-wright-s-beach", [["Bodega Dunes", 81, "Apr – Nov (older park doc)", "", "older doc says 98"], ["Wright's Beach", 27, "Year-round (closed to camping through Mar 1, 2027: storm damage and high-surf hazards; reservations cancelled)", "", "parks.ca.gov: 27 developed sites"]]);
  split("sp-lake-oroville-state-recreation-area-lake-oroville", [["Bidwell Canyon", 75, "Year-round", "", "from site-number ranges"], ["Loafer Creek", 137, "Year-round (reservations Apr 1 – Oct 15)", "", "from site-number ranges"]]);
  split("sp-san-luis-reservoir-state-recreation-area-basalt-medeiros", [["Basalt", 79, "Temporarily closed (dam safety work)"], ["Medeiros", null, "Year-round", "", "primitive, first-come; count not found"]]);
  split("sp-folsom-lake-state-recreation-area-beals-point-peninsula", [["Beals Point", 69, "Year-round"], ["Peninsula", 100, "Apr – Oct", "", "primitive"]]);
  split("sp-calaveras-big-trees-state-park-north-grove-oak-hollow", [["North Grove", 74, "Year-round (limited first-come in winter)"], ["Oak Hollow", 55, "May 15 – Oct 1"]]);
  split("sp-mount-diablo-state-park-mount-diablo", [["Juniper", 27], ["Live Oak", 22, "", "", "one listing 18"], ["Junction", 6, "", "", "first-come"]]);
  split("sp-mount-tamalpais-state-park-pantoll-steep-ravine", [["Pantoll", null, "Year-round", "", "walk-in, first-come; count not found"], ["Steep Ravine", 6, "Year-round", "", "hike-in sites plus 10 cabins"]]);
  split("sp-henry-w-coe-state-park-dowdy-ranch-hunting-hollow", [["Dowdy Ranch", null, "Spring – fall (Dowdy Ranch entrance closed for the season; reopens spring 2027)", "", "count not found"], ["Hunting Hollow", null, "", "", "count not found"]]);
  split("sp-hearst-san-simeon-state-park-washburn-san-simeon-creek", [["San Simeon Creek", 115, "", "", "The Dyrt lists 66"], ["Washburn", 68, "", "", "no showers on site"]]);
  split("sp-pismo-state-beach-north-beach-oceano", [["North Beach", 103, "", "", "tent-focused, no hookups"], ["Oceano", 80, "", "", "hookups; one guide says 82"]]);
  split("sp-point-mugu-state-park-thornhill-broome-sycamore-canyon", [["Thornhill Broome", null, "Closed from Oct 8, 2026 (high tide)", "", "beachfront; count not found"], ["Sycamore Canyon", 58, "", "", "listings 49–113"]]);
  split("sp-cuyamaca-rancho-state-park-paso-picacho-green-valley", [["Paso Picacho", 85, "Year-round (reservations Apr 1 – Nov 30; first-come Dec 1 – Mar 31)"], ["Green Valley", 81, "Apr – Nov (closed Dec – Mar)"]]);
  split("sp-mount-san-jacinto-state-park-idyllwild-stone-creek", [["Idyllwild", 31, "", "", "listings 31–78"], ["Stone Creek", 50, "", "", "listings 35–50"]]);
  split("sp-anza-borrego-desert-state-park-tamarisk-grove-bow-willow-fish-creek", [["Tamarisk Grove", 27, "Oct – Apr (reservations)", "", "includes 11 cabins"], ["Bow Willow", 16, "Year-round (first-come)"], ["Fish Creek", null, "Year-round (primitive, first-come)", "", "count not found"]]);
  split("sp-salton-sea-state-recreation-area-mecca-beach-corvina-beach", [["Headquarters", null, "Year-round", "", "main campground; hookup and tent sites"], ["Mecca Beach", null, "Closed for maintenance repairs (no reopening date)"], ["Corvina Beach", null, "Reservations Oct – May", "", "primitive"]]);
  // ---------- state parks that were not on the site (parks.ca.gov park pages, 2026-11-02) ----------
  // place(): a campground in a park that has no row yet; starts from the statewide ReserveCalifornia defaults.
  const RC = S.find(s => s.id === "sys-rc");
  function place(park, region, name, o, seas) {
    let id = "sp-" + slug(park) + "-" + slug(name), n = 2; while (S.some(s => s.id === id)) id = "sp-" + slug(park) + "-" + slug(name) + "-" + n++;
    S.push(Object.assign({}, RC, { id, name, park, region, open: null, openNote: "", peak: null, peakNote: "", walkup: null, walkupNote: "", conf: "check", check: ["season", "peak", "walkup"], notes: "", sources: [] }, o || {}));
    SEAS[id] = Object.assign({ openDates: "", peakDates: SP, sites: null, sitesNote: "count not found" }, seas);
  }
  const ST = (pid, park, region, list) => list.forEach(([name, sites, open, note, o]) =>
    place(park, region, name, Object.assign({ sources: PCS(pid, park) }, o || {}), { openDates: open || "", sites: sites ?? null, sitesNote: note || (sites == null ? "count not found" : ""), src: PCS(pid, park) }));
  const FC = { system: "fcfs", rule: { kind: "none" }, walkup: "only", walkupNote: "First-come, first-served", check: ["season", "peak"] };
  const GRP = { notes: "Group camping" };
  const COUNTY = (who, url) => ({ system: "other", rule: { kind: "none" }, check: ["rule", "season", "peak", "walkup"], notes: "Operated by " + who + "; book through their site", sources: [{ t: who, u: url }] });
  ST(502, "Auburn State Recreation Area", "Sierra Nevada", [["Mineral Bar", 15, "Year-round (Oct 15 – Apr 30: 6 sites first-come; all 15 sites with reservations required from 05/15/2027)", "15 sites; 6 first-come in winter"], ["Ruck-A-Chucky", null, "Closed (campground and Driver's Flat Road closed; no reopening date)"], ["Lower Lake Clementine Boat-In", null, "Closed (reservations required when open)", "boat-in; count not found"]]);
  ST(642, "Bolsa Chica State Beach", "Southern California", [["Bolsa Chica RV Campground", 50, "Year-round", "RV only, electric and water hookups; max 40 ft"]]);
  ST(557, "Caswell Memorial State Park", "Central Valley", [["Caswell Memorial", 64, "", "plus group and hike-and-bike sites"]]);
  ST(604, "Emma Wood State Beach", "Southern California", [["North Beach", 90, "Closed since Aug 25, 2025 (construction); no reopening date", "fully self-contained vehicles only; no tents, water or restrooms"],
    ["Ventura River Group Camp", 4, "Year-round (reservations required; park open with restrictions as of 12/04/2026)", "four developed group sites, up to 30 people each", GRP]]);
  ST(585, "Fort Tejon State Historic Park", "Southern California", [["Group Campground", null, "Year-round (water Apr 16 – Nov 14)", "group camping only; 2 RV spaces with hookups", GRP]]);
  ST(556, "George J. Hatfield State Recreation Area", "Central Valley", [["Hatfield Walk-in", null, "Year-round", "tent-only, short walk from parking; count not found", FC], ["Hatfield Group Site", 1, "Year-round", "up to 25 people", GRP]]);
  ST(421, "Grizzly Creek Redwoods State Park", "North Coast", [["Grizzly Creek Redwoods", 28, "Summer only", "max camper 24 ft; plus group and hike-and-bike sites"]]);
  ST(553, "Indian Grinding Rock State Historic Park", "Sierra Nevada", [["Indian Grinding Rock", null]]);
  ST(437, "Manchester State Park", "North Coast", [["Manchester", null, "Closed for winter; reopens Memorial Day weekend 2027", "first-come in season; environmental sites permanently closed", FC], ["Manchester Group Camp", null, "", "group camp", GRP]]);
  ST(554, "McConnell State Recreation Area", "Central Valley", [["McConnell", null, "Year-round", "max camper 30 ft; plus group sites"]]);
  ST(435, "Navarro River Redwoods State Park", "North Coast", [["Navarro Beach", null, "Closed (flooding and high swells; reopens once safe)"], ["Paul Dimmick", null, "Closed for the season; open May 28 – Sep 7, 2027", "max camper 30 ft"]]);
  ST(637, "Palomar Mountain State Park", "Southern California", [["Doane Valley", 31, "Year-round (reservations Apr 1 – Nov 30; first-come Dec 1 – Mar 31)", "sites 1–31; max camper 24 ft"]]);
  ST(504, "Tahoe State Recreation Area", "Sierra Nevada", [["Tahoe State Recreation Area", 23, "Summer; closed for the 2026 season", "trailers to 15 ft, RVs to 18 ft"]]);
  ST(666, "The Forest of Nisene Marks State Park", "Bay Area", [["West Ridge Trail Camp", null, "Closed (no camping in the park)", "backcountry trail camp"]]);
  ST(440, "Westport-Union Landing State Beach", "North Coast", [["Abalone Point and the other bluff campgrounds", 86, "Open now, first-come only (cash or check); Abalone Point closed until Apr 15, 2027", "86 sites in three bluff campgrounds", { walkup: "some", walkupNote: "First-come camping now (cash or check only)" }]]);
  ST(538, "Castle Rock State Park", "Bay Area", [["Castle Rock Trail Camp", null, "Open (campfires allowed in the trail camp's fire rings)", "backcountry; reservation or registration required"]]);
  ST(583, "Colonel Allensworth State Historic Park", "Central Valley", [["Colonel Allensworth", 17, "Year-round", "RVs or tents; sites 16 and 17 have hookups"]]);
  ST(461, "Colusa-Sacramento River State Recreation Area", "Central Valley", [["Colusa-Sacramento River", null, "", "plus en route sites"], ["Group Campsites", null, "", "not reservable online; call Colusa City Hall (530) 329-9198", { notes: "Group camping; call Colusa City Hall (530) 329-9198 (not reservable online)", system: "other", rule: { kind: "none" } }]]);
  ST(476, "Benicia State Recreation Area", "Bay Area", [["En route sites", 3, "Year-round", "self-contained RVs only; no tents", FC]]);
  ST(617, "Dockweiler State Beach", "Southern California", [["Dockweiler RV Campground", null, "Year-round", "RV hookups; booked 24 hours to 90 days ahead",
    Object.assign(COUNTY("Los Angeles County Beaches and Harbors", "https://beaches.lacounty.gov/"), { rule: { kind: "days", days: 90, time: "00:00" }, check: ["season", "peak", "walkup"] })]]);
  ST(628, "Castaic Lake State Recreation Area", "Southern California", [["Castaic Lake", null, "", "tent, group and boat-in camps", COUNTY("Los Angeles County Parks", "https://parks.lacounty.gov/castaic-lake-state-recreation-area/")]]);
  ST(622, "Placerita Canyon State Park", "Southern California", [["Placerita Canyon Group Camp", null, "", "group sites", Object.assign(COUNTY("Los Angeles County Parks", "https://parks.lacounty.gov/placerita-canyon-state-park"), GRP)]]);
  ST(629, "Topanga State Park", "Southern California", [["Musch Trail Camp", null, "Open (storm closure lifted by 12/03/2026)", "hike-in primitive camping"]]);
  ST(549, "Wilder Ranch State Park", "Bay Area", [["Wilder Ranch Horse Camp", 6, "Year-round", "equestrian only; call 831-423-9703", FC]]);
  ST(429, "Sinkyone Wilderness State Park", "North Coast", [["Sinkyone primitive campgrounds", null, "", "primitive; no water; roads may be impassable when wet"]]);
  ST(443, "Mendocino Woodlands State Park", "North Coast", [["Mendocino Woodlands group camps", 3, "Year-round", "three cabin camps for groups of 30–200", Object.assign({ system: "other", rule: { kind: "none" }, check: ["rule", "peak"], notes: "Group camping retreat; book through Mendocino Woodlands" })]]);
  ST(555, "Turlock Lake State Recreation Area", "Central Valley", [["Turlock Lake", null, "Closed (park closed; may reopen as soon as summer 2027 under Stanislaus County operation)", "plus hike-and-bike sites", { check: ["peak"] }]]);
  ST(537, "Lake Del Valle State Recreation Area", "Bay Area", [["Del Valle", null, "", "RV hookups, group sites", COUNTY("East Bay Regional Park District", "https://www.ebparks.org/parks/del-valle")]]);
  ST(430, "Tolowa Dunes State Park", "North Coast", [["Tolowa Dunes", null, "Closed until further notice"]]);
  // reservation drawings and reservation-only seasons (parks.ca.gov, read 11/17/2026)
  const DRAW = { t: "parks.ca.gov: Reservation Drawing FAQs", u: "https://www.parks.ca.gov/31271" };
  const drawNote = "Select sites go to a reservation drawing: apply up to 8 months ahead, drawing about 7 months ahead, winners pay within 30 days; unclaimed sites open in the usual 6-month window at 8:00 AM.";
  ["sp-malibu-creek-state-park-malibu-creek", "sp-morro-bay-state-park-morro-bay", "sp-mcarthur-burney-falls-memorial-state-park-mcarthur-burney-falls", "sp-mount-tamalpais-state-park-pantoll-steep-ravine--steep-ravine"].forEach(id => {
    const r = S.find(s => s.id === id); if (!r) return; r.notes = (r.notes ? r.notes + " " : "") + (id.endsWith("steep-ravine") ? drawNote.replace("Select sites go", "The 10 cabins go") : drawNote); r.sources = [DRAW].concat(r.sources); });
  const resSeason = (id, months, note, src) => { const r = S.find(s => s.id === id); if (!r) return; r.resMonths = months; r.walkupNote = note; r.sources = [src].concat(r.sources); };
  resSeason("sp-mcarthur-burney-falls-memorial-state-park-mcarthur-burney-falls", [5, 6, 7, 8, 9], "Advance reservations generally mid-May to Labor Day; first-come the rest of the year", DRAW);
  resSeason("sp-cuyamaca-rancho-state-park-paso-picacho-green-valley--paso-picacho", [4, 5, 6, 7, 8, 9, 10, 11], "Reservations Apr 1 – Nov 30; first-come Dec 1 – Mar 31", PCS(667, "Cuyamaca Rancho State Park")[0]);
  resSeason("sp-palomar-mountain-state-park-doane-valley", [4, 5, 6, 7, 8, 9, 10, 11], "Reservations Apr 1 – Nov 30; first-come Dec 1 – Mar 31", PCS(637, "Palomar Mountain State Park")[0]);
  resSeason("sp-turlock-lake-state-recreation-area-turlock-lake", [3, 4, 5, 6, 7, 8, 9], "Reservations late March to mid-September (6 months ahead); walk-in the rest of the year", PCS(555, "Turlock Lake State Recreation Area")[0]);
  ST(519, "Candlestick Point State Recreation Area", "Bay Area", [["Sunrise Point Campground", null, "", "named on the park page; details not found"]]);
  // coming seasons published by the parks (the Year picker uses them); daily check 11/25/2026
  Object.assign(SEAS["sp-manchester-state-park-manchester"] || {}, { years: { 2027: "Memorial Day weekend – Labor Day weekend 2027 (first-come)" } });
  Object.assign(SEAS["sp-navarro-river-redwoods-state-park-paul-dimmick"] || {}, { years: { 2027: "May 28 – Sep 7, 2027" } });
})();
