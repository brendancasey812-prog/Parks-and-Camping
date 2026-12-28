/* Copies the Parks Atlas from the repo into app/www, the folder Capacitor puts inside the iPhone app.
   The web code is not forked: run this (npm run sync) after every change, before building in Xcode.
   - www/index.html opens the Atlas; the Atlas keeps its relative paths (../data, ../tiles...), so the repo layout is kept.
   - The Atlas page gets window.APP_LIVE: data files then load from the live site (always current) and fall back to the
     copy inside the app when the phone is offline. Map tiles (43 MB) ship inside the app, so the map works offline.
   - Nothing personal is copied: only the public site files below. */
const fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, ".."), WWW = path.join(__dirname, "www");
const LIVE = "https://brendancasey812-prog.github.io/Parks-and-Camping/";
const COPY = ["atlas", "availability/engine.js", "availability/stay.js", "availability/data", "data", "vendor", "fonts", "tiles",
  "icon.svg", "icon-180.png", "sw.js"];
const SKIP = new Set(["atlas/tools", "availability/data/readings"]);
fs.rmSync(WWW, { recursive: true, force: true });
let n = 0, bytes = 0;
const copy = (rel) => {
  if (SKIP.has(rel)) return;
  const src = path.join(ROOT, rel), dst = path.join(WWW, rel);
  if (!fs.existsSync(src)) { console.warn("missing", rel); return; }
  const st = fs.statSync(src);
  if (st.isDirectory()) { fs.readdirSync(src).forEach(f => copy(path.join(rel, f))); return; }
  fs.mkdirSync(path.dirname(dst), { recursive: true }); fs.copyFileSync(src, dst); n++; bytes += st.size;
};
COPY.forEach(copy);
// the Atlas page: tell it where the live site is
const atlas = path.join(WWW, "atlas/index.html");
fs.writeFileSync(atlas, fs.readFileSync(atlas, "utf8").replace("<head>", `<head>\n<script>window.APP_LIVE=${JSON.stringify(LIVE)};</script>`));
fs.writeFileSync(path.join(WWW, "index.html"), `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Parks Atlas</title><meta http-equiv="refresh" content="0;url=atlas/index.html"><style>html,body{background:#0b1411}</style></head><body></body></html>\n`);
console.log(`www: ${n} files, ${(bytes / 1048576).toFixed(1)} MB`);
