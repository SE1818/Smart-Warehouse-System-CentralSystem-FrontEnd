export interface Robot {
  id: string;
  name: string;
  x: number;
  y: number;
  yaw?: number;
  battery: number;
  status: 'Idle' | 'Moving' | 'Arrived' | 'LowBatteryWaitingSwap' | 'SwappingBattery' | 'Maintenance' | 'EmergencyStopped' | 'Error' | 'Offline';
  currentAreaId?: string;
  destination?: string;
  timestamp?: string;
  transitLatencyMs?: number;
  createdAt?: string;
  updatedAt?: string;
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
