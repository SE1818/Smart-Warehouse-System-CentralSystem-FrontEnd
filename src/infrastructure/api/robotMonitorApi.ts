import apiClient from '@/infrastructure/http/apiClient';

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

export interface EmergencyStopPublishInfo {
  published: boolean;
  reason: string;
  topic: string;
  qos: number;
  retain: boolean;
  reasonCode?: number | null;
}

export interface EmergencyStopApiResponse {
  message: string;
  robotId: string;
  robotName: string;
  commandId: string;
  sessionId?: string | null;
  issuedAt?: string | null;
  expiresAt?: string | null;
  newStatus: string;
  issuedBy: string;
  stoppedAt: string;
  mqttPublish?: EmergencyStopPublishInfo | null;
}

export interface ResetEmergencyStopApiResponse {
  message: string;
  robotId: string;
  robotName: string;
  commandId: string;
  sessionId?: string | null;
  resumeMission: boolean;
  issuedAt?: string | null;
  expiresAt?: string | null;
  currentStatus: string;
  issuedBy: string;
  requestedAt: string;
  mqttPublish?: EmergencyStopPublishInfo | null;
}

export const robotMonitorService = {
  getRobots() {
    return apiClient.get<RobotConnection[]>('/v1/robots');
  },
  getCommandLog(robotId: string) {
    return apiClient.get<CommandLog[]>(`/v1/commands/robot/${robotId}`);
  },
  sendCommand(robotId: string, type: string, params: Record<string, unknown>) {
    return apiClient.post(`/v1/robots/${robotId}/commands`, { commandType: type, parameters: params });
  },
  emergencyStop(robotId: string, issuedBy?: string) {
    return apiClient.post<EmergencyStopApiResponse>(
      `/v1/robots/${encodeURIComponent(robotId)}/emergency-stop`,
      undefined,
      issuedBy ? { params: { issuedBy } } : undefined
    );
  },
  resetEmergencyStop(robotId: string, resumeMission: boolean = true, issuedBy?: string) {
    return apiClient.post<ResetEmergencyStopApiResponse>(
      `/v1/robots/${encodeURIComponent(robotId)}/reset-emergency-stop`,
      {
        resumeMission,
        ...(issuedBy ? { issuedBy } : {}),
      }
    );
  }
};
export default robotMonitorService;
