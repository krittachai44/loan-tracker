import type { Loan, Payment, ReferenceRate } from '../types';
import { buildLoanProjection, type LoanProjection } from './loanProjection';

export interface LoanProjectionAssemblyInput {
  activeLoan: Loan | null;
  payments?: Payment[];
  referenceRates?: ReferenceRate[];
  asOfDate: Date;
}

export interface LoanProjectionAssembly {
  activeLoan: Loan | null;
  projection: LoanProjection | null;
  isLoading: boolean;
}

export function assembleLoanProjection({
  activeLoan,
  payments,
  referenceRates,
  asOfDate,
}: LoanProjectionAssemblyInput): LoanProjectionAssembly {
  const isLoading = !payments || !referenceRates;

  if (!activeLoan) {
    return { activeLoan: null, projection: null, isLoading };
  }

  if (!payments || !referenceRates) {
    return { activeLoan, projection: null, isLoading };
  }

  return {
    activeLoan,
    projection: buildLoanProjection(
      activeLoan,
      payments,
      referenceRates,
      asOfDate
    ),
    isLoading,
  };
}
