import { portalClient } from './portalClient';
import type { AlertItemDto } from '@/domain/entities/kds';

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
