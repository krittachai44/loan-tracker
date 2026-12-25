import { describe, it, expect } from 'vitest';
import { buildLoanProjection, calculateExtraPaymentScenario } from '../domain/loanProjection';
import type { Loan, Payment, ReferenceRate } from '../types';

const d = (year: number, month: number, day: number) => new Date(year, month - 1, day);

const fixedLoan: Loan = {
  id: 1,
  name: 'Fixed Loan',
  principal: 100000,
  startDate: d(2024, 1, 1),
  rates: [{ startDate: d(2024, 1, 1), type: 'fixed', value: 5.0 }],
};

describe('loan projection', () => {
  it('projects a fixed-rate schedule and summary with exact values', () => {
    const payments: Payment[] = [
      { id: 1, loanId: 1, date: d(2024, 2, 1), amount: 5000, note: 'Feb' },
      { id: 2, loanId: 1, date: d(2024, 3, 1), amount: 5000, note: 'Mar' },
    ];

    const projection = buildLoanProjection(fixedLoan, payments, [], d(2024, 3, 2));
    const { schedule } = projection;

    expect(projection.paymentLogs).toEqual(schedule.filter(entry => entry.isPayment));
    expect(projection.paymentLogs).toHaveLength(2);
    expect(schedule).toHaveLength(3);
    expect(schedule[0]).toMatchObject({
      date: d(2024, 1, 1),
      interest: 0,
      principalPaid: 0,
      remainingPrincipal: 100000,
      amount: 0,
      note: 'Start of Loan',
      isPayment: false,
      rateBreakdown: '',
    });
    expect(schedule[0]).not.toHaveProperty('daysSinceLast');
    expect(schedule[0]).not.toHaveProperty('accruedInterest');

    expect(schedule[1]).toMatchObject({
      date: d(2024, 2, 1),
      amount: 5000,
      note: 'Feb',
      isPayment: true,
      paymentId: 1,
      rateBreakdown: '5.00%(31)',
    });
    expect(schedule[1].interest).toBeCloseTo(424.6575342465753, 10);
    expect(schedule[1].principalPaid).toBeCloseTo(4575.342465753425, 10);
    expect(schedule[1].remainingPrincipal).toBeCloseTo(95424.65753424658, 10);

    expect(schedule[2]).toMatchObject({
      date: d(2024, 3, 1),
      amount: 5000,
      note: 'Mar',
      isPayment: true,
      paymentId: 2,
      rateBreakdown: '5.00%(29)',
    });
    expect(schedule[2].interest).toBeCloseTo(379.08425595796587, 10);
    expect(schedule[2].principalPaid).toBeCloseTo(4620.915744042034, 10);
    expect(schedule[2].remainingPrincipal).toBeCloseTo(90803.74179020454, 10);

    expect(projection.summary.remainingPrincipal).toBeCloseTo(90803.74179020454, 10);
    expect(projection.summary.totalPaid).toBeCloseTo(10000, 10);
    expect(projection.summary.totalInterest).toBeCloseTo(803.7417902045412, 10);
    expect(projection.summary.interestPercentage).toBeCloseTo(8.037417902045412, 10);
    expect(projection.summary.currentRateDisplay).toBe('5%');
    expect(projection.summary.paymentCount).toBe(2);
  });

  it('carries unpaid interest forward and handles same-day payments', () => {
    const payments: Payment[] = [
      { id: 1, loanId: 1, date: d(2024, 2, 1), amount: 100 },
      { id: 2, loanId: 1, date: d(2024, 3, 1), amount: 1000 },
      { id: 3, loanId: 1, date: d(2024, 3, 1), amount: 500 },
    ];

    const { schedule } = buildLoanProjection(fixedLoan, payments, [], d(2024, 3, 2));

    expect(schedule).toHaveLength(4);
    expect(schedule[1].interest).toBeCloseTo(100, 10);
    expect(schedule[1].principalPaid).toBe(0);
    expect(schedule[1].remainingPrincipal).toBeCloseTo(100000, 10);
    expect(schedule[1].rateBreakdown).toBe('5.00%(31)');

    expect(schedule[2].interest).toBeCloseTo(721.9178082191781, 10);
    expect(schedule[2].principalPaid).toBeCloseTo(278.08219178082186, 10);
    expect(schedule[2].remainingPrincipal).toBeCloseTo(99721.91780821918, 10);
    expect(schedule[2].rateBreakdown).toBe('5.00%(29)');

    expect(schedule[3].date).toEqual(d(2024, 3, 1));
    expect(schedule[3].interest).toBe(0);
    expect(schedule[3].principalPaid).toBeCloseTo(500, 10);
    expect(schedule[3].remainingPrincipal).toBeCloseTo(99221.91780821918, 10);
    expect(schedule[3].rateBreakdown).toBe('');
  });

  it('splits a floating-rate period across Reference Rate changes', () => {
    const loan: Loan = {
      ...fixedLoan,
      rates: [{ startDate: d(2024, 1, 1), type: 'float', value: 1.5 }],
    };
    const payments: Payment[] = [{ id: 1, loanId: 1, date: d(2024, 3, 1), amount: 5000 }];
    const referenceRates: ReferenceRate[] = [
      { id: 1, date: d(2024, 1, 1), rate: 4.0 },
      { id: 2, date: d(2024, 2, 15), rate: 5.0 },
    ];

    const projection = buildLoanProjection(loan, payments, referenceRates, d(2024, 3, 2));
    const paymentEntry = projection.schedule[1];

    expect(paymentEntry.interest).toBeCloseTo(945.2054794520549, 10);
    expect(paymentEntry.principalPaid).toBeCloseTo(4054.794520547945, 10);
    expect(paymentEntry.remainingPrincipal).toBeCloseTo(95945.20547945205, 10);
    expect(paymentEntry.rateBreakdown).toBe('5.50%(45) + 6.50%(15)');
    expect(projection.summary.currentRateDisplay).toBe('MRR +1.5%');
  });

  it('splits a fixed-rate period across Rate Segment changes', () => {
    const loan: Loan = {
      ...fixedLoan,
      rates: [
        { startDate: d(2024, 1, 1), type: 'fixed', value: 5.0 },
        { startDate: d(2024, 2, 15), type: 'fixed', value: 4.5 },
      ],
    };
    const payments: Payment[] = [{ id: 1, loanId: 1, date: d(2024, 3, 1), amount: 5000 }];

    const projection = buildLoanProjection(loan, payments, [], d(2024, 3, 2));
    const paymentEntry = projection.schedule[1];

    expect(paymentEntry.interest).toBeCloseTo(801.3698630136986, 10);
    expect(paymentEntry.principalPaid).toBeCloseTo(4198.630136986301, 10);
    expect(paymentEntry.remainingPrincipal).toBeCloseTo(95801.3698630137, 10);
    expect(paymentEntry.rateBreakdown).toBe('5.00%(45) + 4.50%(15)');
    expect(projection.summary.currentRateDisplay).toBe('4.5% (Variable)');
  });

  it('skips pre-start payments, clamps remaining principal, and counts all payments', () => {
    const payments: Payment[] = [
      { id: 1, loanId: 1, date: d(2023, 12, 15), amount: 9999 },
      { id: 2, loanId: 1, date: d(2024, 2, 1), amount: 200000 },
    ];

    const projection = buildLoanProjection(fixedLoan, payments, [], d(2024, 2, 2));
    const { schedule, summary } = projection;

    expect(schedule).toHaveLength(2);
    expect(schedule[1].paymentId).toBe(2);
    expect(schedule[1].interest).toBeCloseTo(424.6575342465753, 10);
    expect(schedule[1].principalPaid).toBeCloseTo(199575.34246575343, 10);
    expect(schedule[1].remainingPrincipal).toBe(0);
    expect(summary.paymentCount).toBe(2);
    expect(projection.payoffPrediction).toBeNull();
  });

  it('displays the current fixed or floating rate as of the supplied date', () => {
    const floatLoan: Loan = {
      ...fixedLoan,
      rates: [{ startDate: d(2024, 1, 1), type: 'float', value: -1 }],
    };
    expect(buildLoanProjection(floatLoan, [], [], d(2024, 2, 1)).summary.currentRateDisplay).toBe('MRR -1%');

    const multiRateLoan: Loan = {
      ...fixedLoan,
      rates: [
        { startDate: d(2024, 1, 1), type: 'fixed', value: 5.0 },
        { startDate: d(2024, 6, 1), type: 'fixed', value: 4.5 },
      ],
    };
    expect(buildLoanProjection(multiRateLoan, [], [], d(2024, 2, 1)).summary.currentRateDisplay).toBe('5% (Variable)');
    expect(buildLoanProjection(multiRateLoan, [], [], d(2024, 7, 1)).summary.currentRateDisplay).toBe('4.5% (Variable)');
  });

  it('keeps projections isolated when loans share ids and dates', () => {
    const payments: Payment[] = [{ id: 1, loanId: 1, date: d(2024, 2, 1), amount: 5000 }];
    const highRateLoan: Loan = {
      ...fixedLoan,
      rates: [{ startDate: d(2024, 1, 1), type: 'fixed', value: 10.0 }],
    };

    const lowProjection = buildLoanProjection(fixedLoan, payments, [], d(2024, 2, 2));
    const highProjection = buildLoanProjection(highRateLoan, payments, [], d(2024, 2, 2));

    expect(lowProjection.schedule[1].interest).toBeCloseTo(424.6575342465753, 10);
    expect(highProjection.schedule[1].interest).toBeCloseTo(849.3150684931506, 10);
    expect(lowProjection.schedule[1].remainingPrincipal).toBeCloseTo(95424.65753424658, 10);
    expect(highProjection.schedule[1].remainingPrincipal).toBeCloseTo(95849.31506849315, 10);
  });

  it('throws explicit errors for invalid projection inputs', () => {
    expect(() => buildLoanProjection(
      undefined as unknown as Loan,
      [],
      [],
      d(2024, 1, 1)
    )).toThrow('Loan projection requires a loan');

    const noRatesLoan: Loan = { ...fixedLoan, rates: [] };
    expect(() => buildLoanProjection(noRatesLoan, [], [], d(2024, 1, 1)))
      .toThrow('Loan projection requires at least one rate segment');
  });

  describe('payoff prediction', () => {
    const threePayments: Payment[] = [
      { id: 1, loanId: 1, date: d(2024, 2, 1), amount: 5000 },
      { id: 2, loanId: 1, date: d(2024, 3, 1), amount: 5000 },
      { id: 3, loanId: 1, date: d(2024, 4, 1), amount: 5000 },
    ];

    it('predicts payoff for three payments with low confidence', () => {
      const projection = buildLoanProjection(fixedLoan, threePayments, [], d(2024, 4, 2));
      const balance = projection.schedule[projection.schedule.length - 1].remainingPrincipal;
      const prediction = projection.payoffPrediction;

      expect(balance).toBeCloseTo(86189.34672109445, 10);
      expect(prediction).not.toBeNull();
      expect(prediction!.averagePayment).toBe(5000);
      expect(prediction!.estimatedMonthsLeft).toBe(18);
      expect(prediction!.estimatedYearsLeft).toBe(1.5);
      expect(prediction!.totalEstimatedInterest).toBeCloseTo(3389.5029771129175, 10);
      expect(prediction!.confidence).toBe('low');
      expect(prediction!.estimatedPayoffDate.getFullYear()).toBe(2025);
      expect(prediction!.estimatedPayoffDate.getMonth()).toBe(8);
      expect(prediction!.estimatedPayoffDate.getDate()).toBe(24);
    });

    it('predicts payoff for twelve equal payments with high confidence', () => {
      const payments: Payment[] = Array.from({ length: 12 }, (_, i) => ({
        id: i + 1,
        loanId: 1,
        date: new Date(2024, i, 1),
        amount: 5000,
      }));

      const projection = buildLoanProjection(fixedLoan, payments, [], d(2025, 1, 2));
      const balance = projection.schedule[projection.schedule.length - 1].remainingPrincipal;
      const prediction = projection.payoffPrediction;

      expect(balance).toBeCloseTo(43288.521200021176, 10);
      expect(prediction).not.toBeNull();
      expect(prediction!.averagePayment).toBe(5000);
      expect(prediction!.estimatedMonthsLeft).toBe(9);
      expect(prediction!.estimatedYearsLeft).toBe(0.8);
      expect(prediction!.totalEstimatedInterest).toBeCloseTo(894.4397764984843, 10);
      expect(prediction!.confidence).toBe('high');
    });

    it('downgrades confidence when payment amounts vary', () => {
      const amounts = [1000, 1000, 1000, 1000, 1000, 1000, 1000, 1000, 1000, 1000, 1000, 5000];
      const payments: Payment[] = amounts.map((amount, i) => ({
        id: i + 1,
        loanId: 1,
        date: new Date(2024, i, 1),
        amount,
      }));

      const projection = buildLoanProjection(fixedLoan, payments, [], d(2025, 1, 2));
      const balance = projection.schedule[projection.schedule.length - 1].remainingPrincipal;
      const prediction = projection.payoffPrediction;

      expect(balance).toBeCloseTo(88406.47917553461, 10);
      expect(prediction).not.toBeNull();
      expect(prediction!.averagePayment).toBeCloseTo(1333.3333333333333, 10);
      expect(prediction!.estimatedMonthsLeft).toBe(79);
      expect(prediction!.estimatedYearsLeft).toBe(6.6);
      expect(prediction!.totalEstimatedInterest).toBeCloseTo(15300.911878906634, 10);
      expect(prediction!.confidence).toBe('medium');
    });

    it('returns null for fewer than three payments, non-positive balance, or non-covering payments', () => {
      expect(buildLoanProjection(fixedLoan, threePayments.slice(0, 2), [], d(2024, 4, 2)).payoffPrediction).toBeNull();

      const overpaidPayments: Payment[] = [
        { id: 1, loanId: 1, date: d(2024, 1, 1), amount: 200000 },
        { id: 2, loanId: 1, date: d(2024, 2, 1), amount: 5000 },
        { id: 3, loanId: 1, date: d(2024, 3, 1), amount: 5000 },
      ];
      expect(buildLoanProjection(fixedLoan, overpaidPayments, [], d(2024, 4, 2)).payoffPrediction).toBeNull();

      const tinyPayments: Payment[] = threePayments.map(payment => ({ ...payment, amount: 100 }));
      expect(buildLoanProjection(fixedLoan, tinyPayments, [], d(2024, 4, 2)).payoffPrediction).toBeNull();
    });

    it('calculates an extra-payment scenario without changing the baseline', () => {
      const projection = buildLoanProjection(fixedLoan, threePayments, [], d(2024, 4, 2));
      const baseline = projection.payoffPrediction!;

      const scenario = calculateExtraPaymentScenario({
        currentBalance: projection.summary.remainingPrincipal,
        baselineAveragePayment: baseline.averagePayment,
        extraPayment: 1000,
        annualRate: 5,
        averagePaymentIntervalDays: 30,
        asOfDate: d(2024, 4, 2),
        baseline
      });

      expect(scenario).not.toBeNull();
      expect(scenario!.monthlyPayment).toBe(6000);
      expect(scenario!.estimatedMonthsLeft).toBeLessThan(baseline.estimatedMonthsLeft);
      expect(scenario!.totalEstimatedInterest).toBeLessThan(baseline.totalEstimatedInterest);
      expect(baseline.averagePayment).toBe(5000);
    });
  });
});
