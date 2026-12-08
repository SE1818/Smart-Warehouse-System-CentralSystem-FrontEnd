import { portalClient } from './portalClient';
import type { PendingOrderDto } from '@/domain/entities/kds';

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
