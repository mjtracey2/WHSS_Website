/* WHSS — References page: source count, citation highlight and "Back to the research".
   Everything is worked out from the list itself, so nothing here needs editing
   when references are added or changed. */
(function () {
  'use strict';

  var list = document.querySelector('.ref-list');
  if (!list) return;

  // ---------- Source count (only once real entries replace the placeholder) ----------
  var entries = list.querySelectorAll('li[id]');
  var count = document.getElementById('source-count');
  if (entries.length && count) {
    count.textContent = entries.length + (entries.length === 1 ? ' source' : ' sources');
    count.hidden = false;
  }

  // ---------- Highlight the entry a citation linked to ----------
  // e.g. references.html#ref-smith-2024 from the research page. The highlight fades
  // after a moment, and only one entry is ever highlighted.
  var HIGHLIGHT_MS = 2500;
  var timer = null;

  function highlightFromHash() {
    clearTimeout(timer);
    Array.prototype.forEach.call(list.querySelectorAll('.is-highlighted'), function (li) {
      li.classList.remove('is-highlighted');
    });
    var id = decodeURIComponent(location.hash.slice(1));
    var target = id && document.getElementById(id);
    if (!target || target.parentNode !== list) return;
    target.classList.add('is-highlighted');
    timer = setTimeout(function () { target.classList.remove('is-highlighted'); }, HIGHLIGHT_MS);
  }

  window.addEventListener('hashchange', highlightFromHash);
  // pageshow also fires when the browser restores this page from its back/forward cache.
  window.addEventListener('pageshow', highlightFromHash);

  // ---------- "Back to the research" returns to the spot the reader left ----------
  // If the visitor came here from the research page (for example by selecting a
  // citation), going back in history restores their place in the text. Otherwise
  // the links simply open research.html.
  var fromResearch = false;
  try {
    var ref = new URL(document.referrer);
    fromResearch = ref.origin === location.origin && /\/research\.html$/.test(ref.pathname);
  } catch (e) { /* no referrer */ }
  if (!fromResearch || history.length < 2) return;

  // In-page jumps (like the skip link) add history entries; step back past them too.
  var inPageJumps = 0;
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    var hash = a && a.getAttribute('href');
    // Jumping to the fragment already in the address bar adds no new entry.
    if (hash && hash.length > 1 && hash !== location.hash) inPageJumps += 1;
  });

  Array.prototype.forEach.call(document.querySelectorAll('[data-back]'), function (a) {
    a.addEventListener('click', function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;   // new tab etc.
      e.preventDefault();
      history.go(-(1 + inPageJumps));
    });
  });
})();
