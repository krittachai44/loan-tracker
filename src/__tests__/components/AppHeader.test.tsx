import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AppHeader } from '../../components/AppHeader';
import { ThemeContextProvider } from '../../ThemeContext';

const { resetDatabase } = vi.hoisted(() => ({
  resetDatabase: vi.fn(async () => undefined),
}));

vi.mock('../../db', () => ({ resetDatabase }));

describe('AppHeader', () => {
  it('labels the reset action and preserves its confirmation dialog', async () => {
    const user = userEvent.setup();
    render(
      <ThemeContextProvider>
        <AppHeader loanName="Test loan" />
      </ThemeContextProvider>
    );

    await user.click(screen.getByRole('button', { name: 'Reset all data' }));

    expect(screen.getByRole('heading', { name: 'Reset All Data?' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(resetDatabase).not.toHaveBeenCalled();
  });
});
