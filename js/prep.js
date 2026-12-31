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
  if (dataEl) {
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
    if (q.engine === 'pglite') { location.href = '/prep/sql/' + q.slug + '/'; return; }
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
      '<p class="prompt">' + esc(q.prompt) + '</p>' + '<p class="sql-keys"><a href="/prep/sql/' + q.slug + '/">Open full problem page</a> · <span data-solve-count="sql:' + q.id + '"></span></p>' +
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
            try { localStorage.setItem('prep-sql-solved', JSON.stringify(solved)); } catch (e) {} if (window.__prepSolved) window.__prepSolved('sql', current.id);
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
  }
})();

/* Phase 2: python practice (Pyodide), per-problem pages (Oracle SQL / PGlite / Pyodide),
   mock test, progress/streak, solve counts, report-a-mistake, scenario filters */
(function () {
  'use strict';
  var API = 'https://prep-api.osamazaidi.com';
  function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
  function lsGet(k,d){try{var v=localStorage.getItem(k);return v?JSON.parse(v):d;}catch(e){return d;}}
  function lsSet(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}}
  function todayIST(){try{return new Date().toLocaleDateString('en-CA',{timeZone:'Asia/Kolkata'});}catch(e){return new Date().toISOString().slice(0,10);}}
  window.__prepSolved = function(kind,id){
    var days = lsGet('prep-activity-days',[]); var t = todayIST();
    if (days.indexOf(t)===-1){days.push(t); lsSet('prep-activity-days',days);}
    fetch(API+'/api/solve',{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({kind:kind,question_id:id})}).catch(function(){});
  };
  /* solve counts */
  var countEls = document.querySelectorAll('[data-solve-count]');
  if (countEls.length){
    fetch(API+'/api/counts').then(function(r){return r.json();}).then(function(d){
      var counts=d.counts||{};
      countEls.forEach(function(el){var n=counts[el.dataset.solveCount]; if(n) el.textContent=n+' solve'+(n===1?'':'s')+' so far';});
    }).catch(function(){});
  }
  /* report a mistake */
  document.querySelectorAll('[data-report]').forEach(function(btn){
    btn.addEventListener('click',function(){
      var msg = window.prompt('What looks wrong on this page? (question, expected answer, typo…)');
      if(!msg) return;
      fetch(API+'/api/report',{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({page:location.pathname,message:msg})})
        .then(function(r){return r.json();})
        .then(function(d){btn.textContent = d.ok ? 'Thanks — report sent ✓' : (d.error||'Could not send');})
        .catch(function(){btn.textContent='Could not reach server — email instead';});
    });
  });
  /* scenario filters */
  var scnSearch=document.getElementById('scn-search');
  if(scnSearch){
    var items=Array.prototype.slice.call(document.querySelectorAll('.scn-item'));
    var st={kind:'all',text:''};
    function applyScn(){var shown=0;items.forEach(function(it){
      var ok=(st.kind==='all'||it.dataset.kind===st.kind)&&(!st.text||it.dataset.search.indexOf(st.text)!==-1);
      it.hidden=!ok; if(ok)shown++;});
      var c=document.getElementById('scn-count'); if(c)c.textContent='Showing '+shown+' of '+items.length+' scenarios';}
    scnSearch.addEventListener('input',function(){st.text=scnSearch.value.trim().toLowerCase();applyScn();});
    document.querySelectorAll('[data-scn-kind]').forEach(function(b){b.addEventListener('click',function(){
      st.kind=b.dataset.scnKind;
      document.querySelectorAll('[data-scn-kind]').forEach(function(x){x.setAttribute('aria-pressed',x===b?'true':'false');});
      applyScn();});});
    applyScn();
  }
  /* ---- generic editor wiring ---- */
  function wireEditor(editor){
    var lines=document.getElementById(editor.id+'-lines');
    function sync(){if(!lines)return;var n=editor.value.split('\n').length,s='';
      for(var i=1;i<=n;i++)s+=i+'\n';lines.textContent=s;lines.scrollTop=editor.scrollTop;}
    editor.addEventListener('input',sync);
    editor.addEventListener('scroll',function(){if(lines)lines.scrollTop=editor.scrollTop;});
    editor.addEventListener('keydown',function(e){
      if(e.key==='Tab'){e.preventDefault();editor.setRangeText('    ',editor.selectionStart,editor.selectionEnd,'end');sync();}
    });
    sync(); return sync;
  }
  function tableHtml(columns,rows){
    if(!columns||!columns.length)return '<p class="sql-status">No columns returned.</p>';
    var h='<div class="result-scroll"><table><thead><tr>';
    columns.forEach(function(c){h+='<th>'+esc(c)+'</th>';});
    h+='</tr></thead><tbody>';
    (rows||[]).forEach(function(r){h+='<tr>';r.forEach(function(v){h+='<td>'+(v===null?'<em>NULL</em>':esc(v))+'</td>';});h+='</tr>';});
    return h+'</tbody></table></div>';
  }
  /* ---- Python practice: hub list + per-problem ---- */
  var pyDataEl=document.getElementById('py-data');
  var probEl=document.getElementById('problem-config');
  var pyWorker=null, pySeq=0, pyPending={};
  function getPyWorker(){
    if(pyWorker)return pyWorker;
    pyWorker=new Worker('/js/py-worker.js',{type:'module'});
    pyWorker.onmessage=function(e){var d=e.data;
      if(d.type==='ready'){var el=document.getElementById('py-status');if(el)el.textContent='Python ready (runs in your browser).';return;}
      if(d.type==='fatal'){var el2=document.getElementById('py-status');if(el2)el2.textContent='Python engine failed to load — check connection and reload.';return;}
      var cb=pyPending[d.id]; if(cb){delete pyPending[d.id];cb(d);}};
    return pyWorker;
  }
  function runPython(code,fn,tests){
    return new Promise(function(resolve){
      var id=++pySeq; pyPending[id]=resolve;
      getPyWorker().postMessage({id:id,code:code,fn:fn,tests:tests});
      setTimeout(function(){if(pyPending[id]){delete pyPending[id];
        resolve({error:'Timed out after 15s — check for an infinite loop.',tests:[],out:''});
        if(pyWorker){pyWorker.terminate();pyWorker=null;}}},15000);
    });
  }
  function pyResultHtml(d,total){
    if(d.error)return '<p class="sql-status err">'+esc(d.error)+'</p>'+(d.out?'<pre><code>'+esc(d.out)+'</code></pre>':'');
    var passed=d.tests.filter(function(t){return t.ok;}).length;
    var h='<p class="sql-status '+(passed===total?'ok':'err')+'">'+passed+' / '+total+' tests passed'+(passed===total?' ✓':'')+'</p>';
    d.tests.forEach(function(t,i){
      h+='<p class="sql-status '+(t.ok?'ok':'err')+'">Test '+(i+1)+(t.ok?' ✓':' ✗')+' · input: '+esc(t.input)+
         (t.ok?'':'<br>expected: '+esc(t.want)+'<br>got: '+esc(t.got))+'</p>';});
    if(d.out)h+='<pre><code>'+esc(d.out)+'</code></pre>';
    return h;
  }
  function pythonPanel(q,panel){
    var solved=lsGet('prep-py-solved',{});
    var draft=''; try{draft=localStorage.getItem('prep-py-draft-'+q.id)||'';}catch(e){}
    panel.innerHTML=
      '<p class="kicker">'+esc(q.topic)+' · '+esc(q.difficulty)+(solved[q.id]?' · solved ✓':'')+'</p>'+
      '<h2>'+esc(q.title)+'</h2><p class="prompt">'+esc(q.prompt)+'</p>'+
      '<p class="sql-keys"><a href="/prep/python/'+q.slug+'/">Open full problem page</a> · <span data-solve-count="python:'+q.id+'"></span></p>'+
      '<p class="section-label">Example</p><pre><code>'+esc(q.function_name+'('+q.sample.args.map(function(a){return JSON.stringify(a);}).join(', ')+')\n# returns '+JSON.stringify(q.sample.expected))+'</code></pre>'+
      '<p class="section-label">Your code</p>'+
      '<div class="editor-wrap"><div class="line-numbers" id="py-editor-lines">1</div>'+
      '<textarea class="sql-editor" id="py-editor" spellcheck="false" aria-label="Python editor">'+esc(draft||q.starter_code)+'</textarea></div>'+
      '<div class="sql-actions"><button type="button" class="sql-btn sql-btn-run" id="py-run">Run tests</button>'+
      '<span class="sql-keys" id="py-status">Python loads on first run (Pyodide, in your browser) · Ctrl/Cmd+Enter</span></div>'+
      '<div class="sql-result" id="py-result" aria-live="polite"></div>'+
      '<details><summary>Hint</summary><div class="detail-body"><p>'+esc(q.hint)+'</p></div></details>'+
      '<details><summary>Show solution + explanation</summary><div class="detail-body"><pre><code>'+esc(q.solution_code)+'</code></pre><p>'+esc(q.explanation)+'</p></div></details>';
    var editor=document.getElementById('py-editor'); wireEditor(editor);
    editor.addEventListener('input',function(){try{localStorage.setItem('prep-py-draft-'+q.id,editor.value);}catch(e){}});
    function go(){
      var btn=document.getElementById('py-run');var res=document.getElementById('py-result');
      btn.disabled=true;res.innerHTML='<p class="sql-status">Running tests in your browser…</p>';
      var tests=q.tests.map(function(t){return [t.args,t.expected];});
      runPython(editor.value,q.function_name,tests).then(function(d){
        res.innerHTML=pyResultHtml(d,tests.length);btn.disabled=false;
        var passed=d.tests&&d.tests.filter(function(t){return t.ok;}).length;
        if(passed===tests.length){
          var s=lsGet('prep-py-solved',{});s[q.id]=true;lsSet('prep-py-solved',s);
          window.__prepSolved('python',q.id);
          var el=document.getElementById('py-progress');
          if(el&&window.__pyTotal)el.innerHTML='Solved <strong>'+Object.keys(s).length+' / '+window.__pyTotal+'</strong> — progress saved in your browser.';
        }
      });
    }
    document.getElementById('py-run').addEventListener('click',go);
    editor.addEventListener('keydown',function(e){if((e.ctrlKey||e.metaKey)&&e.key==='Enter'){e.preventDefault();go();}});
  }
  if(pyDataEl){
    var bank; try{bank=JSON.parse(pyDataEl.textContent);}catch(e){bank=null;}
    if(bank&&bank.questions){
      var qs=bank.questions; window.__pyTotal=qs.length;
      var listEl=document.getElementById('py-list-items'), panel=document.getElementById('py-panel');
      var solved0=lsGet('prep-py-solved',{});
      var prog=document.getElementById('py-progress');
      if(prog)prog.innerHTML='Solved <strong>'+qs.filter(function(q){return solved0[q.id];}).length+' / '+qs.length+'</strong> — progress saved in your browser, no account needed.';
      function renderPyList(txt,diff){
        listEl.innerHTML='';
        qs.forEach(function(q){
          if(diff&&diff!=='all'&&q.difficulty!==diff)return;
          if(txt&&(q.title+' '+q.topic).toLowerCase().indexOf(txt)===-1)return;
          var b=document.createElement('button');b.type='button';b.className='sql-list-item';
          var s=lsGet('prep-py-solved',{});
          b.innerHTML=(s[q.id]?'<span class="done">✓</span> ':'')+esc(q.title)+'<span class="li-meta">'+esc(q.topic)+' · '+esc(q.difficulty)+'</span>';
          b.addEventListener('click',function(){pythonPanel(q,panel);});
          listEl.appendChild(b);});
        if(!listEl.children.length)listEl.innerHTML='<p class="filter-count">No questions match.</p>';
      }
      var search=document.getElementById('py-search');
      function curTxt(){return search?search.value.trim().toLowerCase():'';}
      function curDiff(){var el=document.querySelector('[data-py-diff][aria-pressed="true"]');return el?el.dataset.pyDiff:'all';}
      if(search)search.addEventListener('input',function(){renderPyList(curTxt(),curDiff());});
      document.querySelectorAll('[data-py-diff]').forEach(function(b){b.addEventListener('click',function(){
        document.querySelectorAll('[data-py-diff]').forEach(function(x){x.setAttribute('aria-pressed',x===b?'true':'false');});
        renderPyList(curTxt(),curDiff());});});
      renderPyList('','all');
      var start=qs[0];
      if(location.hash){var hid=location.hash.slice(1);qs.forEach(function(q){if(q.id===hid||q.slug===hid)start=q;});}
      pythonPanel(start,panel);
    }
  }
  /* ---- per-problem page ---- */
  if(probEl){
    var cfg; try{cfg=JSON.parse(probEl.textContent);}catch(e){cfg=null;}
    if(cfg){
      var editor=document.getElementById('prob-editor');
      var result=document.getElementById('prob-result');
      var runBtn=document.getElementById('prob-run'), checkBtn=document.getElementById('prob-check');
      if(editor){
        wireEditor(editor);
        var draftKey='prep-'+cfg.kind+'-draft-'+cfg.id;
        try{var d0=localStorage.getItem(draftKey); if(d0)editor.value=d0;}catch(e){}
        editor.addEventListener('input',function(){try{localStorage.setItem(draftKey,editor.value);}catch(e){}});
        editor.addEventListener('keydown',function(e){if((e.ctrlKey||e.metaKey)&&e.key==='Enter'){e.preventDefault();go(false);}});
      }
      var sqlWorker=null,sqlSeq=0,sqlPending={};
      function getSqlWorker(){
        if(sqlWorker)return sqlWorker;
        sqlWorker=new Worker('/js/sql-worker.js',{type:'module'});
        sqlWorker.onmessage=function(e){var d=e.data;
          if(d.type==='ready'||d.type==='fatal')return;
          var cb=sqlPending[d.id];if(cb){delete sqlPending[d.id];cb(d);}};
        return sqlWorker;
      }
      function rowsEqual(a,b,ordered){
        function canon(rows){return rows.map(function(r){return JSON.stringify(r.map(function(v){
          var n=Number(v);return (v!==null&&v!==''&&!isNaN(n)&&String(v).trim()!=='')?Math.round(n*1e6)/1e6:v;}));});}
        var x=canon(a||[]),y=canon(b||[]);
        if(!ordered){x.sort();y.sort();}
        return JSON.stringify(x)===JSON.stringify(y);
      }
      function diffReason(got,exp,ordered,hidden){
        if(got.fields.length!==exp.columns.length)return 'wrong number of columns: you returned '+got.fields.length+(hidden?'':' , expected '+exp.columns.length+' ('+exp.columns.join(', ')+')');
        if(got.fields.map(function(f){return String(f).toLowerCase();}).join('|')!==exp.columns.map(function(f){return String(f).toLowerCase();}).join('|'))return 'column names differ: expected '+exp.columns.join(', ');
        if(got.rows.length!==exp.rows.length)return 'wrong number of rows'+(hidden?'':': you returned '+got.rows.length+', expected '+exp.rows.length);
        if(rowsEqual(got.rows,exp.rows,false)&&ordered)return 'right rows, wrong order — check your ORDER BY';
        return 'different values from the expected output';
      }
      function markSolved(){
        var key=cfg.kind==='python'?'prep-py-solved':'prep-sql-solved';
        var s=lsGet(key,{});s[cfg.id]=true;lsSet(key,s);
        window.__prepSolved(cfg.kind,cfg.id);
      }
      function go(check){
        if(!editor)return;
        var code=editor.value.trim();
        if(!code){result.innerHTML='<p class="sql-status err">Write some code first.</p>';return;}
        if(runBtn)runBtn.disabled=true; if(checkBtn)checkBtn.disabled=true;
        result.innerHTML='<p class="sql-status">Running…</p>';
        function done(html){result.innerHTML=html;if(runBtn)runBtn.disabled=false;if(checkBtn)checkBtn.disabled=false;}
        if(cfg.kind==='python'){
          var tests=cfg.tests.map(function(t){return [t.args,t.expected];});
          runPython(code,cfg.function_name,tests).then(function(d){
            var passed=d.tests?d.tests.filter(function(t){return t.ok;}).length:0;
            if(passed===tests.length)markSolved();
            done(pyResultHtml(d,tests.length));});
          return;
        }
        if(cfg.engine==='pglite'){
          var id=++sqlSeq;
          sqlPending[id]=function(d){
            if(d.error){done('<p class="sql-status err">'+esc(d.error)+'</p>');return;}
            if(!check){done('<p class="sql-status ok">'+(d.shown.rows.length)+' row(s) · PostgreSQL in your browser</p>'+tableHtml(d.shown.fields,d.shown.rows));return;}
            var okShown=rowsEqual(d.shown.rows,d.expected.rows,cfg.ordered);
            var okHidden=rowsEqual(d.hidden.rows,d.hiddenExpected.rows,cfg.ordered);
            if(okShown&&okHidden){markSolved();
              done('<p class="sql-status ok">Correct ✓ — including hidden rows (ties, NULLs, new values).</p>'+tableHtml(d.shown.fields,d.shown.rows));}
            else if(okShown){done('<p class="sql-status err">Not quite — matches the sample, but fails on hidden test data ('+diffReason(d.hidden,d.hiddenExpected,cfg.ordered,true)+'). Think ties, NULLs and duplicates.</p>'+tableHtml(d.shown.fields,d.shown.rows));}
            else{done('<p class="sql-status err">Not quite — '+diffReason(d.shown,d.expected,cfg.ordered,false)+'.</p>'+tableHtml(d.shown.fields,d.shown.rows));}
          };
          getSqlWorker().postMessage({id:id,setup:cfg.setup,extra:cfg.extra||'',sql:code,solution:check?cfg.solution:null});
          setTimeout(function(){if(sqlPending[id]){delete sqlPending[id];done('<p class="sql-status err">Timed out loading/running PostgreSQL in browser — reload and retry.</p>');}},30000);
          return;
        }
        /* oracle sqlite */
        fetch(API+(check?'/api/sql/check':'/api/sql/run'),{method:'POST',headers:{'Content-Type':'application/json'},
          body:JSON.stringify({question_id:cfg.id,sql:code})})
          .then(function(r){return r.json();})
          .then(function(d){
            if(d.error){done('<p class="sql-status err">'+esc(d.error)+'</p>');return;}
            var head='';
            if(check){head=d.correct?'<p class="sql-status ok">Correct ✓ — including hidden test data.</p>':'<p class="sql-status err">'+esc(d.message||'Not quite.')+'</p>';
              if(d.correct)markSolved();}
            else head='<p class="sql-status ok">'+d.row_count+' row(s)'+(d.duration_ms!=null?' · '+d.duration_ms+' ms':'')+'</p>';
            done(head+tableHtml(d.columns,d.rows));})
          .catch(function(){done('<p class="sql-status err">Could not reach the prep server — draft saved, retry in a minute.</p>');});
      }
      if(runBtn)runBtn.addEventListener('click',function(){go(false);});
      if(checkBtn)checkBtn.addEventListener('click',function(){go(true);});
    }
  }
  /* ---- SQL mock test ---- */
  var mockBtn=document.getElementById('mock-start');
  if(mockBtn){
    var mockEl=document.getElementById('mock-area');
    mockBtn.addEventListener('click',function(){
      var dataEl=document.getElementById('sql-data'); if(!dataEl)return;
      var bank=JSON.parse(dataEl.textContent);
      var pool=bank.questions.filter(function(q){return q.engine!=='pglite';});
      var picks=pool.slice().sort(function(){return Math.random()-0.5;}).slice(0,10);
      var idx=0,score=0,results=[],start=Date.now(),limit=30*60;
      mockBtn.disabled=true;
      function fmt(s){var m=Math.floor(s/60),x=s%60;return m+':'+(x<10?'0':'')+x;}
      var timer=setInterval(function(){
        var left=limit-Math.floor((Date.now()-start)/1000);
        var t=document.getElementById('mock-timer');
        if(t)t.textContent='Time left '+fmt(Math.max(left,0));
        if(left<=0){clearInterval(timer);finish();}
      },1000);
      function show(){
        if(idx>=picks.length){clearInterval(timer);finish();return;}
        var q=picks[idx];
        var schema=(q.tables||[]).map(function(t){
          return '<div class="schema-table"><p class="st-name">Table: '+esc(t.name)+'</p>'+tableHtml(t.columns,t.rows)+'</div>';}).join('');
        mockEl.innerHTML='<p class="kicker">Mock test · question '+(idx+1)+' / 10 · <span id="mock-timer"></span></p>'+
          '<h2>'+esc(q.title)+'</h2><p class="prompt">'+esc(q.prompt)+'</p>'+schema+
          '<p class="section-label">Expected output</p>'+tableHtml(q.expected.columns,q.expected.rows)+
          '<div class="editor-wrap"><div class="line-numbers" id="mock-editor-lines">1</div>'+
          '<textarea class="sql-editor" id="mock-editor" spellcheck="false" aria-label="Mock SQL editor"></textarea></div>'+
          '<div class="sql-actions"><button type="button" class="sql-btn sql-btn-run" id="mock-submit">Submit & next</button>'+
          '<button type="button" class="sql-btn sql-btn-ghost" id="mock-skip">Skip</button></div>'+
          '<div class="sql-result" id="mock-result"></div>';
        var ed=document.getElementById('mock-editor');wireEditor(ed);ed.focus();
        document.getElementById('mock-skip').addEventListener('click',function(){
          results.push({q:q,ok:false,sql:ed.value});idx++;show();});
        document.getElementById('mock-submit').addEventListener('click',function(){
          var btn=this;btn.disabled=true;
          fetch(API+'/api/sql/check',{method:'POST',headers:{'Content-Type':'application/json'},
            body:JSON.stringify({question_id:q.id,sql:ed.value})})
            .then(function(r){return r.json();})
            .then(function(d){
              var ok=!!d.correct; if(ok){score++;window.__prepSolved('sql',q.id);
                var s=lsGet('prep-sql-solved',{});s[q.id]=true;lsSet('prep-sql-solved',s);}
              results.push({q:q,ok:ok,sql:ed.value});idx++;show();})
            .catch(function(){results.push({q:q,ok:false,sql:ed.value});idx++;show();});
        });
      }
      function finish(){
        mockBtn.disabled=false;
        var mins=Math.round((Date.now()-start)/60000);
        var h='<p class="kicker">Mock test complete</p><h2>Score: '+score+' / 10</h2>'+
          '<p class="prompt">Time taken about '+mins+' minute(s). Review each question below — read the solution even for the ones you got right.</p>';
        results.forEach(function(r,i){
          h+='<details '+(r.ok?'':'open')+'><summary>'+(r.ok?'✓':'✗')+' '+(i+1)+'. '+esc(r.q.title)+' ('+esc(r.q.difficulty)+')</summary>'+
             '<div class="detail-body"><p>'+esc(r.q.prompt)+'</p>'+
             (r.sql?'<p class="section-label">Your query</p><pre><code>'+esc(r.sql)+'</code></pre>':'<p>Skipped.</p>')+
             '<p class="section-label">Solution</p><pre><code>'+esc(r.q.solution_sql)+'</code></pre><p>'+esc(r.q.explanation||'')+'</p>'+
             '<p><a href="/prep/sql/'+r.q.slug+'/">Open full problem page</a></p></div></details>';});
        mockEl.innerHTML=h;
        mockEl.scrollIntoView({behavior:'smooth'});
      }
      show();
      mockEl.scrollIntoView({behavior:'smooth'});
    });
  }
  /* ---- progress page ---- */
  var progEl=document.getElementById('progress-area');
  if(progEl){
    var sqlSolved=lsGet('prep-sql-solved',{}), pySolved=lsGet('prep-py-solved',{});
    var sqlTotal=parseInt(progEl.dataset.sqlTotal||'0',10), pyTotal=parseInt(progEl.dataset.pyTotal||'0',10);
    var days=lsGet('prep-activity-days',[]).sort();
    var streak=0; var d=new Date();
    function iso(dt){return dt.toLocaleDateString('en-CA',{timeZone:'Asia/Kolkata'});}
    if(days.indexOf(iso(d))===-1)d.setDate(d.getDate()-1);
    while(days.indexOf(iso(d))!==-1){streak++;d.setDate(d.getDate()-1);}
    var sqlN=Object.keys(sqlSolved).length, pyN=Object.keys(pySolved).length;
    var next = sqlN<10 ? ['SQL practice','/prep/sql/','Get to 10 solved SQL problems — window functions and dedup first.']
      : pyN<8 ? ['Python practice','/prep/python/','Get to 8 solved Python problems — dicts, generators, bad-input handling.']
      : sqlN<30 ? ['SQL mock test','/prep/sql/#mock','Timed 10-question mock. Aim 7+ before interviews.']
      : ['Scenarios + companies','/prep/scenarios/','Scenario frameworks and your target company page, out loud.'];
    progEl.innerHTML=
      '<div class="prep-hero-stats">'+
      '<span class="stat-chip">SQL solved <strong>'+sqlN+' / '+sqlTotal+'</strong></span>'+
      '<span class="stat-chip">Python solved <strong>'+pyN+' / '+pyTotal+'</strong></span>'+
      '<span class="stat-chip">Day streak <strong>'+streak+'</strong></span>'+
      '<span class="stat-chip">Active days <strong>'+days.length+'</strong></span></div>'+
      '<div class="daily-card"><p class="d-label">Next recommended step</p>'+
      '<p class="d-q">'+esc(next[0])+'</p><p class="d-meta">'+esc(next[2])+'</p>'+
      '<p><a class="btn btn-primary" href="'+next[1]+'">Continue</a> '+
      '<a class="btn btn-ghost" href="/prep/#daily-question">Question of the day</a></p></div>'+
      '<p class="filter-count">Progress lives only in this browser (localStorage) — no account, nothing uploaded except anonymous solve counts.</p>';
  }
})();
