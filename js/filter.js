/* WHSS — product category filter and linked-product highlight (Products & Services). */
(function () {
  'use strict';

  var buttons = document.querySelectorAll('.filter-btn');
  var cards = document.querySelectorAll('.product-grid [data-category]');
  var count = document.getElementById('product-count');
  if (!buttons.length || !cards.length) return;

  var HIGHLIGHT_MS = 2500;
  var highlightTimer = null;

  function apply(filter) {
    var shown = 0;
    cards.forEach(function (card) {
      var match = filter === 'all' || card.getAttribute('data-category') === filter;
      card.hidden = !match;
      if (match) shown += 1;
    });

    buttons.forEach(function (btn) {
      btn.setAttribute('aria-pressed', String(btn.getAttribute('data-filter') === filter));
    });

    if (filter === 'all') {
      count.textContent = 'Showing all ' + cards.length + ' products';
    } else {
      count.textContent = 'Showing ' + shown + ' ' + filter + (shown === 1 ? ' product' : ' products') + ' of ' + cards.length;
    }
  }

  // Briefly outline the product named in the URL (e.g. services.html#hub, linked
  // from the Home page), then fade it out. Only one card is ever highlighted.
  function highlightFromHash() {
    clearTimeout(highlightTimer);
    cards.forEach(function (card) { card.classList.remove('is-highlighted'); });

    var id = decodeURIComponent(location.hash.slice(1));
    var target = id && document.getElementById(id);
    if (!target || !target.hasAttribute('data-category')) return;

    if (target.hidden) apply('all');
    target.classList.add('is-highlighted');
    highlightTimer = setTimeout(function () {
      target.classList.remove('is-highlighted');
    }, HIGHLIGHT_MS);
  }

  buttons.forEach(function (btn) {
    btn.addEventListener('click', function () { apply(btn.getAttribute('data-filter')); });
  });

  window.addEventListener('hashchange', highlightFromHash);
  // pageshow also fires when the browser restores this page from its back/forward cache.
  window.addEventListener('pageshow', highlightFromHash);
})();
