import type { Ref } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PaymentForm } from '../../components/PaymentForm';

const { createPayment, updatePayment } = vi.hoisted(() => ({
  createPayment: vi.fn(async () => undefined),
  updatePayment: vi.fn(async () => undefined),
}));

vi.mock('../../services', () => ({
  paymentRepository: {
    create: createPayment,
    update: updatePayment,
  },
}));

vi.mock('../../components/ui/DatePicker', () => ({
  DatePicker: ({
    value,
    onChange,
    inputRef,
    error,
    helperText,
  }: {
    value?: string;
    onChange?: (value: string) => void;
    inputRef?: Ref<HTMLInputElement>;
    error?: boolean;
    helperText?: string;
  }) => (
    <div>
      <input
        aria-label="Date"
        ref={inputRef}
        value={value ?? ''}
        onChange={(event) => onChange?.(event.target.value)}
      />
      {error && helperText && <span>{helperText}</span>}
    </div>
  ),
}));

describe('PaymentForm validation', () => {
  beforeEach(() => {
    createPayment.mockClear();
    updatePayment.mockClear();
  });

  it('shows a required amount error and focuses the amount field', async () => {
    const user = userEvent.setup();
    render(<PaymentForm loanId={1} />);

    const amountInput = screen.getByRole('textbox', { name: 'Amount' });
    await user.click(screen.getByRole('button', { name: 'Record Payment' }));

    expect(screen.getByText('Amount is required')).toBeInTheDocument();
    expect(document.activeElement).toBe(amountInput);
    expect(createPayment).not.toHaveBeenCalled();
  });

  it('shows the non-positive amount error and focuses the amount field', async () => {
    const user = userEvent.setup();
    render(<PaymentForm loanId={1} />);

    await user.type(screen.getByRole('textbox', { name: 'Amount' }), '0');
    await user.click(screen.getByRole('button', { name: 'Record Payment' }));

    expect(screen.getByText('Amount must be greater than zero')).toBeInTheDocument();
    expect(document.activeElement).toBe(screen.getByRole('textbox', { name: 'Amount' }));
    expect(createPayment).not.toHaveBeenCalled();
  });

  it('shows a required date error and focuses the date field', async () => {
    const user = userEvent.setup();
    render(<PaymentForm loanId={1} />);

    await user.type(screen.getByRole('textbox', { name: 'Amount' }), '100');
    const dateInput = screen.getByRole('textbox', { name: 'Date' });
    await user.clear(dateInput);
    await user.click(screen.getByRole('button', { name: 'Record Payment' }));

    expect(screen.getByText('Date is required')).toBeInTheDocument();
    expect(document.activeElement).toBe(dateInput);
    expect(createPayment).not.toHaveBeenCalled();
  });

  it('records a payment when the amount and date are valid', async () => {
    const user = userEvent.setup();
    const onComplete = vi.fn();
    render(<PaymentForm loanId={1} onComplete={onComplete} />);

    await user.type(screen.getByRole('textbox', { name: 'Amount' }), '100');
    await user.click(screen.getByRole('button', { name: 'Record Payment' }));

    await waitFor(() => expect(onComplete).toHaveBeenCalledOnce());
    expect(createPayment).toHaveBeenCalledWith(expect.objectContaining({
      loanId: 1,
      amount: 100,
      note: '',
    }));
  });
});
