/* Lightbox: links with data-lightbox="group" open their image large on top of the page
   (same tab) instead of navigating. Arrows / swipe / keyboard move through the group;
   ✕, Esc, or a tap on the dark background closes it. Without JS the link still opens the image. */
(function () {
  var links = Array.prototype.slice.call(document.querySelectorAll('a[data-lightbox]'));
  if (!links.length) return;

  var T = {
    en: { close: 'Close', prev: 'Previous', next: 'Next', cta: 'Build my free plan →', zoom: '🔍 Tap the picture to zoom in' },
    ne: { close: 'बन्द गर्नुहोस्', prev: 'अघिल्लो', next: 'अर्को', cta: 'निःशुल्क योजना बनाउनुहोस् →', zoom: '🔍 ठूलो पार्न तस्बिरमा थिच्नुहोस्' }
  };
  function t(key) { return (T[document.documentElement.lang] || T.en)[key]; }

  var box = document.createElement('div');
  box.className = 'lb';
  box.hidden = true;
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-modal', 'true');
  box.innerHTML =
    '<button type="button" class="lb-close">✕</button>' +
    '<button type="button" class="lb-prev">‹</button>' +
    '<figure class="lb-fig"><div class="lb-frame"><img class="lb-img" alt="">' +
    '<a class="lb-cta" target="_blank" rel="noopener" hidden></a></div><figcaption class="lb-count"></figcaption><p class="lb-zoomhint" hidden></p></figure>' +
    '<button type="button" class="lb-next">›</button>';
  document.body.appendChild(box);

  var img = box.querySelector('.lb-img'), count = box.querySelector('.lb-count'), cta = box.querySelector('.lb-cta');
  var btnClose = box.querySelector('.lb-close'), btnPrev = box.querySelector('.lb-prev'), btnNext = box.querySelector('.lb-next');
  var fig = box.querySelector('.lb-fig'), hint = box.querySelector('.lb-zoomhint');
  var group = [], index = 0, opener = null;

  // Zoom (links with data-zoom): tap the picture to see it full size and drag around it; tap again to fit.
  function zoomed() { return box.classList.contains('lb-zoomed'); }
  function setZoom(on, fx, fy) {
    box.classList.toggle('lb-zoomed', on);
    if (!on) return;
    fig.scrollLeft = fx * img.offsetWidth - fig.clientWidth / 2;
    fig.scrollTop = fy * img.offsetHeight - fig.clientHeight / 2;
  }
  img.addEventListener('click', function (e) {
    if (!box.classList.contains('lb-canzoom')) return;
    var r = img.getBoundingClientRect();
    setZoom(!zoomed(), (e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
  });

  function show(i) {
    index = (i + group.length) % group.length;
    var a = group[index], thumb = a.querySelector('img');
    img.src = a.getAttribute('href');
    img.alt = thumb ? thumb.alt : '';
    setZoom(false);
    var canZoom = a.hasAttribute('data-zoom');
    box.classList.toggle('lb-canzoom', canZoom);
    hint.hidden = !canZoom;
    hint.textContent = t('zoom');
    count.textContent = (index + 1) + ' / ' + group.length;
    // Optional call-to-action button drawn on the slide (links with data-cta-href).
    var href = a.getAttribute('data-cta-href');
    cta.hidden = !href;
    if (href) { cta.href = href; cta.textContent = t('cta'); }
    sizeCta();
    var many = group.length > 1;
    btnPrev.hidden = btnNext.hidden = !many;
    // Warm the neighbours so swiping feels instant.
    [index + 1, index - 1].forEach(function (k) {
      var n = group[(k + group.length) % group.length];
      if (n) { var p = new Image(); p.src = n.getAttribute('href'); }
    });
  }

  // Scale the on-slide button with the slide's displayed width.
  function sizeCta() {
    if (cta.hidden) return;
    var w = img.clientWidth || 0;
    if (w) cta.style.fontSize = Math.max(12, Math.min(19, w * 0.029)) + 'px';
  }
  img.addEventListener('load', sizeCta);
  window.addEventListener('resize', sizeCta);

  function open(a) {
    var name = a.getAttribute('data-lightbox');
    group = links.filter(function (l) { return l.getAttribute('data-lightbox') === name; });
    opener = a;
    btnClose.setAttribute('aria-label', t('close'));
    btnPrev.setAttribute('aria-label', t('prev'));
    btnNext.setAttribute('aria-label', t('next'));
    show(group.indexOf(a));
    box.hidden = false;
    document.documentElement.classList.add('lb-open');
    btnClose.focus();
  }

  function close() {
    setZoom(false);
    box.hidden = true;
    img.removeAttribute('src');
    document.documentElement.classList.remove('lb-open');
    if (opener) opener.focus();
  }

  links.forEach(function (a) {
    a.addEventListener('click', function (e) {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.button === 1) return; // let "open in new tab" still work
      e.preventDefault();
      open(a);
    });
  });

  btnClose.addEventListener('click', close);
  btnPrev.addEventListener('click', function () { show(index - 1); });
  btnNext.addEventListener('click', function () { show(index + 1); });
  box.addEventListener('click', function (e) { if (e.target === box || e.target.classList.contains('lb-fig')) close(); });

  document.addEventListener('keydown', function (e) {
    if (box.hidden) return;
    if (e.key === 'Escape') { if (zoomed()) setZoom(false); else close(); }
    else if (zoomed()) return; // arrow keys scroll the zoomed picture
    else if (e.key === 'ArrowLeft') show(index - 1);
    else if (e.key === 'ArrowRight') show(index + 1);
    else if (e.key === 'Tab') { // keep focus inside the lightbox
      var f = [btnClose, cta, btnPrev, btnNext].filter(function (b) { return !b.hidden; });
      var i = f.indexOf(document.activeElement);
      e.preventDefault();
      f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
    }
  });

  // Swipe left/right on phones.
  var x0 = null, y0 = null;
  box.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
  box.addEventListener('touchend', function (e) {
    if (x0 === null) return;
    if (zoomed()) { x0 = y0 = null; return; }
    var dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) show(index + (dx < 0 ? 1 : -1));
    x0 = y0 = null;
  });
})();
