/* EGA "Check your EGA" page. Looks up one or more WCA IDs in the per-year data files (data/p/<year>.js). */
(function () {
  'use strict';
  var E = window.EGA, el = E.el, svgEl = E.svgEl, META = E.META;
  var form = document.getElementById('lookup');
  var input = document.getElementById('wca-id');
  var statusEl = document.getElementById('status');
  var out = document.getElementById('results');
  var EPOCH = Date.UTC(2000, 0, 1), DAY = 864e5;
  var lastKey = '';
  var charts = [];

  /* ---------- loading one year's file. Each file calls EGA_SHARD(year, data) when it arrives. ---------- */
  var cache = {}, pending = {};
  window.EGA_SHARD = function (yr, data) {
    cache[yr] = data;
    var rs = pending[yr] || [];
    delete pending[yr];
    rs.forEach(function (r) { r(data); });
  };
  function loadShard(yr) {
    if (cache[yr]) return Promise.resolve(cache[yr]);
    if (META.years && META.years.indexOf(yr) < 0) return Promise.resolve(null);   // no one from that year has an EGA
    return new Promise(function (resolve) {
      var first = !pending[yr];
      (pending[yr] = pending[yr] || []).push(resolve);
      if (!first) return;
      var s = document.createElement('script');
      s.src = 'data/p/' + yr + '.js';
      s.charset = 'utf-8';
      s.onerror = function () { var rs = pending[yr] || []; delete pending[yr]; rs.forEach(function (r) { r(undefined); }); };
      document.head.appendChild(s);
    });
  }

  /* ---------- input ---------- */
  function extractIds(text) {
    var ids = [], re = /(\d{4}[A-Z]{4}\d{2})/g, m, up = String(text).toUpperCase();
    while ((m = re.exec(up)) !== null) if (ids.indexOf(m[1]) < 0) ids.push(m[1]);
    return ids.slice(0, 10);
  }
  function setStatus(messages, isError) {
    statusEl.textContent = '';
    statusEl.className = isError ? 'is-error' : '';
    (Array.isArray(messages) ? messages : [messages]).forEach(function (t) {
      if (t) statusEl.appendChild(el('p', { style: 'margin:0 0 4px' }, t));
    });
  }

  /* ---------- the career chart (log scale) ---------- */
  function niceTicks(vmin, vmax) {
    var cands = [2, 2.5, 3, 3.5, 4, 4.5, 5, 6, 7, 8, 9, 10, 12, 14, 16, 18, 20, 25, 30, 35, 40, 50, 60, 70, 80, 100, 120, 150, 200, 300];
    var t = cands.filter(function (v) { return v >= vmin && v <= vmax; });
    while (t.length > 6) t = t.filter(function (_, i) { return i % 2 === 0; });
    if (t.length < 2) t = [Math.round(vmin * 1.03 * 10) / 10, Math.round(vmax * 0.97 * 10) / 10];
    return t;
  }
  function drawChart(host, r) {
    var W = Math.max(300, Math.round(host.clientWidth || 700));
    var H = W < 520 ? 250 : 300;
    var M = { l: 40, r: 14, t: 16, b: 30 };
    var pts = r.h.map(function (p) { return { t: EPOCH + p[0] * DAY, v: p[1] / 100 }; });
    var t0 = pts[0].t, t1 = pts[pts.length - 1].t;
    var span = Math.max(t1 - t0, 120 * DAY);
    var gap = Math.max(span * 0.08, 50 * DAY);
    var tE = t1 + gap;
    var dMin = t0 - span * 0.02, dMax = tE + gap * (W < 520 ? 3.2 : 2.3);
    var vmin = r.lo, vmax = r.hi;
    pts.forEach(function (p) { vmin = Math.min(vmin, p.v); vmax = Math.max(vmax, p.v); });
    vmin *= 0.93; vmax *= 1.07;
    var lv0 = Math.log(vmin), lv1 = Math.log(vmax);
    var X = function (t) { return M.l + (t - dMin) / (dMax - dMin) * (W - M.l - M.r); };
    var Y = function (v) { return M.t + (1 - (Math.log(v) - lv0) / (lv1 - lv0)) * (H - M.t - M.b); };

    var yr0 = new Date(pts[0].t).getUTCFullYear(), yr1 = new Date(t1).getUTCFullYear();
    var svg = svgEl('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img',
      'aria-label': 'Chart of ' + pts.length + ' competition averages from ' + yr0 + ' to ' + yr1 + ', and an EGA of ' + r.e.toFixed(2) + ' seconds with a 95% range of ' + r.lo.toFixed(2) + ' to ' + r.hi.toFixed(2) + ' seconds.' });

    niceTicks(vmin, vmax).forEach(function (v) {
      svg.appendChild(svgEl('line', { class: 'grid', x1: M.l, x2: W - M.r, y1: Y(v), y2: Y(v) }));
      svg.appendChild(svgEl('text', { x: M.l - 8, y: Y(v) + 4, 'text-anchor': 'end', text: String(v) }));
    });
    var years = [];
    for (var y = new Date(dMin).getUTCFullYear() + 1; Date.UTC(y, 0, 1) < t1 + gap; y++) years.push(y);
    while (years.length > 7) years = years.filter(function (_, i) { return i % 2 === 0; });
    if (years.length) {
      years.forEach(function (yy) { svg.appendChild(svgEl('text', { x: X(Date.UTC(yy, 0, 1)), y: H - 8, 'text-anchor': 'middle', text: String(yy) })); });
    } else {
      [t0, t1].forEach(function (t, i) {
        svg.appendChild(svgEl('text', { x: X(t), y: H - 8, 'text-anchor': i ? 'end' : 'start', text: new Date(t).toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' }) }));
      });
    }

    svg.appendChild(svgEl('rect', { class: 'band', x: X(t1), y: Y(r.hi), width: Math.max(2, X(tE) - X(t1)), height: Math.max(2, Y(r.lo) - Y(r.hi)), rx: 3 }));
    svg.appendChild(svgEl('path', { class: 'path', d: pts.map(function (p, i) { return (i ? 'L' : 'M') + X(p.t).toFixed(1) + ' ' + Y(p.v).toFixed(1); }).join('') }));
    var rad = pts.length > 120 ? 2.6 : pts.length > 40 ? 3.3 : 4.2;
    pts.forEach(function (p) {
      svg.appendChild(svgEl('circle', { class: 'pt', cx: X(p.t).toFixed(1), cy: Y(p.v).toFixed(1), r: rad },
        svgEl('title', { text: new Date(p.t).toISOString().slice(0, 10) + ': ' + p.v.toFixed(2) + ' s' })));
    });
    svg.appendChild(svgEl('line', { class: 'whisk', x1: X(tE), x2: X(tE), y1: Y(r.hi), y2: Y(r.lo) }));
    [r.hi, r.lo].forEach(function (v) { svg.appendChild(svgEl('line', { class: 'whisk', x1: X(tE) - 5, x2: X(tE) + 5, y1: Y(v), y2: Y(v) })); });
    svg.appendChild(svgEl('circle', { class: 'ega-dot', cx: X(tE), cy: Y(r.e), r: 5.5 }));
    svg.appendChild(svgEl('text', { class: 'lbl', x: X(tE) + 12, y: Y(r.e) + 5, text: 'EGA ' + r.e.toFixed(2) }));
    host.textContent = '';
    host.appendChild(svg);
  }
  var resizeTimer;
  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () { charts.forEach(function (c) { if (document.body.contains(c.host)) drawChart(c.host, c.r); }); }, 120);
  });

  function historyTable(r) {
    var rows = r.h.slice().reverse().map(function (p) {
      var iso = new Date(EPOCH + p[0] * DAY).toISOString().slice(0, 10);
      return el('tr', null, el('td', null, E.fmtDate(iso)), el('td', null, (p[1] / 100).toFixed(2) + ' s'));
    });
    return el('div', { class: 'scroll' }, el('table', null, el('thead', null, el('tr', null, el('th', null, 'Competition date'), el('th', null, 'Average'))), el('tbody', null, rows)));
  }

  /* ---------- one result card ---------- */
  function fact(label, value, small) {
    return el('div', null, el('dt', null, label), el('dd', null, value, small ? el('small', null, ' ' + small) : null));
  }
  function card(id, r) {
    var country = E.countryName(r.c);
    var width = r.hi - r.lo;
    var display = el('div', { class: 'display' },
      el('div', { class: 'display-label' }, 'Estimated global average'),
      el('div', { class: 'readout' }, E.segDisplay(r.e, { label: 'EGA ' + r.e.toFixed(2) + ' seconds' }), el('span', { class: 'unit' }, 's')),
      el('p', { class: 'display-range' }, '95% range ', el('b', null, r.lo.toFixed(2) + ' to ' + r.hi.toFixed(2) + ' s')),
      E.rangeBar(r.lo, r.hi, r.e, r.lo - width * 0.7, r.hi + width * 0.7));

    var facts = el('dl', { class: 'facts' },
      fact('Competitions', E.fmtInt(r.k)),
      fact('Rounds', E.fmtInt(r.r)),
      fact('Solves', E.fmtInt(r.s)),
      fact('Last competed', E.fmtDate(r.l)),
      fact('Best official average', r.pr != null ? E.fmtSec(r.pr) + ' s' : '–'),
      fact('Last 5 competitions', E.fmtSec(r.r5) + ' s', 'for comparison'),
      fact('Rank by EGA', '#' + E.fmtInt(r.ra), META.n_cubers ? 'of ' + E.fmtInt(META.n_cubers) : ''),
      r.rb ? fact('Rank among active', '#' + E.fmtInt(r.rb), META.n_active ? 'of ' + E.fmtInt(META.n_active) : '') : null);

    var days = META.active_days || 365;
    var warn = r.a ? null : el('p', { class: 'note-warn' },
      'This cuber has not competed in the last ' + (days === 365 ? '12 months' : days + ' days') + ', so their EGA is as of ' + E.fmtDate(r.l) + ' and may be out of date.');

    var chartHost = el('div', { class: 'chart' });
    var det = el('details', null, el('summary', null, 'Show the competition averages as a table'));
    det.addEventListener('toggle', function () { if (det.open && !det.querySelector('table')) det.appendChild(historyTable(r)); });
    var fig = el('figure', { class: 'career' },
      el('figcaption', null, 'Competition averages and EGA'),
      el('p', { class: 'sub' }, 'Each gray dot is one competition (the mean of its rounds). The blue marker is the EGA with its 95% range. The vertical axis is a log scale.'),
      chartHost, det);

    var node = el('article', { class: 'result' },
      el('div', { class: 'result-head' },
        el('h2', null, el('a', { href: 'https://www.worldcubeassociation.org/persons/' + encodeURIComponent(id), target: '_blank', rel: 'noopener' }, r.n)),
        el('p', { class: 'who' }, country ? el('span', null, country) : null, el('span', null, id))),
      el('div', { class: 'result-grid' }, display, facts),
      warn, fig);
    return { node: node, chartHost: chartHost, rec: r };
  }

  /* ---------- run a lookup ---------- */
  function lookup(ids) {
    lastKey = ids.join(',');
    try { history.replaceState(null, '', '#id=' + lastKey); } catch (e) { /* not essential */ }
    setStatus('Looking up ' + (ids.length > 1 ? ids.length + ' cubers' : ids[0]) + '…');
    out.textContent = '';
    var years = {};
    ids.forEach(function (id) { years[id.slice(0, 4)] = true; });
    Promise.all(Object.keys(years).map(function (y) { return loadShard(y).then(function (d) { return [y, d]; }); })).then(function (pairs) {
      var shards = {};
      pairs.forEach(function (p) { shards[p[0]] = p[1]; });
      var missing = [], failed = [], found = [];
      ids.forEach(function (id) {
        var sh = shards[id.slice(0, 4)];
        if (sh === undefined) failed.push(id);
        else if (!sh || !sh[id]) missing.push(id);
        else found.push([id, sh[id]]);
      });
      var msgs = [];
      if (failed.length) msgs.push('Could not load the data for ' + failed.join(', ') + '. Check your connection and try again.');
      if (missing.length) msgs.push('No EGA for ' + missing.join(', ') + '. Check the spelling. If it is right, this cuber may have fewer than 3 competitions with a valid 3x3 average, which EGA needs.');
      setStatus(msgs, msgs.length > 0);
      charts = [];
      found.forEach(function (f) {
        var c = card(f[0], f[1]);
        out.appendChild(c.node);
        drawChart(c.chartHost, c.rec);
        charts.push({ host: c.chartHost, r: c.rec });
      });
      if (found.length === 1 && !msgs.length) setStatus('');
    });
  }

  function run(text) {
    var trimmed = String(text || '').trim();
    if (!trimmed) { setStatus('Enter a WCA ID, for example 2012ABCD01.', true); out.textContent = ''; return; }
    var ids = extractIds(trimmed);
    if (!ids.length) { setStatus('That does not look like a WCA ID. A WCA ID has 4 digits, 4 letters and 2 digits, like 2012ABCD01.', true); out.textContent = ''; return; }
    lookup(ids);
  }

  form.addEventListener('submit', function (e) { e.preventDefault(); run(input.value); });

  function idsFromLocation() {
    var m = /[#?&]id=([^&]+)/.exec(location.hash + location.search);
    return m ? decodeURIComponent(m[1]).replace(/\+/g, ' ') : '';
  }
  window.addEventListener('hashchange', function () {
    var v = idsFromLocation();
    if (v && extractIds(v).join(',') !== lastKey) { input.value = extractIds(v).join(' '); run(v); }
  });

  /* "Try the current #1" link */
  var tryHost = document.getElementById('try');
  var top = (window.EGA_TOP && window.EGA_TOP.rows) || [];
  var pick = top.filter(function (r) { return r.a; })[0] || top[0];
  if (pick && tryHost) {
    tryHost.appendChild(document.createTextNode(META.sample ? 'Not sure what to expect? Try a sample cuber: ' : 'Not sure what to expect? Try the current number one: '));
    tryHost.appendChild(el('a', { href: '#id=' + pick.id }, pick.n));
    tryHost.appendChild(document.createTextNode('.'));
  }

  var initial = idsFromLocation();
  if (initial) { input.value = extractIds(initial).join(' '); run(initial); }
})();
