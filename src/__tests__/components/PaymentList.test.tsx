import { describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { PaymentList } from '../../components/PaymentList';
import type { PaymentLog } from '../../domain/loanProjection';
import { formatCurrency } from '../../utils';

const paymentLog = (date: Date, paymentId: number): PaymentLog => ({
  date,
  interest: 0,
  principalPaid: 100,
  remainingPrincipal: 1000 - paymentId * 100,
  amount: 100,
  isPayment: true,
  paymentId,
  rateBreakdown: '',
});

describe('PaymentList', () => {
  it('uses two decimal places for desktop and mobile monetary values', () => {
    const log: PaymentLog = {
      date: new Date(2024, 0, 1),
      interest: 12669.829,
      principalPaid: 12330.171,
      remainingPrincipal: 2454063.199,
      amount: 100,
      isPayment: true,
      paymentId: 1,
      rateBreakdown: ''
    };

    render(
      <PaymentList
        logs={[log]}
        installmentPeriodStartDate={new Date(2024, 0, 1)}
      />
    );

    expect(screen.getAllByText(formatCurrency(log.remainingPrincipal)).length).toBeGreaterThan(0);
    expect(screen.getAllByText(formatCurrency(log.interest)).length).toBeGreaterThan(0);
    expect(screen.getAllByText(formatCurrency(log.principalPaid)).length).toBeGreaterThan(0);
  });

  it('shows an empty state until the first payment is recorded', () => {
    const { rerender } = render(
      <PaymentList
        logs={[]}
        installmentPeriodStartDate={new Date(2024, 0, 1)}
      />
    );

    expect(
      screen.getByText('No payments recorded yet. Record the first payment using Add Payment.')
    ).toBeInTheDocument();

    rerender(
      <PaymentList
        logs={[paymentLog(new Date(2024, 0, 1), 1)]}
        installmentPeriodStartDate={new Date(2024, 0, 1)}
      />
    );

    expect(
      screen.queryByText('No payments recorded yet. Record the first payment using Add Payment.')
    ).not.toBeInTheDocument();
  });

  it('renders payments as labeled mobile cards', () => {
    render(
      <PaymentList
        logs={[paymentLog(new Date(2024, 0, 1), 1)]}
        installmentPeriodStartDate={new Date(2024, 0, 1)}
      />
    );

    const paymentList = screen.getByRole('list', { name: 'Mobile payment history' });
    expect(within(paymentList).getAllByRole('listitem')).toHaveLength(1);
    expect(within(paymentList).getByText('01/01/2024')).toBeInTheDocument();
    expect(within(paymentList).getByText('Payment')).toBeInTheDocument();
    expect(within(paymentList).getByText('Remaining balance')).toBeInTheDocument();
  });

  it('numbers installments oldest-to-newest while showing newest payments first', () => {
    render(
      <PaymentList
        logs={[
          paymentLog(new Date(2024, 0, 1), 1),
          paymentLog(new Date(2024, 1, 1), 2),
        ]}
        installmentPeriodStartDate={new Date(2024, 0, 1)}
      />
    );

    expect(screen.getByRole('columnheader', { name: 'No.' })).toBeInTheDocument();

    const rows = screen.getAllByRole('row').slice(1);
    expect(rows.map((row) => within(row).getAllByRole('cell')[0].textContent)).toEqual([
      '2',
      '1',
    ]);
    expect(within(rows[0]).getByText('01/02/2024')).toBeInTheDocument();
    expect(within(rows[1]).getByText('01/01/2024')).toBeInTheDocument();
  });

  it('numbers periods from the configured first period start date', () => {
    render(
      <PaymentList
        logs={[
          paymentLog(new Date(2023, 0, 20), 1),
          paymentLog(new Date(2023, 1, 14), 2),
          paymentLog(new Date(2023, 1, 15), 3),
        ]}
        installmentPeriodStartDate={new Date(2023, 0, 15)}
      />
    );

    const rows = screen.getAllByRole('row').slice(1);
    expect(rows.map((row) => within(row).getAllByRole('cell')[0].textContent)).toEqual([
      '2',
      '1',
      '1',
    ]);
  });
});
