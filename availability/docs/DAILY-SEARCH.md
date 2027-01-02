# Daily update

A scheduled Claude task runs every day at 7:30 AM Pacific. It re-checks the campground data, changes only what new
information supports, and opens a pull request for the owner to review. Nothing goes live until that pull request is merged.

## What a run does
1. **Start fresh.** Fetch `main` into a new branch `data-update/YYYY-MM-DD`.
2. **Decide what to check.** Every run covers:
   - every row whose season text names a year before the coming season (for example "Apr 21 – Oct 25, 2026" once 2027 dates could exist);
   - **next season and the season after** (the site's Year picker: 2027 and 2028 now, moving on a year each October): look for newly published
     season dates, booking-window changes, release schedules and lotteries for either year, and record them as below. The site shows
     "Estimate: YYYY dates not published yet" until a year's dates are recorded, so each one found removes an estimate;
   - closures and reopenings (rows saying "Closed", "Not opening", "temporarily closed", "no reopening date");
   - permits and lotteries in `data/permits.js` (Half Dome preseason and daily lottery, Yosemite wilderness permits, North Pines early access);
     official dates are in Recreation.gov's data: `www.recreation.gov/api/permitcontent/<permit id>` (`important_dates`; Half Dome 234652, wilderness 445859)
     and, for campground lotteries such as North Pines, `www.recreation.gov/api/camps/campgrounds/232449` (`queue_lotteries`: application, early-access and stay dates, UTC);
   - **the internal tracker first:** run `node tools/build_tracker.cjs` (in `availability/`; seconds, no network). It rewrites
     `docs/TRACKER.md`: assumed or unverified booking rules, wrong map locations, unread calendars, ended alerts, missing seasons,
     disagreeing campsite counts, missing towns, and notes like "not confirmed" or "unknown". Work its "Work these first" list from
     official sources, fix the data, then run it again so the file shows what is left. Put "Tracker: N fixed, M left" and the fixed
     items in the pull request. Never copy tracker wording ("assumed", "not confirmed") into a row's public Notes: internal doubts
     live only in the tracker, and the site shows clean values;
   - **booking rules and counts:** run `node availability/tools/verify_rules.cjs` (repo root, about 3 minutes). It rewrites
     `data/verified.js`: every booking rule still marked assumed is checked against Recreation.gov's own campground record
     (reservation window, "Scan & Pay" = first-come) and the agency's published rule, and campgrounds with no campsite count
     get the count from Recreation.gov's campsite list. Facts read by hand from an official page go in its MANUAL /
     SITES_MANUAL lists with the quoted sentence and URL (a campground that is closed, first-come, or has a stated window).
     Put its "N confirmed, M left" line in the pull request;
   - **nearest towns:** when the tracker shows campgrounds with no town, run `node availability/tools/build_towns.cjs`
     with the USGS GNIS file (download steps at the top of the tool). Never type a town by hand;
   - **links:** run `node tools/build_links.cjs` (from the repo root: `node availability/tools/build_links.cjs`, about 3 minutes).
     It rewrites `data/links.js`: Recreation.gov listings whose page shows "Please Bear With Us" get the campground's official
     page from its RIDB record, and bare agency homepages (parks.ca.gov, nps.gov) are replaced with the park's own page. Put any
     line it prints under "Links to check" in the pull request; for a page it could not find, add a checked URL to MANUAL in the tool.
     Sources added by hand must be the campground's or park's own official page, never a homepage, news story or guide site;
   - **every other campground, every run** (all rows in data/campgrounds.js, sites.js and seasons.js, plus the Recreation.gov federal list): check each against its official page. Work through them in batches (for example by park or by source site) and note in the pull request any that could not be checked that day and why.
3. **Look it up**, in this order of trust, and keep the page that settled each value:
   | Source | For |
   |---|---|
   | nps.gov park pages (campgrounds, operating hours, alerts, news releases) | season dates, closures, site counts |
   | recreation.gov public data (no key): `www.recreation.gov/api/camps/campgrounds/<id>` (booking rules, notices, description) and `www.recreation.gov/api/search/campsites?fq=asset_id:<id>&size=1` (`total` = campsite count) | site counts, booking windows, closures |
   | RIDB API `https://ridb.recreation.gov/api/v1/facilities/<id>` (header `apikey: $RIDB_API_KEY`; also `/facilities/<id>/campsites`) | official facility details and campsite lists for federal campgrounds |
   | parks.ca.gov park pages and campground maps, reservecalifornia.com | state park seasons, closures, site counts |
   | www.travelyosemite.com/stay/<lodge> and /stay/high-sierra-camps/high-sierra-camp-lottery | Yosemite lodging (rows with system "ty" in data/sites.js): season dates, closures, booking openings, the High Sierra Camp lottery dates (data/permits.js) |
   | Web search | hints only; a value from search alone is marked "needs checking" |
   If an official host is unreachable from the session, fall back to web search and say so in the pull request.
4. **Change the data**, never the page code:
   - `data/seasons.js`: `openDates`, `peakDates`, `sites`, `sitesNote`, `src`; set `DATA_SEASONS` to the run date.
     When a park publishes a season for a coming year, add it under `years` without dropping the current year's text,
     e.g. `"years": {"2027": "May 21 – Sep 12, 2027", "2028": "May 19 – Sep 10, 2028"}`, and add the page to `src`.
   - `data/campgrounds.js`: per-campground values for split rows, and new campgrounds (`add(...)`).
   - `data/sites.js`: booking rules (months ahead, release time, monthly block day) only when an official page states a change; bump `DATA_CHECKED`.
   - `data/permits.js`: new season dates (`open`, `close`, `announced`), and remove "projected" once a year's dates are published.
   A value changes only when a source says so. Where sources disagree, keep the official one and note the range in `sitesNote`.
5. **Test** (the daily run changes only data, so it runs the quick set): `node tests/engine.test.cjs` and `node tests/ui.cjs` (in `availability/`), then `node tests/integrity.cjs` (repo root, seconds: every card complete, clean and linked to official pages) and `node tests/atlas.cjs` (repo root, a few seconds): the Parks Atlas (`atlas/`) must agree with the Camping table on every campground (next release, nights opening, bookable through, season, status) and load every camping data file. Put its PASS/FAIL line in the pull request (and in the short message to the owner); if it fails, list the differences it prints. The Atlas code is not changed in this job. Run plain `node tests/regression.cjs` (every block, about 80 seconds) before any change to page code goes to `main`.
   If a test fails because of the data change, fix the data; never edit or skip a test to make it pass.
6. **Open a pull request** titled `Campsite data update YYYY-MM-DD` with:
   - a table: campground, field, old value, new value, source link;
   - what could not be checked and why (unreachable site, no information yet);
   - anything the owner should act on (a booking window that opens soon, a closure, a new lottery).
   If nothing changed, open no pull request and leave a one-line note in the session instead.

## What the owner may be asked to do
- Review and merge the weekly pull request.
- Keep network access for `www.nps.gov`, `www.recreation.gov`, `ridb.recreation.gov`, `www.parks.ca.gov`, `www.reservecalifornia.com`, `stateparks.oregon.gov`, `oregonstateparks.reserveamerica.com`, `www.oregon.gov`, `www.fs.usda.gov` and `www.blm.gov` in the environment settings.
- Keep the RIDB key in the environment variable `RIDB_API_KEY` (set up 2026-11-02). If it stops working (401), regenerate it at ridb.recreation.gov and update the variable.

## Where release dates are published each year (check here first)
Peak-season nights on Recreation.gov follow each campground's booking rule, which the daily calendar readings already measure.
What changes year to year is the **opening release date** of a season, a lottery or a permit. This is where each one is announced,
and roughly when the next year's dates appear. Record each new date in `data/permits.js` or under `years` in `data/seasons.js`, with the page in `src`/`sources`.

| What | Official source (read this) | Field / where on the page | Next year's dates usually appear |
|---|---|---|---|
| Recreation.gov campground booking window and release time | `www.recreation.gov/api/camps/campgrounds/<id>` | `facility_rules` (booking window), `notices`; confirm with the daily readings | Any time; the readings catch changes |
| Yosemite campground releases (15th of the month, 7 AM PT, 5 months ahead; Tuolumne 2 months + 14 days; first-come lists) | `www.nps.gov/yose/planyourvisit/campgrounds.htm` (table) | "Reservations" column | Fall, once the season dates are set (2026 page updated Nov 10) |
| Yosemite campground season dates | same campgrounds.htm table; history in `/seasonal.htm` (CSVs since 2000) | "Dates" column; footnote * = estimated | Fall (Valley) to spring (high country) |
| North Pines early-access lottery | `www.recreation.gov/api/camps/campgrounds/232449` and `www.nps.gov/yose/planyourvisit/lottery.htm` | `queue_lotteries` (application open/close, booking window, stay dates; UTC) | Fall; 2027 lottery ran Nov 23 – Dec 14, 2026 |
| Half Dome cables (preseason lottery in March, daily lottery) | `www.recreation.gov/api/permitcontent/234652` and `www.nps.gov/yose/planyourvisit/hdpermits.htm` | `important_dates`; preseason times are Eastern | Winter, before March 1 |
| Yosemite wilderness permits (weekly lottery 24 weeks ahead, 7-day release) | `www.recreation.gov/api/permitcontent/445859` and `www.nps.gov/yose/planyourvisit/wpres.htm` | `important_dates`, `divisions` | Winter/spring, before the late-April start |
| High Sierra Camps lottery and Yosemite lodging (366 days ahead) | `www.travelyosemite.com/stay/high-sierra-camps/high-sierra-camp-lottery` and `/stay/<lodge>` | lottery window (December), camp opening list | Late November / December |
| Oregon State Parks (same day through 6 months ahead, new dates 6 AM PT daily) | `stateparks.oregon.gov/index.cfm?do=reserve.make` ("Now accepting reservations for arrival … to …"; "New sites come online at 6 a.m. daily"), park pages `index.cfm?do=park.profile&parkId=<id>`, news at `apps.oregon.gov/oregon-newsroom/OR/OPRD` | "Open for camping" season on each park page; advisories ("Effective …") for closures | Season dates any time; fee and rule changes announced each fall for Jan 1 / May 1 |
| California State Parks (6 months to the day, 8 AM PT) and reservation drawings | `www.reservecalifornia.com`, `www.parks.ca.gov/31271` (drawings), park pages and news releases | drawing schedule per arrival date | Any time; news releases announce new drawings |
| National forest campgrounds (Forest Service) | each forest's camping page `www.fs.usda.gov/<r05 or r06>/<forest>/recreation/camping-cabins` and the campground's own page (Site Open / Site Closed, Reservations line) | "Standard campsites can be reserved up to 6 months in advance", "Group campgrounds … up to 12 months" (Inyo); first-come unless listed as reservable | Any time; the campground page shows open/closed now |
| BLM campgrounds | `www.blm.gov/programs/recreation/camping`, then the campground's Recreation.gov page | mostly first-come; Recreation.gov window where reservable | Any time |
| Closures and one-off openings everywhere | NPS alerts and news releases (`www.nps.gov/<park>/learn/news/`), Recreation.gov `notices` | — | Any time |

If a date is announced only in a news release or social post, keep it as "announced" with that link until the booking site shows it.
Owner decision (2026-12-10): Crystal Lake (Angeles National Forest, Recreation.gov 232336) is shown as reservable, as its booking
calendar shows (6 months ahead, nights open). Its Recreation.gov description says first-come only; do not mark it first-come from that.

The site shows Recreation.gov's published release time, 10 AM Eastern (7 AM PT), by the owner's choice (2026-12-05). The readings have seen new rolling dates appear earlier, by about 5:00 AM PT; keep showing the published time unless Recreation.gov changes it.

## Oregon State Parks, rebuilt every run
`python3 -I tools/build_oregon.py data/oregon.js <today>` (about 1 minute). It reads the official park list
(`https://stateparks.oregon.gov/services/park.cfc?method=getAll`: overnight, reservable, first-come and open/closed flags, booking link)
and every camping park's page (camping season, campsite list, closure advisories), and rewrites `data/oregon.js`.
The booking rule (same day through 6 months ahead, 6:00 AM Pacific) is from `index.cfm?do=reserve.make`; if that page changes its wording,
change `OSP6` in the tool and say so in the pull request. Rows whose page shows a date range but also says "Year-round Camping" are marked
"Needs checking". Bookings are on `oregonstateparks.reserveamerica.com`. Oregon Forest Service and BLM campgrounds are in `data/federal.js`.

## Forest Service and BLM: general rules and where they are stated (read 2026-12-06)
Reservable Forest Service and BLM campgrounds are booked on Recreation.gov and follow its rules (6 months ahead, new dates at 10 AM Eastern / 7 AM Pacific;
the campground's own `facility_rules` on `www.recreation.gov/api/camps/campgrounds/<id>` wins). The agencies' own pages add:

| Rule | Official wording | Source |
|---|---|---|
| Booking window, standard sites | "Standard campsites can be reserved up to 6 months in advance." | https://www.fs.usda.gov/r05/inyo/recreation/camping-cabins |
| Booking window, group sites | "Group campgrounds can be reserved up to 12 months in advance." | same Inyo page (Recreation.gov group-site rule) |
| First-come is the default | "Campsites are first-come, first-served, unless listed as reservable." | https://www.fs.usda.gov/r05/angeles/recreation/camping-cabins |
| First-come sites | "For sites that do not accept reservations, select an empty site and self-register when you arrive." | Inyo page |
| Forest Service stay limits | 14 consecutive days per campground, 21 days a year per forest (Angeles); 14 days at one spot, 28 a year (Inyo); 14 in any 30 (Sequoia, Siuslaw developed); 14 in any 60 (Willamette, Siuslaw dispersed) | each forest's camping-cabins page |
| Short-notice cutoff (some sites) | e.g. Big Cove Boat-In (Deschutes): "Reservations can be made up to one day in advance of arrival date." | https://www.fs.usda.gov/r06/deschutes/recreation/camping-cabins |
| Oregon Dunes NRA | "All campgrounds and sand camping sites … require an electronic reservation and payment." | https://www.fs.usda.gov/r06/siuslaw/recreation/camping-cabins |
| Malheur NF | "All camping on the Malheur National Forest is first-come, first served." (only Magone Lake group site and two pavilions reservable) | https://www.fs.usda.gov/r06/malheur/recreation/camping-cabins |
| BLM selection | "Campsite selection is typically first-come, first-served, although some locations accept reservations through recreation.gov." | https://www.blm.gov/programs/recreation/camping |
| BLM stay limits | "many areas limit camping to about 14 days within a 28-day period"; dispersed: move "often at least 25 to 30 miles away" | same BLM page |
| BLM seasons | "Some campgrounds are open only seasonally due to weather—confirm operating dates before traveling." | same BLM page |
| BLM long-term areas | Long-Term Visitor Areas in California and Arizona: "up to seven consecutive months with a permit" | same BLM page |

Each forest's camping page lists every campground with its current status ("Site Open" / "Site Closed"), and each campground page has a
"Reservations" line (first-come or Recreation.gov). Use these for rows without a Recreation.gov calendar; season dates are usually only in the
campground's description text, so record a season only when the page states one. Forest page slugs: California (r05) angeles, cleveland, eldorado,
inyo, klamath, lassen, lospadres, mendocino, modoc, plumas, sequoia, sierra, stanislaus, tahoe (San Bernardino, Shasta-Trinity, Six Rivers and Lake
Tahoe Basin use other slugs; find them from www.fs.usda.gov/r05); Oregon (r06) deschutes, fremont-winema, malheur, mthood, ochoco, rogue-siskiyou,
siuslaw, umatilla, umpqua, wallowa-whitman, willamette.

## Federal campgrounds (Recreation.gov), refreshed each run
`data/federal.js` lists every California campground on Recreation.gov, every Forest Service and BLM campground on Recreation.gov in the other states, plus every National Park Service campground in the other states (from the RIDB API, organization 128); outside California the region is the state, that is not already a hand-checked row. It is generated, never edited by hand:
1. `python3 -I tools/fetch_recgov.py <tmp>` (public API, plus RIDB_API_KEY for the nationwide Park Service list and the first-come Forest Service and BLM campgrounds only RIDB lists; about 60 minutes for about 4,800 campgrounds)
2. `node tools/current_rows.cjs <tmp>/cur.json`
3. `python3 -I tools/build_federal.py <tmp>/fed.json <tmp>/cur.json data/federal.js YYYY-MM-DD`
In the pull request, list campgrounds that were added or dropped and any that changed site count, booking window or closure notice (`git diff data/federal.js`).
A campground that Recreation.gov lists twice under different names goes in the `SAME` table in `tools/build_federal.py`, not in the data.

## Yosemite seasonal history (NPS), refreshed when NPS adds a year
NPS publishes every year's actual opening and closing dates for Yosemite's seasonal campgrounds, Tioga and Glacier Point roads and
the Half Dome cables since 2000: https://www.nps.gov/yose/planyourvisit/seasonal.htm ("Download This Dataset" under each table).
Each run, check whether the tables have a new year; if so save them to tools/sources/yosemite/ (Campgrounds.csv, Roads.csv, Trails.csv)
and run python3 -I tools/yose_history.py tools/sources/yosemite/Campgrounds.csv tools/sources/yosemite/Roads.csv tools/sources/yosemite/Trails.csv data/yose-history.js <today>.
The site uses it for the usual season (median and range) until NPS posts a year's dates on campgrounds.htm, then the posted dates win.

## Bookable today (Recreation.gov), refreshed every run
Forest Service seasons and campsite counts: `node availability/tools/build_fs_open.cjs <today>` (repo root, about a minute) re-reads the Forest Service's own recreation data (apps.fs.usda.gov) and rewrites `data/fs-open.js` for Forest Service campgrounds that have no season or count. Commit it daily. Then `node availability/tools/build_page_facts.cjs <today>` reads each BLM campground's own blm.gov page listed in `tools/sources/page-facts-urls.json` and rewrites `data/page-facts.js` (seasons and campsite counts stated on the page, gaps only).

After the release readings: `python3 -I tools/bookable_now.py tools/readings/<today>.jsonl data/bookable.js <today> data/open-nights.js` (about 30 minutes now that Forest Service and BLM campgrounds are nationwide). It also writes `data/open-nights.js` (free nights per campground, for the Atlas date search): commit it with `bookable.js` every day.
Then record each campground's season as its calendar shows it: `python3 -I tools/observed_seasons.py data/bookable.js data/observed.js <today>`.
- It keeps, per campground and calendar year (2027, 2028 and on), the first and last nights open for reservations. Ranges only widen; nothing is removed.
- The last night counts as final once nights at least 21 days past it have been released and none opened; until then the table shows "Not published".
- The table uses these dates only when that year has no published season, or the published season is words without dates. Published dates always win.
- `data/observed.js` is a data file: commit it with the other data every run. Never edit it by hand.

Owner decision (2026-12-11): a Forest Service or BLM campground whose official page says it is open all year shows "Always open" in both season columns and "Yes" under Bookable (unless it is closed, or its booking calendar shows it booked up).
It reads each campground's live booking calendar from today to the edge of its released window and writes whether a night can be
booked now (and how many site-nights are open), is booked up, is not released yet, or is first-come / closed. The site's
"Bookable today" column reads it. Commit data/bookable.js with the day's update.

## Release patterns (Recreation.gov), re-measured every run
Recreation.gov does not publish most campgrounds' booking rules, so they are read from each campground's booking calendar and
compared with the previous week's reading (kept in `tools/readings/<release day>.jsonl`). Run from `availability/`:
1. `python3 -I tools/measure_windows.py data/federal.js <tmp>/w.json` (writes `<tmp>/w.json.jsonl`, ~10 minutes).
   Copy it to `tools/readings/<release day>.jsonl` (release day = today if it is after 5:10 AM Pacific, otherwise yesterday).
2. `python3 -I tools/classify_releases.py tools/readings/<previous>.jsonl <previous day> tools/readings/<today>.jsonl <today> <tmp>/classes.json`
3. `python3 -I tools/release_rules.py <tmp>/classes.json data/windows.js <previous day> <today>`
   Apply its output every week (do not hold it back). The reader (fixed 2026-12-10) handles the patterns that used to be misread:
   Yosemite's 15th-of-the-month releases come out as `monthly` (not a block), a reading that stops before a 12-month window's edge
   comes out as `horizon`, and a reading that cannot measure a campground (unclear, horizon, next season not released yet, or a
   12-month window whose whole season is open) keeps the rule already in data/windows.js. Measure with tools/measure_windows.py,
   which now reads 13 months ahead.
4. Re-run the audit (the calendar edge must sit 1-15 nights past the last arrival the site says is open) and list in the pull request
   every campground whose pattern changed: a block that moved (note the day it released: that is the block's release date), a
   season that started releasing, a window that changed length.
Patterns: rolling N months (the edge moves one night per day), Yosemite monthly blocks (the 15th opens arrivals through the 14th,
N months out), fixed blocks (the edge stays put until the next block drops), whole season already open, not reservable.
State parks: ReserveCalifornia opens each arrival 6 months to the day at 8:00 AM, a missing day rolling to the 1st of the next month
(parks.ca.gov/29676); drawings for select sites at Malibu Creek, Morro Bay, McArthur-Burney Falls and the Steep Ravine cabins
(apply up to 8 months ahead, drawing 7 months ahead; parks.ca.gov/31271). Check both pages are unchanged.

## State parks not on ReserveCalifornia's public pages
ReserveCalifornia's full facility list is served by a separate booking service that the scheduled task does not use. New state campgrounds come from each park's
parks.ca.gov page (`place(...)` in `data/campgrounds.js`, with the page as the source). Parks run by a county or district (Dockweiler, Castaic Lake, Placerita Canyon,
Lake Del Valle) are listed with "Other / concessionaire" as the booking site.


## Yosemite wilderness trailheads (Permits tab)
Run weekly (Sundays) or when Recreation.gov's permit page changes: `python3 -I tools/yose_trailheads.py data/yose-trailheads.js <today>`.
- It reads every trailhead of the Yosemite wilderness permit (Recreation.gov permit 445859): name, code, daily quota for July of the coming season, the first-night camping rule and whether it allows the John Muir Trail over Donohue Pass.
- Source: https://www.recreation.gov/permits/445859 (data from https://www.recreation.gov/api/permitcontent/445859).
- If it prints "not placed in an area", a new trailhead was added: report it in the PR (the area table lives in the tool, which this job does not change).

## Yosemite wilderness map (Permits tab)
Run weekly with the trailheads: `python3 -I tools/yose_gis.py data/yose-gis.js <today>`.
- Source: Yosemite National Park's own GIS layers on the NPS public ArcGIS services (https://services1.arcgis.com/fBc8EJBxQRMcHlei/arcgis/rest/services/):
  YOSE_POI_Campgrounds (campgrounds, horse camps, the 4 backpackers' campgrounds), YOSE_PointsOfInterest with POITYPE "Backcountry Campsite"
  (Little Yosemite Valley and the High Sierra Camps' backpacker camps), YOSE_POI_Trailheads, and YOSE_WildernessItineraries (zones; CampingAllowed Yes/No).
- Backpackers' campgrounds rule (Recreation.gov permit 445859 and https://www.nps.gov/yose/planyourvisit/bpcamp.htm): wilderness permit holders only,
  the night before and after a trip, no reservations, $8 per person per night paid in the Recreation.gov app.
- Report in the PR any change in the number of camps, trailheads or no-camping zones. The base map (USGS The National Map topo tiles) loads in the visitor's browser.


## Camping map (Map button on the Camping tab)
Run weekly, after the federal and Oregon rebuilds:
`NODE_PATH=/opt/node-tools/node_modules node tools/camp_rows.cjs > /tmp/rows.json && python3 -I tools/camp_geo.py /tmp/rows.json data/camp-geo.js <today>` (about 20 minutes; it reads Recreation.gov only for rows with no location, and keeps California and Oregon pins inside those states and the rest inside the U.S.).
- Coordinates come only from official records, in this order: the Recreation.gov facility record (data/federal.js) or Oregon State Parks page (data/oregon.js);
  the Recreation.gov campground record (https://www.recreation.gov/api/camps/campgrounds/<id>), or the middle of its campsites' locations when the record has none or a wrong one;
  the park's own NPS data file (https://www.nps.gov/<park>/structured_data_<park>.json, its campground list with locations);
  the Forest Service campground page ("Latitude / Longitude" under Getting There); the park's own GIS (Yosemite and Joshua Tree layers on the NPS public ArcGIS services);
  for California State Parks, the park's location in the "Directions" or map link of its parks.ca.gov / ohv.parks.ca.gov page.
- Kind "p" (park point: drawn as a dashed ring, "the campground itself may be elsewhere in the park"): state park locations, and NPS campgrounds the park's data file does not list
  (Oak Bottom, Crags, Devils Postpile, Glacier Point Ski Hut), which are shown at the park's visitor center.
- The tool prints the rows it could not place; report the count in the PR.
- The base map is USGS The National Map (Topo, which names lakes, peaks, parks and their boundaries; and Imagery with names). It loads in the visitor's browser.

## Notes and Last updated columns (added 2026-12-14, owner's request)

The Camping table, each park's table, the details panel and the map box all show the same fields in the same order and formats (MM/DD/YYYY dates). The last two columns are:

- **Notes**: closures and conditions (from the season text when it mentions a closure, reopening, construction, repair or damage), the season note and the campground's notes, joined in one cell. Example: Julia Pfeiffer Burns (Highway 1 closure and the bridge work at the main entrance).
- **Last updated**: the latest of the row's own `updated` date, the daily run date (`DATA_CHECKED` in `data/sites.js`) and the notes check date (`ALERTS_CHECKED` in `data/alerts.js`).

Every daily run:
0. Run `node tools/camp_rows.cjs > rows.json` (outside the repo) and then `python3 -I tools/alerts.py rows.json data/alerts.js <run date>`. It reads, for every campground: Recreation.gov notices, NPS campground closure schedules, the parks.ca.gov park alert boxes and the Forest Service "Site Temporarily Closed" banner, and writes `data/alerts.js`. Those notes show in the Notes column and the details panel's Sources. Review the diff of `data/alerts.js` in the pull request: every added or removed note is listed with its source.
1. Re-check every campground that has a Notes entry against the official source cited for it (parks.ca.gov park page and its alerts, NPS alerts, Forest Service alerts, Recreation.gov notices, Oregon State Parks park page). Update the note if the closure or condition changed (new dates, reopened, extended), and remove it once the source no longer states it.
2. Look for new closures and conditions on those same pages for every campground, and add them as notes with their source.
3. When a row's note or season changes, set that row's `updated` to the run date; set `DATA_CHECKED` to the run date for the run itself.
4. List every added, changed or removed note in the pull request, with its source link.
