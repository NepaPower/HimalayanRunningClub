/* English / Nepali toggle shared by every page.
   Elements with data-only="en" / "ne" show only in that language.
   Page titles come from <html data-title-en="..." data-title-ne="...">.
   ?lang=ne in the link wins, then the visitor's last choice. */
(function () {
  var root = document.documentElement;
  var TITLES = { en: root.getAttribute('data-title-en'), ne: root.getAttribute('data-title-ne') };

  function setLang(lang, remember) {
    if (lang !== 'ne') lang = 'en';
    root.lang = lang;
    if (TITLES[lang]) document.title = TITLES[lang];
    document.querySelectorAll('[data-only]').forEach(function (el) {
      el.hidden = el.getAttribute('data-only') !== lang;
    });
    document.querySelectorAll('[data-set-lang]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-set-lang') === lang));
    });
    if (remember) { try { localStorage.setItem('hrc-lang', lang); } catch (e) {} }
  }

  document.querySelectorAll('[data-set-lang]').forEach(function (b) {
    b.addEventListener('click', function () {
      setLang(b.getAttribute('data-set-lang'), true);
      window.scrollTo({ top: 0 });
    });
  });

  var fromUrl = new URLSearchParams(location.search).get('lang');
  var saved = null;
  try { saved = localStorage.getItem('hrc-lang'); } catch (e) {}
  setLang(fromUrl || saved || 'en', false);

  // Fresh visits (a link from Facebook, WhatsApp, a typed address) always start at the top:
  // some in-app browsers otherwise restore the visitor's old scroll position from a previous visit.
  // The back button still returns people to where they were.
  var nav = (performance.getEntriesByType && performance.getEntriesByType('navigation')[0]) || {};
  if (location.hash.length <= 1 && nav.type !== 'back_forward') {
    window.scrollTo(0, 0);
    window.addEventListener('load', function () { if (location.hash.length <= 1) window.scrollTo(0, 0); });
  }

  // A #section link can't scroll on load while its language block is still hidden, so scroll now,
  // and again once images and fonts above it have loaded and shifted the layout.
  if (location.hash.length > 1) {
    var target = document.getElementById(location.hash.slice(1));
    if (target && target.offsetParent) {
      // Jump instantly on page load (smooth scrolling here can be skipped or interrupted by late-loading images).
      target.scrollIntoView({ behavior: 'instant' });
      var jump = function () { if (!done) target.scrollIntoView({ behavior: 'instant' }); };
      var done = false, stop = function () { done = true; };
      window.addEventListener('load', function () { jump(); setTimeout(stop, 4000); });
      // Until the page settles, stay on the section when content above it changes height.
      // The visitor's first touch, scroll or key press ends this.
      if ('ResizeObserver' in window) new ResizeObserver(jump).observe(document.body);
      // The browser's own smooth jump can also end in the wrong place, so check a few times a second
      // (until 4 s after load, or 12 s at most on a slow connection).
      var check = setInterval(function () { if (done) clearInterval(check); else jump(); }, 250);
      setTimeout(stop, 12000);
      ['wheel', 'touchstart', 'pointerdown', 'keydown'].forEach(function (e) {
        window.addEventListener(e, stop, { passive: true, once: true });
      });
    }
  }
})();
