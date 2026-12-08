import type { LoanModel } from '../types/visualLab';
export function loanSchedule(model: LoanModel) {
  const months = model.years * 12, rate = model.annualRate / 1200;
  const payment = rate ? model.principal * rate / (1 - (1 + rate) ** -months) : model.principal / months;
  let balance = model.principal, cumulativeInterest = 0;
  const rows = [{ month: 0, opening: balance, principal: 0, interest: 0, payment: 0, balance, cumulativeInterest }];
  for (let month = 1; month <= months; month++) {
    const opening = balance, interest = opening * rate;
    const principal = month === months ? balance : Math.min(balance, Math.max(0, payment - interest));
    balance = Math.max(0, opening - principal); cumulativeInterest += interest;
    rows.push({ month, opening, principal, interest, payment: principal + interest, balance, cumulativeInterest });
  }
  return { payment, rows, totalInterest: cumulativeInterest, totalPaid: model.principal + cumulativeInterest };
}
export function inflationSeries(budget: number, annualRate: number, years: number) {
  return Array.from({ length: years + 1 }, (_, year) => ({ year, basketPrice: budget * (1 + annualRate / 100) ** year, purchasingPower: budget / (1 + annualRate / 100) ** year }));
}
