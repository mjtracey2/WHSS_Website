/* WHSS — "Inside the WHSS database" demo (About page).
   Runs simple queries on sample rows copied from WHSS_Data.xlsx (Customers and
   Sales_Orders sheets). Everything happens in the browser; nothing is stored. */
(function () {
  'use strict';

  var resultEl = document.getElementById('query-result');
  if (!resultEl) return;

  // Sample rows from the WHSS dataset (Customers and Sales_Orders sheets).
  var CUSTOMERS = [
    { CustomerID: 'CUST-CA-004', CustomerName: 'Installer Customer 004', Segment: 'Installer', Province: 'ON', City: 'London' },
    { CustomerID: 'CUST-CA-015', CustomerName: 'D2C Customer 015', Segment: 'D2C', Province: 'ON', City: 'Windsor' },
    { CustomerID: 'CUST-CA-019', CustomerName: 'D2C Customer 019', Segment: 'D2C', Province: 'QC', City: 'Montreal' },
    { CustomerID: 'CUST-CA-021', CustomerName: 'Installer Customer 021', Segment: 'Installer', Province: 'ON', City: 'Hamilton' },
    { CustomerID: 'CUST-CA-034', CustomerName: 'Retail Customer 034', Segment: 'Retail', Province: 'ON', City: 'Toronto' },
    { CustomerID: 'CUST-CA-058', CustomerName: 'Installer Customer 058', Segment: 'Installer', Province: 'ON', City: 'Hamilton' }
  ];

  var ORDERS = [
    { SO_ID: 'SO-CA-00027', OrderDate: '2025-10-27', CustomerID: 'CUST-CA-015', OrderValue_CAD: 183.10 },
    { SO_ID: 'SO-CA-00041', OrderDate: '2026-01-13', CustomerID: 'CUST-CA-034', OrderValue_CAD: 2527.56 },
    { SO_ID: 'SO-CA-00076', OrderDate: '2025-11-13', CustomerID: 'CUST-CA-058', OrderValue_CAD: 1253.12 },
    { SO_ID: 'SO-CA-00096', OrderDate: '2025-10-05', CustomerID: 'CUST-CA-015', OrderValue_CAD: 199.00 },
    { SO_ID: 'SO-CA-00098', OrderDate: '2025-12-13', CustomerID: 'CUST-CA-004', OrderValue_CAD: 1439.16 },
    { SO_ID: 'SO-CA-00128', OrderDate: '2026-02-21', CustomerID: 'CUST-CA-019', OrderValue_CAD: 218.00 },
    { SO_ID: 'SO-CA-00132', OrderDate: '2025-11-06', CustomerID: 'CUST-CA-004', OrderValue_CAD: 1333.50 },
    { SO_ID: 'SO-CA-00169', OrderDate: '2026-01-29', CustomerID: 'CUST-CA-021', OrderValue_CAD: 2677.68 }
  ];

  var money = new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD' });
  var customersTable = document.getElementById('customers-table');
  var ordersTable = document.getElementById('orders-table');
  var buttons = document.querySelectorAll('.query-btn');

  // ---------- Rendering helpers ----------
  function el(tag, text, className) {
    var e = document.createElement(tag);
    if (text !== undefined) e.textContent = text;
    if (className) e.className = className;
    return e;
  }

  // columns: [{ key, label, key type ('pk' | 'fk'), format }]
  function buildTable(table, columns, rows, rowClass) {
    table.innerHTML = '';
    var thead = table.createTHead();
    var hr = thead.insertRow();
    columns.forEach(function (c) {
      var th = el('th');
      th.scope = 'col';
      th.textContent = c.label;
      if (c.keyType) {
        th.className = 'key-' + c.keyType;
        th.appendChild(document.createTextNode(' '));
        th.appendChild(el('span', c.keyType.toUpperCase(), 'key-badge'));
      }
      hr.appendChild(th);
    });
    var tbody = table.createTBody();
    rows.forEach(function (row) {
      var tr = tbody.insertRow();
      if (rowClass) {
        var cls = rowClass(row);
        if (cls) tr.className = cls;
      }
      columns.forEach(function (c) {
        var td = tr.insertCell();
        var v = row[c.key];
        td.textContent = c.format ? c.format(v) : v;
        if (c.keyType) td.className = 'key-' + c.keyType;
      });
    });
  }

  var CUSTOMER_COLS = [
    { key: 'CustomerID', label: 'CustomerID', keyType: 'pk' },
    { key: 'CustomerName', label: 'CustomerName' },
    { key: 'Segment', label: 'Segment' },
    { key: 'Province', label: 'Province' },
    { key: 'City', label: 'City' }
  ];
  var ORDER_COLS = [
    { key: 'SO_ID', label: 'SO_ID', keyType: 'pk' },
    { key: 'OrderDate', label: 'OrderDate' },
    { key: 'CustomerID', label: 'CustomerID', keyType: 'fk' },
    { key: 'OrderValue_CAD', label: 'OrderValue_CAD', format: function (v) { return v.toFixed(2); } }
  ];

  function drawBaseTables(highlight) {
    highlight = highlight || {};
    buildTable(customersTable, CUSTOMER_COLS, CUSTOMERS, function (r) {
      if (highlight.customers && highlight.customers.indexOf(r.CustomerID) !== -1) return 'row-hit';
      return '';
    });
    buildTable(ordersTable, ORDER_COLS, ORDERS, function (r) {
      return highlight.orders && highlight.orders.indexOf(r.SO_ID) !== -1 ? 'row-hit' : '';
    });
  }

  function customerById(id) {
    for (var i = 0; i < CUSTOMERS.length; i++) if (CUSTOMERS[i].CustomerID === id) return CUSTOMERS[i];
    return null;
  }

  function showResult(sql, columns, rows, explanation, options) {
    options = options || {};
    resultEl.innerHTML = '';
    resultEl.appendChild(el('h4', 'SQL'));
    resultEl.appendChild(el('pre', sql, 'sql'));
    resultEl.appendChild(el('h4', 'Result (' + rows.length + (rows.length === 1 ? ' row)' : ' rows)')));
    var wrap = el('div', undefined, 'table-wrap');
    wrap.tabIndex = 0;   // lets keyboard users scroll a wide result table
    wrap.setAttribute('role', 'region');
    wrap.setAttribute('aria-label', 'Query result table');
    var table = el('table', undefined, 'table db-table');
    buildTable(table, columns, rows, options.rowClass);
    wrap.appendChild(table);
    resultEl.appendChild(wrap);
    var p = el('p', undefined, 'query-explain');
    p.innerHTML = explanation;   // explanation strings are fixed text written below, not user input
    resultEl.appendChild(p);
  }

  // ---------- Queries ----------
  var QUERIES = {
    filter: function () {
      var rows = CUSTOMERS.filter(function (c) { return c.Segment === 'Installer'; });
      drawBaseTables({ customers: rows.map(function (r) { return r.CustomerID; }) });
      showResult(
        "SELECT CustomerID, CustomerName, City\nFROM Customers\nWHERE Segment = 'Installer';",
        [CUSTOMER_COLS[0], CUSTOMER_COLS[1], CUSTOMER_COLS[4]],
        rows,
        '<strong>A query</strong> asks the database for just the records you need. Here the <code>WHERE</code> condition keeps only installer accounts, the kind of list a sales manager would use to plan partner pricing.'
      );
    },

    join: function () {
      var rows = ORDERS.map(function (o) {
        var c = customerById(o.CustomerID);
        return { SO_ID: o.SO_ID, OrderDate: o.OrderDate, CustomerName: c.CustomerName, Segment: c.Segment, OrderValue_CAD: o.OrderValue_CAD };
      });
      drawBaseTables();   // every row takes part, so no row highlight; the key columns show the link
      showResult(
        'SELECT o.SO_ID, o.OrderDate, c.CustomerName, c.Segment, o.OrderValue_CAD\nFROM Sales_Orders o\nJOIN Customers c ON o.CustomerID = c.CustomerID;',
        [
          { key: 'SO_ID', label: 'SO_ID' },
          { key: 'OrderDate', label: 'OrderDate' },
          { key: 'CustomerName', label: 'CustomerName' },
          { key: 'Segment', label: 'Segment' },
          { key: 'OrderValue_CAD', label: 'OrderValue_CAD', format: function (v) { return v.toFixed(2); } }
        ],
        rows,
        'A <strong>join</strong> matches each order\'s <em>foreign key</em> to the customer\'s <em>primary key</em>. The customer\'s name and segment are stored once in Customers, not copied onto every order, which avoids <strong>data redundancy</strong> and keeps records consistent.'
      );
    },

    group: function () {
      var totals = {};
      ORDERS.forEach(function (o) {
        var seg = customerById(o.CustomerID).Segment;
        if (!totals[seg]) totals[seg] = { Segment: seg, Orders: 0, Sales_CAD: 0 };
        totals[seg].Orders += 1;
        totals[seg].Sales_CAD += o.OrderValue_CAD;
      });
      var rows = Object.keys(totals).map(function (k) { return totals[k]; })
        .sort(function (a, b) { return b.Sales_CAD - a.Sales_CAD; });
      rows.forEach(function (r) { r.Average_CAD = r.Sales_CAD / r.Orders; });
      drawBaseTables();   // every row takes part, so no row highlight; the key columns show the link
      showResult(
        'SELECT c.Segment, COUNT(*) AS Orders,\n       SUM(o.OrderValue_CAD) AS Sales_CAD,\n       AVG(o.OrderValue_CAD) AS Average_CAD\nFROM Sales_Orders o\nJOIN Customers c ON o.CustomerID = c.CustomerID\nGROUP BY c.Segment;',
        [
          { key: 'Segment', label: 'Segment' },
          { key: 'Orders', label: 'Orders' },
          { key: 'Sales_CAD', label: 'Sales_CAD', format: function (v) { return money.format(v); } },
          { key: 'Average_CAD', label: 'Average_CAD', format: function (v) { return money.format(v); } }
        ],
        rows,
        'Grouping turns raw transactions into <strong>information for decisions</strong>. Even in this small sample, installer and retail orders are far larger than direct-to-consumer orders, which helps WHSS decide where to focus sales effort.'
      );
    }
  };

  function reset() {
    drawBaseTables();
    resultEl.innerHTML = '<p class="query-placeholder">Choose a query above to see the SQL and the result.</p>';
  }

  buttons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var q = btn.getAttribute('data-query');
      buttons.forEach(function (b) {
        if (b.hasAttribute('aria-pressed')) b.setAttribute('aria-pressed', String(b === btn && q !== 'reset'));
      });
      if (q === 'reset') reset(); else QUERIES[q]();
    });
  });

  reset();
})();
