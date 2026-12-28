/* Flags for a stay (arrival date + nights), shared by the Camping table (availability/app.js) and the Atlas
   (atlas/atlas.js) so both always give the same answer.
   flag(s, arrive, nights) -> "open" | "nyr" | "fcfs" | "closed" | "info"
     open   Available: open for reservations on every night of the stay (sites may already be taken)
     nyr    Not released yet: the last night is past what can be booked today
     fcfs   Walk-in: first come, first served
     closed Closed, or not open for reservations on those nights
     info   No info: no live calendar and no confirmed booking rule
   opensAt(s, arrive, nights) -> Date when the whole stay can be booked (its last night is released), or null when the
     booking rule is not confirmed. Uses window.BOOKABLE (the live calendars, read each morning) and window.Engine. */
(function () {
  const E = window.Engine;
  const addISO = (iso, d) => new Date(Date.parse(iso + "T12:00:00Z") + d * 864e5).toISOString().slice(0, 10);
  const rgOf = s => String(s.rg || (window.RECGOV_MATCH || {})[s.id] || (/^rg-\d+$/.test(s.id) ? s.id : "")).replace(/^rg-/, "");
  const ROLL = ["rolling", "days", "monthly"];
  const ruleOk = s => s.rule && ROLL.includes(s.rule.kind) && !(!/^sys-/.test(s.id) && (s.check || []).includes("rule"));
  function flag(s, arrive, nights) {
    const B = (window.BOOKABLE || {})[rgOf(s)], last = addISO(arrive, Math.max(1, nights) - 1);
    if (s.system === "fcfs" || (B && B.st === "fcfs")) return "fcfs";
    if (s.status === "closed") return "closed";
    if (B && B.t) {   // live calendar: released through B.t, open for reservations on the runs in B.o
      if (last > B.t) return "nyr";
      return Array.isArray(B.o) && B.o.some(([f, t]) => f <= arrive && t >= last) ? "open" : "closed";
    }
    if (B && B.st === "nyr") return "nyr";
    if (B && B.st === "closed") return "closed";
    if (!ruleOk(s)) return "info";   // first-come, lottery, or a rule not confirmed from an official page
    const thru = E.bookableThrough(s.rule, new Date());
    if (!thru || last > String(thru).slice(0, 10)) return "nyr";
    const m = +arrive.slice(5, 7);
    return Array.isArray(s.open) && s.open.length && !s.open.includes(m) ? "closed" : "open";
  }
  function opensAt(s, arrive, nights) {
    if (!ruleOk(s)) return null;
    const r = E.releaseFor(s.rule, addISO(arrive, Math.max(1, nights) - 1));
    return r && r.at ? r.at : null;
  }
  const LABEL = { open: "Available", nyr: "Not released yet", fcfs: "Walk-in", closed: "Closed", info: "No info" };
  window.StayFlag = { flag, opensAt, LABEL, addISO };
})();
