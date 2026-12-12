import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { KdsMissionQueuePanel } from '../KdsMissionQueuePanel';
import { createMockKdsController } from '../../../../../../test/factories/kdsControllerFactory';

const sampleTasks = [
  {
    taskId: '11111111-2222-3333-4444-555555555555',
    missionId: 'ms-01',
    legIndex: 0,
    trayLevel: 1 as const,
    tableNo: 'Bàn 1',
    stationName: 'Trạm Cửa Sổ',
    robotCode: 'AMR-01',
    orderId: 'ORD-101',
    status: 'Đã đến bàn',
    time: '12:31',
    isLive: true,
    workflowStep: 3,
  },
  {
    taskId: 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee',
    missionId: 'ms-01',
    legIndex: 1,
    trayLevel: 2 as const,
    tableNo: 'Bàn 9',
    stationName: undefined,
    robotCode: 'AMR-01',
    orderId: '',
    status: 'Đang chờ',
    time: '12:32',
    isLive: false,
    workflowStep: 1,
  },
];

describe('KdsMissionQueuePanel', () => {
  it('[B] displays empty queue message when there are no mission queue tasks', () => {
    const ctrl = createMockKdsController({
      missionQueueTasks: [],
      paginatedQueueTasks: [],
    });

    render(<KdsMissionQueuePanel ctrl={ctrl} />);

    expect(screen.getByText('Hàng đợi nhiệm vụ đang trống')).toBeInTheDocument();
    expect(screen.getByText('0 nhiệm vụ')).toBeInTheDocument();
  });

  it('[N] renders queue items, assisted dropoff arrival alert, and unassigned station badge', () => {
    const ctrl = createMockKdsController({
      missionQueueTasks: sampleTasks,
      paginatedQueueTasks: sampleTasks,
    });

    render(<KdsMissionQueuePanel ctrl={ctrl} />);

    expect(screen.getByText('2 nhiệm vụ')).toBeInTheDocument();
    expect(screen.getByText('Khay 1')).toBeInTheDocument();
    expect(screen.getByText('Khay 2')).toBeInTheDocument();
    expect(screen.getByText('Trạm Cửa Sổ')).toBeInTheDocument();
    expect(screen.getByText('Chưa gán trạm')).toBeInTheDocument();
    expect(screen.getByText('Đã Đến Trạm')).toBeInTheDocument();
    expect(screen.getByText('ORD-101')).toBeInTheDocument();
  });

  it('[N] invokes reroute and assign station callbacks with expected identifiers', async () => {
    const user = userEvent.setup();
    const handleOpenWorkflowRerouteModal = vi.fn();
    const handleOpenTaskAssignStation = vi.fn();
    const ctrl = createMockKdsController({
      missionQueueTasks: sampleTasks,
      paginatedQueueTasks: sampleTasks,
      handleOpenWorkflowRerouteModal,
      handleOpenTaskAssignStation,
    });

    render(<KdsMissionQueuePanel ctrl={ctrl} />);

    const rerouteButtons = screen.getAllByRole('button', { name: /Đổi Bàn/i });
    const assignButtons = screen.getAllByRole('button', { name: /Đổi Trạm Giao/i });

    await user.click(rerouteButtons[0]);
    expect(handleOpenWorkflowRerouteModal).toHaveBeenCalledWith(0);

    await user.click(assignButtons[1]);
    expect(handleOpenTaskAssignStation).toHaveBeenCalledWith('Bàn 9');
  });

  it('[N] handles pagination controls and disables Prev on first page', async () => {
    const user = userEvent.setup();
    const setQueuePage = vi.fn();
    const ctrl = createMockKdsController({
      missionQueueTasks: sampleTasks,
      paginatedQueueTasks: [sampleTasks[0]],
      queuePage: 1,
      queueTotalPages: 3,
      setQueuePage,
    });

    render(<KdsMissionQueuePanel ctrl={ctrl} />);

    expect(screen.getByText('Trang 1 / 3 (2 nhiệm vụ)')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Trước' })).toBeDisabled();

    const nextBtn = screen.getByRole('button', { name: 'Sau' });
    expect(nextBtn).toBeEnabled();
    await user.click(nextBtn);
    expect(setQueuePage).toHaveBeenCalledWith(2);
  });

  it('[B] disables Next pagination button on the last page', async () => {
    const user = userEvent.setup();
    const setQueuePage = vi.fn();
    const ctrl = createMockKdsController({
      missionQueueTasks: sampleTasks,
      paginatedQueueTasks: [sampleTasks[1]],
      queuePage: 3,
      queueTotalPages: 3,
      setQueuePage,
    });

    render(<KdsMissionQueuePanel ctrl={ctrl} />);

    expect(screen.getByRole('button', { name: 'Sau' })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Trước' }));
    expect(setQueuePage).toHaveBeenCalledWith(2);
  });
});
