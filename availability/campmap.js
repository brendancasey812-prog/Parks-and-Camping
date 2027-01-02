/* Camping map: the rows the Camping table shows (same search and filters), on a USGS topo map that names lakes, peaks, parks and their boundaries.
   Leaflet and data/camp-geo.js load only when the map is first opened. */
(function () {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const COL = { Yes: "#16a34a", No: "#dc2626" }, colOf = b => COL[b] || "#6b7280";   // Yes, No, No info (grey)
  const SHOW = () => $$("#parksTable thead th[data-k]").map(th => th.innerText.replace(/[▾\s]+$/, "").trim()).filter(l => !/^(Park|Campground|Completed)$/.test(l));   // the table's columns, in its order
  let map = null, layer = null, lastBounds = null, on = false, fitted = false, pending = false;
  const load = src => new Promise((ok, no) => { const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
  async function ensure() {
    if (map) return true;
    try {
      if (!window.L) { const css = document.createElement("link"); css.rel = "stylesheet"; css.href = "../vendor/leaflet.css"; document.head.appendChild(css); await load("../vendor/leaflet.js"); }
      if (!window.CAMP_GEO) await load("data/camp-geo.js"); if (window.CAMP_GEO_EXTRA) Object.assign(window.CAMP_GEO, window.CAMP_GEO_EXTRA);
    } catch (e) { $("#campMap").textContent = "The map could not load. Check your connection and try again."; return false; }
    if (map) return true;
    map = L.map("campMap", { preferCanvas: true, renderer: L.canvas({ tolerance: matchMedia("(pointer:coarse)").matches ? 16 : 6 }), zoomControl: true }).setView([38.5, -120.5], 6);
    const topo = L.tileLayer("https://basemap.nationalmap.gov/arcgis/rest/services/USGSTopo/MapServer/tile/{z}/{y}/{x}", { maxZoom: 16, attribution: "USGS The National Map" }).addTo(map);
    const img = L.tileLayer("https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryTopo/MapServer/tile/{z}/{y}/{x}", { maxZoom: 16, attribution: "USGS The National Map" });
    L.control.layers({ "Topo (lakes, peaks, parks, boundaries)": topo, "Satellite with names": img }, null, { collapsed: true }).addTo(map);
    layer = L.layerGroup().addTo(map);
    // small button: back to the whole map of the campgrounds shown
    const Home = L.Control.extend({ onAdd() { const d = L.DomUtil.create("div", "leaflet-bar mapreset"); L.DomEvent.disableClickPropagation(d);
      d.innerHTML = '<a href="#" role="button" aria-label="Back to the full map" title="Back to the full map"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4h4" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></a>';
      d.querySelector("a").onclick = e => { e.preventDefault(); map.closePopup(); if (lastBounds && lastBounds.length) map.fitBounds(lastBounds, { padding: [24, 24], maxZoom: 12 }); else map.setView([38.5, -120.5], 6); };
      return d; } });
    new Home({ position: "topleft" }).addTo(map);
    return true;
  }
  function info(tr) {
    const cell = l => { const c = tr.querySelector('[data-l="' + l + '"]'); return c ? c.textContent.replace(/\s+/g, " ").trim() : ""; };
    const a = tr.querySelector("a.cg"), g = window.CAMP_GEO[tr.dataset.id];
    $("#campMapInfo").innerHTML = '<button type="button" class="x" aria-label="Close">×</button><h3>' + esc(a ? a.textContent : cell("Campground")) + '</h3><div class="park">' + esc(cell("Park")) + (cell("Type") ? " · " + esc(cell("Type")) : "") + "</div>" +
      "<dl>" + (window.CampDone ? '<dt>Completed</dt><dd><label class="donebox"><input type="checkbox" data-done="' + esc(tr.dataset.id) + '"' + (CampDone.has(tr.dataset.id) ? " checked" : "") + ' aria-label="Completed"><span>' + (CampDone.has(tr.dataset.id) ? "Yes" : "No") + "</span></label></dd>" : "") +
      SHOW().map(l => { const v = cell(l); return "<dt>" + esc(l) + "</dt><dd>" + esc(v || "Not found") + "</dd>"; }).join("") + "</dl>" +
      (g && g[2] === "p" ? '<p class="sub">Shown at the park\'s location from its official page; the campground itself may be elsewhere in the park.</p>' : "") +
      (a ? '<a class="btn sm go" href="' + esc(a.getAttribute("href")) + '">Open campground details</a>' : "");
    $("#campMapInfo").hidden = false;
  }
  function draw() {
    pending = false; if (!map || !on) return; layer.clearLayers();
    const trs = $$("#parksBody tr[data-id]"), b = []; let n = 0;
    trs.forEach(tr => {
      const g = window.CAMP_GEO[tr.dataset.id]; if (!g) return; n++;
      const bk = (tr.querySelector('[data-l="Bookable"]') || {}).textContent || "", yn = (bk.trim().match(/^(Yes|No info|No)/) || [])[1];
      const dn = window.CampDone && CampDone.has(tr.dataset.id);
      const m = L.circleMarker([g[0], g[1]], g[2] === "p" ? { radius: 6, color: dn ? "#111827" : colOf(yn), weight: dn ? 3 : 2, dashArray: "3 2", fillColor: colOf(yn), fillOpacity: .35 } : { radius: dn ? 7 : 6, color: dn ? "#111827" : "#fff", weight: dn ? 3 : 1.5, fillColor: colOf(yn), fillOpacity: .95 });
      m.bindTooltip(esc((tr.querySelector("a.cg") || {}).textContent || ""), { direction: "top", offset: [0, -6] });
      m.on("click", () => info(tr)); m.addTo(layer); b.push([g[0], g[1]]);
    });
    $("#campMapN").textContent = n + " of " + trs.length + " on the map";
    lastBounds = b;
    if (b.length && !fitted) { map.fitBounds(b, { padding: [24, 24], maxZoom: 12, animate: false }); fitted = true; }
  }
  async function setOn(v) {
    on = v; document.body.classList.toggle("cmap-on", v); const btn = $("#mapBtn"); btn.setAttribute("aria-pressed", String(v)); btn.querySelector(".pin-t").textContent = v ? "Table" : "Map"; btn.setAttribute("aria-label", v ? "Show the table" : "Show the map");
    $("#campMapWrap").hidden = !v; const tw = $("#parksTable").closest(".tw"); if (tw) tw.hidden = v;
    try { localStorage.setItem("cc-map", v ? "1" : ""); } catch (e) {}
    if (v && await ensure()) { map.invalidateSize(); fitted = false; draw(); }
  }
  $("#mapBtn").addEventListener("click", () => setOn(!on));
  document.addEventListener("campdone", () => { if (on) draw(); });   // redraw the rings, keep the current view
  document.addEventListener("click", e => { if (e.target.closest("#campMapInfo .x")) $("#campMapInfo").hidden = true; });
  new MutationObserver(() => { if (on && !pending) { pending = true; requestAnimationFrame(() => { fitted = false; draw(); }); } }).observe($("#parksBody"), { childList: true });
  window.addEventListener("resize", () => { if (map && on) map.invalidateSize(); });
  try { if (localStorage.getItem("cc-map")) setTimeout(() => setOn(true), 0); } catch (e) {}
  window.CampMap = { setOn };
})();
