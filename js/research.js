/* WHSS — reading aids for the MIS Research page:
   progress bar, contents highlight, reading time and back-to-top.
   Everything is worked out from the page itself, so nothing here needs
   editing when the research text is added or changed. */
(function () {
  'use strict';

  var paper = document.querySelector('.paper');
  if (!paper) return;

  var bar = document.getElementById('read-progress-bar');
  var backToTop = document.getElementById('back-to-top');
  var readingTime = document.getElementById('reading-time');
  var tocLinks = Array.prototype.slice.call(document.querySelectorAll('.paper-toc a[href^="#"]'));
  var sections = tocLinks.map(function (a) { return document.getElementById(a.getAttribute('href').slice(1)); })
                         .filter(Boolean);

  // ---------- Reading time (only once real text replaces the placeholders) ----------
  (function () {
    var bodies = paper.querySelectorAll('.paper-body');
    var words = 0;
    bodies.forEach(function (b) {
      if (b.querySelector('.placeholder')) return;
      words += (b.textContent.trim().match(/\S+/g) || []).length;
    });
    if (words >= 200) {
      var minutes = Math.max(1, Math.round(words / 220));   // ~220 words per minute
      readingTime.textContent = 'About ' + minutes + ' minute read';
      readingTime.hidden = false;
    }
  })();

  // ---------- Progress bar and back-to-top ----------
  function onScroll() {
    var rect = paper.getBoundingClientRect();
    var start = rect.top + window.scrollY - window.innerHeight * 0.3;
    var end = rect.bottom + window.scrollY - window.innerHeight;
    var pct = end > start ? (window.scrollY - start) / (end - start) : 1;
    pct = Math.min(1, Math.max(0, pct));
    bar.style.width = (pct * 100).toFixed(1) + '%';
    backToTop.hidden = window.scrollY < 700;
    updateCurrent();
  }
  // ---------- Highlight the section being read in the contents list ----------
  var HEADER_LINE = 130;   // px from the top of the window, just under the sticky header

  function setCurrent(id) {
    tocLinks.forEach(function (a) {
      if (id && a.getAttribute('href') === '#' + id) a.setAttribute('aria-current', 'location');
      else a.removeAttribute('aria-current');
    });
  }

  function updateCurrent() {
    if (!sections.length) return;
    var current = null;
    // The current section is the last one whose top has scrolled past the header line.
    sections.forEach(function (s) {
      if (s.getBoundingClientRect().top <= HEADER_LINE) current = s;
    });
    // Before the first section reaches the line, highlight it once the article is in view.
    if (!current && paper.getBoundingClientRect().top < window.innerHeight * 0.6) current = sections[0];
    // At the very bottom of the page, the last section is the one being read.
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) {
      current = sections[sections.length - 1];
    }
    setCurrent(current ? current.id : null);
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();
})();
