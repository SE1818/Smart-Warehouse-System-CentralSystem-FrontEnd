import apiClient from '@/infrastructure/http/apiClient';
import type { DiningTableDto } from '@/domain/entities/table';
import { portalClient, resolveEffectiveStoreId, extractErrorMessage } from './portalClient';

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
