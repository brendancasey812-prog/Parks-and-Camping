# Parks & Camping: working notes

Static GitHub Pages site (vanilla JS). Live: https://brendancasey812-prog.github.io/Parks-and-Camping/
- The home address (`index.html`) opens the Parks Atlas. The old "classic" site was retired and its code deleted
  12/29/2026 (owner); don't bring it back. `saved.js` at the root stays: the Camping table uses it for saved stars.
- Camping and permits app: `availability/` (embedded in the main site with `?embed=1`).
- Parks Atlas: `atlas/` (its own page at `/atlas/`). It reads the same data files as the Camping table and must
  agree with it on every campground (next release, nights opening, bookable through, season, status).
- iPhone app: `app/` wraps the Atlas with Capacitor (`app/README.md`). `npm run sync` there packs the site into the app;
  in the app, data files load from the live site first (`window.APP_LIVE`) and fall back to the packed copy, and "Remind
  me" schedules a native notification. Atlas changes must keep working with relative paths and without the service worker.
- `backup.js`: the backup file format for the Atlas (`#settings`) and the Camping table's saved lists. Add anything new worth
  backing up to its `SETTINGS` list. `atlas/privacy.html` says what is stored and sent: update it when that changes.
- `sw.js` is the service worker: bump its cache name `V` on every front-end change. The Atlas uses that value to
  offer "A new version is ready".

## How the owner likes to work
- Push to `main` only after the tests pass. Commit as Brendan Casey with a Co-Authored-By trailer.
- GitHub: `gh api` REST only (no `gh pr`, no GraphQL).
- Data-update pull requests merge automatically when every check passes (owner, 12/29/2026): the daily integrity check
  merges a "Campsite data update" PR only when every test passes on its branch and its Site checks are green.
- Keep replies short: a few bold headers, 1-3 short bullets each, key facts only (no long explanations or lists of
  every detail). Put any approval question in its own final paragraph.
- Dates are MM/DD/YYYY. Text quoted from official pages keeps its original wording.
- Never print the RIDB key (env `RIDB_API_KEY`, sent only as an `apikey` header). Never probe calirdr.usedirect.com.
- Never put the owner's personal trips or reservation numbers into this public repo.
- Check iPhone, iPad and desktop sizes for UI changes.

## Display decisions
- Campground status on the map and lists: Sites open, Not released yet, First come, Booked up, Closed, No info (never "Likely" or "Not checked").
- Camping map rows (top to bottom): dates (Arrive + Nights), status, "Bookable now" (All / Yes / No: Yes when the card says
  Yes, No for any other reason), "Managed by". Without dates the status row is today's status; with dates it becomes "For
  your dates": Available (at least one campsite free every night, from the daily calendar read in open-nights.js), Not
  available (released, but no campsite free for all those nights), Not released, Walk-in, Closed; "No info" where there is
  no live calendar to check (e.g. state parks). No explanatory note under the header. Same colours on the dots and legend.
  Not released yet shows "Opens MM/DD/YYYY" (when the stay's last night is released) and the card offers "Remind me when
  <date> opens". The Camping table has the same "For your dates" column (Arrive + Nights in the header / Settings sheet)
  and its Bookable filter is Yes / No. Both pages use `availability/stay.js`, so they always agree.
- Each Camping map row is a bold header with its bubbles underneath (the "For your dates" note sits between); the first bubble of every row says "All". "Managed by": All, National parks, State parks, Forest Service, BLM, Army Corps & Reclamation. Campgrounds cover every state (national parks, Forest Service and BLM nationwide; every Recreation.gov campground in California).
- Sort row (Map and Camping lists): A–Z or "Near me" (distance from your location, or from the map's centre when location
  is off; rows then show the distance in miles). Park pages' "Camping nearby" has the same Arrive + Nights and shows each
  campground's flag for those dates.
- Touch: one swipe down closes any card (campground or park card in the side panel / bottom sheet, and every pop-up sheet)
  when it is scrolled to its top (`swipeDown` in atlas.js); a short or sideways swipe snaps back.
- Park filters are multi-select bubbles; picking more widens the list. Types (Map and Parks page): All, National Parks,
  All NPS units, All CA parks, then Monuments & Preserves, History, Water, Trails, Other NPS, CA State Parks, CA Beaches,
  CA Historic Parks, CA Rec Areas (the Map hides these behind "More types"); Saved / Visited / Not yet narrow the list.
  The Parks page also has a Setting row (Mountains, Desert, Coast, Lakes & rivers, Forest) from `atlas/data/settings.js`
  (`atlas/tools/build_settings.cjs`: measured inside each park from NLCD land cover, terrain tiles, Natural Earth, GNIS).
- National park (NPS) details have no Passes section: the passes are California state park passes.
- Campground items in the Atlas do not show "Busiest" / peak season (no Busiest tile, no busiest tint on the
  month strip). Keep it that way when adding or changing campground views.
- Every campground card has the same two sections and the same rows, in the same order; a row that doesn't apply
  says "None" or "Not published" and never disappears. Both sections are matching label/value lists with grid lines.
  1. About this campground (first): Park, Managed by, Nearest town, Campsites (number only), Season, Alerts.
  2. Booking: Bookable now (Yes / No / No info pill in green / red / grey, nothing under it; same three answers in the Camping table), Bookable through,
     Next release (date only, MM/DD/YYYY, plain text), Nights it opens, Booking opens for <next year>, How it books;
     then the Book button and, when a next release date exists, "Remind me" (a calendar file alerting 15 minutes before). No month strip, no Walk-up row, no "Open on the calendar" row.
- Alerts are one line each: item (Closed, Road closed, Fire restrictions…) · dates · short expected resolution · Source.
- Internal doubts (assumed rules, "not confirmed", disagreeing counts, data errors) never show on the site. They go to
  `availability/docs/TRACKER.md`, built by `availability/tools/build_tracker.cjs`; the daily run works that list.

- Links: the Book button goes to the campground's own booking page (Recreation.gov campground page, ReserveAmerica
  page, or ReserveCalifornia), and "Official page" for first-come campgrounds. Never a homepage, news story or guide.
  `availability/data/links.js` (built by `availability/tools/build_links.cjs`) fixes Recreation.gov pages that don't
  open and replaces bare agency homepages with each park's own page.

- Data overlays (generated; edit the tool, not the file): `availability/data/verified.js` (`tools/verify_rules.cjs`:
  booking rules, closures and campsite counts confirmed from official pages, each with its quoted sentence),
  `availability/data/towns.js` (`tools/build_towns.cjs`: nearest town from USGS GNIS), `availability/data/links.js`,
  `availability/data/fs-open.js` (`tools/build_fs_open.cjs`: Forest Service seasons and campsite counts from the Forest
  Service's own recreation data at apps.fs.usda.gov, since www.fs.usda.gov refuses automated reads; fills gaps only, quoted).
  `availability/data/page-facts.js` (`tools/build_page_facts.cjs`: seasons and campsite counts stated on each BLM campground's
  own blm.gov page, from `tools/sources/page-facts-urls.json`; strict, gaps only, quoted). nps.gov campground pages load
  their details from the NPS API, so national parks need a valid NPS key (developer.nps.gov network secret).
  `availability/data/nps-extra.js` (`tools/build_nps_extra.cjs` from `tools/sources/nps-campgrounds.tsv`): national park
  campgrounds Recreation.gov doesn't list (first-come, or booked through a concessioner), read from each park's nps.gov
  pages; pins are approximate (on the named lake/creek inside the park boundary, or the park).
  `availability/data/open-nights.js` (written by `tools/bookable_now.py` with `bookable.js`, daily): free-night runs per
  Recreation.gov campground for the Atlas date search (Arrive + Nights on the Camping map; a campground shows when one
  campsite is free every night). Loaded only when someone picks a date.
  Guide, blog and news sites are never a source; `links.js` drops them and the tracker lists the rows to re-confirm.

## Tests (run before any push to main)
- `availability/`: `node tests/engine.test.cjs` and `NODE_PATH=/opt/node-tools/node_modules node tests/ui.cjs`
- Repo root: `NODE_PATH=/opt/node-tools/node_modules node tests/atlas.cjs` (a few seconds): the Atlas must match the
  Camping table on all campgrounds and load every camping data file. The daily job runs it too.

- Repo root: `NODE_PATH=/opt/node-tools/node_modules node tests/layout.cjs [screenshot-dir]` (about a minute): 8 pages on
  iPhone, iPad and desktop: no script errors, no sideways scrolling, the right controls shown on each page, 44 px touch
  targets. With a folder it saves a screenshot of each, which the daily check looks at.
- Repo root: `node tests/integrity.cjs` (seconds, no network): every campground card complete, clean (no internal
  wording), dates MM/DD/YYYY, Book and source links official (no homepages, no dead Recreation.gov pages).
- Repo root: `NODE_PATH=/opt/node-tools/node_modules node tests/backup.cjs` (about 15 seconds): Atlas Settings backup and restore
  (save, restore with the before/after table, undo, cancel, damaged and old files) and the privacy page.
- Repo root: `NODE_PATH=/opt/node-tools/node_modules node tests/offline.cjs` (about 15 seconds): the Atlas installs as Parks Atlas,
  opens offline after one visit, and picks up daily data. A new file the Atlas loads must be added to `CORE` in `sw.js`.
  `manifest.webmanifest` describes the installed app: Parks Atlas, opening `/atlas/`, with the classic site inside it.
- GitHub runs all of these on every push and pull request (`.github/workflows/checks.yml`), then confirms the live
  site serves the pushed version. Don't merge a pull request with a red check.

## Map tiles
- `tiles/<level>/<x>/<y>.webp`, 512 px, level = map zoom - 1. Levels 0-7 cover the West; 8-10 cover California and
  Oregon only (the DETAIL box in `atlas/topomap.js`). Tiles live in their own service-worker cache that
  survives updates. Past zoom 11.25 on Terrain the Atlas lays USGS Topo over it (setting "Switch to Topo up close").

## Scheduled jobs
- Daily campsite data (7:30 AM PT): follows `availability/docs/DAILY-SEARCH.md`, opens "Campsite data update YYYY-MM-DD".
- Weekly Atlas map data (Sundays 3:41 AM PT): follows `atlas/tools/README.md`, opens "Atlas map data update YYYY-MM-DD".
- Daily site integrity check (10:17 AM PT): runs every test on main and on the day's data pull request, re-checks booking
  rules and links against official sources, confirms the live site is current, comments a verdict on the data PR
  ("Safe to merge" / "Do not merge yet"), merges the data PR when it is safe, and sends the owner a short report. It
  never changes data or code.
- The data jobs only change data files; their pull requests merge through the integrity check above.
