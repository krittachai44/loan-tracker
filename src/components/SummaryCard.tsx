import * as React from 'react';
import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import TrendingUpOutlined from '@mui/icons-material/TrendingUpOutlined';
import TrendingDownOutlined from '@mui/icons-material/TrendingDownOutlined';
import AttachMoneyOutlined from '@mui/icons-material/AttachMoneyOutlined';
import ScheduleOutlined from '@mui/icons-material/ScheduleOutlined';

interface SummaryCardProps {
  title: string;
  value: string | number;
  valuePrefix?: string;
  valueSuffix?: string;
  subtitle?: string;
  valueColor?: string;
  gradient?: string;
  progress?: number;
  icon?: 'up' | 'down' | 'money' | 'time';
}

export const SummaryCard: React.FC<SummaryCardProps> = ({
  title,
  value,
  valuePrefix,
  valueSuffix,
  subtitle,
  valueColor,
  gradient,
  progress,
  icon
}) => {
  const isGradient = !!gradient;

  const renderIcon = () => {
    if (!icon) return null;
    const iconProps = { sx: { fontSize: 20 } };

    switch (icon) {
      case 'up': return <TrendingUpOutlined {...iconProps} />;
      case 'down': return <TrendingDownOutlined {...iconProps} />;
      case 'money': return <AttachMoneyOutlined {...iconProps} />;
      case 'time': return <ScheduleOutlined {...iconProps} />;
      default: return null;
    }
  };

  return (
    <Paper
      elevation={0}
      sx={{
        p: { xs: 2.5, md: 2.75 },
        borderRadius: '18px',
        height: '100%',
        minHeight: 164,
        position: 'relative',
        overflow: 'hidden',
        ...(isGradient ? {
          background: gradient,
          color: 'white',
          boxShadow: '0 12px 26px rgba(23, 91, 71, 0.16)',
          border: 'none'
        } : {
          border: '1px solid #e4e9e3',
          backgroundColor: 'background.paper',
          transition: 'border-color 0.2s ease, box-shadow 0.2s ease',
          '&:hover': {
            borderColor: '#cbd8cf',
            boxShadow: '0 8px 20px rgba(29, 43, 36, 0.05)'
          }
        })
      }}
    >
      <Box sx={{ position: 'relative', zIndex: 1 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2.5 }}>
          <Typography
            variant="body2"
            sx={{
              fontWeight: 600,
              fontSize: '0.84rem',
              letterSpacing: '-0.01em',
              ...(isGradient ? { opacity: 0.86 } : { color: 'text.secondary' })
            }}
          >
            {title}
          </Typography>
          {icon && (
            <Box
              aria-hidden="true"
              sx={{
                display: 'grid',
                placeItems: 'center',
                width: 34,
                height: 34,
                borderRadius: '11px',
                color: isGradient ? 'rgba(255,255,255,0.9)' : 'primary.main',
                backgroundColor: isGradient ? 'rgba(255,255,255,0.12)' : 'rgba(35,122,97,0.08)'
              }}
            >
              {renderIcon()}
            </Box>
          )}
        </Box>

        <Typography
          variant="h3"
          sx={{
            fontWeight: 700,
            fontSize: { xs: '1.55rem', sm: '1.8rem' },
            mb: subtitle || progress !== undefined ? 1 : 0,
            letterSpacing: '-0.045em',
            lineHeight: 1.2,
            color: isGradient ? 'inherit' : valueColor
          }}
        >
          {valuePrefix}
          {typeof value === 'number'
            ? value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
            : value
          }
          {valueSuffix}
        </Typography>

        {subtitle && (
          <Typography
            variant="body2"
            sx={{
              fontSize: '0.78rem',
              lineHeight: 1.45,
              ...(isGradient ? { opacity: 0.78 } : { color: 'text.secondary' })
            }}
          >
            {subtitle}
          </Typography>
        )}

        {progress !== undefined && (
          <Box sx={{ mt: 2 }}>
            <Box
              role="progressbar"
              aria-label="Principal repaid"
              aria-valuenow={Math.round(progress)}
              aria-valuemin={0}
              aria-valuemax={100}
              sx={{
                height: 5,
                overflow: 'hidden',
                borderRadius: 999,
                backgroundColor: 'rgba(255,255,255,0.2)',
              }}
            >
              <Box
                sx={{
                  width: `${progress}%`,
                  height: '100%',
                  borderRadius: 'inherit',
                  backgroundColor: '#b7dec4',
                }}
              />
            </Box>
            <Typography variant="caption" sx={{ display: 'block', mt: 0.75, color: 'rgba(255,255,255,0.78)' }}>
              {progress.toFixed(1)}% of principal repaid
            </Typography>
          </Box>
        )}
      </Box>
    </Paper>
  );
};
