import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';

vi.mock('@/infrastructure/http/apiClient', () => ({
  __esModule: true,
  default: { get: vi.fn(), put: vi.fn(), post: vi.fn(), delete: vi.fn() },
  refreshAccessToken: vi.fn(),
}));

vi.mock('@/infrastructure/audio/arrivalChimePlayer', () => ({
  ensureUnlockedAudioContext: vi.fn(() => ({ state: 'running', close: vi.fn().mockResolvedValue(undefined) })),
  playDualToneArrivalChime: vi.fn(() => true),
}));

import apiClient from '@/infrastructure/http/apiClient';
import { robotService } from '@/infrastructure/api/robotApi';
import { portalClient, tableService } from '@/infrastructure/api/portal';
import {
  normalizeEnumKey,
  mapBackendTables,
  formatTableShortCode,
  matchesTableIdentifier,
} from '@/domain/services/tableDomainService';
import {
  formatShortTaskCode,
  normalizeTaskKey,
  formatTransferStatusLabel,
  formatCommandTypeLabel,
} from '@/domain/services/transferFormattingService';
import { normalizeRobotStatus } from '@/domain/services/robotStatusPolicy';
import { useArrivalChime } from '@/application/kds/useArrivalChime';
import { playDualToneArrivalChime } from '@/infrastructure/audio/arrivalChimePlayer';

const get = apiClient.get as ReturnType<typeof vi.fn>;
const post = apiClient.post as ReturnType<typeof vi.fn>;
const del = apiClient.delete as ReturnType<typeof vi.fn>;

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
});

describe('WF-03 Reroute & Task Control API Contracts (robotService)', () => {
  it('[N] posts rerouteTask payload and returns success response for in-transit task', async () => {
    post.mockResolvedValueOnce({
      data: { success: true, message: 'Đã chuyển hướng thành công.' },
    });

    const res = await robotService.rerouteTask('task-101', 'station-B08', 'Bàn 08', 'Khách đổi chỗ');

    expect(post).toHaveBeenCalledWith('/v1/tasks/task-101/reroute', {
      newStationId: 'station-B08',
      newTableNo: 'Bàn 08',
      reason: 'Khách đổi chỗ',
      requestedBy: 'Staff KDS',
    });
    expect(res.success).toBe(true);
    expect(res.message).toBe('Đã chuyển hướng thành công.');
  });

  it('[A] propagates HTTP 409 Conflict (ETM-14 arrived lock & TABLE_OCCUPIED) in rerouteTask without fake success', async () => {
    post.mockRejectedValueOnce({
      response: {
        status: 409,
        data: {
          success: false,
          errorCode: 'ETM-14',
          taskId: 'task-arrived-409',
          newStationId: 'st-08',
          newTableNo: 'Bàn 08',
          message: 'ETM-14: Robot đã đến trạm giao cũ (arrived). Động cơ đang khóa an toàn.',
        },
      },
    });

    const arrivedRes = await robotService.rerouteTask('task-arrived-409', 'st-08', 'Bàn 08', 'Đổi bàn khi vừa tới');
    expect(arrivedRes.success).toBe(false);
    expect(arrivedRes.errorCode).toBe('ETM-14');
    expect(arrivedRes.taskId).toBe('task-arrived-409');
    expect(arrivedRes.message).toContain('ETM-14');

    post.mockRejectedValueOnce({
      response: {
        status: 409,
        data: {
          success: false,
          errorCode: 'TABLE_OCCUPIED',
          message: 'Bàn đích Bàn 02 đang có khách dùng bữa.',
        },
      },
    });

    const occupiedRes = await robotService.rerouteTask('task-moving-409', 'st-02', 'Bàn 02', 'Đổi sang bàn bận');
    expect(occupiedRes.success).toBe(false);
    expect(occupiedRes.errorCode).toBe('TABLE_OCCUPIED');
  });

  it('[A] propagates HTTP 409 errors on transferOrderTable and dispatchSecondLeg without fake success fallback', async () => {
    post.mockRejectedValueOnce({
      response: {
        status: 409,
        data: {
          errorCode: 'ETM-14',
          message: 'Robot đã tới bàn cũ, không thể tự động chuyển đơn.',
        },
      },
    });
    const transferRes = await robotService.transferOrderTable('tbl-09', 'ORD-909', 'Đổi bàn');
    expect(transferRes.success).toBe(false);
    expect(transferRes.errorCode).toBe('ETM-14');

    post.mockRejectedValueOnce({
      response: {
        status: 409,
        data: {
          errorCode: 'INVALID_STATE',
          message: 'Nhiệm vụ không ở trạng thái chờ chặng 2.',
        },
      },
    });
    const secondLegRes = await robotService.dispatchSecondLeg('task-909', 'st-09', 'Staff KDS');
    expect(secondLegRes.success).toBe(false);
    expect(secondLegRes.errorCode).toBe('INVALID_STATE');
  });

  it('[N] sends dispatchSecondLeg (with optional newTableNo), pauseTask, and resumeTask payloads matching BE DTOs', async () => {
    post.mockResolvedValue({ data: { success: true, message: 'OK' } });

    const leg2 = await robotService.dispatchSecondLeg('task-leg2', 'st-shared', 'Nhân viên KDS', 'S2');
    expect(leg2.success).toBe(true);
    expect(post).toHaveBeenCalledWith('/v1/tasks/task-leg2/dispatch-second-leg', {
      newStationId: 'st-shared',
      confirmedBy: 'Nhân viên KDS',
      newTableNo: 'S2',
    });

    await robotService.pauseTask('task-leg2', 'Tránh vật cản', 'Nhân viên KDS');
    expect(post).toHaveBeenCalledWith('/v1/tasks/task-leg2/pause', {
      reason: 'Tránh vật cản',
      requestedBy: 'Nhân viên KDS',
    });

    await robotService.resumeTask('task-leg2', 'Nhân viên KDS');
    expect(post).toHaveBeenCalledWith('/v1/tasks/task-leg2/resume', {
      requestedBy: 'Nhân viên KDS',
    });
  });

  it('[N] calls confirmNextTable endpoint and returns backend nextAction payload', async () => {
    post.mockResolvedValueOnce({
      data: {
        success: true,
        message: 'Đã xác nhận hoàn tất giao món tại bàn và điều hướng AMR về bếp.',
        nextAction: 'return_to_kitchen',
        nextStationId: '55555555-5555-5555-5555-555555555555',
        nextStationName: 'ST05',
        completedCargoLevel: 1,
      },
    });

    const res = await robotService.confirmNextTable(
      'task-s-12',
      'Nhân viên KDS (Tiếp ứng chặng cuối)',
      false
    );

    expect(post).toHaveBeenCalledWith('/v1/tasks/task-s-12/confirm-next-table', {
      confirmedBy: 'Nhân viên KDS (Tiếp ứng chặng cuối)',
      viaHardwareButton: false,
    });
    expect(res.success).toBe(true);
    expect(res.nextAction).toBe('return_to_kitchen');
    expect(res.nextStationName).toBe('ST05');
  });

  it('[N] aborts mid-transit task via cancel and abort endpoints (TC-WF03-04 API contract)', async () => {
    del.mockResolvedValueOnce({ data: { success: true } });
    post.mockResolvedValueOnce({ data: { success: true } });

    const aborted = await robotService.abortTask('task-abort-04', 'robot-01');

    expect(aborted).toBe(true);
    expect(del).toHaveBeenCalledWith('/v1/tasks/task-abort-04/cancel');
    expect(post).toHaveBeenCalledWith('/v1/tasks/abort', {
      taskId: 'task-abort-04',
      robotId: 'robot-01',
    });
  });

  it('[N] calls POST /v1/tasks/{taskId}/defer-stop and returns promoted leg payload on deferCurrentStop', async () => {
    post.mockResolvedValueOnce({
      data: {
        success: true,
        message: 'Đã hoãn Khay 1 và điều phối Robot giao Khay 2 trước.',
        deferredTaskId: 'task-tray1',
        deferredTableNo: 'Bàn 01',
        deferredCargoLevel: 1,
        newPriority: 10,
        activeTaskId: 'task-tray2',
        activeStationId: 'st-02',
        activeStationName: 'ST02',
        activeTableNo: 'Bàn 02',
        activeCargoLevel: 2,
      },
    });

    const res = await robotService.deferCurrentStop(
      'task-tray1',
      'Tạm dừng bàn hiện tại để giao khay tiếp theo trước',
      'Nhân viên KDS'
    );

    expect(post).toHaveBeenCalledWith('/v1/tasks/task-tray1/defer-stop', {
      reason: 'Tạm dừng bàn hiện tại để giao khay tiếp theo trước',
      requestedBy: 'Nhân viên KDS',
    });
    expect(res.success).toBe(true);
    expect(res.deferredTaskId).toBe('task-tray1');
    expect(res.activeTaskId).toBe('task-tray2');
    expect(res.activeTableNo).toBe('Bàn 02');
    expect(res.activeCargoLevel).toBe(2);
  });

  it('[A] propagates HTTP 409 ETM-14 lock gracefully in deferCurrentStop', async () => {
    post.mockRejectedValueOnce({
      response: {
        status: 409,
        data: {
          success: false,
          errorCode: 'ETM-14',
          message: 'Robot đã tới bàn Bàn 01 (Arrived), khóa động cơ an toàn (ETM-14).',
        },
      },
    });

    const res = await robotService.deferCurrentStop('task-tray1');

    expect(res.success).toBe(false);
    expect(res.errorCode).toBe('ETM-14');
    expect(res.message).toContain('ETM-14');
  });

  it('[B] fetches nearest Drop-off stations via fallback apiClient when portalClient is unreachable (F-09)', async () => {
    get.mockResolvedValueOnce({
      data: [
        {
          stationId: 'st-dropoff-near',
          stationName: 'ST_DROPOFF_A',
          xCoord: 4,
          yCoord: 6,
          metricX: 4.5,
          metricY: 6.0,
          distance: 1.25,
        },
        {
          stationId: 'st-dropoff-far',
          stationName: 'ST_DROPOFF_B',
          xCoord: 9,
          yCoord: 11,
          distance: 6.8,
        },
      ],
    });

    const portalGetSpy = vi.spyOn(portalClient, 'get').mockRejectedValueOnce(new Error('Portal gateway offline'));
    const candidates = await tableService.getNearestDropoffStations('tbl-restricted-s1', {
      tableWorldX: 5.5,
      tableWorldY: 6.75,
    });
    portalGetSpy.mockRestore();

    expect(get).toHaveBeenCalledWith('/v1/tables/tbl-restricted-s1/nearest-dropoff-stations', {
      params: { x: 5.5, y: 6.75 },
    });
    expect(candidates).toHaveLength(2);
    expect(candidates[0].stationId).toBe('st-dropoff-near');
    expect(candidates[0].distanceMeters).toBe(1.25);
    expect(candidates[0].isRecommendedNearest).toBe(true);
    expect(candidates[1].isRecommendedNearest).toBe(false);
  });
});

describe('WF-03 Domain Services (tableDomainService, transferFormattingService, robotStatusPolicy)', () => {
  it('[N] normalizes PascalCase and snake_case BE enum keys consistently via normalizeEnumKey', () => {
    expect(normalizeEnumKey('InTransit')).toBe(normalizeEnumKey('in_transit'));
    expect(normalizeEnumKey('MovingToPickup')).toBe(normalizeEnumKey('moving_to_pickup'));
    expect(normalizeEnumKey('DispatchWaypoint')).toBe(normalizeEnumKey('dispatch_waypoint'));
    expect(normalizeEnumKey('ReturnKitchen')).toBe(normalizeEnumKey('return_kitchen'));
    expect(normalizeEnumKey('WaitingForService')).toBe('waitingforservice');
    expect(normalizeEnumKey(null)).toBe('');
  });

  it('[N] maps backend dining tables preserving restricted coordinates, station binding, and canonical status', () => {
    const mapped = mapBackendTables([
      {
        id: 'tbl-s1',
        tableNo: 'S01',
        tableName: 'Bàn S1',
        status: 'WaitingForService',
        isRestricted: true,
        stationId: 'st-dropoff-a',
        stationName: 'ST_DROPOFF_A',
        worldX: 5.5,
        worldY: 6.75,
      },
      {
        id: 'tbl-02',
        tableNo: '11111111-2222-3333-4444-555555555555',
        tableName: 'Bàn 02',
        status: 'Serving',
      },
    ]);

    expect(mapped).toHaveLength(2);
    expect(mapped[0]).toMatchObject({
      id: 'tbl-s1',
      tableNo: 'S01',
      status: 'waiting',
      isRestricted: true,
      stationId: 'st-dropoff-a',
      worldX: 5.5,
      worldY: 6.75,
    });
    expect(mapped[1].tableNo).toBe('T02');
    expect(mapped[1].status).toBe('serving');
    expect(formatTableShortCode(mapped[0])).toBe('S01');
    expect(matchesTableIdentifier(mapped[0], 'S01')).toBe(true);
    expect(matchesTableIdentifier(mapped[0], 'Bàn S1')).toBe(true);
    expect(matchesTableIdentifier(mapped[0], '   ')).toBe(false);
  });

  it('[N] formats task codes, strips TSK- prefix, and translates transfer & command labels', () => {
    expect(formatShortTaskCode('11112222-3333-4444-5555-666677778888')).toBe('TSK-11112222');
    expect(formatShortTaskCode(null)).toBe('TSK');
    expect(normalizeTaskKey('TSK-abc123')).toBe('abc123');
    expect(normalizeTaskKey('  abc123  ')).toBe('abc123');

    expect(formatTransferStatusLabel('InTransit')).toBe('Đang di chuyển');
    expect(formatTransferStatusLabel('Arrived')).toBe('Chờ lấy món');
    expect(formatTransferStatusLabel('Paused')).toBe('Đang tạm dừng');
    expect(formatCommandTypeLabel('Reroute')).toBe('Đổi bàn giữa chặng');
    expect(formatCommandTypeLabel('ReturnKitchen')).toBe('Quay về quầy bếp');
  });

  it('[N] maps all canonical robot statuses accurately in normalizeRobotStatus', () => {
    expect(normalizeRobotStatus('InTransit')).toBe('Moving');
    expect(normalizeRobotStatus('WaitingAtTable')).toBe('Arrived');
    expect(normalizeRobotStatus('LowBatteryWaitingSwap')).toBe('LowBatteryWaitingSwap');
    expect(normalizeRobotStatus('SWAPPING_BATTERY')).toBe('SwappingBattery');
    expect(normalizeRobotStatus('Maintenance')).toBe('Maintenance');
    expect(normalizeRobotStatus('EStop')).toBe('EmergencyStopped');
    expect(normalizeRobotStatus('Fault')).toBe('Error');
    expect(normalizeRobotStatus('Offline')).toBe('Offline');
    expect(normalizeRobotStatus(undefined)).toBe('Idle');
  });
});

describe('WF-03 Arrival Audio Chime Hook (useArrivalChime)', () => {
  it('[N] deduplicates arrival chime per normalized taskId and respects mute toggle persistence', () => {
    const showToast = vi.fn();
    const { result } = renderHook(() => useArrivalChime(showToast));

    expect(result.current.isChimeEnabled).toBe(true);
    expect(result.current.playStationArrivalChime('task-arrived-01')).toBe(true);
    expect(result.current.playStationArrivalChime('TSK-task-arrived-01')).toBe(false);
    expect(result.current.playStationArrivalChime('task-arrived-01')).toBe(false);
    expect(playDualToneArrivalChime).toHaveBeenCalledTimes(1);

    // Different task triggers once more
    expect(result.current.playStationArrivalChime('task-arrived-02')).toBe(true);
    expect(playDualToneArrivalChime).toHaveBeenCalledTimes(2);

    // Toggle off mutes chime and persists to localStorage
    act(() => {
      result.current.handleToggleChime();
    });
    expect(result.current.isChimeEnabled).toBe(false);
    expect(localStorage.getItem('kds_arrival_chime_enabled')).toBe('false');
    expect(showToast).toHaveBeenCalledWith('Đã tắt âm báo khi AMR đến trạm/bàn.', 'info');

    expect(result.current.playStationArrivalChime('task-arrived-03')).toBe(false);
    expect(playDualToneArrivalChime).toHaveBeenCalledTimes(2);
  });

  it('[B] initializes muted when kds_arrival_chime_enabled is false in localStorage', () => {
    localStorage.setItem('kds_arrival_chime_enabled', 'false');
    const { result } = renderHook(() => useArrivalChime());

    expect(result.current.isChimeEnabled).toBe(false);
    expect(result.current.playStationArrivalChime('task-muted')).toBe(false);
    expect(playDualToneArrivalChime).not.toHaveBeenCalled();
  });
});
