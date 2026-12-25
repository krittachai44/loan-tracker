import * as React from 'react';
import Box from '@mui/material/Box';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Typography from '@mui/material/Typography';
import { addMonths, differenceInCalendarMonths, startOfDay } from 'date-fns';
import type { PaymentLog } from '../domain/loanProjection';
import type { Payment } from '../types';
import { paymentRepository } from '../services';
import { db } from '../db';
import { Card, CardContent, CardHeader, CardTitle } from './ui/Card';
import { Modal } from './ui/Modal';
import { Button } from './ui/Button';
import { PaymentForm } from './PaymentForm';
import { YearFilter } from './YearFilter';
import { PaymentTableRow } from './PaymentTableRow';
import { TABLE_CONFIG } from '../constants';

interface PaymentListProps {
  logs: PaymentLog[];
  installmentPeriodStartDate: Date;
}

function getInstallmentNumber(paymentDate: Date, firstPeriodStartDate: Date): number | null {
  const paymentDay = startOfDay(paymentDate);
  const firstPeriodStart = startOfDay(firstPeriodStartDate);
  if (paymentDay < firstPeriodStart) return null;

  const monthOffset = differenceInCalendarMonths(paymentDay, firstPeriodStart);
  const candidatePeriodStart = addMonths(firstPeriodStart, monthOffset);
  const periodOffset = paymentDay < candidatePeriodStart ? monthOffset - 1 : monthOffset;
  return periodOffset + 1;
}

export const PaymentList: React.FC<PaymentListProps> = ({ logs, installmentPeriodStartDate }) => {
  const [editingPayment, setEditingPayment] = React.useState<Payment | null>(null);
  const [deletingPaymentId, setDeletingPaymentId] = React.useState<number | null>(null);
  const [selectedYear, setSelectedYear] = React.useState<number | 'ALL'>('ALL');

  const availableYears = (() => {
    const years = new Set(logs.map(log => log.date.getFullYear()));
    return Array.from(years).toSorted((a, b) => b - a);
  })();

  const history = (() => {
    let sorted = logs.map(log => ({
      log,
      installmentNumber: getInstallmentNumber(log.date, installmentPeriodStartDate)
    })).toReversed();
    if (selectedYear !== 'ALL') {
      sorted = sorted.filter(({ log }) => log.date.getFullYear() === selectedYear);
    }
    return sorted;
  })();

  const handleEdit = async (paymentId: number) => {
    try {
      const payment = await db.payments.get(paymentId);
      if (payment) {
        setEditingPayment(payment);
      }
    } catch (error) {
      console.error('Failed to load payment:', error);
    }
  };

  const handleDelete = (paymentId: number) => {
    setDeletingPaymentId(paymentId);
  };

  const confirmDelete = React.useCallback(async () => {
    if (deletingPaymentId) {
      try {
        await paymentRepository.delete(deletingPaymentId);
        setDeletingPaymentId(null);
      } catch (error) {
        console.error('Failed to delete payment:', error);
      }
    }
  }, [deletingPaymentId]);

  // Handle keyboard shortcuts for delete confirmation modal
  React.useEffect(() => {
    if (!deletingPaymentId) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter') {
        confirmDelete();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [deletingPaymentId, confirmDelete]);

  return (
    <>
      <Card>
        <CardHeader>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <CardTitle>Payment History</CardTitle>
            <YearFilter
              availableYears={availableYears}
              selectedYear={selectedYear}
              onYearChange={setSelectedYear}
            />
          </Box>
        </CardHeader>
        <CardContent>
          <TableContainer
            sx={{
              display: { xs: 'none', sm: 'block' },
              maxHeight: `calc(${TABLE_CONFIG.MAX_VISIBLE_ROWS} * ${TABLE_CONFIG.ROW_HEIGHT_PX}px)`,
              overflowY: 'auto'
            }}
          >
            <Table size="small" stickyHeader>
              <TableHead>
                <TableRow>
                  <TableCell
                    align="right"
                    sx={{
                      backgroundColor: 'background.paper',
                      zIndex: 1
                    }}
                  >
                    No.
                  </TableCell>
                  <TableCell
                    sx={{
                      backgroundColor: 'background.paper',
                      zIndex: 1
                    }}
                  >
                    Date
                  </TableCell>
                  <TableCell
                    align="right"
                    sx={{
                      backgroundColor: 'background.paper',
                      zIndex: 1
                    }}
                  >
                    Payment
                  </TableCell>
                  <TableCell
                    align="right"
                    sx={{
                      backgroundColor: 'background.paper',
                      zIndex: 1
                    }}
                  >
                    Rate (Days)
                  </TableCell>
                  <TableCell
                    align="right"
                    sx={{
                      backgroundColor: 'background.paper',
                      zIndex: 1
                    }}
                  >
                    Interest Paid
                  </TableCell>
                  <TableCell
                    align="right"
                    sx={{
                      backgroundColor: 'background.paper',
                      zIndex: 1
                    }}
                  >
                    Principal
                  </TableCell>
                  <TableCell
                    align="right"
                    sx={{
                      backgroundColor: 'background.paper',
                      zIndex: 1
                    }}
                  >
                    Balance
                  </TableCell>
                  <TableCell
                    align="right"
                    sx={{
                      backgroundColor: 'background.paper',
                      zIndex: 1
                    }}
                  >
                    Actions
                  </TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {history.map(({ log, installmentNumber }, index) => (
                  <PaymentTableRow
                    key={index}
                    log={log}
                    installmentNumber={installmentNumber}
                    onEdit={handleEdit}
                    onDelete={handleDelete}
                  />
                ))}
              </TableBody>
            </Table>
          </TableContainer>

          {history.length === 0 && logs.length === 0 && (
            <Box
              role="status"
              sx={{
                border: 1,
                borderColor: 'divider',
                borderRadius: 2,
                px: 2,
                py: 3,
                textAlign: 'center'
              }}
            >
              <Typography variant="body2" color="textSecondary">
                No payments recorded yet. Record the first payment using Add Payment.
              </Typography>
            </Box>
          )}

          <Box
            component="ul"
            aria-label="Mobile payment history"
            sx={{
              display: { xs: 'flex', sm: 'none' },
              flexDirection: 'column',
              gap: 1.5,
              m: 0,
              p: 0,
              listStyle: 'none'
            }}
          >
            {history.map(({ log, installmentNumber }) => (
              <Box
                component="li"
                key={log.paymentId ?? `${log.date.toISOString()}-${log.amount}`}
                sx={{
                  border: 1,
                  borderColor: 'divider',
                  borderRadius: 2,
                  p: 2,
                  bgcolor: 'background.paper'
                }}
              >
                <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 1, mb: 1.5 }}>
                  <Box>
                    <Typography variant="caption" color="textSecondary">
                      {installmentNumber !== null ? `Installment ${installmentNumber}` : 'Payment'}
                    </Typography>
                    <Typography variant="subtitle2" fontWeight={700}>
                      {log.date.toLocaleDateString(undefined, { day: '2-digit', month: '2-digit', year: 'numeric' })}
                    </Typography>
                  </Box>
                  {log.paymentId && (
                    <Box sx={{ display: 'flex', gap: 0.5 }}>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleEdit(log.paymentId!)}
                        aria-label={`Edit payment from ${log.date.toLocaleDateString()}`}
                      >
                        Edit
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDelete(log.paymentId!)}
                        sx={{ color: 'error.main' }}
                        aria-label={`Delete payment from ${log.date.toLocaleDateString()}`}
                      >
                        Del
                      </Button>
                    </Box>
                  )}
                </Box>

                <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1.5 }}>
                  <Box>
                    <Typography variant="caption" color="textSecondary">Payment</Typography>
                    <Typography variant="body2" fontWeight={700} color="success.main">
                      {log.amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </Typography>
                  </Box>
                  <Box>
                    <Typography variant="caption" color="textSecondary">Remaining balance</Typography>
                    <Typography variant="body2" fontWeight={700}>
                      {log.remainingPrincipal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </Typography>
                  </Box>
                  <Box>
                    <Typography variant="caption" color="textSecondary">Interest paid</Typography>
                    <Typography variant="body2" color="error.main">
                      {log.interest.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </Typography>
                  </Box>
                  <Box>
                    <Typography variant="caption" color="textSecondary">Principal paid</Typography>
                    <Typography variant="body2" color="success.dark">
                      {log.principalPaid.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </Typography>
                  </Box>
                </Box>
              </Box>
            ))}
          </Box>
        </CardContent>
      </Card>

      <Modal
        isOpen={!!editingPayment}
        onClose={() => setEditingPayment(null)}
        title="Edit Payment"
      >
        {editingPayment && (
          <PaymentForm
            loanId={editingPayment.loanId}
            initialPayment={editingPayment}
            onComplete={() => setEditingPayment(null)}
          />
        )}
      </Modal>

      <Modal
        isOpen={!!deletingPaymentId}
        onClose={() => setDeletingPaymentId(null)}
        title="Delete Payment"
      >
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <Typography>
            Are you sure you want to delete this payment? This action cannot be undone.
          </Typography>
          <Box sx={{ display: 'flex', gap: 2, justifyContent: 'flex-end' }}>
            <Button variant="outline" onClick={() => setDeletingPaymentId(null)}>
              Cancel
            </Button>
            <Button variant="contained" color="error" onClick={confirmDelete}>
              Delete
            </Button>
          </Box>
        </Box>
      </Modal>
    </>
  );
};
