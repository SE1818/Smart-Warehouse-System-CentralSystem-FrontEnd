export interface TransferStatusDto {
  id: string;
  transferRequestId: string;
  previousStatus?: string | null;
  newStatus: string;
  notes?: string | null;
  createdBy?: string | null;
  createdAt: string;
}

export interface TransferCommandDto {
  id: string;
  robotId: string;
  commandType: string;
  parametersJson?: string | null;
  status: string;
  createdBy?: string | null;
  createdAt: string;
}

export interface TransferCommandStatusDto {
  id: string;
  commandId: string;
  previousStatus?: string | null;
  newStatus: string;
  notes?: string | null;
  createdBy?: string | null;
  createdAt: string;
}

export interface LogTransferCommandDto {
  id: string;
  commandId: string;
  executionResult: string;
  responseDataJson?: string | null;
  executionTimeMs?: number | null;
  createdBy?: string | null;
  createdAt: string;
}

export interface TransferResponseDto {
  id: string;
  transferRequestId: string;
  robotId: string;
  status: string;
  currentX?: number | null;
  currentY?: number | null;
  batteryAtResponse?: number | null;
  createdAt: string;
}

export interface LogTransferDto {
  id: string;
  transferRequestId: string;
  robotId: string;
  statusResult: string;
  errorNotes?: string | null;
  startedAt: string;
  finishedAt?: string | null;
  createdAt: string;
}

export interface TransferAuditDto {
  transferRequestId: string;
  request: {
    id: string;
    orderId?: string | null;
    fromStationId: string;
    toStationId: string;
    priority: number;
    cargoLevel?: number | null;
    destinationTableNo?: string | null;
    commandId?: string | null;
    status: string;
    createdAt: string;
  };
  statusHistory: TransferStatusDto[];
  commands: TransferCommandDto[];
  responses: TransferResponseDto[];
  transferLog?: LogTransferDto | null;
}
