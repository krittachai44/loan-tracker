import Box from '@mui/material/Box';
import Grid2 from '@mui/material/Grid2';
import Stack from '@mui/material/Stack';
import Fade from '@mui/material/Fade';
import CircularProgress from '@mui/material/CircularProgress';
import Typography from '@mui/material/Typography';
import { SetupLayout } from './components/SetupLayout';
import { AppHeader } from './components/AppHeader';
import { LoanSummary } from './components/LoanSummary';
import { PaymentList } from './components/PaymentList';
import { LoanGraph } from './components/LoanGraph';
import { DashboardSidebar } from './components/DashboardSidebar';
import { useLoanData } from './hooks';
import { LOADING_MESSAGES } from './constants';
import { useThemeMode } from './ThemeContext';
import './App.css';

// Loading component
const LoadingState = () => (
  <Box sx={{ 
    display: 'flex', 
    flexDirection: 'column',
    alignItems: 'center', 
    justifyContent: 'center', 
    height: '100vh',
    width: '100vw',
    bgcolor: 'background.default',
    gap: 2
  }}>
    <CircularProgress size={48} thickness={4} color="primary" />
    <Box sx={{ color: 'text.secondary', fontSize: '0.875rem' }}>
      {LOADING_MESSAGES.LOAN_DATA}
    </Box>
  </Box>
);

function App() {
  const { activeLoan, projection, isLoading } = useLoanData();
  const { mode } = useThemeMode();

  // Show loading state
  if (isLoading) {
    return <LoadingState />;
  }

  // Initial Setup Flow
  if (!activeLoan || !projection) {
    return <SetupLayout />;
  }

  return (
    <Fade in timeout={600}>
      <Box className={`app-shell app-shell-${mode}`}>
        <AppHeader loanName={activeLoan.name} loan={activeLoan} />

        <Box component="main" className="dashboard-content">
          <Box className="dashboard-intro">
            <Box>
              <Typography component="h1">Your loan, in focus</Typography>
              <Typography component="p">
                A clear view of your balance, payments, and progress.
              </Typography>
            </Box>
            <Box className="dashboard-date">
              {new Intl.DateTimeFormat(undefined, {
                weekday: 'short',
                month: 'short',
                day: 'numeric',
                year: 'numeric',
              }).format(new Date())}
            </Box>
          </Box>

          <Stack spacing={3.5}>
            <LoanSummary loan={activeLoan} projection={projection} />

            <Grid2 container spacing={3} className="dashboard-layout">
              <Grid2 size={{ xs: 12, lg: 8 }} className="dashboard-main-column">
                <LoanGraph data={projection.schedule} />
                <PaymentList
                  logs={projection.paymentLogs}
                  installmentPeriodStartDate={activeLoan.installmentPeriodStartDate ?? activeLoan.startDate}
                />
              </Grid2>

              <Grid2 size={{ xs: 12, lg: 4 }} className="dashboard-side-column">
                <DashboardSidebar loan={activeLoan} />
              </Grid2>
            </Grid2>
          </Stack>
        </Box>
      </Box>
    </Fade>
  );
}

export default App;
