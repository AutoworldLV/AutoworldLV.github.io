/* VDP: gallery + keyboard lightbox, buy/finance price stack, modals, share. */
(function () {
  var F = window.FinanceMath;
  var g = document.getElementById('gallery');
  if (g) {
    var photos = JSON.parse(g.getAttribute('data-photos')), title = g.getAttribute('data-title'), cur = 0;
    var main = g.querySelector('.gallery-main img'), count = g.querySelector('.gallery-count');
    var thumbs = g.querySelectorAll('.thumbs button');
    function show(n) {
      cur = (n + photos.length) % photos.length;
      main.src = photos[cur]; main.alt = title + ' photo ' + (cur + 1);
      count.textContent = (cur + 1) + ' / ' + photos.length;
      thumbs.forEach(function (t, k) { t.setAttribute('aria-current', k === cur); });
      if (lb.classList.contains('open')) lbShow();
    }
    thumbs.forEach(function (t) { t.addEventListener('click', function () { show(+t.getAttribute('data-index')); }); });
    var lb = document.getElementById('lightbox'), lbImg = lb.querySelector('img'), lbCap = lb.querySelector('.lb-caption'), lastFocus;
    function lbShow() { lbImg.src = photos[cur]; lbImg.alt = title + ' photo ' + (cur + 1); lbCap.textContent = (cur + 1) + ' / ' + photos.length; }
    function open() { lastFocus = document.activeElement; lb.classList.add('open'); lbShow(); lb.querySelector('.lb-close').focus(); document.body.style.overflow = 'hidden'; }
    function close() { lb.classList.remove('open'); document.body.style.overflow = ''; if (lastFocus) lastFocus.focus(); }
    g.querySelector('.gallery-main').addEventListener('click', open);
    lb.querySelector('.lb-close').addEventListener('click', close);
    lb.querySelector('.lb-prev').addEventListener('click', function () { show(cur - 1); });
    lb.querySelector('.lb-next').addEventListener('click', function () { show(cur + 1); });
    lb.addEventListener('click', function (e) { if (e.target === lb) close(); });
    document.addEventListener('keydown', function (e) {
      if (!lb.classList.contains('open')) return;
      if (e.key === 'Escape') close(); else if (e.key === 'ArrowLeft') show(cur - 1); else if (e.key === 'ArrowRight') show(cur + 1);
    });
    var sx = null;
    lb.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; }, { passive: true });
    lb.addEventListener('touchend', function (e) { if (sx == null) return; var dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 40) show(cur + (dx < 0 ? 1 : -1)); sx = null; });
  }
  // Price stack
  var ps = document.getElementById('price-stack');
  if (ps) {
    var price = parseFloat(ps.getAttribute('data-price')), fee = SITE.pricing.docFee;
    ps.querySelectorAll('[data-ps]').forEach(function (b) {
      b.addEventListener('click', function () {
        ps.querySelectorAll('[data-ps]').forEach(function (o) { o.setAttribute('aria-pressed', o === b); });
        ps.querySelectorAll('[data-ps-panel]').forEach(function (p) { p.hidden = p.getAttribute('data-ps-panel') !== b.getAttribute('data-ps'); });
      });
    });
    function upd() {
      if (!price) return;
      var down = Math.max(0, +ps.querySelector('[data-in=down]').value || 0), apr = Math.max(0, +ps.querySelector('[data-in=apr]').value || 0), term = +ps.querySelector('[data-in=term]').value;
      var fin = price + fee - down;
      ps.querySelector('[data-out=financed]').textContent = F.money(fin);
      ps.querySelector('[data-out=payment]').textContent = F.money(F.monthlyPayment(fin, apr, term));
    }
    ps.addEventListener('input', upd);
  }
  // Modals
  var lastBtn;
  document.querySelectorAll('[data-modal]').forEach(function (b) {
    b.addEventListener('click', function () {
      lastBtn = b; var m = document.getElementById(b.getAttribute('data-modal'));
      m.classList.add('open'); var f = m.querySelector('input:not([type=hidden]):not([tabindex="-1"])'); if (f) f.focus();
    });
  });
  function closeModal(m) { m.classList.remove('open'); if (lastBtn) lastBtn.focus(); }
  document.querySelectorAll('.modal').forEach(function (m) {
    m.querySelector('.modal-close').addEventListener('click', function () { closeModal(m); });
    m.addEventListener('click', function (e) { if (e.target === m) closeModal(m); });
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') document.querySelectorAll('.modal.open').forEach(closeModal); });
  // Share
  var sh = document.querySelector('[data-share]');
  if (sh) sh.addEventListener('click', function () {
    if (navigator.share) navigator.share({ title: document.title, url: location.href }).catch(function () {});
    else if (navigator.clipboard) navigator.clipboard.writeText(location.href).then(function () { sh.textContent = 'Link copied!'; });
  });
})();
