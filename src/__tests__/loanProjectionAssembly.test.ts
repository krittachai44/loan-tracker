import { describe, expect, it } from 'vitest';
import { assembleLoanProjection } from '../domain/loanProjectionAssembly';
import type { Loan, Payment, ReferenceRate } from '../types';

const d = (year: number, month: number, day: number) =>
  new Date(year, month - 1, day);

const firstLoan: Loan = {
  id: 1,
  name: 'First Loan',
  principal: 100000,
  startDate: d(2024, 1, 1),
  rates: [{ startDate: d(2024, 1, 1), type: 'fixed', value: 5 }],
};

const secondLoan: Loan = {
  id: 2,
  name: 'Second Loan',
  principal: 50000,
  startDate: d(2024, 1, 1),
  rates: [{ startDate: d(2024, 1, 1), type: 'fixed', value: 4 }],
};

const payments: Payment[] = [
  { id: 1, loanId: 1, date: d(2024, 2, 1), amount: 5000 },
  { id: 2, loanId: 2, date: d(2024, 2, 1), amount: 2500 },
];

const referenceRates: ReferenceRate[] = [];

describe('Loan projection assembly', () => {
  it('reports loading until all live inputs arrive', () => {
    expect(assembleLoanProjection({
      loans: [firstLoan],
      payments,
      referenceRates: undefined,
      asOfDate: d(2024, 2, 2),
    })).toEqual({
      activeLoan: firstLoan,
      projection: null,
      isLoading: true,
    });
  });

  it('defaults to the first Loan and only uses its Payments', () => {
    const result = assembleLoanProjection({
      loans: [firstLoan, secondLoan],
      payments,
      referenceRates,
      asOfDate: d(2024, 2, 2),
    });

    expect(result.activeLoan).toBe(firstLoan);
    expect(result.isLoading).toBe(false);
    expect(result.projection?.summary.paymentCount).toBe(1);
  });

  it('selects an explicit Loan and only uses its Payments', () => {
    const result = assembleLoanProjection({
      loans: [firstLoan, secondLoan],
      payments,
      referenceRates,
      loanId: 2,
      asOfDate: d(2024, 2, 2),
    });

    expect(result.activeLoan).toBe(secondLoan);
    expect(result.isLoading).toBe(false);
    expect(result.projection?.summary.paymentCount).toBe(1);
  });

  it('returns setup state when no Loan exists', () => {
    expect(assembleLoanProjection({
      loans: [],
      payments: [],
      referenceRates: [],
      asOfDate: d(2024, 2, 2),
    })).toEqual({
      activeLoan: null,
      projection: null,
      isLoading: false,
    });
  });
});
