import { differenceInCalendarDays, startOfDay } from 'date-fns';
import type { Loan, Payment, ReferenceRate } from '../types';
import { DAYS_IN_YEAR, INTEREST_CALCULATION, PREDICTION } from '../constants';

export interface PaymentLog {
  date: Date;
  interest: number;
  principalPaid: number;
  remainingPrincipal: number;
  amount: number;
  note?: string;
  isPayment: boolean;
  paymentId?: number;
  rateBreakdown: string;
}

export interface PayoffPrediction {
  averagePayment: number;
  estimatedMonthsLeft: number;
  estimatedYearsLeft: number;
  estimatedPayoffDate: Date;
  totalEstimatedInterest: number;
  confidence: 'high' | 'medium' | 'low';
}

export interface LoanProjectionSummary {
  remainingPrincipal: number;
  totalPaid: number;
  totalInterest: number;
  interestPercentage: number;
  currentRateDisplay: string;
  paymentCount: number;
}

export interface LoanProjection {
  schedule: PaymentLog[];
  summary: LoanProjectionSummary;
  payoffPrediction: PayoffPrediction | null;
}

type NormalizedRate = Loan['rates'][number] & { startDate: Date };
type NormalizedReferenceRate = ReferenceRate & { date: Date };

interface PaymentAllocation {
  interestPaid: number;
  principalPaid: number;
  unpaidInterest: number;
}

function normalizeRates(rates: Loan['rates']): NormalizedRate[] {
  return rates
    .map(rate => ({
      ...rate,
      startDate: startOfDay(rate.startDate)
    }))
    .toSorted((a, b) => a.startDate.getTime() - b.startDate.getTime());
}

function normalizeReferenceRates(rates: ReferenceRate[]): NormalizedReferenceRate[] {
  return rates
    .map(rate => ({
      ...rate,
      date: startOfDay(rate.date)
    }))
    .toSorted((a, b) => a.date.getTime() - b.date.getTime());
}

function findActiveRate(date: Date, sortedRates: NormalizedRate[]): NormalizedRate {
  const activeRate = sortedRates.toReversed().find(rate => rate.startDate <= date);
  return activeRate ?? sortedRates[0];
}

function calculateEffectiveRate(
  date: Date,
  sortedRates: NormalizedRate[],
  sortedReferenceRates: NormalizedReferenceRate[]
): number {
  const activeRate = findActiveRate(date, sortedRates);

  if (activeRate.type === 'fixed') {
    return activeRate.value;
  }

  const activeReferenceRate = sortedReferenceRates.toReversed().find(rate => rate.date <= date);
  return (activeReferenceRate ? activeReferenceRate.rate : 0) + activeRate.value;
}

function findNextRateChangeDate(
  periodStart: Date,
  payDate: Date,
  sortedRates: NormalizedRate[],
  sortedReferenceRates: NormalizedReferenceRate[],
  isFloatRate: boolean
): Date {
  const nextRateChange = sortedRates.find(rate => rate.startDate > periodStart);
  let nextChangeDate = nextRateChange ? nextRateChange.startDate : payDate;

  if (isFloatRate) {
    const nextReferenceRateChange = sortedReferenceRates.find(rate => rate.date > periodStart);
    if (nextReferenceRateChange && nextReferenceRateChange.date < nextChangeDate) {
      nextChangeDate = nextReferenceRateChange.date;
    }
  }

  if (nextChangeDate > payDate) {
    nextChangeDate = payDate;
  }

  if (nextChangeDate <= periodStart) {
    nextChangeDate = payDate;
  }

  return nextChangeDate;
}

function calculatePeriodInterest(
  startDate: Date,
  endDate: Date,
  principal: number,
  sortedRates: NormalizedRate[],
  sortedReferenceRates: NormalizedReferenceRate[]
): { totalInterest: number; rateBreakdown: string } {
  let periodStart = startDate;
  let totalInterest = 0;
  const breakdownParts: string[] = [];
  const daysPerYear = INTEREST_CALCULATION.DAYS_PER_YEAR;

  while (periodStart < endDate) {
    const annualRate = calculateEffectiveRate(periodStart, sortedRates, sortedReferenceRates);
    const activeRate = findActiveRate(periodStart, sortedRates);
    const nextChangeDate = findNextRateChangeDate(
      periodStart,
      endDate,
      sortedRates,
      sortedReferenceRates,
      activeRate.type === 'float'
    );
    const daysInSegment = differenceInCalendarDays(nextChangeDate, periodStart);

    if (daysInSegment > 0) {
      totalInterest += (principal * (annualRate / 100) * daysInSegment) / daysPerYear;
      breakdownParts.push(`${annualRate.toFixed(2)}%(${daysInSegment})`);
    }

    periodStart = nextChangeDate;
  }

  return {
    totalInterest,
    rateBreakdown: breakdownParts.join(' + ')
  };
}

function allocatePayment(
  paymentAmount: number,
  periodInterest: number,
  unpaidInterest: number
): PaymentAllocation {
  const totalInterestDue = unpaidInterest + periodInterest;

  if (paymentAmount >= totalInterestDue) {
    return {
      interestPaid: totalInterestDue,
      principalPaid: paymentAmount - totalInterestDue,
      unpaidInterest: 0
    };
  }

  return {
    interestPaid: paymentAmount,
    principalPaid: 0,
    unpaidInterest: totalInterestDue - paymentAmount
  };
}

function buildSchedule(
  loan: Loan,
  payments: Payment[],
  referenceRates: ReferenceRate[]
): PaymentLog[] {
  const sortedPayments = payments.toSorted((a, b) => a.date.getTime() - b.date.getTime());
  const sortedRates = normalizeRates(loan.rates);
  const sortedReferenceRates = normalizeReferenceRates(referenceRates);

  let currentPrincipal = loan.principal;
  let lastDate = startOfDay(loan.startDate);
  let unpaidInterest = 0;
  const logs: PaymentLog[] = [];

  logs.push({
    date: lastDate,
    interest: 0,
    principalPaid: 0,
    remainingPrincipal: currentPrincipal,
    amount: 0,
    note: 'Start of Loan',
    isPayment: false,
    rateBreakdown: ''
  });

  for (const payment of sortedPayments) {
    const payDate = startOfDay(payment.date);

    if (payDate < lastDate) continue;

    const { totalInterest, rateBreakdown } = calculatePeriodInterest(
      lastDate,
      payDate,
      currentPrincipal,
      sortedRates,
      sortedReferenceRates
    );
    const allocation = allocatePayment(payment.amount, totalInterest, unpaidInterest);

    currentPrincipal = Math.max(0, currentPrincipal - allocation.principalPaid);
    unpaidInterest = allocation.unpaidInterest;

    logs.push({
      date: payDate,
      interest: allocation.interestPaid,
      principalPaid: allocation.principalPaid,
      remainingPrincipal: currentPrincipal,
      amount: payment.amount,
      note: payment.note,
      isPayment: true,
      paymentId: payment.id,
      rateBreakdown
    });

    lastDate = payDate;
  }

  return logs;
}

function getCurrentRateDisplay(loan: Loan, asOfDate: Date): string {
  const sortedRates = loan.rates.toSorted((a, b) => a.startDate.getTime() - b.startDate.getTime());
  const currentRate = sortedRates.reduce(
    (previous, current) => (current.startDate <= asOfDate ? current : previous),
    sortedRates[0]
  );
  const baseText = currentRate.type === 'fixed'
    ? `${currentRate.value}%`
    : `MRR ${currentRate.value >= 0 ? '+' : ''}${currentRate.value}%`;

  return loan.rates.length > 1 ? `${baseText} (Variable)` : baseText;
}

function buildSummary(
  loan: Loan,
  payments: Payment[],
  schedule: PaymentLog[],
  asOfDate: Date
): LoanProjectionSummary {
  const currentStatus = schedule[schedule.length - 1];
  const totalInterest = schedule.reduce((sum, item) => sum + item.interest, 0);
  const totalPaid = schedule.reduce((sum, item) => sum + item.amount, 0);
  const interestPercentage = totalPaid > 0 ? (totalInterest / totalPaid) * 100 : 0;

  return {
    remainingPrincipal: currentStatus.remainingPrincipal,
    totalPaid,
    totalInterest,
    interestPercentage,
    currentRateDisplay: getCurrentRateDisplay(loan, asOfDate),
    paymentCount: payments.length
  };
}

function calculatePayoffPrediction(
  loan: Loan,
  payments: Payment[],
  currentBalance: number,
  referenceRates: ReferenceRate[],
  asOfDate: Date
): PayoffPrediction | null {
  if (payments.length < PREDICTION.MIN_CONFIDENCE_PAYMENTS || currentBalance <= 0) {
    return null;
  }

  const recentPayments = [...payments]
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, Math.min(PREDICTION.HIGH_CONFIDENCE_PAYMENTS, payments.length));

  const totalPaid = recentPayments.reduce((sum, payment) => sum + payment.amount, 0);
  const averagePayment = totalPaid / recentPayments.length;

  const paymentDates = recentPayments
    .map(payment => new Date(payment.date))
    .sort((a, b) => a.getTime() - b.getTime());

  let totalDaysBetween = 0;
  for (let i = 1; i < paymentDates.length; i++) {
    totalDaysBetween += differenceInCalendarDays(paymentDates[i], paymentDates[i - 1]);
  }
  const avgDaysBetweenPayments = paymentDates.length > 1
    ? totalDaysBetween / (paymentDates.length - 1)
    : 30;

  const sortedRates = normalizeRates(loan.rates);
  const sortedReferenceRates = normalizeReferenceRates(referenceRates);
  const currentRate = calculateEffectiveRate(asOfDate, sortedRates, sortedReferenceRates);
  const dailyRate = currentRate / DAYS_IN_YEAR / 100;

  let balance = currentBalance;
  let projectedDate = new Date(asOfDate);
  let monthsCount = 0;
  let totalEstimatedInterest = 0;

  while (balance > 0.01 && monthsCount < PREDICTION.MAX_ITERATIONS) {
    const periodInterest = balance * dailyRate * avgDaysBetweenPayments;
    const principalPayment = Math.min(averagePayment - periodInterest, balance);

    if (principalPayment <= 0) {
      return null;
    }

    balance -= principalPayment;
    totalEstimatedInterest += periodInterest;
    projectedDate = new Date(projectedDate.getTime() + avgDaysBetweenPayments * 24 * 60 * 60 * 1000);
    monthsCount += avgDaysBetweenPayments / 30;
  }

  const paymentCount = recentPayments.length;
  let confidence: PayoffPrediction['confidence'] = 'low';
  if (paymentCount >= PREDICTION.HIGH_CONFIDENCE_PAYMENTS) confidence = 'high';
  else if (paymentCount >= PREDICTION.MEDIUM_CONFIDENCE_PAYMENTS) confidence = 'medium';

  const variance = recentPayments.reduce(
    (sum, payment) => sum + Math.pow(payment.amount - averagePayment, 2),
    0
  ) / paymentCount;
  const stdDev = Math.sqrt(variance);
  const coefficientOfVariation = stdDev / averagePayment;

  if (coefficientOfVariation > PREDICTION.HIGH_VARIATION_THRESHOLD) {
    confidence = confidence === 'high' ? 'medium' : 'low';
  }

  return {
    averagePayment,
    estimatedMonthsLeft: Math.round(monthsCount),
    estimatedYearsLeft: parseFloat((monthsCount / 12).toFixed(1)),
    estimatedPayoffDate: projectedDate,
    totalEstimatedInterest,
    confidence
  };
}

export function buildLoanProjection(
  loan: Loan,
  payments: Payment[],
  referenceRates: ReferenceRate[],
  asOfDate: Date
): LoanProjection {
  if (!loan) {
    throw new Error('Loan projection requires a loan');
  }

  if (!loan.rates || loan.rates.length === 0) {
    throw new Error('Loan projection requires at least one rate segment');
  }

  const schedule = buildSchedule(loan, payments, referenceRates);
  const summary = buildSummary(loan, payments, schedule, asOfDate);
  const payoffPrediction = calculatePayoffPrediction(
    loan,
    payments,
    summary.remainingPrincipal,
    referenceRates,
    asOfDate
  );

  return {
    schedule,
    summary,
    payoffPrediction
  };
}
