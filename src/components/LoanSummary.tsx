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
  const principalProgress = loan.principal > 0
    ? Math.max(0, Math.min(100, (1 - summary.remainingPrincipal / loan.principal) * 100))
    : 0;

  return (
    <Grid2 container spacing={3}>
      <Grid2 size={{ xs: 12, sm: 6, md: 3 }}>
        <SummaryCard
          title="Current balance"
          value={summary.remainingPrincipal}
          subtitle={`From an original ${loan.principal.toLocaleString()}`}
          progress={principalProgress}
          gradient={`linear-gradient(145deg, ${theme.palette.primary.dark} 0%, #123d32 100%)`}
          icon="money"
        />
      </Grid2>

      <Grid2 size={{ xs: 12, sm: 6, md: 3 }}>
        <SummaryCard
          title="Total paid"
          value={summary.totalPaid}
          subtitle={`${summary.paymentCount} payments made`}
          valueColor="success.main"
          icon="down"
        />
      </Grid2>

      <Grid2 size={{ xs: 12, sm: 6, md: 3 }}>
        <SummaryCard
          title="Interest paid"
          value={summary.totalInterest}
          subtitle={`${summary.interestPercentage.toFixed(2)}% of total paid | Current Rate: ${summary.currentRateDisplay} / year`}
          valueColor="error.main"
          icon="up"
        />
      </Grid2>

      <Grid2 size={{ xs: 12, sm: 6, md: 3 }}>
        <SummaryCard
          title="Estimated payoff"
          value={payoffPrediction?.estimatedYearsLeft ?? '-'}
          valuePrefix=""
          valueSuffix={payoffPrediction ? ` year${payoffPrediction.estimatedYearsLeft === 1 ? '' : 's'}` : ''}
          subtitle={payoffPrediction ? `About ${payoffPrediction.estimatedMonthsLeft} months at your recent pace` : 'Add at least 3 payments to estimate'}
          valueColor="info.main"
          icon="time"
        />
      </Grid2>
    </Grid2>
  );
};
