/* SRP: client-side filtering/sorting/paging over /data/inventory-index.json with URL state. */
(function () {
  var root = document.getElementById('srp'); if (!root) return;
  var F = window.FinanceMath, P = SITE.pricing;
  var preset = JSON.parse(root.getAttribute('data-preset') || '{}');
  var grid = document.getElementById('vehicle-grid'), pager = document.getElementById('pager'), panels = document.getElementById('filter-panels');
  var countEl = document.getElementById('result-count'), chips = document.getElementById('chips');
  var kw = document.getElementById('kw'), sortSel = document.getElementById('sort'), sizeSel = document.getElementById('pagesize');
  var FACETS = [['make', 'Make'], ['model', 'Model'], ['body', 'Body Style', 'bodyType'], ['color', 'Exterior Color', 'colorGroup'], ['drivetrain', 'Drivetrain'],
    ['fuel', 'Fuel Type'], ['transmission', 'Transmission'], ['cyl', 'Cylinders', 'cylinders'], ['feature', 'Features', 'features']];
  var MULTI = FACETS.map(function (f) { return f[0]; });
  var all = [], st = {};
  var pay = function (v) { return v.price ? F.monthlyPayment(v.price + P.docFee - P.defaultDown, P.defaultApr, P.defaultTermMonths) : null; };
  var field = function (f) { return f[2] || f[0]; };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };

  function readUrl() {
    var u = new URLSearchParams(location.search); st = { mode: u.get('mode') === 'finance' ? 'finance' : 'buy', q: u.get('q') || '', sort: u.get('sort') || 'price-asc',
      size: +(u.get('size') || 24), page: +(u.get('page') || 1), min: u.get('min') || '', max: u.get('max') || '', ymin: u.get('ymin') || '', ymax: u.get('ymax') || '', miles: u.get('miles') || '' };
    MULTI.forEach(function (k) { st[k] = u.get(k) ? u.get(k).split('|') : []; });
    if ([12, 24, 48, 96].indexOf(st.size) < 0) st.size = 24;
  }
  function writeUrl() {
    var u = new URLSearchParams();
    ['q', 'min', 'max', 'ymin', 'ymax', 'miles'].forEach(function (k) { if (st[k]) u.set(k, st[k]); });
    if (st.mode !== 'buy') u.set('mode', st.mode); if (st.sort !== 'price-asc') u.set('sort', st.sort);
    if (st.size !== 24) u.set('size', st.size); if (st.page > 1) u.set('page', st.page);
    MULTI.forEach(function (k) { if (st[k].length) u.set(k, st[k].join('|')); });
    var qs = u.toString(); history.replaceState(null, '', location.pathname + (qs ? '?' + qs : ''));
  }
  function valOf(v, f) { var x = v[field(f)]; return x == null || x === '' || x === 'Not specified' ? null : x; }
  function matches(v, skip) {
    if (preset.tag && v.tags.indexOf(preset.tag) < 0) return false;
    if (st.q) {
      var hay = [v.year, v.make, v.model, v.trim, v.stock, v.vin, v.extColor, v.bodyType, v.engine].concat(v.features || []).join(' ').toLowerCase();
      if (!st.q.toLowerCase().split(/\s+/).every(function (w) { return hay.indexOf(w) >= 0; })) return false;
    }
    var amt = st.mode === 'finance' ? pay(v) : v.price;
    if ((st.min || st.max) && amt == null) return false;
    if (st.min && amt < +st.min) return false;
    if (st.max && amt > +st.max) return false;
    if (st.ymin && v.year < +st.ymin) return false;
    if (st.ymax && v.year > +st.ymax) return false;
    if (st.miles && (v.mileage == null || v.mileage > +st.miles)) return false;
    for (var i = 0; i < FACETS.length; i++) {
      var f = FACETS[i], sel = st[f[0]]; if (!sel.length || f[0] === skip) continue;
      var x = valOf(v, f);
      if (Array.isArray(x)) { if (!sel.every(function (s) { return x.indexOf(s) >= 0; })) return false; }
      else if (sel.indexOf(String(x)) < 0) return false;
    }
    return true;
  }
  var SORTS = {
    'price-asc': function (a, b) { return (a.price || 1e9) - (b.price || 1e9); }, 'price-desc': function (a, b) { return (b.price || 0) - (a.price || 0); },
    'year-desc': function (a, b) { return b.year - a.year; }, 'year-asc': function (a, b) { return a.year - b.year; },
    'miles-asc': function (a, b) { return (a.mileage == null ? 1e9 : a.mileage) - (b.mileage == null ? 1e9 : b.mileage); }, 'miles-desc': function (a, b) { return (b.mileage || 0) - (a.mileage || 0); },
    arrival: function (a, b) { return String(b.inStockDate).localeCompare(String(a.inStockDate)); }, make: function (a, b) { return (a.make + a.model).localeCompare(b.make + b.model); }
  };
  function card(v) {
    var p = pay(v), amount = st.mode === 'finance' ? (p ? F.money(p) + '<small>/mo*</small>' : 'Call for Price') : (v.price ? F.money(v.price) : 'Call for Price');
    var drop = v.previousPrice && v.price < v.previousPrice ? '<span class="badge">Price Drop ' + F.money(v.previousPrice - v.price) + '</span> ' : '';
    return '<article class="vcard"><a class="ph" href="' + v.url + '"><img src="' + esc(v.photo || '/assets/img/no-photo.svg') + '" alt="' + esc(v.title) + '" loading="lazy" width="400" height="300"></a>' +
      '<div class="body"><h2><a href="' + v.url + '">' + esc(v.title) + '</a></h2><div class="meta">' + drop + (v.mileage != null ? v.mileage.toLocaleString() + ' mi · ' : '') + esc(v.extColor) + ' · Stock #' + esc(v.stock) + '</div>' +
      '<div class="price">' + amount + '</div>' + (st.mode === 'buy' && p ? '<div class="meta">or ' + F.money(p) + '/mo est.*</div>' : '') +
      '<a class="btn btn-cta" href="' + v.url + '">View Details</a></div></article>';
  }
  function facetPanel(f) {
    var counts = {};
    all.forEach(function (v) { if (!matches(v, f[0])) return; var x = valOf(v, f); (Array.isArray(x) ? x : [x]).forEach(function (y) { if (y != null) counts[y] = (counts[y] || 0) + 1; }); });
    var keys = Object.keys(counts).sort(function (a, b) { return f[0] === 'feature' ? counts[b] - counts[a] : a.localeCompare(b, undefined, { numeric: true }); });
    st[f[0]].forEach(function (s) { if (keys.indexOf(s) < 0) keys.unshift(s); });
    if (!keys.length) return '';
    return '<details ' + (st[f[0]].length || f[0] === 'make' ? 'open' : '') + '><summary>' + f[1] + '</summary>' + keys.map(function (k) {
      return '<label class="opt"><span style="color:inherit"><input type="checkbox" data-facet="' + f[0] + '" value="' + esc(k) + '"' + (st[f[0]].indexOf(k) >= 0 ? ' checked' : '') + '> ' + esc(k) + '</span><span>' + (counts[k] || 0) + '</span></label>';
    }).join('') + '</details>';
  }
  function rangePanel() {
    var lbl = st.mode === 'finance' ? 'Monthly Payment ($/mo)' : 'Price ($)';
    var yrs = all.map(function (v) { return v.year; }), ymin = Math.min.apply(null, yrs), ymax = Math.max.apply(null, yrs);
    return '<details open><summary>' + lbl + '</summary><div class="range"><input aria-label="Minimum" type="number" min="0" data-range="min" placeholder="Min" value="' + esc(st.min) + '"><input aria-label="Maximum" type="number" min="0" data-range="max" placeholder="Max" value="' + esc(st.max) + '"></div></details>' +
      '<details ' + (st.ymin || st.ymax ? 'open' : '') + '><summary>Year</summary><div class="range"><input aria-label="Year from" type="number" data-range="ymin" placeholder="' + ymin + '" value="' + esc(st.ymin) + '"><input aria-label="Year to" type="number" data-range="ymax" placeholder="' + ymax + '" value="' + esc(st.ymax) + '"></div></details>' +
      '<details ' + (st.miles ? 'open' : '') + '><summary>Mileage</summary><select data-range="miles" aria-label="Maximum mileage"><option value="">Any mileage</option>' + [10000, 25000, 50000, 75000, 100000, 150000].map(function (m) { return '<option value="' + m + '"' + (+st.miles === m ? ' selected' : '') + '>Under ' + m.toLocaleString() + ' mi</option>'; }).join('') + '</select></details>';
  }
  function render() {
    var res = all.filter(function (v) { return matches(v); }).sort(SORTS[st.sort] || SORTS['price-asc']);
    var pages = Math.max(1, Math.ceil(res.length / st.size)); if (st.page > pages) st.page = pages;
    var slice = res.slice((st.page - 1) * st.size, st.page * st.size);
    countEl.textContent = res.length + ' Vehicle' + (res.length === 1 ? '' : 's');
    grid.innerHTML = slice.length ? slice.map(card).join('') : '<div class="empty" style="grid-column:1/-1"><p>No vehicles match your search. Try removing a filter, or <a href="/findmycar">let us find it for you</a>.</p></div>';
    var h = '';
    if (pages > 1) {
      h += '<button type="button" data-page="' + (st.page - 1) + '"' + (st.page === 1 ? ' disabled' : '') + ' aria-label="Previous page">‹</button>';
      for (var i = 1; i <= pages; i++) if (i === 1 || i === pages || Math.abs(i - st.page) <= 2) h += '<button type="button" data-page="' + i + '"' + (i === st.page ? ' aria-current="page"' : '') + '>' + i + '</button>'; else if (Math.abs(i - st.page) === 3) h += '<span>…</span>';
      h += '<button type="button" data-page="' + (st.page + 1) + '"' + (st.page === pages ? ' disabled' : '') + ' aria-label="Next page">›</button>';
    }
    pager.innerHTML = h;
    panels.innerHTML = rangePanel() + FACETS.map(facetPanel).join('');
    var c = [];
    if (st.q) c.push(['q', null, 'Keyword: ' + st.q]);
    if (st.min || st.max) c.push(['price', null, (st.mode === 'finance' ? 'Payment ' : 'Price ') + (st.min ? '$' + st.min : '$0') + '–' + (st.max ? '$' + st.max : 'any')]);
    if (st.ymin || st.ymax) c.push(['year', null, 'Year ' + (st.ymin || '…') + '–' + (st.ymax || '…')]);
    if (st.miles) c.push(['miles', null, 'Under ' + (+st.miles).toLocaleString() + ' mi']);
    MULTI.forEach(function (k) { st[k].forEach(function (v) { c.push([k, v, v]); }); });
    chips.innerHTML = c.map(function (x) { return '<button type="button" class="chip" data-chip="' + x[0] + '" data-val="' + esc(x[1] || '') + '">' + esc(x[2]) + ' ×</button>'; }).join('');
    document.querySelectorAll('[data-mode]').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-mode') === st.mode); });
    writeUrl();
  }
  function change() { st.page = 1; render(); }
  panels.addEventListener('change', function (e) {
    var t = e.target, f = t.getAttribute('data-facet'), r = t.getAttribute('data-range');
    if (f) { var a = st[f]; if (t.checked) a.push(t.value); else a.splice(a.indexOf(t.value), 1); if (f === 'make') st.model = st.model.filter(function (m) { return all.some(function (v) { return v.model === m && (!st.make.length || st.make.indexOf(v.make) >= 0); }); }); }
    if (r) st[r] = t.value;
    change();
  });
  chips.addEventListener('click', function (e) {
    var b = e.target.closest('[data-chip]'); if (!b) return; var k = b.getAttribute('data-chip');
    if (k === 'q') { st.q = ''; kw.value = ''; } else if (k === 'price') st.min = st.max = ''; else if (k === 'year') st.ymin = st.ymax = ''; else if (k === 'miles') st.miles = '';
    else st[k].splice(st[k].indexOf(b.getAttribute('data-val')), 1);
    change();
  });
  pager.addEventListener('click', function (e) { var b = e.target.closest('[data-page]'); if (!b || b.disabled) return; st.page = +b.getAttribute('data-page'); render(); root.scrollIntoView({ behavior: 'smooth' }); });
  var kt; kw.addEventListener('input', function () { clearTimeout(kt); kt = setTimeout(function () { st.q = kw.value.trim(); change(); }, 250); });
  sortSel.addEventListener('change', function () { st.sort = sortSel.value; change(); });
  sizeSel.addEventListener('change', function () { st.size = +sizeSel.value; change(); });
  document.querySelectorAll('[data-mode]').forEach(function (b) { b.addEventListener('click', function () { if (st.mode !== b.getAttribute('data-mode')) { st.mode = b.getAttribute('data-mode'); st.min = st.max = ''; change(); } }); });
  document.getElementById('reset-filters').addEventListener('click', function () { var m = st.mode; readUrl.call(null); st = { mode: m, q: '', sort: st.sort, size: st.size, page: 1, min: '', max: '', ymin: '', ymax: '', miles: '' }; MULTI.forEach(function (k) { st[k] = []; }); kw.value = ''; change(); });
  var tf = document.getElementById('toggle-filters'), fl = document.getElementById('filters');
  if (tf) tf.addEventListener('click', function () { var o = fl.classList.toggle('open'); tf.setAttribute('aria-expanded', o); });

  readUrl(); kw.value = st.q; sortSel.value = st.sort; sizeSel.value = String(st.size);
  fetch('/data/inventory-index.json').then(function (r) { return r.json(); }).then(function (d) { all = d.vehicles; render(); })
    .catch(function () { panels.innerHTML = '<p>Filters unavailable. Showing featured vehicles.</p>'; });
})();
