import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { KdsTrayDispatchConsole } from '../KdsTrayDispatchConsole';
import { createMockKdsController } from '../../../../../../test/factories/kdsControllerFactory';

describe('KdsTrayDispatchConsole', () => {
  it('[N] renders 2-tray multi-leg dispatch summary and invokes handleSmartDispatch', async () => {
    const user = userEvent.setup();
    const handleSmartDispatch = vi.fn().mockResolvedValue(undefined);
    const ctrl = createMockKdsController({
      isTray1Active: true,
      isTray2Active: true,
      tray1Table: 'Bàn 1',
      tray2Table: 'Bàn 2',
      handleSmartDispatch,
    });

    render(<KdsTrayDispatchConsole ctrl={ctrl} />);

    expect(screen.getByText('Chặng 1')).toBeInTheDocument();
    expect(screen.getByText('Chặng 2')).toBeInTheDocument();
    expect(screen.getByText('Robot đảm nhận: AMR-01')).toBeInTheDocument();

    const dispatchBtn = screen.getByRole('button', {
      name: /Gửi robot đến Bàn 1 & Bàn 2/i,
    });
    expect(dispatchBtn).toBeEnabled();
    await user.click(dispatchBtn);
    expect(handleSmartDispatch).toHaveBeenCalledTimes(1);
  });

  it('[A] disables dispatch button and displays warning when no ready robot is available', () => {
    const ctrl = createMockKdsController({
      effectiveRobot: null,
      isAutoSelectMode: true,
    });

    render(<KdsTrayDispatchConsole ctrl={ctrl} />);

    expect(screen.getAllByText('Hiện chưa có robot sẵn sàng').length).toBeGreaterThanOrEqual(1);
    expect(
      screen.getByRole('button', { name: /Chưa có robot sẵn sàng/i })
    ).toBeDisabled();
  });

  it('[A] disables dispatch button when both trays are inactive or active tray has no table', () => {
    const ctrlNoTrays = createMockKdsController({
      isTray1Active: false,
      isTray2Active: false,
    });
    const { rerender } = render(<KdsTrayDispatchConsole ctrl={ctrlNoTrays} />);
    expect(
      screen.getByRole('button', { name: /VUI LÒNG BẬT ÍT NHẤT 1 KHAY ĐỂ GIAO/i })
    ).toBeDisabled();

    const ctrlNoTable = createMockKdsController({
      isTray1Active: true,
      tray1Table: '',
      isTray2Active: false,
    });
    rerender(<KdsTrayDispatchConsole ctrl={ctrlNoTable} />);
    expect(
      screen.getByRole('button', { name: /Chạm vào một bàn trên sơ đồ để gửi robot/i })
    ).toBeDisabled();
  });

  it('[N] toggles Tray 2, selects pending order suggestion, and clears Tray 1 table', async () => {
    const user = userEvent.setup();
    const setIsTray2Active = vi.fn();
    const setActiveTrayTarget = vi.fn();
    const setTray1OrderId = vi.fn();
    const setTray1Table = vi.fn();

    const ctrl = createMockKdsController({
      isTray1Active: true,
      isTray2Active: false,
      tray1Table: 'Bàn 1',
      pendingOrders: [{ id: 'ord-9', orderNumber: 'ORD-909', tableNo: 'Bàn 5' }],
      setIsTray2Active,
      setActiveTrayTarget,
      setTray1OrderId,
      setTray1Table,
    } as never);

    render(<KdsTrayDispatchConsole ctrl={ctrl} />);

    await user.click(screen.getByRole('button', { name: /Bật Khay 2/i }));
    expect(setIsTray2Active).toHaveBeenCalledWith(true);
    expect(setActiveTrayTarget).toHaveBeenCalledWith('tray2');

    await user.click(screen.getByRole('button', { name: 'ORD-909' }));
    expect(setTray1OrderId).toHaveBeenCalledWith('ORD-909');
    expect(setTray1Table).toHaveBeenCalledWith('Bàn 5');

    await user.click(screen.getByTitle('Bỏ Bàn 1 khỏi Khay 1'));
    expect(setTray1Table).toHaveBeenCalledWith('');
  });

  it('[N] supports manual robot selection mode and displays empty fleet message when no robots assigned', async () => {
    const user = userEvent.setup();
    const setManualSelectedRobot = vi.fn();
    const ctrlManual = createMockKdsController({
      isAutoSelectMode: false,
      setManualSelectedRobot,
    });

    const { rerender } = render(<KdsTrayDispatchConsole ctrl={ctrlManual} />);
    await user.click(screen.getByRole('button', { name: /AMR-01/i }));
    expect(setManualSelectedRobot).toHaveBeenCalledWith('AMR-01');

    const ctrlEmpty = createMockKdsController({
      isAutoSelectMode: false,
      robots: [],
      effectiveRobot: null,
    });
    rerender(<KdsTrayDispatchConsole ctrl={ctrlEmpty} />);
    expect(
      screen.getByText('Chưa có robot nào được gán cho quán này.')
    ).toBeInTheDocument();
  });

  it('[B] disables dispatch button and displays loading text while isDispatching is true', () => {
    const ctrl = createMockKdsController({
      isDispatching: true,
    });

    render(<KdsTrayDispatchConsole ctrl={ctrl} />);

    expect(
      screen.getByRole('button', { name: /Đang gửi lệnh cho robot/i })
    ).toBeDisabled();
  });

  it('[A] disables dispatch when selected table has no station or is currently being delivered', () => {
    const ctrlNoStation = createMockKdsController({
      isTray1Active: true,
      tray1Table: 'Bàn 7',
      isTray2Active: false,
    });
    const { rerender } = render(<KdsTrayDispatchConsole ctrl={ctrlNoStation} />);
    expect(
      screen.getByRole('button', { name: /Bàn này chưa có điểm dừng\. Gán trạm trước\./i })
    ).toBeDisabled();

    const ctrlDelivering = createMockKdsController({
      isTray1Active: true,
      tray1Table: 'Bàn 1',
      isTray2Active: false,
      activeDeliveryTableNames: ['Bàn 1'],
    });
    rerender(<KdsTrayDispatchConsole ctrl={ctrlDelivering} />);
    expect(
      screen.getByRole('button', { name: /Bàn đang có robot giao món/i })
    ).toBeDisabled();
    expect(screen.getByRole('option', { name: /Bàn 1.*Đang được giao/i })).toBeDisabled();
  });
});
