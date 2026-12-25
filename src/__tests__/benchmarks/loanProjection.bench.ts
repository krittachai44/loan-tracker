import { describe, bench } from 'vitest';
import { buildLoanProjection } from '../../domain/loanProjection';
import { testDatasets } from '../generators/testData';

/**
 * Performance benchmarks for buildLoanProjection
 *
 * Run with: npm run test:bench
 * or: vitest bench
 */

const AS_OF_DATE = new Date(2025, 0, 1);

describe('buildLoanProjection performance', () => {
  bench('12 payments (1 year)', () => {
    const { loan, payments, referenceRates } = testDatasets.small();
    buildLoanProjection(loan, payments, referenceRates, AS_OF_DATE);
  });

  bench('100 payments (~8 years)', () => {
    const { loan, payments, referenceRates } = testDatasets.medium();
    buildLoanProjection(loan, payments, referenceRates, AS_OF_DATE);
  });

  bench('1,000 payments (~83 years)', () => {
    const { loan, payments, referenceRates } = testDatasets.large();
    buildLoanProjection(loan, payments, referenceRates, AS_OF_DATE);
  });

  bench('10,000 payments (stress test)', () => {
    const { loan, payments, referenceRates } = testDatasets.xlarge();
    buildLoanProjection(loan, payments, referenceRates, AS_OF_DATE);
  }, { iterations: 10 }); // Fewer iterations for stress test
});

describe('buildLoanProjection with different rate segments', () => {
  bench('100 payments with 2 rate segments', () => {
    const { loan, payments, referenceRates } = testDatasets.medium();
    loan.rates = loan.rates.slice(0, 2);
    buildLoanProjection(loan, payments, referenceRates, AS_OF_DATE);
  });

  bench('100 payments with 10 rate segments', () => {
    const { loan, payments, referenceRates } = testDatasets.medium();
    // Generate more rate segments
    const extraRates = [];
    for (let i = 5; i < 10; i++) {
      const segmentDate = new Date(loan.startDate);
      segmentDate.setMonth(loan.startDate.getMonth() + i * 6);
      extraRates.push({
        startDate: segmentDate,
        type: i % 2 === 0 ? 'fixed' as const : 'float' as const,
        value: 3.5 + (i * 0.3)
      });
    }
    loan.rates = [...loan.rates, ...extraRates];
    buildLoanProjection(loan, payments, referenceRates, AS_OF_DATE);
  });
});

describe('buildLoanProjection with different MRR frequencies', () => {
  bench('100 payments with 50 MRR changes', () => {
    const { loan, payments, referenceRates } = testDatasets.medium();
    buildLoanProjection(loan, payments, referenceRates.slice(0, 50), AS_OF_DATE);
  });

  bench('100 payments with 200 MRR changes', () => {
    const { loan, payments, referenceRates } = testDatasets.medium();
    buildLoanProjection(loan, payments, referenceRates.slice(0, 200), AS_OF_DATE);
  });
});
