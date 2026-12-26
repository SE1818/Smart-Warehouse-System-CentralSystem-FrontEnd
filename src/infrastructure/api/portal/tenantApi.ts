import apiClient from '@/infrastructure/http/apiClient';
import { portalClient } from './portalClient';
import type { TenantSummaryDto, UserTenantResolutionDto } from '@/domain/entities/tenant';
import type { FleetAMR } from '@/domain/entities/robot';

const isValidTenantResolution = (data: unknown): data is UserTenantResolutionDto => {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return false;
  }
  const obj = data as Record<string, unknown>;
  return (
    'tenantName' in obj ||
    'tenantSlug' in obj ||
    'tenantId' in obj ||
    'isSuperAdmin' in obj ||
    'role' in obj
  );
};

export const tenantService = {
  resolveUserTenant: async (email?: string): Promise<UserTenantResolutionDto> => {
    try {
      const url = email ? `/tenant/resolve-user?email=${encodeURIComponent(email)}` : '/tenant/resolve-user';
      const res = await portalClient.get(url);
      if (isValidTenantResolution(res.data)) {
        return res.data;
      }
    } catch (err) {
      console.warn('Lỗi gọi API resolve-user tenant qua portalClient, thử gọi fallback qua apiClient:', err);
    }

    try {
      const fallbackUrl = email ? `/v1/tenant/resolve-user?email=${encodeURIComponent(email)}` : '/v1/tenant/resolve-user';
      const fallbackRes = await apiClient.get(fallbackUrl);
      if (isValidTenantResolution(fallbackRes.data)) {
        return fallbackRes.data;
      }
    } catch (fallbackErr) {
      console.warn('Lỗi gọi fallback resolve-user tenant:', fallbackErr);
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

export function mapRobotDtoToFleetAMR(dto: any, tenantSlug?: string, tenantName?: string): FleetAMR {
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

  // Single-source float meters from REST snapshot (never mix levels, never fall back to rounded integer currentX/currentY)
  const hasTopMetric = typeof dto.metricX === 'number' && Number.isFinite(dto.metricX) && typeof dto.metricY === 'number' && Number.isFinite(dto.metricY);
  const hasRtMetric = !hasTopMetric && typeof dto.runtimeState?.metricX === 'number' && Number.isFinite(dto.runtimeState.metricX) && typeof dto.runtimeState?.metricY === 'number' && Number.isFinite(dto.runtimeState.metricY);
  const hasWorldMetric = !hasTopMetric && !hasRtMetric && typeof dto.worldX === 'number' && Number.isFinite(dto.worldX) && typeof dto.worldY === 'number' && Number.isFinite(dto.worldY);
  const resolvedWorldX = hasTopMetric ? dto.metricX : hasRtMetric ? dto.runtimeState.metricX : hasWorldMetric ? dto.worldX : undefined;
  const resolvedWorldY = hasTopMetric ? dto.metricY : hasRtMetric ? dto.runtimeState.metricY : hasWorldMetric ? dto.worldY : undefined;
  const resolvedYaw = hasTopMetric
    ? (typeof dto.yaw === 'number' && Number.isFinite(dto.yaw) ? dto.yaw : undefined)
    : hasRtMetric
      ? (typeof dto.runtimeState?.yaw === 'number' && Number.isFinite(dto.runtimeState.yaw) ? dto.runtimeState.yaw : undefined)
      : (typeof dto.yaw === 'number' && Number.isFinite(dto.yaw) ? dto.yaw : typeof dto.theta === 'number' && Number.isFinite(dto.theta) ? dto.theta : undefined);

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
    currentLocation: dto.currentLocation || (resolvedWorldX !== undefined ? `Tọa độ (${resolvedWorldX.toFixed(2)}m, ${resolvedWorldY.toFixed(2)}m)` : 'Trạm Chờ Bếp'),
    targetTable: dto.targetTable || (normalizedStatus === 'SwappingBattery' ? 'Trạm Thay Pin (ST_BATTERY_RACK)' : 'Sẵn sàng'),
    trays: Array.isArray(dto.trays) ? dto.trays : [],
    totalTripsToday: dto.totalTripsToday || 0,
    speed: dto.speed || '0.0 m/s',
    payloadKg: typeof dto.payloadKg === 'number' ? dto.payloadKg : 0,
    maxPayloadKg: typeof dto.maxPayloadKg === 'number' ? dto.maxPayloadKg : 0,
    lidarStatus: dto.lidarStatus || '',
    worldX: resolvedWorldX,
    worldY: resolvedWorldY,
    yaw: resolvedYaw,
  };
}
