/* Easy interactions: one tap, instant result. No heavy libs; SQL runs on prep-api only on click. */
(function(){'use strict';
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function ls(k,v){try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v);}catch(e){return null;}}
function ga(n,p){if(window.gtag)gtag('event',n,p||{});}

/* a+e. Prep hub: one-tap poll + daily streak */
var poll=document.getElementById('easy-poll');
if(poll){
  var routes={week:['/prep/daily-plan/','Your daily plan till the interview'],month:['/prep/roadmap/','The 90-day roadmap, start at week 1'],learning:['/prep/mentorship/','Mock interviews and a prep plan with Osama']};
  var out=poll.querySelector('.poll-out');
  function show(v){poll.querySelectorAll('button').forEach(function(b){b.classList.toggle('on',b.dataset.v===v);b.setAttribute('aria-pressed',b.dataset.v===v);});
    if(routes[v])out.innerHTML='Start here: <a href="'+routes[v][0]+'">'+routes[v][1]+' &rarr;</a> <span class="poll-change">(tap another option to change)</span>';}
  poll.addEventListener('click',function(e){var b=e.target.closest('button[data-v]');if(!b)return;ls('easy-poll',b.dataset.v);show(b.dataset.v);ga('easy_poll',{choice:b.dataset.v});});
  var saved=ls('easy-poll');if(saved)show(saved);
  var streakEl=document.getElementById('easy-streak');
  if(streakEl){var store={};try{store=JSON.parse(ls('home-quiz')||'{}');}catch(e){}
    var days=(store.days||[]).slice().sort(),today=new Date(Date.now()+19800000).toISOString().slice(0,10);
    var n=0,d=new Date(today+'T00:00:00Z');
    if(days.indexOf(today)<0)d.setUTCDate(d.getUTCDate()-1);
    while(days.indexOf(d.toISOString().slice(0,10))>=0){n++;d.setUTCDate(d.getUTCDate()-1);}
    if(n>0)streakEl.innerHTML='Day '+n+' streak — <a href="/#quiz">ek aur question?</a> <span>('+store.correct+'/'+store.answered+' correct so far)</span>';
    else if(store.answered)streakEl.innerHTML='<a href="/#quiz">Ek aur question?</a> <span>'+store.correct+'/'+store.answered+' correct so far — aaj se streak shuru karo.</span>';
    else streakEl.innerHTML='<a href="/#quiz">Try today\'s question</a> <span>— one tap, instant answer.</span>';}
}

/* b. Try one problem (Oracle runner, only on click) */
var tp=document.getElementById('try-problem');
if(tp){
  var ed=tp.querySelector('textarea'),res=tp.querySelector('.tp-result');
  function go(check){res.textContent='Running…';
    fetch('https://prep-api.osamazaidi.com/api/sql/'+(check?'check':'run'),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({question_id:'sqlc-001',sql:ed.value})})
    .then(function(r){return r.json();}).then(function(d){
      if(d.error){res.innerHTML='<span class="tp-err">'+esc(d.error)+'</span>';return;}
      var head=check?(d.correct?'<span class="tp-ok">Correct ✓ — hidden rows too. </span><a href="/prep/sql/">Next problem &rarr;</a>':'<span class="tp-err">'+esc(d.message||'Not quite — think duplicates.')+'</span>')
                    :'<span class="tp-ok">'+d.row_count+' row(s)</span>';
      var tbl='<table><tr>'+d.columns.map(function(c){return '<th>'+esc(c)+'</th>';}).join('')+'</tr>'+
        d.rows.map(function(r){return '<tr>'+r.map(function(v){return '<td>'+esc(v===null?'NULL':v)+'</td>';}).join('')+'</tr>';}).join('')+'</table>';
      res.innerHTML=head+tbl;ga('easy_try_problem',{check:check,correct:!!d.correct});
    }).catch(function(){res.innerHTML='<span class="tp-err">Could not reach the prep server — retry in a minute.</span>';});}
  tp.querySelector('[data-a=run]').addEventListener('click',function(){go(false);});
  tp.querySelector('[data-a=check]').addEventListener('click',function(){go(true);});
}

/* c. Salary slider teaser (same maths as salary calculator, new regime defaults) */
var sl=document.getElementById('salary-slider');
if(sl){
  var range=sl.querySelector('input[type=range]'),out=sl.querySelector('output');
  var NEW=[[400000,0],[800000,.05],[1200000,.10],[1600000,.15],[2000000,.20],[2400000,.25],[Infinity,.30]];
  function inr(v){return '₹'+Math.round(v).toLocaleString('en-IN');}
  function calc(lakh){var ctc=lakh*100000,basic=ctc*.4,hra=basic*.5,pf=Math.min(basic,180000)*.12;
    var gross=Math.max(ctc-pf-basic*.0481,0),taxable=Math.max(gross-75000,0),tax=0,prev=0;
    NEW.forEach(function(s){if(taxable>prev)tax+=(Math.min(taxable,s[0])-prev)*s[1];prev=s[0];});
    if(taxable<=1200000)tax=Math.max(tax-Math.min(tax,60000),0);else tax=Math.min(tax,taxable-1200000);
    tax*=1.04;return gross/12-pf/12-200-tax/12;}
  function show(){var v=parseFloat(range.value);
    out.innerHTML='<strong>'+v+' LPA</strong> &asymp; <strong>'+inr(calc(v))+'/month</strong> in-hand<small>Estimate · Tax Year 2026-27, new regime, basic 40%, PF capped. <a href="/prep/salary-calculator/?ctc='+(v*100000)+'">Full calculator &rarr;</a></small>';}
  range.addEventListener('input',show);show();
}

/* d. Company tap -> 3 sample real questions inline */
var SAMPLES={"amazon": {"name": "Amazon", "total": 77, "qs": ["How do inner, outer and cross joins differ, with an example of each?", "Find the employees earning one of the top three distinct salaries in each department.", "Find users who were active on consecutive days."]}, "accenture": {"name": "Accenture", "total": 61, "qs": ["A Databricks job that usually finishes in about half an hour suddenly takes four times as long \u2014 how do you debug and speed it up?", "Incoming files keep changing schema \u2014 how do you stop that breaking your pipeline?", "Design daily incremental ingestion for files landing in cloud object storage."]}, "deloitte": {"name": "Deloitte", "total": 53, "qs": ["How would you delete 500 million records from a table efficiently with minimal performance impact?", "Design ingestion of JSON files from S3 into a cloud warehouse.", "Warehouse compute cost suddenly spikes; how do you find the cause and optimise it?"]}, "capgemini": {"name": "Capgemini", "total": 46, "qs": ["How do you find the latest record for each customer in SQL?", "Explain ROW_NUMBER, RANK and DENSE_RANK with an example.", "How do you optimise a slow-running SQL query?"]}, "tcs": {"name": "TCS", "total": 42, "qs": ["Find the second-highest salary in each department without using RANK or DENSE_RANK.", "When do you use repartition versus coalesce in PySpark?", "A daily ETL job over millions of rows suddenly takes three times longer \u2014 how do you investigate?"]}, "infosys": {"name": "Infosys", "total": 37, "qs": ["How do you find duplicate records using PySpark?", "What is the difference between ETL and ELT?", "How do you handle missing data in PySpark?"]}, "wipro": {"name": "Wipro", "total": 35, "qs": ["Explain lazy evaluation in Spark and why it matters.", "What is the difference between TRUNCATE and DELETE?", "How do repartition and coalesce differ, and what about reduceByKey versus groupByKey?"]}, "tiger-analytics": {"name": "Tiger Analytics", "total": 34, "qs": ["Given a sequence like a,a,b,b,c,e,e,f,e,e,e, produce run-length pairs preserving each run.", "From students, class and marks, find the maximum marks in each class.", "Clean a column of special characters using regex, keeping only letters."]}, "ey": {"name": "EY", "total": 31, "qs": ["Count the frequency of each character across a list of strings in Python.", "Remove duplicate records from a PySpark DataFrame, keeping the latest by timestamp.", "How do you handle data skew in a Spark job?"]}, "walmart-global-tech": {"name": "Walmart Global Tech", "total": 31, "qs": ["Find the top five selling products in each category for the last month.", "Write a query combining a window function with inner, outer or cross joins.", "A SQL query is slow; how do you tune it?"]}, "microsoft": {"name": "Microsoft", "total": 25, "qs": ["Find the top three customers by revenue each month, including only customers who bought in at least three product categories.", "What happens internally when you delete data from a Delta Lake table, and what is the transaction log?", "How would you implement incremental loading for a billion-row table?"]}, "kpmg": {"name": "KPMG", "total": 19, "qs": ["From a list with repeats, keep only the first occurrence of each item.", "Pull the even numbers out of nested JSON.", "How do you read Excel files in Databricks?"]}};
var names=document.querySelector('.names');
if(names){
  var panel=document.getElementById('company-samples');
  names.addEventListener('click',function(e){
    var a=e.target.closest('a');if(!a)return;
    var slug=(a.getAttribute('href')||'').replace(/\/$/,'').split('/').pop();
    if(!SAMPLES[slug])return;
    e.preventDefault();
    var c=SAMPLES[slug],open=panel.dataset.slug===slug&&!panel.hidden;
    names.querySelectorAll('a').forEach(function(x){x.classList.toggle('on',!open&&x===a);});
    if(open){panel.hidden=true;panel.dataset.slug='';return;}
    panel.dataset.slug=slug;panel.hidden=false;
    panel.innerHTML='<p class="cs-head">Real questions reported at '+esc(c.name)+' <span>(candidate-reported, not confirmed by the company)</span></p><ol>'+
      c.qs.map(function(q){return '<li>'+esc(q)+'</li>';}).join('')+
      '</ol><p class="fine"><a href="/prep/companies/'+slug+'/">All '+c.total+' '+esc(c.name)+' questions with sources &rarr;</a></p>';
    ga('easy_company_samples',{company:slug});
  });
}
})();
