import type { AlertItemDto, MissionItem, MissionStatsDto, PendingOrderDto } from '../entities/kds';
import type { FleetAMR } from '../entities/robot';
import type { DiningTableDto } from '../entities/table';
import type { TenantSummaryDto, UserTenantResolutionDto } from '../entities/tenant';

export interface IPortalGateway {
  resolveUserTenant(email?: string): Promise<UserTenantResolutionDto>;
  getTenants(): Promise<TenantSummaryDto[]>;
  getRobots(storeId?: string): Promise<FleetAMR[]>;
  getMissions(): Promise<MissionItem[]>;
  getMissionStats(): Promise<MissionStatsDto>;
  getAlerts(): Promise<AlertItemDto[]>;
  getTables(storeId?: string): Promise<DiningTableDto[]>;
  getPendingOrders(storeId?: string): Promise<PendingOrderDto[]>;
}
