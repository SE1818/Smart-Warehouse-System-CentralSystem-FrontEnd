import type {
  AmrOperationalConfigDto,
  Area,
  EdgeNodeInfo,
  MaintenanceStatusResponse,
  Robot,
  SetMaintenanceModeResponse,
  Station,
  UpdateAmrOperationalConfigRequest,
} from '../entities/robot';
import type {
  ConfirmDoneRequest,
  ConfirmDoneResponse,
  ConfirmNextTableResponse,
  DeferCurrentStopResponse,
  ServiceSequenceResult,
  StartServiceSequenceRequest,
} from '../entities/kds';
import type { SlamMapResponse } from '../entities/table';
import type { TransferAuditDto } from '../entities/transferAudit';

export interface IRobotGateway {
  listRobots(): Promise<Robot[]>;
  getEdgeNodeInfo(): Promise<EdgeNodeInfo>;
  listAreas(): Promise<Area[]>;
  listStations(): Promise<Station[]>;
  getSlamMap(): Promise<SlamMapResponse>;
  startServiceSequence(request: StartServiceSequenceRequest): Promise<ServiceSequenceResult>;
  confirmDone(request: ConfirmDoneRequest): Promise<ConfirmDoneResponse>;
  confirmNextTable(
    taskId: string,
    confirmedBy?: string,
    viaHardwareButton?: boolean
  ): Promise<ConfirmNextTableResponse>;
  deferCurrentStop(taskId: string): Promise<DeferCurrentStopResponse>;
  getTransferAudit(taskId: string): Promise<TransferAuditDto | null>;
  getOperationalConfig(): Promise<AmrOperationalConfigDto>;
  updateOperationalConfig(
    request: UpdateAmrOperationalConfigRequest
  ): Promise<AmrOperationalConfigDto>;
  getMaintenanceStatus(amrId: string): Promise<MaintenanceStatusResponse>;
  setMaintenanceMode(
    amrId: string,
    enabled: boolean,
    pin: string,
    reason?: string,
    forceOverride?: boolean
  ): Promise<SetMaintenanceModeResponse>;
}
