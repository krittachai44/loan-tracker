import { beforeEach, describe, expect, it, vi } from 'vitest';
import { readLoanProjection } from '../services/loanProjectionRead';
import type { Loan, Payment, ReferenceRate } from '../types';

const mocks = vi.hoisted(() => ({
  loanGetAll: vi.fn(),
  paymentGetByLoanId: vi.fn(),
  referenceRateGetAll: vi.fn(),
}));

vi.mock('../services/loanRepository', () => ({
  loanRepository: {
    getAll: mocks.loanGetAll,
  },
}));

vi.mock('../services/paymentRepository', () => ({
  paymentRepository: {
    getByLoanId: mocks.paymentGetByLoanId,
  },
}));

vi.mock('../services/referenceRateRepository', () => ({
  referenceRateRepository: {
    getAll: mocks.referenceRateGetAll,
  },
}));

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

const referenceRates: ReferenceRate[] = [
  { id: 1, date: new Date(2024, 0, 1), rate: 2 },
];

beforeEach(() => {
  vi.clearAllMocks();
  mocks.loanGetAll.mockResolvedValue([firstLoan, secondLoan]);
  mocks.paymentGetByLoanId.mockImplementation(async (loanId: number) => (
    payments.filter((payment) => payment.loanId === loanId)
  ));
  mocks.referenceRateGetAll.mockResolvedValue(referenceRates);
});

describe('readLoanProjection', () => {
  it('starts Loan and global Reference Rate reads together before reading Payments', async () => {
    let resolveLoans: (loans: Loan[]) => void = () => {};
    mocks.loanGetAll.mockReturnValue(new Promise<Loan[]>((resolve) => {
      resolveLoans = resolve;
    }));

    const read = readLoanProjection();

    expect(mocks.loanGetAll).toHaveBeenCalledOnce();
    expect(mocks.referenceRateGetAll).toHaveBeenCalledOnce();
    expect(mocks.paymentGetByLoanId).not.toHaveBeenCalled();

    resolveLoans([firstLoan, secondLoan]);
    await expect(read).resolves.toEqual({
      requestedLoanId: undefined,
      activeLoan: firstLoan,
      payments: [payments[0]],
      referenceRates,
    });
    expect(mocks.paymentGetByLoanId).toHaveBeenCalledWith(1);
  });

  it('selects the explicit Loan and reads only its Payments', async () => {
    await expect(readLoanProjection(2)).resolves.toEqual({
      requestedLoanId: 2,
      activeLoan: secondLoan,
      payments: [payments[1]],
      referenceRates,
    });
    expect(mocks.paymentGetByLoanId).toHaveBeenCalledOnce();
    expect(mocks.paymentGetByLoanId).toHaveBeenCalledWith(2);
  });

  it('returns setup data without a Payment read when the requested Loan is missing', async () => {
    const snapshot = await readLoanProjection(3);

    expect(snapshot).toEqual({
      requestedLoanId: 3,
      activeLoan: null,
      payments: [],
      referenceRates,
    });
    expect(mocks.paymentGetByLoanId).not.toHaveBeenCalled();
  });

  it('uses the setup state when no Loan is available', async () => {
    mocks.loanGetAll.mockResolvedValue([]);

    const snapshot = await readLoanProjection();

    expect(snapshot).toEqual({
      requestedLoanId: undefined,
      activeLoan: null,
      payments: [],
      referenceRates,
    });
    expect(mocks.paymentGetByLoanId).not.toHaveBeenCalled();
  });

  it('propagates repository read failures', async () => {
    const error = new Error('Payment read failed');
    mocks.paymentGetByLoanId.mockRejectedValue(error);

    await expect(readLoanProjection(1)).rejects.toBe(error);
  });
});
