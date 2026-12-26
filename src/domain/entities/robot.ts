export interface Robot {
  id: string;
  name: string;
  x: number;
  y: number;
  metricX?: number;
  metricY?: number;
  yaw?: number;
  battery: number;
  status:
    | 'Idle'
    | 'Moving'
    | 'Arrived'
    | 'LowBatteryWaitingSwap'
    | 'SwappingBattery'
    | 'Maintenance'
    | 'EmergencyStopped'
    | 'Error'
    | 'Offline';
  currentAreaId?: string;
  destination?: string;
  timestamp?: string;
  transitLatencyMs?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface MonitorRobot extends Robot {
  currentX: number;
  currentY: number;
  batteryLevel: number;
  ipAddress?: string;
  hardwareState?: string;
  isOnline?: boolean;
  dispatchReady?: boolean;
  dispatchBlockReason?: string;
  motionLocked?: boolean;
  emergencyStopped?: boolean;
  errorReason?: string | null;
  localizationValid?: boolean;
  socValid?: boolean;
  voltageValid?: boolean;
  voltage?: number | null;
}

export interface RobotFleetItem {
  id: string;
  code: string;
  name: string;
  status: 'Idle' | 'Delivering' | 'SwappingBattery' | 'Offline';
  battery: number;
  currentZone: string;
  dockNumber?: number;
}

export interface FleetAMR {
  id: string;
  ownerTenantId: string;
  ownerTenantSlug: string;
  tenantName: string;
  branch: string;
  code: string;
  name: string;
  model: string;
  status:
    | 'Delivering'
    | 'Idle'
    | 'SwappingBattery'
    | 'Returning'
    | 'Maintenance'
    | 'Offline'
    | 'EmergencyStopped'
    | 'Fault';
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

export interface AMRNode {
  id: string;
  robotGuid?: string;
  code?: string;
  name: string;
  status: 'Active' | 'Moving' | 'Idle' | 'SwappingBattery' | 'Alert' | 'Maintenance' | 'Offline';
  hardwareState?: string;
  isOnline?: boolean;
  dispatchReady?: boolean;
  motionLocked?: boolean;
  emergencyStopped?: boolean;
  errorReason?: string | null;
  socValid?: boolean;
  voltageValid?: boolean;
  voltage?: number | null;
  localizationValid?: boolean;
  poseValid?: boolean;
  lastHeartbeatAt?: string | null;
  lastTelemetryAt?: string | null;
  battery: number;
  x: number;
  y: number;
  targetX?: number;
  targetY?: number;
  mission: string;
  speed: string;
  payload: string;
}

export interface AlertItem {
  id: string;
  robot: string;
  type: 'critical' | 'warning' | 'info';
  message: string;
  time: string;
  resolved?: boolean;
}

export interface MissionQueueItem {
  id: string;
  title: string;
  assignedTo: string;
  priority: 'Cao' | 'Bình thường' | 'Thấp';
  destination: string;
  status: 'running' | 'queued';
  eta: string;
}

export interface Area {
  id: string;
  name: string;
  level: number;
  mapUrl?: string | null;
  description?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export type StationType =
  | 'Kitchen'
  | 'DiningTable'
  | 'ChargingDock'
  | 'Standby'
  | 'Pickup'
  | 'Dropoff'
  | 'Charging';

export type StationStatus = 'Available' | 'Occupied' | 'Maintenance' | 'Disabled';

export interface Station {
  id: string;
  name: string;
  stationType: StationType;
  xCoord: number;
  yCoord: number;
  metricX?: number | null;
  metricY?: number | null;
  areaId: string;
  status?: StationStatus;
  createdAt?: string;
  updatedAt?: string;
}

export interface MoveRequest {
  x: number;
  y: number;
}

export interface StatusRequest {
  status: 'Idle' | 'Moving' | 'SwappingBattery' | 'Error' | 'Offline';
}

export interface FulfillmentRequest {
  orderId: string;
  robotId: string;
}

export interface LogTransfer {
  id: string;
  transferRequestId: string;
  robotId: string;
  statusResult: string;
  errorNotes: string | null;
  startedAt: string;
  finishedAt: string | null;
  createdAt: string;
}

export interface Order {
  id: string;
  tableId?: string;
  tableNo?: string;
  storeId?: string;
  totalAmount?: number;
  status: string;
  createdAt: string;
  updatedAt?: string;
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

export interface RobotConnection {
  robotId: string;
  name: string;
  ip: string;
  status: 'Idle' | 'Moving' | 'SwappingBattery' | 'Offline' | 'Fault';
  battery: number;
  x: number;
  y: number;
  lastSeen: string;
}

export interface CommandLog {
  commandId: string;
  robotId: string;
  commandType: string;
  parameters: Record<string, unknown>;
  status: string;
  createdAt: string;
}
