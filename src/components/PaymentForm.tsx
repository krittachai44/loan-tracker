import { useEffect, useRef, useState } from 'react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Alert from '@mui/material/Alert';
import { paymentRepository } from '../services';
import { Button } from './ui/Button';
import { AmountInput, Input } from './ui/Input';
import { DatePicker } from './ui/DatePicker';
import { Card, CardContent, CardHeader, CardTitle } from './ui/Card';
import { useNumberInput, useDateInput } from '../hooks';
import { VALIDATION } from '../constants';
import type { Payment } from '../types';

interface PaymentFormProps {
  loanId: number;
  initialPayment?: Payment;
  onComplete?: () => void;
  onCancel?: () => void;
}

export const PaymentForm = ({ loanId, initialPayment, onComplete, onCancel }: PaymentFormProps) => {
  const isEditing = Boolean(initialPayment);
  const amount = useNumberInput({
    min: VALIDATION.MIN_PAYMENT,
    initialValue: initialPayment?.amount || ''
  });
  const date = useDateInput(initialPayment?.date);
  const [note, setNote] = useState(initialPayment?.note || '');
  const [showValidationErrors, setShowValidationErrors] = useState(false);
  const amountInputRef = useRef<HTMLInputElement>(null);
  const dateInputRef = useRef<HTMLInputElement>(null);

  const amountError = !amount.value
    ? 'Amount is required'
    : !amount.isValid
      ? amount.error ?? 'Enter a valid amount'
      : amount.numericValue <= 0
        ? 'Amount must be greater than zero'
        : undefined;
  const dateError = date.isoDate ? undefined : 'Date is required';

  // Retrieve stable functions for effect dependencies
  const { setNumericValue: setAmountValue, reset: resetAmount } = amount;
  const { setDateValue: setAmountDate, reset: resetDate } = date;

  // Reset form when initialPayment changes
  useEffect(() => {
    if (initialPayment) {
      setAmountValue(initialPayment.amount);
      setAmountDate(initialPayment.date);
      setNote(initialPayment.note || '');
    } else {
      resetAmount();
      resetDate();
      setNote('');
    }
  }, [initialPayment, setAmountValue, setAmountDate, resetAmount, resetDate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (amountError || dateError) {
      setShowValidationErrors(true);
      if (amountError) {
        amountInputRef.current?.focus();
      } else {
        dateInputRef.current?.focus();
      }
      return;
    }

    setShowValidationErrors(false);

    try {
      const payload = {
        loanId,
        amount: amount.numericValue,
        date: date.dateValue,
        note
      };

      if (initialPayment?.id) {
        await paymentRepository.update(initialPayment.id, payload);
      } else {
        await paymentRepository.create(payload);
        amount.reset();
        setNote('');
      }
    } catch (error) {
      console.error('Failed to save payment:', error);
      // Error will be handled by ErrorBoundary
      throw error;
    }

    onComplete?.();
  };

  const form = (
    <Box
      component="form"
      noValidate
      onSubmit={handleSubmit}
      sx={{
        display: 'flex',
        flexDirection: 'column',
        gap: isEditing ? 2.5 : 2,
        ...(isEditing
          ? {
              '& .MuiTypography-caption': {
                color: 'text.primary',
                fontSize: '0.8125rem',
                fontWeight: 600,
                mb: 0.75
              }
            }
          : {})
      }}
    >
      {((showValidationErrors && amountError) || (amount.error && amount.value)) && (
        <Alert id="payment-amount-error" severity="error">
          {amountError ?? amount.error}
        </Alert>
      )}
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: isEditing
            ? { xs: '1fr', sm: '1fr 1fr' }
            : { xs: '1fr', md: '1fr 1fr' },
          gap: 2
        }}
      >
        <AmountInput
          inputRef={amountInputRef}
          label="Amount"
          value={amount.value}
          onChange={amount.setValue}
          required
          size="small"
          fullWidth={isEditing}
          error={(showValidationErrors && !!amountError) || (!amount.isValid && !!amount.value)}
          inputProps={{
            'aria-label': 'Amount',
            'aria-describedby': (showValidationErrors && amountError) || (amount.error && amount.value)
              ? 'payment-amount-error'
              : undefined
          }}
        />
        <Box>
          <Typography variant="caption" component="label" display="block" gutterBottom>
            Date
          </Typography>
          <DatePicker
            value={date.isoDate}
            onChange={date.setIsoDate}
            required
            inputRef={dateInputRef}
            error={showValidationErrors && !!dateError}
            helperText={showValidationErrors ? dateError : undefined}
          />
        </Box>
      </Box>
      <Box>
        <Typography variant="caption" component="label" display="block" gutterBottom>
          Note (Optional)
        </Typography>
        <Input
          type="text"
          placeholder="e.g. Monthly installment"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          size="small"
          fullWidth={isEditing}
        />
      </Box>
      <Box
        sx={{
          display: 'flex',
          justifyContent: isEditing ? 'flex-end' : 'stretch',
          gap: 1.5,
          pt: isEditing ? 2 : 0,
          borderTop: isEditing ? '1px solid' : 'none',
          borderColor: 'divider'
        }}
      >
        {isEditing && onCancel && (
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
        )}
        <Button type="submit" fullWidth={!isEditing}>
          {isEditing ? 'Save changes' : 'Record Payment'}
        </Button>
      </Box>
    </Box>
  );

  if (isEditing) {
    return form;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Add Payment</CardTitle>
      </CardHeader>
      <CardContent>{form}</CardContent>
    </Card>
  );
};

