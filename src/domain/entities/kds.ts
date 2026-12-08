export interface TrayItem {
  dishName: string;
  qty: number;
  note?: string;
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

export type MissionPhase = 'idle' | 'moving' | 'arrived' | 'returning';

export interface ActiveSequenceLeg {
  cargoLevel: number;
  tableNo: string;
  orderId: string;
  status: 'pending' | 'delivering' | 'completed';
  taskId: string;
  deliveryId?: string;
  tableId?: string;
  arrivalToken?: string;
}

export interface ActiveSequence {
  sequenceId: string;
  robotId?: string;
  missionId?: string;
  robotCode: string;
  robotName: string;
  currentLegIndex: number;
  legs: ActiveSequenceLeg[];
  status: 'in_progress' | 'completed';
  startTime: string;
}

export interface SelectedTaskDetail {
  taskId: string;
  missionId: string;
  legIndex: number;
  trayLevel: 1 | 2;
  tableNo: string;
  stationName?: string;
  robotCode: string;
  orderId?: string;
  status: string;
  workflowStep: number;
  time?: string;
  isLive: boolean;
}

export interface RerouteConflictModalState {
  isOpen: boolean;
  taskId: string;
  oldTableNo: string;
  newTableNo: string;
  newStationId: string;
}

export interface AssistedDropoffAlert {
  robotId?: string;
  robotName?: string;
  taskId: string;
  orderId?: string;
  stagingStationName: string;
  destinationTableNo: string;
  cargoLevel: number;
}

export interface RecentSqliteTask {
  taskId: string;
  orderId: string;
  destination: string;
  robotCode: string;
  status: string;
  time: string;
  rawTask?: any;
}

export interface PendingOrderDto {
  id: string;
  orderNumber: string;
  tableNo: string;
  items: { dishName: string; qty: number; note?: string }[];
  status: string;
  createdAt: string;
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

export interface MissionStatsDto {
  totalToday: number;
  active: number;
  completed: number;
  failed: number;
  cancelled: number;
  avgDurationMinutes: number;
  byRobot: Record<string, number>;
}

export interface AlertItemDto {
  id: string;
  robot: string;
  type: 'critical' | 'warning' | 'info';
  message: string;
  time: string;
  resolved?: boolean;
}
