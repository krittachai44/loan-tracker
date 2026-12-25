/**
 * Format a number string with thousands separators (commas)
 * Removes non-numeric characters except decimal point, then formats
 */
export function formatNumberInput(value: string): string {
  // Early return for empty string
  if (!value) return '';

  // Remove any non-numeric characters except decimal point
  const cleaned = value.replace(/[^0-9.]/g, '');

  // Ensure only one decimal point
  const parts = cleaned.split('.');
  const withSingleDecimal = parts.length > 2 ? `${parts[0]}.${parts.slice(1).join('')}` : cleaned;

  // Split by decimal point
  const [integerPart, decimalPart] = withSingleDecimal.split('.');

  // Add commas to integer part
  const formattedInteger = integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');

  // Reconstruct with decimal part if present
  return decimalPart !== undefined ? `${formattedInteger}.${decimalPart}` : formattedInteger;
}

/**
 * Remove formatting (commas) from an input string before parsing
 */
export function parseFormattedNumber(value: string): string {
  return value.replace(/,/g, '');
}

export function formatCurrency(value: number): string {
  return value.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

export {
  formatDateForDisplay,
  parseDateFromInput,
  formatDateInput,
  toISODate,
  isValidDate,
  ensureValidDate
} from './utils/date';
