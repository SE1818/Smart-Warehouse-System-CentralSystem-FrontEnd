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

  it('[N] displays moving status, disables confirm button, and allows deferring current stop (TC-WF03-13)', async () => {
    const user = userEvent.setup();
    const handleDeferCurrentStop = vi.fn().mockResolvedValue(undefined);
    const ctrl = createMockKdsController({
      missionPhase: 'moving',
      activeSequence: createMockActiveSequence({ currentLegIndex: 0 }),
      handleDeferCurrentStop,
    });

    render(<KdsActiveMissionMonitor ctrl={ctrl} />);

    expect(screen.getByText('Lệnh Điều Phối Đang Thực Hiện')).toBeInTheDocument();
    expect(screen.getByText('SEQ-2026-01')).toBeInTheDocument();
    expect(screen.getByText('Đang giao: Chặng 1/2')).toBeInTheDocument();

    const confirmBtn = screen.getByRole('button', {
      name: /Robot đang di chuyển tới Bàn 1/i,
    });
    expect(confirmBtn).toBeDisabled();

    const deferBtn = screen.getByRole('button', {
      name: /Hoãn Khay 1 • Giao Khay 2 Trước \(Bàn 2\)/i,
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

    expect(screen.getByText('Chờ lấy món: Chặng 1/2')).toBeInTheDocument();
    const confirmBtn = screen.getByRole('button', {
      name: /Xác Nhận Đã Lấy Món • Đi Tiếp Tới Bàn 2/i,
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
        name: /Xác Nhận Đã Lấy Món • Cho Xe Quay Về Bếp/i,
      })
    ).toBeEnabled();
    expect(screen.queryByRole('button', { name: /Hoãn Khay/i })).not.toBeInTheDocument();
  });

  it('[B] disables confirmation and defer buttons while confirming or deferring is in progress', () => {
    const ctrl = createMockKdsController({
      missionPhase: 'moving',
      isConfirmingTable: true,
      isDeferringStop: true,
    });

    render(<KdsActiveMissionMonitor ctrl={ctrl} />);

    expect(
      screen.getByRole('button', { name: /Đang ghi nhận hoàn tất/i })
    ).toBeDisabled();
    expect(
      screen.getByRole('button', { name: /Hoãn Khay 1/i })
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

    await user.click(screen.getByRole('button', { name: /Tiếp Tục Di Chuyển/i }));
    expect(handleTogglePauseTask).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: /Hủy Lệnh \/ Dừng Xe/i }));
    expect(handleOpenAbortModal).toHaveBeenCalledTimes(1);
  });

  it('[N] displays completion state and resets sequence when clicking Tạo Lượt Mới', async () => {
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

    expect(screen.getByText('Hoàn tất toàn chuỗi')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Tạo Lượt Mới/i }));
    expect(setMissionPhase).toHaveBeenCalledWith('idle');
    expect(setActiveSequence).toHaveBeenCalledWith(null);
  });
});
