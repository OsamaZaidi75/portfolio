/* Landing page: one real question a day, and the hike sum. No network calls. */
(function () {
  'use strict';
  /* Old portfolio links (/#experience, /#contact ...) now live on /about/ */
  var moved = ['about', 'experience', 'projects', 'skills', 'writing', 'faq', 'contact', 'prep'];
  function sendOn() { var h = location.hash.slice(1); if (moved.indexOf(h) >= 0) location.replace(h === 'prep' ? '/prep/' : '/about/#' + h); }
  sendOn(); window.addEventListener('hashchange', sendOn);

  /* Every answer below was run in SQLite. Add more in the same shape. */
  var QS = [
    { table: ['salary', '90000', '80000', '90000', '70000'], sql: 'SELECT salary\nFROM employees\nORDER BY salary DESC\nLIMIT 1 OFFSET 1;', opts: ['80000', '90000', '70000'], right: 1,
      say: 'It returns 90000. Two people share the top salary, so skipping one row lands on the same value. You need DISTINCT.', url: '/prep/sql/second-highest-salary/', link: 'Solve it properly' },
    { table: ['bonus', '5000', 'NULL', '3000', 'NULL'], sql: 'SELECT COUNT(*), COUNT(bonus)\nFROM employees;', opts: ['4, 4', '4, 2', '2, 2'], right: 1,
      say: 'It returns 4 and 2. COUNT(*) counts rows. COUNT(bonus) skips the NULLs.', url: '/prep/sql/employees-without-manager/', link: 'Practise NULL handling' },
    { table: ['orders.customer_id', '1', 'NULL'], sql: '-- customers has ids 1, 2 and 3\nSELECT COUNT(*)\nFROM customers\nWHERE id NOT IN (\n  SELECT customer_id FROM orders);', opts: ['2', '1', '0'], right: 2,
      say: 'It returns 0. One NULL in the list means NOT IN is never true for customers 2 and 3. Use NOT EXISTS.', url: '/prep/sql/not-exists-null-trap/', link: 'Practise this trap' },
    { table: ["x", "1", "2", "NULL"], sql: "SELECT COUNT(*) FROM t WHERE x > 1;", opts: ["1", "2", "0"], right: 0,
      say: "It returns 1. NULL > 1 is not true, it is unknown, so that row drops out.", url: "/prep/sql/employees-without-manager/", link: "Practise NULL handling" },
    { table: ["salary", "100", "200", "300"], sql: "SELECT AVG(salary) FROM e WHERE salary > 500;", opts: ["0", "NULL", "error"], right: 1,
      say: "It returns NULL. AVG over no rows is NULL, not zero. Wrap it in COALESCE if you need 0.", url: "/prep/sql/orders-per-status/", link: "Practise aggregates" },
    { table: ["name", "'a'", "'A'", "'a'"], sql: "SELECT COUNT(DISTINCT name) FROM t;", opts: ["1", "2", "3"], right: 1,
      say: "It returns 2. 'a' and 'A' are different values in most databases, so DISTINCT keeps both.", url: "/prep/sql/duplicate-emails/", link: "Practise duplicates" },
    { table: ["id", "1", "1", "2"], sql: "SELECT id FROM t GROUP BY id HAVING COUNT(*) > 1;", opts: ["1", "1 and 2", "no rows"], right: 0,
      say: "It returns just 1. HAVING filters groups after counting, so only the repeated id survives.", url: "/prep/sql/duplicate-emails/", link: "Practise duplicates" },
    { table: ["a", "1", "2", "3"], sql: "SELECT SUM(a) FROM t WHERE a <> 2 OR a IS NULL;", opts: ["4", "6", "1"], right: 0,
      say: "It returns 4. Rows 1 and 3 pass; there is no NULL row to rescue.", url: "/prep/sql/orders-per-status/", link: "Practise filters" },
    { table: ["price", "10", "20", "NULL"], sql: "SELECT SUM(price), COUNT(price) FROM t;", opts: ["30, 3", "30, 2", "NULL, 2"], right: 1,
      say: "It returns 30 and 2. SUM and COUNT(column) both skip the NULL.", url: "/prep/sql/monthly-sales-total/", link: "Practise aggregates" },
    { table: ["d", "'2026-01-01'", "'2026-01-03'"], sql: "SELECT COUNT(*) FROM t WHERE d BETWEEN '2026-01-01' AND '2026-01-03';", opts: ["1", "2", "0"], right: 1,
      say: "It returns 2. BETWEEN includes both ends.", url: "/prep/sql/hired-in-2024/", link: "Practise date filters" },
    { table: ["x", "5", "5", "9"], sql: "SELECT x, RANK() OVER (ORDER BY x DESC) r FROM t;", opts: ["9\u21921, 5\u21922, 5\u21922", "9\u21921, 5\u21922, 5\u21923", "9\u21921, 5\u21923, 5\u21923"], right: 0,
      say: "RANK gives ties the same rank and skips the next: 1, 2, 2. ROW_NUMBER would give 1, 2, 3.", url: "/prep/sql/salary-rank-vs-dense-rank/", link: "Practise ranking" },
    { table: ["x", "5", "5", "9"], sql: "SELECT x, DENSE_RANK() OVER (ORDER BY x DESC) r FROM t;", opts: ["9\u21921, 5\u21922, 5\u21922", "9\u21921, 5\u21923, 5\u21923", "9\u21921, 5\u21922, 5\u21923"], right: 0,
      say: "DENSE_RANK gives 1, 2, 2 with no gap after ties. RANK would skip to 3 next.", url: "/prep/sql/dense-rank-top-two-per-region/", link: "Practise ranking" },
    { table: ["dept", "'A'", "'A'", "'B'"], sql: "SELECT dept, AVG(sal) FROM e GROUP BY dept ORDER BY dept;", opts: ["A 20, B 20", "A 40, B 20", "A 30, B 20"], right: 0,
      say: "A averages (10+30)/2 = 20, B is 20. AVG is per group, not a running total.", url: "/prep/sql/above-department-average/", link: "Practise group averages" },
    { table: ["id", "1", "2", "3"], sql: "SELECT COUNT(*) FROM a JOIN b ON a.id = b.id;", opts: ["1", "2", "3"], right: 1,
      say: "It returns 2. The duplicate in b matches twice \u2014 joins multiply rows. This is join fan-out.", url: "/prep/sql/join-fanout-preaggregate/", link: "Practise join fan-out" },
    { table: ["id", "1", "2", "3"], sql: "SELECT COUNT(*) FROM a LEFT JOIN b ON a.id = b.id WHERE b.id IS NULL;", opts: ["1", "2", "3"], right: 1,
      say: "It returns 2: ids 1 and 3 have no match. That is the anti-join pattern.", url: "/prep/sql/customers-with-no-orders/", link: "Practise anti-joins" },
    { table: ["v", "'10'", "'9'", "'100'"], sql: "SELECT MAX(v) FROM t;", opts: ["100", "9", "10"], right: 1,
      say: "It returns '9'. These are text, so MAX compares letter by letter: '9' beats '100'. Cast to a number first.", url: "/prep/sql/top-products-by-revenue/", link: "Practise types" },
    { table: ["n", "7", "8", "9"], sql: "SELECT n / 2 FROM t ORDER BY n;", opts: ["3, 4, 4", "3.5, 4, 4.5", "4, 4, 5"], right: 0,
      say: "In SQLite and Postgres, integer divided by integer stays integer: 7/2 = 3. Use n / 2.0 for decimals.", url: "/prep/sql/revenue-share-by-category/", link: "Practise division traps" },
    { table: ["s", "' a '", "'a'", "'b'"], sql: "SELECT COUNT(DISTINCT s) FROM t;", opts: ["2", "3", "1"], right: 1,
      say: "It returns 3. ' a ' with spaces is a different value from 'a'. TRIM before you dedupe.", url: "/prep/sql/dedupe-users-keep-latest/", link: "Practise dedupe" },
    { table: ["x", "1", "2", "3", "4"], sql: "SELECT x, SUM(x) OVER (ORDER BY x) s FROM t;", opts: ["last row s = 10", "last row s = 4", "every row s = 10"], right: 0,
      say: "The running total ends at 10 on the last row: 1, 3, 6, 10. Without ORDER BY every row would show 10.", url: "/prep/sql/running-total-of-payments/", link: "Practise running totals" },
    { table: ["x", "1", "2", "3"], sql: "SELECT x FROM t WHERE x IN (SELECT x FROM t WHERE x > 1) AND x < 3;", opts: ["2", "1 and 2", "2 and 3"], right: 0,
      say: "Only 2 passes both filters. IN gives {2,3}, then x < 3 removes 3.", url: "/prep/sql/customers-bought-both/", link: "Practise subqueries" },
    { table: ["g", "'A'", "'B'", "'A'"], sql: "SELECT COUNT(*) FROM (SELECT DISTINCT g FROM t);", opts: ["2", "3", "1"], right: 0,
      say: "It returns 2. DISTINCT collapses the two A rows into one group value.", url: "/prep/sql/union-active-user-ids/", link: "Practise DISTINCT" },
    { table: ["x", "NULL", "NULL", "1"], sql: "SELECT COUNT(DISTINCT x) FROM t;", opts: ["1", "2", "3"], right: 0,
      say: "It returns 1. COUNT DISTINCT ignores NULLs entirely, even repeated ones.", url: "/prep/sql/cumulative-distinct-buyers/", link: "Practise distinct counts" },
    { table: ["amt", "100", "-100", "50"], sql: "SELECT SUM(amt), SUM(ABS(amt)) FROM t;", opts: ["50, 250", "50, 50", "250, 250"], right: 0,
      say: "Net is 50, gross is 250. Refunds cancel in SUM, which hides real volume.", url: "/prep/sql/running-balance-per-account/", link: "Practise money sums" }
  ];
  var box = document.getElementById('quiz');
  if (box) {
    var q = QS[Math.floor((Date.now() + 19800000) / 86400000) % QS.length];      // changes at midnight IST
    var rows = q.table.map(function (v, i) { return i ? '<tr><td>' + v + '</td></tr>' : '<tr><th scope="col">' + v + '</th></tr>'; });
    box.querySelector('table').innerHTML = rows.join('');
    box.querySelector('pre').textContent = q.sql;
    var opts = box.querySelector('.opts'), say = box.querySelector('.say'); opts.textContent = '';
    say.textContent = 'Pick an answer. No sign-up, nothing to install.';
    q.opts.forEach(function (o, i) {
      var b = document.createElement('button'); b.type = 'button'; b.textContent = o;
      b.addEventListener('click', function () {
        opts.querySelectorAll('button').forEach(function (x, j) { x.disabled = true; if (j === q.right) x.className = 'right'; });
        if (i !== q.right) b.className = 'wrong';
        say.textContent = (i === q.right ? 'Correct. ' : 'Not quite. ') + q.say + ' ';
        var a = document.createElement('a'); a.href = q.url; a.textContent = q.link; say.appendChild(a);
        if (window.gtag) window.gtag('event', 'home_quiz', { correct: i === q.right });
      });
      opts.appendChild(b);
    });
  }
  var f = document.getElementById('hike');
  if (f) {
    var a = f.elements.now, b = f.elements.next, o = f.querySelector('output');
    var sum = function () {
      var x = parseFloat(a.value), y = parseFloat(b.value);
      if (!(x > 0) || !(y > 0)) { o.textContent = 'Enter both CTCs'; return; }
      var p = (y - x) / x * 100, d = Math.abs(y - x);
      o.textContent = (p >= 0 ? p.toFixed(p % 1 ? 1 : 0) + '% hike' : Math.abs(p).toFixed(1) + '% cut');
      var s = document.createElement('small'); s.textContent = '₹' + (Math.round(d * 100) / 100) + ' lakh ' + (p >= 0 ? 'more' : 'less') + ' CTC a year, before tax.'; o.appendChild(s);
    };
    f.addEventListener('input', sum); f.addEventListener('submit', function (e) { e.preventDefault(); }); sum();
  }
})();
