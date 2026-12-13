/* MEGA: shared helpers for every page. No dependencies. */
(function () {
  'use strict';

  var META = window.EGA_META || {};
  var SVGNS = 'http://www.w3.org/2000/svg';

  /* ---------- DOM helpers (always textContent / createElement, never innerHTML, so names can't inject markup) ---------- */
  function append(node, kids) {
    for (var i = 0; i < kids.length; i++) {
      var k = kids[i];
      if (k == null || k === false) continue;
      if (Array.isArray(k)) { append(node, k); continue; }
      node.appendChild(k.nodeType ? k : document.createTextNode(String(k)));
    }
  }
  function el(tag, attrs) {
    var n = document.createElement(tag);
    for (var key in (attrs || {})) {
      var v = attrs[key];
      if (v == null || v === false) continue;
      if (key === 'class') n.className = v;
      else if (key === 'text') n.textContent = v;
      else if (key.slice(0, 2) === 'on') n.addEventListener(key.slice(2), v);
      else n.setAttribute(key, v === true ? '' : v);
    }
    append(n, Array.prototype.slice.call(arguments, 2));
    return n;
  }
  function svgEl(tag, attrs) {
    var n = document.createElementNS(SVGNS, tag);
    for (var key in (attrs || {})) {
      var v = attrs[key];
      if (v == null || v === false) continue;
      if (key === 'class') n.setAttribute('class', v);
      else if (key === 'text') n.textContent = v;
      else n.setAttribute(key, v);
    }
    append(n, Array.prototype.slice.call(arguments, 2));
    return n;
  }

  /* ---------- formatting ---------- */
  function fmtInt(n) { return n == null ? '–' : Number(n).toLocaleString('en-US'); }
  function fmtSec(n, d) { return n == null ? '–' : Number(n).toFixed(d == null ? 2 : d); }
  function parseISO(iso) {
    if (!iso) return null;
    var p = String(iso).slice(0, 10).split('-').map(Number);
    return new Date(Date.UTC(p[0], p[1] - 1, p[2]));
  }
  function fmtDate(iso, opts) {
    var d = parseISO(iso);
    if (!d || isNaN(d)) return '–';
    return d.toLocaleDateString('en-US', Object.assign({ year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' }, opts || {}));
  }
  var regionNames = null;
  try { regionNames = new Intl.DisplayNames(['en'], { type: 'region' }); } catch (e) { regionNames = null; }
  function countryName(code) {
    if (!code) return '';
    if (/^[A-Za-z]{2}$/.test(code) && regionNames) {
      try {
        var n = regionNames.of(code.toUpperCase());
        if (n && n.toUpperCase() !== code.toUpperCase() && !/unknown/i.test(n)) return n;
      } catch (e) { /* fall through */ }
    }
    return code;
  }

  /* ---------- the interval bar: low to high, dot at the estimate ---------- */
  function rangeBar(lo, hi, ega, min, max) {
    var span = max - min || 1;
    var pct = function (v) { return Math.max(0, Math.min(100, (v - min) / span * 100)); };
    var bar = el('span', { class: 'rng', 'aria-hidden': 'true' });
    var seg = el('i');
    seg.style.left = pct(lo) + '%';
    seg.style.width = Math.max(1.5, pct(hi) - pct(lo)) + '%';
    var dot = el('b');
    dot.style.left = pct(ega) + '%';
    bar.appendChild(seg);
    bar.appendChild(dot);
    return bar;
  }

  /* ---------- seven-segment readout, like a timer ---------- */
  var T = 9, W = 50, H = 88, G = 1.4, PITCH = 64, DOTW = 18, TX = 12;
  function hseg(x1, x2, y) { var h = T / 2; return [[x1, y], [x1 + h, y - h], [x2 - h, y - h], [x2, y], [x2 - h, y + h], [x1 + h, y + h]]; }
  function vseg(x, y1, y2) { var h = T / 2; return [[x, y1], [x + h, y1 + h], [x + h, y2 - h], [x, y2], [x - h, y2 - h], [x - h, y1 + h]]; }
  var L = T / 2, R = W - T / 2, TOP = T / 2, MID = H / 2, BOT = H - T / 2;
  var SEG = {
    a: hseg(L + G, R - G, TOP), g: hseg(L + G, R - G, MID), d: hseg(L + G, R - G, BOT),
    f: vseg(L, TOP + G, MID - G), b: vseg(R, TOP + G, MID - G),
    e: vseg(L, MID + G, BOT - G), c: vseg(R, MID + G, BOT - G)
  };
  var DIGITS = { '0': 'abcdef', '1': 'bc', '2': 'abdeg', '3': 'abcdg', '4': 'bcfg', '5': 'acdfg', '6': 'acdefg', '7': 'abc', '8': 'abcdefg', '9': 'abcdfg', ' ': '' };
  function pts(poly, dx) { return poly.map(function (p) { return (p[0] + dx).toFixed(1) + ',' + p[1].toFixed(1); }).join(' '); }

  function segDisplay(value, opts) {
    var o = Object.assign({ minInt: 2, decimals: 2, label: '' }, opts || {});
    var parts = Number(value).toFixed(o.decimals).split('.');
    var ip = parts[0], fp = parts[1] || '';
    while (ip.length < o.minInt) ip = ' ' + ip;
    var g = svgEl('g', { transform: 'translate(' + TX + ' 0) skewX(-7)' });
    var x = 0;
    function digit(ch) {
      var on = DIGITS[ch] || '';
      var cell = svgEl('g');
      Object.keys(SEG).forEach(function (k) { cell.appendChild(svgEl('polygon', { class: 'off', points: pts(SEG[k], x) })); });
      var lit = svgEl('g', { class: 'lit' });
      on.split('').forEach(function (k) { lit.appendChild(svgEl('polygon', { class: 'on', points: pts(SEG[k], x) })); });
      cell.appendChild(lit);
      g.appendChild(cell);
      x += PITCH;
    }
    ip.split('').forEach(digit);
    if (fp) {
      g.appendChild(svgEl('g', { class: 'lit' }, svgEl('circle', { class: 'on', cx: (x - (PITCH - W) + 2 + DOTW / 2 - 6).toFixed(1), cy: BOT, r: 5.2 })));
      x += DOTW - (PITCH - W) + 6;
      fp.split('').forEach(digit);
    }
    var total = x + TX + 2;
    var s = svgEl('svg', { class: 'seg', viewBox: '0 0 ' + total.toFixed(0) + ' ' + (H + 2), role: 'img', 'aria-label': o.label || (Number(value).toFixed(o.decimals) + ' seconds') }, g);
    return s;
  }

  /* ---------- page furniture driven by data/meta.js ---------- */
  function fillFooter() {
    var asOf = META.export_date || META.data_through;
    document.querySelectorAll('[data-export-date]').forEach(function (n) {
      n.textContent = asOf ? fmtDate(asOf, { month: 'long' }) : 'the date of the latest export';
    });
    document.querySelectorAll('[data-built]').forEach(function (n) {
      n.textContent = META.built ? fmtDate(META.built, { month: 'long' }) : 'recently';
    });
    document.querySelectorAll('[data-through]').forEach(function (n) {
      n.textContent = META.data_through ? fmtDate(META.data_through, { month: 'long' }) : 'the latest export';
    });
  }
  function sampleBanner() {
    if (!META.sample || !document.body.hasAttribute('data-sample-banner')) return;
    var b = el('div', { class: 'banner', role: 'note' },
      el('div', { class: 'wrap' }, 'Preview: the cubers, names and rankings on this page are made-up sample data. Replace the data folder with your real export to go live.'));
    var header = document.querySelector('.site-header');
    header.parentNode.insertBefore(b, header.nextSibling);
  }
  fillFooter();
  sampleBanner();

  window.EGA = { META: META, el: el, svgEl: svgEl, fmtInt: fmtInt, fmtSec: fmtSec, fmtDate: fmtDate, parseISO: parseISO,
                 countryName: countryName, rangeBar: rangeBar, segDisplay: segDisplay };
})();
