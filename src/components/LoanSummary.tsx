import { useState } from 'react';
import Grid2 from '@mui/material/Grid2';
import Accordion from '@mui/material/Accordion';
import AccordionDetails from '@mui/material/AccordionDetails';
import AccordionSummary from '@mui/material/AccordionSummary';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { AmountInput } from './ui/Input';
import useTheme from '@mui/material/styles/useTheme';
import { SummaryCard } from './SummaryCard';
import type { Loan } from '../types';
import type { LoanProjection } from '../domain/loanProjection';
import { calculateExtraPaymentScenario } from '../domain/loanProjection';

interface LoanSummaryProps {
  loan: Loan;
  projection: LoanProjection;
}

export const LoanSummary = ({ loan, projection }: LoanSummaryProps) => {
  const theme = useTheme();
  const [extraPaymentInput, setExtraPaymentInput] = useState('');
  const { summary, payoffPrediction } = projection;
  const principalProgress = loan.principal > 0
    ? Math.max(0, Math.min(100, (1 - summary.remainingPrincipal / loan.principal) * 100))
    : 0;
  const extraPayment = Number(extraPaymentInput);
  const scenario = payoffPrediction &&
    summary.currentAnnualRate !== undefined &&
    extraPayment > 0
    ? calculateExtraPaymentScenario({
        currentBalance: summary.remainingPrincipal,
        baselineAveragePayment: payoffPrediction.averagePayment,
        extraPayment,
        annualRate: summary.currentAnnualRate,
        averagePaymentIntervalDays: payoffPrediction.averagePaymentIntervalDays,
        asOfDate: new Date(),
        baseline: payoffPrediction
      })
    : null;

  const isFloatingRate = loan.rates.some(rate => rate.type === 'float');
  const cadenceDays = payoffPrediction?.averagePaymentIntervalDays;
  const cadenceDescription = cadenceDays
    ? `every ${Math.round(cadenceDays)} days`
    : 'at the recent cadence';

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

      <Grid2 size={12}>
        <Accordion
          elevation={0}
          sx={{
            borderRadius: '18px !important',
            border: '1px solid #e4e9e3',
            backgroundColor: 'background.paper',
            '&::before': { display: 'none' }
          }}
        >
          <AccordionSummary expandIcon={<ExpandMoreIcon />}>
            <div>
              <Typography variant="h6" sx={{ fontWeight: 700 }}>
                Extra-payment scenario
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>
                Compare a hypothetical recurring payment. This does not change your loan.
              </Typography>
            </div>
          </AccordionSummary>
          <AccordionDetails sx={{ pt: 0 }}>
            <Grid2 container spacing={2} alignItems="center">
              <Grid2 size={{ xs: 12, sm: 7, md: 5 }}>
                <AmountInput
                  label="Extra recurring payment"
                  value={extraPaymentInput}
                  onChange={setExtraPaymentInput}
                  inputProps={{ 'aria-label': 'Extra recurring payment' }}
                />
              </Grid2>
              <Grid2 size={{ xs: 12, sm: 5, md: 3 }} sx={{ textAlign: { xs: 'left', md: 'right' } }}>
                {extraPaymentInput && (
                  <Button
                    variant="text"
                    onClick={() => setExtraPaymentInput('')}
                    sx={{ minWidth: 0 }}
                  >
                    Clear
                  </Button>
                )}
              </Grid2>

              {scenario ? (
                <>
                  <Grid2 size={{ xs: 12, sm: 4 }}>
                    <Typography variant="caption" color="text.secondary">Scenario payoff</Typography>
                    <Typography variant="h6" sx={{ fontWeight: 700 }}>
                      {scenario.estimatedYearsLeft} year{scenario.estimatedYearsLeft === 1 ? '' : 's'}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      About {scenario.estimatedMonthsLeft} months
                    </Typography>
                  </Grid2>
                  <Grid2 size={{ xs: 12, sm: 4 }}>
                    <Typography variant="caption" color="text.secondary">Interest estimate</Typography>
                    <Typography variant="h6" sx={{ fontWeight: 700 }}>
                      {scenario.totalEstimatedInterest.toLocaleString(undefined, {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2
                      })}
                    </Typography>
                    <Typography variant="caption" color="success.main">
                      Estimated savings {scenario.interestSavings.toLocaleString(undefined, {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2
                      })}
                    </Typography>
                  </Grid2>
                  <Grid2 size={{ xs: 12, sm: 4 }}>
                    <Typography variant="caption" color="text.secondary">Monthly-style payment</Typography>
                    <Typography variant="h6" sx={{ fontWeight: 700 }}>
                      {scenario.monthlyPayment.toLocaleString(undefined, {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2
                      })}
                    </Typography>
                  </Grid2>
                </>
              ) : extraPaymentInput && payoffPrediction ? (
                <Grid2 size={12}>
                  <Typography variant="body2" color="text.secondary">
                    Enter a positive extra payment to calculate a scenario.
                  </Typography>
                </Grid2>
              ) : !payoffPrediction ? (
                <Grid2 size={12}>
                  <Typography variant="body2" color="text.secondary">
                    A scenario needs at least 3 recent payments and a positive current balance.
                  </Typography>
                </Grid2>
              ) : null}

              {payoffPrediction && (
                <Grid2 size={12}>
                  <Typography variant="caption" color="text.secondary">
                    Estimate assumption: {summary.currentRateDisplay} held constant, payments {cadenceDescription}.
                    {isFloatingRate
                      ? ' Floating-rate changes are not forecast.'
                      : ' Fixed-rate scenario assumes no future rate changes.'}
                  </Typography>
                </Grid2>
              )}
            </Grid2>
          </AccordionDetails>
        </Accordion>
      </Grid2>
    </Grid2>
  );
};
