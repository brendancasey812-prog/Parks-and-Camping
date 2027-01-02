// Layout check: every page looks right on iPhone, iPad and desktop.
//   NODE_PATH=<dir containing playwright> node tests/layout.cjs [screenshot-dir]
// Serves the repo on a random local port (no network needed) and, for each page at each size, fails on:
//   - a script error, or the page scrolling sideways (content wider than the screen);
//   - a control that should show on that page missing, or one that belongs to another page showing
//     (for example the date picker on the Parks map, the bug fixed 12/28/2026);
//   - a visible button, chip or field smaller than 44 px tall on a touch screen.
// With a screenshot-dir it also saves one picture per page and size, for the daily check to look at.
const http = require("http"), fs = require("fs"), path = require("path");
const { chromium, devices } = require("playwright");
const ROOT = path.join(__dirname, ".."), OUT = process.argv[2] || "";
const MIME = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".woff2": "font/woff2", ".webmanifest": "application/manifest+json" };
const srv = http.createServer((q, r) => { let f = path.join(ROOT, decodeURIComponent(q.url.split("?")[0])); if (f.endsWith(path.sep) || f.endsWith("/")) f = path.join(f, "index.html");
  fs.readFile(f, (e, d) => { if (e) { r.statusCode = 404; return r.end(); } r.setHeader("content-type", MIME[path.extname(f)] || "application/octet-stream"); r.end(d); }); });
const SIZES = [["iPhone", devices["iPhone 14"]], ["iPad", devices["iPad Pro 11"]], ["Desktop", { viewport: { width: 1440, height: 900 } }]];
// [name, path, ready check, selectors that must be visible, selectors that must not be visible]
const PAGES = [
  ["Atlas home", "/atlas/#home", null, [".lede"], ["#datebar", "#bkrow", "#mgr"]],
  ["Atlas map", "/atlas/#map", null, ["#chips", "#rows .row"], ["#datebar", "#bkrow", "#mgr", "#legend"]],
  ["Atlas parks", "/atlas/#parks", null, ["#gchips", "#themes", "#gallery [data-park]"], []],
  ["Atlas camping", "/atlas/#camping", "__campsReady", ["#datebar", "#chips .rowh", "#bkrow .rowh", "#mgr .rowh", "#rows .row"], []],
  ["Atlas passes", "/atlas/#passes", null, [], ["#datebar"]],
  ["Atlas settings", "/atlas/#settings", null, ["#bkSave", "#bkPick", "#setCounts .dr"], ["#datebar", "#bkrow"]],
  ["Home address", "/", "__campsReady", [".lede"], []],   // the home address opens the Atlas
  ["Camping table", "/availability/", null, ["#parksBody tr"], []]
];
(async () => {
  await new Promise(ok => srv.listen(0, ok)); const base = "http://localhost:" + srv.address().port;
  if (OUT) fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch(), fails = []; let n = 0;
  for (const [dn, opt] of SIZES) {
    const ctx = await b.newContext(opt);
    for (const [pn, url, ready, must, mustNot] of PAGES) {
      const p = await ctx.newPage(), errs = []; p.on("pageerror", e => errs.push(e.message));
      await p.goto(base + url); if (ready) await p.waitForFunction(r => window[r], ready, { timeout: 60000 }).catch(() => errs.push("data did not load"));
      await p.waitForTimeout(1200);
      if (dn === "iPhone" && /^Atlas (map|camping)/.test(pn)) await p.evaluate(() => { const s = document.querySelector(".side"); if (s) s.dataset.s = "full"; });
      await p.waitForTimeout(300);
      const r = await p.evaluate(([must, mustNot, touch]) => {
        const vis = e => { if (!e) return false; const st = getComputedStyle(e), rc = e.getBoundingClientRect(); return st.display !== "none" && st.visibility !== "hidden" && rc.width > 0 && rc.height > 0; };   // what is drawn, whatever the hidden attribute says
        const out = { wide: document.documentElement.scrollWidth - innerWidth, missing: [], extra: [], small: [] };
        must.forEach(s => { if (![...document.querySelectorAll(s)].some(vis)) out.missing.push(s); });
        mustNot.forEach(s => { if ([...document.querySelectorAll(s)].some(vis)) out.extra.push(s); });
        if (touch) document.querySelectorAll(".chip,.btn,.setbtn,.datebar input,.datebar select,.sidehide").forEach(e => { if (vis(e) && e.getBoundingClientRect().height < 43.5 && e.getBoundingClientRect().top < innerHeight) out.small.push((e.id ? "#" + e.id : "." + String(e.className).split(" ")[0]) + " " + Math.round(e.getBoundingClientRect().height) + "px"); });
        return out;
      }, [must, mustNot, dn !== "Desktop" && /^Atlas/.test(pn)]);
      const where = dn + " · " + pn;
      if (errs.length) fails.push(where + ": script error: " + errs[0]);
      if (r.wide > 1) fails.push(where + ": page scrolls sideways by " + r.wide + " px");
      r.missing.forEach(s => fails.push(where + ": should show " + s));
      r.extra.forEach(s => fails.push(where + ": should not show " + s));
      if (r.small.length) fails.push(where + ": touch targets under 44 px: " + [...new Set(r.small)].slice(0, 5).join(", "));
      if (OUT) await p.screenshot({ path: path.join(OUT, (dn + "-" + pn).replace(/\W+/g, "-").toLowerCase() + ".png") });
      n++; await p.close();
    }
    await ctx.close();
  }
  await b.close(); srv.close();
  if (fails.length) { console.log("FAIL: " + fails.length + " layout problem(s) in " + n + " page views"); fails.forEach(f => console.log("  - " + f)); process.exit(1); }
  console.log("PASS: " + n + " page views (8 pages x iPhone, iPad, desktop) laid out correctly");
})();
