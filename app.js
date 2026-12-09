/* Ale in Famiglia — versione statica per GitHub Pages.
   NESSUN database condiviso: i dati vivono (in ordine di priorità)
   1) nel link condiviso (#p=...) che Ale manda ai nonni,
   2) nella memoria di questo dispositivo (localStorage),
   3) nel programma base dei nonni (schedule.js).
   Le modifiche dell'admin NON arrivano da sole ai nonni:
   Ale deve mandare il nuovo link (es. su WhatsApp) dopo ogni cambio.
*/
(function () {
  "use strict";
  var S = window.AleSchedule;
  var LS_KEY = "ale-in-famiglia-v1";
  var DAY_NAMES = ["Lunedì", "Martedì", "Mercoledì", "Giovedì", "Venerdì", "Sabato", "Domenica"];
  var MONTHS = ["gennaio", "febbraio", "marzo", "aprile", "maggio", "giugno", "luglio", "agosto", "settembre", "ottobre", "novembre", "dicembre"];

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function fmtDate(iso) {
    var d = S.parseISO(iso);
    return DAY_NAMES[S.dayOfWeek(iso)] + " " + d.getDate() + " " + MONTHS[d.getMonth()] + " " + d.getFullYear();
  }
  function fmtShort(iso) {
    var d = S.parseISO(iso);
    return d.getDate() + " " + MONTHS[d.getMonth()].slice(0, 3) + ".";
  }

  /* ---------- codifica del link condiviso ---------- */
  function b64encode(str) {
    var bytes = new TextEncoder().encode(str);
    var bin = "";
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  function b64decode(b64) {
    var s = b64.replace(/-/g, "+").replace(/_/g, "/");
    while (s.length % 4) s += "=";
    var bin = atob(s);
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }
  function stateFromHash() {
    var m = (location.hash || "").match(/#p=([A-Za-z0-9\-_]+)/);
    if (!m) return null;
    try {
      var st = JSON.parse(b64decode(m[1]));
      if (st && typeof st === "object" && st.overrides) return st;
    } catch (e) { /* link non valido: si ignora */ }
    return null;
  }
  function stateToHash(state) {
    return "#p=" + b64encode(JSON.stringify(state));
  }
  function familyBaseUrl() {
    var path = location.pathname.replace(/[^\/]*$/, "");
    return location.origin + path + "index.html";
  }

  /* ---------- stato ---------- */
  function emptyState() { return { overrides: {}, updated: null }; }
  function loadState() {
    var fromHash = stateFromHash();
    if (fromHash) {
      try { localStorage.setItem(LS_KEY, JSON.stringify(fromHash)); } catch (e) {}
      return { state: fromHash, source: "link" };
    }
    try {
      var raw = localStorage.getItem(LS_KEY);
      if (raw) return { state: JSON.parse(raw), source: "device" };
    } catch (e) {}
    return { state: emptyState(), source: "base" };
  }
  function saveState(state) {
    state.updated = new Date().toISOString();
    try { localStorage.setItem(LS_KEY, JSON.stringify(state)); } catch (e) {}
  }
  function effectivePlan(state, iso) {
    var base = S.basePlan(iso);
    var ov = state.overrides[iso];
    if (!ov) return base;
    return {
      school: ov.school !== false,
      dest: ov.dest || base.dest,
      pickup: ov.pickup != null ? ov.pickup : base.pickup,
      exit: ov.exit || "",
      notes: ov.notes || "",
      confirmed: !!ov.confirmed,
    };
  }
  function fmtUpdated(isoString) {
    if (!isoString) return "mai";
    var d = new Date(isoString);
    return d.toLocaleDateString("it-IT", { day: "numeric", month: "long" }) +
      " alle " + d.toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit" });
  }

  /* ---------- banner offline / sincronizzazione ---------- */
  function setupBanners(source) {
    var off = $("offline-banner");
    function syncOffline() { if (off) off.style.display = navigator.onLine ? "none" : "block"; }
    window.addEventListener("online", syncOffline);
    window.addEventListener("offline", syncOffline);
    syncOffline();
    var sync = $("sync-banner");
    if (sync && source === "link") {
      sync.innerHTML = "<strong>Programma aggiornato dal link di Ale.</strong>" +
        "Questo programma è stato aperto dal link condiviso e salvato su questo telefono.";
      sync.style.display = "block";
    }
  }

  /* ---------- vista Famiglia ---------- */
  function statusPill(plan) {
    if (!plan.school) return '<span class="pill grey">Nessuna scuola</span>';
    if (plan.confirmed) return '<span class="pill ok">✓ Confermato</span>';
    return '<span class="pill warn">Da confermare</span>';
  }
  function renderToday(state) {
    var el = $("today");
    if (!el) return;
    var iso = S.todayISO();
    var plan = effectivePlan(state, iso);
    var html = '<span class="date-pill">📅 ' + esc(fmtDate(iso)) + "</span>";
    if (!plan.school) {
      html += '<div class="card"><div class="row-card"><div class="medal green">😌</div><div>' +
        '<div class="label">Oggi</div><div class="value">Nessuna scuola</div>' +
        '<div class="meta">Oggi non c\'è scuola: niente uscita, niente pranzo dai nonni.</div></div></div></div>';
    } else {
      html += '<div class="card exit-card"><div class="label">🕐 Esce da scuola alle</div>' +
        (plan.exit
          ? '<div class="exit-time">' + esc(plan.exit) + "</div>"
          : '<div class="exit-time empty">Orario<br>da definire</div>') +
        "</div>";
      html += '<div class="card"><div class="row-card"><div class="medal blue">🚗</div><div>' +
        '<div class="label">Chi viene a prenderlo</div>' +
        '<div class="value' + (plan.pickup ? "" : " empty") + '">' + esc(plan.pickup || "Da definire") + "</div></div></div></div>";
      html += '<div class="card"><div class="row-card"><div class="medal green">🍝</div><div>' +
        '<div class="label">Dove va a pranzo</div>' +
        '<div class="value">' + esc(plan.dest) + "</div></div></div></div>";
      if (plan.notes) {
        html += '<div class="card notes-card"><div class="row-card"><div class="medal">📝</div><div>' +
          '<div class="label">Note</div><div class="value">' + esc(plan.notes) + "</div></div></div></div>";
      }
    }
    html += '<div class="card"><div class="status">' + statusPill(plan) +
      '<span class="meta">Ultimo aggiornamento: ' + esc(fmtUpdated(state.updated)) + "</span></div></div>";
    el.innerHTML = html;
  }
  function renderWeek(state) {
    var el = $("week");
    if (!el) return;
    var monday = S.mondayISO(S.todayISO());
    var days = S.weekDates(monday);
    var today = S.todayISO();
    var html = "";
    days.forEach(function (iso) {
      var plan = effectivePlan(state, iso);
      var cls = iso === today ? "day-row today" : "day-row";
      var info;
      if (!plan.school) {
        info = '<div class="dest">Nessuna scuola</div><div class="pick">Weekend</div>';
      } else {
        info = '<div class="dest">' + esc(plan.dest) + "</div>" +
          '<div class="pick">' + (plan.pickup ? "🚗 " + esc(plan.pickup) : "Chi lo prende: da definire") +
          (plan.confirmed ? ' · <span class="pill ok" style="font-size:13px;padding:2px 10px">✓</span>'
                           : ' · <span class="pill warn" style="font-size:13px;padding:2px 10px">da confermare</span>') +
          "</div>";
      }
      html += '<div class="' + cls + '"><div class="day-name">' + DAY_NAMES[S.dayOfWeek(iso)] +
        "<small>" + esc(fmtShort(iso)) + "</small></div>" +
        '<div class="day-info">' + info + "</div>" +
        '<div class="day-exit">' + esc(plan.exit || "—") + "</div></div>";
    });
    html += '<div class="card"><div class="status">' +
      '<span class="meta">Ultimo aggiornamento: ' + esc(fmtUpdated(state.updated)) + "</span></div></div>";
    el.innerHTML = html;
  }
  function initFamily() {
    var loaded = loadState();
    var state = loaded.state;
    setupBanners(loaded.source);
    var tab = "today";
    var btnToday = $("tab-today"), btnWeek = $("tab-week");
    function show(which) {
      tab = which;
      $("today").style.display = which === "today" ? "block" : "none";
      $("week").style.display = which === "week" ? "block" : "none";
      btnToday.classList.toggle("active", which === "today");
      btnWeek.classList.toggle("active", which === "week");
    }
    btnToday.addEventListener("click", function () { show("today"); });
    btnWeek.addEventListener("click", function () { show("week"); });
    renderToday(state);
    renderWeek(state);
    show(tab);
  }

  /* ---------- vista Admin ---------- */
  function toast(msg) {
    var t = $("toast");
    if (!t) return;
    t.textContent = msg;
    t.style.display = "block";
    setTimeout(function () { t.style.display = "none"; }, 2500);
  }
  function initAdmin() {
    var loaded = loadState();
    var state = loaded.state;
    setupBanners(loaded.source);
    var monday = S.mondayISO(S.todayISO());

    function render() {
      $("week-title").textContent = "Settimana dal " + fmtShort(monday);
      var days = S.weekDates(monday);
      var html = "";
      days.forEach(function (iso) {
        var plan = effectivePlan(state, iso);
        var dow = DAY_NAMES[S.dayOfWeek(iso)];
        html += '<div class="day-edit" data-date="' + iso + '"><h3>' + dow + '</h3>' +
          '<div class="date-line">' + esc(fmtDate(iso)) + "</div>";
        if (!plan.school) {
          html += '<label class="confirm-row"><input type="checkbox" data-f="school" ' +
            (state.overrides[iso] && state.overrides[iso].school ? "checked" : "") +
            "> C'è scuola anche oggi (giorno speciale)</label>";
        } else {
          html += '<div class="opt-label">Dove va</div><div class="opts">' +
            S.DESTINATIONS.map(function (d) {
              return '<button type="button" class="opt' + (plan.dest === d ? " sel" : "") +
                '" data-f="dest" data-v="' + esc(d) + '">' + esc(d.replace("Casa di ", "").replace("Casa ", "")) + "</button>";
            }).join("") + "</div>";
          html += '<div class="opt-label">Chi lo viene a prendere</div><div class="opts">' +
            S.PICKUPS.map(function (p) {
              return '<button type="button" class="opt green' + (plan.pickup === p ? " sel" : "") +
                '" data-f="pickup" data-v="' + esc(p) + '">' + esc(p) + "</button>";
            }).join("") + "</div>";
          html += '<div class="field-row"><div><label>Uscita da scuola</label>' +
            '<input type="time" data-f="exit" value="' + esc(plan.exit || "") + '"></div></div>';
          html += '<div class="field-row"><div style="flex:1"><label>Note / impegni</label>' +
            '<input type="text" class="notes" data-f="notes" placeholder="Es. compiti, allenamento…" value="' + esc(plan.notes || "") + '"></div></div>';
          html += '<label class="confirm-row"><input type="checkbox" data-f="confirmed" ' +
            (plan.confirmed ? "checked" : "") + "> Programma confermato</label>";
        }
        html += "</div>";
      });
      $("days").innerHTML = html;
      $("updated-line").textContent = "Ultimo aggiornamento: " + fmtUpdated(state.updated);
    }

    function getOverride(iso) {
      if (!state.overrides[iso]) state.overrides[iso] = {};
      return state.overrides[iso];
    }
    function touch(iso, field, value) {
      var ov = getOverride(iso);
      ov[field] = value;
      // Se la destinazione diventa Francino, il ritiro è sempre Nonno Gionni
      // (l'admin può cambiarlo dopo, per quel giorno).
      if (field === "dest" && value === S.DEST.FRANCINO) ov.pickup = "Nonno Gionni";
      saveState(state);
      render();
    }

    $("days").addEventListener("click", function (e) {
      var btn = e.target.closest("[data-f]");
      if (!btn || btn.tagName !== "BUTTON") return;
      var card = e.target.closest(".day-edit");
      touch(card.getAttribute("data-date"), btn.getAttribute("data-f"), btn.getAttribute("data-v"));
    });
    $("days").addEventListener("change", function (e) {
      var input = e.target.closest("[data-f]");
      if (!input) return;
      var card = e.target.closest(".day-edit");
      var iso = card.getAttribute("data-date");
      var f = input.getAttribute("data-f");
      if (input.type === "checkbox") {
        if (f === "school") {
          var ov = getOverride(iso);
          ov.school = input.checked;
          if (input.checked) { ov.dest = S.DEST.GIONNI; ov.pickup = ""; }
          saveState(state); render();
        } else {
          touch(iso, f, input.checked);
        }
      } else {
        touch(iso, f, input.value);
      }
    });

    $("prev-week").addEventListener("click", function () { monday = S.addDaysISO(monday, -7); render(); });
    $("next-week").addEventListener("click", function () { monday = S.addDaysISO(monday, 7); render(); });
    $("this-week").addEventListener("click", function () { monday = S.mondayISO(S.todayISO()); render(); });

    $("copy-prev").addEventListener("click", function () {
      S.weekDates(monday).forEach(function (iso, i) {
        var prevIso = S.addDaysISO(iso, -7);
        var prev = effectivePlan(state, prevIso);
        if (!prev.school) return;
        state.overrides[iso] = {
          school: true, dest: prev.dest, pickup: prev.pickup,
          exit: prev.exit, notes: prev.notes, confirmed: false,
        };
      });
      saveState(state); render();
      toast("Settimana scorsa copiata (da confermare).");
    });
    $("confirm-week").addEventListener("click", function () {
      S.weekDates(monday).forEach(function (iso) {
        var plan = effectivePlan(state, iso);
        if (!plan.school) return;
        getOverride(iso).confirmed = true;
      });
      saveState(state); render();
      toast("Tutta la settimana confermata.");
    });
    $("apply-exit").addEventListener("click", function () {
      var first = null;
      S.weekDates(monday).forEach(function (iso) {
        if (first === null && effectivePlan(state, iso).exit) first = effectivePlan(state, iso).exit;
      });
      if (!first) { toast("Imposta prima un orario di uscita in un giorno."); return; }
      S.weekDates(monday).forEach(function (iso) {
        if (effectivePlan(state, iso).school) getOverride(iso).exit = first;
      });
      saveState(state); render();
      toast("Orario " + first + " applicato a tutta la settimana.");
    });
    $("share-link").addEventListener("click", function () {
      var url = familyBaseUrl() + stateToHash(state);
      var box = $("share-box");
      box.innerHTML = "Manda questo link ai nonni (es. su WhatsApp):<br><code>" + esc(url) + "</code>";
      box.style.display = "block";
      var done = function () { toast("Link copiato: mandalo ai nonni."); };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(done, function () { toast("Link pronto qui sotto: copialo a mano."); });
      } else { toast("Link pronto qui sotto: copialo a mano."); }
    });
    $("copy-text").addEventListener("click", function () {
      var lines = ["ALE IN FAMIGLIA — settimana dal " + fmtShort(monday)];
      S.weekDates(monday).forEach(function (iso) {
        var plan = effectivePlan(state, iso);
        if (!plan.school) { lines.push(DAY_NAMES[S.dayOfWeek(iso)] + ": nessuna scuola"); return; }
        lines.push(DAY_NAMES[S.dayOfWeek(iso)] + ": esce alle " + (plan.exit || "?") +
          ", lo prende " + (plan.pickup || "?") + ", va " + plan.dest +
          (plan.notes ? " (" + plan.notes + ")" : "") +
          (plan.confirmed ? " ✓" : " (da confermare)"));
      });
      var text = lines.join("\n");
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () { toast("Programma copiato come testo."); });
      } else { toast("Copia non riuscita dal browser."); }
    });
    $("reset-week").addEventListener("click", function () {
      if (!window.confirm("Tornare al programma base dei nonni per questa settimana? Le modifiche di questa settimana saranno cancellate.")) return;
      S.weekDates(monday).forEach(function (iso) { delete state.overrides[iso]; });
      saveState(state); render();
      toast("Settimana riportata al programma base.");
    });

    render();
  }

  function registerSW() {
    if ("serviceWorker" in navigator) {
      window.addEventListener("load", function () {
        navigator.serviceWorker.register("sw.js").catch(function () { /* offline opzionale */ });
      });
    }
  }

  document.addEventListener("DOMContentLoaded", function () {
    registerSW();
    if (document.body.dataset.view === "family") initFamily();
    if (document.body.dataset.view === "admin") initAdmin();
  });
})();
