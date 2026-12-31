/* ATS Resume Score Checker — 100% browser-only. Resume text never leaves the page. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  if (!$('ats-resume')) return;

  var SKILLS = [
    'sql','python','pyspark','apache spark','spark','databricks','delta lake','unity catalog','airflow','kafka',
    'aws','azure','gcp','google cloud','snowflake','bigquery','redshift','dbt','etl','elt','data modeling',
    'data warehouse','data lake','lakehouse','hadoop','hive','scala','java','docker','kubernetes','terraform',
    'ci/cd','git','linux','streaming','cdc','change data capture','data quality','data governance','glue','emr',
    's3','lambda','adf','azure data factory','synapse','data factory','fivetran','airbyte','dagster','prefect',
    'spark sql','structured streaming','parquet','avro','iceberg','hudi','presto','trino','duckdb','postgres',
    'postgresql','mysql','sql server','mongodb','cassandra','elasticsearch','redis','rest api','api','json',
    'machine learning','mlops','pandas','numpy','data pipelines','batch processing','real-time','orchestration',
    'schema design','dimensional modeling','star schema','scd','slowly changing','partitioning','clustering',
    'performance tuning','cost optimization','data lineage','catalog','pii','gdpr','agile','scrum','jira',
    'tableau','power bi','looker','excel','a/b testing','statistics','rag','llm','vector database','langchain',
    'kubernetes','jenkins','github actions','bash','shell scripting','regex','unit testing','data validation',
    'incremental load','full load','medallion','bronze','silver','gold','autoloader','auto loader','dlt',
    'lakeflow','workflows','jobs','clusters','photon','liquid clustering','z-order','vacuum','optimize'
  ];
  var VERBS = ['built','designed','developed','implemented','automated','optimized','optimised','reduced','increased',
    'improved','migrated','architected','led','delivered','launched','created','engineered','scaled','streamlined',
    'cut','saved','accelerated','eliminated','introduced','owned','drove','shipped','deployed','integrated',
    'refactored','monitored','debugged','resolved','achieved','generated','processed','ingested','transformed'];
  var WEAK = ['responsible for','worked on','involved in','helped with','assisted in','participated in','duties included','tasked with'];
  var SAMPLE_JD = 'Data Engineer — We are hiring a data engineer with strong SQL and Python, hands-on PySpark on Databricks, ' +
    'Delta Lake and Unity Catalog experience, Airflow orchestration, Kafka streaming, AWS (S3, Glue, EMR), dbt, ' +
    'data modeling and star schema design, CDC ingestion, data quality checks, CI/CD with Git, and performance tuning ' +
    'of large Spark jobs. Experience with Snowflake or BigQuery, Terraform and Docker is a plus.';

  var fileMeta = { name: '', type: 'pasted text', pages: 0, tables: 0, images: 0, scanned: false };

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
  function count(hay, needle) {
    var n = 0, i = 0;
    while ((i = hay.indexOf(needle, i)) >= 0) { n++; i += needle.length; }
    return n;
  }
  function hasSkill(lower, s) {
    if (s.length <= 3) return new RegExp('(^|[^a-z])' + s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '([^a-z]|$)').test(lower);
    return lower.indexOf(s) >= 0;
  }

  function analyze(text, jd) {
    var lower = text.toLowerCase();
    var words = (text.match(/\S+/g) || []).length;
    var lines = text.split(/\n/).map(function (l) { return l.trim(); }).filter(Boolean);
    var bullets = lines.filter(function (l) { return /^[•\-*▪·]/.test(l) || l.length > 60; });
    var fixes = []; // {impact, text}
    var parts = [];

    /* --- keywords --- */
    var kwScore, kwDetail, matched = [], missing = [];
    if (jd.trim().length > 80) {
      var jdLower = jd.toLowerCase();
      var jdSkills = SKILLS.filter(function (s) { return hasSkill(jdLower, s); })
        .map(function (s) { return { s: s, w: Math.min(3, count(jdLower, s)) }; })
        .sort(function (a, b) { return b.w - a.w; });
      var totalW = 0, gotW = 0;
      jdSkills.forEach(function (k) {
        totalW += k.w;
        if (hasSkill(lower, k.s)) { gotW += k.w; matched.push(k.s); } else missing.push(k.s);
      });
      kwScore = totalW ? Math.round(30 * gotW / totalW) : 15;
      kwDetail = matched.length + ' of ' + jdSkills.length + ' job-description skills found in your resume (weighted by how often the JD mentions them).';
      if (missing.length) fixes.push({ impact: 30 - kwScore, text: 'Add the missing JD skills you genuinely have — top gaps: ' + missing.slice(0, 6).join(', ') + '. Put them in Skills and in at least one experience bullet; never add skills you cannot defend in an interview.' });
      parts.push({ name: 'Keyword match vs job description', score: kwScore, max: 30, detail: kwDetail });
    } else {
      var core = ['sql','python','pyspark','databricks','aws','airflow','kafka','etl','data modeling','spark','delta lake','git','ci/cd','data quality','snowflake','dbt','azure','streaming','cdc','docker'];
      matched = core.filter(function (s) { return hasSkill(lower, s); });
      missing = core.filter(function (s) { return !hasSkill(lower, s); });
      kwScore = Math.round(20 * matched.length / core.length);
      kwDetail = matched.length + ' of ' + core.length + ' core data-engineer skills mentioned. Paste a job description above for a true keyword-match score.';
      if (missing.length) fixes.push({ impact: 20 - kwScore, text: 'Core DE skills not mentioned: ' + missing.slice(0, 6).join(', ') + ' — add only the ones you can defend in an interview.' });
      parts.push({ name: 'Data-engineer skill coverage', score: kwScore, max: 20, detail: kwDetail });
    }

    /* --- sections --- */
    var sections = [
      ['Summary / objective', /(summary|objective|profile|about me)/i],
      ['Experience', /(experience|employment|work history)/i],
      ['Skills', /(skills|technical skills|core competencies|tech stack)/i],
      ['Education', /(education|degree|b\.?tech|bachelor|master|university)/i],
      ['Projects', /(projects|portfolio)/i],
      ['Certifications', /(certification|certified|aws certified|azure certified)/i]
    ];
    var secFound = sections.filter(function (s) { return s[1].test(text); });
    var secMissing = sections.filter(function (s) { return !s[1].test(text); }).map(function (s) { return s[0]; });
    var secScore = Math.round(15 * secFound.length / sections.length);
    parts.push({ name: 'Standard sections', score: secScore, max: 15,
      detail: 'Found: ' + (secFound.map(function (s) { return s[0]; }).join(', ') || 'none') + (secMissing.length ? '. Missing: ' + secMissing.join(', ') + '.' : '.') });
    if (secMissing.length) fixes.push({ impact: 15 - secScore, text: 'Add standard section headings ATS parsers expect: ' + secMissing.join(', ') + '. Use plain words like "Experience" and "Skills", not creative titles.' });

    /* --- contact --- */
    var contact = [
      ['email', /[\w.+-]+@[\w-]+\.[\w.]+/], ['phone', /(\+?\d[\d\s\-()]{8,}\d)/],
      ['LinkedIn', /linkedin\.com/i], ['GitHub', /github\.com/i], ['location', /(india|bengaluru|bangalore|hyderabad|pune|mumbai|delhi|noida|gurgaon|chennai|remote)/i]
    ];
    var cFound = contact.filter(function (c) { return c[1].test(text); });
    var cMissing = contact.filter(function (c) { return !c[1].test(text); }).map(function (c) { return c[0]; });
    var cScore = Math.round(10 * cFound.length / contact.length);
    parts.push({ name: 'Contact details', score: cScore, max: 10,
      detail: 'Found: ' + (cFound.map(function (c) { return c[0]; }).join(', ') || 'none') + (cMissing.length ? '. Missing: ' + cMissing.join(', ') + '.' : '.') + ' Keep contact info in the body, not only in a header/footer — many parsers skip headers.' });
    if (cMissing.length) fixes.push({ impact: 10 - cScore, text: 'Add missing contact details: ' + cMissing.join(', ') + ' — in the resume body, not just the header/footer.' });

    /* --- quantified --- */
    var numbers = (text.match(/\d+(\.\d+)?\s*(%|x\b|tb|gb|mb|million|billion|crore|lakh|k\b|hours?|mins?|minutes?|seconds?|days?|rows|records|users|queries|pipelines|tables)/gi) || []).length;
    var money = (text.match(/(₹|\$|rs\.?|inr|usd)\s?\d/gi) || []).length;
    var qTotal = numbers + money;
    var qScore = Math.min(15, Math.round(qTotal * 1.5));
    var unquantified = bullets.filter(function (l) { return !/\d/.test(l); }).length;
    parts.push({ name: 'Quantified achievements', score: qScore, max: 15,
      detail: qTotal + ' impact numbers found (%, scale, time, money). ' + unquantified + ' of ' + bullets.length + ' long lines/bullets have no number at all.' });
    if (qScore < 12) fixes.push({ impact: 15 - qScore, text: 'Quantify more bullets — ' + unquantified + ' lines have no number. Add scale (rows/day, TB), latency, cost saved, SLA or % improvement. "Improved performance" is invisible; "cut runtime 45%" is not.' });

    /* --- verbs --- */
    var verbHits = VERBS.filter(function (v) { return new RegExp('(^|[^a-z])' + v + '([^a-z]|$)').test(lower); });
    var weakHits = WEAK.filter(function (w) { return lower.indexOf(w) >= 0; });
    var vScore = Math.max(0, Math.min(10, Math.round(verbHits.length * 1.2) - weakHits.length * 2));
    parts.push({ name: 'Action verbs', score: vScore, max: 10,
      detail: verbHits.length + ' strong action verbs found' + (weakHits.length ? '; weak phrases present: "' + weakHits.join('", "') + '".' : '; no weak "responsible for" phrases.') });
    if (weakHits.length) fixes.push({ impact: 6, text: 'Rewrite weak lines starting with "' + weakHits[0] + '" — start with a verb and end with a result: "Built X, which cut Y by Z%."' });
    else if (vScore < 8) fixes.push({ impact: 10 - vScore, text: 'Start more bullets with strong verbs: built, automated, migrated, reduced, scaled.' });

    /* --- length --- */
    var lenMax = jd.trim().length > 80 ? 10 : 15;
    var lenScore, lenDetail;
    if (words >= 350 && words <= 900) { lenScore = lenMax; lenDetail = words + ' words — in the healthy range for 1–2 pages.'; }
    else if (words < 350) { lenScore = Math.round(lenMax * words / 350); lenDetail = words + ' words — thin. ATS and recruiters both want more evidence: expand bullets with tools, scale and results.'; }
    else { lenScore = Math.max(3, lenMax - Math.round((words - 900) / 200)); lenDetail = words + ' words — long. Beyond ~2 pages, keyword density drops and recruiters skim. Cut oldest/least relevant detail.'; }
    if (fileMeta.pages) lenDetail += ' File has ' + fileMeta.pages + ' page' + (fileMeta.pages > 1 ? 's' : '') + '.';
    parts.push({ name: 'Length', score: lenScore, max: lenMax, detail: lenDetail });
    if (lenScore < lenMax - 2) fixes.push({ impact: lenMax - lenScore, text: words < 350 ? 'Your resume is thin (' + words + ' words). Add project detail, tools per role, and quantified results.' : 'Trim to ~2 pages (' + words + ' words now). Cut repetition and old, irrelevant roles.' });

    /* --- formatting risks --- */
    var fmtMax = jd.trim().length > 80 ? 10 : 15;
    var risks = [];
    if (fileMeta.scanned) risks.push('almost no extractable text — this looks like a scanned/image PDF, which most ATS cannot read at all');
    if (fileMeta.tables > 0) risks.push(fileMeta.tables + ' table(s) detected — many parsers scramble table cell order; use plain lines for skills/experience');
    if (fileMeta.images > 0) risks.push(fileMeta.images + ' image(s) detected — text inside images is invisible to ATS');
    if (/[★●◆■□▪▸►]/.test(text)) risks.push('decorative bullet/symbol characters that some parsers mangle — plain hyphens or • are safer');
    var dateStyles = [/jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec/i, /\d{1,2}\/\d{4}/, /\d{4}-\d{2}/].filter(function (r) { return r.test(text); }).length;
    if (dateStyles > 1) risks.push('mixed date formats — pick one style (e.g. Jan 2024 – Present) everywhere');
    if (!/(19|20)\d{2}/.test(text)) risks.push('no years/dates found — ATS cannot build your experience timeline');
    if (fileMeta.name && /(final|v\d|copy|new|updated|resume\s*\(\d)/i.test(fileMeta.name)) risks.push('file name "' + fileMeta.name + '" looks like a draft — rename to Firstname-Lastname-Resume.pdf');
    if (fileMeta.name && /\s{2,}|\.docx$/i.test(fileMeta.name) && /\.docx$/i.test(fileMeta.name)) risks.push('DOCX is fine, but PDF keeps layout identical everywhere — send PDF unless the portal asks for DOCX');
    var shortLines = lines.filter(function (l) { return l.length < 25; }).length;
    if (lines.length > 30 && shortLines / lines.length > 0.55) risks.push('many very short lines — possible multi-column layout, which parsers often read in the wrong order');
    var fmtScore = Math.max(0, fmtMax - risks.length * 3);
    parts.push({ name: 'Formatting / parse risks', score: fmtScore, max: fmtMax,
      detail: risks.length ? 'Risks: ' + risks.join('; ') + '.' : 'No common parse risks detected in the extracted text.' });
    risks.forEach(function (r) { fixes.push({ impact: 3, text: 'Fix formatting risk: ' + r + '.' }); });

    var total = parts.reduce(function (a, p) { return a + p.score; }, 0);
    fixes.sort(function (a, b) { return b.impact - a.impact; });
    return { total: total, parts: parts, matched: matched, missing: missing, fixes: fixes.slice(0, 8), words: words };
  }

  function render(r) {
    var band = r.total >= 80 ? 'Strong — most ATS parsers will read this well' :
               r.total >= 60 ? 'Decent — a few fixes will lift it' :
               r.total >= 40 ? 'Weak — likely losing keywords or parse quality' :
                               'At risk — major sections/keywords are missing';
    var html = '<div class="ats-score"><div class="ats-num">' + r.total + '<span>/100</span></div>' +
      '<div><strong>' + band + '</strong><p class="queued-note">This estimates how ATS software reads your resume. No tool knows a company\'s exact ATS score — use the breakdown, not just the number.</p></div></div>';
    html += r.parts.map(function (p) {
      var pct = Math.round(100 * p.score / p.max);
      return '<div class="ats-bar-row"><div class="ats-bar-head"><span>' + esc(p.name) + '</span><strong>' + p.score + '/' + p.max + '</strong></div>' +
        '<div class="ats-bar"><i style="width:' + pct + '%"></i></div><p class="ats-detail">' + esc(p.detail) + '</p></div>';
    }).join('');
    if (r.matched.length) html += '<p><strong>Matched skills:</strong> ' + esc(r.matched.join(', ')) + '</p>';
    if (r.missing.length) html += '<p><strong>Missing skills:</strong> ' + esc(r.missing.slice(0, 20).join(', ')) + '</p>';
    if (r.fixes.length) html += '<h3>Fix these first (by impact)</h3><ol>' + r.fixes.map(function (f) { return '<li>' + esc(f.text) + '</li>'; }).join('') + '</ol>';
    html += '<p><button type="button" class="btn btn-ghost" id="ats-copy">Copy score summary</button> ' +
      '<button type="button" class="btn btn-ghost" id="ats-print">Print / save PDF</button></p>' +
      '<p>Next: <a href="/prep/companies/">real questions reported by candidates, company by company</a> · <a href="/prep/interview-questions/">interview questions</a> · <a href="/prep/mentorship/">get a mock interview + resume review</a></p>';
    $('ats-out').innerHTML = html;
    var summary = 'ATS resume score: ' + r.total + '/100 (' + band + ')\n' +
      r.parts.map(function (p) { return '- ' + p.name + ': ' + p.score + '/' + p.max; }).join('\n') +
      (r.missing.length ? '\nMissing skills: ' + r.missing.slice(0, 20).join(', ') : '') +
      '\nChecked free at osamazaidi.com/prep/tools/resume-checker/ (browser-only, no upload)';
    $('ats-copy').addEventListener('click', function () {
      if (navigator.clipboard) navigator.clipboard.writeText(summary);
      $('ats-copy').textContent = 'Copied';
    });
    $('ats-print').addEventListener('click', function () { window.print(); });
    if (window.gtag) gtag('event', 'ats_check', { score_bucket: Math.floor(r.total / 10) * 10, has_jd: $('ats-jd').value.trim().length > 80 });
  }

  var timer = null;
  function run() {
    var text = $('ats-resume').value;
    if (text.trim().length < 80) {
      $('ats-out').innerHTML = '<p>Upload a PDF/DOCX/TXT resume or paste its text — it never leaves your browser. Add a job description for a true keyword-match score.</p>';
      return;
    }
    render(analyze(text, $('ats-jd').value));
  }
  function debounced() { clearTimeout(timer); timer = setTimeout(run, 350); }
  $('ats-resume').addEventListener('input', debounced);
  $('ats-jd').addEventListener('input', debounced);
  $('ats-run').addEventListener('click', run);
  $('ats-sample-jd').addEventListener('click', function () { $('ats-jd').value = SAMPLE_JD; run(); });

  /* --- file parsing, lazy CDN --- */
  function loadScript(src, integrity) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = src; s.integrity = integrity; s.crossOrigin = 'anonymous';
      s.onload = resolve; s.onerror = reject;
      document.head.appendChild(s);
    });
  }
  $('ats-file').addEventListener('change', function (e) {
    var file = e.target.files[0];
    if (!file) return;
    fileMeta = { name: file.name, type: file.type, pages: 0, tables: 0, images: 0, scanned: false };
    $('ats-status').textContent = 'Reading ' + file.name + ' in your browser…';
    var done = function (text) {
      $('ats-resume').value = text;
      $('ats-status').textContent = 'Loaded ' + file.name + ' (' + Math.round(file.size / 1024) + ' KB). Nothing was uploaded. Edit the text below and re-check any time.';
      run();
    };
    var fail = function (msg) { $('ats-status').textContent = msg; };
    if (/\.txt$/i.test(file.name) || file.type === 'text/plain') {
      file.text().then(done).catch(function () { fail('Could not read that text file.'); });
    } else if (/\.pdf$/i.test(file.name) || file.type === 'application/pdf') {
      loadScript('https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js',
                 'sha384-/1qUCSGwTur9vjf/z9lmu/eCUYbpOTgSjmpbMQZ1/CtX2v/WcAIKqRv+U1DUCG6e').then(function () {
        pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js';
        return file.arrayBuffer();
      }).then(function (buf) { return pdfjsLib.getDocument({ data: buf }).promise; })
      .then(function (pdf) {
        fileMeta.pages = pdf.numPages;
        var pages = [];
        var chain = Promise.resolve();
        for (var i = 1; i <= pdf.numPages; i++) {
          (function (n) {
            chain = chain.then(function () { return pdf.getPage(n); })
              .then(function (p) { return p.getTextContent(); })
              .then(function (tc) {
                var line = '', out = [];
                tc.items.forEach(function (it) { line += it.str + ' '; if (it.hasEOL) { out.push(line.trim()); line = ''; } });
                if (line.trim()) out.push(line.trim());
                pages.push(out.join('\n'));
              });
          })(i);
        }
        return chain.then(function () { return pages.join('\n'); });
      }).then(function (text) {
        if (text.replace(/\s/g, '').length < 100) fileMeta.scanned = true;
        done(text);
      }).catch(function () { fail('Could not parse that PDF in the browser. Try pasting the text instead.'); });
    } else if (/\.docx$/i.test(file.name)) {
      loadScript('https://cdn.jsdelivr.net/npm/mammoth@1.8.0/mammoth.browser.min.js',
                 'sha384-/cXAMbzovUIKbBERjPmR3SnPTh8siWr5lsvFYj1Uq4XP0yaJUZJmsh0YXyGv5P0y').then(function () {
        return file.arrayBuffer();
      }).then(function (buf) {
        return mammoth.convertToHtml({ arrayBuffer: buf }).then(function (res) {
          fileMeta.tables = (res.value.match(/<table/g) || []).length;
          fileMeta.images = (res.value.match(/<img/g) || []).length;
          return mammoth.extractRawText({ arrayBuffer: buf });
        });
      }).then(function (res) { done(res.value); })
      .catch(function () { fail('Could not parse that DOCX in the browser. Try pasting the text instead.'); });
    } else {
      fail('Use a PDF, DOCX or TXT file — or paste the resume text below.');
    }
  });

  run();
})();
