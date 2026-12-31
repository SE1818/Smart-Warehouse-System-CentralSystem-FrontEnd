import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { resolveEmergencyStopTarget } from '../emergencyStop';
import { TechnicalTopHeader } from '@/presentation/features/technical/components/TechnicalTopHeader';
import { createMockAmrNode, createMockTechnicalController } from '../../../../test/factories/technicalControllerFactory';
import type { FleetAMR } from '@/domain/entities/robot';

const VORA_GUID = '1017db5a-d1cb-41f6-92fd-3d3020031b95';

function makeFleetRobot(overrides: Partial<FleetAMR> = {}): FleetAMR {
  return {
    id: VORA_GUID,
    ownerTenantId: 'c3599c44-e87e-46e7-a9f5-815245ace2ca',
    ownerTenantSlug: 'acca03260',
    tenantName: 'ACCA03260 RESTAURANT',
    branch: 'Chính',
    code: 'VORA-01',
    name: 'VORA-01',
    model: 'VORA 2-Tray AMR',
    status: 'EmergencyStopped',
    battery: 0,
    rssi: '',
    pingMs: 0,
    lastHeartbeat: '',
    firmware: '',
    currentLocation: '',
    targetTable: '',
    trays: [],
    totalTripsToday: 0,
    speed: '0 m/s',
    payloadKg: 0,
    maxPayloadKg: 20,
    lidarStatus: '',
    ...overrides,
  };
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('resolveEmergencyStopTarget', () => {
  it('resolves exact VORA-01 GUID for tenant acca03260 when single robot or matching selectedAmr', () => {
    const robots = [makeFleetRobot()];
    expect(resolveEmergencyStopTarget(null, robots, 'acca03260')).toEqual({
      ok: true,
      robotId: VORA_GUID,
      robotName: 'VORA-01',
    });

    const selected = createMockAmrNode({ id: 'VORA-01', name: 'VORA-01', robotGuid: VORA_GUID } as never);
    expect(resolveEmergencyStopTarget(selected as never, robots, 'acca03260')).toEqual({
      ok: true,
      robotId: VORA_GUID,
      robotName: 'VORA-01',
    });
  });

  it('fails closed on tenant mismatch, empty list, missing selected robot, or non-GUID ID', () => {
    expect(resolveEmergencyStopTarget(null, [], 'acca03260').ok).toBe(false);
    expect(resolveEmergencyStopTarget(null, [makeFleetRobot({ ownerTenantSlug: 'other-store' })], 'acca03260').ok).toBe(false);
    expect(resolveEmergencyStopTarget(null, [makeFleetRobot({ id: 'VORA-01' })], 'acca03260').ok).toBe(false);

    const wrongSelected = createMockAmrNode({ id: 'AMR-99', name: 'AMR-99', robotGuid: '99999999-9999-9999-9999-999999999999' } as never);
    expect(resolveEmergencyStopTarget(wrongSelected as never, [makeFleetRobot()], 'acca03260').ok).toBe(false);
  });

  it('fails closed when multiple robots exist and none is selected', () => {
    const robots = [
      makeFleetRobot(),
      makeFleetRobot({ id: '22222222-2222-2222-2222-222222222222', code: 'VORA-02', name: 'VORA-02' }),
    ];
    expect(resolveEmergencyStopTarget(null, robots, 'acca03260').ok).toBe(false);
  });
});

describe('TechnicalTopHeader E-Stop UI', () => {
  it('does not auto-send on mount and sends STOP-only on repeated clicks without any restore toggle', async () => {
    const user = userEvent.setup();
    const handleEmergencyStop = vi.fn().mockResolvedValue(undefined);
    const ctrl = createMockTechnicalController({
      activeSubTab: 'dashboard',
      setIsMobileMenuOpen: vi.fn(),
      isSimulationRunning: false,
      setIsSimulationRunning: vi.fn(),
      emergencyStop: true,
      eStopState: { phase: 'idle' },
      handleEmergencyStop,
      currentUser: { tenantName: 'ACCA03260 RESTAURANT' } as never,
      tenantSlug: 'acca03260',
    } as never);

    render(<TechnicalTopHeader ctrl={ctrl} />);

    // Never auto-sends on page load
    expect(handleEmergencyStop).not.toHaveBeenCalled();

    // No restore/unlock toggle buttons anywhere
    expect(screen.queryByText(/Khôi phục/i)).not.toBeInTheDocument();

    const btn = screen.getByRole('button', { name: /E-Stop/i });
    await user.click(btn);
    await user.click(btn);
    expect(handleEmergencyStop).toHaveBeenCalledTimes(2);
  });

  it('renders API error, requested-awaiting-ACK, and robot-ACK states distinctly', () => {
    const base = {
      activeSubTab: 'dashboard',
      setIsMobileMenuOpen: vi.fn(),
      isSimulationRunning: false,
      setIsSimulationRunning: vi.fn(),
      emergencyStop: true,
      handleEmergencyStop: vi.fn(),
      currentUser: { tenantName: 'ACCA03260 RESTAURANT' } as never,
      tenantSlug: 'acca03260',
    };

    const { rerender } = render(
      <TechnicalTopHeader
        ctrl={createMockTechnicalController({
          ...base,
          eStopState: { phase: 'api_error', httpStatus: 500, errorMessage: 'Broker down', requestedAtUtc: '2026-12-26T16:40:00Z' },
        } as never)}
      />
    );
    expect(screen.getByTestId('estop-status-api-error')).toBeInTheDocument();
    expect(screen.queryByTestId('estop-status-requested')).not.toBeInTheDocument();
    expect(screen.queryByTestId('estop-status-acked')).not.toBeInTheDocument();

    rerender(
      <TechnicalTopHeader
        ctrl={createMockTechnicalController({
          ...base,
          eStopState: {
            phase: 'requested',
            httpStatus: 200,
            commandId: 'cmd-1111',
            sessionId: 'SES-7CF13A19',
            mqttPublished: true,
            mqttPublishReason: 'PUBACK_OK',
            requestedAtUtc: '2026-12-26T16:40:01Z',
          },
        } as never)}
      />
    );
    expect(screen.getByTestId('estop-status-requested')).toHaveTextContent('cmd-1111');
    expect(screen.getByTestId('estop-status-requested')).toHaveTextContent('chưa chứng minh robot đã thực hiện lệnh mới');
    expect(screen.queryByTestId('estop-status-acked')).not.toBeInTheDocument();

    rerender(
      <TechnicalTopHeader
        ctrl={createMockTechnicalController({
          ...base,
          eStopState: {
            phase: 'robot_acked',
            commandId: 'cmd-1111',
            ackSessionId: 'SES-7CF13A19',
            ackCode: 'ALREADY_STOPPED',
            ackTimestamp: '2026-12-26T16:40:02Z',
          },
        } as never)}
      />
    );
    expect(screen.getByTestId('estop-status-acked')).toHaveTextContent('ALREADY_STOPPED');
    expect(screen.queryByTestId('estop-status-requested')).not.toBeInTheDocument();
  });

  it('renders separate reset button when handleResetEmergencyStop is provided and dispatches resumeMission=true', async () => {
    const user = userEvent.setup();
    const handleResetEmergencyStop = vi.fn().mockResolvedValue(undefined);
    const ctrl = createMockTechnicalController({
      activeSubTab: 'dashboard',
      setIsMobileMenuOpen: vi.fn(),
      isSimulationRunning: false,
      setIsSimulationRunning: vi.fn(),
      emergencyStop: true,
      eStopState: { phase: 'robot_acked', action: 'stop', commandId: 'cmd-stop' },
      handleEmergencyStop: vi.fn(),
      handleResetEmergencyStop,
      currentUser: { tenantName: 'ACCA03260 RESTAURANT' } as never,
      tenantSlug: 'acca03260',
    } as never);

    render(<TechnicalTopHeader ctrl={ctrl} />);
    const resetBtn = screen.getByTestId('reset-estop-btn');
    await user.click(resetBtn);
    expect(handleResetEmergencyStop).toHaveBeenCalledWith(true);
  });
});
