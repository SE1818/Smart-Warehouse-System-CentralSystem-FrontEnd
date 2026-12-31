import type { AMRNode, FleetAMR } from '@/domain/entities/robot';

const GUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type EStopPhase =
  | 'idle'
  | 'sending'
  | 'requested'
  | 'api_error'
  | 'robot_acked'
  | 'robot_rejected';

export interface EStopDispatchState {
  phase: EStopPhase;
  action?: 'stop' | 'reset';
  resumeMission?: boolean;
  targetRobotId?: string;
  targetRobotName?: string;
  commandId?: string;
  sessionId?: string | null;
  issuedAt?: string | null;
  expiresAt?: string | null;
  httpStatus?: number;
  mqttPublished?: boolean | null;
  mqttPublishReason?: string | null;
  mqttQos?: number | null;
  mqttRetain?: boolean | null;
  requestedAtUtc?: string;
  errorMessage?: string | null;
  ackCode?: string | null;
  ackMessage?: string | null;
  ackTimestamp?: string | null;
  ackSessionId?: string | null;
}

export const INITIAL_ESTOP_STATE: EStopDispatchState = {
  phase: 'idle',
};

export interface EStopTargetResolution {
  ok: boolean;
  robotId?: string;
  robotName?: string;
  error?: string;
}

/**
 * Resolves and validates the target robot GUID for an E-Stop request.
 * Strictly fails closed when no robot is available, IDs conflict, or tenant scope mismatches.
 */
export function resolveEmergencyStopTarget(
  selectedAmr: AMRNode | null,
  rawRobots: FleetAMR[],
  tenantSlug?: string | null
): EStopTargetResolution {
  if (!rawRobots || rawRobots.length === 0) {
    return { ok: false, error: 'Chưa có dữ liệu robot hợp lệ để gửi lệnh E-Stop.' };
  }

  let matched: FleetAMR | undefined;
  if (selectedAmr) {
    matched = rawRobots.find(
      (r) =>
        (selectedAmr.robotGuid && r.id.toLowerCase() === selectedAmr.robotGuid.toLowerCase()) ||
        r.id.toLowerCase() === selectedAmr.id.toLowerCase() ||
        (selectedAmr.code && r.code.toLowerCase() === selectedAmr.code.toLowerCase()) ||
        (selectedAmr.name && r.name.toLowerCase() === selectedAmr.name.toLowerCase())
    );
    if (!matched) {
      return {
        ok: false,
        error: `Không đối chiếu được robot đang chọn (${selectedAmr.name || selectedAmr.id}) trong danh sách thiết bị.`,
      };
    }
    if (
      selectedAmr.robotGuid &&
      GUID_REGEX.test(selectedAmr.robotGuid) &&
      matched.id.toLowerCase() !== selectedAmr.robotGuid.toLowerCase()
    ) {
      return {
        ok: false,
        error: `Lệch ID giữa robot đang chọn (${selectedAmr.robotGuid}) và bản ghi API (${matched.id}). Đã chặn gửi E-Stop.`,
      };
    }
  } else if (rawRobots.length === 1) {
    matched = rawRobots[0];
  } else {
    return {
      ok: false,
      error: 'Có nhiều robot trong danh sách — vui lòng chọn đúng robot cần gửi E-Stop trước khi bấm.',
    };
  }

  if (!GUID_REGEX.test(matched.id)) {
    return {
      ok: false,
      error: `ID robot không đúng định dạng GUID (${matched.id}). Đã chặn gửi E-Stop.`,
    };
  }

  const expectedTenant = (tenantSlug || '').trim().toLowerCase();
  const actualTenant = (matched.ownerTenantSlug || '').trim().toLowerCase();
  if (expectedTenant && actualTenant && expectedTenant !== actualTenant) {
    return {
      ok: false,
      error: `Robot ${matched.name} thuộc tenant '${actualTenant}', không khớp tenant hiện tại '${expectedTenant}'.`,
    };
  }

  return {
    ok: true,
    robotId: matched.id,
    robotName: matched.name || matched.code || matched.id,
  };
}
