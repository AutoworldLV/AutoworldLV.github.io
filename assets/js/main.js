/* Global UI: mobile nav, dropdown menus, today's hours, schedule-aware content. */
(function () {
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('main-nav');
  if (toggle && nav) toggle.addEventListener('click', function () {
    var open = nav.classList.toggle('open');
    toggle.setAttribute('aria-expanded', open);
  });
  var dds = document.querySelectorAll('.has-dropdown > button');
  function closeAll(except) {
    dds.forEach(function (b) { if (b !== except) { b.setAttribute('aria-expanded', 'false'); b.parentElement.classList.remove('open'); } });
  }
  dds.forEach(function (b) {
    b.addEventListener('click', function (e) {
      e.stopPropagation();
      var open = b.getAttribute('aria-expanded') !== 'true';
      closeAll(b);
      b.setAttribute('aria-expanded', open); b.parentElement.classList.toggle('open', open);
    });
  });
  document.addEventListener('click', function () { closeAll(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeAll(); });

  // Highlight today's row in hours tables
  var day = new Date().toLocaleDateString('en-US', { weekday: 'long', timeZone: 'America/New_York' });
  document.querySelectorAll('.hours-table tr[data-day="' + day + '"]').forEach(function (tr) { tr.classList.add('today'); });

  // Scheduled items (banners/specials): hide outside their window. The server also rebuilds periodically.
  window.isLiveNow = function (el) {
    var now = Date.now(), s = el.getAttribute('data-start'), e = el.getAttribute('data-end');
    if (s && Date.parse(s) > now) return false;
    if (e && Date.parse(e) <= now) return false;
    return true;
  };
  document.querySelectorAll('.special-item[data-start]').forEach(function (el) { if (!window.isLiveNow(el)) el.remove(); });
  document.querySelectorAll('.specials-empty').forEach(function (el) { if (!document.querySelector('.special-item')) el.hidden = false; });
})();
