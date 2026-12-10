/* MEGA Top 100 page. Data: window.EGA_TOP.rows (the best 100 overall plus the best 100 active, merged). */
(function () {
  'use strict';
  var E = window.EGA, el = E.el;
  var META = E.META;
  var ALL = (window.EGA_TOP && window.EGA_TOP.rows) || [];
  var TOP_N = META.top_n || 100;
  var table = document.getElementById('tbl');
  var qInput = document.getElementById('q');
  var activeBox = document.getElementById('active-only');
  var countEl = document.getElementById('count');

  var days = META.active_days || 365;
  document.getElementById('active-label').textContent = 'Only cubers active in the last ' + (days === 365 ? '12 months' : days + ' days');
  if (META.n_active != null) {
    document.getElementById('lead-text').textContent = 'The ' + TOP_N + ' fastest 3x3 cubers by machine estimated global average, out of ' + E.fmtInt(META.n_cubers) + ' ranked cubers (' + E.fmtInt(META.n_active) + ' active).';
  }

  var COLS = [
    { key: 'rank', label: '#', cls: 'c-rank', title: 'Rank by MEGA' },
    { key: 'n', label: 'Cuber', cls: 'c-name left', type: 'text' },
    { key: 'e', label: 'MEGA', num: true },
    { key: 'lo', label: '95% low', num: true },
    { key: 'hi', label: '95% high', num: true },
        { key: 'k', label: 'Comps', title: 'Competitions attended (3x3)', num: true, desc: true },
    { key: 'r', cls: 'h-sm', label: 'Rounds', title: 'Rounds taken part in (3x3)', num: true, desc: true },
    { key: 's', cls: 'h-sm', label: 'Solves', title: 'Solves attempted (3x3)', num: true, desc: true },
    { key: 'pr', cls: 'h-md', label: 'Best average', num: true },
    { key: 'r5', cls: 'h-md', label: 'Last 5 comps', num: true },
    { key: 'l', cls: 'h-md', label: 'Last competed', type: 'date', desc: true }
  ];
  var state = { key: 'e', dir: 1 };
  var csvTag = '';
  var leadEl = document.getElementById('lead-text');
  var liveLead = leadEl.textContent;

  function visibleRows() {
    var list = ALL.filter(function (r) { return !activeBox.checked || r.a; });
    list.sort(function (a, b) { return a.e - b.e || a.id.localeCompare(b.id); });
    list = list.slice(0, TOP_N).map(function (r, i) { return Object.assign({}, r, { rank: i + 1 }); });
    var q = qInput.value.trim().toLowerCase();
    if (q) list = list.filter(function (r) { return r.n.toLowerCase().indexOf(q) >= 0 || r.id.toLowerCase().indexOf(q) >= 0; });
    var key = state.key, dir = state.dir;
    var col = COLS.filter(function (c) { return c.key === key; })[0] || {};
    var reversed = dir !== (col.desc ? -1 : 1);
    list.sort(function (a, b) {
      var x = a[key], y = b[key], d = 0;
      if (x == null && y == null) d = 0;
      else if (x == null) return 1;
      else if (y == null) return -1;
      else if (typeof x === 'string') d = x.localeCompare(y) * dir;
      else d = (x - y) * dir;
      if (d !== 0) return d;
      return reversed ? b.rank - a.rank : a.rank - b.rank;   // ties follow the direction too
    });
    return list;
  }

  function render() {
    var rows = visibleRows();
    var lo = Infinity, hi = -Infinity;
    rows.forEach(function (r) { lo = Math.min(lo, r.lo); hi = Math.max(hi, r.hi); });
    var pad = (hi - lo) * 0.04 || 0.1; lo -= pad; hi += pad;

    var ths = COLS.map(function (c) {
      var th = el('th', { scope: 'col', class: c.cls || '', title: c.title });
      if (c.sort === false) { th.textContent = c.label; return th; }
      var active = state.key === c.key;
      if (active) th.setAttribute('aria-sort', state.dir === 1 ? 'ascending' : 'descending');
      th.appendChild(el('button', { type: 'button', class: 'sort', onclick: function () {
        if (state.key === c.key) state.dir = -state.dir; else { state.key = c.key; state.dir = c.desc ? -1 : 1; }
        render();
      } }, c.label));
      return th;
    });

    var tbody = el('tbody');
    rows.forEach(function (r) {
      var stale = !r.a;
      var country = E.countryName(r.c);
      tbody.appendChild(el('tr', null,
        el('td', { class: 'c-rank' }, String(r.rank)),
        el('td', { class: 'c-name name' },
          el('a', { href: 'https://www.worldcubeassociation.org/persons/' + encodeURIComponent(r.id), target: '_blank', rel: 'noopener' }, r.n),
          el('div', { class: 'sub' }, country ? el('span', null, country) : null,
            el('a', { class: 'idlink', href: 'check.html#id=' + encodeURIComponent(r.id), title: 'See the full MEGA result for ' + r.id }, r.id))),
        el('td', { class: 'ega' }, E.fmtSec(r.e)),
        el('td', null, E.fmtSec(r.lo)),
        el('td', null, E.fmtSec(r.hi)),
        el('td', null, E.fmtInt(r.k)),
        el('td', { class: 'h-sm' }, E.fmtInt(r.r)),
        el('td', { class: 'h-sm' }, E.fmtInt(r.s)),
        el('td', { class: 'h-md' }, E.fmtSec(r.pr)),
        el('td', { class: 'h-md' }, E.fmtSec(r.r5)),
        el('td', { class: 'h-md' + (stale ? ' stale' : '') }, E.fmtDate(r.l))));
    });

    if (!rows.length) {
      tbody.appendChild(el('tr', null, el('td', { colspan: COLS.length, class: 'empty left' }, 'No one in the top ' + TOP_N + ' matches that search.')));
    }
    table.textContent = '';
    table.appendChild(el('thead', null, el('tr', null, ths)));
    table.appendChild(tbody);
    var total = Math.min(TOP_N, ALL.filter(function (r) { return !activeBox.checked || r.a; }).length);
    countEl.textContent = 'Showing ' + rows.length + ' of ' + total;
  }

  function csv() {
    var rows = visibleRows();
    var head = ['Rank', 'WCA ID', 'Name', 'Country', 'MEGA', '95% low', '95% high', 'Competitions', 'Rounds', 'Solves', 'Best average', 'Last 5 comps', 'Last competed'];
    var q = function (v) { v = v == null ? '' : String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    var lines = [head.join(',')].concat(rows.map(function (r) {
      return [r.rank, r.id, r.n, E.countryName(r.c), r.e, r.lo, r.hi, r.k, r.r, r.s, r.pr, r.r5, r.l].map(q).join(',');
    }));
    var blob = new Blob(['﻿' + lines.join('\n') + '\n'], { type: 'text/csv;charset=utf-8' });
    var a = el('a', { href: URL.createObjectURL(blob), download: 'mega-top-' + TOP_N + (csvTag ? '-' + csvTag : '') + '.csv' });
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  }

  qInput.addEventListener('input', render);
  activeBox.addEventListener('change', render);
  document.getElementById('csv').addEventListener('click', csv);
  // Used by the date picker (history.js): swap in another day's rows, or go back to the live list.
  window.EGA.table = {
    setRows: function (rows, opts) {
      opts = opts || {};
      ALL = rows;
      csvTag = opts.csvTag || '';
      leadEl.textContent = opts.lead || liveLead;
      render();
    }
  };
  if (!ALL.length) {
    countEl.textContent = '';
    table.appendChild(el('tbody', null, el('tr', null, el('td', { class: 'empty left' }, 'The ranking data did not load. Check that the data folder is next to this page.'))));
  } else {
    render();
  }
})();
