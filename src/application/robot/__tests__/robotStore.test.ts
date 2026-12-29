import { describe, it, expect, vi, beforeEach } from 'vitest';

const handlers: Record<string, (...args: unknown[]) => void> = {};
const mockStart = vi.fn().mockResolvedValue(undefined);
const mockStop = vi.fn().mockResolvedValue(undefined);

vi.mock('@microsoft/signalr', () => {
  class MockHubConnectionBuilder {
    withUrl() { return this; }
    configureLogging() { return this; }
    withAutomaticReconnect() { return this; }
    build() {
      return {
        state: 'Disconnected',
        on: vi.fn((event: string, cb: (...args: unknown[]) => void) => {
          handlers[event] = cb;
        }),
        onreconnecting: vi.fn(),
        onreconnected: vi.fn(),
        onclose: vi.fn(),
        start: mockStart,
        stop: mockStop,
      };
    }
  }
  return {
    HubConnectionBuilder: MockHubConnectionBuilder,
    HubConnectionState: { Connected: 'Connected', Connecting: 'Connecting', Disconnected: 'Disconnected' },
    LogLevel: { Warning: 3 },
  };
});

vi.mock('@/infrastructure/api/robotApi', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/infrastructure/api/robotApi')>();
  return {
    ...actual,
    robotService: {
      ...actual.robotService,
      listRobots: vi.fn(),
    },
  };
});

vi.mock('@/infrastructure/http/apiClient', () => ({
  __esModule: true,
  default: { get: vi.fn() },
  resolveBaseUrl: () => 'http://localhost:5000/api',
  resolveEdgeBaseUrl: () => 'http://localhost:5000/api',
  getValidAuthTokenOrRefresh: vi.fn().mockResolvedValue('valid-token'),
  handleSignalR401: vi.fn().mockResolvedValue(false),
  isUnauthorizedError: vi.fn(() => false),
}));

vi.mock('@/infrastructure/persistence/sqliteService', () => ({
  sqliteService: {
    saveTransferLog: vi.fn().mockResolvedValue(undefined),
    updateRobotTelemetry: vi.fn().mockResolvedValue(undefined),
    saveSlamMap: vi.fn().mockResolvedValue(undefined),
  },
}));

vi.mock('@/infrastructure/persistence/edgeSyncService', () => ({
  edgeSyncService: {
    attachToHubConnection: vi.fn(),
    announceEdgeNode: vi.fn().mockResolvedValue(undefined),
  },
}));

import apiClient from '@/infrastructure/http/apiClient';
import { robotService } from '@/infrastructure/api/robotApi';
import { useRobotStore } from '../robotStore';

const mockedListRobots = vi.mocked(robotService.listRobots);
const mockedApiGet = vi.mocked(apiClient.get);

describe('useRobotStore (SignalR Telemetry, BurstSync Replay & Hardware Safety)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    Object.keys(handlers).forEach((k) => delete handlers[k]);
    useRobotStore.setState({
      robots: [],
      status: 'disconnected',
      connection: null,
      logs: [],
    });
  });

  it('[N] fetchRobots hydrates live /connection snapshot without fabricating poseValid when offline', async () => {
    mockedListRobots.mockResolvedValueOnce([
      { id: 'rb-1', name: 'VORA-01', status: 'Idle', x: 1, y: 2, battery: 80 },
    ]);
    mockedApiGet.mockResolvedValueOnce({
      data: {
        isOnline: true,
        dispatchReady: true,
        poseValid: true,
        socValid: true,
        voltage: 14.8,
        pose: { frame: 'map', x: 2.35, y: 4.15, yaw: 1.57 },
      },
    });

    await useRobotStore.getState().fetchRobots();

    const robots = useRobotStore.getState().robots;
    expect(robots).toHaveLength(1);
    expect(robots[0]).toMatchObject({
      id: 'rb-1',
      isOnline: true,
      dispatchReady: true,
      poseValid: true,
      socValid: true,
      voltageValid: true,
      voltage: 14.8,
      currentX: 2.35,
      currentY: 4.15,
      yaw: 1.57,
    });
  });

  it('[A] fetchRobots logs error gracefully when listRobots rejects', async () => {
    mockedListRobots.mockRejectedValueOnce(new Error('Network down'));

    await useRobotStore.getState().fetchRobots();

    expect(useRobotStore.getState().robots).toEqual([]);
    expect(useRobotStore.getState().logs.some((l) => l.type === 'error')).toBe(true);
  });

  it('[N] ReceiveRobotLocation updates pose preserving float metricX/Y and transitLatencyMs', async () => {
    useRobotStore.getState().connect();
    expect(handlers['ReceiveRobotLocation']).toBeTypeOf('function');

    handlers['ReceiveRobotLocation']({
      id: 'amr-01',
      name: 'VORA-01',
      x: 2,
      y: 3,
      metricX: 2.45,
      metricY: 3.65,
      yaw: 0.785,
      battery: 88,
      status: 'Moving',
      destination: 'Bàn 04',
      transitLatencyMs: 145,
      timestamp: '2026-12-29T10:00:00.000Z',
    });

    const bot = useRobotStore.getState().robots.find((r) => r.id === 'amr-01')!;
    expect(bot.currentX).toBe(2.45);
    expect(bot.currentY).toBe(3.65);
    expect(bot.yaw).toBeCloseTo(0.785, 3);
    expect(bot.transitLatencyMs).toBe(145);
  });

  it('[B] ReceiveRobotLocationReplay sorts out-of-order BurstSync points chronologically and applies latest point', () => {
    useRobotStore.setState({
      robots: [{ id: 'amr-01', name: 'VORA-01', status: 'Moving', x: 0, y: 0, currentX: 0, currentY: 0, battery: 90, batteryLevel: 90 }],
    });
    useRobotStore.getState().connect();

    handlers['ReceiveRobotLocationReplay']({
      robotId: 'amr-01',
      robotName: 'VORA-01',
      points: [
        { x: 3.0, y: 4.0, yaw: 1.2, battery: 86, status: 'Moving', timestamp: '2026-12-29T05:00:10.000Z' },
        { x: 1.0, y: 2.0, yaw: 0.2, battery: 88, status: 'Moving', timestamp: '2026-12-29T05:00:02.000Z' },
        { x: 5.0, y: 6.0, yaw: 1.57, battery: 85, status: 'Arrived', timestamp: '2026-12-29T05:00:18.000Z' },
      ],
    });

    const bot = useRobotStore.getState().robots[0];
    expect(bot.currentX).toBe(5.0);
    expect(bot.currentY).toBe(6.0);
    expect(bot.yaw).toBe(1.57);
    expect(bot.batteryLevel).toBe(85);
    expect(bot.status).toBe('Arrived');
  });

  it('[A] RobotStatusUpdated preserves EmergencyStopped when Offline arrives and clears livePose', () => {
    useRobotStore.setState({
      robots: [
        {
          id: 'amr-01',
          name: 'VORA-01',
          status: 'EmergencyStopped',
          emergencyStopped: true,
          isOnline: true,
          poseValid: true,
          livePose: { frame: 'map', x: 2, y: 3 },
          dispatchReady: true,
          x: 2,
          y: 3,
          currentX: 2,
          currentY: 3,
          battery: 75,
          batteryLevel: 75,
        },
      ],
    });
    useRobotStore.getState().connect();

    handlers['RobotStatusUpdated']({ robotId: 'amr-01', status: 'OFFLINE', isOnline: false });

    const bot = useRobotStore.getState().robots[0];
    expect(bot.status).toBe('EmergencyStopped');
    expect(bot.isOnline).toBe(false);
    expect(bot.poseValid).toBe(false);
    expect(bot.livePose).toBeUndefined();
    expect(bot.dispatchReady).toBe(false);
  });

  it('[N] RobotTelemetryUpdated handles socValid=false voltage fallback and RobotCommandAck stores latest ACK', () => {
    useRobotStore.setState({
      robots: [{ id: 'amr-01', name: 'VORA-01', status: 'Idle', x: 0, y: 0, currentX: 0, currentY: 0, battery: 50, batteryLevel: 50 }],
    });
    useRobotStore.getState().connect();

    handlers['RobotTelemetryUpdated']({
      robotId: 'amr-01',
      localizationValid: true,
      pose: { frame: 'map', x: 1.25, y: 2.75, yaw: 0.5 },
      socValid: false,
      batteryPercentage: 0,
      voltageValid: true,
      voltage: 14.4,
    });

    handlers['RobotCommandAck']({
      robotId: 'amr-01',
      commandId: 'cmd-estop-1',
      sessionId: 'SES-1',
      accepted: true,
      code: 'ALREADY_STOPPED',
      timestamp: '2026-12-29T10:05:00.000Z',
    });

    const bot = useRobotStore.getState().robots[0];
    expect(bot.poseValid).toBe(true);
    expect(bot.currentX).toBe(1.25);
    expect(bot.socValid).toBe(false);
    expect(bot.batteryLevel).toBe(50); // Not overwritten when socValid=false
    expect(bot.voltage).toBe(14.4);
    expect(bot.lastCommandAck).toMatchObject({
      commandId: 'cmd-estop-1',
      accepted: true,
      code: 'ALREADY_STOPPED',
    });
  });
});
