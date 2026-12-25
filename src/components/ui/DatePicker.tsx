import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { DatePicker as MuiDatePicker } from '@mui/x-date-pickers/DatePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { format, parseISO } from 'date-fns';

interface DatePickerProps {
  value?: string; // ISO format (YYYY-MM-DD)
  onChange?: (isoDate: string) => void;
  label?: string;
  required?: boolean;
  disabled?: boolean;
}

const DatePicker = ({ value, onChange, label, required, disabled }: DatePickerProps) => {
  const dateValue = value ? parseISO(value) : null;

  return (
    <LocalizationProvider dateAdapter={AdapterDateFns}>
      <MuiDatePicker
        value={dateValue}
        format="dd/MM/yyyy"
        onChange={(newDate) => {
          if (newDate) {
            const isoDate = format(newDate, 'yyyy-MM-dd');
            onChange?.(isoDate);
          }
        }}
        slotProps={{
          textField: {
            fullWidth: true,
            size: 'small',
            label,
            required,
            disabled,
            inputProps: label ? { 'aria-label': label } : undefined,
            sx: { minWidth: 140 }
          },
        }}
      />
    </LocalizationProvider>
  );
};

export { DatePicker };

