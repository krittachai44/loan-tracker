import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { LoanProjectionReadSnapshot } from '../../services/loanProjectionRead';
import type { Loan, Payment } from '../../types';

const mocks = vi.hoisted(() => ({
  snapshot: undefined as LoanProjectionReadSnapshot | undefined,
  payments: undefined as Payment[] | undefined,
  readLoanProjection: vi.fn(),
  readDependencies: [] as (readonly unknown[] | undefined)[],
  loanGetAll: vi.fn(),
  paymentGetByLoanId: vi.fn(),
}));

vi.mock('dexie-react-hooks', () => ({
  useLiveQuery: vi.fn((querier: () => unknown, deps?: readonly unknown[]) => {
    void querier();

    const source = querier.toString();
    if (source.includes('readLoanProjection')) {
      mocks.readDependencies.push(deps);
      return mocks.snapshot;
    }
    if (source.includes('paymentRepository')) {
      return source.includes('getByLoanId') ? mocks.payments : undefined;
    }
    if (source.includes('loanRepository')) return undefined;
    return undefined;
  }),
}));

vi.mock('../../services', () => ({
  readLoanProjection: mocks.readLoanProjection,
  loanRepository: {
    getAll: mocks.loanGetAll,
  },
  paymentRepository: {
    getByLoanId: mocks.paymentGetByLoanId,
  },
}));

import { useLoanData, useLoanPayments, useLoans } from '../../hooks/useLoanData';

const firstLoan: Loan = {
  id: 1,
  name: 'First Loan',
  principal: 100000,
  startDate: new Date(2024, 0, 1),
  rates: [{ startDate: new Date(2024, 0, 1), type: 'fixed', value: 5 }],
};

const secondLoan: Loan = {
  id: 2,
  name: 'Second Loan',
  principal: 50000,
  startDate: new Date(2024, 0, 1),
  rates: [{ startDate: new Date(2024, 0, 1), type: 'fixed', value: 4 }],
};

const payments: Payment[] = [
  { id: 1, loanId: 1, date: new Date(2024, 1, 1), amount: 5000 },
  { id: 2, loanId: 2, date: new Date(2024, 1, 1), amount: 2500 },
];

beforeEach(() => {
  vi.clearAllMocks();
  mocks.snapshot = undefined;
  mocks.payments = undefined;
  mocks.readDependencies = [];
  mocks.readLoanProjection.mockResolvedValue(undefined);
  mocks.paymentGetByLoanId.mockImplementation(async (loanId: number) => (
    mocks.payments?.filter((payment) => payment.loanId === loanId) ?? []
  ));
});

describe('useLoanData', () => {
  it('reports loading until the combined projection read returns a snapshot', () => {
    const { result } = renderHook(() => useLoanData());

    expect(result.current).toEqual({
      activeLoan: null,
      projection: null,
      isLoading: true,
    });
    expect(mocks.readLoanProjection).toHaveBeenCalledWith(undefined);
  });

  it('assembles the selected Loan snapshot', () => {
    mocks.snapshot = {
      requestedLoanId: undefined,
      activeLoan: firstLoan,
      payments: [payments[0]],
      referenceRates: [],
    };

    const fallback = renderHook(() => useLoanData());
    expect(fallback.result.current.activeLoan).toBe(firstLoan);
    expect(fallback.result.current.projection?.summary.paymentCount).toBe(1);

    mocks.snapshot = {
      requestedLoanId: 2,
      activeLoan: secondLoan,
      payments: [payments[1]],
      referenceRates: [],
    };
    const selected = renderHook(() => useLoanData(2));
    expect(selected.result.current.activeLoan).toBe(secondLoan);
    expect(selected.result.current.projection?.summary.paymentCount).toBe(1);
  });

  it('keeps a stale snapshot loading while an explicit Loan changes', () => {
    mocks.snapshot = {
      requestedLoanId: 1,
      activeLoan: firstLoan,
      payments: [payments[0]],
      referenceRates: [],
    };

    const { result, rerender } = renderHook(
      ({ loanId }) => useLoanData(loanId),
      { initialProps: { loanId: 1 } }
    );
    rerender({ loanId: 2 });

    expect(result.current).toEqual({
      activeLoan: null,
      projection: null,
      isLoading: true,
    });
    expect(mocks.readLoanProjection).toHaveBeenCalledWith(2);
    expect(mocks.readDependencies).toEqual([[1], [2]]);
  });

  it('uses loan and payment repositories in adjacent live hooks', () => {
    mocks.payments = payments;

    renderHook(() => useLoans());
    renderHook(() => useLoanPayments(2));

    expect(mocks.loanGetAll).toHaveBeenCalled();
    expect(mocks.paymentGetByLoanId).toHaveBeenCalledWith(2);
  });
});
