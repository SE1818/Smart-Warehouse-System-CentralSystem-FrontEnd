import { portalClient } from './portalClient';
import type { MissionItem, MissionStatsDto } from '@/domain/entities/kds';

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
