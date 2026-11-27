/* WHSS — kit builder, live quote and demo inquiry form (Get a Quote page).
   Everything happens in the browser: no network requests, no storage. */
(function () {
  'use strict';

  var form = document.getElementById('quote-form');
  if (!form) return;

  var TAX_RATE = 0.13;   // Ontario HST
  var MAX_QTY = 10;
  var HUB = 'FG-CA100';

  var PLANS = {
    'self': { name: 'Self-Monitor', monthly: 0 },
    'pro': { name: 'Pro Monitoring', monthly: 24.99 },
    'pro-plus': { name: 'Pro Plus', monthly: 34.99 }
  };
  var INSTALL = {
    'diy': 'Do it yourself (free)',
    'partner': 'Partner installer (quoted by installer)'
  };
  var PRESETS = {
    'apartment': { 'FG-CA100': 1, 'FG-CA130': 1, 'FG-CA140': 1, 'FG-CA110': 1 },
    'house-essentials': { 'FG-CA100': 1, 'FG-CA130': 2, 'FG-CA140': 1 },
    'full': { 'FG-CA100': 1, 'FG-CA130': 3, 'FG-CA140': 2, 'FG-CA110': 1, 'FG-CA120': 2, 'FG-CA150': 1 }
  };
  var PRESET_NAMES = { 'apartment': 'Apartment starter', 'house-essentials': 'House essentials', 'full': 'Full coverage' };

  var money = new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD' });
  function $(id) { return document.getElementById(id); }

  // ---------- Products ----------
  var rows = Array.prototype.slice.call(document.querySelectorAll('.product-row'));
  var products = {};
  rows.forEach(function (row) {
    products[row.dataset.sku] = {
      sku: row.dataset.sku,
      name: row.dataset.name,
      price: Number(row.dataset.price),
      input: row.querySelector('.qty-input'),
      row: row
    };
  });

  function clamp(n) {
    n = parseInt(n, 10);
    if (isNaN(n) || n < 0) return 0;
    return Math.min(n, MAX_QTY);
  }
  function getQty(sku) { return clamp(products[sku].input.value); }
  function setQty(sku, n) { products[sku].input.value = clamp(n); }

  function selected(name) {
    var checked = document.querySelector('input[name="' + name + '"]:checked');
    return checked ? checked.value : null;
  }

  function lines() {
    return Object.keys(products).filter(function (sku) { return getQty(sku) > 0; }).map(function (sku) {
      var p = products[sku], qty = getQty(sku);
      return { sku: sku, name: p.name, qty: qty, price: p.price, total: qty * p.price };
    });
  }

  function totals() {
    var subtotal = lines().reduce(function (s, l) { return s + l.total; }, 0);
    var tax = Math.round(subtotal * TAX_RATE * 100) / 100;
    var plan = PLANS[selected('plan')];
    return { subtotal: subtotal, tax: tax, total: subtotal + tax, plan: plan, install: selected('install') };
  }

  // ---------- Summary ----------
  var notice = $('builder-notice');
  var announceTimer = null;

  function render() {
    var ls = lines();
    var t = totals();

    var list = $('summary-lines');
    list.innerHTML = '';
    ls.forEach(function (l) {
      var li = document.createElement('li');
      var name = document.createElement('span');
      name.textContent = l.qty + ' × ' + l.name;
      var amt = document.createElement('span');
      amt.textContent = money.format(l.total);
      li.appendChild(name);
      li.appendChild(amt);
      list.appendChild(li);
    });
    $('summary-empty').hidden = ls.length > 0;
    if (getQty(HUB) > 0 && products[HUB].input.getAttribute('aria-invalid') === 'true') {
      products[HUB].input.removeAttribute('aria-invalid');
      $('kit-error').textContent = '';
    }

    $('sum-subtotal').textContent = money.format(t.subtotal);
    $('sum-tax').textContent = money.format(t.tax);
    $('sum-total').textContent = money.format(t.total);
    $('sum-monthly').textContent = money.format(t.plan.monthly) + ' / month';
    $('sum-install').textContent = INSTALL[t.install];

    rows.forEach(function (row) {
      row.classList.toggle('is-active', getQty(row.dataset.sku) > 0);
      var minus = row.querySelector('[data-step="-1"]');
      var plus = row.querySelector('[data-step="1"]');
      var floor = (row.dataset.sku === HUB && othersInKit()) ? 1 : 0;
      minus.disabled = getQty(row.dataset.sku) <= floor;
      plus.disabled = getQty(row.dataset.sku) === MAX_QTY;
    });

    var itemCount = ls.reduce(function (s, l) { return s + l.qty; }, 0);
    $('recap-text').textContent = itemCount
      ? itemCount + (itemCount === 1 ? ' item, ' : ' items, ') + money.format(t.total) + ' today + ' + money.format(t.plan.monthly) + '/month (' + t.plan.name + ')'
      : 'No products yet (' + t.plan.name + ')';

    $('mobile-total').textContent = money.format(t.total);
    $('mobile-monthly').textContent = '+ ' + money.format(t.plan.monthly) + '/mo';

    // Announce the new total once the user pauses, not on every click.
    clearTimeout(announceTimer);
    announceTimer = setTimeout(function () {
      $('sum-announce').textContent = 'Total today ' + money.format(t.total) + ', monitoring ' + money.format(t.plan.monthly) + ' per month.';
    }, 600);
  }

  function say(text) { notice.textContent = text; }

  // ---------- Hub rule: no products without a Sentinel Hub ----------
  function othersInKit() {
    return Object.keys(products).some(function (sku) { return sku !== HUB && getQty(sku) > 0; });
  }
  // Puts a hub back if the kit has other products but no hub. Returns true if it did.
  function ensureHub() {
    if (othersInKit() && getQty(HUB) === 0) {
      setQty(HUB, 1);
      return true;
    }
    return false;
  }

  // Steppers and typed quantities
  rows.forEach(function (row) {
    var sku = row.dataset.sku;
    row.querySelectorAll('.stepper-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        setQty(sku, getQty(sku) + Number(btn.dataset.step));
        say(ensureHub() ? 'Sentinel Hub added: every WHSS system needs one to connect your devices.' : '');
        render();
      });
    });
    var input = products[sku].input;
    input.addEventListener('change', function () {
      setQty(sku, input.value);
      if (ensureHub()) {
        say(sku === HUB
          ? 'The Sentinel Hub stays in your kit while it has other products. Every system needs one.'
          : 'Sentinel Hub added: every WHSS system needs one to connect your devices.');
      }
      render();
    });
    input.addEventListener('input', function () {
      if (input.value === '') return;
      if (sku !== HUB && ensureHub()) say('Sentinel Hub added: every WHSS system needs one to connect your devices.');
      render();
    });
  });

  // Starter kits
  function applyPreset(key) {
    Object.keys(products).forEach(function (sku) { setQty(sku, PRESETS[key][sku] || 0); });
    say(PRESET_NAMES[key] + ' kit added. Adjust any quantity below.');
    render();
  }
  document.querySelectorAll('[data-preset]').forEach(function (btn) {
    btn.addEventListener('click', function () { applyPreset(btn.dataset.preset); });
  });
  // Show each kit's price on its button
  Object.keys(PRESETS).forEach(function (key) {
    var sum = Object.keys(PRESETS[key]).reduce(function (s, sku) { return s + PRESETS[key][sku] * products[sku].price; }, 0);
    var el = document.querySelector('[data-preset-total="' + key + '"]');
    if (el) el.textContent = money.format(sum) + ' before tax';
  });

  document.querySelectorAll('input[name="plan"], input[name="install"]').forEach(function (r) {
    r.addEventListener('change', render);
  });

  // ---------- Links from other pages (?item=, ?kit=, ?plan=, ?install=) ----------
  (function readLinkParams() {
    var params = new URLSearchParams(location.search);
    var messages = [];

    var kit = params.get('kit');
    if (kit && PRESETS[kit]) {
      Object.keys(products).forEach(function (sku) { setQty(sku, PRESETS[kit][sku] || 0); });
      messages.push(PRESET_NAMES[kit] + ' kit added.');
    }

    var item = params.get('item');
    if (item && products[item]) {
      setQty(item, Math.max(1, getQty(item)));
      messages.push(products[item].name + ' added.');
      if (item !== HUB && getQty(HUB) === 0) {
        setQty(HUB, 1);
        messages.push('We also added a Sentinel Hub, which every system needs.');
      }
    }

    var plan = params.get('plan');
    if (plan && PLANS[plan]) {
      document.querySelector('input[name="plan"][value="' + plan + '"]').checked = true;
      messages.push(PLANS[plan].name + ' selected.');
    }

    var install = params.get('install');
    if (install && INSTALL[install]) {
      document.querySelector('input[name="install"][value="' + install + '"]').checked = true;
      messages.push('Partner installer selected.');
    }

    if (messages.length) say(messages.join(' '));
  })();

  // ---------- Form validation ----------
  var FIELDS = {
    kit: { el: products[HUB].input, label: 'Kit', errorId: 'kit-error' },
    name: { el: $('f-name'), label: 'Full name' },
    email: { el: $('f-email'), label: 'Email' },
    phone: { el: $('f-phone'), label: 'Phone' },
    postal: { el: $('f-postal'), label: 'Postal code' },
    home: { el: $('f-home'), label: 'Home type' },
    consent: { el: $('f-consent'), label: 'Demo acknowledgement' }
  };

  function errorEl(key) { return $(FIELDS[key].errorId || FIELDS[key].el.id + '-error'); }

  function validate() {
    var errors = {};
    if (getQty(HUB) === 0) {
      errors.kit = othersInKit()
        ? 'Add a Sentinel Hub to your kit. Every WHSS system needs one.'
        : 'Build your kit first, starting with a Sentinel Hub.';
    }
    var name = FIELDS.name.el.value.trim();
    var email = FIELDS.email.el.value.trim();
    var phoneDigits = FIELDS.phone.el.value.replace(/\D/g, '');
    var postal = FIELDS.postal.el.value.trim();
    var wantsPhone = selected('contact') === 'Phone';

    if (name.length < 2) errors.name = 'Enter your name.';
    if (!email) errors.email = 'Enter your email address.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = 'Enter an email address like name@example.com.';
    if (wantsPhone && !phoneDigits) errors.phone = 'Enter a phone number, or choose email as the way to reach you.';
    else if (phoneDigits && !/^1?[2-9]\d{2}[2-9]\d{6}$/.test(phoneDigits)) errors.phone = 'Enter a 10-digit phone number, like 519-555-0100.';
    if (postal && !/^[A-Za-z]\d[A-Za-z][ -]?\d[A-Za-z]\d$/.test(postal)) errors.postal = 'Enter a Canadian postal code, like N9A 1A1.';
    if (!FIELDS.home.el.value) errors.home = 'Choose your home type.';
    if (!FIELDS.consent.el.checked) errors.consent = 'Tick the box to confirm you understand this is a demo.';
    return errors;
  }

  function showErrors(errors) {
    var list = $('error-list');
    list.innerHTML = '';
    Object.keys(FIELDS).forEach(function (key) {
      var f = FIELDS[key];
      var msgEl = errorEl(key);
      if (errors[key]) {
        f.el.setAttribute('aria-invalid', 'true');
        msgEl.textContent = errors[key];
        var li = document.createElement('li');
        var a = document.createElement('a');
        a.href = '#' + f.el.id;
        a.textContent = errors[key];
        a.addEventListener('click', function (e) { e.preventDefault(); f.el.focus(); });
        li.appendChild(a);
        list.appendChild(li);
      } else {
        f.el.removeAttribute('aria-invalid');
        msgEl.textContent = '';
      }
    });
    var summary = $('error-summary');
    summary.hidden = list.children.length === 0;
    return list.children.length;
  }

  // Re-check a field once the user leaves it, but only if it was already flagged.
  Object.keys(FIELDS).forEach(function (key) {
    var el = FIELDS[key].el;
    el.addEventListener(el.type === 'checkbox' ? 'change' : 'blur', function () {
      if (el.getAttribute('aria-invalid') !== 'true') return;
      var errors = validate();
      if (!errors[key]) {
        el.removeAttribute('aria-invalid');
        errorEl(key).textContent = '';
      }
    });
  });

  // Phone becomes required when "Phone" is the preferred contact.
  document.querySelectorAll('input[name="contact"]').forEach(function (r) {
    r.addEventListener('change', function () {
      $('f-phone-opt').textContent = selected('contact') === 'Phone' ? '(required for phone contact)' : '(optional)';
    });
  });

  // ---------- Submit: show confirmation, store nothing ----------
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function localDate(sep) {
    var d = new Date();
    return d.getFullYear() + sep + pad(d.getMonth() + 1) + sep + pad(d.getDate());
  }
  function makeRef() {
    return 'Q-' + localDate('') + '-' + String(Math.floor(1000 + Math.random() * 9000));
  }

  function addRow(table, cells, header) {
    var tr = document.createElement('tr');
    cells.forEach(function (c) {
      var cell = document.createElement(header ? 'th' : 'td');
      if (header) cell.scope = 'col';
      cell.textContent = c;
      tr.appendChild(cell);
    });
    (header ? table.createTHead() : (table.tBodies[0] || table.createTBody())).appendChild(tr);
  }

  function addDetail(dl, term, value) {
    var wrap = document.createElement('div');
    var dt = document.createElement('dt');
    var dd = document.createElement('dd');
    dt.textContent = term;
    dd.textContent = value;
    wrap.appendChild(dt);
    wrap.appendChild(dd);
    dl.appendChild(wrap);
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();   // never leaves the page or sends data

    var errors = validate();
    if (showErrors(errors)) {
      $('error-summary').focus();
      return;
    }

    var t = totals();
    var ls = lines();
    var ref = makeRef();
    var name = FIELDS.name.el.value.trim();
    var contact = selected('contact');

    $('confirm-title').textContent = 'Thanks, ' + name.split(/\s+/)[0] + '! Your demo quote is ready.';
    $('confirm-ref').textContent = ref;
    $('confirm-contact').textContent = contact.toLowerCase();

    var dl = $('confirm-details');
    dl.innerHTML = '';
    addDetail(dl, 'Products', ls.map(function (l) { return l.qty + ' × ' + l.name; }).join(', '));
    addDetail(dl, 'Shipping', 'Free, anywhere in Canada');
    addDetail(dl, 'Total today', money.format(t.total) + ' (incl. ' + money.format(t.tax) + ' HST)');
    addDetail(dl, 'Monitoring', t.plan.name + ', ' + money.format(t.plan.monthly) + ' / month');
    addDetail(dl, 'Installation', INSTALL[t.install]);
    addDetail(dl, 'Home type', FIELDS.home.el.value);

    // Database-style view of the same quote
    var q = $('record-quote');
    q.innerHTML = '';
    addRow(q, ['QuoteID (PK)', 'QuoteDate', 'CustomerName', 'HomeType', 'PlanID', 'Install', 'Subtotal_CAD', 'Shipping_CAD', 'Tax_CAD', 'Total_CAD'], true);
    addRow(q, [ref, localDate('-'), name, FIELDS.home.el.value, selected('plan'), t.install, t.subtotal.toFixed(2), '0.00', t.tax.toFixed(2), t.total.toFixed(2)]);

    var r = $('record-lines');
    r.innerHTML = '';
    addRow(r, ['QuoteID (FK)', 'LineNo', 'SKU (FK)', 'Qty', 'UnitPrice_CAD', 'LineTotal_CAD'], true);
    ls.forEach(function (l, i) { addRow(r, [ref, String(i + 1), l.sku, String(l.qty), l.price.toFixed(2), l.total.toFixed(2)]); });

    form.hidden = true;
    $('kit-recap').hidden = true;
    var conf = $('confirmation');
    conf.hidden = false;
    conf.focus();
  });

  $('start-over').addEventListener('click', function () {
    form.reset();
    showErrors({});
    Object.keys(products).forEach(function (sku) { setQty(sku, 0); });
    document.querySelector('input[name="plan"][value="self"]').checked = true;
    document.querySelector('input[name="install"][value="diy"]').checked = true;
    $('f-phone-opt').textContent = '(optional)';
    say('');
    render();
    $('confirmation').hidden = true;
    $('kit-recap').hidden = false;
    form.hidden = false;
    $('builder').scrollIntoView();
    $('builder-title').setAttribute('tabindex', '-1');
    $('builder-title').focus({ preventScroll: true });
  });

  // Phone-only total bar: visible while the builder is on screen but the summary isn't.
  (function mobileBar() {
    var bar = $('mobile-bar');
    if (!('IntersectionObserver' in window)) return;
    var small = window.matchMedia('(max-width: 959px)');
    var builderVisible = false, summaryVisible = false;
    function update() { bar.hidden = !(small.matches && builderVisible && !summaryVisible); }
    new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.target.id === 'builder') builderVisible = e.isIntersecting;
        else summaryVisible = e.isIntersecting;
      });
      update();
    }).observe($('builder'));
    new IntersectionObserver(function (entries) {
      summaryVisible = entries[0].isIntersecting;
      update();
    }).observe(document.querySelector('.summary-card'));
    small.addEventListener('change', update);
  })();

  // The submit button starts disabled in the HTML so that, without JavaScript,
  // the browser can never send the form (it would put the details in the URL).
  $('submit-btn').disabled = false;

  render();
})();
