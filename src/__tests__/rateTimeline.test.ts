import { describe, expect, it } from 'vitest';
import { createRateTimeline } from '../domain/rateTimeline';
import type { Loan, ReferenceRate } from '../types';

const d = (year: number, month: number, day: number) => new Date(year, month - 1, day);

describe('Rate Timeline', () => {
  it('returns the effective fixed and floating rates at a date', () => {
    const fixedLoan: Loan = {
      id: 1,
      name: 'Fixed Loan',
      principal: 100000,
      startDate: d(2024, 1, 1),
      rates: [{ startDate: d(2024, 1, 1), type: 'fixed', value: 5 }]
    };
    const fixedTimeline = createRateTimeline(fixedLoan.rates, []);

    expect(fixedTimeline.effectiveRate(d(2024, 6, 1))).toBe(5);
    expect(fixedTimeline.displayAsOf(d(2024, 6, 1))).toBe('5%');

    const floatingLoan: Loan = {
      ...fixedLoan,
      rates: [{ startDate: d(2024, 1, 1), type: 'float', value: 1.5 }]
    };
    const referenceRates: ReferenceRate[] = [
      { id: 1, date: d(2024, 1, 1), rate: 4 },
      { id: 2, date: d(2024, 2, 15), rate: 5 }
    ];
    const floatingTimeline = createRateTimeline(floatingLoan.rates, referenceRates);

    expect(floatingTimeline.effectiveRate(d(2024, 2, 1))).toBe(5.5);
    expect(floatingTimeline.effectiveRate(d(2024, 3, 1))).toBe(6.5);
    expect(floatingTimeline.displayAsOf(d(2024, 3, 1))).toBe('MRR +1.5%');
  });

  it('uses zero for a missing Reference Rate and resolves the next change', () => {
    const timeline = createRateTimeline(
      [{ startDate: d(2024, 1, 1), type: 'float', value: 2 }],
      [{ id: 1, date: d(2024, 2, 15), rate: 5 }]
    );

    expect(timeline.effectiveRate(d(2024, 1, 15))).toBe(2);
    expect(timeline.nextChangeDate(d(2024, 1, 1), d(2024, 3, 1))).toEqual(d(2024, 2, 15));
  });

  it('lets later entries win when start dates are duplicated', () => {
    const timeline = createRateTimeline([
      { startDate: d(2024, 1, 1), type: 'fixed', value: 5 },
      { startDate: d(2024, 1, 1), type: 'fixed', value: 6 }
    ], []);

    expect(timeline.effectiveRate(d(2024, 1, 1))).toBe(6);
  });

  it('rejects invalid dates and rates', () => {
    expect(() => createRateTimeline([], [])).toThrow('at least one rate segment');
    expect(() => createRateTimeline([
      { startDate: new Date(Number.NaN), type: 'fixed', value: 5 }
    ], [])).toThrow('valid rate segment start date');
    expect(() => createRateTimeline([
      { startDate: d(2024, 1, 1), type: 'fixed', value: Number.NaN }
    ], [])).toThrow('finite rate segment value');
  });
});
