/* Nearest town for every campground that has none (or only a park name such as "Yosemite National Park").
   Writes availability/data/towns.js, loaded by the Camping table and the Atlas after the other camping data.
   Towns: every incorporated city in California and Oregon ("City of X" / "Town of X" in USGS GNIS), plus the towns
   Recreation.gov and California State Parks already name for campgrounds, located from GNIS "Populated Place" records.
   Each campground gets the closest of these to its map location (within 90 km); a campground's own town is never replaced.
   Usage (repo root):
     curl -sf -o <tmp>/gnis.zip https://prd-tnm.s3.amazonaws.com/StagedProducts/GeographicNames/DomesticNames/DomesticNames_National_Text.zip
     (cd <tmp> && unzip -o -q gnis.zip)
     node availability/tools/build_towns.cjs <tmp>/Text/DomesticNames_National.txt [YYYY-MM-DD] */
const fs = require("fs"), path = require("path"), readline = require("readline");
const ROOT = path.join(__dirname, "..", ".."), OUT = path.join(ROOT, "availability/data/towns.js");
const GNIS = process.argv[2], DAY = process.argv[3] || new Date().toLocaleDateString("en-CA", { timeZone: "America/Los_Angeles" });
global.window = globalThis;
["data/details.js", "availability/data/sites.js", "availability/data/roster.js", "availability/data/seasons.js", "availability/data/campgrounds.js",
 "availability/data/federal.js", "availability/data/oregon.js", "availability/data/camp-geo.js"].forEach(f => require(path.join(ROOT, f)));
const GENERIC = /national (park|forest|monument|recreation area|preserve|seashore)s?$|state (park|beach|recreation area)$/i;
const norm = s => String(s || "").toLowerCase().replace(/[^a-z]/g, "");
(async () => {
  const S = window.SITES, G = window.CAMP_GEO || {};
  // towns the agencies name for campgrounds (used for 2+ campgrounds, so a lodge or campground name is not taken for a town),
  // plus park communities with year-round residents and services
  const known = new Set(["yosemitevillage", "wawona", "furnacecreek", "stovepipewells"]), seen = {};
  S.forEach(s => { if (s.city && !GENERIC.test(s.city)) seen[norm(s.city)] = (seen[norm(s.city)] || 0) + 1; });
  const camps = new Set(S.map(s => norm(s.name)));
  Object.entries(seen).forEach(([k, n]) => { if (n >= 2 && !camps.has(k)) known.add(k); });
  (window.CA_PARKS || []).forEach(r => { if (r[2]) known.add(norm(r[2])); });
  const towns = [];
  const rl = readline.createInterface({ input: fs.createReadStream(GNIS) });
  for await (const line of rl) {
    const f = line.split("|"); if (f[3] !== "California" && f[3] !== "Oregon") continue;
    const lat = +f[15], lng = +f[16]; if (!lat || !lng) continue;
    const m = /^(?:City|Town) of (.+)$/.exec(f[1]);
    if (f[2] === "Civil" && m) towns.push({ n: m[1], lat, lng, st: f[3] });
    else if (f[2] === "Populated Place" && known.has(norm(f[1]))) towns.push({ n: f[1], lat, lng, st: f[3] });
  }
  const km = (a, b, c, d) => Math.hypot(a - c, (b - d) * Math.cos(a * Math.PI / 180)) * 111;
  const out = {}; let none = [];
  for (const s of S) {
    if (/^sys-/.test(s.id) || (s.city && !GENERIC.test(s.city))) continue;
    if (/channel islands/i.test(s.park)) { out[s.id] = "Ventura"; continue; }   // island camps: the boats leave from Ventura Harbor (NPS, Island Packers)
    { const g0 = G[s.id];   // park communities the NPS names, where the nearest town by air is over a mountain range
      if (g0 && /yosemite/i.test(s.park) && g0[0] > 37.71 && g0[0] < 37.76 && g0[1] > -119.68 && g0[1] < -119.53) { out[s.id] = "Yosemite Valley"; continue; }
      if (g0 && /sequoia/i.test(s.park) && g0[0] < 36.66) { out[s.id] = "Three Rivers"; continue; } }
    const g = G[s.id]; if (!g) continue;
    let best = null, bd = 90;
    for (const t of towns) { const d = km(g[0], g[1], t.lat, t.lng); if (d < bd) { bd = d; best = t; } }
    if (best) out[s.id] = best.n; else none.push(s.id);
  }
  const js = `/* Nearest town (built ${DAY} by availability/tools/build_towns.cjs from USGS GNIS: incorporated cities in California and
   Oregon, plus towns Recreation.gov and California State Parks name for campgrounds). Fills only campgrounds with no town
   of their own, or only a park name. Loaded after the other camping data by the Camping table and the Atlas. */
window.TOWNS = ${JSON.stringify(out).replace(/,"/g, ',\n"')};
(function () { const T = window.TOWNS; (window.SITES || []).forEach(s => { if (T[s.id] && (!s.city || /national (park|forest|monument|recreation area|preserve|seashore)s?$|state (park|beach|recreation area)$/i.test(s.city))) s.city = T[s.id]; }); })();
`;
  fs.writeFileSync(OUT, js);
  console.log(`towns: ${towns.length} towns; filled ${Object.keys(out).length} campgrounds` + (none.length ? `; ${none.length} with no town within 90 km: ` + none.join(", ") : ""));
})();
