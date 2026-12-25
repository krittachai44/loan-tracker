import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MRRManager } from '../../components/MRRManager';
import type { ReferenceRate } from '../../types';

const { rates, deleteReferenceRate } = vi.hoisted(() => {
  const rates: ReferenceRate[] = [
    { id: 1, date: new Date(2025, 4, 15), rate: 7.25 },
  ];
  const deleteReferenceRate = vi.fn(async (id: number) => {
    const index = rates.findIndex((rate) => rate.id === id);
    if (index >= 0) rates.splice(index, 1);
  });
  return { rates, deleteReferenceRate };
});

vi.mock('dexie-react-hooks', () => ({
  useLiveQuery: () => rates,
}));

vi.mock('../../services', () => ({
  referenceRateRepository: {
    create: vi.fn(),
    delete: deleteReferenceRate,
  },
}));

describe('MRRManager', () => {
  beforeEach(() => {
    rates.splice(0, rates.length, { id: 1, date: new Date(2025, 4, 15), rate: 7.25 });
    deleteReferenceRate.mockClear();
  });

  it('requires confirmation before deleting an MRR reference rate', async () => {
    const user = userEvent.setup();
    render(<MRRManager />);

    const deleteButton = screen.getByRole('button', {
      name: 'Delete MRR for 15/05/2025',
    });

    await user.click(deleteButton);
    expect(screen.getByRole('heading', { name: 'Delete MRR' })).toBeInTheDocument();
    expect(screen.getByText(/15\/05\/2025.*7\.25%/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(deleteReferenceRate).not.toHaveBeenCalled();
    expect(screen.getByText('15/05/2025')).toBeInTheDocument();

    await user.click(deleteButton);
    await user.click(screen.getByRole('button', { name: 'Delete' }));

    expect(deleteReferenceRate).toHaveBeenCalledWith(1);
    expect(screen.queryByText('15/05/2025')).not.toBeInTheDocument();
  });
});
