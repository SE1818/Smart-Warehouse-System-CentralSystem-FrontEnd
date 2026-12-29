import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { KdsRerouteConflictModal } from '../KdsRerouteConflictModal';
import { createMockKdsController } from '../../../../../../../test/factories/kdsControllerFactory';

describe('KdsRerouteConflictModal (ETM-14 Arrival Safety Lock)', () => {
  it('[B] renders nothing when rerouteConflictModal is null or closed', () => {
    const ctrlNull = createMockKdsController({ rerouteConflictModal: null } as never);
    const { container, rerender } = render(<KdsRerouteConflictModal ctrl={ctrlNull} />);
    expect(container).toBeEmptyDOMElement();

    const ctrlClosed = createMockKdsController({
      rerouteConflictModal: {
        isOpen: false,
        taskId: 't-1',
        oldTableNo: 'Bàn 1',
        newTableNo: 'Bàn 5',
        newStationId: 'st-5',
      },
    } as never);
    rerender(<KdsRerouteConflictModal ctrl={ctrlClosed} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('[N] displays ETM-14 arrival conflict details and invokes manual handover (Option 1) and second-leg dispatch (Option 2)', async () => {
    const user = userEvent.setup();
    const handleConfirmManualHandover = vi.fn().mockResolvedValue(undefined);
    const handleConfirmSecondLeg = vi.fn().mockResolvedValue(undefined);

    const ctrl = createMockKdsController({
      rerouteConflictModal: {
        isOpen: true,
        taskId: 'task-arrived-1',
        oldTableNo: 'Bàn 01',
        newTableNo: 'Bàn 08',
        newStationId: 'st-08',
      },
      isSubmittingManualHandover: false,
      isSubmittingSecondLeg: false,
      handleConfirmManualHandover,
      handleConfirmSecondLeg,
    } as never);

    render(<KdsRerouteConflictModal ctrl={ctrl} />);

    expect(screen.getByText('Xung Đột Đổi Bàn: Robot Đã Đến Trạm Cũ')).toBeInTheDocument();
    expect(screen.getByText('Bàn 01')).toBeInTheDocument();
    expect(screen.getByText('Bàn 08')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /1\. Bàn Giao Thủ Công/i }));
    expect(handleConfirmManualHandover).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: /2\. Robot Tự Động Đến Bàn Mới/i }));
    expect(handleConfirmSecondLeg).toHaveBeenCalledTimes(1);
  });

  it('[B] disables action buttons and shows busy labels while submitting manual handover or second leg', () => {
    const ctrl = createMockKdsController({
      rerouteConflictModal: {
        isOpen: true,
        taskId: 'task-arrived-2',
        oldTableNo: 'Bàn 02',
        newTableNo: 'Bàn 09',
        newStationId: 'st-09',
      },
      isSubmittingManualHandover: true,
      isSubmittingSecondLeg: true,
    } as never);

    render(<KdsRerouteConflictModal ctrl={ctrl} />);

    expect(screen.getByRole('button', { name: 'Đang Xử Lý...' })).toBeDisabled();
    expect(screen.getByRole('button', { name: /Đang Điều Phối/i })).toBeDisabled();
  });
});
