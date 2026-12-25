import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { format } from 'date-fns';
import { LoanDetailsManager } from '../../components/LoanDetailsManager';
import { LoanSetup } from '../../components/LoanSetup';
import type { Loan } from '../../types';

const mocks = vi.hoisted(() => ({
  createLoan: vi.fn(),
  updateLoan: vi.fn(),
}));

async function chooseDate(user: ReturnType<typeof userEvent.setup>, date: Date, fieldIndex: number) {
  const dateInput = screen.getAllByPlaceholderText('DD/MM/YYYY')[fieldIndex];
  await user.click(dateInput);
  const dayCell = screen.getByRole('gridcell', { name: String(date.getDate()) });
  await user.click(dayCell);
  await user.click(screen.getByRole('button', { name: 'OK' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
}

vi.mock('../../services', () => ({
  loanRepository: {
    create: mocks.createLoan,
    update: mocks.updateLoan,
  },
}));

describe('installment period start date', () => {
  it('saves the chosen first period start date when creating a loan', async () => {
    const user = userEvent.setup();
    const onComplete = vi.fn();
    render(<LoanSetup onComplete={onComplete} />);

    const amountInputs = screen.getAllByPlaceholderText('0.00');
    await user.type(amountInputs[0], '100000');
    await user.type(amountInputs[1], '5');

    expect(screen.getByLabelText('First installment period starts')).toBeInTheDocument();
    const firstPeriodField = screen.getAllByPlaceholderText('DD/MM/YYYY')[1] as HTMLInputElement;
    const [day, month, year] = firstPeriodField.value.split('/').map(Number);
    const chosenDate = new Date(year, month - 1, day === 10 ? 11 : 10);
    await chooseDate(user, chosenDate, 1);
    await user.click(screen.getByRole('button', { name: 'Create Loan Tracker' }));

    await waitFor(() => {
      expect(mocks.createLoan).toHaveBeenCalledWith(expect.objectContaining({
        installmentPeriodStartDate: expect.any(Date),
      }));
    });
    const savedLoan = mocks.createLoan.mock.calls[0][0];
    expect(format(savedLoan.installmentPeriodStartDate, 'yyyy-MM-dd'))
      .toBe(format(chosenDate, 'yyyy-MM-dd'));
    expect(onComplete).toHaveBeenCalled();
  });

  it('allows editing the first period start date for an existing loan', async () => {
    const user = userEvent.setup();
    const loan: Loan = {
      id: 1,
      name: 'Home Loan',
      principal: 100000,
      startDate: new Date('2023-01-15'),
      rates: [{ startDate: new Date('2023-01-15'), type: 'fixed', value: 5 }],
    };

    render(<LoanDetailsManager loan={loan} />);
    await user.click(screen.getByRole('button', { name: 'Edit' }));

    expect(screen.getByLabelText('First installment period starts')).toHaveValue('15/01/2023');
    const chosenDate = new Date(2023, 0, 10);
    await chooseDate(user, chosenDate, 1);
    await user.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => {
      expect(mocks.updateLoan).toHaveBeenCalledWith(1, expect.objectContaining({
        installmentPeriodStartDate: expect.any(Date),
      }));
    });
    const savedFields = mocks.updateLoan.mock.calls[0][1];
    expect(format(savedFields.installmentPeriodStartDate, 'yyyy-MM-dd'))
      .toBe(format(chosenDate, 'yyyy-MM-dd'));
  });
});
