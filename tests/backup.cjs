/* Atlas Settings: backup and restore (backup.js), the privacy page and the footer.
   NODE_PATH=/opt/node-tools/node_modules node tests/backup.cjs     (starts its own server; about 15 seconds) */
const { chromium } = require("playwright"), http = require("http"), fs = require("fs"), path = require("path"), os = require("os");
const ROOT = path.join(__dirname, "..");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".webp": "image/webp", ".png": "image/png", ".woff2": "font/woff2", ".webmanifest": "application/manifest+json" };
const server = http.createServer((q, r) => {
  let f = path.join(ROOT, decodeURIComponent(q.url.split("?")[0])); if (f.endsWith("/")) f += "index.html";
  fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { "Content-Type": TYPES[path.extname(f)] || "application/octet-stream" }); r.end(b); });
});
let pass = 0, fail = 0;
const check = async (name, fn) => { try { const ok = await fn(); if (ok === false) throw new Error("returned false"); pass++; console.log("PASS | " + name); } catch (e) { fail++; console.log("FAIL | " + name + " | " + e.message); } };

(async () => {
  await new Promise(r => server.listen(0, r));
  const base = "http://localhost:" + server.address().port;
  const b = await chromium.launch(), tmp = fs.mkdtempSync(path.join(os.tmpdir(), "bk-"));
  const ctx = await b.newContext({ acceptDownloads: true, viewport: { width: 1280, height: 900 } }), p = await ctx.newPage();
  const errs = []; p.on("pageerror", e => errs.push(e.message));
  await p.goto(base + "/atlas/#home"); await p.waitForTimeout(600);
  await p.evaluate(() => { localStorage.setItem("checked", JSON.stringify(["YOSE", "ZION"])); localStorage.setItem("favorites", JSON.stringify(["GLAC"]));
    localStorage.setItem("savedCamps", JSON.stringify([{ id: "rg-232447", name: "Upper Pines" }])); localStorage.setItem("myPasses", JSON.stringify({ poppy: { own: true } })); });
  await p.goto(base + "/atlas/#settings"); await p.reload(); await p.waitForSelector("#v-settings.active");
  const counts = () => p.$$eval("#setCounts .dr", r => Object.fromEntries(r.map(x => [x.querySelector("dt").textContent, x.querySelector("dd").textContent])));

  await check("Settings opens from the top-bar gear and shows what is saved here", async () => {
    const c = await counts(); return c["Visited places"] === "2" && c["Saved parks"] === "1" && c["Saved campgrounds"] === "1" && c["Passes held"] === "1" && /None/.test(c["Last backup"]);
  });
  let file;
  await check("Save backup downloads a file with everything saved, and records the date", async () => {
    const [dl] = await Promise.all([p.waitForEvent("download"), p.click("#bkSave")]);
    file = path.join(tmp, dl.suggestedFilename()); await dl.saveAs(file);
    const d = JSON.parse(fs.readFileSync(file, "utf8"));
    return d.app === "parks-and-camping" && d.checked.length === 2 && d.settings.favorites[0] === "GLAC" && d.settings.savedCamps.length === 1 && !/None/.test((await counts())["Last backup"]);
  });
  await check("Restore on an empty browser: shows here-now vs in-the-file, then replaces", async () => {
    await p.evaluate(() => ["checked", "favorites", "savedCamps", "myPasses"].forEach(k => localStorage.removeItem(k))); await p.reload(); await p.waitForSelector("#v-settings.active");
    await p.setInputFiles("#bkFile", file); await p.waitForSelector("[data-backup=yes]");
    const t = await p.textContent("#bkPanel"); if (!/Here now/.test(t) || !/In the file/.test(t)) throw new Error("no comparison");
    await p.click("[data-backup=yes]"); await p.waitForSelector("[data-backup=undo]");
    const c = await counts(); return c["Visited places"] === "2" && c["Saved parks"] === "1";
  });
  await check("Undo puts back what was there before the restore", async () => {
    await p.click("[data-backup=undo]"); await p.waitForTimeout(200);
    return (await counts())["Visited places"] === "0" && await p.evaluate(() => localStorage.getItem("checked") == null);
  });
  await check("Cancel changes nothing", async () => {
    await p.setInputFiles("#bkFile", file); await p.waitForSelector("[data-backup=no]"); await p.click("[data-backup=no]");
    return (await counts())["Visited places"] === "0";
  });
  await check("A damaged or unrelated file is refused and nothing changes", async () => {
    const bad = path.join(tmp, "bad.json"); fs.writeFileSync(bad, JSON.stringify({ app: "parks-and-camping", checked: "oops" }));
    await p.setInputFiles("#bkFile", bad); await p.waitForTimeout(200); const t1 = await p.textContent("#bkPanel");
    const other = path.join(tmp, "other.json"); fs.writeFileSync(other, "{\"hello\":1}");
    await p.setInputFiles("#bkFile", other); await p.waitForTimeout(200); const t2 = await p.textContent("#bkPanel");
    return /Nothing was changed/.test(t1) && /Nothing was changed/.test(t2) && (await counts())["Visited places"] === "0";
  });
  await check("An old classic-site file restores visits and saved parks; lists it lacks stay as they are", async () => {
    await p.evaluate(() => localStorage.setItem("savedCamps", JSON.stringify([{ id: "x" }, { id: "y" }])));
    const old = path.join(tmp, "old.json");
    fs.writeFileSync(old, JSON.stringify({ app: "parks-and-camping", v: 1, savedAt: "2026-06-01T00:00:00Z", checked: ["ACAD"], edits: { a: 1 }, customRows: [], settings: { favorites: ["CA:Hearst San Simeon|State Park"], trips: [{ n: 1 }] } }));
    await p.setInputFiles("#bkFile", old); await p.waitForSelector("[data-backup=yes]"); await p.click("[data-backup=yes]"); await p.waitForTimeout(200);
    const s = await p.evaluate(() => ({ c: JSON.parse(localStorage.getItem("checked")), f: JSON.parse(localStorage.getItem("favorites")), sc: JSON.parse(localStorage.getItem("savedCamps")), t: localStorage.getItem("trips") }));
    return s.c[0] === "ACAD" && s.f[0] === "CA:Hearst San Simeon|State Historical Monument" && s.sc.length === 2 && s.t == null;
  });
  await check("The privacy page opens from Settings and the footer, marked as a draft", async () => {
    const h = await p.getAttribute("#v-settings a[href='privacy.html']", "href"), f = await p.$("footer.foot a[href='privacy.html']");
    await p.goto(base + "/atlas/privacy.html"); const t = await p.textContent("main");
    return h === "privacy.html" && !!f && /Draft for review/.test(t) && /Near me/.test(t) && !/classic/i.test(t);
  });
  await check("No script errors", async () => { if (errs.length) throw new Error(errs.join(" | ")); return true; });
  await b.close(); server.close();
  console.log(pass + "/" + (pass + fail) + " passed"); process.exit(fail ? 1 : 0);
})();
