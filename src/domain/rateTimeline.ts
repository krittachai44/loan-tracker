import { startOfDay } from 'date-fns';
import type { Loan, ReferenceRate } from '../types';

type NormalizedRateSegment = Loan['rates'][number] & { startDate: Date };
type NormalizedReferenceRate = ReferenceRate & { date: Date };

export interface RateTimeline {
  effectiveRate(date: Date): number;
  nextChangeDate(periodStart: Date, periodEnd: Date): Date;
  displayAsOf(date: Date): string;
}

function assertValidDate(date: Date, label: string): void {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
    throw new Error(`Rate Timeline requires a valid ${label}`);
  }
}

function normalizeRateSegments(rates: Loan['rates']): NormalizedRateSegment[] {
  if (rates.length === 0) {
    throw new Error('Rate Timeline requires at least one rate segment');
  }

  return rates
    .map(rate => {
      assertValidDate(rate.startDate, 'rate segment start date');
      if (!Number.isFinite(rate.value)) {
        throw new Error('Rate Timeline requires a finite rate segment value');
      }
      return { ...rate, startDate: startOfDay(rate.startDate) };
    })
    .toSorted((a, b) => a.startDate.getTime() - b.startDate.getTime());
}

function normalizeReferenceRates(rates: ReferenceRate[]): NormalizedReferenceRate[] {
  return rates
    .map(rate => {
      assertValidDate(rate.date, 'reference rate date');
      if (!Number.isFinite(rate.rate)) {
        throw new Error('Rate Timeline requires a finite reference rate');
      }
      return { ...rate, date: startOfDay(rate.date) };
    })
    .toSorted((a, b) => a.date.getTime() - b.date.getTime());
}

export function createRateTimeline(
  rates: Loan['rates'],
  referenceRates: ReferenceRate[]
): RateTimeline {
  const normalizedRates = normalizeRateSegments(rates);
  const normalizedReferenceRates = normalizeReferenceRates(referenceRates);

  function activeRate(date: Date): NormalizedRateSegment {
    assertValidDate(date, 'date');
    const normalizedDate = startOfDay(date);
    const active = normalizedRates.toReversed().find(rate => rate.startDate <= normalizedDate);
    return active ?? normalizedRates[0];
  }

  function effectiveRate(date: Date): number {
    const rate = activeRate(date);
    if (rate.type === 'fixed') {
      return rate.value;
    }

    const normalizedDate = startOfDay(date);
    const activeReferenceRate = normalizedReferenceRates
      .toReversed()
      .find(referenceRate => referenceRate.date <= normalizedDate);
    return (activeReferenceRate?.rate ?? 0) + rate.value;
  }

  function nextChangeDate(periodStart: Date, periodEnd: Date): Date {
    assertValidDate(periodStart, 'period start date');
    assertValidDate(periodEnd, 'period end date');

    const start = startOfDay(periodStart);
    const end = startOfDay(periodEnd);
    const active = activeRate(start);

    const nextRateChange = normalizedRates.find(rate => rate.startDate > start);
    let nextChange = nextRateChange?.startDate ?? end;

    if (active.type === 'float') {
      const nextReferenceRateChange = normalizedReferenceRates.find(rate => rate.date > start);
      if (nextReferenceRateChange && nextReferenceRateChange.date < nextChange) {
        nextChange = nextReferenceRateChange.date;
      }
    }

    if (nextChange > end || nextChange <= start) {
      return end;
    }

    return nextChange;
  }

  function displayAsOf(date: Date): string {
    const rate = activeRate(date);
    const baseText = rate.type === 'fixed'
      ? `${rate.value}%`
      : `MRR ${rate.value >= 0 ? '+' : ''}${rate.value}%`;

    return normalizedRates.length > 1 ? `${baseText} (Variable)` : baseText;
  }

  return { effectiveRate, nextChangeDate, displayAsOf };
}
