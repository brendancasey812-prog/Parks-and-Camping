# Site tests

Run from the repo root (Playwright: `NODE_PATH=/opt/node-tools/node_modules`):

- `node tests/integrity.cjs`: every campground card complete, clean and linked to official pages (no network).
- `node tests/atlas.cjs`: the Atlas matches the Camping table on every campground and loads every data file.
- `node tests/layout.cjs [screenshot-dir]`: 7 pages on iPhone, iPad and desktop (script errors, sideways scrolling, controls, 44 px targets).

The Camping table has its own tests in `availability/tests/`. Nothing here is loaded by the site.
