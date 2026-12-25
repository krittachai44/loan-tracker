import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { LoanSummary } from '../../components/LoanSummary';
import type { Loan } from '../../types';
import type { LoanProjection } from '../../domain/loanProjection';

describe('LoanSummary extra-payment scenario', () => {
  it('updates and clears a transient extra-payment scenario', async () => {
    const loan: Loan = {
      id: 1,
      name: 'Home Loan',
      principal: 100000,
      startDate: new Date(2024, 0, 1),
      rates: [{ startDate: new Date(2024, 0, 1), type: 'fixed', value: 5 }],
    };
    const projection = {
      schedule: [],
      paymentLogs: [],
      summary: {
        remainingPrincipal: 86189.34672109445,
        totalPaid: 15000,
        totalInterest: 1810.65327890555,
        interestPercentage: 12.07,
        currentRateDisplay: '5%',
        paymentCount: 3,
        currentAnnualRate: 5,
      },
      payoffPrediction: {
        averagePayment: 5000,
        averagePaymentIntervalDays: 30,
        estimatedMonthsLeft: 18,
        estimatedYearsLeft: 1.5,
        estimatedPayoffDate: new Date(2025, 8, 24),
        totalEstimatedInterest: 3389.5029771129175,
        confidence: 'low' as const,
      },
    } as LoanProjection;

    const user = userEvent.setup();
    render(<LoanSummary loan={loan} projection={projection} />);

    const scenarioToggle = screen.getByRole('button', { name: /Extra-payment scenario/i });
    expect(scenarioToggle).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('textbox', { name: 'Extra recurring payment' })).not.toBeInTheDocument();
    await user.click(scenarioToggle);

    const input = screen.getByRole('textbox', { name: 'Extra recurring payment' });
    await user.type(input, '1000');

    expect(screen.getByText('Scenario payoff')).toBeInTheDocument();
    expect(screen.getByText(/Interest estimate/i)).toBeInTheDocument();

    await user.clear(input);
    expect(screen.queryByText('Scenario payoff')).not.toBeInTheDocument();
  });
});
