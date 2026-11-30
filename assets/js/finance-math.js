/* Payment math shared by SRP, VDP and calculator (mirrors src/lib/util.mjs). */
(function (w) {
  function monthlyPayment(principal, aprPct, months) {
    if (!principal || principal <= 0) return 0;
    var r = aprPct / 100 / 12;
    if (!r) return principal / months;
    return (principal * r) / (1 - Math.pow(1 + r, -months));
  }
  function principalFromPayment(payment, aprPct, months) {
    var r = aprPct / 100 / 12;
    if (!r) return payment * months;
    return payment * (1 - Math.pow(1 + r, -months)) / r;
  }
  function money(n) { return n == null || isNaN(n) ? '' : '$' + Math.round(n).toLocaleString('en-US'); }
  w.FinanceMath = { monthlyPayment: monthlyPayment, principalFromPayment: principalFromPayment, money: money };
})(window);
