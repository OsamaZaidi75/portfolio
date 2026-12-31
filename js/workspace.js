/* Turns each problem page into a full-screen workspace and the SQL/Python hubs into a sectioned list.
   It MOVES Muse's existing elements (ids unchanged), so prep.js keeps doing the running and checking.
   Load it with a plain <script> at the end of <body>, BEFORE prep.js. Without JS the old page still works. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function el(tag, props, kids) {
    var n = document.createElement(tag);
    Object.keys(props || {}).forEach(function (k) {
      if (k === 'text') n.textContent = props[k]; else if (k === 'on') Object.keys(props.on).forEach(function (e) { n.addEventListener(e, props.on[e]); });
      else n.setAttribute(k, props[k]);
    });
    (kids || []).forEach(function (c) { if (c) n.appendChild(c); });
    return n;
  }
  function get(k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode */ } }

  /* ---------- sections: first match wins. A `section` field on a question overrides this. ---------- */
  var SECTIONS = {
    sql: [
      ['Pipeline SQL', /scd|incremental|merge|modeling/i],
      ['Gaps, sessions and retention', /gap|session|retention|funnel|cumulative/i],
      ['Duplicates and latest row', /dup|latest|data quality/i],
      ['CTEs, subqueries and sets', /cte|subquer|union/i],
      ['Joins and NULLs', /join|exists|null/i],
      ['Window functions and ranking', /window|rank|top-n|nth|moving|lag|first_value/i],
      ['Aggregation', /aggreg|having|percent|bucketing|pivot|median/i],
      ['Dates and strings', /date|string/i]
    ],
    python: [
      ['Cleaning and validation', /null|valid|coerc|quality|dup/i],
      ['JSON, files and logs', /json|nest|csv|log|config/i],
      ['Grouping and counting', /group|count|top|pivot|running|filter/i],
      ['Dates, sessions and intervals', /date|session|interval/i],
      ['Pipeline patterns', /./]
    ]
  };
  var ORDER = {
    sql: ['Joins and NULLs', 'Aggregation', 'Dates and strings', 'CTEs, subqueries and sets', 'Window functions and ranking', 'Duplicates and latest row', 'Gaps, sessions and retention', 'Pipeline SQL'],
    python: ['Grouping and counting', 'Cleaning and validation', 'JSON, files and logs', 'Dates, sessions and intervals', 'Pipeline patterns']
  };
  function sectionOf(q, kind) {
    if (q.section) return q.section;
    for (var i = 0; i < SECTIONS[kind].length; i++) if (SECTIONS[kind][i][1].test(q.topic)) return SECTIONS[kind][i][0];
    return 'More practice';
  }
  function grouped(qs, kind) {
    var by = {}; qs.forEach(function (q) { var s = sectionOf(q, kind); (by[s] = by[s] || []).push(q); });
    var names = ORDER[kind].concat(Object.keys(by).filter(function (n) { return ORDER[kind].indexOf(n) < 0; }));
    return names.filter(function (n) { return by[n]; }).map(function (n) { return { name: n, items: by[n] }; });
  }
  function solvedMap(kind) { return get(kind === 'python' ? 'prep-py-solved' : 'prep-sql-solved', {}); }
  function matches(q, text) { return !text || (q.title + ' ' + q.topic).toLowerCase().indexOf(text) >= 0; }
  function level(d) { return el('span', { 'class': 'ws-d d-' + d, text: d }); }
  function slim(qs) { return qs.map(function (q) { return { id: q.id, slug: q.slug, title: q.title, topic: q.topic, difficulty: q.difficulty, section: q.section }; }); }

  if ($('#problem-config') && $('#prob-editor')) workspace();
  else if ($('.sql-layout') && ($('#sql-data') || $('#py-data'))) list();

  /* ================= list page ================= */
  function list() {
    var kind = $('#sql-data') ? 'sql' : 'python', base = '/prep/' + kind + '/';
    var bank; try { bank = JSON.parse(($('#sql-data') || $('#py-data')).textContent).questions; } catch (e) { return; }
    function deepLink() {                                      // old links such as /prep/sql/#sqlc-003 still work
      var h = location.hash.slice(1), hit = h && bank.filter(function (q) { return q.id === h || q.slug === h; })[0];
      if (hit) location.replace(base + hit.slug + '/');
      return !!hit;
    }
    window.addEventListener('hashchange', deepLink);
    if (deepLink()) return;
    var old = $('.sql-layout'), article = old.closest('.article'), solved = solvedMap(kind), groups = grouped(bank, kind);
    var state = get('ws-list-' + kind, { section: 'all', diff: 'all' }); state.text = '';
    if (state.section !== 'all' && !groups.some(function (g) { return g.name === state.section; })) state.section = 'all';
    var side = el('nav', { 'class': 'pl-side', 'aria-label': 'Sections' });
    var pickS = el('select', { 'aria-label': 'Section' });
    function done(items) { return items.filter(function (q) { return solved[q.id]; }).length; }
    [{ name: 'all', items: bank }].concat(groups).forEach(function (g) {
      var label = g.name === 'all' ? 'All problems' : g.name;
      side.appendChild(el('button', { type: 'button', 'data-s': g.name, on: { click: function () { state.section = g.name; draw(); } } },
        [el('span', { text: label }), el('span', { text: done(g.items) + '/' + g.items.length })]));
      pickS.appendChild(el('option', { value: g.name, text: label + ' (' + done(g.items) + '/' + g.items.length + ')' }));
    });
    pickS.addEventListener('change', function () { state.section = pickS.value; draw(); }); side.appendChild(pickS);
    var search = el('input', { type: 'search', 'class': 'ws-search', placeholder: 'Search problems', 'aria-label': 'Search problems', on: { input: function () { state.text = search.value.trim().toLowerCase(); draw(); } } });
    var pickD = el('select', { 'aria-label': 'Difficulty', on: { change: function () { state.diff = pickD.value; draw(); } } },
      ['all', 'easy', 'medium', 'hard'].map(function (d) { return el('option', { value: d, text: d === 'all' ? 'All levels' : d[0].toUpperCase() + d.slice(1) }); }));
    var n = el('p', { 'class': 'pl-n', role: 'status' }), rows = el('div');
    var box = el('section', { 'class': 'pl', 'aria-label': 'Problems' }, [side, el('div', {}, [el('div', { 'class': 'pl-bar' }, [search, pickD]), n, rows])]);
    function draw() {
      set('ws-list-' + kind, { section: state.section, diff: state.diff });
      $$('button', side).forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-s') === state.section ? 'true' : 'false'); });
      pickS.value = state.section; pickD.value = state.diff; rows.textContent = ''; var shown = 0;
      groups.forEach(function (g) {
        if (state.section !== 'all' && g.name !== state.section) return;
        g.items.forEach(function (q) {
          if ((state.diff !== 'all' && q.difficulty !== state.diff) || !matches(q, state.text)) return; shown++;
          rows.appendChild(el('a', { 'class': 'pl-row', href: base + q.slug + '/' }, [
            el('span', { 'class': 'ws-tick', text: solved[q.id] ? '✓' : '', 'aria-label': solved[q.id] ? 'Solved' : 'Not solved', role: 'img' }),
            el('span', { text: q.title }), el('span', { 'class': 'tp', text: g.name }), level(q.difficulty)]));
        });
      });
      n.textContent = shown ? shown + ' problem' + (shown === 1 ? '' : 's') + ', ' + done(bank) + ' of ' + bank.length + ' solved' : 'No problems match. Clear the search or pick another section.';
    }
    draw();
    article.insertBefore(box, article.firstChild);           // problems first, reading below
    old.classList.add('pl-old');                              // kept in the page because prep.js looks for it
    var pr = $('#sql-progress') || $('#py-progress'); if (pr) pr.classList.add('pl-old');
  }

  /* ================= workspace ================= */
  function workspace() {
    var cfg; try { cfg = JSON.parse($('#problem-config').textContent); } catch (e) { return; }
    var kind = cfg.kind === 'python' ? 'python' : 'sql', base = '/prep/' + kind + '/';
    var main = $('main'), art = $('.article', main), kids = Array.prototype.slice.call(art.children);
    var wrap = $('.editor-wrap', art), actions = $('.sql-actions', art), result = $('#prob-result'), editor = $('#prob-editor');
    var nav = $('.prob-nav', art), at = kids.indexOf(wrap);
    var runB = $('#prob-run'), subB = $('#prob-check'), keys = $('.sql-keys', actions || art);   // look up before anything moves
    if (at < 0 || !actions || !result) return;
    document.body.classList.add('ws-on');

    /* left: description and solution */
    var desc = el('div', { 'class': 'ws-body article', id: 'ws-desc', role: 'tabpanel', 'aria-label': 'Description' });
    var sol = el('div', { 'class': 'ws-body article', id: 'ws-sol', role: 'tabpanel', 'aria-label': 'Solution', hidden: '' });
    var h1 = $('h1', main), kicker = $('.kicker', main), bits = kicker ? kicker.textContent.split('·').map(function (s) { return s.trim(); }) : [];
    var diff = bits[bits.length - 1] || '', topic = bits.length > 3 ? bits.slice(2, -1).join(' · ') : '';
    h1.textContent = h1.textContent.replace(/: (SQL|Python) interview (question|problem)$/, '');
    desc.appendChild(h1);
    desc.appendChild(el('p', { 'class': 'ws-meta' }, [level(diff), document.createTextNode(topic ? ' · ' + topic : ''), document.createTextNode(solvedMap(kind)[cfg.id] ? ' · Solved ✓' : '')]));
    var expected = null, i;
    for (i = 0; i < at; i++) {
      if (i === at - 1 && kids[i].classList.contains('section-label')) break;   // "Your query" label
      if (/^Expected output/i.test(kids[i].textContent.trim()) && kids[i + 1]) expected = kids[i + 1];
      desc.appendChild(kids[i]);
    }
    var lede = $('.lede', desc);
    if (lede && lede.textContent.indexOf('`') >= 0) lede.innerHTML = lede.innerHTML.replace(/`([^`]+)`/g, '<code>$1</code>');
    kids.slice(at + 1).forEach(function (k) {
      if (k.tagName === 'DETAILS') { if (/^hint/i.test(k.textContent.trim())) desc.appendChild(k); else { k.open = true; sol.appendChild(k); } }
      else if (k.classList.contains('report-row')) desc.appendChild(k);
    });
    var by = $('.byline', main); if (by) { by.classList.add('ws-meta'); by.style.cssText = 'border:0;padding:0;margin-top:14px'; desc.appendChild(by); }

    function tabs(defs, label, extra) {
      var bar = el('div', { 'class': 'ws-tabs' }), tl = el('div', { role: 'tablist', 'aria-label': label, style: 'display:flex' });
      function show(k) { defs.forEach(function (d) { d.b.setAttribute('aria-selected', d.k === k ? 'true' : 'false'); d.b.tabIndex = d.k === k ? 0 : -1; d.p.hidden = d.k !== k; }); }
      defs.forEach(function (d, n) {
        d.b = el('button', { type: 'button', role: 'tab', text: d.t, on: { click: function () { show(d.k); }, keydown: function (e) {
          if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return; var o = defs[(n + (e.key === 'ArrowRight' ? 1 : defs.length - 1)) % defs.length]; show(o.k); o.b.focus(); } } });
        tl.appendChild(d.b);
      });
      bar.appendChild(tl); (extra || []).forEach(function (x) { bar.appendChild(x); }); show(defs[0].k); bar.show = show; return bar;
    }
    var leftTabs = tabs([{ k: 'd', t: 'Description', p: desc }, { k: 's', t: 'Solution', p: sol }], 'Problem');
    var left = el('section', { 'class': 'ws-pane p-problem', id: 'ws-left' }, [leftTabs, desc, sol]);

    /* right: editor and output */
    var starter = editor.defaultValue;
    var reset = el('button', { type: 'button', 'class': 'ws-link', text: 'Reset', on: { click: function () {
      if (editor.value !== starter && !window.confirm('Clear your code and start again?')) return;
      editor.value = starter; editor.dispatchEvent(new Event('input')); editor.focus(); } } });
    var lang = kind === 'python' ? 'Python 3' : cfg.engine === 'pglite' ? 'PostgreSQL' : 'SQLite';
    var code = el('section', { 'class': 'ws-pane p-code', 'aria-label': 'Code' }, [
      el('div', { 'class': 'ws-tabs' }, [el('span', { 'class': 'ws-lang', text: lang }), el('span', { 'class': 'ws-space' }), reset]),
      el('div', { 'class': 'ws-code' }, [wrap]), actions]);
    if (subB) { subB.textContent = 'Submit'; subB.className = 'sql-btn sql-btn-run'; runB.className = 'sql-btn sql-btn-ghost'; }
    if (keys && kind === 'sql') keys.textContent = 'Run: Ctrl/⌘ + Enter. Submit: add Shift.';
    var cmp = el('div'), nextBox = el('div');
    var out = el('div', { 'class': 'ws-body out', role: 'tabpanel', 'aria-label': 'Result' }, [nextBox, result, cmp, el('p', { 'class': 'ws-empty', text: kind === 'python' ? 'Run your code to see the test results here.' : 'Run your query to see the rows here. Submit checks them against the expected output.' })]);
    out.appendChild(out.children[3]);
    var defs = [{ k: 'r', t: kind === 'python' ? 'Test results' : 'Result', p: out }], exp = null;
    if (expected) { exp = el('div', { 'class': 'ws-body out', role: 'tabpanel', 'aria-label': 'Expected output' }, [expected.cloneNode(true)]); defs.push({ k: 'e', t: 'Expected output', p: exp }); }
    var outTabs = tabs(defs, 'Output');
    var output = el('section', { 'class': 'ws-pane p-result', 'aria-label': 'Output' }, [outTabs, out, exp]);

    /* splitters */
    var ws = el('div', { 'class': 'ws', 'data-view': 'problem' }), right, area;
    function splitter(dir, prop, min, max) {
      var s = el('div', { 'class': 'ws-sep ' + dir, role: 'separator', tabindex: '0', 'aria-orientation': dir === 'v' ? 'vertical' : 'horizontal', 'aria-label': dir === 'v' ? 'Resize problem panel' : 'Resize editor', 'aria-valuemin': min, 'aria-valuemax': max });
      function put(v, save) { v = Math.max(min, Math.min(max, v)); ws.style.setProperty(prop, v + '%'); s.setAttribute('aria-valuenow', Math.round(v)); if (save) set('ws' + prop, v); }
      s.addEventListener('pointerdown', function (e) { s.setPointerCapture(e.pointerId); s.classList.add('drag'); e.preventDefault(); });
      s.addEventListener('pointermove', function (e) { if (!s.classList.contains('drag')) return; var r = (dir === 'v' ? area : right).getBoundingClientRect(); put(dir === 'v' ? (e.clientX - r.left) / r.width * 100 : (e.clientY - r.top) / r.height * 100, true); });
      ['pointerup', 'pointercancel'].forEach(function (n) { s.addEventListener(n, function () { s.classList.remove('drag'); }); });
      s.addEventListener('keydown', function (e) { var d = { ArrowLeft: -3, ArrowUp: -3, ArrowRight: 3, ArrowDown: 3 }[e.key]; if (d) { e.preventDefault(); put(+s.getAttribute('aria-valuenow') + d, true); } });
      put(get('ws' + prop, dir === 'v' ? 42 : 56)); return s;
    }
    var sepV = splitter('v', '--left', 25, 65), sepH = splitter('h', '--top', 25, 80);
    right = el('div', { 'class': 'ws-right' }, [code, sepH, output]);
    area = el('main', { 'class': 'ws-main' }, [left, sepV, right]);

    /* top bar */
    var links = nav ? $$('a', nav) : [], prev = links[0], next = links[1];
    function step(a, label, arrow) {
      var ok = a && a.getAttribute('href') !== base;
      return el('a', { 'class': 'ws-link', href: ok ? a.getAttribute('href') : base, title: ok ? a.textContent.replace(/[←→]/g, '').trim() : label, 'aria-label': label, 'aria-disabled': ok ? 'false' : 'true', tabindex: ok ? '0' : '-1' }, [document.createTextNode(arrow)]);
    }
    var count = el('span', { 'class': 'ws-count' });
    var openB = el('button', { type: 'button', 'class': 'ws-link strong', 'aria-haspopup': 'dialog', on: { click: openDrawer } }, [document.createTextNode('☰'), el('span', { text: 'Problems' })]);
    var top = el('header', { 'class': 'ws-top' }, [
      el('a', { 'class': 'logo', href: '/prep/', 'aria-label': 'Interview prep home' }, [document.createTextNode('OS'), el('span', { text: '.' })]),
      openB, step(prev, 'Previous problem', '‹ Prev'), step(next, 'Next problem', 'Next ›'),
      el('span', { 'class': 'ws-space' }), count, el('a', { 'class': 'ws-link', href: base }, [el('span', { 'class': 'lbl', text: 'Exit to list' }), el('span', { text: '✕', 'aria-hidden': 'true' })])]);
    top.lastChild.setAttribute('aria-label', 'Exit to problem list');

    /* phone: one pane at a time */
    var views = el('div', { 'class': 'ws-views', role: 'tablist', 'aria-label': 'View' });
    function view(v) { ws.setAttribute('data-view', v); $$('button', views).forEach(function (b) { b.setAttribute('aria-selected', b.getAttribute('data-v') === v ? 'true' : 'false'); }); }
    [['problem', 'Problem'], ['code', 'Code'], ['result', 'Result']].forEach(function (v) { views.appendChild(el('button', { type: 'button', role: 'tab', 'data-v': v[0], text: v[1], on: { click: function () { view(v[0]); } } })); });
    [top, views, area].forEach(function (n) { ws.appendChild(n); });
    document.body.appendChild(ws); view('problem');

    /* react to prep.js writing a result */
    new MutationObserver(function () {
      if (!result.textContent) return;
      outTabs.show('r'); view('result'); out.scrollTop = 0; cmp.textContent = ''; nextBox.textContent = '';
      var good = $('.sql-status.ok', result), first = $('.sql-status', result), txt = first ? first.textContent : '';
      if (expected && /^Not quite/i.test(txt)) { cmp.appendChild(el('p', { 'class': 'section-label', text: 'Expected output' })); cmp.appendChild(expected.cloneNode(true)); }
      if (good && good === first && (/^Correct/.test(txt) || /tests passed ✓/.test(txt))) {
        if (next && next.getAttribute('href') !== base) nextBox.appendChild(el('a', { 'class': 'ws-next', href: next.getAttribute('href'), text: 'Next problem' }));
        setTimeout(tally, 0);
      }
    }).observe(result, { childList: true });

    /* keys: registered before prep.js, so these win */
    var esc = false;
    editor.addEventListener('keydown', function (e) {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'Enter' && subB) { e.preventDefault(); e.stopImmediatePropagation(); subB.click(); return; }
      if (e.key === 'Escape') { esc = true; return; }
      if (e.key === 'Tab' && (esc || e.shiftKey)) { esc = false; e.stopImmediatePropagation(); return; }   // Esc then Tab leaves the editor
      if (e.key !== 'Shift') esc = false;
    });

    /* problem drawer, loaded from the list page so there is one source of truth */
    var bank = null, drawer = null;
    function load() {
      if (bank) return Promise.resolve(bank);
      return fetch(base).then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); }).then(function (t) {
        var d = new DOMParser().parseFromString(t, 'text/html');
        return (bank = slim(JSON.parse($('#sql-data,#py-data', d).textContent).questions));
      });
    }
    function tally() { load().then(function (qs) { var s = solvedMap(kind); count.textContent = ''; count.appendChild(document.createTextNode(qs.filter(function (q) { return s[q.id]; }).length + '/' + qs.length)); count.appendChild(el('span', { 'class': 'lbl', text: ' solved' })); }).catch(function () {}); }
    function openDrawer() {
      load().then(function (qs) {
        if (!drawer) {
          var body = el('div', { 'class': 'ws-drawer-list' });
          var q = el('input', { type: 'search', 'class': 'ws-search', placeholder: 'Search problems', 'aria-label': 'Search problems', on: { input: function () { fill(q.value.trim().toLowerCase()); } } });
          drawer = el('dialog', { 'class': 'ws-drawer', 'aria-label': 'Problems' }, [el('div', { 'class': 'ws-drawer-head' }, [el('div', {}, [el('span', { text: 'Problems' }), el('button', { type: 'button', 'class': 'ws-link', 'aria-label': 'Close', text: '✕', on: { click: function () { drawer.close(); } } })]), q]), body]);
          drawer.addEventListener('click', function (e) { if (e.target === drawer) drawer.close(); });
          document.body.appendChild(drawer);
          var fill = function (text) {
            var s = solvedMap(kind); body.textContent = '';
            grouped(qs, kind).forEach(function (g) {
              var items = g.items.filter(function (p) { return matches(p, text); }); if (!items.length) return;
              body.appendChild(el('h3', {}, [el('span', { text: g.name }), el('span', { text: g.items.filter(function (p) { return s[p.id]; }).length + '/' + g.items.length })]));
              items.forEach(function (p) {
                var a = el('a', { 'class': 'ws-item', href: base + p.slug + '/' }, [el('span', { 'class': 'ws-tick', text: s[p.id] ? '✓' : '' }), el('span', { text: p.title }), level(p.difficulty)]);
                if (p.slug === cfg.slug) a.setAttribute('aria-current', 'page'); body.appendChild(a);
              });
            });
            if (!body.children.length) body.appendChild(el('p', { 'class': 'ws-empty', style: 'padding:16px', text: 'No problems match.' }));
          };
          drawer.fill = function () { fill(q.value.trim().toLowerCase()); };
        }
        drawer.fill(); drawer.showModal(); var c = $('[aria-current]', drawer); if (c) c.scrollIntoView({ block: 'center' });
      }).catch(function () { location.href = base; });
    }
    /* prep.js restores the draft after it counts lines, so ask it to count again */
    window.addEventListener('load', function () { editor.dispatchEvent(new Event('input')); });
    tally();
  }
})();
