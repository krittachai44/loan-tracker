import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db';
import { assembleLoanProjection } from '../domain/loanProjectionAssembly';

/**
 * Custom hook to fetch loan projection inputs
 */
export const useLoanData = (loanId?: number) => {
  const loans = useLiveQuery(() => db.loans.toArray());
  const payments = useLiveQuery(() => db.payments.toArray());
  const referenceRates = useLiveQuery(() => db.referenceRates.toArray());

  return assembleLoanProjection({
    loans,
    payments,
    referenceRates,
    loanId,
    asOfDate: new Date(),
  });
};

/**
 * Custom hook to fetch all loans without calculations
 */
export const useLoans = () => {
  return useLiveQuery(() => db.loans.toArray());
};

/**
 * Custom hook to fetch payments for a specific loan
 */
export const useLoanPayments = (loanId: number) => {
  return useLiveQuery(
    () => db.payments.where('loanId').equals(loanId).toArray(),
    [loanId]
  );
};
