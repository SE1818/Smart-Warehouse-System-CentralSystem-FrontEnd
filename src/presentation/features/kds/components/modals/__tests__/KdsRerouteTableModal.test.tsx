import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { KdsRerouteTableModal } from '../KdsRerouteTableModal';
import {
  createMockActiveSequence,
  createMockKdsController,
} from '../../../../../../../test/factories/kdsControllerFactory';

describe('KdsRerouteTableModal', () => {
  it('[B] renders nothing when isRerouteModalOpen is false', () => {
    const ctrl = createMockKdsController({ isRerouteModalOpen: false });
    const { container } = render(<KdsRerouteTableModal ctrl={ctrl} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('[N] displays in-transit status and filters target dropdown to available tables with station', () => {
    const ctrl = createMockKdsController({
      isRerouteModalOpen: true,
      isRobotInTransit: true,
      currentWorkflowStep: 2,
      activeSequence: createMockActiveSequence({
        legs: [
          { cargoLevel: 1, tableNo: 'Bàn 1', orderId: 'ORD-1', status: 'delivering', taskId: 't1' },
        ],
      }),
    });

    render(<KdsRerouteTableModal ctrl={ctrl} />);

    expect(screen.getByText('Đổi Bàn & Chuyển Hướng Giao Món')).toBeInTheDocument();
    expect(screen.getByText('Đang di chuyển (Giao món)')).toBeInTheDocument();
    expect(screen.getByText('Bước 2/4: Đến Bàn (Đang Di Chuyển)')).toBeInTheDocument();

    const select = screen.getByRole('combobox');
    const optionTexts = Array.from(select.querySelectorAll('option')).map(
      (opt) => opt.textContent || ''
    );
    expect(optionTexts.some((t) => t.includes('Bàn 5'))).toBe(true);
    expect(optionTexts.some((t) => t.includes('Bàn 1'))).toBe(false);
    expect(optionTexts.some((t) => t.includes('Bàn 6'))).toBe(false);
    expect(optionTexts.some((t) => t.includes('Bàn 7'))).toBe(false);
  });

  it('[N] shows arrived status guidance for safety hold scenario (DS-03b / ETM-14)', () => {
    const ctrl = createMockKdsController({
      isRerouteModalOpen: true,
      isRobotInTransit: false,
      liveRobotStatus: 'arrived',
      currentWorkflowStep: 3,
    });

    render(<KdsRerouteTableModal ctrl={ctrl} />);

    expect(screen.getByText('Đã đến bàn (Chờ lấy món)')).toBeInTheDocument();
    expect(screen.getByText('Bước 3/4: Trả Món (Tại Bàn)')).toBeInTheDocument();
  });

  it('[A] disables confirm button when target table is not selected', () => {
    const ctrl = createMockKdsController({
      isRerouteModalOpen: true,
      rerouteNewTable: '',
      currentWorkflowStep: 2,
    });

    render(<KdsRerouteTableModal ctrl={ctrl} />);

    expect(
      screen.getByRole('button', { name: /Xác Nhận Đổi Bàn Giao Món/i })
    ).toBeDisabled();
  });

  it('[N] updates selected target table, reason input, and invokes handleConfirmReroute', async () => {
    const user = userEvent.setup();
    const setRerouteNewTable = vi.fn();
    const setRerouteReason = vi.fn();
    const handleConfirmReroute = vi.fn().mockResolvedValue(undefined);

    const ctrl = createMockKdsController({
      isRerouteModalOpen: true,
      rerouteNewTable: 'Bàn 5',
      rerouteReason: '',
      currentWorkflowStep: 2,
      setRerouteNewTable,
      setRerouteReason,
      handleConfirmReroute,
    });

    render(<KdsRerouteTableModal ctrl={ctrl} />);

    await user.selectOptions(screen.getByRole('combobox'), 'Bàn 5');
    expect(setRerouteNewTable).toHaveBeenCalledWith('Bàn 5');

    const reasonInput = screen.getByPlaceholderText(/Khách đổi sang bàn phòng lạnh/i);
    await user.type(reasonInput, 'VIP');
    expect(setRerouteReason).toHaveBeenCalled();

    const confirmBtn = screen.getByRole('button', {
      name: /Xác Nhận Đổi Bàn Giao Món/i,
    });
    expect(confirmBtn).toBeEnabled();
    await user.click(confirmBtn);
    expect(handleConfirmReroute).toHaveBeenCalledTimes(1);
  });

  it('[B] disables Cancel and Submit buttons while reroute request is submitting', () => {
    const ctrl = createMockKdsController({
      isRerouteModalOpen: true,
      rerouteNewTable: 'Bàn 5',
      isSubmittingReroute: true,
    });

    render(<KdsRerouteTableModal ctrl={ctrl} />);

    expect(screen.getByRole('button', { name: 'Hủy' })).toBeDisabled();
    expect(
      screen.getByRole('button', { name: /Đang Xử Lý Đổi Bàn/i })
    ).toBeDisabled();
  });

  it('[N] closes modal when clicking Cancel button', async () => {
    const user = userEvent.setup();
    const setIsRerouteModalOpen = vi.fn();
    const ctrl = createMockKdsController({
      isRerouteModalOpen: true,
      setIsRerouteModalOpen,
    });

    render(<KdsRerouteTableModal ctrl={ctrl} />);

    await user.click(screen.getByRole('button', { name: 'Hủy' }));
    expect(setIsRerouteModalOpen).toHaveBeenCalledWith(false);
  });

  it('[N] switches between Tray 1 and Tray 2 during active 2-leg delivery and disables completed leg', async () => {
    const user = userEvent.setup();
    const setRerouteLegIndex = vi.fn();
    const setRerouteNewTable = vi.fn();
    const ctrl = createMockKdsController({
      isRerouteModalOpen: true,
      currentWorkflowStep: 2,
      rerouteLegIndex: 1,
      setRerouteLegIndex,
      setRerouteNewTable,
      activeSequence: createMockActiveSequence({
        legs: [
          { cargoLevel: 1, tableNo: 'Bàn 1', orderId: 'ORD-1', status: 'completed', taskId: 't1' },
          { cargoLevel: 2, tableNo: 'Bàn 2', orderId: 'ORD-2', status: 'delivering', taskId: 't2' },
        ],
      }),
    });

    render(<KdsRerouteTableModal ctrl={ctrl} />);

    const tray1Btn = screen.getByRole('button', { name: /Khay 1 \(Tầng 1\)/i });
    const tray2Btn = screen.getByRole('button', { name: /Khay 2 \(Tầng 2\)/i });
    expect(tray1Btn).toBeDisabled();
    expect(tray2Btn).toBeEnabled();

    await user.click(tray2Btn);
    expect(setRerouteLegIndex).toHaveBeenCalledWith(1);
    expect(setRerouteNewTable).toHaveBeenCalledWith('Bàn 5');
  });

  it('[N] allows switching Tray 1 and Tray 2 at kitchen prep stage when activeSequence is null', async () => {
    const user = userEvent.setup();
    const setRerouteLegIndex = vi.fn();
    const setRerouteNewTable = vi.fn();
    const ctrl = createMockKdsController({
      isRerouteModalOpen: true,
      activeSequence: null,
      tray1Table: 'Bàn 1',
      tray2Table: 'Bàn 2',
      rerouteLegIndex: 0,
      setRerouteLegIndex,
      setRerouteNewTable,
    });

    render(<KdsRerouteTableModal ctrl={ctrl} />);

    expect(screen.getByText('Tại Bếp (Soạn Khay)')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Khay 2 \(Tầng Trên\)/i }));
    expect(setRerouteLegIndex).toHaveBeenCalledWith(1);
    expect(setRerouteNewTable).toHaveBeenCalledWith('Bàn 5');

    await user.click(screen.getByRole('button', { name: /Khay 1 \(Tầng Dưới\)/i }));
    expect(setRerouteLegIndex).toHaveBeenCalledWith(0);
  });

  it('[N] displays Step 4 returning-to-kitchen guidance when currentWorkflowStep is 4', () => {
    const ctrl = createMockKdsController({
      isRerouteModalOpen: true,
      isRobotInTransit: false,
      liveRobotStatus: 'returning',
      currentWorkflowStep: 4,
    });

    render(<KdsRerouteTableModal ctrl={ctrl} />);

    expect(screen.getByText('Bước 4/4: Về Bếp')).toBeInTheDocument();
    expect(screen.getByText(/Robot đang trên đường quay về Bếp/i)).toBeInTheDocument();
  });
});
