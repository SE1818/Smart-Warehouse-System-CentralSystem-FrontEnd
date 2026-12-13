import { vi } from 'vitest';
import type { StaffKdsController } from '@/application/kds/useStaffKdsController';
import type { TableNode, NearestStationCandidate } from '@/domain/entities/table';
import type { ActiveSequence } from '@/domain/entities/kds';

export function createMockTable(overrides: Partial<TableNode> = {}): TableNode {
  return {
    id: 'tb-1',
    tableNo: 'T01',
    name: 'Bàn 1',
    zone: 'Khu Trong Nhà',
    status: 'empty',
    stationId: 'st-1',
    stationName: 'Trạm Bàn 1',
    worldX: 2.0,
    worldY: 3.0,
    ...overrides,
  };
}

export function createMockActiveSequence(
  overrides: Partial<ActiveSequence> = {}
): ActiveSequence {
  return {
    sequenceId: 'SEQ-2026-01',
    robotId: 'rb-01',
    missionId: 'ms-01',
    robotCode: 'AMR-01',
    robotName: 'Robot Phục Vụ 01',
    currentLegIndex: 0,
    status: 'in_progress',
    startTime: '12:30:00',
    legs: [
      {
        cargoLevel: 1,
        tableNo: 'Bàn 1',
        orderId: 'ORD-101',
        status: 'delivering',
        taskId: 'task-leg-1',
      },
      {
        cargoLevel: 2,
        tableNo: 'Bàn 2',
        orderId: 'ORD-102',
        status: 'pending',
        taskId: 'task-leg-2',
      },
    ],
    ...overrides,
  };
}

export function createMockKdsController(
  overrides: Partial<StaffKdsController> = {}
): StaffKdsController {
  const defaultTables: TableNode[] = [
    createMockTable({ id: 'tb-1', tableNo: 'T01', name: 'Bàn 1', status: 'serving', stationId: 'st-1', stationName: 'Trạm 1' }),
    createMockTable({ id: 'tb-2', tableNo: 'T02', name: 'Bàn 2', status: 'empty', stationId: 'st-2', stationName: 'Trạm 2' }),
    createMockTable({ id: 'tb-5', tableNo: 'T05', name: 'Bàn 5', status: 'empty', stationId: 'st-5', stationName: 'Trạm 5' }),
    createMockTable({ id: 'tb-6', tableNo: 'T06', name: 'Bàn 6', status: 'occupied', stationId: 'st-6', stationName: 'Trạm 6' }),
    createMockTable({ id: 'tb-7', tableNo: 'T07', name: 'Bàn 7', status: 'empty', stationId: null, stationName: null }),
  ];

  const defaultStations = [
    { id: 'st-1', name: 'Trạm 1', xCoord: 1.5, yCoord: 2.0, stationType: 'Table' },
    { id: 'st-2', name: 'Trạm 2', xCoord: 3.0, yCoord: 4.0, stationType: 'Dropoff' },
    { id: 'st-5', name: 'Trạm 5', xCoord: 5.5, yCoord: 1.2, stationType: 'Table' },
  ];

  const defaultCandidates: NearestStationCandidate[] = [
    {
      stationId: 'st-2',
      stationName: 'Trạm 2',
      stationType: 'Dropoff',
      xCoord: 3.0,
      yCoord: 4.0,
      distanceMeters: 1.8,
      isRecommendedNearest: true,
    },
  ];

  const base = {
    // Tray dispatch console
    isTray1Active: true,
    setIsTray1Active: vi.fn(),
    isTray2Active: false,
    setIsTray2Active: vi.fn(),
    tray1Table: 'Bàn 1',
    setTray1Table: vi.fn(),
    tray2Table: '',
    setTray2Table: vi.fn(),
    tray1OrderId: 'ORD-101',
    setTray1OrderId: vi.fn(),
    tray2OrderId: '',
    setTray2OrderId: vi.fn(),
    activeTrayTarget: 'tray1' as const,
    setActiveTrayTarget: vi.fn(),
    pendingOrders: [],
    isAutoSelectMode: true,
    setIsAutoSelectMode: vi.fn(),
    manualSelectedRobot: '',
    setManualSelectedRobot: vi.fn(),
    isDispatching: false,
    robots: [
      {
        id: 'rb-01',
        code: 'AMR-01',
        name: 'Robot Phục Vụ 01',
        status: 'Idle',
        battery: 88,
        currentZone: 'Bếp Trung Tâm',
      },
    ],
    tables: defaultTables,
    stations: defaultStations,
    highlightedPanel: null,
    dispatchRobotSectionRef: { current: null },
    effectiveRobot: {
      id: 'rb-01',
      code: 'AMR-01',
      name: 'Robot Phục Vụ 01',
      status: 'Idle',
      battery: 88,
      currentZone: 'Bếp Trung Tâm',
    },
    handleSmartDispatch: vi.fn().mockResolvedValue(undefined),

    // Active mission monitor
    missionPhase: 'moving' as const,
    activeSequence: createMockActiveSequence(),
    setActiveSequence: vi.fn(),
    setMissionPhase: vi.fn(),
    isConfirmingTable: false,
    liveTaskAudit: null,
    handleConfirmNextTable: vi.fn().mockResolvedValue(undefined),
    isTaskPaused: false,
    isDeferringStop: false,
    handleTogglePauseTask: vi.fn().mockResolvedValue(undefined),
    handleDeferCurrentStop: vi.fn().mockResolvedValue(undefined),
    handleOpenAbortModal: vi.fn(),

    // Mission queue panel
    missionQueueTasks: [],
    paginatedQueueTasks: [],
    queuePage: 1,
    queueTotalPages: 1,
    setQueuePage: vi.fn(),
    handleOpenWorkflowRerouteModal: vi.fn(),
    handleOpenTaskAssignStation: vi.fn(),

    // Reroute modal
    liveRobotStatus: 'delivering',
    currentWorkflowStep: 2,
    isRobotInTransit: true,
    isRerouteModalOpen: false,
    setIsRerouteModalOpen: vi.fn(),
    rerouteLegIndex: 0,
    setRerouteLegIndex: vi.fn(),
    rerouteNewTable: '',
    setRerouteNewTable: vi.fn(),
    rerouteReason: '',
    setRerouteReason: vi.fn(),
    isSubmittingReroute: false,
    handleConfirmReroute: vi.fn().mockResolvedValue(undefined),

    // Assign station modal
    isAssignStationModalOpen: false,
    setIsAssignStationModalOpen: vi.fn(),
    assignStationTableId: 'tb-7',
    setAssignStationTableId: vi.fn(),
    assignStationTargetStationId: '',
    setAssignStationTargetStationId: vi.fn(),
    isSubmittingAssignStation: false,
    nearestStationCandidates: defaultCandidates,
    sortedStationsForAssignModal: defaultStations,
    handleAssignStation: vi.fn().mockResolvedValue(undefined),

    // Create table modal
    isCreateTableModalOpen: false,
    setIsCreateTableModalOpen: vi.fn(),
    newTableNo: '',
    setNewTableNo: vi.fn(),
    newTableName: '',
    setNewTableName: vi.fn(),
    newTableCapacity: 4,
    setNewTableCapacity: vi.fn(),
    newTableStationId: '',
    setNewTableStationId: vi.fn(),
    newTableZone: '',
    setNewTableZone: vi.fn(),
    isSubmittingCreateTable: false,
    handleCreateTable: vi.fn().mockResolvedValue(undefined),
  };

  return { ...base, ...overrides } as unknown as StaffKdsController;
}
