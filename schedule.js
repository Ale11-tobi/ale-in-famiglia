/* Ale in Famiglia — logica pura del programma base.
   Nessun accesso al DOM: questo file è testabile con Node.
   Regole reali (dai PDF di Alessandro, confermati da lui):
   - lunedì e giovedì: da Nonno Francino
   - martedì e venerdì: da Nonno Gionni e Nonna Gigia
   - mercoledì alterno, con ancora 25 nov 2026 = Gionni e Gigia,
     poi Francino, poi Gionni e Gigia... fino a giugno 2027
   - quando si va da Nonno Francino, a prendere Alessandro è
     sempre Nonno Gionni (regola di default, modificabile in admin)
*/
(function (root) {
  "use strict";

  var DEST = {
    FRANCINO: "Casa di Nonno Francino",
    GIONNI: "Casa di Nonno Gionni e Nonna Gigia",
    CASA: "Casa mia",
  };
  var DESTINATIONS = [DEST.FRANCINO, DEST.GIONNI, DEST.CASA];
  var PICKUPS = ["Mamma", "Papà", "Nonno Gionni", "Amico"];
  var ANCHOR_WED = "2026-11-25"; // mercoledì da Gionni e Gigia

  function pad(n) {
    return (n < 10 ? "0" : "") + n;
  }
  function parseISO(s) {
    var p = String(s).split("-");
    return new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
  }
  function toISO(d) {
    return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  }
  function todayISO() {
    return toISO(new Date());
  }
  function addDaysISO(iso, n) {
    var d = parseISO(iso);
    d.setDate(d.getDate() + n);
    return toISO(d);
  }
  function dayOfWeek(iso) {
    // 0 = lunedì ... 6 = domenica
    return (parseISO(iso).getDay() + 6) % 7;
  }
  function mondayISO(iso) {
    return addDaysISO(iso, -dayOfWeek(iso));
  }
  function weekDates(monday) {
    var out = [];
    for (var i = 0; i < 7; i++) out.push(addDaysISO(monday, i));
    return out;
  }

  function wednesdayDestination(iso) {
    var anchor = parseISO(ANCHOR_WED);
    var d = parseISO(iso);
    var weeks = Math.round((d.getTime() - anchor.getTime()) / (7 * 86400000));
    return weeks % 2 === 0 ? DEST.GIONNI : DEST.FRANCINO;
  }

  function baseDestination(iso) {
    var dow = dayOfWeek(iso);
    if (dow === 0 || dow === 3) return DEST.FRANCINO; // lun, gio
    if (dow === 1 || dow === 4) return DEST.GIONNI; // mar, ven
    if (dow === 2) return wednesdayDestination(iso); // mer alterno
    return null; // sabato e domenica: nessuna scuola
  }

  function basePlan(iso) {
    var dest = baseDestination(iso);
    if (!dest) {
      return { school: false, dest: "", pickup: "", exit: "", notes: "", confirmed: false };
    }
    return {
      school: true,
      dest: dest,
      pickup: dest === DEST.FRANCINO ? "Nonno Gionni" : "",
      exit: "",
      notes: "",
      confirmed: false,
    };
  }

  var api = {
    DEST: DEST,
    DESTINATIONS: DESTINATIONS,
    PICKUPS: PICKUPS,
    ANCHOR_WED: ANCHOR_WED,
    parseISO: parseISO,
    toISO: toISO,
    todayISO: todayISO,
    addDaysISO: addDaysISO,
    dayOfWeek: dayOfWeek,
    mondayISO: mondayISO,
    weekDates: weekDates,
    wednesdayDestination: wednesdayDestination,
    baseDestination: baseDestination,
    basePlan: basePlan,
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else {
    root.AleSchedule = api;
  }
})(typeof window !== "undefined" ? window : globalThis);
