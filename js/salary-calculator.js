/* India CTC to in-hand salary calculator. Client-side only; no network calls with user data.
   Tax config: FY 2025-26 / AY 2026-27, verified vs incometax.gov.in salaried page. Re-verify every April. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  if (!$('sal-ctc')) return;
  function num(id) { var v = parseFloat($(id).value); return isNaN(v) ? 0 : v; }
  function inr(v) { return '₹' + Math.round(v).toLocaleString('en-IN'); }
  function slabTax(t, slabs) {
    var tax = 0, prev = 0;
    for (var i = 0; i < slabs.length; i++) {
      var cap = slabs[i][0], rate = slabs[i][1];
      if (t > prev) tax += (Math.min(t, cap) - prev) * rate;
      prev = cap;
    }
    return tax;
  }
  var NEW = [[400000,0],[800000,.05],[1200000,.10],[1600000,.15],[2000000,.20],[2400000,.25],[Infinity,.30]];
  var OLD = [[250000,0],[500000,.05],[1000000,.20],[Infinity,.30]];
  function compute() {
    var ctc = num('sal-ctc'), basicPct = num('sal-basic-pct'), varPct = num('sal-var-pct');
    var metro = $('sal-metro').value === 'metro', rent = num('sal-rent');
    var regime = $('sal-regime').value, pfCapped = $('sal-pf').value === 'capped';
    var pt = num('sal-pt'), gratIn = $('sal-gratuity').checked, c80 = Math.min(num('sal-80c'), 150000);
    $('sal-basic-pct-out').textContent = basicPct + '%';
    $('sal-var-pct-out').textContent = varPct + '%';
    var basic = ctc * basicPct / 100;
    var hra = basic * (metro ? 0.5 : 0.4);
    var variable = ctc * varPct / 100;
    var pfWage = pfCapped ? Math.min(basic, 180000) : basic;
    var empPF = pfWage * 0.12, erPF = empPF;
    var gratuity = gratIn ? basic * 0.0481 : 0;
    var fixedGross = Math.max(ctc - erPF - gratuity - variable, 0);
    var special = Math.max(fixedGross - basic - hra, 0);
    var hraExempt = 0;
    if (regime === 'old') hraExempt = Math.max(Math.min(hra, rent * 12 - basic * 0.1, basic * (metro ? 0.5 : 0.4)), 0);
    var taxable = fixedGross + variable - (regime === 'new' ? 75000 : 50000) - hraExempt
      - (regime === 'old' ? c80 + pt * 12 : 0);
    taxable = Math.max(taxable, 0);
    var tax = slabTax(taxable, regime === 'new' ? NEW : OLD);
    if (regime === 'new') {
      if (taxable <= 1200000) tax = Math.max(tax - Math.min(tax, 60000), 0);
      else tax = Math.min(tax, taxable - 1200000); /* marginal relief */
    } else if (taxable <= 500000) tax = Math.max(tax - Math.min(tax, 12500), 0);
    tax = tax * 1.04; /* 4% health & education cess */
    var monthlyGross = fixedGross / 12;
    var monthlyInHand = monthlyGross - empPF / 12 - pt - tax / 12;
    var annualInHand = fixedGross + variable - empPF - pt * 12 - tax;
    var rows = [
      ['Basic salary', basic / 12, basic], ['HRA', hra / 12, hra],
      ['Special allowance (balancing figure)', special / 12, special],
      ['Fixed gross', monthlyGross, fixedGross],
      ['Variable / bonus (paid annually, not monthly)', 0, variable],
      ['Employee PF deduction', -empPF / 12, -empPF],
      ['Professional tax', -pt, -pt * 12],
      ['Income tax (TDS, incl. 4% cess)', -tax / 12, -tax],
      ['Net in-hand', monthlyInHand, annualInHand]
    ];
    $('sal-rows').innerHTML = rows.map(function (r, i) {
      var last = i === rows.length - 1;
      return '<tr' + (last ? ' class="sal-total"' : '') + '><td>' + r[0] + '</td><td>' +
        inr(r[1]) + '</td><td>' + inr(r[2]) + '</td></tr>';
    }).join('');
    $('sal-headline').textContent = inr(monthlyInHand) + ' / month in-hand';
    $('sal-sub').textContent = inr(annualInHand) + ' a year · taxable income ' + inr(taxable) +
      ' · income tax ' + inr(tax) + ' a year (' + (regime === 'new' ? 'new' : 'old') + ' regime)';
    $('sal-ctc-parts').textContent = 'Inside your CTC but not in-hand: employer PF ' + inr(erPF) +
      '/yr' + (gratIn ? ' · gratuity ' + inr(gratuity) + '/yr' : '') +
      (special === 0 ? ' · Note: basic + HRA already exceed fixed gross at these settings — lower the basic %.' : '');
  }
  ['sal-ctc','sal-basic-pct','sal-var-pct','sal-metro','sal-rent','sal-regime','sal-pf','sal-pt','sal-gratuity','sal-80c']
    .forEach(function (id) { $(id).addEventListener('input', compute); $(id).addEventListener('change', compute); });
  var params = new URLSearchParams(location.search);
  if (params.get('ctc')) $('sal-ctc').value = params.get('ctc');
  document.querySelectorAll('[data-funnel]').forEach(function (a) {
    a.addEventListener('click', function () {
      if (window.gtag) gtag('event', 'funnel_click', { link: a.getAttribute('data-funnel') });
    });
  });
  compute();
})();
