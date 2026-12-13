import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { KdsAssignStationModal } from '../KdsAssignStationModal';
import { createMockKdsController } from '../../../../../../../test/factories/kdsControllerFactory';

describe('KdsAssignStationModal', () => {
  it('[B] renders nothing when isAssignStationModalOpen is false', () => {
    const ctrl = createMockKdsController({ isAssignStationModalOpen: false });
    const { container } = render(<KdsAssignStationModal ctrl={ctrl} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('[N] displays recommended nearest dropoff station hint and unassigned table marker (F-09 / DS-03c)', () => {
    const ctrl = createMockKdsController({
      isAssignStationModalOpen: true,
      assignStationTableId: 'tb-7',
      assignStationTargetStationId: 'st-2',
    });

    render(<KdsAssignStationModal ctrl={ctrl} />);

    expect(screen.getByText('Gán Trạm Dừng Robot')).toBeInTheDocument();
    const selects = screen.getAllByRole('combobox');
    expect(selects[0].textContent).toContain('Bàn 7 (Chưa gán trạm)');
    expect(selects[1].textContent).toContain('Trạm 2 (X: 3, Y: 4) • Dropoff • Cách 1.8m (Gần nhất)');
  });

  it('[N] synchronizes station selector when changing target dining table', async () => {
    const user = userEvent.setup();
    const setAssignStationTableId = vi.fn();
    const setAssignStationTargetStationId = vi.fn();

    const ctrl = createMockKdsController({
      isAssignStationModalOpen: true,
      assignStationTableId: 'tb-7',
      setAssignStationTableId,
      setAssignStationTargetStationId,
    });

    render(<KdsAssignStationModal ctrl={ctrl} />);

    const selects = screen.getAllByRole('combobox');
    await user.selectOptions(selects[0], 'tb-1');

    expect(setAssignStationTableId).toHaveBeenCalledWith('tb-1');
    expect(setAssignStationTargetStationId).toHaveBeenCalledWith('st-1');
  });

  it('[N] allows unassigning station and submits via handleAssignStation', async () => {
    const user = userEvent.setup();
    const setAssignStationTargetStationId = vi.fn();
    const handleAssignStation = vi.fn().mockResolvedValue(undefined);

    const ctrl = createMockKdsController({
      isAssignStationModalOpen: true,
      assignStationTargetStationId: 'st-2',
      setAssignStationTargetStationId,
      handleAssignStation,
    });

    render(<KdsAssignStationModal ctrl={ctrl} />);

    const selects = screen.getAllByRole('combobox');
    await user.selectOptions(selects[1], '');
    expect(setAssignStationTargetStationId).toHaveBeenCalledWith('');

    await user.click(screen.getByRole('button', { name: 'Lưu Gán Trạm' }));
    expect(handleAssignStation).toHaveBeenCalledTimes(1);
  });

  it('[B] disables save button and shows loading label while submitting', async () => {
    const user = userEvent.setup();
    const setIsAssignStationModalOpen = vi.fn();
    const ctrl = createMockKdsController({
      isAssignStationModalOpen: true,
      isSubmittingAssignStation: true,
      setIsAssignStationModalOpen,
    });

    render(<KdsAssignStationModal ctrl={ctrl} />);

    expect(screen.getByRole('button', { name: 'Đang Lưu...' })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Hủy' }));
    expect(setIsAssignStationModalOpen).toHaveBeenCalledWith(false);
  });
});
