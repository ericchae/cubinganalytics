/* MEGA Top 100: view the list as of any earlier day. Needs data/hist/ (meta.js, people.js, one file per year). */
(function () {
  'use strict';
  var E = window.EGA, el = E.el, M = window.EGA_HIST_META;
  var bar = document.getElementById('timebar');
  if (!bar || !E.table || !M || !M.first) return;     // no past data: the page just shows the live list

  var note = document.getElementById('hist-note');
  var input = document.getElementById('asof');
  var btn = {
    prev: document.getElementById('day-prev'), next: document.getElementById('day-next'),
    cprev: document.getElementById('chg-prev'), cnext: document.getElementById('chg-next'),
    latest: document.getElementById('to-latest')
  };
  var LIVE = (window.EGA_TOP && window.EGA_TOP.rows) || [];
  var DAY = 864e5, EPOCH = Date.UTC(2000, 0, 1);
  var first = M.first;
  var latest = E.META.data_through || addDays(M.last, 1);      // the live list covers this day
  var cur = latest, token = 0;

  /* ---------- dates (ISO strings, always UTC) ---------- */
  function ms(iso) { var p = iso.split('-').map(Number); return Date.UTC(p[0], p[1] - 1, p[2]); }
  function iso(t) { return new Date(t).toISOString().slice(0, 10); }
  function addDays(s, n) { return iso(ms(s) + n * DAY); }
  function valid(s) { return /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(ms(s)) && iso(ms(s)) === s; }
  function clamp(s) { return s < first ? first : s > latest ? latest : s; }
  function dayIndex(s) { return Math.round((ms(s) - Date.UTC(+s.slice(0, 4), 0, 1)) / DAY); }
  function nice(s) { return E.fmtDate(s, { weekday: 'short', month: 'long' }); }

  /* ---------- loading (year files and the shared name table, on demand) ---------- */
  var loaded = {}, YEARS = {}, PEOPLE = null, decoded = {};
  window.EGA_HIST = function (y, obj) { YEARS[y] = obj; };
  function load(src) {
    if (!loaded[src]) {
      loaded[src] = new Promise(function (ok, fail) {
        var s = document.createElement('script');
        s.src = src; s.onload = ok; s.onerror = function () { delete loaded[src]; fail(new Error('Could not load ' + src)); };
        document.head.appendChild(s);
      });
    }
    return loaded[src];
  }
  function ready(year) {
    var jobs = [];
    if (!window.EGA_HIST_PEOPLE) jobs.push(load('data/hist/people.js'));
    if (!YEARS[year]) jobs.push(load('data/hist/' + year + '.js'));
    return Promise.all(jobs).then(function () { PEOPLE = window.EGA_HIST_PEOPLE; return YEARS[year]; });
  }
  function rowsOf(year, snap) {
    var key = year + ':' + snap;
    if (!decoded[key]) {
      decoded[key] = YEARS[year].s[snap].map(function (a) {
        return { id: PEOPLE.ids[a[0]], n: PEOPLE.n[a[0]], c: PEOPLE.c[a[0]], e: a[1] / 100, lo: a[2] / 100, hi: a[3] / 100,
                 k: a[4], r: a[5] < 0 ? null : a[5], s: a[6] < 0 ? null : a[6], pr: a[7] < 0 ? null : a[7] / 100,
                 r5: a[8] / 100, l: iso(EPOCH + a[9] * DAY), a: !!a[10] };
      });
    }
    return decoded[key];
  }
  function snapAt(Y, s) { var v = Y.d[dayIndex(s)]; return v == null ? -1 : v; }

  /* ---------- run of identical days around a date (a "run" never crosses a year, since the model changes on 1 Jan) ---------- */
  function run(Y, s) {
    var snap = snapAt(Y, s), yr = s.slice(0, 4), a = s, b = s, p;
    while (a > first && (p = addDays(a, -1)).slice(0, 4) === yr && snapAt(Y, p) === snap) a = p;
    while (b < M.last && (p = addDays(b, 1)).slice(0, 4) === yr && snapAt(Y, p) === snap) b = p;
    return { start: a, end: b, snap: snap };
  }

  /* ---------- banner ---------- */
  function setNote(parts, cls) {
    note.textContent = '';
    note.className = 'hist-note' + (cls ? ' ' + cls : '');
    parts.forEach(function (p) { if (p) note.appendChild(p); });
    note.hidden = !parts.length;
  }
  function fmtN(n) { return E.fmtInt(n); }

  function showLive() {
    cur = latest; token++;
    E.table.setRows(LIVE, {});
    setNote([]);
    sync();
  }

  function show(target, silent) {
    target = clamp(target);
    if (target >= latest) { showLive(); if (!silent) setHash(); return Promise.resolve(); }
    var my = ++token, year = +target.slice(0, 4);
    input.value = target;
    note.hidden = false; note.className = 'hist-note'; note.textContent = 'Loading ' + nice(target) + '…';
    return ready(year).then(function (Y) {
      if (my !== token) return;
      cur = target;
      var snap = snapAt(Y, target);
      if (snap < 0) {
        E.table.setRows([], { lead: 'No ranking is available for this date.' });
        setNote([el('p', null, el('strong', null, 'No ranking for ' + nice(target) + '. '), 'There was not enough earlier data to train a model that far back. Try a later date.')], 'warn');
      } else {
        var i = dayIndex(target), tier = Y.t[i], na = Y.na[i];
        E.table.setRows(rowsOf(year, snap), {
          csvTag: target,
          lead: 'The 100 fastest 3x3 cubers by MEGA on ' + E.fmtDate(target, { month: 'long' }) + ', out of ' + fmtN(na) + ' cubers active in the 12 months before.'
        });
        var parts = [];
        if (tier > 0) {
          parts.push(el('p', { class: 'hist-warn' }, el('strong', null, (tier === 2 ? 'Very limited data. ' : 'Limited data. ')),
            'Only ' + fmtN(na) + ' active cubers could be ranked on this date, and the model learned from ' + fmtN(Y.tr) + ' earlier results. ' +
            (tier === 2 ? 'Treat these figures as experimental.' : 'Treat these figures as rough, and do not read much into small gaps.')));
        }
        parts.push(el('p', null, el('strong', null, 'Viewing the past: ' + nice(target) + '. '),
          'This is a rebuild, not the current ranking. Each MEGA uses only results from competitions that started on or before this day, from a model trained only on results before ' +
          E.fmtDate(Y.cut, { month: 'long' }) + '. ',
          el('a', { href: '#', onclick: function (ev) { ev.preventDefault(); show(latest); } }, 'Back to the latest ranking')));
        setNote(parts, tier > 0 ? 'has-warn' : '');
      }
      sync(); if (!silent) setHash();
    }).catch(function () {
      if (my !== token) return;
      E.table.setRows([], { lead: 'That day could not be loaded.' });
      setNote([el('p', null, el('strong', null, 'Could not load that date. '), 'Check your connection and try again.')], 'warn');
    });
  }

  function sync() {
    input.value = cur;
    btn.prev.disabled = btn.cprev.disabled = cur <= first;
    btn.next.disabled = btn.cnext.disabled = cur >= latest;
    btn.latest.disabled = cur >= latest;
  }
  function setHash() {
    try {
      var h = cur >= latest ? location.pathname + location.search : '#date=' + cur;
      history.replaceState(null, '', h);
    } catch (e) { /* file:// or sandbox: ignore */ }
  }

  /* ---------- jumping to the next / previous day the list changed ---------- */
  function nextChange() {
    if (cur >= latest) return;
    if (cur >= M.last) return show(latest);
    ready(+cur.slice(0, 4)).then(function (Y) {
      var r = run(Y, cur), n = addDays(r.end, 1);
      show(n > M.last ? latest : n);
    });
  }
  function prevChange() {
    if (cur <= first) return;
    if (cur >= latest) return show(M.last);       // from the live list, go to the newest past day first
    ready(+cur.slice(0, 4)).then(function (Y) {
      var r = run(Y, cur);
      if (r.start < cur) return show(r.start);
      var d = addDays(cur, -1);
      return ready(+d.slice(0, 4)).then(function (Y2) { return show(run(Y2, d).start); });
    });
  }

  /* ---------- wiring ---------- */
  input.min = first; input.max = latest;
  btn.prev.addEventListener('click', function () { show(addDays(cur, -1)); });
  btn.next.addEventListener('click', function () { show(addDays(cur, 1)); });
  btn.cprev.addEventListener('click', prevChange);
  btn.cnext.addEventListener('click', nextChange);
  btn.latest.addEventListener('click', function () { show(latest); });
  input.addEventListener('change', function () { if (valid(input.value)) show(input.value); else input.value = cur; });
  bar.addEventListener('keydown', function (ev) {
    if (ev.target.tagName === 'INPUT') return;
    if (ev.key === 'ArrowLeft') { ev.preventDefault(); show(addDays(cur, -1)); }
    if (ev.key === 'ArrowRight') { ev.preventDefault(); show(addDays(cur, 1)); }
  });
  window.addEventListener('hashchange', fromHash);
  function fromHash() {
    var m = /^#date=(\d{4}-\d{2}-\d{2})$/.exec(location.hash);
    if (m && valid(m[1])) show(m[1], true); else if (cur !== latest) showLive();
  }

  bar.hidden = false;
  sync();
  fromHash();
})();
