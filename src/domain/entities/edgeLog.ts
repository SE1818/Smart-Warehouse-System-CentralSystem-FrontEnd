export type EdgeRobotLogCategoryKey =
  | 'All'
  | 'Transfer'
  | 'Command'
  | 'TableTransfer'
  | 'StatusHistory'
  | 'DeviceResponse';

export interface EdgeTransferLogItem {
  id: string;
  transferRequestId: string;
  robotId: string;
  robotName?: string | null;
  destinationTableNo?: string | null;
  statusResult: string;
  errorNotes?: string | null;
  startedAt: string;
  finishedAt?: string | null;
  createdBy?: string | null;
  createdAt: string;
}

export interface EdgeCommandLogItem {
  id: string;
  commandId: string;
  robotId?: string | null;
  robotName?: string | null;
  commandType: string;
  executionResult: string;
  executionTimeMs?: number | null;
  parametersJson?: string | null;
  responseDataJson?: string | null;
  createdBy?: string | null;
  createdAt: string;
}

export interface EdgeTableTransferLogItem {
  id: string;
  storeId: string;
  orderId?: string | null;
  fromTableNo: string;
  toTableNo: string;
  reason: string;
  notes?: string | null;
  createdBy?: string | null;
  createdAt: string;
}

export interface EdgeStatusHistoryLogItem {
  id: string;
  transferRequestId: string;
  robotId?: string | null;
  robotName?: string | null;
  destinationTableNo?: string | null;
  previousStatus?: string | null;
  newStatus: string;
  notes?: string | null;
  createdBy?: string | null;
  createdAt: string;
}

export interface EdgeDeviceResponseLogItem {
  id: string;
  transferRequestId: string;
  robotId: string;
  robotName?: string | null;
  status: string;
  currentX?: number | null;
  currentY?: number | null;
  batteryAtResponse?: number | null;
  responseDataJson?: string | null;
  createdBy?: string | null;
  createdAt: string;
}

export interface EdgeRobotLogsPayload {
  transferLogs: EdgeTransferLogItem[];
  commandLogs: EdgeCommandLogItem[];
  tableTransferLogs: EdgeTableTransferLogItem[];
  statusHistoryLogs: EdgeStatusHistoryLogItem[];
  deviceResponseLogs: EdgeDeviceResponseLogItem[];
}

export interface EdgeRobotLogsQueryParams {
  category?: EdgeRobotLogCategoryKey;
  robotId?: string;
  status?: string;
  search?: string;
  limit?: number;
}

export interface EdgeRobotLogsCursorQueryParams {
  category: Exclude<EdgeRobotLogCategoryKey, 'All'>;
  robotId?: string;
  status?: string;
  search?: string;
  cursor?: string | null;
  pageSize?: number;
  signal?: AbortSignal;
}

export interface EdgeRobotLogsCursorResult {
  payload: EdgeRobotLogsPayload;
  nextCursor: string | null;
  hasMore: boolean;
}

export interface EdgeSyncRequest {
  requestId: string;
  dataType: 'all' | 'robots' | 'map' | 'transfer_logs' | 'waypoints' | 'sqlite_dump';
  requester?: string;
  timestamp: string;
}

export interface EdgeSyncResponse {
  requestId: string;
  edgeNodeCode: string;
  tenantSlug: string;
  dataType: string;
  status: 'success' | 'error';
  recordCount: number;
  data: any;
  sqliteDumpBase64?: string;
  syncedAt: string;
  errorMessage?: string;
}

export type SyncConnectionState = 'connected' | 'connecting' | 'disconnected';

export interface StoragePersistenceInfo {
  isPersisted: boolean;
  quotaBytes: number;
  usageBytes: number;
  isEncrypted: boolean;
}

export interface SqliteDbStats {
  robotsCount: number;
  hasMap: boolean;
  mapName?: string;
  waypointsCount: number;
  hasMqttWaypoints: boolean;
  tablesCount: number;
  transferLogsCount: number;
  dbSizeBytes: number;
  lastUpdated: string;
  isPersisted?: boolean;
  isEncrypted?: boolean;
  storageQuotaBytes?: number;
  storageUsageBytes?: number;
}

export interface SqliteAuditEntry {
  id: string;
  action: string;
  requestedBy: string;
  status: string;
  details?: string;
  timestamp: string;
}
