import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { DatePicker as MuiDatePicker } from '@mui/x-date-pickers/DatePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { format, isValid, parseISO } from 'date-fns';

interface DatePickerProps {
  value?: string; // ISO format (YYYY-MM-DD)
  onChange?: (isoDate: string) => void;
  label?: string;
  required?: boolean;
  disabled?: boolean;
  inputRef?: React.Ref<HTMLInputElement>;
  error?: boolean;
  helperText?: string;
}

const DatePicker = ({ value, onChange, label, required, disabled, inputRef, error, helperText }: DatePickerProps) => {
  const dateValue = value ? parseISO(value) : null;

  return (
    <LocalizationProvider dateAdapter={AdapterDateFns}>
      <MuiDatePicker
        value={dateValue}
        format="dd/MM/yyyy"
        onChange={(newDate) => {
          if (newDate && isValid(newDate)) {
            const isoDate = format(newDate, 'yyyy-MM-dd');
            onChange?.(isoDate);
          } else {
            onChange?.('');
          }
        }}
        slotProps={{
          textField: {
            inputRef,
            fullWidth: true,
            size: 'small',
            label,
            required,
            disabled,
            error,
            helperText,
            inputProps: { 'aria-label': label ?? 'Date' },
            sx: { minWidth: 140 }
          },
        }}
      />
    </LocalizationProvider>
  );
};

export { DatePicker };

