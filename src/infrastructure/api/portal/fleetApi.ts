import apiClient from '@/infrastructure/http/apiClient';
import { portalClient } from './portalClient';
import { mapRobotDtoToFleetAMR } from './tenantApi';
import type { FleetAMR } from '@/domain/entities/robot';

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
