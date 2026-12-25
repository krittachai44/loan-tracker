import type { Loan, Payment, ReferenceRate } from '../types';
import { buildLoanProjection, type LoanProjection } from './loanProjection';

export interface LoanProjectionAssemblyInput {
  loans?: Loan[];
  payments?: Payment[];
  referenceRates?: ReferenceRate[];
  loanId?: number;
  asOfDate: Date;
}

export interface LoanProjectionAssembly {
  activeLoan: Loan | null;
  projection: LoanProjection | null;
  isLoading: boolean;
}

export function assembleLoanProjection({
  loans,
  payments,
  referenceRates,
  loanId,
  asOfDate,
}: LoanProjectionAssemblyInput): LoanProjectionAssembly {
  const isLoading = !loans || !payments || !referenceRates;

  if (!loans) {
    return { activeLoan: null, projection: null, isLoading };
  }

  const activeLoan = loanId !== undefined
    ? loans.find((loan) => loan.id === loanId) ?? null
    : loans[0] ?? null;

  if (!activeLoan) {
    return { activeLoan: null, projection: null, isLoading };
  }

  if (!payments || !referenceRates) {
    return { activeLoan, projection: null, isLoading };
  }

  const loanPayments = activeLoan.id === undefined
    ? []
    : payments.filter((payment) => payment.loanId === activeLoan.id);

  return {
    activeLoan,
    projection: buildLoanProjection(
      activeLoan,
      loanPayments,
      referenceRates,
      asOfDate
    ),
    isLoading,
  };
}
