import { useLiveQuery } from 'dexie-react-hooks';
import { assembleLoanProjection } from '../domain/loanProjectionAssembly';
import {
  loanRepository,
  paymentRepository,
  readLoanProjection,
} from '../services';

/**
 * Custom hook to fetch loan projection inputs
 */
export const useLoanData = (loanId?: number) => {
  const snapshot = useLiveQuery(
    () => readLoanProjection(loanId),
    [loanId]
  );

  if (snapshot === undefined || snapshot.requestedLoanId !== loanId) {
    return { activeLoan: null, projection: null, isLoading: true };
  }

  return assembleLoanProjection({
    activeLoan: snapshot.activeLoan,
    payments: snapshot.payments,
    referenceRates: snapshot.referenceRates,
    asOfDate: new Date(),
  });
};

/**
 * Custom hook to fetch all loans without calculations
 */
export const useLoans = () => {
  return useLiveQuery(() => loanRepository.getAll());
};

/**
 * Custom hook to fetch payments for a specific loan
 */
export const useLoanPayments = (loanId: number) => {
  return useLiveQuery(
    () => paymentRepository.getByLoanId(loanId),
    [loanId]
  );
};
