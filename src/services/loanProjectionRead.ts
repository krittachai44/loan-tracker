import { loanRepository } from './loanRepository';
import { paymentRepository } from './paymentRepository';
import { referenceRateRepository } from './referenceRateRepository';
import type { Loan, Payment, ReferenceRate } from '../types';

export interface LoanProjectionReadSnapshot {
  requestedLoanId: number | undefined;
  activeLoan: Loan | null;
  payments: Payment[];
  referenceRates: ReferenceRate[];
}

export async function readLoanProjection(
  loanId?: number
): Promise<LoanProjectionReadSnapshot> {
  const loansPromise = loanRepository.getAll();
  const referenceRatesPromise = referenceRateRepository.getAll();
  const loans = await loansPromise;
  const activeLoan = loanId !== undefined
    ? loans.find((loan) => loan.id === loanId) ?? null
    : loans[0] ?? null;
  const paymentsPromise = activeLoan?.id !== undefined
    ? paymentRepository.getByLoanId(activeLoan.id)
    : Promise.resolve<Payment[]>([]);
  const [payments, referenceRates] = await Promise.all([
    paymentsPromise,
    referenceRatesPromise,
  ]);

  return {
    requestedLoanId: loanId,
    activeLoan,
    payments,
    referenceRates,
  };
}
