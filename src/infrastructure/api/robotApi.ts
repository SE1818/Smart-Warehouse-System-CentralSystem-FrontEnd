import apiClient from '@/infrastructure/http/apiClient';

import type { Robot, Area, Station, StationType, Order } from '@/domain/entities/robot';

import { sqliteService } from '@/infrastructure/persistence/sqliteService';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function normalizeRobotStatus(status?: string | null): Robot['status'] {
  const normalized = (status || '').trim().toLowerCase().replace(/[\s_-]+/g, '');
  switch (normalized) {
    case 'moving':
    case 'delivering':
    case 'intransit':
      return 'Moving';
    case 'arrived':
    case 'waitingattable':
      return 'Arrived';
    case 'lowbatterywaitingswap':
    case 'lowbattery':
      return 'LowBatteryWaitingSwap';
    case 'swappingbattery':
    case 'charging':
      return 'SwappingBattery';
    case 'maintenance':
      return 'Maintenance';
    case 'emergencystopped':
    case 'estop':
      return 'EmergencyStopped';
    case 'error':
    case 'fault':
      return 'Error';
    case 'offline':
      return 'Offline';
    case 'idle':
    default:
      return 'Idle';
  }
}

export interface EdgeNodeInfo {
  isEdgeNode: boolean;
  subdomain?: string | null;
  restaurantName?: string | null;
  edgeNodeCode?: string | null;
  environment?: string;
  database?: string;
  status?: string;
}

interface RobotRaw {

  id: string;

  name: string;

  currentAreaId?: string;

  currentX?: number;

  x?: number;

  currentY?: number;

  y?: number;

  metricX?: number | null;

  metricY?: number | null;

  yaw?: number | null;

  runtimeState?: {
    metricX?: number | null;
    metricY?: number | null;
    yaw?: number | null;
    updatedAt?: string | null;
  } | null;

  batteryLevel?: number;

  battery?: number;

  status?: string;

  createdAt?: string;

  updatedAt?: string;

}



export const robotService = {

  // Get all robots (Loaded from local SQLite; synchronized with BE / Supabase)

  async listRobots(): Promise<Robot[]> {

    // 1. Try to read from local SQLite first

    let localRobots: Robot[] = [];

    try {

      localRobots = await sqliteService.getRobots();

    } catch (e) {

      console.warn('[robotService] Lỗi đọc robots từ SQLite:', e);

    }



    // 2. Fetch fresh list from BE (which pulls from Supabase), update SQLite

    try {

      const response = await apiClient.get<RobotRaw[]>('/v1/robots');

      const mapped: Robot[] = response.data.map((r: RobotRaw) => {
        // Pick metricX/metricY strictly from a single REST snapshot level (never mix top-level and runtimeState, never derive metricX/Y from integer currentX/Y)
        const hasTopMetric = typeof r.metricX === 'number' && Number.isFinite(r.metricX) && typeof r.metricY === 'number' && Number.isFinite(r.metricY);
        const hasRtMetric = !hasTopMetric && typeof r.runtimeState?.metricX === 'number' && Number.isFinite(r.runtimeState.metricX) && typeof r.runtimeState?.metricY === 'number' && Number.isFinite(r.runtimeState.metricY);
        const metricX = hasTopMetric ? (r.metricX as number) : hasRtMetric ? (r.runtimeState!.metricX as number) : undefined;
        const metricY = hasTopMetric ? (r.metricY as number) : hasRtMetric ? (r.runtimeState!.metricY as number) : undefined;
        const yaw = hasTopMetric
          ? (typeof r.yaw === 'number' && Number.isFinite(r.yaw) ? r.yaw : undefined)
          : hasRtMetric
            ? (typeof r.runtimeState?.yaw === 'number' && Number.isFinite(r.runtimeState.yaw) ? r.runtimeState.yaw : undefined)
            : (typeof r.yaw === 'number' && Number.isFinite(r.yaw) ? r.yaw : undefined);

        return {
          id: r.id,
          name: r.name,
          x: metricX ?? r.currentX ?? r.x ?? 0,
          y: metricY ?? r.currentY ?? r.y ?? 0,
          metricX,
          metricY,
          yaw,
          battery: r.batteryLevel ?? r.battery ?? 0,
          status: normalizeRobotStatus(r.status),
          currentAreaId: r.currentAreaId,
          createdAt: r.createdAt,
          updatedAt: r.updatedAt
        };
      });



      // Save into SQLite cache

      try {

        await sqliteService.saveRobots(mapped);

      } catch (saveErr) {

        console.warn('[robotService] Lỗi lưu robots vào SQLite:', saveErr);

      }

      return mapped;

    } catch (err) {

      console.warn('[robotService] Không thể kết nối BE lấy robots, sử dụng dữ liệu offline từ SQLite:', err);

      if (localRobots.length > 0) {

        return localRobots;

      }

      return [];

    }

  },



  // Move robot to coordinates via PUT

  async moveRobot(robotId: string, x: number, y: number, currentRobot: Robot): Promise<void> {

    await apiClient.put(`/v1/robots/${robotId}`, {

      name: currentRobot.name,

      batteryLevel: currentRobot.battery,

      status: 'moving',

      currentX: x,

      currentY: y,

      ...(currentRobot.currentAreaId ? { currentAreaId: currentRobot.currentAreaId } : {})

    });

  },



  // Update robot status via PUT

  async updateRobotStatus(robotId: string, status: string, currentRobot: Robot): Promise<void> {

    await apiClient.put(`/v1/robots/${robotId}`, {

      name: currentRobot.name,

      batteryLevel: currentRobot.battery,

      status: status.toLowerCase(),

      currentX: currentRobot.x,

      currentY: currentRobot.y,

      ...(currentRobot.currentAreaId ? { currentAreaId: currentRobot.currentAreaId } : {})

    });

  },



  // Fulfill order with robot via task assignment

  async fulfillOrder(robotId: string, orderId: string, fromStationId: string, toStationId: string): Promise<void> {

    await apiClient.post(`/v1/robots/${robotId}/tasks`, {

      orderId,

      fromStationId,

      toStationId

    });

  },



  // Get pending orders

  async listPendingOrders(): Promise<Order[]> {

    const response = await apiClient.get<Order[]>('/v1/orders/pending');

    return response.data;

  },



  // Get areas

  async getAreas(): Promise<Area[]> {

    const response = await apiClient.get<Area[]>('/v1/robots/areas');

    return response.data;

  },



  // Get stations
  async getStations(): Promise<Station[]> {
    try {
      const response = await apiClient.get<Station[]>('/v1/robots/stations');
      return response.data || [];
    } catch (err) {
      console.warn('Failed to load stations from robot service:', err);
      return [];
    }
  },

  // Get local Edge Node hardware identity & tenant allocation
  async getEdgeNodeInfo(): Promise<EdgeNodeInfo> {
    try {
      const response = await apiClient.get<EdgeNodeInfo>('/v1/robots/edge-info', {
        timeout: 4000,
      });
      return response.data || { isEdgeNode: false };
    } catch {
      return { isEdgeNode: false };
    }
  },



  // Get active SLAM map metadata (Primary: BE API persisted in SQLite/PostgreSQL; Fallback: empty state)

  async getActiveSlamMap(): Promise<SlamMapResponse> {

    try {

      const response = await apiClient.get<SlamMapResponse>('/v1/robots/map/active', {
        params: { _t: Date.now() },
        headers: { 'Cache-Control': 'no-cache', Pragma: 'no-cache' },
      });

      if (response.data && response.data.mapId) {

        return response.data;

      }

    } catch (e) {

      console.warn('[robotService] Không thể tải SLAM Map từ máy chủ:', e);

    }

    return {

      mapId: 'slam-map-default',

      name: 'Sơ đồ nhà hàng VORA',

      resolution: 0.05,

      originX: -20.0,

      originY: -15.0,

      originZ: 0.0,

      width: 800,

      height: 600,

      mapUrl: '',

      format: 'png',

      tables: [],

      stations: [],

      waypoints: [],

      lastUpdated: new Date().toISOString(),

    };

  },



  // Broadcast or update SLAM map via API and persist to SQLite

  async updateSlamMap(map: Partial<SlamMapResponse>): Promise<SlamMapResponse> {

    const response = await apiClient.post<SlamMapResponse>('/v1/robots/map/update', map);

    if (response.data) {

      try { await sqliteService.saveSlamMap(response.data); } catch { /* ignore cache write failure */ }

    }

    return response.data;

  },



  // Upload SLAM map image and waypoints file to Robot Service & persist to SQLite m_areas/m_stations

  async uploadMap(formData: FormData): Promise<{ success: boolean; message: string; map: SlamMapResponse }> {

    const response = await apiClient.post<{ success: boolean; message: string; map: SlamMapResponse }>(

      '/v1/robots/map/upload',

      formData,

      {

        headers: {

          'Content-Type': 'multipart/form-data',

        },

      }

    );

    if (response.data && response.data.map) {

      try {

        await sqliteService.saveSlamMap(response.data.map);

        if (response.data.map.waypoints && Array.isArray(response.data.map.waypoints)) {

          await sqliteService.saveWaypointsFromMqtt(response.data.map.waypoints);

        }

      } catch (err) {

        console.warn('[robotService] Lỗi lưu map sau khi upload vào SQLite:', err);

      }

    }

    return response.data;

  },



  // Get waypoints (Primary: BE API; Fallback: SQLite cache)

  async getWaypoints(): Promise<SlamMapWaypointDto[]> {

    try {

      const response = await apiClient.get<SlamMapWaypointDto[]>('/v1/robots/map/waypoints', {
        params: { _t: Date.now() },
        headers: { 'Cache-Control': 'no-cache', Pragma: 'no-cache' },
      });

      if (response.data && Array.isArray(response.data) && response.data.length > 0) {

        try { await sqliteService.saveWaypointsFromMqtt(response.data); } catch { /* ignore cache write failure */ }

        return response.data;

      }

    } catch (e) {

      console.warn('[robotService] Không thể lấy waypoints từ BE API, thử đọc từ SQLite cache:', e);

    }



    try {

      const localWaypoints = await sqliteService.getWaypoints();

      return localWaypoints;

    } catch (e) {

      console.warn('[robotService] Lỗi đọc waypoints từ SQLite:', e);

      return [];

    }

  },



  // Update waypoints list on active map and save to SQLite

  async updateWaypoints(waypoints: SlamMapWaypointDto[]): Promise<SlamMapResponse> {

    await sqliteService.saveWaypointsFromMqtt(waypoints);

    const response = await apiClient.post<SlamMapResponse>('/v1/robots/map/waypoints', waypoints);

    return response.data;

  },



  // Start multi-table 2-tray sequence dispatch
  async startServiceSequence(request: StartServiceSequenceRequest): Promise<ServiceSequenceResult> {
    try {
      const response = await apiClient.post<ServiceSequenceResult>('/v1/tasks/sequence/start', request);
      return response.data;
    } catch (err: any) {
      console.error('[robotService] Lỗi gọi API sequence/start:', err);
      const errMsg =
        err?.response?.data?.message ||
        err?.response?.data?.title ||
        err?.message ||
        'Không thể kết nối máy chủ điều phối Robot (Edge SQLite).';
      return {
        success: false,
        message: errMsg,
        robotId: request.robotId || '',
        robotName: '',
        totalStops: 0,
        createdTasks: []
      };
    }
  },

  // MQTT Contract v1.2: Confirm DONE at Table via MQTT (POST /api/v1/tasks/{id}/confirm-done)
  async confirmDone(req: ConfirmDoneRequest): Promise<ConfirmDoneResponse> {
    try {
      const targetId = req.taskId || req.deliveryId;
      const response = await apiClient.post<ConfirmDoneResponse>(
        `/v1/tasks/${targetId}/confirm-done`,
        {
          robotId: req.robotId,
          missionId: req.missionId,
          deliveryId: req.deliveryId,
          tableId: req.tableId,
          arrivalToken: req.arrivalToken,
        }
      );
      return response.data;
    } catch (err: any) {
      console.error('[robotService] Lỗi gọi API confirm-done:', err);
      return {
        success: false,
        code: err?.response?.data?.code || 'CONFIRM_DONE_FAILED',
        message: err?.response?.data?.message || 'Không thể gửi lệnh CONFIRM_DONE tới robot.',
      };
    }
  },

  // Confirm Next Table or Return Home (legacy)
  async confirmNextTable(taskId: string, confirmedBy: string = 'Staff Web KDS', viaHardwareButton: boolean = false): Promise<ConfirmNextTableResponse> {
    try {
      const response = await apiClient.post<ConfirmNextTableResponse>(`/v1/tasks/${taskId}/confirm-next-table`, {
        confirmedBy,
        viaHardwareButton
      });
      return response.data;
    } catch (err: any) {
      console.error('[robotService] Lỗi gọi API confirm-next-table:', err);
      return {
        success: false,
        message: err?.response?.data?.message || 'Không thể xác nhận hoàn tất chặng giao món.',
        nextAction: 'return_to_kitchen',
        completedCargoLevel: 1
      };
    }
  },

  // Emergency Abort or Cancel Sequence Task
  async abortTask(taskId?: string, robotId?: string): Promise<boolean> {
    try {
      if (taskId) {
        await apiClient.delete(`/v1/tasks/${taskId}/cancel`);
      }
      if (robotId) {
        await apiClient.post(`/v1/tasks/abort`, { taskId, robotId });
      }
      return true;
    } catch (err) {
      console.warn('[robotService] Lỗi khi hủy nhiệm vụ:', err);
      return false;
    }
  },

  // Fetch live Transfer Audit Trail from SQLite (Request, StatusHistory, Commands, Responses, LogTransfer)
  async getTaskAuditHistory(taskId: string): Promise<TransferAuditDto | null> {
    if (!UUID_REGEX.test(taskId)) return null;
    try {
      const response = await apiClient.get<TransferAuditDto>(`/v1/tasks/${taskId}/history`);
      return response.data;
    } catch {
      return null;
    }
  },

  async getCommandStatusHistory(commandId: string): Promise<TransferCommandStatusDto[]> {
    if (!UUID_REGEX.test(commandId)) return [];
    try {
      const response = await apiClient.get<TransferCommandStatusDto[]>(`/v1/tasks/commands/${commandId}/history`);
      return Array.isArray(response.data) ? response.data : [];
    } catch {
      return [];
    }
  },

  async getCommandExecutionLog(commandId: string): Promise<LogTransferCommandDto | null> {
    if (!UUID_REGEX.test(commandId)) return null;
    try {
      const response = await apiClient.get<LogTransferCommandDto>(`/v1/tasks/commands/${commandId}/log`);
      return response.data;
    } catch {
      return null;
    }
  },



  // Reroute active task to a new table station mid-transit
  async rerouteTask(
    taskId: string,
    newStationId: string,
    newTableNo: string,
    reason: string = 'Đổi bàn giữa chặng'
  ): Promise<{
    success: boolean;
    message: string;
    errorCode?: string;
    taskId?: string;
    newStationId?: string;
    newStationName?: string;
    newTableNo?: string;
  }> {
    try {
      const response = await apiClient.post<{
        success: boolean;
        message: string;
        errorCode?: string;
        taskId?: string;
        newStationId?: string;
        newStationName?: string;
        newTableNo?: string;
      }>(`/v1/tasks/${taskId}/reroute`, {
        newStationId,
        newTableNo,
        reason,
        requestedBy: 'Staff KDS',
      });
      return response.data;
    } catch (err: any) {
      const errData = err?.response?.data;
      return {
        success: false,
        errorCode: errData?.errorCode || (err?.response?.status === 409 ? 'CONFLICT' : undefined),
        taskId: errData?.taskId || taskId,
        newStationId: errData?.newStationId || newStationId,
        newStationName: errData?.newStationName,
        newTableNo: errData?.newTableNo || newTableNo,
        message: errData?.message || err?.message || 'Không thể chuyển hướng nhiệm vụ sang bàn mới.',
      };
    }
  },

  // Flow 3: Transfer order from current table to another table while cooking or in-transit
  async transferOrderTable(
    newTableId: string,
    orderId: string,
    reason: string = 'Đổi bàn khi đang nấu'
  ): Promise<{ success: boolean; message: string; errorCode?: string }> {
    try {
      const response = await apiClient.post<{ success: boolean; message: string; errorCode?: string }>(
        `/v1/tables/${newTableId}/transfer-order`,
        {
          orderId,
          reason,
        }
      );
      return response.data;
    } catch (err: any) {
      const errData = err?.response?.data;
      return {
        success: false,
        errorCode: errData?.errorCode || (err?.response?.status === 409 ? 'CONFLICT' : undefined),
        message: errData?.message || err?.message || 'Không thể chuyển bàn cho đơn hàng.',
      };
    }
  },

  // Flow 3: Second-leg dispatch when robot arrived at previous table
  async dispatchSecondLeg(
    taskId: string,
    newStationId: string,
    confirmedBy: string = 'Staff KDS',
    newTableNo?: string
  ): Promise<{ success: boolean; message: string; errorCode?: string }> {
    try {
      const response = await apiClient.post<{ success: boolean; message: string; errorCode?: string }>(
        `/v1/tasks/${taskId}/dispatch-second-leg`,
        {
          newStationId,
          confirmedBy,
          ...(newTableNo ? { newTableNo } : {}),
        }
      );
      return response.data;
    } catch (err: any) {
      const errData = err?.response?.data;
      return {
        success: false,
        errorCode: errData?.errorCode || (err?.response?.status === 409 ? 'CONFLICT' : undefined),
        message: errData?.message || err?.message || 'Không thể kích hoạt điều phối chặng 2.',
      };
    }
  },

  // Flow 3: Pause and Resume AMR task on obstacle
  async pauseTask(taskId: string, reason: string = 'Vật cản trên lộ trình', requestedBy: string = 'Staff KDS'): Promise<{ success: boolean; message: string }> {
    try {
      const response = await apiClient.post<{ success: boolean; message: string }>(`/v1/tasks/${taskId}/pause`, { reason, requestedBy });
      return response.data;
    } catch (err: any) {
      return {
        success: false,
        message: err?.response?.data?.message || err?.message || 'Không thể tạm dừng nhiệm vụ robot.',
      };
    }
  },

  async resumeTask(taskId: string, requestedBy: string = 'Staff KDS'): Promise<{ success: boolean; message: string }> {
    try {
      const response = await apiClient.post<{ success: boolean; message: string }>(`/v1/tasks/${taskId}/resume`, { requestedBy });
      return response.data;
    } catch (err: any) {
      return {
        success: false,
        message: err?.response?.data?.message || err?.message || 'Không thể tiếp tục hành trình cho robot.',
      };
    }
  },

  // Flow 3: Defer current tray stop (InTransit / Paused) and deliver next tray first
  async deferCurrentStop(
    taskId: string,
    reason: string = 'Hoãn khay hiện tại để giao khay tiếp theo trước',
    requestedBy: string = 'Staff KDS'
  ): Promise<DeferCurrentStopResponse> {
    try {
      const response = await apiClient.post<DeferCurrentStopResponse>(
        `/v1/tasks/${taskId}/defer-stop`,
        { reason, requestedBy }
      );
      return response.data;
    } catch (err: any) {
      const errData = err?.response?.data;
      return {
        success: false,
        errorCode: errData?.errorCode || (err?.response?.status === 409 ? 'CONFLICT' : undefined),
        message: errData?.message || err?.message || 'Không thể hoãn khay hiện tại để giao khay tiếp theo trước.',
      };
    }
  },

  // Technician Maintenance Mode (LOTO — Personal Staff PIN)
  async getMaintenanceStatus(robotId: string): Promise<MaintenanceStatusResponse | null> {
    try {
      const response = await apiClient.get<MaintenanceStatusResponse>(`/v1/robots/${robotId}/maintenance-status`);
      return response.data;
    } catch (err) {
      console.warn('[robotService] Không thể tải trạng thái khóa bảo trì:', err);
      return null;
    }
  },

  async setMaintenanceMode(
    robotId: string,
    technicianPin: string,
    enable: boolean,
    reason?: string,
    forceOverride: boolean = false
  ): Promise<SetMaintenanceModeResponse> {
    try {
      const response = await apiClient.post<SetMaintenanceModeResponse>(`/v1/robots/${robotId}/maintenance-mode`, {
        technicianPin,
        enable,
        reason: reason?.trim() || undefined,
        forceOverride,
      });
      return response.data;
    } catch (err: any) {
      const errData = err?.response?.data;
      const msg = errData?.message || (enable ? 'Không thể kích hoạt chế độ bảo trì' : 'Không thể kết thúc chế độ bảo trì');
      const error = new Error(msg) as Error & {
        errorCode?: string;
        lockInfo?: MaintenanceLockInfoDto | null;
      };
      error.errorCode = errData?.errorCode;
      error.lockInfo = errData?.lockInfo ?? null;
      throw error;
    }
  },

  async getOperationalConfig(): Promise<AmrOperationalConfigDto> {
    const response = await apiClient.get<AmrOperationalConfigDto>('/v1/robots/operational-config');
    return response.data;
  },

  async updateOperationalConfig(payload: UpdateAmrOperationalConfigRequest): Promise<AmrOperationalConfigDto> {
    const response = await apiClient.put<AmrOperationalConfigDto>('/v1/robots/operational-config', payload);
    return response.data;
  }

};

export interface AmrOperationalConfigDto {
  batteryCriticalThresholdPercent: number;
  maxSpeedMetersPerSecond: number;
  estopTimeoutSeconds: number;
  minBatteryThresholdPercent: number;
  maxBatteryThresholdPercent: number;
  minSpeedMetersPerSecond: number;
  maxSpeedCapMetersPerSecond: number;
  minEstopTimeoutSeconds: number;
  maxEstopTimeoutSeconds: number;
  updatedBy?: string | null;
  updatedAtUtc: string;
}

export interface UpdateAmrOperationalConfigRequest {
  batteryCriticalThresholdPercent: number;
  maxSpeedMetersPerSecond: number;
  estopTimeoutSeconds: number;
}



export interface MaintenanceLockInfoDto {
  lockedByStaffId: string;
  lockedByName: string;
  lockedByRole: string;
  lockedAtUtc: string;
  reason?: string | null;
}

export interface MaintenanceStatusResponse {
  success: boolean;
  amrId: string;
  robotName: string;
  isInMaintenance: boolean;
  status: string;
  lockInfo?: MaintenanceLockInfoDto | null;
}

export interface SetMaintenanceModeResponse {
  success: boolean;
  amrId?: string;
  maintenanceMode?: boolean;
  status?: string;
  actorName?: string | null;
  wasAdminOverride?: boolean;
  lockInfo?: MaintenanceLockInfoDto | null;
  message: string;
}

export interface CargoTrayAssignmentDto {

  cargoLevel: number;

  toStationId?: string;

  destinationTableNo: string;

  orderReference?: string;

  priority?: number;

}



export interface StartServiceSequenceRequest {

  robotId?: string;

  tenantId?: string;

  fromStationId?: string;

  trayAssignments: CargoTrayAssignmentDto[];

}



export interface ServiceSequenceResult {
  success: boolean;
  message: string;
  robotId?: string;
  robotName?: string;
  totalStops: number;
  createdTasks?: Array<{
    id: string;
    orderId?: string;
    robotId?: string;
    cargoLevel: number;
    status: string;
    toStationId?: string;
    destinationTableNo?: string;
    orderReference?: string;
    commandId?: string;
    createdAt?: string;
  }>;
}

export interface ConfirmDoneRequest {
  taskId?: string;
  robotId: string;
  missionId: string;
  deliveryId: string;
  tableId: string;
  arrivalToken: string;
}

export interface ConfirmDoneResponse {
  success: boolean;
  code?: string;
  message: string;
  deliveryId?: string;
  missionId?: string;
  tableId?: string;
}

export interface ConfirmNextTableResponse {
  success: boolean;
  message: string;
  nextAction: 'next_table' | 'return_to_kitchen';
  nextStationId?: string | null;
  nextStationName?: string | null;
  completedCargoLevel: number;
  robotId?: string | null;
  nextTaskId?: string | null;
  nextCommandId?: string | null;
}

export interface DeferCurrentStopResponse {
  success: boolean;
  message: string;
  errorCode?: string;
  deferredTaskId?: string | null;
  deferredTableNo?: string | null;
  deferredCargoLevel?: number | null;
  newPriority?: number | null;
  activeTaskId?: string | null;
  activeStationId?: string | null;
  activeStationName?: string | null;
  activeTableNo?: string | null;
  activeCargoLevel?: number | null;
  activeCommandId?: string | null;
  robotId?: string | null;
}

export interface TransferStatusDto {
  id: string;
  transferRequestId: string;
  previousStatus?: string | null;
  newStatus: string;
  notes?: string | null;
  createdBy?: string | null;
  createdAt: string;
}

export interface TransferCommandDto {
  id: string;
  robotId: string;
  commandType: string;
  parametersJson?: string | null;
  status: string;
  createdBy?: string | null;
  createdAt: string;
}

export interface TransferCommandStatusDto {
  id: string;
  commandId: string;
  previousStatus?: string | null;
  newStatus: string;
  notes?: string | null;
  createdBy?: string | null;
  createdAt: string;
}

export interface LogTransferCommandDto {
  id: string;
  commandId: string;
  executionResult: string;
  responseDataJson?: string | null;
  executionTimeMs?: number | null;
  createdBy?: string | null;
  createdAt: string;
}

export interface TransferResponseDto {
  id: string;
  transferRequestId: string;
  robotId: string;
  status: string;
  currentX?: number | null;
  currentY?: number | null;
  batteryAtResponse?: number | null;
  createdAt: string;
}

export interface LogTransferDto {
  id: string;
  transferRequestId: string;
  robotId: string;
  statusResult: string;
  errorNotes?: string | null;
  startedAt: string;
  finishedAt?: string | null;
  createdAt: string;
}

export interface TransferAuditDto {
  transferRequestId: string;
  request: {
    id: string;
    orderId?: string | null;
    fromStationId: string;
    toStationId: string;
    priority: number;
    cargoLevel?: number | null;
    destinationTableNo?: string | null;
    commandId?: string | null;
    status: string;
    createdAt: string;
  };
  statusHistory: TransferStatusDto[];
  commands: TransferCommandDto[];
  responses: TransferResponseDto[];
  transferLog?: LogTransferDto | null;
}



export interface SlamMapTableDto {

  id: string;

  tableNo: string;

  name: string;

  worldX: number;

  worldY: number;

  zone: string;

}



export interface SlamMapStationDto {

  id: string;

  name: string;

  stationType: StationType;

  worldX: number;

  worldY: number;

}



export interface SlamMapWaypointDto {

  id: string;

  name: string;

  worldX: number;

  worldY: number;

  theta?: number;

  type?: StationType;

}



export interface SlamMapResponse {

  mapId: string;

  sourceMapId?: string;

  mapVersion?: string;

  name: string;

  resolution: number;

  originX: number;

  originY: number;

  originZ: number;

  width: number;

  height: number;

  mapUrl: string;

  format: string;

  tables: SlamMapTableDto[];

  stations: SlamMapStationDto[];

  waypoints?: SlamMapWaypointDto[];

  lastUpdated: string;

}

export const robotCursorApi = {
  async getTasksCursor(options?: {
    cursor?: string | null;
    pageSize?: number;
    search?: string;
    status?: string;
    signal?: AbortSignal;
  }): Promise<{ items: any[]; nextCursor: string | null; hasMore: boolean }> {
    const params = new URLSearchParams();
    params.append('cursor', options?.cursor ?? '');
    if (options?.pageSize) params.append('pageSize', String(options.pageSize));
    if (options?.search?.trim()) params.append('search', options.search.trim());
    if (options?.status && options.status !== 'ALL') params.append('status', options.status);

    const res = await apiClient.get(`/v1/tasks?${params.toString()}`, { signal: options?.signal });
    const rawNext = (res.headers as Record<string, unknown>)?.['x-next-cursor'];
    const rawHasMore = (res.headers as Record<string, unknown>)?.['x-has-more'];
    return {
      items: Array.isArray(res.data) ? res.data : [],
      nextCursor: typeof rawNext === 'string' && rawNext.trim().length > 0 ? rawNext.trim() : null,
      hasMore:
        typeof rawHasMore === 'string'
          ? rawHasMore.trim().toLowerCase() === 'true'
          : Boolean(rawHasMore),
    };
  },

  async getRobotCommandsCursor(
    robotId: string,
    options?: { cursor?: string | null; pageSize?: number; search?: string; signal?: AbortSignal }
  ): Promise<{ items: TransferCommandDto[]; nextCursor: string | null; hasMore: boolean }> {
    const params = new URLSearchParams();
    params.append('cursor', options?.cursor ?? '');
    if (options?.pageSize) params.append('pageSize', String(options.pageSize));
    if (options?.search?.trim()) params.append('search', options.search.trim());

    const res = await apiClient.get(`/v1/robots/${encodeURIComponent(robotId)}/commands?${params.toString()}`, {
      signal: options?.signal,
    });
    const rawNext = (res.headers as Record<string, unknown>)?.['x-next-cursor'];
    const rawHasMore = (res.headers as Record<string, unknown>)?.['x-has-more'];
    const items = Array.isArray(res.data?.commands)
      ? res.data.commands
      : Array.isArray(res.data)
        ? res.data
        : [];
    return {
      items,
      nextCursor: typeof rawNext === 'string' && rawNext.trim().length > 0 ? rawNext.trim() : null,
      hasMore:
        typeof rawHasMore === 'string'
          ? rawHasMore.trim().toLowerCase() === 'true'
          : Boolean(rawHasMore),
    };
  },
};





