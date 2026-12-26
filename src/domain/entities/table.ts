import type { StationType } from './robot';

export interface TableNode {
  id: string;
  tableNo?: string;
  name: string;
  zone: string;
  status: 'occupied' | 'serving' | 'served' | 'empty' | 'waiting';
  currentOrders?: string[];
  guestsCount?: number;
  assignedRobot?: string | null;
  worldX?: number;
  worldY?: number;
  stationId?: string | null;
  stationName?: string | null;
  isRestricted?: boolean;
}

export interface DiningTableDto {
  id: string;
  tableNo: string;
  tableName?: string;
  zone: string;
  capacity: number;
  status: 'occupied' | 'serving' | 'empty' | 'waiting';
  assignedRobotCode: string | null;
  stationId?: string | null;
  stationName?: string | null;
  isRestricted?: boolean;
  currentOrders: string[];
  orderTime: string | null;
  worldX?: number;
  worldY?: number;
  xCoord?: number;
  yCoord?: number;
}

export interface SlamMapTableDto {
  id: string;
  tableNo: string;
  name: string;
  worldX: number;
  worldY: number;
  zone: string;
}

export interface SlamMapStationDto {
  id: string;
  name: string;
  stationType: StationType;
  worldX: number;
  worldY: number;
}

export interface SlamMapWaypointDto {
  id: string;
  name: string;
  worldX: number;
  worldY: number;
  theta?: number;
  type?: StationType;
}

export interface SlamMapResponse {
  mapId: string;
  name: string;
  resolution: number;
  originX: number;
  originY: number;
  originZ: number;
  width: number;
  height: number;
  mapUrl: string;
  format: string;
  tables: SlamMapTableDto[];
  stations: SlamMapStationDto[];
  waypoints?: SlamMapWaypointDto[];
  lastUpdated: string;
}

export interface NearestStationCandidate {
  stationId: string;
  stationName: string;
  stationType: string;
  xCoord: number;
  yCoord: number;
  distanceMeters: number;
  isRecommendedNearest: boolean;
}

export interface MapTableNode {
  id: string;
  name: string;
  zone: string;
  status: 'occupied' | 'serving' | 'served' | 'empty' | 'waiting';
  guestsCount?: number;
  currentOrders?: string[];
  assignedRobot?: string | null;
  assignedCargoLevel?: number | null;
  isArrivedTarget?: boolean;
  worldX?: number;
  worldY?: number;
  stationId?: string | null;
  stationName?: string | null;
}

export interface MapRobotItem {
  id: string;
  code: string;
  name: string;
  status: 'Idle' | 'Delivering' | 'Arrived' | 'SwappingBattery' | 'Offline' | string;
  battery: number;
  currentZone: string;
  worldX?: number;
  worldY?: number;
  yaw?: number;
  latencyMs?: number;
  targetTable?: string;
  cargoLevel?: number | null;
  localizationValid?: boolean;
  isLivePose?: boolean;
  hasSnapshotPose?: boolean;
}

export interface MapArrivalAlert {
  taskId: string;
  robotCode: string;
  tableName: string;
  stationName?: string | null;
  cargoLevel: number;
  orderId?: string | null;
  nextTableName?: string | null;
  chimePlayed?: boolean;
}
