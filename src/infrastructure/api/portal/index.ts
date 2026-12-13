export {
  resolvePortalBaseUrl,
  API_BASE_URL,
  portalClient,
  resolveEffectiveStoreId,
} from './portalClient';
export { tenantService } from './tenantApi';
export { fleetService } from './fleetApi';
export { missionService } from './missionApi';
export { alertService } from './alertApi';
export { tableService } from './tableApi';
export { orderService } from './orderApi';
export { zaloSupportService } from './zaloSupportApi';

export type { FleetAMR } from '@/domain/entities/robot';
export type { DiningTableDto } from '@/domain/entities/table';
export type {
  MissionItem,
  MissionStatsDto,
  AlertItemDto,
  PendingOrderDto,
} from '@/domain/entities/kds';
export type {
  ZaloConversation,
  ZaloMessage,
  TenantSummaryDto,
  UserTenantResolutionDto,
} from '@/domain/entities/tenant';
