import * as React from 'react';
import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import useTheme from '@mui/material/styles/useTheme';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { format, subMonths } from 'date-fns';
import TrendingDownOutlined from '@mui/icons-material/TrendingDownOutlined';
import type { PaymentLog } from '../domain/loanProjection';
import { GRAPH_MARGINS } from '../constants';

interface LoanGraphProps {
  data: PaymentLog[];
}

type TimePeriod = 'all' | '1y' | '6m' | '3m' | '1m';

export const LoanGraph: React.FC<LoanGraphProps> = ({ data }) => {
  const [period, setPeriod] = React.useState<TimePeriod>('all');
  const theme = useTheme();

  // Filter data based on selected period
  const filteredData = (() => {
    if (period === 'all' || data.length === 0) return data;

    const now = new Date();
    let cutoffDate: Date;

    switch (period) {
      case '1y':
        cutoffDate = subMonths(now, 12);
        break;
      case '6m':
        cutoffDate = subMonths(now, 6);
        break;
      case '3m':
        cutoffDate = subMonths(now, 3);
        break;
      case '1m':
        cutoffDate = subMonths(now, 1);
        break;
      default:
        return data;
    }

    return data.filter(item => item.date >= cutoffDate);
  })();

  // Format data for chart - add index for unique identification
  const chartData = filteredData.map((item, index) => ({
    ...item,
    index,
    formattedDate: format(item.date, 'dd/MM'),
    fullDate: format(item.date, 'dd/MM/yyyy'),
    balance: parseFloat(item.remainingPrincipal.toFixed(2)),
    interestPaid: parseFloat(item.interest.toFixed(2)),
  }));

  const handlePeriodChange = (_: React.MouseEvent<HTMLElement>, newPeriod: TimePeriod | null) => {
    if (newPeriod) setPeriod(newPeriod);
  };

  return (
    <Paper
      elevation={0}
      sx={{
        p: { xs: 2, sm: 3 },
        borderRadius: '18px',
        border: '1px solid',
        borderColor: 'divider',
        backgroundColor: 'background.paper',
      }}
    >
      {/* Header */}
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 3, flexWrap: 'wrap', gap: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <Box
            sx={{
              width: 36,
              height: 36,
              borderRadius: '12px',
              backgroundColor: 'rgba(35, 122, 97, 0.09)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'primary.main'
            }}
          >
            <TrendingDownOutlined sx={{ fontSize: 20 }} />
          </Box>
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 700, fontSize: '1.125rem', lineHeight: 1.3 }}>
              Loan Progress
            </Typography>
            <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: '0.8rem' }}>
              Track your principal reduction over time
            </Typography>
          </Box>
        </Box>

        {/* Period Toggle */}
        <ToggleButtonGroup
          value={period}
          exclusive
          onChange={handlePeriodChange}
          size="small"
          sx={{
            '& .MuiToggleButton-root': {
              px: { xs: 1.1, sm: 1.5 },
              py: 0.75,
              fontSize: '0.78rem',
              fontWeight: 600,
              textTransform: 'none',
              border: '1px solid',
              borderColor: 'divider',
              '&.Mui-selected': {
                backgroundColor: 'primary.main',
                color: 'white',
                '&:hover': {
                  backgroundColor: 'primary.dark'
                }
              }
            }
          }}
        >
          <ToggleButton value="1m">1M</ToggleButton>
          <ToggleButton value="3m">3M</ToggleButton>
          <ToggleButton value="6m">6M</ToggleButton>
          <ToggleButton value="all">All</ToggleButton>
        </ToggleButtonGroup>
      </Box>

      {/* Chart */}
      <Box sx={{ height: { xs: 280, sm: 340 }, width: '100%', mt: 1 }}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={chartData}
            margin={{
              top: GRAPH_MARGINS.TOP,
              right: GRAPH_MARGINS.RIGHT,
              left: GRAPH_MARGINS.LEFT,
              bottom: GRAPH_MARGINS.BOTTOM,
            }}
          >
            <defs>
              <linearGradient id="colorBalance" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={theme.palette.primary.main} stopOpacity={0.27} />
                <stop offset="95%" stopColor={theme.palette.primary.main} stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid
              strokeDasharray="3 3"
              vertical={false}
              stroke={theme.palette.divider}
            />
            <XAxis
              dataKey="index"
              tick={{ fontSize: 11, fill: theme.palette.text.secondary }}
              tickLine={false}
              axisLine={{ stroke: theme.palette.divider }}
              dy={8}
              tickFormatter={(value) => {
                const item = chartData[value];
                return item ? item.formattedDate : '';
              }}
            />
            <YAxis
              tick={{ fontSize: 11, fill: theme.palette.text.secondary }}
              tickLine={false}
              axisLine={{ stroke: theme.palette.divider }}
              tickFormatter={(value) => `${value.toLocaleString()}`}
              dx={-8}
            />
            <Tooltip
              contentStyle={{
                borderRadius: '12px',
                border: `1px solid ${theme.palette.divider}`,
                boxShadow: '0 10px 24px rgba(18, 35, 29, 0.12)',
                backgroundColor: theme.palette.background.paper,
                color: theme.palette.text.primary,
                backdropFilter: 'blur(8px)'
              }}
              labelFormatter={(label, payload) => {
                if (payload && payload.length > 0) {
                  return payload[0].payload.fullDate;
                }
                return String(label);
              }}
              formatter={(value) => {
                const numericValue =
                  typeof value === 'number'
                    ? value
                    : typeof value === 'string' && value.trim() !== ''
                      ? Number(value)
                      : undefined;

                if (numericValue === undefined || Number.isNaN(numericValue)) {
                  return ['', ''];
                }

                return [
                  numericValue.toLocaleString(undefined, {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  }),
                  'Remaining Principal',
                ];
              }}
            />
            <Area
              type="monotone"
              dataKey="balance"
              stroke={theme.palette.primary.main}
              strokeWidth={2.75}
              fillOpacity={1}
              fill="url(#colorBalance)"
              name="Remaining Principal"
            />
          </AreaChart>
        </ResponsiveContainer>
      </Box>
    </Paper>
  );
};
