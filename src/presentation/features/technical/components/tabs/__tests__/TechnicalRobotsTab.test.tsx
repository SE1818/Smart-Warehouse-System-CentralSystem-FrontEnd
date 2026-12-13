import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { TechnicalRobotsTab } from '../TechnicalRobotsTab';
import {
  createMockAmrNode,
  createMockTechnicalController,
} from '../../../../../../../test/factories/technicalControllerFactory';

describe('TechnicalRobotsTab', () => {
  it('[B] displays empty state and em-dash average battery when no AMR nodes exist', () => {
    const ctrl = createMockTechnicalController({
      amrNodes: [],
      amrPagination: {
        currentPage: 1,
        totalPages: 1,
        totalItems: 0,
        pageSize: 6,
        paginatedItems: [],
        setPage: vi.fn(),
        setPageSize: vi.fn(),
      },
      fleetTelemetrySummary: {
        total: 0,
        idle: 0,
        movingOrActive: 0,
        swapping: 0,
        maintenance: 0,
        alertState: 0,
        avgBattery: null,
        lowBattery: 0,
      },
    } as never);

    render(<TechnicalRobotsTab ctrl={ctrl} />);

    expect(
      screen.getByText('Chưa có thiết bị AMR nào kết nối trong hệ thống.')
    ).toBeInTheDocument();
    expect(screen.getByText('—')).toBeInTheDocument();
  });

  it('[N] renders KPI summary, SOC percentage, and voltage fallback when socValid is false', () => {
    const nodes = [
      createMockAmrNode({ id: 'AMR-01', name: 'Xe 01', status: 'Idle', battery: 82, socValid: true }),
      createMockAmrNode({
        id: 'AMR-02',
        name: 'Xe 02',
        status: 'Maintenance',
        battery: 0,
        socValid: false,
        voltageValid: true,
        voltage: 14.8,
      }),
    ];

    const ctrl = createMockTechnicalController({
      amrNodes: nodes,
      amrPagination: {
        currentPage: 1,
        totalPages: 1,
        totalItems: 2,
        pageSize: 6,
        paginatedItems: nodes,
        setPage: vi.fn(),
        setPageSize: vi.fn(),
      },
      fleetTelemetrySummary: {
        total: 2,
        idle: 1,
        movingOrActive: 0,
        swapping: 0,
        maintenance: 1,
        alertState: 0,
        avgBattery: 82,
        lowBattery: 0,
      },
    } as never);

    render(<TechnicalRobotsTab ctrl={ctrl} />);

    expect(screen.getByText('Danh Sách Thiết Bị AMR Trong Đội Xe (2)')).toBeInTheDocument();
    expect(screen.getAllByText('82%').length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText('14.8V (Chưa đo SOC)')).toBeInTheDocument();
    expect(screen.getByText('BẢO TRÌ / KHÓA')).toBeInTheDocument();
  });

  it('[A] locks motion control button when robot is emergencyStopped or not dispatchReady', () => {
    const lockedRobot = createMockAmrNode({
      id: 'AMR-09',
      name: 'Xe Sự Cố',
      status: 'Alert',
      emergencyStopped: true,
      motionLocked: true,
      dispatchReady: false,
      battery: 18,
    });

    const ctrl = createMockTechnicalController({
      amrNodes: [lockedRobot],
      amrPagination: {
        currentPage: 1,
        totalPages: 1,
        totalItems: 1,
        pageSize: 6,
        paginatedItems: [lockedRobot],
        setPage: vi.fn(),
        setPageSize: vi.fn(),
      },
    } as never);

    render(<TechnicalRobotsTab ctrl={ctrl} />);

    expect(screen.getByText('EmergencyStopped – Đang khóa an toàn')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Dừng' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Về Trạm Thay Pin' })).toBeDisabled();
  });

  it('[N] triggers fleet rescan, maintenance modal, and motion control callbacks', async () => {
    const user = userEvent.setup();
    const loadData = vi.fn().mockResolvedValue(undefined);
    const showToast = vi.fn();
    const handleOpenMaintenanceModal = vi.fn();
    const handlePauseAmr = vi.fn();
    const readyRobot = createMockAmrNode({
      id: 'AMR-01',
      status: 'Idle',
      dispatchReady: true,
      motionLocked: false,
      emergencyStopped: false,
    });

    const ctrl = createMockTechnicalController({
      amrNodes: [readyRobot],
      amrPagination: {
        currentPage: 1,
        totalPages: 1,
        totalItems: 1,
        pageSize: 6,
        paginatedItems: [readyRobot],
        setPage: vi.fn(),
        setPageSize: vi.fn(),
      },
      loadData,
      showToast,
      handleOpenMaintenanceModal,
      handlePauseAmr,
    } as never);

    render(<TechnicalRobotsTab ctrl={ctrl} />);

    await user.click(screen.getByRole('button', { name: /Quét Toàn Bộ Đội Xe/i }));
    expect(loadData).toHaveBeenCalledTimes(1);
    expect(showToast).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: /Bảo Trì/i }));
    expect(handleOpenMaintenanceModal).toHaveBeenCalledWith(readyRobot);

    await user.click(screen.getByRole('button', { name: 'Chạy' }));
    expect(handlePauseAmr).toHaveBeenCalledWith('AMR-01');
  });
});
