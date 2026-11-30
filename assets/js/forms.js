/* Lead forms: client validation, honeypot, JSON POST to SITE.leadEndpoint (stub -> ADF/XML -> CRM). */
(function () {
  var endpoint = (window.SITE && SITE.leadEndpoint) || '/api/lead';
  var started = Date.now();
  function setErr(input, msg) {
    var box = input.parentElement.querySelector('.field-error');
    input.setAttribute('aria-invalid', msg ? 'true' : 'false');
    if (box) { box.textContent = msg || ''; box.style.display = msg ? 'block' : 'none'; }
  }
  function validate(form) {
    var ok = true, first;
    [].forEach.call(form.querySelectorAll('input,select,textarea'), function (el) {
      if (el.type === 'hidden' || el.closest('.hp')) return;
      var v = (el.value || '').trim(), msg = '';
      if (el.required && !v) msg = 'This field is required.';
      else if (v && el.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) msg = 'Enter a valid email address.';
      else if (v && el.type === 'tel' && v.replace(/\D/g, '').length < 10) msg = 'Enter a 10-digit phone number.';
      else if (v && el.pattern && !new RegExp('^(?:' + el.pattern + ')$').test(v)) msg = 'Invalid format.';
      setErr(el, msg);
      if (msg) { ok = false; first = first || el; }
    });
    if (first) first.focus();
    return ok;
  }
  document.addEventListener('submit', function (e) {
    var form = e.target;
    if (!form.classList || !form.classList.contains('lead-form')) return;
    e.preventDefault();
    var status = form.querySelector('.form-status');
    status.className = 'form-status'; status.textContent = '';
    if (!validate(form)) return;
    var data = {};
    new FormData(form).forEach(function (v, k) { data[k] = String(v).trim(); });
    data.tcpaConsent = !!form.querySelector('[name=tcpaConsent]:checked');
    data.pageUrl = location.href; data.elapsedMs = Date.now() - started;
    var btn = form.querySelector('[type=submit]'); btn.disabled = true;
    fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) throw new Error(j.error || 'Request failed'); return j; }); })
      .then(function () {
        status.classList.add('ok'); status.textContent = 'Thank you! Your request was received. A member of our team will contact you shortly.';
        form.reset();
        if (window.gtag) gtag('event', 'generate_lead', { lead_type: data.leadType });
        if (window.fbq) fbq('track', 'Lead');
      })
      .catch(function (err) {
        status.classList.add('err');
        status.textContent = 'Sorry, something went wrong (' + err.message + '). Please call us at 843-399-2279.';
      })
      .then(function () { btn.disabled = false; });
  });
})();
