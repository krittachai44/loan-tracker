import Grid2 from '@mui/material/Grid2';
import useTheme from '@mui/material/styles/useTheme';
import { SummaryCard } from './SummaryCard';
import type { Loan } from '../types';
import type { LoanProjection } from '../domain/loanProjection';

interface LoanSummaryProps {
  loan: Loan;
  projection: LoanProjection;
}

export const LoanSummary = ({ loan, projection }: LoanSummaryProps) => {
  const theme = useTheme();
  const { summary, payoffPrediction } = projection;

  return (
    <Grid2 container spacing={3}>
      <Grid2 size={{ xs: 12, sm: 6, md: 3 }}>
        <SummaryCard
          title="Remaining Principal"
          value={summary.remainingPrincipal}
          subtitle={`Started: ${loan.principal.toLocaleString()}`}
          gradient={`linear-gradient(135deg, ${theme.palette.primary.main} 0%, ${theme.palette.primary.dark} 100%)`}
          icon="money"
        />
      </Grid2>

      <Grid2 size={{ xs: 12, sm: 6, md: 3 }}>
        <SummaryCard
          title="Total Paid"
          value={summary.totalPaid}
          subtitle={`${summary.paymentCount} payments made`}
          valueColor="success.main"
          icon="down"
        />
      </Grid2>

      <Grid2 size={{ xs: 12, sm: 6, md: 3 }}>
        <SummaryCard
          title="Interest Paid"
          value={summary.totalInterest}
          subtitle={`${summary.interestPercentage.toFixed(2)}% of total paid | Current Rate: ${summary.currentRateDisplay} / year`}
          valueColor="error.main"
          icon="up"
        />
      </Grid2>

      <Grid2 size={{ xs: 12, sm: 6, md: 3 }}>
        <SummaryCard
          title="Est. Payoff Time"
          value={payoffPrediction?.estimatedYearsLeft ?? '-'}
          valuePrefix=""
          valueSuffix={payoffPrediction ? ` year${payoffPrediction.estimatedYearsLeft === 1 ? '' : 's'}` : ''}
          subtitle={payoffPrediction ? `~${payoffPrediction.estimatedMonthsLeft} months | ${payoffPrediction.confidence} confidence | calculated based on last ${Math.min(summary.paymentCount, 12)} payment${Math.min(summary.paymentCount, 12) === 1 ? '' : 's'}` : 'At least 3 payment records are needed to calculate'}
          valueColor="info.main"
          icon="time"
        />
      </Grid2>
    </Grid2>
  );
};
