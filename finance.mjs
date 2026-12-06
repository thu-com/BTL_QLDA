import Decimal from 'decimal.js';

const D = Decimal.clone({ precision: 40 });
const decimal = value => value === undefined || value === null || value === '' ? null : new D(value);
const calc = (fn, ...values) => values.some(v => v === null) ? null : fn(...values);
const ratio = (a, b) => calc((x, y) => y.gt(0) ? x.div(y).times(100) : null, a, b);
const display = (v, places) => v === null ? null : Number(v.toDecimalPlaces(places));

export function assess({ loan = {}, finance = {}, property = {} }, criteria) {
  const [p, term, price, equity, value, main, other, expenses, debt, obligations] =
    [loan.amount, loan.months, loan.price, loan.equity, property.value, finance.income,
      finance.otherIncome, finance.expenses, finance.debt, finance.obligations].map(decimal);
  const r = new D(criteria.annualRate).div(1200);
  const emi = calc((principal, n) => {
    if (!principal.gt(0) || !n.gt(0) || loan.method !== 'EMI') return null;
    if (r.isZero()) return principal.div(n);
    const factor = r.plus(1).pow(n.neg());
    return principal.times(r).div(new D(1).minus(factor));
  }, p, term);
  const income = calc((a, b) => a.plus(b), main, other);
  const available = calc((i, e, d, o) => i.minus(e).minus(d).minus(o), income, expenses, debt, obligations);
  const totalDebt = calc((a, b) => a.plus(b), debt, emi);
  const dsrBase = calc((a, b, c) => a.minus(b).minus(c), income, expenses, obligations);
  const metrics = {
    income, available, emi, dti: ratio(totalDebt, income), ltv: ratio(p, value),
    equity: ratio(equity, price), cashflow: calc((a, b) => a.minus(b), available, emi),
    dsr: criteria.dsrEnabled ? ratio(totalDebt, dsrBase) : null,
  };
  const checks = [
    ['DTI_MAX', metrics.dti, 'LTE', criteria.dti], ['LTV_MAX', metrics.ltv, 'LTE', criteria.ltv],
    ['EQUITY_MIN', metrics.equity, 'GTE', criteria.equity], ['TERM_MAX', term, 'LTE', criteria.term],
    ['CASHFLOW_MIN', metrics.cashflow, 'GT', criteria.cashflow],
  ].map(([code, v, operator, threshold]) => ({
    code, value: display(v, 4), threshold, operator,
    outcome: v === null ? 'INCOMPLETE' :
      (operator === 'LTE' ? v.lte(threshold) : operator === 'GTE' ? v.gte(threshold) : v.gt(threshold)) ? 'PASSED' : 'FAILED',
  }));
  const outcome = checks.some(c => c.outcome === 'INCOMPLETE') ? 'INCOMPLETE' :
    checks.some(c => c.outcome === 'FAILED') ? 'FAILED' : 'PASSED';
  return { outcome, annualRate: criteria.annualRate, criteriaVersion: criteria.version, formulaVersion: 'EMI-1',
    warnings: income && !income.gt(0) ? ['Thu nhập không dương nên không thể tính DTI.'] : [],
    metrics: Object.fromEntries(Object.entries(metrics).map(([key, v]) => [key, display(v, ['dti','ltv','dsr','equity'].includes(key) ? 4 : 2)])), criteria: checks };
}
