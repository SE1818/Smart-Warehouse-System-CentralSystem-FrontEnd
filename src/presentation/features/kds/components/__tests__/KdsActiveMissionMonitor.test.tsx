import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { KdsActiveMissionMonitor } from '../KdsActiveMissionMonitor';
import {
  createMockActiveSequence,
  createMockKdsController,
} from '../../../../../../test/factories/kdsControllerFactory';

describe('KdsActiveMissionMonitor', () => {
  it('[B] renders nothing when activeSequence is null', () => {
    const ctrl = createMockKdsController({ activeSequence: null });
    const { container } = render(<KdsActiveMissionMonitor ctrl={ctrl} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('[N] displays moving status text without disabled button and allows deferring current stop (TC-WF03-13)', async () => {
    const user = userEvent.setup();
    const handleDeferCurrentStop = vi.fn().mockResolvedValue(undefined);
    const ctrl = createMockKdsController({
      missionPhase: 'moving',
      activeSequence: createMockActiveSequence({ currentLegIndex: 0 }),
      handleDeferCurrentStop,
    });

    render(<KdsActiveMissionMonitor ctrl={ctrl} />);

    expect(screen.getByText('Đang giao')).toBeInTheDocument();
    expect(screen.getByText('Điểm giao 1/2')).toBeInTheDocument();
    expect(screen.getByText(/Đang chờ robot đến/i)).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /Xác nhận đã lấy món/i })
    ).not.toBeInTheDocument();

    const deferBtn = screen.getByRole('button', {
      name: /Giao khay 2 trước \(Bàn 2\)/i,
    });
    await user.click(deferBtn);
    expect(handleDeferCurrentStop).toHaveBeenCalledTimes(1);
  });

  it('[N] enables confirmation button on arrived phase for multi-leg and invokes handleConfirmNextTable', async () => {
    const user = userEvent.setup();
    const handleConfirmNextTable = vi.fn().mockResolvedValue(undefined);
    const ctrl = createMockKdsController({
      missionPhase: 'arrived',
      activeSequence: createMockActiveSequence({ currentLegIndex: 0 }),
      handleConfirmNextTable,
    });

    render(<KdsActiveMissionMonitor ctrl={ctrl} />);

    expect(screen.getByText('Điểm giao 1/2')).toBeInTheDocument();
    const confirmBtn = screen.getByRole('button', {
      name: /Xác nhận đã lấy món • Đi tiếp tới Bàn 2/i,
    });
    expect(confirmBtn).toBeEnabled();
    await user.click(confirmBtn);
    expect(handleConfirmNextTable).toHaveBeenCalledWith(false);
  });

  it('[N] shows return-to-kitchen confirmation label on the last leg when arrived', () => {
    const ctrl = createMockKdsController({
      missionPhase: 'arrived',
      activeSequence: createMockActiveSequence({ currentLegIndex: 1 }),
    });

    render(<KdsActiveMissionMonitor ctrl={ctrl} />);

    expect(
      screen.getByRole('button', {
        name: /Xác nhận đã lấy món • Cho robot về bếp/i,
      })
    ).toBeEnabled();
    expect(screen.queryByRole('button', { name: /Giao khay 2 trước/i })).not.toBeInTheDocument();
  });

  it('[B] disables confirmation and defer buttons while confirming or deferring is in progress', () => {
    const ctrlMoving = createMockKdsController({
      missionPhase: 'moving',
      isDeferringStop: true,
    });

    const { rerender } = render(<KdsActiveMissionMonitor ctrl={ctrlMoving} />);

    expect(
      screen.getByRole('button', { name: /Giao khay 2 trước/i })
    ).toBeDisabled();

    const ctrlArrived = createMockKdsController({
      missionPhase: 'arrived',
      isConfirmingTable: true,
    });
    rerender(<KdsActiveMissionMonitor ctrl={ctrlArrived} />);
    expect(
      screen.getByRole('button', { name: /Đang ghi nhận hoàn tất/i })
    ).toBeDisabled();
  });

  it('[N] triggers pause/resume toggle and abort modal callbacks on user clicks', async () => {
    const user = userEvent.setup();
    const handleTogglePauseTask = vi.fn().mockResolvedValue(undefined);
    const handleOpenAbortModal = vi.fn();
    const ctrl = createMockKdsController({
      missionPhase: 'moving',
      isTaskPaused: true,
      handleTogglePauseTask,
      handleOpenAbortModal,
    });

    render(<KdsActiveMissionMonitor ctrl={ctrl} />);

    await user.click(screen.getByRole('button', { name: /Đi tiếp/i }));
    expect(handleTogglePauseTask).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: /Hủy chuyến/i }));
    expect(handleOpenAbortModal).toHaveBeenCalledTimes(1);
  });

  it('[N] displays completion state and resets sequence when clicking Tạo chuyến mới', async () => {
    const user = userEvent.setup();
    const setMissionPhase = vi.fn();
    const setActiveSequence = vi.fn();
    const ctrl = createMockKdsController({
      missionPhase: 'idle',
      activeSequence: createMockActiveSequence({ status: 'completed' }),
      setMissionPhase,
      setActiveSequence,
    });

    render(<KdsActiveMissionMonitor ctrl={ctrl} />);

    expect(screen.getByText('Hoàn tất')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Tạo chuyến mới/i }));
    expect(setMissionPhase).toHaveBeenCalledWith('idle');
    expect(setActiveSequence).toHaveBeenCalledWith(null);
  });
});
