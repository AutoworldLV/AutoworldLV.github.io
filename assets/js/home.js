/* Homepage: hero carousel (schedule-aware), search widget tabs, make->model, budget validation. */
(function () {
  // ---- Carousel
  var hero = document.querySelector('.hero');
  if (hero) {
    var slides = [].slice.call(hero.querySelectorAll('.hero-slide')).filter(function (s) {
      if (window.isLiveNow && !window.isLiveNow(s)) { s.remove(); return false; } return true;
    });
    var dots = hero.querySelector('.hero-controls'), i = 0, timer;
    if (!slides.length) hero.hidden = true;
    slides.forEach(function (s, n) {
      s.classList.toggle('active', n === 0);
      if (dots && slides.length > 1) {
        var b = document.createElement('button'); b.type = 'button'; b.className = 'hero-dot'; b.setAttribute('aria-label', 'Go to slide ' + (n + 1));
        b.addEventListener('click', function () { go(n); restart(); }); dots.appendChild(b);
      }
    });
    if (slides.length < 2) hero.querySelectorAll('.hero-prev,.hero-next').forEach(function (b) { b.remove(); });
    function go(n) {
      i = (n + slides.length) % slides.length;
      slides.forEach(function (s, k) { s.classList.toggle('active', k === i); s.setAttribute('aria-hidden', k !== i); });
      if (dots) [].forEach.call(dots.children, function (d, k) { d.setAttribute('aria-current', k === i); });
    }
    function restart() { clearInterval(timer); if (slides.length > 1 && !matchMedia('(prefers-reduced-motion: reduce)').matches) timer = setInterval(function () { go(i + 1); }, 6000); }
    var p = hero.querySelector('.hero-prev'), nx = hero.querySelector('.hero-next');
    if (p) p.addEventListener('click', function () { go(i - 1); restart(); });
    if (nx) nx.addEventListener('click', function () { go(i + 1); restart(); });
    hero.addEventListener('mouseenter', function () { clearInterval(timer); });
    hero.addEventListener('mouseleave', restart);
    if (slides.length) { go(0); restart(); }
  }
  // ---- Tabs
  var tabs = document.querySelectorAll('.search-widget .tab');
  tabs.forEach(function (t) {
    t.addEventListener('click', function () {
      tabs.forEach(function (o) {
        var on = o === t; o.setAttribute('aria-selected', on);
        var panel = document.getElementById(o.getAttribute('aria-controls')); panel.hidden = !on; panel.classList.toggle('active', on);
      });
    });
  });
  // ---- Make -> Model
  var make = document.getElementById('hs-make'), model = document.getElementById('hs-model');
  if (make && model) fetch('/data/inventory-index.json').then(function (r) { return r.json(); }).then(function (data) {
    make.addEventListener('change', function () {
      var set = {}; data.vehicles.forEach(function (v) { if (!make.value || v.make === make.value) set[v.model] = (set[v.model] || 0) + 1; });
      model.innerHTML = '<option value="">Any Model</option>' + Object.keys(set).sort().map(function (m) { return '<option value="' + m.replace(/"/g, '&quot;') + '">' + m + ' (' + set[m] + ')</option>'; }).join('');
    });
  });
  // ---- Budget validation
  var bf = document.getElementById('tp-budget');
  if (bf) bf.addEventListener('submit', function (e) {
    var mn = +bf.min.value || 0, mx = +bf.max.value || Infinity, err = document.getElementById('hb-err');
    if (mn > mx) { e.preventDefault(); err.style.display = 'block'; } else err.style.display = 'none';
  });
})();
