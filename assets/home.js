/* MEGA home page: the hero display and the scoreboard (numbers come from data/metrics.js and data/meta.js). */
(function () {
  'use strict';
  var E = window.EGA, el = E.el, svgEl = E.svgEl;
  var META = E.META, M = window.EGA_METRICS || null;

  /* ============ Hero: a made-up cuber on a timer display ============ */
  var DEMO = {
    pts: [14.8, 13.9, 13.6, 12.9, 12.7, 12.2, 11.8, 11.9, 11.2, 11.0, 10.8, 10.4, 10.6, 10.1, 10.2, 9.9, 9.6, 9.8, 9.4, 8.74, 9.7, 9.5, 9.9, 9.3, 9.6, 10.31],
    ega: 9.52, lo: 9.21, hi: 9.87, best: 19, last: 25
  };

  function demoChart(host) {
    var W = Math.max(280, Math.round(host.clientWidth || 440));
    var Ht = W < 400 ? 170 : 190;
    var M_ = { l: 30, r: 10, t: 12, b: 24 };
    var vmin = 8.2, vmax = 15.2, n = DEMO.pts.length;
    var bandW = Math.min(64, W * 0.15);
    var plotR = W - M_.r - bandW - 8;
    var X = function (i) { return M_.l + (i / (n - 1)) * (plotR - M_.l); };
    var Y = function (v) { return M_.t + (1 - (v - vmin) / (vmax - vmin)) * (Ht - M_.t - M_.b); };
    var s = svgEl('svg', { viewBox: '0 0 ' + W + ' ' + Ht, role: 'img',
      'aria-label': 'Made-up example. Competition averages for one cuber fall from about 15 seconds to about 10, bounce around, and settle near a machine estimated global average of 9.52 seconds. The best-ever result of 8.74 and the latest result of 10.31 are both unrepresentative.' });

    [9, 11, 13, 15].forEach(function (v) {
      s.appendChild(svgEl('line', { class: 'grid', x1: M_.l, x2: W - M_.r, y1: Y(v), y2: Y(v) }));
      s.appendChild(svgEl('text', { x: M_.l - 8, y: Y(v) + 4, 'text-anchor': 'end', text: String(v) }));
    });
    // the MEGA band, to the right of the last competition
    var bx = plotR + 8;
    s.appendChild(svgEl('rect', { x: bx, y: Y(DEMO.hi), width: bandW, height: Y(DEMO.lo) - Y(DEMO.hi), fill: '#ff9b2f', opacity: 0.2, rx: 3 }));
    s.appendChild(svgEl('line', { x1: bx, x2: bx + bandW, y1: Y(DEMO.ega), y2: Y(DEMO.ega), stroke: '#ff9b2f', 'stroke-width': 2.5, 'stroke-linecap': 'round' }));
    s.appendChild(svgEl('text', { class: 'strong', x: bx + bandW / 2, y: Y(DEMO.lo) + 16, 'text-anchor': 'middle', text: 'MEGA' }));

    var path = DEMO.pts.map(function (v, i) { return (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(v).toFixed(1); }).join('');
    s.appendChild(svgEl('path', { d: path, fill: 'none', stroke: '#5b667c', 'stroke-width': 1.5, 'stroke-linejoin': 'round' }));
    DEMO.pts.forEach(function (v, i) {
      s.appendChild(svgEl('circle', { class: 'dot' + (i === DEMO.best || i === DEMO.last ? ' mark' : ''), cx: X(i), cy: Y(v), r: i === DEMO.best || i === DEMO.last ? 5 : 4 }));
    });
    // two direct labels only
    s.appendChild(svgEl('text', { class: 'strong', x: X(DEMO.best), y: Y(DEMO.pts[DEMO.best]) + 22, 'text-anchor': 'middle', text: 'best ever 8.74' }));
    s.appendChild(svgEl('text', { class: 'strong', x: X(DEMO.last) - 8, y: Y(DEMO.pts[DEMO.last]) - 11, 'text-anchor': 'end', text: 'latest 10.31' }));
    s.appendChild(svgEl('text', { x: M_.l, y: Ht - 4, text: 'first competition' }));
    host.textContent = '';
    host.appendChild(s);
  }

  function hero() {
    var host = document.getElementById('hero-display');
    if (!host) return;
    host.textContent = '';
    host.appendChild(el('div', { class: 'display-label' }, 'Machine estimated global average'));
    host.appendChild(el('div', { class: 'readout' }, E.segDisplay(DEMO.ega, { label: 'MEGA 9.52 seconds' }), el('span', { class: 'unit' }, 's')));
    host.appendChild(el('p', { class: 'display-range' }, '95% range ', el('b', null, DEMO.lo.toFixed(2) + ' to ' + DEMO.hi.toFixed(2) + ' s')));
    var chart = el('div', { class: 'demo-chart' });
    host.appendChild(chart);
    demoChart(chart);
    var t;
    window.addEventListener('resize', function () { clearTimeout(t); t = setTimeout(function () { demoChart(chart); }, 120); });
  }

  /* ============ Numbers sprinkled through the text ============ */
  function fillNumbers() {
    var vals = {
      n_results: META.n_results != null ? E.fmtInt(META.n_results) : null,
      n_cubers: (META.n_cubers_corpus != null ? META.n_cubers_corpus : META.n_cubers) != null ? E.fmtInt(META.n_cubers_corpus != null ? META.n_cubers_corpus : META.n_cubers) : null,
      first_year: META.first_year != null ? String(META.first_year) : null,
      n_test: M ? E.fmtInt(M.n_test) : null,
      test_year: M ? String(M.test_start).slice(0, 4) : null
    };
    document.querySelectorAll('[data-fill]').forEach(function (n) {
      var v = vals[n.getAttribute('data-fill')];
      if (v != null) n.textContent = v;
    });
  }

  /* ============ Scoreboard ============ */
  function nm(m) { return m === 'EGA' ? 'MEGA' : m; }
  var SHORT = { 'Last competition average': 'Last', 'Average of last 3 competitions': 'Last 3', 'Average of last 5 competitions': 'Last 5', 'Recency-weighted average': 'Wtd', 'Log-curve fit': 'Curve', 'EGA': 'MEGA' };
  function pct(x, d) { return x == null ? '–' : Number(x).toFixed(d == null ? 1 : d) + '%'; }

  function barChart(host) {
    var rows = M.overall.slice().sort(function (a, b) { return a.mean - b.mean; });
    var max = Math.max.apply(null, rows.map(function (r) { return r.mean; }));
    var step = max <= 6 ? 1 : max <= 12 ? 2 : max <= 30 ? 5 : 10;
    var axisMax = Math.ceil(max / step) * step;
    var plot = el('div', { class: 'plot', role: 'img', 'aria-label': 'Bar chart of average miss in percent for each method. ' + rows.map(function (r) { return nm(r.method) + ' ' + pct(r.mean); }).join('; ') + '.' });
    var grid = el('div', { class: 'gridline', 'aria-hidden': 'true' });
    for (var v = 0; v <= axisMax + 1e-9; v += step) {
      var left = (v / axisMax * 100) + '%';
      var line = el('span'); line.style.left = left;
      var lab = el('em', null, v + '%'); lab.style.left = left;
      grid.appendChild(line); grid.appendChild(lab);
    }
    plot.appendChild(grid);
    rows.forEach(function (r) {
      var isEga = r.method === 'EGA';
      plot.appendChild(el('div', { class: 'row-label' + (isEga ? ' is-ega' : '') }, nm(r.method)));
      var bar = el('div', { class: 'bar' + (isEga ? ' is-ega' : '') });
      bar.style.width = (r.mean / axisMax * 100) + '%';
      plot.appendChild(el('div', { class: 'row-track' }, bar, el('span', { class: 'val' }, pct(r.mean))));
    });
    plot.appendChild(el('div', { class: 'axis-pad' }));

    var tbl = el('table', { class: 'mini' },
      el('thead', null, el('tr', null, el('th', null, 'Method'), el('th', null, 'Average miss'), el('th', null, 'Typical (median) miss'))),
      el('tbody', null, rows.map(function (r) {
        return el('tr', null, el('td', null, nm(r.method)), el('td', { class: r.method === 'EGA' ? 'is-ega' : '' }, pct(r.mean)), el('td', null, pct(r.median)));
      })));
    var tableView = el('div', { class: 'table-wrap', hidden: true }, tbl);
    var toggle = el('button', { class: 'link-btn', type: 'button', 'aria-pressed': 'false' }, 'Show as table');
    toggle.addEventListener('click', function () {
      var showTable = tableView.hidden;
      tableView.hidden = !showTable; plot.hidden = showTable;
      toggle.textContent = showTable ? 'Show as chart' : 'Show as table';
      toggle.setAttribute('aria-pressed', String(showTable));
    });

    host.textContent = '';
    host.appendChild(el('h4', null, 'Average miss, as a percent of what the cuber really averaged next'));
    host.appendChild(el('p', { class: 'sub' }, 'Lower is better. Scored on ' + E.fmtInt(M.n_test) + ' predictions made from ' + String(M.test_start).slice(0, 4) + ' onward, none of which the program had seen.'));
    host.appendChild(plot);
    host.appendChild(tableView);
    host.appendChild(el('div', { class: 'figure-foot' }, toggle));
  }

  function verdict(host) {
    var ega = M.overall.filter(function (r) { return r.method === 'EGA'; })[0];
    var others = M.overall.filter(function (r) { return r.method !== 'EGA'; });
    if (!ega || !others.length) return;
    var best = others.reduce(function (a, b) { return a.mean < b.mean ? a : b; });
    var beaten = others.filter(function (o) { return ega.mean < o.mean; }).length;
    var rel = Math.round((1 - ega.mean / best.mean) * 100);
    host.textContent = '';
    host.appendChild(el('p', { class: 'big' },
      beaten === others.length
        ? 'MEGA had the lowest error of all ' + (others.length + 1) + ' methods.'
        : 'MEGA beat ' + beaten + ' of the ' + others.length + ' simpler methods.'));
    host.appendChild(el('p', null,
      'MEGA misses by ' + pct(ega.mean) + ' on average. The best simple method, the ' + best.method.toLowerCase() + ', misses by ' + pct(best.mean) +
      (rel > 0 ? ', so MEGA cuts the error by about ' + rel + '%.' : '.')));
    host.appendChild(el('p', null,
      'In seconds: for a cuber who really averages 10.00 s, a ' + pct(ega.mean) + ' miss is about ' + (ega.mean / 10).toFixed(2) +
      ' s. The typical (median) miss is smaller, ' + pct(ega.median) + ', because the average is pulled up by hard cases such as newcomers who are improving fast.'));
  }

  function methodOrder() {
    return M.overall.slice().sort(function (a, b) { return a.method === 'EGA' ? 1 : b.method === 'EGA' ? -1 : b.mean - a.mean; })
      .map(function (r) { return r.method; });
  }
  function groupTable(title, groups) {
    if (!groups || !groups.length) return null;
    var methods = methodOrder().filter(function (m) { return groups[0].values[m] != null; });
    var head = el('tr', null, el('th', null, title),
      methods.map(function (m) { return el('th', { title: nm(m) === m ? m : 'MEGA' }, SHORT[m] || m); }),
      el('th', { class: 'h-sm' }, 'Tests'));
    var body = groups.map(function (g) {
      var best = Math.min.apply(null, methods.map(function (m) { return g.values[m]; }));
      return el('tr', null,
        el('td', null, g.label),
        methods.map(function (m) {
          var cls = (m === 'EGA' ? 'is-ega' : '') + (g.values[m] === best ? ' is-best' : '');
          return el('td', { class: cls.trim() }, pct(g.values[m]));
        }),
        el('td', { class: 'rows h-sm' }, E.fmtInt(g.rows)));
    });
    return el('div', { class: 'table-wrap' }, el('table', { class: 'mini fixed' }, el('thead', null, head), el('tbody', null, body)));
  }

  function groups(host, note) {
    host.textContent = '';
    var a = groupTable('Competitions so far', M.by_experience);
    var b = groupTable('Typical speed', M.by_speed);
    if (a) host.appendChild(el('div', null, el('h4', null, 'By number of competitions'), a));
    if (b) host.appendChild(el('div', null, el('h4', null, 'By typical speed'), b));

    var all = (M.by_experience || []).concat(M.by_speed || []);
    var egaBest = all.filter(function (g) { var v = g.values; return Object.keys(v).every(function (k) { return k === 'EGA' || v.EGA < v[k]; }); }).length;
    var lines = [];
    var exp = (M.by_experience || []).slice().sort(function (x, y) { return x.values.EGA - y.values.EGA; });
    if (exp.length > 1) {
      lines.push('EGA is most accurate for cubers with ' + exp[0].label + ' competitions (' + pct(exp[0].values.EGA) + ' average miss) and least accurate for ' + exp[exp.length - 1].label + ' competitions (' + pct(exp[exp.length - 1].values.EGA) + '). Newcomers are still improving quickly, which makes them harder to predict.');
    }
    if (all.length) {
      lines.push(egaBest === all.length
        ? 'In every group above, MEGA has the lowest error of the methods shown.'
        : 'MEGA has the lowest error in ' + egaBest + ' of the ' + all.length + ' groups above.');
    }
    note.textContent = '';
    lines.forEach(function (t) { note.appendChild(el('p', null, t)); });
    note.appendChild(el('p', { class: 'table-note' }, 'Average miss, in percent. The best value in each row is in bold; MEGA is shaded. Columns: Last = last competition average; Last 3 and Last 5 = average of the last 3 or 5 competitions; Wtd = recency-weighted average; Curve = log-curve fit; Tests = number of predictions scored.'));
  }

  function coverage() {
    var host = document.getElementById('coverage-note');
    if (!host || !M || !M.coverage || M.coverage.overall == null) return;
    var t = 'On the ' + E.fmtInt(M.n_test) + ' test predictions, ' + M.coverage.overall.toFixed(1) + '% of real results landed inside the range.';
    if (M.coverage.half_width_pct != null) t += ' The range is typically about ' + M.coverage.half_width_pct.toFixed(0) + '% either side of the estimate, wider for newcomers.';
    host.textContent = t;
  }

  function scoreboard() {
    var chart = document.getElementById('score-chart');
    if (!M || !M.overall || !chart) return;
    barChart(chart);
    var v = document.getElementById('score-verdict'); if (v) verdict(v);
    var g = document.getElementById('score-groups'), n = document.getElementById('score-groups-note');
    if (g && n) groups(g, n);
    coverage();
  }

  hero();
  fillNumbers();
  scoreboard();
})();
