/* Global search: command palette, client-side index lazy-loaded on first open.
   No server, queries never leave the browser (GA counts opens only). */
(function () {
  'use strict';
  var index = null, overlay = null, input = null, results = null, active = 0, current = [];
  var SYN = {
    'salary': 'in-hand ctc calculator', 'in-hand': 'salary ctc calculator', 'ctc': 'salary in-hand',
    'hike': 'salary hike calculator', 'notice': 'notice period last working day',
    'parquet': 'parquet viewer', 'resume': 'resume checker cv', 'cv': 'resume checker',
    'window': 'window functions', 'mock': 'mock test interview', 'mentor': 'mentorship mock interview',
    'offer': 'offer comparison', 'switch': 'hike salary companies mentorship'
  };
  function el(tag, props, kids) {
    var n = document.createElement(tag);
    Object.keys(props || {}).forEach(function (k) {
      if (k === 'text') n.textContent = props[k];
      else if (k === 'on') Object.keys(props.on).forEach(function (e) { n.addEventListener(e, props.on[e]); });
      else n.setAttribute(k, props[k]);
    });
    (kids || []).forEach(function (c) { if (c) n.appendChild(c); });
    return n;
  }
  function load() {
    if (index) return Promise.resolve(index);
    return fetch('/search-index.json').then(function (r) { return r.json(); })
      .then(function (d) { index = d.items || d; return index; });
  }
  function score(item, terms) {
    var hay = (item.t + ' ' + (item.k || '') + ' ' + item.y).toLowerCase(), s = 0;
    for (var i = 0; i < terms.length; i++) {
      var idx = hay.indexOf(terms[i]);
      if (idx < 0) return -1;
      s += idx === 0 ? 10 : item.t.toLowerCase().indexOf(terms[i]) >= 0 ? 5 : 1;
    }
    return s;
  }
  function search(q) {
    q = q.trim().toLowerCase();
    if (!q) return index.slice(0, 12);
    var expanded = q + ' ' + q.split(/\s+/).map(function (w) { return SYN[w] || ''; }).join(' ');
    var terms = q.split(/\s+/);
    var scored = [];
    index.forEach(function (item) {
      var s = score(item, terms);
      if (s < 0 && expanded !== q) s = score(item, expanded.split(/\s+/).filter(Boolean)) > 0 ? 1 : -1;
      if (s >= 0) scored.push([s, item]);
    });
    scored.sort(function (a, b) { return b[0] - a[0]; });
    return scored.slice(0, 30).map(function (x) { return x[1]; });
  }
  function draw() {
    current = search(input.value); active = 0;
    results.textContent = '';
    var lastType = '';
    current.forEach(function (item, i) {
      if (item.y !== lastType) { lastType = item.y; results.appendChild(el('p', { 'class': 'search-group', text: item.y })); }
      var a = el('a', { 'class': 'search-item' + (i === active ? ' active' : ''), href: item.u }, [
        el('span', { text: item.t }), el('span', { 'class': 'search-type', text: item.y })]);
      a.addEventListener('mouseenter', function () { setActive(i); });
      results.appendChild(a);
    });
    if (!current.length) results.appendChild(el('p', { 'class': 'search-empty', text: 'No matches. Try "salary", "window function", "accenture", "parquet".' }));
  }
  function setActive(i) {
    active = Math.max(0, Math.min(i, current.length - 1));
    results.querySelectorAll('.search-item').forEach(function (n, j) { n.classList.toggle('active', j === active); });
    var n = results.querySelectorAll('.search-item')[active];
    if (n) n.scrollIntoView({ block: 'nearest' });
  }
  function open() {
    if (!overlay) build();
    overlay.hidden = false;
    document.body.style.overflow = 'hidden';
    if (window.gtag) gtag('event', 'search_open');
    load().then(function () { draw(); input.focus(); });
  }
  function close() { if (overlay) overlay.hidden = true; document.body.style.overflow = ''; }
  function build() {
    var style = el('style', { id: 'search-style', text:
      '.search-btn{display:inline-flex;align-items:center;gap:8px;height:43px;padding:0 14px;border:1px solid var(--accent,var(--a1,#33ff66));border-radius:8px;background:rgba(51,255,102,.06);color:var(--accent,var(--a1,#33ff66));font:500 13.5px var(--font-mono,ui-monospace,monospace);letter-spacing:.02em;cursor:pointer;white-space:nowrap}' +
      '.search-btn kbd{font:600 11px var(--font-mono,ui-monospace,monospace);border:1px solid var(--border,rgba(51,255,102,.35));border-bottom-width:2px;border-radius:4px;padding:1px 5px;color:var(--muted,#9aa79c)}' +
      '@media(max-width:700px){.search-btn{height:34px;padding:0 10px}.search-btn kbd{display:none}}' +
      '.search-btn:hover{background:rgba(51,255,102,.14);color:var(--text,#e8f2e9)}' +
      '.search-overlay{position:fixed;inset:0;z-index:200;background:rgba(0,0,0,.65);display:flex;justify-content:center;align-items:flex-start;padding:10vh 16px 16px}' +
      '.search-overlay[hidden]{display:none}' +
      '.search-box{width:min(640px,100%);max-height:75vh;display:flex;flex-direction:column;background:var(--panel,#101410);border:1px solid var(--border,#2a2f2a);border-radius:12px;overflow:hidden}' +
      '.search-box input{height:54px;padding:0 18px;border:0;border-bottom:1px solid var(--border,#2a2f2a);background:none;color:var(--text,#e8f2e9);font:16px var(--font-body,sans-serif);outline:none}' +
      '.search-results{overflow:auto;padding:8px}' +
      '.search-group{margin:10px 10px 4px;font-size:12px;text-transform:uppercase;letter-spacing:.08em;color:var(--muted,#9aa79c)}' +
      '.search-item{display:flex;justify-content:space-between;gap:14px;padding:10px;border-radius:8px;color:var(--text,#e8f2e9);text-decoration:none;font-size:15px}' +
      '.search-item.active{background:var(--accent-dim,rgba(61,255,122,.14))}' +
      '.search-type{color:var(--muted,#9aa79c);font-size:13px;white-space:nowrap}' +
      '.search-empty{padding:16px;color:var(--muted,#9aa79c)}' +
      '@media(max-width:700px){.search-overlay{padding:0}.search-box{width:100%;height:100dvh;max-height:none;border:0;border-radius:0}}' });
    document.head.appendChild(style);
    input = el('input', { type: 'search', placeholder: 'Search problems, tools, companies, blogs…', 'aria-label': 'Search site' });
    input.addEventListener('input', draw);
    input.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') { e.preventDefault(); setActive(active + 1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(active - 1); }
      else if (e.key === 'Enter' && current[active]) location.href = current[active].u;
      else if (e.key === 'Escape') close();
    });
    results = el('div', { 'class': 'search-results', role: 'listbox' });
    overlay = el('div', { 'class': 'search-overlay', role: 'dialog', 'aria-label': 'Search', hidden: '' },
      [el('div', { 'class': 'search-box' }, [input, results])]);
    overlay.addEventListener('click', function (e) { if (e.target === overlay) close(); });
    document.body.appendChild(overlay);
  }
  function addButton() {
    if (!document.getElementById('search-style')) build(); /* styles must exist before button renders */
    if (document.querySelector('.search-btn, .ws-top .ws-search-btn')) return;
    var btn = el('button', { type: 'button', 'class': 'search-btn', 'aria-label': 'Search (Ctrl+K)', on: { click: open } },
      [document.createTextNode('⌕ Search'), el('kbd', { text: '⌘K' })]);
    var navLinks = document.querySelector('.nav-links');
    if (navLinks) navLinks.appendChild(btn);
    var wsTop = document.querySelector('.ws-top');
    if (wsTop) { btn.className = 'ws-link ws-search-btn'; wsTop.insertBefore(btn, wsTop.lastChild); }
  }
  document.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); open(); }
    else if (e.key === 'Escape') close();
  });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', addButton);
  else addButton();
  /* workspace top bar is built by workspace.js after this script on problem pages */
  setTimeout(addButton, 300);
})();
