/* Prep tools: all client-side. No network calls with user data. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  function num(id) { var e = $(id); if (!e) return 0; var v = parseFloat(e.value); return isNaN(v) ? 0 : v; }
  function inr(v) { return '₹' + Math.round(v).toLocaleString('en-IN'); }
  function funnel(a) { if (window.gtag) gtag('event', 'funnel_click', { link: a }); }
  document.querySelectorAll('[data-funnel]').forEach(function (a) {
    a.addEventListener('click', function () { funnel(a.getAttribute('data-funnel')); });
  });
  /* shared in-hand estimate: basic 40% CTC, PF 12% basic in CTC, gratuity 4.81% basic, PT 200, new regime FY25-26 */
  function inHand(ctc, varPct) {
    var basic = ctc * 0.4, pf = basic * 0.12, grat = basic * 0.0481, variable = ctc * (varPct || 0) / 100;
    var fixed = Math.max(ctc - pf - grat - variable, 0);
    var taxable = Math.max(fixed + variable - 75000, 0);
    var slabs = [[400000,0],[800000,.05],[1200000,.10],[1600000,.15],[2000000,.20],[2400000,.25],[Infinity,.30]];
    var tax = 0, prev = 0;
    slabs.forEach(function (s) { if (taxable > prev) tax += (Math.min(taxable, s[0]) - prev) * s[1]; prev = s[0]; });
    if (taxable <= 1200000) tax = Math.max(tax - Math.min(tax, 60000), 0);
    else tax = Math.min(tax, taxable - 1200000);
    tax *= 1.04;
    return { monthly: fixed / 12 - pf / 12 - 200 - tax / 12, annual: fixed + variable - pf - 2400 - tax, tax: tax, fixed: fixed };
  }
  window.__inHand = inHand;

  /* hike calculator */
  if ($('hike-old')) {
    var hike = function () {
      var o = num('hike-old'), n = num('hike-new');
      var pct = o ? (n - o) / o * 100 : 0;
      var io = inHand(o, num('hike-old-var')), inw = inHand(n, num('hike-new-var'));
      $('hike-out').innerHTML = '<p class="sal-headline">' + pct.toFixed(1) + '% hike</p>' +
        '<p>Monthly in-hand: ' + inr(io.monthly) + ' → <strong>' + inr(inw.monthly) + '</strong> (' +
        (inw.monthly >= io.monthly ? '+' : '') + inr(inw.monthly - io.monthly) + '/month, ' +
        inr(inw.annual - io.annual) + '/year after tax).</p>' +
        '<p class="queued-note">Estimate: basic 40% of CTC, PF + gratuity inside CTC, new regime FY 2025-26. ' +
        'A ' + pct.toFixed(0) + '% CTC hike is not a ' + pct.toFixed(0) + '% in-hand hike — tax and PF take their cut first.</p>';
    };
    ['hike-old','hike-new','hike-old-var','hike-new-var'].forEach(function (id) { $(id).addEventListener('input', hike); });
    hike();
  }
  /* notice period */
  if ($('notice-date')) {
    var notice = function () {
      var d = $('notice-date').value; if (!d) return;
      var start = new Date(d + 'T00:00:00'), days = num('notice-days'), leave = num('notice-leave');
      var lwd = new Date(start.getTime() + (days - 1) * 86400000);
      var adj = new Date(start.getTime() + Math.max(days - leave - 1, 0) * 86400000);
      var monthly = num('notice-salary');
      var buyout = monthly / 30 * Math.max(days - leave, 0);
      var fmt = function (x) { return x.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }); };
      $('notice-out').innerHTML = '<p class="sal-headline">Last working day: ' + fmt(lwd) + '</p>' +
        '<p>Counting the resignation date as day 1 of ' + days + ' calendar days. ' +
        (leave ? 'If ' + leave + ' leave days are adjusted against notice, last day could be <strong>' + fmt(adj) + '</strong> (only if your policy/HR allows it). ' : '') +
        'Estimated buyout for the full notice at ' + inr(monthly) + '/month gross: <strong>' + inr(buyout) + '</strong> ' +
        '(monthly gross ÷ 30 × notice days — companies vary: some use basic only, some fixed pay).</p>';
    };
    ['notice-date','notice-days','notice-leave','notice-salary'].forEach(function (id) { $(id).addEventListener('input', notice); $(id).addEventListener('change', notice); });
    notice();
  }
  /* offer comparison */
  if ($('offer-a-ctc')) {
    var offer = function () {
      function side(p) {
        var ctc = num(p + '-ctc'), varPct = num(p + '-var'), join = num(p + '-join');
        var ih = inHand(ctc, varPct);
        return { ctc: ctc, monthly: ih.monthly, annual: ih.annual, year1: ih.annual + join, join: join };
      }
      var a = side('offer-a'), b = side('offer-b');
      var win = function (x, y) { return x === y ? 'tie' : (x > y ? 'Offer A' : 'Offer B'); };
      $('offer-out').innerHTML =
        '<div class="result-scroll"><table><thead><tr><th></th><th>Offer A</th><th>Offer B</th></tr></thead><tbody>' +
        '<tr><td>CTC</td><td>' + inr(a.ctc) + '</td><td>' + inr(b.ctc) + '</td></tr>' +
        '<tr><td>Monthly in-hand (est.)</td><td>' + inr(a.monthly) + '</td><td>' + inr(b.monthly) + '</td></tr>' +
        '<tr><td>Recurring annual in-hand</td><td>' + inr(a.annual) + '</td><td>' + inr(b.annual) + '</td></tr>' +
        '<tr><td>Year 1 incl. joining bonus</td><td>' + inr(a.year1) + '</td><td>' + inr(b.year1) + '</td></tr>' +
        '</tbody></table></div>' +
        '<p><strong>Verdict:</strong> Year 1 winner: ' + win(a.year1, b.year1) + '. Recurring winner: ' + win(a.annual, b.annual) +
        '. Joining bonus is one-time — judge the switch on recurring in-hand, then negotiate the gap.</p>';
      var q = new URLSearchParams({ a: num('offer-a-ctc'), av: num('offer-a-var'), aj: num('offer-a-join'),
        b: num('offer-b-ctc'), bv: num('offer-b-var'), bj: num('offer-b-join') });
      $('offer-share').href = location.pathname + '?' + q.toString();
    };
    var params = new URLSearchParams(location.search);
    [['a','offer-a-ctc'],['av','offer-a-var'],['aj','offer-a-join'],['b','offer-b-ctc'],['bv','offer-b-var'],['bj','offer-b-join']]
      .forEach(function (m) { if (params.get(m[0])) $(m[1]).value = params.get(m[0]); });
    ['offer-a-ctc','offer-a-var','offer-a-join','offer-b-ctc','offer-b-var','offer-b-join']
      .forEach(function (id) { $(id).addEventListener('input', offer); });
    offer();
  }
  /* spark executor calculator */
  if ($('spark-data')) {
    var spark = function () {
      var dataGB = num('spark-data'), cores = Math.max(num('spark-cores'), 1), execMem = num('spark-mem');
      var partitions = Math.max(Math.ceil(dataGB * 1024 / 128), cores * 2);
      var parallelTasks = cores;
      var waves = Math.ceil(partitions / parallelTasks);
      var shuffleGB = dataGB * num('spark-shuffle') / 100;
      $('spark-out').innerHTML =
        '<p class="sal-headline">' + partitions.toLocaleString('en-IN') + ' partitions · ~' + waves + ' waves</p>' +
        '<ul><li>Target partition size ~128 MB → partitions = ceil(' + dataGB + ' GB × 1024 ÷ 128) = ' + partitions.toLocaleString('en-IN') + ' (also at least 2× total cores for parallelism).</li>' +
        '<li>Total cores ' + cores + ' run ' + cores + ' tasks at once → waves = ceil(partitions ÷ cores) = ' + waves + '. Aim for 2–4 waves per stage; 1 wave risks stragglers, 20+ wastes scheduling.</li>' +
        '<li>Shuffle estimate at ' + num('spark-shuffle') + '% of input: ~' + shuffleGB.toFixed(1) + ' GB written + read across the network. Set spark.sql.shuffle.partitions near the partition count above, not the default 200, for large data.</li>' +
        '<li>Executor memory ' + execMem + ' GB: keep ~10% + 384 MB overhead outside the heap; if tasks spill, raise memory or partition count before adding executors.</li></ul>' +
        '<p class="queued-note">Rule-of-thumb sizing, not a guarantee — skew breaks every average here. Check the Spark UI task distribution after the first run.</p>';
    };
    ['spark-data','spark-cores','spark-mem','spark-shuffle'].forEach(function (id) { $(id).addEventListener('input', spark); });
    spark();
  }
  /* csv to sql */
  if ($('csv-in')) {
    var csv = function () {
      var text = $('csv-in').value.trim(), table = ($('csv-table').value || 'my_table').replace(/[^A-Za-z0-9_]/g, '_');
      var dialect = $('csv-dialect').value;
      if (!text) { $('csv-out').textContent = ''; return; }
      var lines = text.split(/\r?\n/).filter(function (l) { return l.trim(); });
      function split(line) {
        var out = [], cur = '', q = false;
        for (var i = 0; i < line.length; i++) {
          var c = line[i];
          if (c === '"') { if (q && line[i+1] === '"') { cur += '"'; i++; } else q = !q; }
          else if (c === ',' && !q) { out.push(cur); cur = ''; }
          else cur += c;
        }
        out.push(cur); return out.map(function (x) { return x.trim(); });
      }
      var header = split(lines[0]).map(function (h) { return h.replace(/[^A-Za-z0-9_]/g, '_').toLowerCase(); });
      var rows = lines.slice(1).map(split);
      function infer(col) {
        var vals = rows.map(function (r) { return r[col]; }).filter(function (v) { return v !== '' && v != null; });
        if (vals.length && vals.every(function (v) { return /^-?\d+$/.test(v); })) return dialect === 'postgres' ? 'BIGINT' : 'BIGINT';
        if (vals.length && vals.every(function (v) { return /^-?\d*\.?\d+$/.test(v); })) return 'DOUBLE';
        if (vals.length && vals.every(function (v) { return /^\d{4}-\d{2}-\d{2}/.test(v); })) return 'DATE';
        return dialect === 'mysql' ? 'VARCHAR(255)' : 'TEXT';
      }
      var types = header.map(function (_, i) { return infer(i); });
      var ddl = 'CREATE TABLE ' + table + ' (\n' + header.map(function (h, i) { return '  ' + h + ' ' + types[i]; }).join(',\n') + '\n);';
      function lit(v, t) {
        if (v === '' || v == null) return 'NULL';
        if (t === 'BIGINT' || t === 'DOUBLE') return v;
        return "'" + String(v).replace(/'/g, "''") + "'";
      }
      var inserts = rows.map(function (r) {
        return 'INSERT INTO ' + table + ' VALUES (' + header.map(function (_, i) { return lit(r[i], types[i]); }).join(', ') + ');';
      }).join('\n');
      $('csv-out').textContent = ddl + '\n\n' + inserts;
    };
    ['csv-in','csv-table','csv-dialect'].forEach(function (id) { $(id).addEventListener('input', csv); $(id).addEventListener('change', csv); });
    csv();
  }
  /* sql explainer */
  if ($('explain-in')) {
    var explain = function () {
      var sql = $('explain-in').value.trim();
      if (!sql) { $('explain-out').innerHTML = ''; return; }
      var clauses = [
        [/\bWITH\b/i, 'WITH (CTE): defines named subqueries first, so the main query reads like steps.'],
        [/\bSELECT\b/i, 'SELECT: the columns/expressions the result will contain.'],
        [/\bFROM\b/i, 'FROM: the main table rows are read from.'],
        [/\bJOIN\b/i, 'JOIN: combines rows from another table on a matching key — watch for fanout (row multiplication) when the join key is not unique.'],
        [/\bWHERE\b/i, 'WHERE: filters rows before grouping. Conditions on aggregates do not belong here.'],
        [/\bGROUP BY\b/i, 'GROUP BY: collapses rows into groups; every non-aggregated SELECT column should appear here.'],
        [/\bHAVING\b/i, 'HAVING: filters groups after aggregation (e.g. HAVING COUNT(*) > 1).'],
        [/\bOVER\s*\(/i, 'Window function (OVER): computes across related rows without collapsing them — ranking, running totals, lag/lead.'],
        [/\bORDER BY\b/i, 'ORDER BY: sorts the final result. Without it, row order is not guaranteed.'],
        [/\bLIMIT\b/i, 'LIMIT: caps returned rows — with ORDER BY it means top-N; without, an arbitrary subset.'],
        [/\bDISTINCT\b/i, 'DISTINCT: removes duplicate result rows — often a sign a join fanned out.'],
        [/\bCASE\b/i, 'CASE: conditional logic inside the query, evaluated per row.'],
        [/\bUNION\b/i, 'UNION: stacks result sets; UNION removes duplicates (extra sort), UNION ALL keeps them.']
      ];
      var found = clauses.filter(function (c) { return c[0].test(sql); });
      var order = ['FROM/JOIN → WHERE → GROUP BY → HAVING → SELECT → DISTINCT → ORDER BY → LIMIT'];
      $('explain-out').innerHTML = '<p><strong>Logical execution order:</strong> ' + order[0] + ' (not the order you wrote it).</p><ul>' +
        found.map(function (c) { return '<li>' + c[1] + '</li>'; }).join('') + '</ul>' +
        '<p class="queued-note">Clause-level explainer with honest limits: it does not parse nested subqueries, validate syntax, or know your schema. For the real plan, run EXPLAIN in your engine.</p>';
    };
    $('explain-in').addEventListener('input', explain); explain();
  }
  /* resume checker */
  if ($('resume-in')) {
    var SKILLS = ['sql','python','pyspark','spark','databricks','aws','azure','gcp','airflow','kafka','snowflake','delta lake','etl','data modeling','dbt','hadoop','hive','redshift','bigquery','glue','emr','s3','docker','kubernetes','ci/cd','git','linux','scala','java','streaming','cdc','data quality','unity catalog'];
    var resume = function () {
      var text = $('resume-in').value;
      if (text.trim().length < 50) { $('resume-out').innerHTML = '<p>Paste your resume text above — it never leaves your browser.</p>'; return; }
      var lower = text.toLowerCase();
      var found = SKILLS.filter(function (s) { return lower.indexOf(s) >= 0; });
      var missing = SKILLS.filter(function (s) { return lower.indexOf(s) < 0; });
      var numbers = (text.match(/\d+(\.\d+)?\s*(%|x|tb|gb|million|billion|k\b|hours?|mins?|seconds?)/gi) || []).length;
      var weak = text.split(/\n/).filter(function (l) { return /responsible for|worked on|involved in|helped with/i.test(l); });
      $('resume-out').innerHTML =
        '<p><strong>DE skills found (' + found.length + '):</strong> ' + (found.join(', ') || 'none detected') + '</p>' +
        '<p><strong>Not mentioned:</strong> ' + missing.slice(0, 14).join(', ') + ' — add only what you can defend in an interview.</p>' +
        '<p><strong>Quantified impact markers:</strong> ' + numbers + (numbers < 5 ? ' — thin. Add scale numbers: rows/day, TB, latency, cost, SLA, % improvement.' : ' — good density.') + '</p>' +
        (weak.length ? '<p><strong>Weak lines to rewrite with action + result:</strong></p><ul>' + weak.slice(0, 5).map(function (l) { return '<li>' + l.trim().slice(0, 140) + '</li>'; }).join('') + '</ul>' : '<p>No weak "responsible for" lines detected.</p>');
    };
    $('resume-in').addEventListener('input', resume); resume();
  }
  /* quiz pages (debug / pyspark practice): data in #quiz-data */
  var quizEl = $('quiz-data');
  if (quizEl) {
    var items = JSON.parse(quizEl.textContent), score = 0, answered = {};
    document.querySelectorAll('[data-quiz]').forEach(function (box) {
      var idx = +box.getAttribute('data-quiz'), item = items[idx];
      box.querySelectorAll('button[data-opt]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          if (answered[idx]) return; answered[idx] = true;
          var ok = +btn.getAttribute('data-opt') === item.correct_index;
          if (ok) score++;
          btn.classList.add(ok ? 'quiz-right' : 'quiz-wrong');
          var reveal = box.querySelector('.quiz-reveal'); if (reveal) reveal.hidden = false;
          var s = $('quiz-score');
          if (s) s.textContent = 'Score: ' + score + ' / ' + Object.keys(answered).length + ' answered (of ' + items.length + ')';
        });
      });
    });
  }
  /* daily plan generator */
  if ($('plan-date')) {
    var plan = function () {
      var d = $('plan-date').value; if (!d) return;
      var days = Math.max(Math.round((new Date(d) - new Date()) / 86400000), 1);
      var hours = num('plan-hours') || 2, level = $('plan-level').value;
      var tracks = level === 'beginner'
        ? [['SQL basics + easy problems','/prep/sql/'],['Python for DE','/prep/python/'],['SQL joins + aggregation','/prep/sql/'],['Data modeling','/prep/data-modeling/'],['PySpark basics','/prep/pyspark/'],['Databricks / AWS track','/prep/databricks/'],['Scenarios + mock test','/prep/scenarios/']]
        : [['SQL window functions + dedup','/prep/sql/'],['PySpark performance + skew','/prep/pyspark/'],['Databricks Delta + Unity Catalog','/prep/databricks/'],['Kafka + streaming','/prep/kafka/'],['Real questions by company','/prep/companies/'],['Scenarios out loud','/prep/scenarios/'],['Mock test + revision','/prep/sql/']];
      var html = '<p><strong>' + days + ' days</strong> to your interview · ' + hours + ' h/day · ' + level + ' plan. Tick days off — saved in your browser.</p><ol>';
      var saved = {};
      try { saved = JSON.parse(localStorage.getItem('prep-plan-done') || '{}'); } catch (e) {}
      for (var i = 0; i < Math.min(days, 60); i++) {
        var t = tracks[i % tracks.length];
        var date = new Date(Date.now() + i * 86400000).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
        html += '<li><label><input type="checkbox" data-plan-day="' + i + '"' + (saved[i] ? ' checked' : '') + '> Day ' + (i + 1) + ' (' + date + '): <a href="' + t[1] + '">' + t[0] + '</a> — ' + hours + 'h: learn 40%, solve problems 40%, revise notes 20%.</label></li>';
      }
      html += '</ol>' + (days > 60 ? '<p>Showing first 60 days; the weekly cycle repeats with harder problems.</p>' : '');
      $('plan-out').innerHTML = html;
      document.querySelectorAll('[data-plan-day]').forEach(function (cb) {
        cb.addEventListener('change', function () {
          var s = {}; try { s = JSON.parse(localStorage.getItem('prep-plan-done') || '{}'); } catch (e) {}
          s[cb.getAttribute('data-plan-day')] = cb.checked;
          localStorage.setItem('prep-plan-done', JSON.stringify(s));
        });
      });
    };
    ['plan-date','plan-hours','plan-level'].forEach(function (id) { $(id).addEventListener('input', plan); $(id).addEventListener('change', plan); });
  }
  /* explain your project builder */
  if ($('proj-problem')) {
    var proj = function () {
      var v = function (id) { return $(id).value.trim(); };
      var parts = {
        problem: v('proj-problem'), sources: v('proj-sources'), volume: v('proj-volume'),
        tools: v('proj-tools'), flow: v('proj-flow'), reliability: v('proj-reliability'), result: v('proj-result')
      };
      var long = 'The problem: ' + (parts.problem || '[what business problem]') + '. ' +
        'Data came from ' + (parts.sources || '[sources]') + (parts.volume ? ', around ' + parts.volume : '') + '. ' +
        'I built it with ' + (parts.tools || '[tools]') + '. The flow was: ' + (parts.flow || '[ingest → transform → serve]') + '. ' +
        'For reliability: ' + (parts.reliability || '[idempotency, retries, data-quality checks, alerting]') + '. ' +
        'Result: ' + (parts.result || '[measurable outcome]') + '.';
      var short = (parts.problem || '[Problem]') + ' — built with ' + (parts.tools || '[tools]') +
        (parts.volume ? ' at ' + parts.volume + ' scale' : '') + '. ' + (parts.result || '[Result]') + '.';
      $('proj-out').innerHTML = '<p class="section-label">3-minute version</p><p>' + long + '</p>' +
        '<p class="section-label">60-second version</p><p>' + short + '</p>' +
        '<p><button type="button" class="sql-btn sql-btn-run" id="proj-copy">Copy 3-minute script</button></p>';
      $('proj-copy').addEventListener('click', function () {
        navigator.clipboard && navigator.clipboard.writeText(long);
        this.textContent = 'Copied';
      });
    };
    ['proj-problem','proj-sources','proj-volume','proj-tools','proj-flow','proj-reliability','proj-result']
      .forEach(function (id) { $(id).addEventListener('input', proj); });
    proj();
  }
})();
