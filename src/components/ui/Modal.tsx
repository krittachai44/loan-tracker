import * as React from 'react';
import { createPortal } from 'react-dom';
import Box from '@mui/material/Box';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import CloseRounded from '@mui/icons-material/CloseRounded';
import { Card, CardContent, CardHeader } from './Card';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
}

export const Modal: React.FC<ModalProps> = ({ isOpen, onClose, title, description, children }) => {
  const modalId = React.useId();

  React.useEffect(() => {
    if (!isOpen) return;

    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return createPortal(
    <Box
      role="dialog"
      aria-modal="true"
      aria-labelledby={`${modalId}-title`}
      aria-describedby={description ? `${modalId}-description` : undefined}
      sx={{
        position: 'fixed',
        inset: 0,
        zIndex: 50,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        p: { xs: 1.5, sm: 3 },
        bgcolor: 'rgba(20, 32, 25, 0.48)',
        backdropFilter: 'blur(5px)'
      }}
    >
      <Box sx={{ position: 'relative', width: '100%', maxWidth: 560, maxHeight: '100%', overflowY: 'auto' }}>
        <Card
          sx={{
            mb: 0,
            overflow: 'hidden',
            border: '1px solid',
            borderColor: 'divider',
            borderRadius: '22px',
            boxShadow: '0 24px 80px rgba(12, 30, 20, 0.24)'
          }}
        >
          <CardHeader
            sx={{
              p: { xs: 2.5, sm: 3 },
              backgroundColor: 'rgba(35, 122, 97, 0.045)',
              borderColor: 'divider'
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 2 }}>
              <Box sx={{ minWidth: 0 }}>
                <Typography id={`${modalId}-title`} component="h2" variant="h5" sx={{ fontWeight: 700, letterSpacing: '-0.035em' }}>
                  {title}
                </Typography>
                {description && (
                  <Typography
                    id={`${modalId}-description`}
                    variant="body2"
                    color="text.secondary"
                    sx={{ mt: 0.75, maxWidth: 390 }}
                  >
                    {description}
                  </Typography>
                )}
              </Box>
              <IconButton
                aria-label={`Close ${title}`}
                onClick={onClose}
                size="small"
                sx={{
                  flex: '0 0 auto',
                  width: 36,
                  height: 36,
                  color: 'text.secondary',
                  border: '1px solid',
                  borderColor: 'divider',
                  bgcolor: 'background.paper',
                  '&:hover': { bgcolor: 'rgba(35, 122, 97, 0.08)', color: 'primary.dark' }
                }}
              >
                <CloseRounded fontSize="small" />
              </IconButton>
            </Box>
          </CardHeader>
          <CardContent sx={{ p: { xs: 2.5, sm: 3 }, '&:last-child': { pb: { xs: 2.5, sm: 3 } } }}>
            {children}
          </CardContent>
        </Card>
      </Box>
    </Box>,
    document.body
  );
};
