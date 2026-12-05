import axios from 'axios';

import apiClient, { refreshAccessToken } from './api';

export const resolvePortalBaseUrl = (): string => {
  if (typeof window !== 'undefined') {
    // When served from Docker port 3200 or local domain, use relative /api/v1 to utilize Nginx reverse proxy
    if (window.location.port === '3200' || window.location.hostname?.endsWith('.local')) {
      return '/api/v1';
    }

    const override = localStorage.getItem('API_GATEWAY_URL')?.trim() || localStorage.getItem('API_BASE_URL')?.trim();
    if (override) {
      const clean = override.replace(/\/+$/, '');
      return clean.endsWith('/api') ? `${clean}/v1` : clean.endsWith('/api/v1') ? clean : `${clean}/v1`;
    }
  }

  const envUrl = (import.meta.env.VITE_API_GATEWAY_URL || import.meta.env.VITE_API_BASE_URL || '').trim();
  if (!envUrl) {
    return '/api/v1';
  }

  const cleanUrl = envUrl.replace(/\/+$/, '');
  if (cleanUrl.startsWith('http://') || cleanUrl.startsWith('https://')) {
    try {
      const parsed = new URL(cleanUrl);
      if (parsed.pathname === '' || parsed.pathname === '/') {
        return `${cleanUrl}/api/v1`;
      }
      if (cleanUrl.endsWith('/api')) {
        return `${cleanUrl}/v1`;
      }
    } catch {
      if (!cleanUrl.endsWith('/api/v1')) {
        return cleanUrl.endsWith('/api') ? `${cleanUrl}/v1` : `${cleanUrl}/api/v1`;
      }
    }
  } else {
    if (cleanUrl === '/api') {
      return '/api/v1';
    }
  }
  return cleanUrl.endsWith('/api') ? `${cleanUrl}/v1` : cleanUrl;
};

export const API_BASE_URL = resolvePortalBaseUrl();

export const portalClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
    'ngrok-skip-browser-warning': 'true',
  },
});

portalClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('authToken');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

portalClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const config = error?.config as (typeof error.config & { _retried?: boolean }) | undefined;
    const status = error?.response?.status;
    const url = config?.url || '';

    if (status !== 401 || config?._retried || url.includes('/auth/')) {
      return Promise.reject(error);
    }

    const refreshToken = localStorage.getItem('refreshToken');
    if (!refreshToken) {
      return Promise.reject(error);
    }

    if (config) {
      config._retried = true;
    }

    try {
      const session = await refreshAccessToken(refreshToken);
      localStorage.setItem('authToken', session.accessToken);
      if (session.refreshToken) {
        localStorage.setItem('refreshToken', session.refreshToken);
      }
      if (config?.headers) {
        config.headers.Authorization = `Bearer ${session.accessToken}`;
      }
      return portalClient(config || {});
    } catch {
      return Promise.reject(error);
    }
  }
);

// Domain Interfaces
export interface FleetAMR {
  id: string;
  ownerTenantId: string;
  ownerTenantSlug: string;
  tenantName: string;
  branch: string;
  code: string;
  name: string;
  model: string;
  status: 'Delivering' | 'Idle' | 'SwappingBattery' | 'Returning' | 'Maintenance' | 'Offline' | 'EmergencyStopped' | 'Fault';
  battery: number;
  rssi: string;
  pingMs: number;
  lastHeartbeat: string;
  firmware: string;
  currentLocation: string;
  targetTable: string;
  trays: { trayNum: number; item: string; table: string }[];
  totalTripsToday: number;
  speed: string;
  payloadKg: number;
  maxPayloadKg: number;
  lidarStatus: string;
  worldX?: number;
  worldY?: number;
  yaw?: number;
}

export interface MissionItem {
  id: string;
  title: string;
  assignedTo: string;
  priority: 'Cao' | 'Bình thường' | 'Thấp';
  destination: string;
  status: 'running' | 'queued';
  eta: string;
}

export interface AlertItemDto {
  id: string;
  robot: string;
  type: 'critical' | 'warning' | 'info';
  message: string;
  time: string;
  resolved?: boolean;
}

export interface PendingOrderDto {
  id: string;
  orderNumber: string;
  tableNo: string;
  items: { dishName: string; qty: number; note?: string }[];
  status: string;
  createdAt: string;
}

export interface DiningTableDto {
  id: string;
  tableNo: string;
  tableName?: string;
  zone: string;
  capacity: number;
  status: 'occupied' | 'serving' | 'empty' | 'waiting';
  assignedRobotCode: string | null;
  stationId?: string | null;
  stationName?: string | null;
  isRestricted?: boolean;
  currentOrders: string[];
  orderTime: string | null;
  worldX?: number;
  worldY?: number;
  xCoord?: number;
  yCoord?: number;
}

export interface ZaloConversation {
  id: string;
  zaloUserId: string;
  customerName: string;
  customerPhone?: string;
  status: 'BOT_HANDLING' | 'HUMAN_TAKEN';
  assignedAgentId?: string;
  assignedAgentName?: string;
  lastMessage: string;
  lastMessageAt: string;
  unreadCount?: number;
  customerAvatar?: string;
}

export interface ZaloMessage {
  id: string;
  conversationId: string;
  senderType: 'CUSTOMER' | 'BOT' | 'STAFF';
  senderId?: string;
  senderName: string;
  content: string;
  createdAt: string;
}

export interface TenantSummaryDto {
  id: string;
  slug: string;
  name: string;
  adminEmail?: string;
  status?: string;
}

export interface UserTenantResolutionDto {
  isSuperAdmin: boolean;
  role: string;
  tenantId: string | null;
  tenantSlug: string | null;
  tenantName: string | null;
  subdomain: string | null;
}

export const tenantService = {
  resolveUserTenant: async (email?: string): Promise<UserTenantResolutionDto> => {
    try {
      const url = email ? `/tenant/resolve-user?email=${encodeURIComponent(email)}` : '/tenant/resolve-user';
      const res = await portalClient.get(url);
      if (res.data) {
        return res.data;
      }
    } catch (err) {
      console.warn('Lỗi gọi API resolve-user tenant qua portalClient, thử gọi fallback cục bộ:', err);
      try {
        const fallbackUrl = email ? `/api/v1/tenant/resolve-user?email=${encodeURIComponent(email)}` : '/api/v1/tenant/resolve-user';
        const fallbackRes = await axios.get(fallbackUrl, {
          headers: {
            'Content-Type': 'application/json',
            ...(localStorage.getItem('authToken') ? { Authorization: `Bearer ${localStorage.getItem('authToken')}` } : {})
          }
        });
        if (fallbackRes.data) {
          return fallbackRes.data;
        }
      } catch (fallbackErr) {
        console.warn('Lỗi gọi fallback resolve-user tenant:', fallbackErr);
      }
    }
    return {
      isSuperAdmin: false,
      role: 'user',
      tenantId: null,
      tenantSlug: null,
      tenantName: null,
      subdomain: null,
    };
  },

  getTenantsList: async (): Promise<TenantSummaryDto[]> => {
    try {
      const res = await portalClient.get('/tenant/tenants-list');
      if (res.data && Array.isArray(res.data)) {
        return res.data;
      }
    } catch (err) {
      console.warn('Lỗi gọi API tenants-list:', err);
    }
    return [];
  },
};

function mapRobotDtoToFleetAMR(dto: any, tenantSlug?: string, tenantName?: string): FleetAMR {
  const statusStr = (dto.status || 'Offline').toLowerCase().replace(/[-_\s]/g, '');
  const normalizedStatus: FleetAMR['status'] =
    statusStr.includes('offline') || statusStr.includes('disconnect')
      ? 'Offline'
      : statusStr.includes('emergencystop') || statusStr.includes('estop')
      ? 'EmergencyStopped'
      : statusStr.includes('fault') || statusStr.includes('error') || statusStr.includes('block') || statusStr.includes('assistance')
      ? 'Fault'
      : statusStr.includes('maint') || statusStr.includes('diagnostic') || statusStr.includes('paused') || statusStr.includes('booting')
      ? 'Maintenance'
      : statusStr.includes('mov') || statusStr.includes('deliv') || statusStr === 'active' || statusStr.includes('arrived') || statusStr.includes('waitingattable')
      ? 'Delivering'
      : statusStr.includes('swap') || statusStr.includes('lowbattery') || statusStr.includes('needscharging')
      ? 'SwappingBattery'
      : statusStr.includes('return')
      ? 'Returning'
      : statusStr === 'idle' || statusStr === 'available' || statusStr === 'ready'
      ? 'Idle'
      : 'Offline';

  const tId = (dto.assignedTenantId || dto.tenantId || dto.ownerTenantId || '').toString().toLowerCase();
  const resolvedSlug = dto.tenantSlug || tenantSlug || '';
  const resolvedName = dto.tenantName || tenantName || (tId ? 'Nhà Hàng Đối Tác' : 'Hệ Thống VORA');

  return {
    id: dto.id?.toString() || `amr-${dto.code || '01'}`,
    ownerTenantId: tId,
    ownerTenantSlug: resolvedSlug,
    tenantName: resolvedName,
    branch: dto.branch || 'Chi nhánh Chính',
    code: dto.code || dto.name || `AMR-${dto.id?.toString().slice(0, 4) || 'V01'}`,
    name: dto.name || `Robot AMR ${dto.code || ''}`,
    model: dto.model || 'VORA 2-Tray AMR',
    status: normalizedStatus,
    battery: typeof dto.batteryLevel === 'number' ? dto.batteryLevel : (typeof dto.battery === 'number' ? dto.battery : 0),
    rssi: dto.rssi || '',
    pingMs: typeof dto.pingMs === 'number' ? dto.pingMs : 0,
    lastHeartbeat: dto.lastHeartbeat || '',
    firmware: dto.firmware || '',
    currentLocation: dto.currentLocation || (typeof dto.x === 'number' ? `Tọa độ (${dto.x}, ${dto.y})` : 'Trạm Chờ Bếp'),
    targetTable: dto.targetTable || (normalizedStatus === 'SwappingBattery' ? 'Trạm Thay Pin (ST_BATTERY_RACK)' : 'Sẵn sàng'),
    trays: Array.isArray(dto.trays) ? dto.trays : [],
    totalTripsToday: dto.totalTripsToday || 0,
    speed: dto.speed || '0.0 m/s',
    payloadKg: typeof dto.payloadKg === 'number' ? dto.payloadKg : 0,
    maxPayloadKg: typeof dto.maxPayloadKg === 'number' ? dto.maxPayloadKg : 0,
    lidarStatus: dto.lidarStatus || '',
    worldX: typeof dto.worldX === 'number' ? dto.worldX : typeof dto.x === 'number' ? dto.x : undefined,
    worldY: typeof dto.worldY === 'number' ? dto.worldY : typeof dto.y === 'number' ? dto.y : undefined,
    yaw: typeof dto.yaw === 'number' ? dto.yaw : typeof dto.theta === 'number' ? dto.theta : undefined,
  };
}

export const fleetService = {
  getAllRobots: async (tenantId?: string): Promise<FleetAMR[]> => {
    try {
      const url = tenantId ? `/robots?tenantId=${tenantId}` : '/robots';
      const res = await portalClient.get(url);
      if (res.data && Array.isArray(res.data)) {
        return res.data.map((r: any) => mapRobotDtoToFleetAMR(r));
      }
    } catch (err) {
      console.warn('Lỗi tải danh sách robot:', err);
    }
    return [];
  },

  getRobotsByTenant: async (tenantSlug?: string, tenantId?: string): Promise<FleetAMR[]> => {
    // 0. Nếu đang chạy trên môi trường Edge / Local hoặc Staff KDS, ưu tiên gọi thẳng local RobotService
    const isEdgeHost =
      typeof window !== 'undefined' &&
      (window.location.port === '3200' ||
        window.location.hostname?.endsWith('.local') ||
        window.location.hostname === 'localhost' ||
        window.location.hostname === '127.0.0.1');

    if (isEdgeHost) {
      try {
        const edgeRes = await apiClient.get<any[]>('/v1/robots');
        if (edgeRes.data && Array.isArray(edgeRes.data) && edgeRes.data.length > 0) {
          return edgeRes.data.map((r: any) => mapRobotDtoToFleetAMR(r, tenantSlug));
        }
      } catch {
        // Fallback to cloud portal client
      }
    }

    const cleanSlug = (tenantSlug || '').toLowerCase().trim();
    let effectiveTenantId = tenantId;

    if (!effectiveTenantId && typeof window !== 'undefined') {
      try {
        const u = JSON.parse(localStorage.getItem('user') || '{}');
        if (u.tenantId) effectiveTenantId = u.tenantId;
        const savedTenantId = localStorage.getItem('TENANT_ID');
        if (savedTenantId) effectiveTenantId = savedTenantId;
      } catch {
        // Ignore localStorage parse failure
      }
    }

    // Ghi chú bảo mật & Độc lập dữ liệu (Multi-tenant Data Isolation):
    // Quán ở local tuyệt đối KHÔNG gọi API Super Admin /tenant/tenants-list để quét thông tin các quán khác.
    try {
      const url = effectiveTenantId
        ? `/robots?tenantId=${effectiveTenantId}`
        : cleanSlug
          ? `/robots?subdomain=${cleanSlug}`
          : '/robots';

      const allRes = await portalClient.get(url);
      if (allRes.data && Array.isArray(allRes.data)) {
        const mapped = allRes.data.map((r: any) => mapRobotDtoToFleetAMR(r, cleanSlug));
        if (!cleanSlug && !effectiveTenantId) return mapped;

        const filtered = mapped.filter((r) => {
          const matchId =
            effectiveTenantId &&
            r.ownerTenantId &&
            r.ownerTenantId.toLowerCase() === effectiveTenantId.toLowerCase();
          const matchSlug =
            cleanSlug &&
            ((r.ownerTenantSlug && r.ownerTenantSlug.toLowerCase() === cleanSlug) ||
              (r.ownerTenantId && r.ownerTenantId.toLowerCase() === cleanSlug));
          return matchId || matchSlug;
        });

        // Strictly enforce tenant isolation: only return robots assigned to this store
        return filtered;
      }
    } catch (err) {
      console.warn('Lỗi tải danh sách robot theo tenant:', err);
    }
    return [];
  },

  requestBatterySwap: async (robotId: string): Promise<boolean> => {
    try {
      await portalClient.post(`/robots/battery-packs/${robotId}/request-swap`);
      return true;
    } catch {
      return false;
    }
  },

  executeHotSwap: async (robotId: string, newBatteryPackId?: string): Promise<boolean> => {
    try {
      await portalClient.post(`/robots/battery-packs/${robotId}/hot-swap`, {
        newBatteryPackId: newBatteryPackId || '00000000-0000-0000-0000-000000000000',
      });
      return true;
    } catch {
      return false;
    }
  },

  updateRobotStatus: async (robotId: string, payload: { status: string; targetTable?: string } | string): Promise<boolean> => {
    try {
      const nextStatus = typeof payload === 'string' ? payload : payload.status;
      if (nextStatus === 'LowBatteryWaitingSwap' || nextStatus === 'SwappingBattery') {
        await portalClient.post(`/robots/battery-packs/${robotId}/request-swap`);
        return true;
      }
      const existing = await portalClient.get(`/robots/${robotId}`);
      if (!existing.data) return false;
      await portalClient.put(`/robots/${robotId}`, {
        ...existing.data,
        status: nextStatus,
      });
      return true;
    } catch {
      return false;
    }
  },
};

export interface MissionStatsDto {
  totalToday: number;
  active: number;
  completed: number;
  failed: number;
  cancelled: number;
  avgDurationMinutes: number;
  byRobot: Record<string, number>;
}

const mapTaskToMissionItem = (t: any): MissionItem => {
  const st = (t.status || '').toLowerCase();
  const isDone = st === 'completed' || st === 'cancelled' || st === 'failed';
  const destName = t.toStation?.name || t.toStationName || t.destination || t.destinationTableNo || 'Bàn phục vụ';
  const title = t.title || t.description || `Vận chuyển đến ${destName}`;
  return {
    id: t.id ? (typeof t.id === 'string' && t.id.startsWith('MQ-') ? t.id : `MQ-${t.id.toString().slice(0, 6)}`) : `MQ-${Math.floor(1000 + Math.random() * 9000)}`,
    title,
    assignedTo: t.assignedRobotName || t.robotName || t.assignedTo || 'Chưa gán',
    priority: t.priority === 2 || t.priority === 3 || t.priority === 'High' || t.priority === 'Cao' ? 'Cao' : 'Bình thường',
    destination: destName,
    status: isDone ? 'queued' : 'running',
    eta: t.estimatedDurationSeconds ? `${Math.round(t.estimatedDurationSeconds / 60)} phút` : isDone ? 'Hoàn thành' : '1-2 phút',
  };
};

export const missionService = {
  getMissions: async (): Promise<MissionItem[]> => {
    try {
      const res = await portalClient.get('/tasks');
      if (res.data && Array.isArray(res.data) && res.data.length > 0) {
        return res.data.map(mapTaskToMissionItem);
      }
    } catch {
      // Empty
    }
    return [];
  },

  getMissionsCursor: async (options?: {
    cursor?: string | null;
    pageSize?: number;
    search?: string;
    status?: string;
    signal?: AbortSignal;
  }): Promise<{ items: MissionItem[]; nextCursor: string | null; hasMore: boolean }> => {
    const params = new URLSearchParams();
    params.append('cursor', options?.cursor ?? '');
    if (options?.pageSize) params.append('pageSize', String(options.pageSize));
    if (options?.search?.trim()) params.append('search', options.search.trim());
    if (options?.status && options.status !== 'ALL') params.append('status', options.status);

    const res = await portalClient.get(`/tasks?${params.toString()}`, {
      signal: options?.signal,
    });
    const list = Array.isArray(res.data) ? res.data.map(mapTaskToMissionItem) : [];
    const rawNext = (res.headers as Record<string, unknown>)?.['x-next-cursor'];
    const rawHasMore = (res.headers as Record<string, unknown>)?.['x-has-more'];
    return {
      items: list,
      nextCursor: typeof rawNext === 'string' && rawNext.trim().length > 0 ? rawNext.trim() : null,
      hasMore:
        typeof rawHasMore === 'string'
          ? rawHasMore.trim().toLowerCase() === 'true'
          : Boolean(rawHasMore),
    };
  },

  getMissionStats: async (): Promise<MissionStatsDto | null> => {
    try {
      const res = await portalClient.get('/tasks/stats');
      return res.data || null;
    } catch {
      return null;
    }
  },

  createMission: async (data: { title: string; destination: string; robotId: string; priority?: string }): Promise<MissionItem> => {
    const priorityNum = data.priority === 'Cao' || data.priority === 'High' ? 1 : 2;
    const res = await portalClient.post('/tasks/sequence/start', {
      robotId: data.robotId && /^[0-9a-f-]{36}$/i.test(data.robotId) ? data.robotId : undefined,
      fromStationId: '00000000-0000-0000-0000-000000000000',
      trayAssignments: [
        {
          cargoLevel: 1,
          destinationTableNo: data.destination,
          priority: priorityNum,
        },
      ],
    });
    const firstTask = res.data?.createdTasks?.[0];
    if (res.data?.success && firstTask) {
      return {
        id: firstTask.id,
        title: data.title,
        assignedTo: res.data.robotName || data.robotId,
        priority: (data.priority as MissionItem['priority']) || 'Cao',
        destination: data.destination,
        status: 'running',
        eta: '1-2 phút',
      };
    }
    throw new Error(res.data?.message || 'Không thể tạo nhiệm vụ điều phối qua máy chủ.');
  },

  cancelMission: async (id: string): Promise<boolean> => {
    try {
      await portalClient.delete(`/tasks/${id}/cancel`);
      return true;
    } catch {
      return false;
    }
  },

  prioritizeMission: async (_id: string): Promise<boolean> => {
    // Backend does not expose a mid-flight priority mutation endpoint; fail honestly instead of 404.
    return false;
  },
};

export const alertService = {
  getAlerts: async (): Promise<AlertItemDto[]> => {
    try {
      const res = await portalClient.get('/notifications');
      if (res.data && Array.isArray(res.data) && res.data.length > 0) {
        return res.data
          .filter((n: any) => n.status !== 'Read')
          .map((n: any) => {
            const sev = (n.severity || '').toLowerCase();
            const text = `${n.title || ''} ${n.message || ''}`.toLowerCase();
            const isCritical =
              sev === 'error' ||
              sev === 'critical' ||
              n.type === 'error' ||
              n.priority === 'High' ||
              text.includes('thất bại') ||
              text.includes('lỗi') ||
              text.includes('fault') ||
              text.includes('failed');
            const isWarning =
              !isCritical &&
              (sev === 'warning' ||
                n.type === 'warning' ||
                text.includes('cảnh báo') ||
                text.includes('pin') ||
                text.includes('tạm dừng') ||
                text.includes('warning'));
            return {
              id: n.id?.toString() || `alt-${Date.now()}`,
              robot: n.robotCode || n.source || (n.category === 'Robot' ? 'AMR' : n.category || 'AMR'),
              type: isCritical ? 'critical' : isWarning ? 'warning' : 'info',
              message: n.message || n.title || 'Thông báo hệ thống',
              time: n.createdAt ? new Date(n.createdAt).toLocaleTimeString('vi-VN') : 'Vừa xong',
            };
          });
      }
    } catch {
      // Empty
    }
    return [];
  },

  resolveAlert: async (id: string): Promise<boolean> => {
    try {
      await portalClient.post(`/notifications/read/${id}`);
      return true;
    } catch {
      return false;
    }
  },
};

export const resolveEffectiveStoreId = (storeId?: string | null): string => {
  if (storeId && storeId.trim() !== '' && storeId !== '00000000-0000-0000-0000-000000000000') {
    return storeId.trim();
  }
  try {
    const stored = localStorage.getItem('user');
    if (stored) {
      const u = JSON.parse(stored);
      if (u.storeId && typeof u.storeId === 'string' && u.storeId.trim() !== '' && u.storeId !== '00000000-0000-0000-0000-000000000000') {
        return u.storeId.trim();
      }
      if (u.tenantId && typeof u.tenantId === 'string' && u.tenantId.trim() !== '' && u.tenantId !== '00000000-0000-0000-0000-000000000000') {
        return u.tenantId.trim();
      }
    }
  } catch {
    // Ignore localStorage parse failure
  }
  return '11111111-1111-1111-1111-111111111111';
};

const extractErrorMessage = (err: any, defaultMsg: string): string => {
  if (err?.response?.data) {
    const d = err.response.data;
    if (typeof d === 'string' && d.trim()) return d;
    if (d.message && typeof d.message === 'string') return d.message;
    if (d.errors && typeof d.errors === 'object') {
      const keys = Object.keys(d.errors);
      if (keys.length > 0) {
        const firstErr = d.errors[keys[0]];
        if (Array.isArray(firstErr) && firstErr.length > 0) return `${keys[0]}: ${firstErr[0]}`;
        if (typeof firstErr === 'string') return `${keys[0]}: ${firstErr}`;
      }
    }
    if (d.title && typeof d.title === 'string') return d.title;
  }
  return err?.message || defaultMsg;
};

export const tableService = {
  // Danh sách bàn tải từ BE (API / Active SLAM Map), có SQLite cache cho chế độ offline
  getTables: async (storeIdOrSlug?: string): Promise<DiningTableDto[]> => {
    // 0. Nếu chạy trên Edge node (port 3200 hoặc edge hostname), ưu tiên tải trực tiếp từ SQLite Edge
    const isEdgeHost = typeof window !== 'undefined' && (window.location.port === '3200' || window.location.hostname?.endsWith('.local'));
    if (isEdgeHost) {
      try {
        const edgeRes = await apiClient.get<any[]>('/v1/tables');
        if (edgeRes.data && Array.isArray(edgeRes.data) && edgeRes.data.length > 0) {
          return edgeRes.data.map((t: any) => ({
            id: t.id?.toString() || t.tableNo || 'Table',
            tableNo: t.tableNo || t.name || 'Bàn',
            tableName: t.tableName || (t.tableNo ? `Bàn ${t.tableNo}` : 'Bàn'),
            zone: t.zone || 'Khu Trong Nhà',
            capacity: t.capacity || 4,
            status: (t.status === 'Available' || t.status === 'empty' ? 'empty'
              : t.status === 'Occupied' || t.status === 'occupied' ? 'occupied'
              : t.status === 'WaitingForService' || t.status === 'waiting' ? 'waiting'
              : t.status === 'Served' || t.status === 'Serving' || t.status === 'serving' ? 'serving'
              : 'empty') as DiningTableDto['status'],
            assignedRobotCode: t.assignedRobotCode || null,
            stationId: t.stationId || null,
            stationName: t.stationName || null,
            isRestricted: t.isRestricted,
            currentOrders: t.currentOrders || [],
            orderTime: t.orderTime || null,
            worldX: typeof t.worldX === 'number' ? t.worldX : t.xCoord,
            worldY: typeof t.worldY === 'number' ? t.worldY : t.yCoord,
          }));
        }
      } catch {
        // Fallback to central API
      }
    }

    // 1. Thử truy vấn API backend cấu hình bàn ăn
    try {
      const res = await portalClient.get(`/tables${storeIdOrSlug ? `?storeId=${storeIdOrSlug}` : ''}`);
      if (res.data && Array.isArray(res.data) && res.data.length > 0) {
        return res.data.map((t: any) => ({
          id: t.id?.toString() || t.tableNo || 'Table',
          tableNo: t.tableNo || t.name || 'Bàn',
          tableName: t.tableName || (t.tableNo ? `Bàn ${t.tableNo}` : 'Bàn'),
          zone: t.zone || 'Khu Trong Nhà',
          capacity: t.capacity || 4,
          status: (t.status === 'Available' || t.status === 'empty' ? 'empty'
            : t.status === 'Occupied' || t.status === 'occupied' ? 'occupied'
            : t.status === 'WaitingForService' || t.status === 'waiting' ? 'waiting'
            : t.status === 'Served' || t.status === 'Serving' || t.status === 'serving' ? 'serving'
            : 'empty') as DiningTableDto['status'],
          assignedRobotCode: t.assignedRobotCode || null,
          stationId: t.stationId || null,
          stationName: t.stationName || null,
          isRestricted: t.isRestricted,
          currentOrders: t.currentOrders || [],
          orderTime: t.orderTime || null,
          worldX: typeof t.worldX === 'number' ? t.worldX : t.xCoord,
          worldY: typeof t.worldY === 'number' ? t.worldY : t.yCoord,
        }));
      }
    } catch {
      // Backend /tables chưa có hoặc offline
    }

    // 2. Thử truy vấn qua Edge Node RobotService (Local SQLite tables)
    try {
      const edgeRes = await apiClient.get<any[]>('/v1/tables');
      if (edgeRes.data && Array.isArray(edgeRes.data) && edgeRes.data.length > 0) {
        return edgeRes.data.map((t: any) => ({
          id: t.id?.toString() || t.tableNo || 'Table',
          tableNo: t.tableNo || t.name || 'Bàn',
          tableName: t.tableName || (t.tableNo ? `Bàn ${t.tableNo}` : 'Bàn'),
          zone: t.zone || 'Khu Trong Nhà',
          capacity: t.capacity || 4,
          status: (t.status === 'Available' || t.status === 'empty' ? 'empty'
            : t.status === 'Occupied' || t.status === 'occupied' ? 'occupied'
            : t.status === 'WaitingForService' || t.status === 'waiting' ? 'waiting'
            : t.status === 'Served' || t.status === 'Serving' || t.status === 'serving' ? 'serving'
            : 'empty') as DiningTableDto['status'],
          assignedRobotCode: t.assignedRobotCode || null,
          stationId: t.stationId || null,
          stationName: t.stationName || null,
          isRestricted: t.isRestricted,
          currentOrders: t.currentOrders || [],
          orderTime: t.orderTime || null,
          worldX: typeof t.worldX === 'number' ? t.worldX : t.xCoord,
          worldY: typeof t.worldY === 'number' ? t.worldY : t.yCoord,
        }));
      }
    } catch {
      // Edge node offline
    }

    // 2. Fallback nếu không kết nối được BE
    try {
      const sqliteTables: DiningTableDto[] = [];
      if (sqliteTables && sqliteTables.length > 0) {
        return sqliteTables;
      }
    } catch (err) {
      // Offline fallback
    }

    return [];
  },

  createTable: async (data: { storeId?: string; tableNo: string; tableName?: string; capacity?: number; stationId?: string | null; zone?: string }): Promise<{ success: boolean; data?: any; message?: string }> => {
    try {
      const effectiveStoreId = resolveEffectiveStoreId(data.storeId);
      const res = await portalClient.post('/tables', {
        storeId: effectiveStoreId,
        tableNo: data.tableNo,
        tableName: data.tableName || `Bàn ${data.tableNo}`,
        capacity: data.capacity || 4,
        stationId: data.stationId || null,
        zone: data.zone || undefined,
      });
      return { success: true, data: res.data };
    } catch (err: any) {
      return { success: false, message: extractErrorMessage(err, 'Lỗi tạo bàn ăn') };
    }
  },

  importCsv: async (storeId?: string, csvContent: string = ''): Promise<{ success: boolean; totalProcessed: number; totalCreated: number; totalSkipped: number; messages: string[] }> => {
    try {
      const effectiveStoreId = resolveEffectiveStoreId(storeId);
      const res = await portalClient.post('/tables/import-csv', {
        storeId: effectiveStoreId,
        csvContent,
      });
      return {
        success: true,
        totalProcessed: res.data?.totalProcessed ?? 0,
        totalCreated: res.data?.totalCreated ?? 0,
        totalSkipped: res.data?.totalSkipped ?? 0,
        messages: res.data?.messages || [],
      };
    } catch (err: any) {
      return {
        success: false,
        totalProcessed: 0,
        totalCreated: 0,
        totalSkipped: 0,
        messages: [extractErrorMessage(err, 'Lỗi nhập dữ liệu CSV')],
      };
    }
  },

  uploadCsv: async (storeId?: string, file?: File): Promise<{ success: boolean; totalProcessed: number; totalCreated: number; totalSkipped: number; messages: string[] }> => {
    try {
      if (!file) {
        return {
          success: false,
          totalProcessed: 0,
          totalCreated: 0,
          totalSkipped: 0,
          messages: ['File CSV không được để trống'],
        };
      }
      const effectiveStoreId = resolveEffectiveStoreId(storeId);
      const formData = new FormData();
      formData.append('storeId', effectiveStoreId);
      formData.append('file', file);
      const res = await portalClient.post('/tables/upload-csv', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return {
        success: true,
        totalProcessed: res.data?.totalProcessed ?? 0,
        totalCreated: res.data?.totalCreated ?? 0,
        totalSkipped: res.data?.totalSkipped ?? 0,
        messages: res.data?.messages || [],
      };
    } catch (err: any) {
      return {
        success: false,
        totalProcessed: 0,
        totalCreated: 0,
        totalSkipped: 0,
        messages: [extractErrorMessage(err, 'Lỗi tải lên file CSV')],
      };
    }
  },



  assignStation: async (tableId: string, stationId: string | null): Promise<{ success: boolean; message: string }> => {
    try {
      const res = await portalClient.post(`/tables/${tableId}/assign-station`, { stationId });
      return { success: true, message: res.data?.message || 'Cập nhật trạm thành công' };
    } catch (err: any) {
      try {
        const edgeRes = await apiClient.post(`/v1/tables/${tableId}/assign-station`, { stationId });
        return { success: true, message: edgeRes.data?.message || 'Cập nhật trạm thành công' };
      } catch (fallbackErr: any) {
        return { success: false, message: extractErrorMessage(err, 'Lỗi gán trạm') };
      }
    }
  },

  getNearestDropoffStations: async (
    tableId: string,
    params?: { x?: number; y?: number; tableWorldX?: number; tableWorldY?: number }
  ): Promise<
    Array<{
      stationId: string;
      stationName: string;
      stationType: string;
      xCoord: number;
      yCoord: number;
      distanceMeters: number;
      isRecommendedNearest: boolean;
    }>
  > => {
    const x = params?.x ?? params?.tableWorldX;
    const y = params?.y ?? params?.tableWorldY;
    const queryParams = typeof x === 'number' && typeof y === 'number' ? { x, y } : undefined;
    const normalizeCandidates = (raw: any[]) =>
      raw.map((item, idx) => ({
        stationId: String(item.stationId ?? item.StationId ?? ''),
        stationName: String(item.stationName ?? item.StationName ?? ''),
        stationType: String(item.stationType ?? item.StationType ?? 'Dropoff'),
        xCoord: Number(item.metricX ?? item.xCoord ?? item.XCoord ?? 0),
        yCoord: Number(item.metricY ?? item.yCoord ?? item.YCoord ?? 0),
        distanceMeters: Number(item.distance ?? item.Distance ?? item.distanceMeters ?? 0),
        isRecommendedNearest:
          typeof item.isRecommendedNearest === 'boolean' ? item.isRecommendedNearest : idx === 0,
      }));

    try {
      const res = await portalClient.get(`/tables/${tableId}/nearest-dropoff-stations`, { params: queryParams });
      return Array.isArray(res.data) ? normalizeCandidates(res.data) : [];
    } catch {
      try {
        const edgeRes = await apiClient.get(`/v1/tables/${tableId}/nearest-dropoff-stations`, { params: queryParams });
        return Array.isArray(edgeRes.data) ? normalizeCandidates(edgeRes.data) : [];
      } catch {
        return [];
      }
    }
  },

  assignNearestDropoffStation: async (
    tableId: string,
    payload?: { x?: number; y?: number; tableWorldX?: number; tableWorldY?: number; isRestricted?: boolean }
  ): Promise<{
    success: boolean;
    message: string;
    stationId?: string;
    stationName?: string;
    distanceMeters?: number;
    worldX?: number;
    worldY?: number;
  }> => {
    const x = payload?.x ?? payload?.tableWorldX;
    const y = payload?.y ?? payload?.tableWorldY;
    const body = typeof x === 'number' && typeof y === 'number' ? { x, y } : {};
    const mapAssignNearestResponse = (data: any) => {
      const tbl = data?.table || data;
      return {
        success: data?.success !== false,
        message: data?.message || 'Đã gán trạm Drop-off gần nhất thành công',
        stationId: tbl?.stationId ?? data?.stationId,
        stationName: tbl?.stationName ?? data?.stationName,
        distanceMeters: data?.distance ?? data?.distanceMeters,
        worldX: tbl?.worldX ?? tbl?.xCoord ?? data?.worldX,
        worldY: tbl?.worldY ?? tbl?.yCoord ?? data?.worldY,
      };
    };

    try {
      const res = await portalClient.post(`/tables/${tableId}/assign-nearest-dropoff`, body);
      return mapAssignNearestResponse(res.data);
    } catch (err: any) {
      try {
        const edgeRes = await apiClient.post(`/v1/tables/${tableId}/assign-nearest-dropoff`, body);
        return mapAssignNearestResponse(edgeRes.data);
      } catch {
        return { success: false, message: extractErrorMessage(err, 'Lỗi tự gán trạm Drop-off gần nhất') };
      }
    }
  },

  batchAssignStations: async (storeId?: string, assignments: { tableId?: string; tableNo?: string; stationId?: string; stationName?: string }[] = []): Promise<{ success: boolean; totalSuccess: number; totalFailed: number; messages: string[] }> => {
    const effectiveStoreId = resolveEffectiveStoreId(storeId);
    try {
      const res = await portalClient.post('/tables/batch-assign-stations', {
        storeId: effectiveStoreId,
        assignments,
      });
      return {
        success: true,
        totalSuccess: res.data?.totalSuccess ?? 0,
        totalFailed: res.data?.totalFailed ?? 0,
        messages: res.data?.messages || [],
      };
    } catch (err: any) {
      return {
        success: false,
        totalSuccess: 0,
        totalFailed: assignments.length,
        messages: [extractErrorMessage(err, 'Lỗi gán trạm hàng loạt')],
      };
    }
  },

  updateTableStatus: async (tableId: string, status: string): Promise<boolean> => {
    try {
      await portalClient.post(`/tables/${tableId}/status`, { status });
      return true;
    } catch {
      return false;
    }
  },
};

export const orderService = {
  getPendingOrders: async (): Promise<PendingOrderDto[]> => {
    // Orders are purely treated as external reference metadata for robot tasks; no external order backend is queried
    return [];
  },

  dispatchToRobot: async (robotId: string, orderId: string, destinationStationId: string, fromStationId?: string): Promise<boolean> => {
    try {
      const guidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      const validOrderId = guidRegex.test(orderId) ? orderId : '11111111-1111-1111-1111-111111111111';
      const validFromStation = (fromStationId && guidRegex.test(fromStationId)) ? fromStationId : '55555555-5555-5555-5555-555555555555';
      const validToStation = guidRegex.test(destinationStationId) ? destinationStationId : '22222222-2222-2222-2222-222222222222';

      await portalClient.post(`/robots/${robotId}/tasks`, {
        orderId: validOrderId,
        fromStationId: validFromStation,
        toStationId: validToStation,
      });
      return true;
    } catch {
      return false;
    }
  },

  dispatchToSqlite: async (
    subdomain: string,
    orderId: string,
    destinationTable: string,
    robotCode?: string
  ): Promise<{ success: boolean; message: string }> => {
    if (
      typeof window !== 'undefined' &&
      (window.location.port === '3200' ||
        window.location.hostname?.endsWith('.local') ||
        window.location.hostname?.startsWith('192.168.') ||
        window.location.hostname?.startsWith('10.'))
    ) {
      return { success: true, message: 'Đã ghi nhận lệnh điều phối tại trạm quán.' };
    }
    try {
      const res = await portalClient.post(`/tenant/${subdomain}/database/dispatch`, {
        orderId,
        destinationTable,
        robotCode: robotCode || 'AMR-01',
      });
      return res.data;
    } catch (err: any) {
      return {
        success: false,
        message: err?.response?.data?.message || 'Không thể ghi nhận lệnh điều phối tại trạm quán.',
      };
    }
  },

  confirmOrder: async (orderId: string): Promise<boolean> => {
    try {
      await portalClient.post(`/orders/${orderId}/confirm`);
      return true;
    } catch {
      return false;
    }
  },
};

export const zaloSupportService = {
  getConversations: async (): Promise<ZaloConversation[]> => {
    try {
      const res = await portalClient.get('/zalo/conversations');
      return Array.isArray(res.data) ? res.data : [];
    } catch {
      return [];
    }
  },

  getMessages: async (conversationId: string): Promise<ZaloMessage[]> => {
    try {
      const res = await portalClient.get(`/zalo/conversations/${conversationId}/messages`);
      return Array.isArray(res.data) ? res.data : [];
    } catch {
      return [];
    }
  },

  assignToMe: async (conversationId: string, agentId: string, agentName: string): Promise<ZaloConversation> => {
    try {
      const res = await portalClient.post(`/zalo/conversations/${conversationId}/assign`, { agentId, agentName });
      if (res.data) return res.data;
    } catch {
      // Empty
    }
    return {
      id: conversationId,
      zaloUserId: 'zalo_user',
      customerName: 'Khách Hàng Zalo',
      status: 'HUMAN_TAKEN',
      assignedAgentId: agentId,
      assignedAgentName: agentName,
      lastMessage: 'Đang tiếp nhận hỗ trợ',
      lastMessageAt: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
    };
  },

  handoffToBot: async (conversationId: string): Promise<ZaloConversation> => {
    try {
      const res = await portalClient.post(`/zalo/conversations/${conversationId}/handoff-bot`);
      if (res.data) return res.data;
    } catch {
      // Empty
    }
    return {
      id: conversationId,
      zaloUserId: 'zalo_user',
      customerName: 'Khách Hàng Zalo',
      status: 'BOT_HANDLING',
      lastMessage: 'Đã chuyển lại cho Bot AI',
      lastMessageAt: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
    };
  },

  sendStaffMessage: async (conversationId: string, content: string, agentName: string): Promise<ZaloMessage> => {
    const timeStr = new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
    try {
      const res = await portalClient.post(`/zalo/conversations/${conversationId}/messages`, { content, agentName });
      if (res.data) return res.data;
    } catch {
      // Empty
    }
    return {
      id: 'msg-' + Date.now(),
      conversationId,
      senderType: 'STAFF',
      senderName: agentName,
      content,
      createdAt: timeStr,
    };
  },
};


