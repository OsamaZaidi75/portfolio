/* Prep hub interactions: nav submenus, daily question, question filters, SQL practice */
(function () {
  'use strict';
  var API = 'https://prep-api.osamazaidi.com';

  /* nav submenus (all of them, not just the first) */
  document.querySelectorAll('.nav-sub').forEach(function (s) {
    var b = s.querySelector('.nav-sub-toggle');
    if (!b) return;
    function set(o) { s.classList.toggle('open', o); b.setAttribute('aria-expanded', o ? 'true' : 'false'); }
    b.addEventListener('click', function (e) { e.stopPropagation(); set(!s.classList.contains('open')); });
    document.addEventListener('click', function (e) { if (!s.contains(e.target)) set(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && s.classList.contains('open')) { set(false); b.focus(); } });
  });

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* ---- question of the day (API with static fallback already in DOM) ---- */
  var daily = document.getElementById('daily-question');
  if (daily) {
    fetch(API + '/api/daily', { headers: { 'Accept': 'application/json' } })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (d) {
        var q = d.question || d;
        if (!q || !q.question) return;
        daily.querySelector('.d-q').textContent = q.question;
        daily.querySelector('.d-meta').textContent =
          (d.date || '') + ' · ' + (q.track || '') + ' · ' + (q.topic || '') + ' · ' + (q.difficulty || '');
        var body = daily.querySelector('.d-answer');
        if (body) body.textContent = q.answer || q.hint || '';
        var src = daily.querySelector('.d-source');
        if (src) src.textContent = 'Served live from the prep API on my Oracle server · new question every day (IST)';
      })
      .catch(function () { /* static fallback stays */ });
  }

  /* ---- master question list filters ---- */
  var qSearch = document.getElementById('q-search');
  if (qSearch) {
    var items = Array.prototype.slice.call(document.querySelectorAll('.q-item'));
    var countEl = document.getElementById('q-count');
    var state = { track: 'all', difficulty: 'all', text: '' };
    function apply() {
      var shown = 0;
      items.forEach(function (it) {
        var ok = (state.track === 'all' || it.dataset.track === state.track) &&
                 (state.difficulty === 'all' || it.dataset.difficulty === state.difficulty) &&
                 (!state.text || it.dataset.search.indexOf(state.text) !== -1);
        it.hidden = !ok;
        if (ok) shown++;
      });
      document.querySelectorAll('.q-group').forEach(function (g) {
        var any = Array.prototype.some.call(g.querySelectorAll('.q-item'), function (i) { return !i.hidden; });
        g.style.display = any ? '' : 'none';
      });
      if (countEl) countEl.textContent = 'Showing ' + shown + ' of ' + items.length + ' questions';
    }
    qSearch.addEventListener('input', function () { state.text = qSearch.value.trim().toLowerCase(); apply(); });
    document.querySelectorAll('[data-filter-track]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.track = btn.dataset.filterTrack;
        document.querySelectorAll('[data-filter-track]').forEach(function (b) { b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'); });
        apply();
      });
    });
    document.querySelectorAll('[data-filter-difficulty]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.difficulty = btn.dataset.filterDifficulty;
        document.querySelectorAll('[data-filter-difficulty]').forEach(function (b) { b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'); });
        apply();
      });
    });
    apply();
  }

  /* ---- SQL practice environment ---- */
  var dataEl = document.getElementById('sql-data');
  if (!dataEl) return;
  var bank;
  try { bank = JSON.parse(dataEl.textContent); } catch (e) { return; }
  var questions = bank.questions || [];
  var listEl = document.getElementById('sql-list-items');
  var panel = document.getElementById('sql-panel');
  if (!listEl || !panel || !questions.length) return;

  var solved = {};
  try { solved = JSON.parse(localStorage.getItem('prep-sql-solved') || '{}'); } catch (e) { solved = {}; }
  var current = null;

  function tableHtml(columns, rows) {
    if (!columns || !columns.length) return '<p class="sql-status">Query ran. No columns returned.</p>';
    var h = '<div class="result-scroll"><table><thead><tr>';
    columns.forEach(function (c) { h += '<th>' + esc(c) + '</th>'; });
    h += '</tr></thead><tbody>';
    (rows || []).forEach(function (r) {
      h += '<tr>';
      r.forEach(function (v) { h += '<td>' + (v === null ? '<em>NULL</em>' : esc(v)) + '</td>'; });
      h += '</tr>';
    });
    return h + '</tbody></table></div>';
  }

  function progress() {
    var n = questions.filter(function (q) { return solved[q.id]; }).length;
    var el = document.getElementById('sql-progress');
    if (el) el.innerHTML = 'Solved <strong>' + n + ' / ' + questions.length + '</strong> — progress is saved in your browser, no account needed.';
  }

  function renderList(filterText, filterDiff) {
    listEl.innerHTML = '';
    questions.forEach(function (q) {
      if (filterDiff && filterDiff !== 'all' && q.difficulty !== filterDiff) return;
      if (filterText && (q.title + ' ' + q.topic).toLowerCase().indexOf(filterText) === -1) return;
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'sql-list-item';
      b.setAttribute('aria-current', current && current.id === q.id ? 'true' : 'false');
      b.innerHTML = (solved[q.id] ? '<span class="done">✓</span> ' : '') + esc(q.title) +
        '<span class="li-meta">' + esc(q.topic) + ' · ' + esc(q.difficulty) + '</span>';
      b.addEventListener('click', function () { select(q); });
      listEl.appendChild(b);
    });
    if (!listEl.children.length) listEl.innerHTML = '<p class="filter-count">No questions match.</p>';
  }

  function select(q) {
    current = q;
    var draft = '';
    try { draft = localStorage.getItem('prep-sql-draft-' + q.id) || ''; } catch (e) {}
    var schema = (q.tables || []).map(function (t) {
      return '<div class="schema-table"><p class="st-name">Table: ' + esc(t.name) + ' (' + t.columns.map(esc).join(', ') + ')</p>' +
        tableHtml(t.columns, t.rows) + '</div>';
    }).join('');
    panel.innerHTML =
      '<p class="kicker">' + esc(q.topic) + ' · ' + esc(q.difficulty) + (solved[q.id] ? ' · solved ✓' : '') + '</p>' +
      '<h2>' + esc(q.title) + '</h2>' +
      '<p class="prompt">' + esc(q.prompt) + '</p>' +
      schema +
      '<p class="section-label">Expected output</p>' + tableHtml(q.expected.columns, q.expected.rows) +
      '<p class="section-label">Your query</p>' +
      '<div class="editor-wrap"><div class="line-numbers" id="sql-lines">1</div>' +
      '<textarea class="sql-editor" id="sql-editor" spellcheck="false" aria-label="SQL editor" placeholder="-- Write your SELECT query here">' + esc(draft) + '</textarea></div>' +
      '<div class="sql-actions">' +
      '<button type="button" class="sql-btn sql-btn-run" id="sql-run">Run</button>' +
      '<button type="button" class="sql-btn sql-btn-ghost" id="sql-check">Submit / Check</button>' +
      '<span class="sql-keys">Ctrl/Cmd + Enter to run</span></div>' +
      '<div class="sql-result" id="sql-result" aria-live="polite"></div>' +
      '<details><summary>Hint</summary><div class="detail-body"><p>' + esc(q.hint) + '</p></div></details>' +
      '<details><summary>Show solution + explanation</summary><div class="detail-body">' +
      '<pre><code>' + esc(q.solution_sql) + '</code></pre><p>' + esc(q.explanation) + '</p></div></details>';

    var editor = document.getElementById('sql-editor');
    var lines = document.getElementById('sql-lines');
    function syncLines() {
      var n = editor.value.split('\n').length;
      var s = '';
      for (var i = 1; i <= n; i++) s += i + '\n';
      lines.textContent = s;
      lines.scrollTop = editor.scrollTop;
    }
    editor.addEventListener('input', function () {
      syncLines();
      try { localStorage.setItem('prep-sql-draft-' + q.id, editor.value); } catch (e) {}
    });
    editor.addEventListener('scroll', function () { lines.scrollTop = editor.scrollTop; });
    editor.addEventListener('keydown', function (e) {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); run(false); }
      if (e.key === 'Tab') {
        e.preventDefault();
        var st = editor.selectionStart;
        editor.setRangeText('  ', st, editor.selectionEnd, 'end');
        syncLines();
      }
    });
    syncLines();
    document.getElementById('sql-run').addEventListener('click', function () { run(false); });
    document.getElementById('sql-check').addEventListener('click', function () { run(true); });
    renderList(currentFilterText(), currentFilterDiff());
  }

  function currentFilterText() {
    var el = document.getElementById('sql-search');
    return el ? el.value.trim().toLowerCase() : '';
  }
  function currentFilterDiff() {
    var el = document.querySelector('[data-sql-diff][aria-pressed="true"]');
    return el ? el.dataset.sqlDiff : 'all';
  }

  function run(check) {
    var editor = document.getElementById('sql-editor');
    var result = document.getElementById('sql-result');
    var sql = editor.value.trim();
    if (!sql) { result.innerHTML = '<p class="sql-status err">Write a query first.</p>'; return; }
    var runBtn = document.getElementById('sql-run');
    var checkBtn = document.getElementById('sql-check');
    runBtn.disabled = true; checkBtn.disabled = true;
    result.innerHTML = '<p class="sql-status">Running on the prep server…</p>';
    fetch(API + (check ? '/api/sql/check' : '/api/sql/run'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question_id: current.id, sql: sql })
    })
      .then(function (r) { return r.json().then(function (j) { return { status: r.status, body: j }; }); })
      .then(function (res) {
        var d = res.body || {};
        if (d.error) {
          result.innerHTML = '<p class="sql-status err">' + esc(d.error) + '</p>';
          return;
        }
        var head = '';
        if (check) {
          head = d.correct
            ? '<p class="sql-status ok">Correct ✓ — matches the expected output.' + (d.duration_ms != null ? ' (' + d.duration_ms + ' ms)' : '') + '</p>'
            : '<p class="sql-status err">Not quite — compare your output below with the expected output above.' + (d.message ? ' ' + esc(d.message) : '') + '</p>';
          if (d.correct) {
            solved[current.id] = true;
            try { localStorage.setItem('prep-sql-solved', JSON.stringify(solved)); } catch (e) {}
            progress();
            renderList(currentFilterText(), currentFilterDiff());
          }
        } else {
          head = '<p class="sql-status ok">' + (d.row_count != null ? d.row_count + ' row(s)' : 'Done') +
            (d.truncated ? ' · truncated at 200 rows' : '') +
            (d.duration_ms != null ? ' · ' + d.duration_ms + ' ms' : '') + '</p>';
        }
        result.innerHTML = head + tableHtml(d.columns, d.rows);
      })
      .catch(function () {
        result.innerHTML = '<p class="sql-status err">Could not reach the prep server right now. Your query is saved as a draft — try Run again in a minute, or check the hint/solution below.</p>';
      })
      .then(function () { runBtn.disabled = false; checkBtn.disabled = false; });
  }

  var search = document.getElementById('sql-search');
  if (search) search.addEventListener('input', function () { renderList(currentFilterText(), currentFilterDiff()); });
  document.querySelectorAll('[data-sql-diff]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      document.querySelectorAll('[data-sql-diff]').forEach(function (b) { b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'); });
      renderList(currentFilterText(), currentFilterDiff());
    });
  });

  /* deep link: /prep/sql/#sqlc-003 */
  var start = questions[0];
  if (location.hash) {
    var id = location.hash.slice(1);
    questions.forEach(function (q) { if (q.id === id || q.slug === id) start = q; });
  }
  progress();
  select(start);
})();
