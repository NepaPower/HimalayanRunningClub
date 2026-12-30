/* Lightbox: links with data-lightbox="group" open their image large on top of the page
   (same tab) instead of navigating. Arrows / swipe / keyboard move through the group;
   ✕, Esc, or a tap on the dark background closes it. Without JS the link still opens the image. */
(function () {
  var links = Array.prototype.slice.call(document.querySelectorAll('a[data-lightbox]'));
  if (!links.length) return;

  var T = {
    en: { close: 'Close', prev: 'Previous', next: 'Next', cta: 'Build my free plan →', zoom: '🔍 Tap to zoom in, drag to move', zin: 'Zoom in', zout: 'Zoom out' },
    ne: { close: 'बन्द गर्नुहोस्', prev: 'अघिल्लो', next: 'अर्को', cta: 'निःशुल्क योजना बनाउनुहोस् →', zoom: '🔍 ठूलो पार्न थिच्नुहोस्, सार्न तान्नुहोस्', zin: 'ठूलो पार्नुहोस्', zout: 'सानो पार्नुहोस्' }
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
    '<button type="button" class="lb-next">›</button>' +
    '<button type="button" class="lb-zout">−</button><button type="button" class="lb-zin">+</button>';
  document.body.appendChild(box);

  var img = box.querySelector('.lb-img'), count = box.querySelector('.lb-count'), cta = box.querySelector('.lb-cta');
  var btnClose = box.querySelector('.lb-close'), btnPrev = box.querySelector('.lb-prev'), btnNext = box.querySelector('.lb-next');
  var fig = box.querySelector('.lb-fig'), hint = box.querySelector('.lb-zoomhint');
  var group = [], index = 0, opener = null;

  var btnIn = box.querySelector('.lb-zin'), btnOut = box.querySelector('.lb-zout');

  // Zoom (links with data-zoom): each tap or + goes one step bigger, then back to fit.
  // The big picture moves by dragging (mouse), swiping (touch), the wheel or the arrow keys.
  var STEPS = [1, 1.6, 2.5, 4], level = 0, fitW = 0, dragged = false;
  function zoomed() { return level > 0; }
  function setZoom(n, x, y) { // x, y: the screen point to keep in the middle
    n = Math.max(0, Math.min(STEPS.length - 1, n));
    if (n && !img.naturalWidth) return; // still loading: its size isn't known yet
    var r = img.getBoundingClientRect();
    var mid = level ? [innerWidth / 2, innerHeight / 2] : [r.left + r.width / 2, r.top + r.height / 2];
    var fx = r.width ? ((x === undefined ? mid[0] : x) - r.left) / r.width : .5;
    var fy = r.height ? ((y === undefined ? mid[1] : y) - r.top) / r.height : .5;
    if (!level) fitW = r.width;
    level = n;
    box.classList.toggle('lb-zoomed', n > 0);
    img.style.width = n ? Math.round(fitW * STEPS[n]) + 'px' : '';
    btnOut.disabled = !n;
    btnIn.disabled = n === STEPS.length - 1;
    if (!n) return;
    r = img.getBoundingClientRect();
    fig.scrollLeft += r.left + fx * r.width - fig.clientWidth / 2;
    fig.scrollTop += r.top + fy * r.height - fig.clientHeight / 2;
  }
  img.addEventListener('click', function (e) {
    if (dragged || !box.classList.contains('lb-canzoom')) return;
    setZoom(level === STEPS.length - 1 ? 0 : level + 1, e.clientX, e.clientY);
  });
  btnIn.addEventListener('click', function () { setZoom(level + 1); });
  btnOut.addEventListener('click', function () { setZoom(level - 1); });
  window.addEventListener('resize', function () { if (zoomed()) setZoom(0); });

  // Drag with the mouse (touch screens already scroll the picture by themselves).
  var from = null;
  img.addEventListener('dragstart', function (e) { e.preventDefault(); });
  box.addEventListener('pointerdown', function (e) {
    dragged = false;
    if (!zoomed() || !fig.contains(e.target) || e.pointerType !== 'mouse' || e.button !== 0) return;
    from = { x: e.clientX, y: e.clientY, l: fig.scrollLeft, t: fig.scrollTop };
  });
  window.addEventListener('pointermove', function (e) {
    if (!from) return;
    var dx = e.clientX - from.x, dy = e.clientY - from.y;
    if (!dragged && Math.abs(dx) + Math.abs(dy) < 5) return;
    dragged = true;
    box.classList.add('lb-drag');
    fig.scrollLeft = from.l - dx;
    fig.scrollTop = from.t - dy;
  });
  ['pointerup', 'pointercancel'].forEach(function (n) {
    window.addEventListener(n, function () { from = null; box.classList.remove('lb-drag'); });
  });

  function show(i) {
    index = (i + group.length) % group.length;
    var a = group[index], thumb = a.querySelector('img');
    img.src = a.getAttribute('href');
    img.alt = thumb ? thumb.alt : '';
    setZoom(0);
    var canZoom = a.hasAttribute('data-zoom');
    box.classList.toggle('lb-canzoom', canZoom);
    hint.hidden = btnIn.hidden = btnOut.hidden = !canZoom;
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
    btnIn.setAttribute('aria-label', t('zin'));
    btnOut.setAttribute('aria-label', t('zout'));
    show(group.indexOf(a));
    box.hidden = false;
    document.documentElement.classList.add('lb-open');
    btnClose.focus();
  }

  function close() {
    setZoom(0);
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
  box.addEventListener('click', function (e) { if (!dragged && (e.target === box || e.target.classList.contains('lb-fig'))) close(); });

  document.addEventListener('keydown', function (e) {
    if (box.hidden) return;
    if (e.key === 'Escape') { if (zoomed()) setZoom(0); else close(); }
    else if (!btnIn.hidden && (e.key === '+' || e.key === '=')) setZoom(level + 1);
    else if (!btnIn.hidden && e.key === '-') setZoom(level - 1);
    else if (zoomed() && /^Arrow/.test(e.key)) {
      e.preventDefault();
      fig.scrollBy(e.key === 'ArrowLeft' ? -80 : e.key === 'ArrowRight' ? 80 : 0, e.key === 'ArrowUp' ? -80 : e.key === 'ArrowDown' ? 80 : 0);
    }
    else if (e.key === 'ArrowLeft') show(index - 1);
    else if (e.key === 'ArrowRight') show(index + 1);
    else if (e.key === 'Tab') { // keep focus inside the lightbox
      var f = [btnClose, cta, btnPrev, btnNext, btnOut, btnIn].filter(function (b) { return !b.hidden && !b.disabled && b.offsetParent; });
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
