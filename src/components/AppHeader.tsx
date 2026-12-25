import * as React from 'react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import AppBar from '@mui/material/AppBar';
import Toolbar from '@mui/material/Toolbar';
import IconButton from '@mui/material/IconButton';
import Tooltip from '@mui/material/Tooltip';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import Button from '@mui/material/Button';
import RefreshOutlined from '@mui/icons-material/RefreshOutlined';
import AccountBalanceOutlined from '@mui/icons-material/AccountBalanceOutlined';
import WarningAmberOutlined from '@mui/icons-material/WarningAmberOutlined';
import Brightness4Outlined from '@mui/icons-material/Brightness4Outlined';
import Brightness7Outlined from '@mui/icons-material/Brightness7Outlined';
import { resetDatabase } from '../db';
import { DataExportImport } from './DataExportImport';
import { useThemeMode } from '../ThemeContext';
import type { Loan } from '../types';

interface AppHeaderProps {
  loanName: string;
  loan?: Loan;
  hideActions?: boolean;
  actions?: React.ReactNode;
}

export const AppHeader: React.FC<AppHeaderProps> = ({ loanName, loan, hideActions = false, actions }) => {
  const [confirmOpen, setConfirmOpen] = React.useState(false);
  const { mode, toggleTheme } = useThemeMode();

  const handleResetClick = () => {
    setConfirmOpen(true);
  };

  const handleResetConfirm = async () => {
    setConfirmOpen(false);
    await resetDatabase();
  };

  const handleResetCancel = () => {
    setConfirmOpen(false);
  };

  return (
    <AppBar
      position="sticky"
      elevation={0}
      sx={{
        backgroundColor: mode === 'dark' ? 'rgba(24, 35, 31, 0.94)' : 'rgba(255, 255, 255, 0.9)',
        backdropFilter: 'blur(16px)',
        borderBottom: '1px solid',
        borderColor: mode === 'dark' ? 'rgba(148, 163, 184, 0.16)' : '#e4e9e3',
        color: 'text.primary'
      }}
    >
      <Toolbar sx={{ minHeight: { xs: 62, sm: 70 }, maxWidth: 1408, width: '100%', mx: 'auto', px: { xs: 2, sm: 3 } }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flex: 1 }}>
          <Box
            sx={{
              width: 38,
              height: 38,
              borderRadius: '12px',
              background: mode === 'dark' ? '#237a61' : '#1d5e49',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'white',
              boxShadow: '0 5px 12px rgba(23, 91, 71, 0.16)'
            }}
          >
            <AccountBalanceOutlined sx={{ fontSize: 22 }} />
          </Box>

          <Box>
            <Typography
              variant="caption"
              sx={{
                color: 'text.secondary',
                fontSize: '0.76rem',
                fontWeight: 550,
                letterSpacing: '0.01em'
              }}
            >
              Loan Tracker
            </Typography>
            <Typography
              variant="h6"
              sx={{
                fontWeight: 650,
                fontSize: '1.02rem',
                letterSpacing: '-0.025em',
                lineHeight: 1.2
              }}
            >
              {loanName}
            </Typography>
          </Box>
        </Box>

        <Box sx={{ display: 'flex', gap: { xs: 0.25, sm: 0.75 }, alignItems: 'center' }}>
          {!hideActions && loan && <DataExportImport loan={loan} />}

          <IconButton
            onClick={toggleTheme}
            size="small"
            sx={{
              color: 'text.secondary',
              '&:hover': {
                backgroundColor: mode === 'dark' ? 'rgba(148, 163, 184, 0.15)' : 'rgba(35, 122, 97, 0.08)'
              }
            }}
            aria-label="toggle theme"
          >
            {mode === 'dark' ? <Brightness7Outlined fontSize="small" /> : <Brightness4Outlined fontSize="small" />}
          </IconButton>

          {!hideActions && (
            <Tooltip title="Reset all data" arrow>
              <IconButton
                onClick={handleResetClick}
                size="small"
                aria-label="Reset all data"
                sx={{
                  color: 'error.main',
                  '&:hover': {
                    backgroundColor: 'rgba(239, 68, 68, 0.08)'
                  }
                }}
              >
                <RefreshOutlined fontSize="small" />
              </IconButton>
            </Tooltip>
          )}

          {actions}
        </Box>
      </Toolbar>

      <Dialog
        open={confirmOpen}
        onClose={handleResetCancel}
        maxWidth="xs"
        fullWidth
        slotProps={{
          paper: {
            sx: {
              borderRadius: 3,
              boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1)'
            }
          }
        }}
      >
        <DialogTitle sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 1.5,
          pb: 2
        }}>
          <Box
            sx={{
              width: 40,
              height: 40,
              borderRadius: 2,
              backgroundColor: 'rgba(239, 68, 68, 0.1)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'error.main'
            }}
          >
            <WarningAmberOutlined />
          </Box>
          <Typography variant="h6" component="div" sx={{ fontWeight: 700 }}>
            Reset All Data?
          </Typography>
        </DialogTitle>

        <DialogContent sx={{ pb: 2 }}>
          <Typography variant="body2" sx={{ color: 'text.secondary', mb: 2 }}>
            This will permanently delete:
          </Typography>
          <Box component="ul" sx={{ m: 0, pl: 3, color: 'text.secondary' }}>
            <li>
              <Typography variant="body2">All loan details and rates</Typography>
            </li>
            <li>
              <Typography variant="body2">Complete payment history</Typography>
            </li>
            <li>
              <Typography variant="body2">Reference rate data (MRR)</Typography>
            </li>
          </Box>
          <Typography
            variant="body2"
            sx={{
              mt: 2,
              p: 1.5,
              borderRadius: 2,
              backgroundColor: 'rgba(239, 68, 68, 0.1)',
              color: 'error.main',
              fontWeight: 600
            }}
          >
            ⚠️ This action cannot be undone
          </Typography>
        </DialogContent>

        <DialogActions sx={{ px: 3, pb: 3 }}>
          <Button
            onClick={handleResetCancel}
            variant="outlined"
            sx={{
              textTransform: 'none',
              fontWeight: 600
            }}
          >
            Cancel
          </Button>
          <Button
            onClick={handleResetConfirm}
            variant="contained"
            color="error"
            sx={{
              textTransform: 'none',
              fontWeight: 600
            }}
          >
            Reset All Data
          </Button>
        </DialogActions>
      </Dialog>
    </AppBar>
  );
};
