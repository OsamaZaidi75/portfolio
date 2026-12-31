/* Landing page: daily question first, then keep tapping through the bank. Plus the hike sum. No network calls. */
(function () {
  'use strict';
  /* Old portfolio links (/#experience, /#contact ...) now live on /about/ */
  var moved = ['about', 'experience', 'projects', 'skills', 'writing', 'faq', 'contact', 'prep'];
  function sendOn() { var h = location.hash.slice(1); if (moved.indexOf(h) >= 0) location.replace(h === 'prep' ? '/prep/' : '/about/#' + h); }
  sendOn(); window.addEventListener('hashchange', sendOn);

  /* Every answer below was run in SQLite. Add more in the same shape. */
  var QS = [
    {
      "table": [
        "salary",
        "90000",
        "80000",
        "90000",
        "70000"
      ],
      "sql": "SELECT salary\nFROM employees\nORDER BY salary DESC\nLIMIT 1 OFFSET 1;",
      "opts": [
        "80000",
        "90000",
        "70000"
      ],
      "right": 1,
      "say": "It returns 90000. Two people share the top salary, so skipping one row lands on the same value. You need DISTINCT.",
      "url": "/prep/sql/second-highest-salary/",
      "link": "Solve it properly",
      "topic": "sql"
    },
    {
      "link": "Practise NULL handling",
      "opts": [
        "0",
        "1",
        "3"
      ],
      "right": 0,
      "say": "It returns 0. Nothing equals NULL, not even NULL itself — you need x IS NULL.",
      "sql": "SELECT COUNT(*) FROM t WHERE x = NULL;",
      "table": [
        "x",
        "1",
        "NULL",
        "2"
      ],
      "topic": "null-joins",
      "url": "/prep/sql/employees-without-manager/"
    },
    {
      "table": [
        "status",
        "paid",
        "paid",
        "failed",
        "paid"
      ],
      "sql": "SELECT status, COUNT(*)\nFROM t\nGROUP BY status\nORDER BY status;",
      "opts": [
        "failed | 1, paid | 1",
        "failed | 1, paid | 3",
        "paid | 4"
      ],
      "right": 1,
      "say": "It returns failed | 1, paid | 3. GROUP BY makes one row per status, and COUNT(*) counts the rows in each group.",
      "url": "/prep/sql/orders-per-status/",
      "link": "Practise GROUP BY",
      "topic": "group-window"
    },
    {
      "table": [
        "d",
        "'2026-01-31 09:00'",
        "'2026-01-31 23:00'",
        "'2026-02-01 00:00'"
      ],
      "sql": "SELECT COUNT(*) FROM t WHERE d <= '2026-01-31';",
      "opts": [
        "2",
        "0",
        "1"
      ],
      "right": 1,
      "say": "It returns 0. Both Jan 31 timestamps are after the bare date '2026-01-31', so the end date cuts them off. Use d < '2026-02-01' instead.",
      "url": "/prep/sql/hired-in-2024/",
      "link": "Practise date filters",
      "topic": "dates-strings"
    },
    {
      "table": [
        "python"
      ],
      "sql": "def f(x=[]):\n    x.append(1)\n    return x\nf()\nprint(f())",
      "opts": [
        "[1, 1]",
        "[1]",
        "[]"
      ],
      "right": 0,
      "say": "It prints [1, 1]. The default list is created once and shared across calls — use None as the default instead.",
      "url": "/prep/python/fill-missing-values-with-defaults/",
      "link": "Practice Python →",
      "topic": "python"
    },
    {
      "table": [
        "bonus",
        "5000",
        "NULL",
        "3000",
        "NULL"
      ],
      "sql": "SELECT COUNT(*), COUNT(bonus)\nFROM employees;",
      "opts": [
        "4, 4",
        "4, 2",
        "2, 2"
      ],
      "right": 1,
      "say": "It returns 4 and 2. COUNT(*) counts rows. COUNT(bonus) skips the NULLs.",
      "url": "/prep/sql/employees-without-manager/",
      "link": "Practise NULL handling",
      "topic": "sql"
    },
    {
      "link": "Practise NULL handling",
      "opts": [
        "2",
        "1",
        "0"
      ],
      "right": 1,
      "say": "It returns 1. Only 2 passes; NULL <> 1 is unknown, not true, so that row drops out too.",
      "sql": "SELECT COUNT(*) FROM t WHERE x <> 1;",
      "table": [
        "x",
        "1",
        "2",
        "NULL"
      ],
      "topic": "null-joins",
      "url": "/prep/sql/employees-without-manager/"
    },
    {
      "table": [
        "dept | sal",
        "A | 10",
        "A | 60",
        "B | 20",
        "B | 70",
        "C | 30"
      ],
      "sql": "SELECT dept, COUNT(*)\nFROM t\nWHERE sal >= 50\nGROUP BY dept\nORDER BY dept;",
      "opts": [
        "A | 1, B | 1, C | 0",
        "A | 1, B | 1",
        "A | 2, B | 2"
      ],
      "right": 1,
      "say": "It returns A | 1, B | 1. WHERE runs before GROUP BY, so C has no rows left to form a group.",
      "url": "/prep/sql/employee-count-per-department/",
      "link": "Practise GROUP BY",
      "topic": "group-window"
    },
    {
      "table": [
        "start | end",
        "'2026-01-01' | '2026-01-03'"
      ],
      "sql": "SELECT CAST(julianday(end) - julianday(start) AS INTEGER) FROM t;",
      "opts": [
        "2",
        "3",
        "4"
      ],
      "right": 0,
      "say": "It returns 2. A date difference counts the gap, not both endpoints. Add 1 only if you want inclusive days.",
      "url": "/prep/sql/ticket-resolution-days/",
      "link": "Practise date differences",
      "topic": "dates-strings"
    },
    {
      "table": [
        "python"
      ],
      "sql": "a = [1, 2]\nb = a\nb.append(3)\nprint(a)",
      "opts": [
        "[3]",
        "[1, 2]",
        "[1, 2, 3]"
      ],
      "right": 2,
      "say": "It prints [1, 2, 3]. b = a copies the reference, not the list — both names point at the same object.",
      "url": "/prep/python/chunk-records-into-batches/",
      "link": "Practice Python →",
      "topic": "python"
    },
    {
      "table": [
        "orders.customer_id",
        "1",
        "NULL"
      ],
      "sql": "-- customers has ids 1, 2 and 3\nSELECT COUNT(*)\nFROM customers\nWHERE id NOT IN (\n  SELECT customer_id FROM orders);",
      "opts": [
        "2",
        "1",
        "0"
      ],
      "right": 2,
      "say": "It returns 0. One NULL in the list means NOT IN is never true for customers 2 and 3. Use NOT EXISTS.",
      "url": "/prep/sql/not-exists-null-trap/",
      "link": "Practise this trap",
      "topic": "sql"
    },
    {
      "link": "Practise NULL filters",
      "opts": [
        "1",
        "3",
        "2"
      ],
      "right": 2,
      "say": "It returns 2. The OR x IS NULL rescues the NULL row that x <> 1 alone would silently drop.",
      "sql": "SELECT COUNT(*) FROM t\nWHERE x <> 1 OR x IS NULL;",
      "table": [
        "x",
        "1",
        "2",
        "NULL"
      ],
      "topic": "null-joins",
      "url": "/prep/sql/not-exists-null-trap/"
    },
    {
      "table": [
        "dept | amt",
        "A | 10",
        "A | 20",
        "B | 25"
      ],
      "sql": "SELECT dept, SUM(amt)\nFROM t\nGROUP BY dept\nHAVING SUM(amt) > 25\nORDER BY dept;",
      "opts": [
        "A | 30, B | 25",
        "A | 30",
        "B | 25"
      ],
      "right": 1,
      "say": "It returns A | 30. HAVING tests the group total, and B's 25 is not greater than 25.",
      "url": "/prep/sql/top-products-by-revenue/",
      "link": "Practise HAVING",
      "topic": "group-window"
    },
    {
      "table": [
        "d",
        "'31/01/2026'",
        "'01/02/2026'"
      ],
      "sql": "SELECT d FROM t ORDER BY d;",
      "opts": [
        "31/01/2026, 01/02/2026",
        "01/02/2026, 31/01/2026",
        "no rows"
      ],
      "right": 1,
      "say": "It returns 01/02/2026, 31/01/2026. These are text, so sorting starts with the day, not the date. Store dates as YYYY-MM-DD and text order matches date order.",
      "url": "/prep/sql/fill-missing-sales-days/",
      "link": "Practise date sorting",
      "topic": "dates-strings"
    },
    {
      "table": [
        "python"
      ],
      "sql": "d = {'a': 1}\nprint(d.get('b', 0))",
      "opts": [
        "0",
        "KeyError",
        "None"
      ],
      "right": 0,
      "say": "It prints 0. dict.get returns your default for a missing key instead of raising KeyError like d['b'] would.",
      "url": "/prep/python/fill-missing-values-with-defaults/",
      "link": "Practice Python →",
      "topic": "python"
    },
    {
      "table": [
        "x",
        "1",
        "2",
        "NULL"
      ],
      "sql": "SELECT COUNT(*) FROM t WHERE x > 1;",
      "opts": [
        "1",
        "2",
        "0"
      ],
      "right": 0,
      "say": "It returns 1. NULL > 1 is not true, it is unknown, so that row drops out.",
      "url": "/prep/sql/employees-without-manager/",
      "link": "Practise NULL handling",
      "topic": "sql"
    },
    {
      "link": "Practise IN with NULLs",
      "opts": [
        "1",
        "2",
        "3"
      ],
      "right": 0,
      "say": "It returns 1. For 2 and for NULL the IN test is unknown, never true — only the exact match on 1 counts.",
      "sql": "SELECT COUNT(*) FROM t WHERE x IN (1, NULL);",
      "table": [
        "x",
        "1",
        "2",
        "NULL"
      ],
      "topic": "null-joins",
      "url": "/prep/sql/customers-bought-both/"
    },
    {
      "table": [
        "cat | uid",
        "A | 1",
        "A | 1",
        "A | 2",
        "B | 1",
        "B | 1"
      ],
      "sql": "SELECT cat, COUNT(DISTINCT uid)\nFROM t\nGROUP BY cat\nHAVING COUNT(DISTINCT uid) > 1\nORDER BY cat;",
      "opts": [
        "A | 3",
        "A | 2",
        "A | 2, B | 2"
      ],
      "right": 1,
      "say": "It returns A | 2. A's repeated uid 1 counts once, and B has two rows but only one distinct uid.",
      "url": "/prep/sql/cumulative-distinct-buyers/",
      "link": "Practise HAVING",
      "topic": "group-window"
    },
    {
      "table": [
        "d",
        "'2026-01-05'",
        "'2026-10-05'"
      ],
      "sql": "SELECT COUNT(*) FROM t WHERE strftime('%m', d) = '1';",
      "opts": [
        "1",
        "2",
        "0"
      ],
      "right": 2,
      "say": "It returns 0. strftime('%m', d) gives zero-padded text like '01', which never equals '1'. Compare with '01' or cast to a number.",
      "url": "/prep/sql/hired-in-2024/",
      "link": "Practise date filters",
      "topic": "dates-strings"
    },
    {
      "table": [
        "python"
      ],
      "sql": "s = 'abcdef'\nprint(s[::-2])",
      "opts": [
        "fed",
        "ace",
        "fdb"
      ],
      "right": 2,
      "say": "It prints fdb. A negative step walks backwards from the end, taking every second character.",
      "url": "/prep/python/parse-log-lines/",
      "link": "Practice Python →",
      "topic": "python"
    },
    {
      "table": [
        "salary",
        "100",
        "200",
        "300"
      ],
      "sql": "SELECT AVG(salary) FROM e WHERE salary > 500;",
      "opts": [
        "0",
        "NULL",
        "error"
      ],
      "right": 1,
      "say": "It returns NULL. AVG over no rows is NULL, not zero. Wrap it in COALESCE if you need 0.",
      "url": "/prep/sql/orders-per-status/",
      "link": "Practise aggregates",
      "topic": "sql"
    },
    {
      "link": "Practise NULL handling",
      "opts": [
        "2",
        "1",
        "3"
      ],
      "right": 1,
      "say": "It returns 1. NOT unknown is still unknown, so wrapping the test in NOT does not rescue the NULL row.",
      "sql": "SELECT COUNT(*) FROM t WHERE NOT (x > 1);",
      "table": [
        "x",
        "0",
        "2",
        "NULL"
      ],
      "topic": "null-joins",
      "url": "/prep/sql/employees-without-manager/"
    },
    {
      "table": [
        "region | channel",
        "N | web",
        "N | app",
        "N | web",
        "S | web"
      ],
      "sql": "SELECT region, channel, COUNT(*)\nFROM t\nGROUP BY region, channel\nORDER BY region, channel;",
      "opts": [
        "N | 3, S | 1",
        "N | app | 1, N | web | 2, S | web | 1",
        "app | 1, web | 3"
      ],
      "right": 1,
      "say": "It returns N | app | 1, N | web | 2, S | web | 1. Grouping by two columns makes one group per combination, not per region.",
      "url": "/prep/sql/pivot-revenue-by-channel/",
      "link": "Practise GROUP BY",
      "topic": "group-window"
    },
    {
      "table": [
        "d",
        "'2024-02-10'"
      ],
      "sql": "SELECT date(d, 'start of month', '+1 month', '-1 day') FROM t;",
      "opts": [
        "2024-02-29",
        "2024-02-28",
        "2024-03-01"
      ],
      "right": 0,
      "say": "It returns 2024-02-29. Going to the first of next month and stepping back a day lands on the real month end, leap day included.",
      "url": "/prep/sql/monthly-sales-total/",
      "link": "Practise month totals",
      "topic": "dates-strings"
    },
    {
      "table": [
        "python"
      ],
      "sql": "print(-7 // 2)",
      "opts": [
        "-3.5",
        "-4",
        "-3"
      ],
      "right": 1,
      "say": "It prints -4. // floors toward negative infinity, it doesn't truncate toward zero.",
      "url": "/prep/python/bucket-events-by-date/",
      "link": "Practice Python →",
      "topic": "python"
    },
    {
      "table": [
        "name",
        "'a'",
        "'A'",
        "'a'"
      ],
      "sql": "SELECT COUNT(DISTINCT name) FROM t;",
      "opts": [
        "1",
        "2",
        "3"
      ],
      "right": 1,
      "say": "It returns 2. 'a' and 'A' are different values in most databases, so DISTINCT keeps both.",
      "url": "/prep/sql/duplicate-emails/",
      "link": "Practise duplicates",
      "topic": "sql"
    },
    {
      "link": "Practise CASE with NULLs",
      "opts": [
        "1",
        "3",
        "2"
      ],
      "right": 2,
      "say": "It returns 2. NULL fails the WHEN test, so it falls into ELSE and gets labelled 'small' like the 0.",
      "sql": "SELECT COUNT(*) FROM t\nWHERE CASE WHEN x > 1 THEN 'big'\n           ELSE 'small' END = 'small';",
      "table": [
        "x",
        "0",
        "2",
        "NULL"
      ],
      "topic": "null-joins",
      "url": "/prep/sql/order-size-buckets/"
    },
    {
      "table": [
        "x",
        "1",
        "NULL",
        "NULL",
        "1"
      ],
      "sql": "SELECT x, COUNT(*)\nFROM t\nGROUP BY x\nORDER BY x;",
      "opts": [
        "1 | 2",
        "NULL | 2, 1 | 2",
        "NULL | 1, 1 | 2"
      ],
      "right": 1,
      "say": "It returns NULL | 2, 1 | 2. GROUP BY puts both NULLs in one group, even though NULL = NULL is not true.",
      "url": "/prep/sql/employees-without-manager/",
      "link": "Practise NULL grouping",
      "topic": "group-window"
    },
    {
      "table": [
        "s",
        "'a_b'",
        "'acb'",
        "'ab'"
      ],
      "sql": "SELECT COUNT(*) FROM t WHERE s LIKE 'a_b';",
      "opts": [
        "1",
        "3",
        "2"
      ],
      "right": 2,
      "say": "It returns 2. In LIKE, _ matches any single character, so 'acb' matches too. Escape it if you mean a literal underscore.",
      "url": "/prep/sql/email-domain-counts/",
      "link": "Practise pattern matching",
      "topic": "dates-strings"
    },
    {
      "table": [
        "python"
      ],
      "sql": "print(len({1, 1.0, True}))",
      "opts": [
        "3",
        "1",
        "2"
      ],
      "right": 1,
      "say": "It prints 1. 1, 1.0 and True are all equal and hash the same, so the set keeps just one.",
      "url": "/prep/python/deduplicate-preserving-order/",
      "link": "Practice Python →",
      "topic": "python"
    },
    {
      "table": [
        "id",
        "1",
        "1",
        "2"
      ],
      "sql": "SELECT id FROM t GROUP BY id HAVING COUNT(*) > 1;",
      "opts": [
        "1",
        "1 and 2",
        "no rows"
      ],
      "right": 0,
      "say": "It returns just 1. HAVING filters groups after counting, so only the repeated id survives.",
      "url": "/prep/sql/duplicate-emails/",
      "link": "Practise duplicates",
      "topic": "sql"
    },
    {
      "link": "Practise grouping NULLs",
      "opts": [
        "2",
        "1",
        "3"
      ],
      "right": 0,
      "say": "It returns 2. GROUP BY puts both NULLs in one group, even though NULL = NULL is never true.",
      "sql": "SELECT COUNT(*) FROM\n  (SELECT x FROM t GROUP BY x);",
      "table": [
        "x",
        "NULL",
        "NULL",
        "1"
      ],
      "topic": "null-joins",
      "url": "/prep/sql/orders-per-status/"
    },
    {
      "table": [
        "score",
        "10",
        "NULL",
        "20"
      ],
      "sql": "SELECT AVG(score) FROM t;",
      "opts": [
        "10",
        "15",
        "NULL"
      ],
      "right": 1,
      "say": "It returns 15. AVG skips NULL in both the total and the count: 30 / 2, not 30 / 3.",
      "url": "/prep/sql/employees-above-average-salary/",
      "link": "Practise aggregates",
      "topic": "group-window"
    },
    {
      "table": [
        "s",
        "'hello'"
      ],
      "sql": "SELECT substr(s, 2, 3) FROM t;",
      "opts": [
        "hel",
        "ell",
        "llo"
      ],
      "right": 1,
      "say": "It returns ell. substr counts from 1, not 0, so position 2 is the first 'e'.",
      "url": "/prep/sql/email-domain-counts/",
      "link": "Practise string slicing",
      "topic": "dates-strings"
    },
    {
      "table": [
        "python"
      ],
      "sql": "print(' a,b '.strip().split(','))",
      "opts": [
        "['a', 'b']",
        "[' a', 'b ']",
        "['a,b']"
      ],
      "right": 0,
      "say": "It prints ['a', 'b']. strip() removes the outer spaces first, then split(',') cuts on the comma.",
      "url": "/prep/python/parse-csv-text/",
      "link": "Practice Python →",
      "topic": "python"
    },
    {
      "table": [
        "a",
        "1",
        "2",
        "3"
      ],
      "sql": "SELECT SUM(a) FROM t WHERE a <> 2 OR a IS NULL;",
      "opts": [
        "4",
        "6",
        "1"
      ],
      "right": 0,
      "say": "It returns 4. Rows 1 and 3 pass; there is no NULL row to rescue.",
      "url": "/prep/sql/orders-per-status/",
      "link": "Practise filters",
      "topic": "sql"
    },
    {
      "link": "Practise DISTINCT with NULLs",
      "opts": [
        "1",
        "2",
        "3"
      ],
      "right": 1,
      "say": "It returns 2. DISTINCT collapses the NULLs into one row — unlike COUNT(DISTINCT x), which ignores them.",
      "sql": "SELECT COUNT(*) FROM\n  (SELECT DISTINCT x FROM t);",
      "table": [
        "x",
        "NULL",
        "NULL",
        "1"
      ],
      "topic": "null-joins",
      "url": "/prep/sql/union-active-user-ids/"
    },
    {
      "table": [
        "x",
        "10",
        "10",
        "20"
      ],
      "sql": "SELECT SUM(x), SUM(DISTINCT x)\nFROM t;",
      "opts": [
        "30 | 30",
        "40 | 30",
        "40 | 40"
      ],
      "right": 1,
      "say": "It returns 40 | 30. SUM(DISTINCT x) adds each value once, so the second 10 drops out.",
      "url": "/prep/sql/duplicate-emails/",
      "link": "Practise DISTINCT aggregates",
      "topic": "group-window"
    },
    {
      "table": [
        "email",
        "'a@x.com'"
      ],
      "sql": "SELECT substr(email, instr(email, '@') + 1) FROM t;",
      "opts": [
        "x.com",
        "@x.com",
        "a"
      ],
      "right": 0,
      "say": "It returns x.com. instr finds the @, and the +1 steps past it. Without the +1 you keep the @.",
      "url": "/prep/sql/email-domain-counts/",
      "link": "Practise email domains",
      "topic": "dates-strings"
    },
    {
      "table": [
        "python"
      ],
      "sql": "x = 10\n[x for x in range(3)]\nprint(x)",
      "opts": [
        "10",
        "NameError",
        "2"
      ],
      "right": 0,
      "say": "It prints 10. In Python 3 the comprehension has its own scope, so its x never leaks out.",
      "url": "/prep/python/running-totals/",
      "link": "Practice Python →",
      "topic": "python"
    },
    {
      "table": [
        "price",
        "10",
        "20",
        "NULL"
      ],
      "sql": "SELECT SUM(price), COUNT(price) FROM t;",
      "opts": [
        "30, 3",
        "30, 2",
        "NULL, 2"
      ],
      "right": 1,
      "say": "It returns 30 and 2. SUM and COUNT(column) both skip the NULL.",
      "url": "/prep/sql/monthly-sales-total/",
      "link": "Practise aggregates",
      "topic": "sql"
    },
    {
      "link": "Practise COALESCE",
      "opts": [
        "2",
        "30",
        "3"
      ],
      "right": 2,
      "say": "It returns 3. COALESCE turns the NULL into 0 before counting, so all three rows count.",
      "sql": "SELECT COUNT(COALESCE(bonus, 0))\nFROM employees;",
      "table": [
        "bonus",
        "10",
        "NULL",
        "20"
      ],
      "topic": "null-joins",
      "url": "/prep/sql/employees-without-manager/"
    },
    {
      "table": [
        "uid",
        "1",
        "1",
        "2",
        "2"
      ],
      "sql": "SELECT COUNT(*), COUNT(DISTINCT uid)\nFROM t;",
      "opts": [
        "4 | 4",
        "4 | 2",
        "2 | 2"
      ],
      "right": 1,
      "say": "It returns 4 | 2. COUNT(*) counts rows; COUNT(DISTINCT uid) counts different uids.",
      "url": "/prep/sql/repeat-customers-next-month/",
      "link": "Practise distinct counts",
      "topic": "group-window"
    },
    {
      "table": [
        "first | last",
        "'Ann' | NULL",
        "'Bob' | 'Lee'"
      ],
      "sql": "SELECT first || ' ' || last FROM t ORDER BY first;",
      "opts": [
        "Ann, Bob Lee",
        "Ann NULL, Bob Lee",
        "NULL, Bob Lee"
      ],
      "right": 2,
      "say": "It returns NULL, Bob Lee. Joining text with || gives NULL if any piece is NULL. Wrap the piece in COALESCE(last, '') to keep the name.",
      "url": "/prep/sql/orders-with-customer-names/",
      "link": "Practise NULL-safe names",
      "topic": "dates-strings"
    },
    {
      "table": [
        "python"
      ],
      "sql": "print(True + True)",
      "opts": [
        "TypeError",
        "2",
        "True"
      ],
      "right": 1,
      "say": "It prints 2. bool is a subclass of int, so True behaves as 1 in arithmetic.",
      "url": "/prep/python/coerce-string-values/",
      "link": "Practice Python →",
      "topic": "python"
    },
    {
      "table": [
        "d",
        "'2026-01-01'",
        "'2026-01-03'"
      ],
      "sql": "SELECT COUNT(*) FROM t WHERE d BETWEEN '2026-01-01' AND '2026-01-03';",
      "opts": [
        "1",
        "2",
        "0"
      ],
      "right": 1,
      "say": "It returns 2. BETWEEN includes both ends.",
      "url": "/prep/sql/hired-in-2024/",
      "link": "Practise date filters",
      "topic": "sql"
    },
    {
      "link": "Practise NULLIF",
      "opts": [
        "15",
        "10",
        "30"
      ],
      "right": 0,
      "say": "It returns 15. NULLIF turns the 0 into NULL and AVG skips NULLs, so it averages just 10 and 20.",
      "sql": "SELECT AVG(NULLIF(x, 0)) FROM t;",
      "table": [
        "x",
        "0",
        "10",
        "20"
      ],
      "topic": "null-joins",
      "url": "/prep/sql/monthly-sales-total/"
    },
    {
      "table": [
        "status",
        "paid",
        "failed",
        "paid"
      ],
      "sql": "SELECT COUNT(CASE WHEN status = 'paid'\n  THEN 1 ELSE 0 END)\nFROM t;",
      "opts": [
        "2",
        "3",
        "1"
      ],
      "right": 1,
      "say": "It returns 3. COUNT counts every non-NULL, including the ELSE 0. Drop ELSE so non-matches become NULL.",
      "url": "/prep/sql/order-status-pivot/",
      "link": "Practise conditional counts",
      "topic": "group-window"
    },
    {
      "table": [
        "s",
        "''",
        "NULL",
        "'x'"
      ],
      "sql": "SELECT COUNT(*) FROM t WHERE s = '';",
      "opts": [
        "2",
        "1",
        "0"
      ],
      "right": 1,
      "say": "It returns 1. An empty string is a value, NULL is missing, and they are not equal. Test NULL with IS NULL, never = ''.",
      "url": "/prep/sql/employees-without-manager/",
      "link": "Practise NULL handling",
      "topic": "dates-strings"
    },
    {
      "table": [
        "python"
      ],
      "sql": "d = {'a': 1, 'b': 2}\nd['a'] = 9\nprint(list(d))",
      "opts": [
        "['b', 'a']",
        "['a', 'b', 'a']",
        "['a', 'b']"
      ],
      "right": 2,
      "say": "It prints ['a', 'b']. Dicts keep insertion order, and updating an existing key doesn't move it.",
      "url": "/prep/python/group-totals-by-category/",
      "link": "Practice Python →",
      "topic": "python"
    },
    {
      "table": [
        "x",
        "5",
        "5",
        "9"
      ],
      "sql": "SELECT x, RANK() OVER (ORDER BY x DESC) r FROM t;",
      "opts": [
        "9→1, 5→2, 5→2",
        "9→1, 5→2, 5→3",
        "9→1, 5→3, 5→3"
      ],
      "right": 0,
      "say": "RANK gives ties the same rank and skips the next: 1, 2, 2. ROW_NUMBER would give 1, 2, 3.",
      "url": "/prep/sql/salary-rank-vs-dense-rank/",
      "link": "Practise ranking",
      "topic": "sql"
    },
    {
      "link": "Practise NULL arithmetic",
      "opts": [
        "5",
        "6",
        "NULL"
      ],
      "right": 1,
      "say": "It returns 6. NULL + 1 is NULL and SUM skips it, so you get 2 + 4 with no error and no warning.",
      "sql": "SELECT SUM(x + 1) FROM t;",
      "table": [
        "x",
        "1",
        "NULL",
        "3"
      ],
      "topic": "null-joins",
      "url": "/prep/sql/monthly-sales-total/"
    },
    {
      "table": [
        "status | amt",
        "paid | 100",
        "failed | 50",
        "paid | 20"
      ],
      "sql": "SELECT SUM(CASE WHEN status = 'paid'\n  THEN amt ELSE 0 END)\nFROM t;",
      "opts": [
        "170",
        "70",
        "120"
      ],
      "right": 2,
      "say": "It returns 120. Only paid amounts enter the sum; the failed row adds 0 instead of 50.",
      "url": "/prep/sql/monthly-sales-total/",
      "link": "Practise conditional sums",
      "topic": "group-window"
    },
    {
      "table": [
        "v",
        "'12abc'"
      ],
      "sql": "SELECT CAST(v AS INTEGER) FROM t;",
      "opts": [
        "0",
        "error",
        "12"
      ],
      "right": 2,
      "say": "It returns 12. SQLite's CAST reads the numeric prefix and ignores the rest. Stricter databases reject '12abc' outright, so clean the text first.",
      "url": "/prep/sql/top-products-by-revenue/",
      "link": "Practise types",
      "topic": "dates-strings"
    },
    {
      "table": [
        "python"
      ],
      "sql": "a = [[0]] * 2\na[0].append(1)\nprint(a)",
      "opts": [
        "[[0, 1], [0, 1]]",
        "[[0], [0, 1]]",
        "[[0, 1], [0]]"
      ],
      "right": 0,
      "say": "It prints [[0, 1], [0, 1]]. Multiplying a list repeats the same inner list object, it doesn't copy it.",
      "url": "/prep/python/chunk-records-into-batches/",
      "link": "Practice Python →",
      "topic": "python"
    },
    {
      "table": [
        "x",
        "5",
        "5",
        "9"
      ],
      "sql": "SELECT x, DENSE_RANK() OVER (ORDER BY x DESC) r FROM t;",
      "opts": [
        "9→1, 5→2, 5→2",
        "9→1, 5→3, 5→3",
        "9→1, 5→2, 5→3"
      ],
      "right": 0,
      "say": "DENSE_RANK gives 1, 2, 2 with no gap after ties. RANK would skip to 3 next.",
      "url": "/prep/sql/dense-rank-top-two-per-region/",
      "link": "Practise ranking",
      "topic": "sql"
    },
    {
      "link": "Practise join keys",
      "opts": [
        "4",
        "2",
        "1"
      ],
      "right": 2,
      "say": "It returns 1. NULL keys never match each other in a join, so only the 1 = 1 pair survives.",
      "sql": "-- b.id has 1 and NULL\nSELECT COUNT(*) FROM a JOIN b ON a.id = b.id;",
      "table": [
        "a.id",
        "1",
        "NULL"
      ],
      "topic": "null-joins",
      "url": "/prep/sql/orders-with-customer-names/"
    },
    {
      "table": [
        "x",
        "1",
        "2",
        "3"
      ],
      "sql": "SELECT COUNT(*) FROM t\nHAVING COUNT(*) > 5;",
      "opts": [
        "no rows",
        "0",
        "3"
      ],
      "right": 0,
      "say": "It returns no rows. Without GROUP BY the whole table is one group, and HAVING rejects that group entirely.",
      "url": "/prep/sql/departments-with-many-employees/",
      "link": "Practise HAVING",
      "topic": "group-window"
    },
    {
      "table": [
        "x",
        "1.9"
      ],
      "sql": "SELECT CAST(x AS INTEGER) FROM t;",
      "opts": [
        "1",
        "2",
        "1.9"
      ],
      "right": 0,
      "say": "It returns 1. Casting to INTEGER truncates toward zero, it does not round. Use ROUND(x) if you want 2.",
      "url": "/prep/sql/revenue-share-by-category/",
      "link": "Practise casting",
      "topic": "dates-strings"
    },
    {
      "table": [
        "python"
      ],
      "sql": "print(0.1 + 0.2 == 0.3)",
      "opts": [
        "0.3",
        "False",
        "True"
      ],
      "right": 1,
      "say": "It prints False. 0.1 + 0.2 is 0.30000000000000004 in binary floating point — compare with a tolerance.",
      "url": "/prep/python/validate-records-against-schema/",
      "link": "Practice Python →",
      "topic": "python"
    },
    {
      "table": [
        "dept",
        "'A'",
        "'A'",
        "'B'"
      ],
      "sql": "SELECT dept, AVG(sal) FROM e GROUP BY dept ORDER BY dept;",
      "opts": [
        "A 20, B 20",
        "A 40, B 20",
        "A 30, B 20"
      ],
      "right": 0,
      "say": "A averages (10+30)/2 = 20, B is 20. AVG is per group, not a running total.",
      "url": "/prep/sql/above-department-average/",
      "link": "Practise group averages",
      "topic": "sql"
    },
    {
      "link": "Practise inner joins",
      "opts": [
        "2",
        "3",
        "4"
      ],
      "right": 0,
      "say": "It returns 2. An inner join drops unmatched rows from both sides — 1 and 4 both vanish.",
      "sql": "-- b.id has 2, 3 and 4\nSELECT COUNT(*) FROM a JOIN b ON a.id = b.id;",
      "table": [
        "a.id",
        "1",
        "2",
        "3"
      ],
      "topic": "null-joins",
      "url": "/prep/sql/orders-with-customer-names/"
    },
    {
      "table": [
        "cat | amt",
        "A | 10",
        "A | 30",
        "B | 25"
      ],
      "sql": "SELECT cat, SUM(amt) AS s\nFROM t\nGROUP BY cat\nORDER BY s DESC\nLIMIT 1;",
      "opts": [
        "B | 25",
        "A | 30",
        "A | 40"
      ],
      "right": 2,
      "say": "It returns A | 40. Rows are grouped and summed first; only then does LIMIT 1 pick the top group.",
      "url": "/prep/sql/best-selling-product-per-category/",
      "link": "Practise top groups",
      "topic": "group-window"
    },
    {
      "table": [
        "x",
        "0.1"
      ],
      "sql": "SELECT x + 0.2 = 0.3 FROM t;",
      "opts": [
        "1",
        "0",
        "error"
      ],
      "right": 1,
      "say": "It returns 0. Binary floating point cannot hold 0.1 or 0.2 exactly, so the sum is not quite 0.3. Compare with ROUND, and keep money in integer cents.",
      "url": "/prep/sql/running-balance-per-account/",
      "link": "Practise money sums",
      "topic": "dates-strings"
    },
    {
      "table": [
        "python"
      ],
      "sql": "print(0 or 'x')",
      "opts": [
        "True",
        "0",
        "x"
      ],
      "right": 2,
      "say": "It prints x. or returns the first truthy operand itself, not a boolean — and 0 is falsy.",
      "url": "/prep/python/fill-missing-values-with-defaults/",
      "link": "Practice Python →",
      "topic": "python"
    },
    {
      "table": [
        "id",
        "1",
        "2",
        "3"
      ],
      "sql": "SELECT COUNT(*) FROM a JOIN b ON a.id = b.id;",
      "opts": [
        "1",
        "2",
        "3"
      ],
      "right": 1,
      "say": "It returns 2. The duplicate in b matches twice — joins multiply rows. This is join fan-out.",
      "url": "/prep/sql/join-fanout-preaggregate/",
      "link": "Practise join fan-out",
      "topic": "sql"
    },
    {
      "link": "Practise join fan-out",
      "opts": [
        "2",
        "6",
        "5"
      ],
      "right": 1,
      "say": "It returns 6. Every a row pairs with every b row: 2 x 3. A missing ON condition does exactly this.",
      "sql": "-- b.id has 10, 20 and 30\nSELECT COUNT(*) FROM a CROSS JOIN b;",
      "table": [
        "a.id",
        "1",
        "2"
      ],
      "topic": "null-joins",
      "url": "/prep/sql/join-fanout-preaggregate/"
    },
    {
      "table": [
        "a | b",
        "A | 1",
        "A | 1",
        "A | 2"
      ],
      "sql": "SELECT DISTINCT a, b\nFROM t\nORDER BY a, b;",
      "opts": [
        "A | 1, A | 2",
        "A | 1",
        "A | 1, A | 1, A | 2"
      ],
      "right": 0,
      "say": "It returns A | 1, A | 2. DISTINCT compares the whole row pair, so (A, 2) is not a duplicate of (A, 1).",
      "url": "/prep/sql/dedupe-users-keep-latest/",
      "link": "Practise DISTINCT",
      "topic": "group-window"
    },
    {
      "table": [
        "x",
        "1"
      ],
      "sql": "SELECT typeof(x), typeof('1') FROM t;",
      "opts": [
        "integer, integer",
        "text, text",
        "integer, text"
      ],
      "right": 2,
      "say": "It returns integer, text. The quotes make '1' text even though it looks like a number, and text sorts and compares differently.",
      "url": "/prep/sql/top-products-by-revenue/",
      "link": "Practise types",
      "topic": "dates-strings"
    },
    {
      "table": [
        "python"
      ],
      "sql": "print(sorted(['10', '2', '1']))",
      "opts": [
        "['1', '2', '10']",
        "['10', '2', '1']",
        "['1', '10', '2']"
      ],
      "right": 2,
      "say": "It prints ['1', '10', '2']. Strings sort character by character, so '10' comes before '2'.",
      "url": "/prep/python/top-k-by-score/",
      "link": "Practice Python →",
      "topic": "python"
    },
    {
      "table": [
        "id",
        "1",
        "2",
        "3"
      ],
      "sql": "SELECT COUNT(*) FROM a LEFT JOIN b ON a.id = b.id WHERE b.id IS NULL;",
      "opts": [
        "1",
        "2",
        "3"
      ],
      "right": 1,
      "say": "It returns 2: ids 1 and 3 have no match. That is the anti-join pattern.",
      "url": "/prep/sql/customers-with-no-orders/",
      "link": "Practise anti-joins",
      "topic": "sql"
    },
    {
      "link": "Practise join fan-out",
      "opts": [
        "2",
        "3",
        "6"
      ],
      "right": 2,
      "say": "It returns 6. Each of the 2 left rows matches all 3 right rows — duplicates on both sides multiply.",
      "sql": "-- b.id has 1, 1 and 1\nSELECT COUNT(*) FROM a JOIN b ON a.id = b.id;",
      "table": [
        "a.id",
        "1",
        "1"
      ],
      "topic": "null-joins",
      "url": "/prep/sql/join-fanout-preaggregate/"
    },
    {
      "table": [
        "a | b",
        "x | 1",
        "x | 1",
        "x | 2",
        "y | 1"
      ],
      "sql": "SELECT a, b\nFROM t\nGROUP BY a, b\nHAVING COUNT(*) > 1\nORDER BY a, b;",
      "opts": [
        "x | 1, x | 2",
        "x | 1, y | 1",
        "x | 1"
      ],
      "right": 2,
      "say": "It returns x | 1. Only the exact pair (x, 1) repeats; (x, 2) shares a but is a different row.",
      "url": "/prep/sql/duplicate-payment-references/",
      "link": "Practise duplicates",
      "topic": "group-window"
    },
    {
      "table": [
        "v",
        "'5'"
      ],
      "sql": "SELECT v || 5, v + 5 FROM t;",
      "opts": [
        "55, 10",
        "10, 10",
        "55, 55"
      ],
      "right": 0,
      "say": "It returns 55, 10. || joins text, so '5' and 5 become '55'. The + operator treats '5' as a number and adds.",
      "url": "/prep/sql/revenue-share-by-category/",
      "link": "Practise types",
      "topic": "dates-strings"
    },
    {
      "table": [
        "python"
      ],
      "sql": "fs = [lambda: i for i in range(3)]\nprint(fs[0]())",
      "opts": [
        "3",
        "0",
        "2"
      ],
      "right": 2,
      "say": "It prints 2. Closures capture the variable, not its value — by call time i is 2 for all of them.",
      "url": "/prep/python/retry-with-exponential-backoff/",
      "link": "Practice Python →",
      "topic": "python"
    },
    {
      "table": [
        "v",
        "'10'",
        "'9'",
        "'100'"
      ],
      "sql": "SELECT MAX(v) FROM t;",
      "opts": [
        "100",
        "9",
        "10"
      ],
      "right": 1,
      "say": "It returns '9'. These are text, so MAX compares letter by letter: '9' beats '100'. Cast to a number first.",
      "url": "/prep/sql/top-products-by-revenue/",
      "link": "Practise types",
      "topic": "sql"
    },
    {
      "link": "Practise join fan-out",
      "opts": [
        "250",
        "200",
        "150"
      ],
      "right": 0,
      "say": "It returns 250. Order 1 has two items, so its 100 is counted twice — fan-out inflates the sum.",
      "sql": "-- items.order_id has 1, 1 and 2\nSELECT SUM(o.amt) FROM orders o\nJOIN items i ON i.order_id = o.id;",
      "table": [
        "orders.id | amt",
        "1 | 100",
        "2 | 50"
      ],
      "topic": "null-joins",
      "url": "/prep/sql/join-fanout-preaggregate/"
    },
    {
      "table": [
        "id | name",
        "2 | Ann",
        "1 | Ann",
        "3 | Bob"
      ],
      "sql": "SELECT name, MIN(id)\nFROM t\nGROUP BY name\nORDER BY name;",
      "opts": [
        "Ann | 1, Bob | 3",
        "Ann | 2, Bob | 3",
        "Ann | 1"
      ],
      "right": 0,
      "say": "It returns Ann | 1, Bob | 3. MIN(id) keeps the earliest id per group, regardless of the order rows are shown in.",
      "url": "/prep/sql/dedupe-users-keep-latest/",
      "link": "Practise dedupe",
      "topic": "group-window"
    },
    {
      "table": [
        "x",
        "95"
      ],
      "sql": "SELECT CASE WHEN x >= 50 THEN 'pass' WHEN x >= 90 THEN 'top' ELSE 'fail' END FROM t;",
      "opts": [
        "top",
        "pass",
        "fail"
      ],
      "right": 1,
      "say": "It returns pass. CASE stops at the first condition that matches, and 95 already passes the >= 50 test. Put the strictest condition first.",
      "url": "/prep/sql/order-size-buckets/",
      "link": "Practise CASE buckets",
      "topic": "dates-strings"
    },
    {
      "table": [
        "pyspark"
      ],
      "sql": "df2 = df.filter(df.age > 18)\n# no action called yet\n# what has run on the cluster?",
      "opts": [
        "Nothing — Spark is lazy",
        "Only the schema was scanned",
        "The filter ran immediately"
      ],
      "right": 0,
      "say": "It returns nothing yet. Transformations only build a plan; nothing runs until an action like count() or collect().",
      "url": "/prep/pyspark-practice/",
      "link": "Practice PySpark →",
      "topic": "pyspark"
    },
    {
      "table": [
        "n",
        "7",
        "8",
        "9"
      ],
      "sql": "SELECT n / 2 FROM t ORDER BY n;",
      "opts": [
        "3, 4, 4",
        "3.5, 4, 4.5",
        "4, 4, 5"
      ],
      "right": 0,
      "say": "In SQLite and Postgres, integer divided by integer stays integer: 7/2 = 3. Use n / 2.0 for decimals.",
      "url": "/prep/sql/revenue-share-by-category/",
      "link": "Practise division traps",
      "topic": "sql"
    },
    {
      "link": "Practise join fan-out",
      "opts": [
        "200",
        "100",
        "300"
      ],
      "right": 1,
      "say": "It returns 100. SUM(DISTINCT) also collapses the two legit 100 orders into one — pre-aggregate instead.",
      "sql": "-- items.order_id has 1, 1 and 2\nSELECT SUM(DISTINCT o.amt) FROM orders o\nJOIN items i ON i.order_id = o.id;",
      "table": [
        "orders.id | amt",
        "1 | 100",
        "2 | 100"
      ],
      "topic": "null-joins",
      "url": "/prep/sql/join-fanout-preaggregate/"
    },
    {
      "table": [
        "x",
        "1",
        "1",
        "2"
      ],
      "sql": "SELECT x FROM t\nUNION\nSELECT x FROM t\nORDER BY x;",
      "opts": [
        "1, 1, 1, 1, 2, 2",
        "1, 1, 2",
        "1, 2"
      ],
      "right": 2,
      "say": "It returns 1, 2. UNION removes duplicates across both sides; UNION ALL would keep all six rows.",
      "url": "/prep/sql/union-active-user-ids/",
      "link": "Practise UNION",
      "topic": "group-window"
    },
    {
      "table": [
        "x",
        "NULL"
      ],
      "sql": "SELECT CASE x WHEN NULL THEN 'none' ELSE 'other' END FROM t;",
      "opts": [
        "none",
        "NULL",
        "other"
      ],
      "right": 2,
      "say": "It returns other. CASE x WHEN NULL tests x = NULL, which is never true. Write CASE WHEN x IS NULL THEN 'none' instead.",
      "url": "/prep/sql/orders-per-status/",
      "link": "Practise CASE with NULLs",
      "topic": "dates-strings"
    },
    {
      "table": [
        "pyspark"
      ],
      "sql": "type(df.count())  # df has 3 rows",
      "opts": [
        "list of Rows",
        "int",
        "DataFrame"
      ],
      "right": 1,
      "say": "It returns int — 3. count() is an action that brings back a single number; collect() is the one returning a list of Rows.",
      "url": "/prep/pyspark-practice/",
      "link": "Practice PySpark →",
      "topic": "pyspark"
    },
    {
      "table": [
        "s",
        "' a '",
        "'a'",
        "'b'"
      ],
      "sql": "SELECT COUNT(DISTINCT s) FROM t;",
      "opts": [
        "2",
        "3",
        "1"
      ],
      "right": 1,
      "say": "It returns 3. ' a ' with spaces is a different value from 'a'. TRIM before you dedupe.",
      "url": "/prep/sql/dedupe-users-keep-latest/",
      "link": "Practise dedupe",
      "topic": "sql"
    },
    {
      "link": "Practise counting after joins",
      "opts": [
        "3, 3",
        "2, 2",
        "3, 2"
      ],
      "right": 2,
      "say": "It returns 3, 2. The join makes 3 rows but there are only 2 customers — COUNT(*) counts joined rows.",
      "sql": "-- orders.customer_id has 1, 1 and 2\nSELECT COUNT(*), COUNT(DISTINCT c.id)\nFROM customers c\nJOIN orders o ON o.customer_id = c.id;",
      "table": [
        "customers.id",
        "1",
        "2"
      ],
      "topic": "null-joins",
      "url": "/prep/sql/employee-count-per-department/"
    },
    {
      "table": [
        "dept | sal",
        "A | 30",
        "A | 10",
        "B | 20"
      ],
      "sql": "SELECT dept, sal, ROW_NUMBER() OVER (\n  PARTITION BY dept ORDER BY sal DESC) AS rn\nFROM t\nORDER BY dept, sal DESC;",
      "opts": [
        "A | 30 | 1, A | 10 | 2, B | 20 | 1",
        "A | 30 | 1, A | 10 | 2, B | 20 | 3",
        "A | 30 | 1, A | 10 | 1, B | 20 | 1"
      ],
      "right": 0,
      "say": "It returns A | 30 | 1, A | 10 | 2, B | 20 | 1. PARTITION BY restarts numbering for B, so B's top salary is rn 1, not 3.",
      "url": "/prep/sql/top-earner-per-department/",
      "link": "Practise ROW_NUMBER",
      "topic": "group-window"
    },
    {
      "table": [
        "status | amt",
        "'paid' | 10",
        "'pending' | 100",
        "'paid' | 20"
      ],
      "sql": "SELECT SUM(CASE WHEN status = 'paid' THEN amt END) FROM t;",
      "opts": [
        "130",
        "30",
        "NULL"
      ],
      "right": 1,
      "say": "It returns 30. With no ELSE, the pending row gives NULL and SUM skips it. That is the conditional-sum pattern.",
      "url": "/prep/sql/pivot-revenue-by-channel/",
      "link": "Practise conditional sums",
      "topic": "dates-strings"
    },
    {
      "table": [
        "pyspark"
      ],
      "sql": "rows: (1,'a'), (1,'b'), (2,'c')\ndf.dropDuplicates(['id']).count()",
      "opts": [
        "2",
        "1",
        "3"
      ],
      "right": 0,
      "say": "It returns 2. With a subset, only those columns decide duplicates — the differing second column is ignored.",
      "url": "/prep/pyspark-practice/",
      "link": "Practice PySpark →",
      "topic": "pyspark"
    },
    {
      "table": [
        "x",
        "1",
        "2",
        "3",
        "4"
      ],
      "sql": "SELECT x, SUM(x) OVER (ORDER BY x) s FROM t;",
      "opts": [
        "last row s = 10",
        "last row s = 4",
        "every row s = 10"
      ],
      "right": 0,
      "say": "The running total ends at 10 on the last row: 1, 3, 6, 10. Without ORDER BY every row would show 10.",
      "url": "/prep/sql/running-total-of-payments/",
      "link": "Practise running totals",
      "topic": "sql"
    },
    {
      "link": "Practise LEFT JOIN counts",
      "opts": [
        "2, 1",
        "2, 2",
        "1, 1"
      ],
      "right": 0,
      "say": "It returns 2, 1. The unmatched customer is still a row, but COUNT(o.customer_id) skips its NULL.",
      "sql": "-- orders.customer_id has just 1\nSELECT COUNT(*), COUNT(o.customer_id)\nFROM customers c\nLEFT JOIN orders o ON o.customer_id = c.id;",
      "table": [
        "customers.id",
        "1",
        "2"
      ],
      "topic": "null-joins",
      "url": "/prep/sql/customers-with-no-orders/"
    },
    {
      "table": [
        "uid | day | val",
        "1 | 1 | 10",
        "1 | 2 | 20",
        "2 | 1 | 30"
      ],
      "sql": "SELECT uid, val FROM (\n  SELECT uid, val, ROW_NUMBER() OVER (\n    PARTITION BY uid ORDER BY day DESC) AS rn\n  FROM t)\nWHERE rn = 1\nORDER BY uid;",
      "opts": [
        "1 | 10, 2 | 30",
        "1 | 20",
        "1 | 20, 2 | 30"
      ],
      "right": 2,
      "say": "It returns 1 | 20, 2 | 30. rn = 1 is each uid's latest day, so uid 1 keeps 20, not its first value 10.",
      "url": "/prep/sql/latest-order-per-customer/",
      "link": "Practise dedupe",
      "topic": "group-window"
    },
    {
      "table": [
        "dept",
        "'A'",
        "'B'",
        "'C'"
      ],
      "sql": "SELECT dept FROM t ORDER BY CASE dept WHEN 'B' THEN 0 WHEN 'A' THEN 1 ELSE 2 END;",
      "opts": [
        "B, A, C",
        "A, B, C",
        "C, B, A"
      ],
      "right": 0,
      "say": "It returns B, A, C. A CASE in ORDER BY lets you sort by your own order instead of alphabetically.",
      "url": "/prep/sql/orders-per-status/",
      "link": "Practise custom ordering",
      "topic": "dates-strings"
    },
    {
      "table": [
        "pyspark"
      ],
      "sql": "df has nulls in a string col 'name'\nand an int col 'age'\ndf.fillna(0)  # what happens to name?",
      "opts": [
        "Filled with '0'",
        "Still null",
        "Filled with ''"
      ],
      "right": 1,
      "say": "It returns name still null. fillna(0) only fills numeric columns — pass a dict like {'name': ''} for strings.",
      "url": "/prep/pyspark-practice/",
      "link": "Practice PySpark →",
      "topic": "pyspark"
    },
    {
      "table": [
        "x",
        "1",
        "2",
        "3"
      ],
      "sql": "SELECT x FROM t WHERE x IN (SELECT x FROM t WHERE x > 1) AND x < 3;",
      "opts": [
        "2",
        "1 and 2",
        "2 and 3"
      ],
      "right": 0,
      "say": "Only 2 passes both filters. IN gives {2,3}, then x < 3 removes 3.",
      "url": "/prep/sql/customers-bought-both/",
      "link": "Practise subqueries",
      "topic": "sql"
    },
    {
      "link": "Practise LEFT JOIN filters",
      "opts": [
        "2",
        "1",
        "0"
      ],
      "right": 1,
      "say": "It returns 1. The WHERE rejects customer 2's NULL-extended row, so the LEFT JOIN acts like an inner join.",
      "sql": "-- customers.id has 1 and 2\nSELECT COUNT(*) FROM customers c\nLEFT JOIN orders o ON o.customer_id = c.id\nWHERE o.amt > 50;",
      "table": [
        "orders.customer_id | amt",
        "1 | 100",
        "1 | 10"
      ],
      "topic": "null-joins",
      "url": "/prep/sql/customers-with-no-orders/"
    },
    {
      "table": [
        "name | sal",
        "Ann | 30",
        "Bob | 10",
        "Cy | 20"
      ],
      "sql": "SELECT name, RANK() OVER (\n  ORDER BY sal DESC) AS r\nFROM t\nORDER BY name;",
      "opts": [
        "Ann | 1, Bob | 3, Cy | 2",
        "Ann | 1, Bob | 2, Cy | 3",
        "Ann | 3, Bob | 1, Cy | 2"
      ],
      "right": 0,
      "say": "It returns Ann | 1, Bob | 3, Cy | 2. RANK follows salary order inside OVER, even though rows print in name order.",
      "url": "/prep/sql/salary-rank-vs-dense-rank/",
      "link": "Practise ranking",
      "topic": "group-window"
    },
    {
      "table": [
        "x",
        "1",
        "2",
        "2"
      ],
      "sql": "SELECT x FROM t WHERE x = 1 UNION SELECT x FROM t WHERE x >= 1 ORDER BY 1;",
      "opts": [
        "1, 1, 2, 2",
        "1, 2",
        "2"
      ],
      "right": 1,
      "say": "It returns 1, 2. UNION removes duplicates across both sides, including the repeated 2. UNION ALL would keep all four rows.",
      "url": "/prep/sql/union-active-user-ids/",
      "link": "Practise UNION",
      "topic": "dates-strings"
    },
    {
      "table": [
        "pyspark"
      ],
      "sql": "df has columns: id, age\ndf.withColumn('age', df.age + 1)\n# how many columns now?",
      "opts": [
        "3",
        "2",
        "Error: duplicate column"
      ],
      "right": 1,
      "say": "It returns 2 columns. withColumn with an existing name replaces that column in place.",
      "url": "/prep/pyspark-practice/",
      "link": "Practice PySpark →",
      "topic": "pyspark"
    },
    {
      "table": [
        "g",
        "'A'",
        "'B'",
        "'A'"
      ],
      "sql": "SELECT COUNT(*) FROM (SELECT DISTINCT g FROM t);",
      "opts": [
        "2",
        "3",
        "1"
      ],
      "right": 0,
      "say": "It returns 2. DISTINCT collapses the two A rows into one group value.",
      "url": "/prep/sql/union-active-user-ids/",
      "link": "Practise DISTINCT",
      "topic": "sql"
    },
    {
      "link": "Practise LEFT JOIN filters",
      "opts": [
        "0",
        "1",
        "2"
      ],
      "right": 2,
      "say": "It returns 2. A filter in ON only stops the match — both customers stay, with NULL order columns.",
      "sql": "-- customers.id has 1 and 2\nSELECT COUNT(*) FROM customers c\nLEFT JOIN orders o\n  ON o.customer_id = c.id AND o.amt > 50;",
      "table": [
        "orders.customer_id | amt",
        "1 | 10",
        "2 | 10"
      ],
      "topic": "null-joins",
      "url": "/prep/sql/customers-with-no-orders/"
    },
    {
      "table": [
        "day | amt",
        "1 | 100",
        "2 | 130",
        "3 | 120"
      ],
      "sql": "SELECT day, amt - LAG(amt) OVER (\n  ORDER BY day) AS diff\nFROM t\nORDER BY day;",
      "opts": [
        "1 | 0, 2 | 30, 3 | -10",
        "1 | NULL, 2 | -30, 3 | 10",
        "1 | NULL, 2 | 30, 3 | -10"
      ],
      "right": 2,
      "say": "It returns 1 | NULL, 2 | 30, 3 | -10. The first row has no previous row, so its diff is NULL, not 0.",
      "url": "/prep/sql/month-over-month-revenue/",
      "link": "Practise LAG",
      "topic": "group-window"
    },
    {
      "table": [
        "x",
        "1",
        "1",
        "2"
      ],
      "sql": "SELECT COUNT(*) FROM (SELECT x FROM t UNION ALL SELECT x FROM t WHERE x = 1);",
      "opts": [
        "3",
        "2",
        "5"
      ],
      "right": 2,
      "say": "It returns 5. UNION ALL keeps every row: 3 from the first side plus the two 1s again. Plain UNION would collapse them.",
      "url": "/prep/sql/union-active-user-ids/",
      "link": "Practise UNION ALL",
      "topic": "dates-strings"
    },
    {
      "table": [
        "pyspark"
      ],
      "sql": "left ids: 1, 2   right ids: 1\ndf1.join(df2, 'id', 'left').count()",
      "opts": [
        "2",
        "1",
        "3"
      ],
      "right": 0,
      "say": "It returns 2. A left join keeps every left row; id 2 survives with nulls in the right-side columns.",
      "url": "/prep/pyspark-practice/",
      "link": "Practice PySpark →",
      "topic": "pyspark"
    },
    {
      "table": [
        "x",
        "NULL",
        "NULL",
        "1"
      ],
      "sql": "SELECT COUNT(DISTINCT x) FROM t;",
      "opts": [
        "1",
        "2",
        "3"
      ],
      "right": 0,
      "say": "It returns 1. COUNT DISTINCT ignores NULLs entirely, even repeated ones.",
      "url": "/prep/sql/cumulative-distinct-buyers/",
      "link": "Practise distinct counts",
      "topic": "sql"
    },
    {
      "link": "Practise LEFT JOIN averages",
      "opts": [
        "45",
        "90",
        "60"
      ],
      "right": 0,
      "say": "It returns 45. COALESCE makes the two unmatched customers 0s and AVG divides 180 by all 4 joined rows — plain AVG(o.amt) gives 90.",
      "sql": "-- customers.id has 1, 2 and 3\nSELECT AVG(COALESCE(o.amt, 0))\nFROM customers c\nLEFT JOIN orders o ON o.customer_id = c.id;",
      "table": [
        "orders.customer_id | amt",
        "1 | 90",
        "1 | 90"
      ],
      "topic": "null-joins",
      "url": "/prep/sql/monthly-sales-total/"
    },
    {
      "table": [
        "day | price",
        "1 | 10",
        "2 | 15",
        "3 | 12"
      ],
      "sql": "SELECT day, LEAD(price) OVER (\n  ORDER BY day) AS next_price\nFROM t\nORDER BY day;",
      "opts": [
        "1 | 15, 2 | 12, 3 | NULL",
        "1 | 10, 2 | 15, 3 | 12",
        "1 | 15, 2 | 12, 3 | 12"
      ],
      "right": 0,
      "say": "It returns 1 | 15, 2 | 12, 3 | NULL. LEAD looks one row ahead; the last row has no next row, so it gets NULL.",
      "url": "/prep/sql/next-event-per-user/",
      "link": "Practise LEAD",
      "topic": "group-window"
    },
    {
      "table": [
        "x",
        "1",
        "2",
        "2",
        "3"
      ],
      "sql": "SELECT x FROM t EXCEPT SELECT x FROM t WHERE x = 2 ORDER BY 1;",
      "opts": [
        "1, 3",
        "1, 2, 3",
        "3"
      ],
      "right": 0,
      "say": "It returns 1, 3. EXCEPT works on sets: it drops every row matching the right side and removes duplicates as it goes.",
      "url": "/prep/sql/customers-with-no-orders/",
      "link": "Practise EXCEPT",
      "topic": "dates-strings"
    },
    {
      "table": [
        "pyspark"
      ],
      "sql": "one group, values: 1, null\ndf.groupBy('g').count() vs\ncount('value') for that group",
      "opts": [
        "both 2",
        "both 1",
        "count()=2, count('value')=1"
      ],
      "right": 2,
      "say": "It returns 2 vs 1. count(*) counts rows; count(col) skips nulls in that column.",
      "url": "/prep/pyspark-practice/",
      "link": "Practice PySpark →",
      "topic": "pyspark"
    },
    {
      "table": [
        "amt",
        "100",
        "-100",
        "50"
      ],
      "sql": "SELECT SUM(amt), SUM(ABS(amt)) FROM t;",
      "opts": [
        "50, 250",
        "50, 50",
        "250, 250"
      ],
      "right": 0,
      "say": "Net is 50, gross is 250. Refunds cancel in SUM, which hides real volume.",
      "url": "/prep/sql/running-balance-per-account/",
      "link": "Practise money sums",
      "topic": "sql"
    },
    {
      "link": "Practise anti-joins",
      "opts": [
        "0",
        "2",
        "3"
      ],
      "right": 1,
      "say": "It returns 2. NOT EXISTS checks row by row, so the NULL order does not poison it the way NOT IN does.",
      "sql": "-- customers.id has 1, 2 and 3\nSELECT COUNT(*) FROM customers c\nWHERE NOT EXISTS (\n  SELECT 1 FROM orders o\n  WHERE o.customer_id = c.id);",
      "table": [
        "orders.customer_id",
        "1",
        "NULL"
      ],
      "topic": "null-joins",
      "url": "/prep/sql/not-exists-null-trap/"
    },
    {
      "table": [
        "day | amt",
        "1 | 50",
        "2 | 70"
      ],
      "sql": "SELECT day, LAG(amt, 1, 0) OVER (\n  ORDER BY day) AS prev\nFROM t\nORDER BY day;",
      "opts": [
        "1 | NULL, 2 | 50",
        "1 | 50, 2 | 70",
        "1 | 0, 2 | 50"
      ],
      "right": 2,
      "say": "It returns 1 | 0, 2 | 50. LAG's third argument is the default for missing rows, replacing NULL with 0.",
      "url": "/prep/sql/product-monthly-growth-lag/",
      "link": "Practise LAG",
      "topic": "group-window"
    },
    {
      "table": [
        "id | tag",
        "1 | 'A'",
        "1 | 'B'",
        "2 | 'A'"
      ],
      "sql": "SELECT id FROM t WHERE tag = 'A' INTERSECT SELECT id FROM t WHERE tag = 'B' ORDER BY 1;",
      "opts": [
        "2",
        "1, 2",
        "1"
      ],
      "right": 2,
      "say": "It returns 1. INTERSECT keeps only ids present on both sides, so only the id with both tags survives. That is the bought-both pattern.",
      "url": "/prep/sql/customers-bought-both/",
      "link": "Practise INTERSECT",
      "topic": "dates-strings"
    },
    {
      "table": [
        "pyspark"
      ],
      "sql": "df.cache()\n# no action called after it\n# is df in memory now?",
      "opts": [
        "No — cache is lazy too",
        "Yes, cached immediately",
        "Only the first partition"
      ],
      "right": 0,
      "say": "It returns no. cache() just marks the plan; the data is materialized on the first action that follows.",
      "url": "/prep/pyspark-practice/",
      "link": "Practice PySpark →",
      "topic": "pyspark"
    },
    {
      "link": "Practise anti-joins",
      "opts": [
        "0",
        "1",
        "2"
      ],
      "right": 2,
      "say": "It returns 2. Customer 1 matched but has a NULL coupon, customer 2 never matched — test the key, not a nullable column.",
      "sql": "-- customers.id has 1 and 2\nSELECT COUNT(*) FROM customers c\nLEFT JOIN orders o ON o.customer_id = c.id\nWHERE o.coupon IS NULL;",
      "table": [
        "orders.customer_id | coupon",
        "1 | NULL",
        "1 | 'SAVE10'"
      ],
      "topic": "null-joins",
      "url": "/prep/sql/customers-with-no-orders/"
    },
    {
      "table": [
        "uid | day | amt",
        "1 | 1 | 100",
        "1 | 2 | 130",
        "2 | 1 | 50"
      ],
      "sql": "SELECT uid, day, amt - LAG(amt) OVER (\n  PARTITION BY uid ORDER BY day) AS diff\nFROM t\nORDER BY uid, day;",
      "opts": [
        "1 | 1 | NULL, 1 | 2 | 30, 2 | 1 | NULL",
        "1 | 1 | NULL, 1 | 2 | 30, 2 | 1 | -80",
        "1 | 1 | 0, 1 | 2 | 30, 2 | 1 | 0"
      ],
      "right": 0,
      "say": "It returns 1 | 1 | NULL, 1 | 2 | 30, 2 | 1 | NULL. PARTITION BY uid stops LAG at each user boundary; uid 2 does not compare against uid 1's 130.",
      "url": "/prep/sql/sessionize-events/",
      "link": "Practise partitioned LAG",
      "topic": "group-window"
    },
    {
      "table": [
        "x",
        "10",
        "20",
        "60"
      ],
      "sql": "SELECT COUNT(*) FROM t WHERE x > (SELECT AVG(x) FROM t);",
      "opts": [
        "2",
        "1",
        "0"
      ],
      "right": 1,
      "say": "It returns 1. The average is 30, pulled up by the 60 itself, so only that row beats it.",
      "url": "/prep/sql/employees-above-average-salary/",
      "link": "Practise subqueries",
      "topic": "dates-strings"
    },
    {
      "table": [
        "pyspark"
      ],
      "sql": "df has 200 partitions\nwhich can take it to 400?",
      "opts": [
        "coalesce(400)",
        "both",
        "repartition(400)"
      ],
      "right": 2,
      "say": "It returns repartition(400). coalesce can only reduce partitions (without a full shuffle); repartition can go either way.",
      "url": "/prep/pyspark-practice/",
      "link": "Practice PySpark →",
      "topic": "pyspark"
    },
    {
      "link": "Practise anti-join conditions",
      "opts": [
        "2",
        "1",
        "3"
      ],
      "right": 0,
      "say": "It returns 2. Customer 1 has no paid order and customer 3 has none at all — the status filter belongs in ON.",
      "sql": "-- customers.id has 1, 2 and 3\nSELECT COUNT(*) FROM customers c\nLEFT JOIN orders o\n  ON o.customer_id = c.id AND o.status = 'paid'\nWHERE o.customer_id IS NULL;",
      "table": [
        "orders.customer_id | status",
        "1 | 'unpaid'",
        "2 | 'paid'"
      ],
      "topic": "null-joins",
      "url": "/prep/sql/customers-with-no-orders/"
    },
    {
      "table": [
        "day | amt",
        "1 | 10",
        "2 | 20",
        "3 | 30",
        "4 | 40"
      ],
      "sql": "SELECT day, SUM(amt) OVER (\n  ORDER BY day\n  ROWS BETWEEN 1 PRECEDING\n    AND CURRENT ROW) AS s\nFROM t\nORDER BY day;",
      "opts": [
        "1 | 10, 2 | 30, 3 | 60, 4 | 100",
        "1 | 30, 2 | 50, 3 | 70, 4 | 40",
        "1 | 10, 2 | 30, 3 | 50, 4 | 70"
      ],
      "right": 2,
      "say": "It returns 1 | 10, 2 | 30, 3 | 50, 4 | 70. The frame holds the current and previous row only, so day 3 is 20 + 30, not a running total.",
      "url": "/prep/sql/three-day-moving-average/",
      "link": "Practise window frames",
      "topic": "group-window"
    },
    {
      "table": [
        "x",
        "1"
      ],
      "sql": "WITH t AS (SELECT 99 AS x) SELECT x FROM t;",
      "opts": [
        "99",
        "1",
        "error"
      ],
      "right": 0,
      "say": "It returns 99. The CTE named t shadows the real table t for this query. Rename CTEs so they cannot hide a table.",
      "url": "/prep/sql/dedupe-users-keep-latest/",
      "link": "Practise CTEs",
      "topic": "dates-strings"
    },
    {
      "table": [
        "pyspark"
      ],
      "sql": "row: id=1, tags=[]  (empty array)\ndf.select('id', explode('tags'))\n# rows out for id=1?",
      "opts": [
        "1 row, tag=null",
        "1 row, tag=[]",
        "0 rows"
      ],
      "right": 2,
      "say": "It returns 0 rows. explode drops empty (and null) arrays — use explode_outer to keep the row with a null.",
      "url": "/prep/pyspark-practice/",
      "link": "Practice PySpark →",
      "topic": "pyspark"
    },
    {
      "link": "Practise semi-joins",
      "opts": [
        "3",
        "1",
        "2"
      ],
      "right": 1,
      "say": "It returns 1. IN tests membership once per customer — a JOIN would return customer 1 three times.",
      "sql": "-- customers.id has 1 and 2\nSELECT COUNT(*) FROM customers\nWHERE id IN (SELECT customer_id FROM orders);",
      "table": [
        "orders.customer_id",
        "1",
        "1",
        "1"
      ],
      "topic": "null-joins",
      "url": "/prep/sql/customers-bought-both/"
    },
    {
      "table": [
        "x | amt",
        "1 | 10",
        "1 | 20",
        "2 | 30"
      ],
      "sql": "SELECT x, SUM(amt) OVER (\n  ORDER BY x) AS s\nFROM t\nORDER BY x, amt;",
      "opts": [
        "1 | 30, 1 | 30, 2 | 60",
        "1 | 10, 1 | 30, 2 | 60",
        "1 | 60, 1 | 60, 2 | 60"
      ],
      "right": 0,
      "say": "It returns 1 | 30, 1 | 30, 2 | 60. The default frame is RANGE, so peer rows with the same x enter together and both show 30; ROWS would give 10 then 30.",
      "url": "/prep/sql/rows-vs-range-frame/",
      "link": "Practise window frames",
      "topic": "group-window"
    },
    {
      "table": [
        "dept | sal",
        "'A' | 10",
        "'A' | 30",
        "'B' | 20"
      ],
      "sql": "SELECT COUNT(*) FROM t e WHERE sal = (SELECT MAX(sal) FROM t WHERE dept = e.dept);",
      "opts": [
        "1",
        "3",
        "2"
      ],
      "right": 2,
      "say": "It returns 2. The inner MAX is per department because it references e.dept, so both department tops count, not just the global 30.",
      "url": "/prep/sql/top-earner-per-department/",
      "link": "Practise per-group maxima",
      "topic": "dates-strings"
    },
    {
      "table": [
        "pyspark"
      ],
      "sql": "when(df.age >= 18, 'adult')\n# no otherwise; age=10 gives?",
      "opts": [
        "''",
        "null",
        "'minor'"
      ],
      "right": 1,
      "say": "It returns null. A when() chain without otherwise() yields null for every unmatched row.",
      "url": "/prep/pyspark-practice/",
      "link": "Practice PySpark →",
      "topic": "pyspark"
    },
    {
      "link": "Practise counts per group",
      "opts": [
        "1, 2",
        "1, 2; 2, 1",
        "1, 2; 2, 0"
      ],
      "right": 2,
      "say": "It returns 1, 2; 2, 0. COUNT(o.customer_id) gives 0 for the unmatched customer — COUNT(*) would wrongly give 1.",
      "sql": "-- orders.customer_id has 1 and 1\nSELECT c.id, COUNT(o.customer_id)\nFROM customers c\nLEFT JOIN orders o ON o.customer_id = c.id\nGROUP BY c.id ORDER BY c.id;",
      "table": [
        "customers.id",
        "1",
        "2"
      ],
      "topic": "null-joins",
      "url": "/prep/sql/employee-count-per-department/"
    },
    {
      "table": [
        "x",
        "10",
        "20",
        "30"
      ],
      "sql": "SELECT x, LAST_VALUE(x) OVER (\n  ORDER BY x) AS lv\nFROM t\nORDER BY x;",
      "opts": [
        "10 | 30, 20 | 30, 30 | 30",
        "10 | 10, 20 | 10, 30 | 10",
        "10 | 10, 20 | 20, 30 | 30"
      ],
      "right": 2,
      "say": "It returns 10 | 10, 20 | 20, 30 | 30. The default frame ends at the current row, so LAST_VALUE is just the current x; extend it to UNBOUNDED FOLLOWING to get 30.",
      "url": "/prep/sql/first-and-last-price/",
      "link": "Practise window frames",
      "topic": "group-window"
    },
    {
      "table": [
        "x",
        "NULL",
        "2",
        "1"
      ],
      "sql": "SELECT x FROM t ORDER BY x;",
      "opts": [
        "1, 2, NULL",
        "NULL, 1, 2",
        "2, 1, NULL"
      ],
      "right": 1,
      "say": "It returns NULL, 1, 2. In SQLite NULL sorts first in ascending order; Postgres puts it last. Say NULLS FIRST or NULLS LAST where your database allows it.",
      "url": "/prep/sql/employees-without-manager/",
      "link": "Practise NULL sorting",
      "topic": "dates-strings"
    },
    {
      "table": [
        "pyspark"
      ],
      "sql": "df.distinct() vs\ndf.dropDuplicates()  # no subset",
      "opts": [
        "dropDuplicates errors",
        "distinct keeps more rows",
        "Same result"
      ],
      "right": 2,
      "say": "It returns the same result. With no subset, dropDuplicates() dedupes on the full row, exactly like distinct().",
      "url": "/prep/pyspark-practice/",
      "link": "Practice PySpark →",
      "topic": "pyspark"
    },
    {
      "link": "Practise self-joins",
      "opts": [
        "6",
        "3",
        "9"
      ],
      "right": 0,
      "say": "It returns 6. Every pair counts both ways, (1,2) and (2,1) — use a.x < b.x for 3 unordered pairs.",
      "sql": "SELECT COUNT(*) FROM t a\nJOIN t b ON a.x <> b.x;",
      "table": [
        "x",
        "1",
        "2",
        "3"
      ],
      "topic": "null-joins",
      "url": "/prep/sql/products-bought-together/"
    },
    {
      "table": [
        "dept | amt",
        "A | 10",
        "A | 20",
        "B | 5"
      ],
      "sql": "SELECT dept, amt, SUM(amt) OVER (\n  PARTITION BY dept) AS total\nFROM t\nORDER BY dept, amt;",
      "opts": [
        "A | 10 | 30, A | 20 | 30, B | 5 | 5",
        "A | 30, B | 5",
        "A | 10 | 10, A | 20 | 30, B | 5 | 35"
      ],
      "right": 0,
      "say": "It returns A | 10 | 30, A | 20 | 30, B | 5 | 5. The window total repeats on every row; unlike GROUP BY, no rows collapse.",
      "url": "/prep/sql/above-department-average/",
      "link": "Practise window totals",
      "topic": "group-window"
    },
    {
      "table": [
        "x",
        "30",
        "10",
        "20"
      ],
      "sql": "SELECT x FROM t ORDER BY x LIMIT 2;",
      "opts": [
        "30, 10",
        "20, 30",
        "10, 20"
      ],
      "right": 2,
      "say": "It returns 10, 20. ORDER BY sorts the whole table first, then LIMIT takes the top rows. Insertion order does not matter.",
      "url": "/prep/sql/top-products-by-revenue/",
      "link": "Practise ORDER BY and LIMIT",
      "topic": "dates-strings"
    },
    {
      "table": [
        "pyspark"
      ],
      "sql": "spark.read.csv(path, header=True)\n# age column contains 30, 41\n# type of age?",
      "opts": [
        "string",
        "double",
        "int"
      ],
      "right": 0,
      "say": "It returns string. Without inferSchema=True (or an explicit schema), every CSV column is read as a string.",
      "url": "/prep/pyspark-practice/",
      "link": "Practice PySpark →",
      "topic": "pyspark"
    },
    {
      "link": "Practise self-joins",
      "opts": [
        "2",
        "5",
        "3"
      ],
      "right": 1,
      "say": "It returns 5. Each X employee matches both X rows including themselves (2 x 2), plus c matching itself.",
      "sql": "SELECT COUNT(*) FROM emp e1\nJOIN emp e2 ON e1.dept = e2.dept;",
      "table": [
        "emp.name | dept",
        "'a' | 'X'",
        "'b' | 'X'",
        "'c' | 'Y'"
      ],
      "topic": "null-joins",
      "url": "/prep/sql/employee-manager-pairs/"
    },
    {
      "table": [
        "cat | amt",
        "A | 30",
        "B | 10"
      ],
      "sql": "SELECT cat, amt * 100 / SUM(amt) OVER () AS pct\nFROM t\nORDER BY cat;",
      "opts": [
        "A | 75, B | 25",
        "A | 300, B | 100",
        "A | 30, B | 10"
      ],
      "right": 0,
      "say": "It returns A | 75, B | 25. SUM(amt) OVER () is the whole-table 40 on each row, so the shares are 30/40 and 10/40.",
      "url": "/prep/sql/revenue-share-by-category/",
      "link": "Practise window totals",
      "topic": "group-window"
    },
    {
      "table": [
        "s",
        "''"
      ],
      "sql": "SELECT length(COALESCE(s, 'fallback')) FROM t;",
      "opts": [
        "8",
        "0",
        "NULL"
      ],
      "right": 1,
      "say": "It returns 0. An empty string is not NULL, so COALESCE stops there and never reaches 'fallback'.",
      "url": "/prep/sql/employees-without-manager/",
      "link": "Practise COALESCE",
      "topic": "dates-strings"
    },
    {
      "table": [
        "pyspark"
      ],
      "sql": "df1 cols: id, name\ndf2 cols: name, id\ndf1.union(df2) matches by?",
      "opts": [
        "It errors",
        "Column position",
        "Column name"
      ],
      "right": 1,
      "say": "It returns position matching. union aligns by order, so names land in id — use unionByName to match on names.",
      "url": "/prep/pyspark-practice/",
      "link": "Practice PySpark →",
      "topic": "pyspark"
    },
    {
      "link": "Practise manager self-joins",
      "opts": [
        "2",
        "0",
        "3"
      ],
      "right": 2,
      "say": "It returns 3. The boss has a NULL mgr_id so nothing matches, but LEFT JOIN keeps the row — an inner join gives 2.",
      "sql": "SELECT COUNT(*) FROM emp e\nLEFT JOIN emp m ON e.mgr_id = m.id;",
      "table": [
        "emp.id | mgr_id",
        "1 | NULL",
        "2 | 1",
        "3 | 1"
      ],
      "topic": "null-joins",
      "url": "/prep/sql/employee-manager-pairs/"
    },
    {
      "table": [
        "dept | sal",
        "A | 30",
        "A | 10"
      ],
      "sql": "SELECT dept, sal\nFROM t\nWHERE ROW_NUMBER() OVER (\n  PARTITION BY dept ORDER BY sal DESC) = 1;",
      "opts": [
        "A | 30",
        "A | 30, A | 10",
        "error"
      ],
      "right": 2,
      "say": "It returns an error. Window functions are computed after WHERE, so filter rn in an outer query or subquery instead.",
      "url": "/prep/sql/top-earner-per-department/",
      "link": "Practise top per group",
      "topic": "group-window"
    },
    {
      "table": [
        "price | discount",
        "100 | NULL"
      ],
      "sql": "SELECT price - COALESCE(discount, 0) FROM t;",
      "opts": [
        "NULL",
        "0",
        "100"
      ],
      "right": 2,
      "say": "It returns 100. Without COALESCE, price - NULL is NULL and the whole calculation vanishes. COALESCE turns a missing discount into 0.",
      "url": "/prep/sql/monthly-sales-total/",
      "link": "Practise COALESCE",
      "topic": "dates-strings"
    },
    {
      "table": [
        "pyspark"
      ],
      "sql": "rows: (1,'a'), (1,'b')\ndf.dropDuplicates(['id'])\n# which name survives?",
      "opts": [
        "Always 'a' (first)",
        "Not guaranteed",
        "Always 'b' (last)"
      ],
      "right": 1,
      "say": "It returns not guaranteed. Spark keeps an arbitrary row per key — order first and use a window if you need a specific one.",
      "url": "/prep/pyspark-practice/",
      "link": "Practice PySpark →",
      "topic": "pyspark"
    }
  ];
  var box = document.getElementById('quiz');
  if (box) {
    /* Zero-friction: one tap, instant explanation, next. Daily question first. */
    var daily = Math.floor((Date.now() + 19800000) / 86400000) % QS.length;
    var order = QS.map(function (_, i) { return (daily + i) % QS.length; });
    var pos = 0, shuffled = false;
    var store = {};
    try { store = JSON.parse(localStorage.getItem('home-quiz') || '{}'); } catch (e) { store = {}; }
    store.seen = store.seen || {}; store.correct = store.correct || 0; store.answered = store.answered || 0;
    store.streak = store.streak || 0; store.best = store.best || 0; store.days = store.days || [];
    function save() { try { localStorage.setItem('home-quiz', JSON.stringify(store)); } catch (e) {} }
    function key(q) { return q.sql.slice(0, 80); }

    var bar = document.createElement('div'); bar.className = 'quiz-bar';
    bar.innerHTML = '<button type="button" class="qb" data-a="prev" aria-label="Previous question">&larr;</button>' +
      '<span class="qprog" role="status"></span>' +
      '<button type="button" class="qb" data-a="shuffle" aria-label="Shuffle questions">Shuffle</button>' +
      '<button type="button" class="qb qnext" data-a="next">Next question &rarr;</button>';
    box.appendChild(bar);
    var prog = bar.querySelector('.qprog');

    function render() {
      var q = QS[order[pos]];
      box.classList.remove('qfade'); void box.offsetWidth; box.classList.add('qfade');
      box.querySelector('.q').textContent = q.topic === 'python' ? 'What does this Python print?'
        : q.topic === 'pyspark' ? 'What does this PySpark return?' : 'What does this query return?';
      var rows = q.table.map(function (v, i) {
        var cells = v.split('|').map(function (c) { return c.trim(); });
        var tag = i ? 'td' : 'th';
        return '<tr>' + cells.map(function (c) {
          return '<' + tag + (i ? '' : ' scope="col"') + '>' + c.replace(/</g, '&lt;') + '</' + tag + '>';
        }).join('') + '</tr>';
      });
      box.querySelector('table').innerHTML = (q.topic === 'python' || q.topic === 'pyspark') ? '' : rows.join('');
      box.querySelector('pre').textContent = q.sql;
      var opts = box.querySelector('.opts'), say = box.querySelector('.say');
      opts.textContent = '';
      var seen = store.seen[key(q)];
      say.textContent = seen === undefined ? 'Pick an answer. No sign-up, nothing to install.' : '';
      q.opts.forEach(function (o, i) {
        var b = document.createElement('button'); b.type = 'button'; b.textContent = o;
        if (seen !== undefined) {
          b.disabled = true;
          if (i === q.right) b.className = 'right'; else if (i === seen) b.className = 'wrong';
        }
        b.addEventListener('click', function () {
          if (store.seen[key(q)] !== undefined) return;
          store.seen[key(q)] = i; store.answered++;
          if (i === q.right) { store.correct++; store.streak++; store.best = Math.max(store.best, store.streak); }
          else store.streak = 0;
          var today = new Date(Date.now() + 19800000).toISOString().slice(0, 10);
          if (store.days.indexOf(today) < 0) store.days.push(today);
          save(); render();
          if (window.gtag) window.gtag('event', 'home_quiz', { correct: i === q.right });
        });
        opts.appendChild(b);
      });
      if (seen !== undefined) {
        say.textContent = (seen === q.right ? 'Correct. ' : 'Not quite. ') + q.say + ' ';
        var a = document.createElement('a'); a.href = q.url; a.textContent = q.link; say.appendChild(a);
      }
      prog.textContent = (pos + 1) + ' / ' + QS.length +
        (store.answered ? ' · score ' + store.correct + '/' + store.answered : '') +
        (store.streak > 1 ? ' · streak ' + store.streak : '');
      bar.querySelector('[data-a=prev]').disabled = pos === 0;
      bar.querySelector('[data-a=shuffle]').className = 'qb' + (shuffled ? ' on' : '');
    }
    function go(d) { pos = Math.min(QS.length - 1, Math.max(0, pos + d)); render(); }
    bar.addEventListener('click', function (e) {
      var a = e.target.getAttribute('data-a'); if (!a) return;
      if (a === 'next') go(1); else if (a === 'prev') go(-1);
      else if (a === 'shuffle') {
        shuffled = !shuffled;
        var cur = order[pos], rest = QS.map(function (_, i) { return i; }).filter(function (i) { return i !== cur; });
        if (shuffled) for (var i = rest.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = rest[i]; rest[i] = rest[j]; rest[j] = t; }
        else rest.sort(function (x, y) { return ((x - daily + QS.length) % QS.length) - ((y - daily + QS.length) % QS.length); });
        order = [cur].concat(rest); pos = 0; render();
      }
    });
    var tx = null;
    box.addEventListener('touchstart', function (e) { tx = e.touches[0].clientX; }, { passive: true });
    box.addEventListener('touchend', function (e) {
      if (tx === null) return;
      var dx = e.changedTouches[0].clientX - tx; tx = null;
      if (Math.abs(dx) > 48) go(dx < 0 ? 1 : -1);
    }, { passive: true });
    document.addEventListener('keydown', function (e) {
      if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
      var r = box.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return;
      if (e.key === 'ArrowRight') go(1); else if (e.key === 'ArrowLeft') go(-1);
    });
    render();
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
