import { vi } from 'vitest';
import type { AdminTechnicalController } from '@/application/technical/useAdminTechnicalController';

export interface MockAmrNode {
  id: string;
  name: string;
  status: string;
  battery: number;
  socValid: boolean;
  voltageValid?: boolean;
  voltage?: number;
  speed: string;
  mission: string;
  emergencyStopped?: boolean;
  motionLocked?: boolean;
  dispatchReady?: boolean;
}

export function createMockAmrNode(overrides: Partial<MockAmrNode> = {}): MockAmrNode {
  return {
    id: 'AMR-01',
    name: 'Robot Bếp 01',
    status: 'Idle',
    battery: 85,
    socValid: true,
    voltageValid: true,
    voltage: 15.8,
    speed: '0.0 m/s',
    mission: 'Chờ lệnh tại Bếp',
    emergencyStopped: false,
    motionLocked: false,
    dispatchReady: true,
    ...overrides,
  };
}

export function createMockTechnicalController(
  overrides: Partial<AdminTechnicalController> = {}
): AdminTechnicalController {
  const defaultNodes = [createMockAmrNode()];

  const base = {
    showToast: vi.fn(),
    amrNodes: defaultNodes,
    amrPagination: {
      currentPage: 1,
      totalPages: 1,
      totalItems: defaultNodes.length,
      pageSize: 6,
      paginatedItems: defaultNodes,
      setPage: vi.fn(),
      setPageSize: vi.fn(),
    },
    fleetTelemetrySummary: {
      total: 1,
      idle: 1,
      movingOrActive: 0,
      swapping: 0,
      maintenance: 0,
      alertState: 0,
      avgBattery: 85,
      lowBattery: 0,
    },
    handleOpenMaintenanceModal: vi.fn(),
    loadData: vi.fn().mockResolvedValue(undefined),
    handlePauseAmr: vi.fn(),
    emergencyStop: false,
    eStopState: { phase: 'idle' },
    handleEmergencyStop: vi.fn().mockResolvedValue(undefined),
  };

  return { ...base, ...overrides } as unknown as AdminTechnicalController;
}
