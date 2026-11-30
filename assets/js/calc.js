/* /paymentcalc: payment estimator + buying power. */
(function () {
  var F = window.FinanceMath, fee = (window.SITE && SITE.pricing.docFee) || 0;
  var a = document.getElementById('calc-payment'), b = document.getElementById('calc-power');
  function va(f, n) { return Math.max(0, parseFloat(f.elements[n].value) || 0); }
  function updA() {
    var principal = va(a, 'price') - va(a, 'down') - va(a, 'trade') + (a.elements.docfee.checked ? fee : 0);
    a.querySelector('[data-out=payment]').textContent = F.money(F.monthlyPayment(principal, va(a, 'apr'), +a.elements.term.value));
  }
  function updB() {
    var power = F.principalFromPayment(va(b, 'monthly'), va(b, 'apr'), +b.elements.term.value) + va(b, 'down') + va(b, 'trade') - fee;
    power = Math.max(0, power);
    b.querySelector('[data-out=power]').textContent = F.money(power);
    b.querySelector('[data-out=shop]').href = '/searchused?max=' + Math.round(power);
  }
  if (a) { a.addEventListener('input', updA); updA(); }
  if (b) { b.addEventListener('input', updB); updB(); }
})();
