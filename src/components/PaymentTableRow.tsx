import * as React from 'react';
import TableCell from '@mui/material/TableCell';
import TableRow from '@mui/material/TableRow';
import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';
import { format } from 'date-fns';
import { Button } from './ui/Button';
import type { PaymentLog } from '../domain/loanProjection';
import { formatCurrency } from '../utils';

interface PaymentTableRowProps {
  log: PaymentLog;
  installmentNumber: number | null;
  onEdit: (paymentId: number) => void;
  onDelete: (paymentId: number) => void;
}

export const PaymentTableRow: React.FC<PaymentTableRowProps> = ({
  log,
  installmentNumber,
  onEdit,
  onDelete,
}) => {
  return (
    <TableRow hover>
      <TableCell align="right">{installmentNumber ?? '-'}</TableCell>
      <TableCell>
        <Typography variant="body2" fontWeight={500}>
          {format(log.date, 'dd/MM/yyyy')}
        </Typography>
        {log.note && (
          <Typography variant="caption" color="textSecondary">
            {log.note}
          </Typography>
        )}
      </TableCell>
      <TableCell align="right" sx={{ color: 'success.main' }}>
        {log.amount > 0
          ? `+${formatCurrency(log.amount)}`
          : '-'
        }
      </TableCell>
      <TableCell align="right">
        <Typography variant="body2" color="textSecondary">
          {log.rateBreakdown || '-'}
        </Typography>
      </TableCell>
      <TableCell align="right" sx={{ color: 'error.main' }}>
        {log.interest > 0
          ? `-${formatCurrency(log.interest)}`
          : '-'
        }
      </TableCell>
      <TableCell align="right" sx={{ color: 'success.dark' }}>
        {log.principalPaid > 0
          ? `-${formatCurrency(log.principalPaid)}`
          : '-'
        }
      </TableCell>
      <TableCell align="right">
        <Typography variant="body2" fontWeight={700}>
          {formatCurrency(log.remainingPrincipal)}
        </Typography>
      </TableCell>
      <TableCell align="right">
        {log.paymentId && (
          <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1 }}>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onEdit(log.paymentId!)}
            >
              Edit
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onDelete(log.paymentId!)}
              sx={{ color: 'error.main' }}
            >
              Del
            </Button>
          </Box>
        )}
      </TableCell>
    </TableRow>
  );
};
