import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('@/infrastructure/http/apiClient', () => ({
  __esModule: true,
  default: {
    get: vi.fn(),
    post: vi.fn(),
  },
}));

import apiClient from '@/infrastructure/http/apiClient';
import { robotMonitorService } from '@/infrastructure/api/robotMonitorApi';

const get = apiClient.get as ReturnType<typeof vi.fn>;
const post = apiClient.post as ReturnType<typeof vi.fn>;

beforeEach(() => { vi.clearAllMocks(); });

describe('robotMonitorService', () => {
  it('getRobots returns list', async () => {
    get.mockResolvedValue({ data: [{ robotId: 'r1', name: 'Bot', status: 'Idle', battery: 90, ip: '10.0.0.1', x: 0, y: 0, lastSeen: '2024-01-01T00:00:00Z' }] });
    const res = await robotMonitorService.getRobots();
    expect(res.data[0].robotId).toBe('r1');
  });

  it('getCommandLog', async () => {
    get.mockResolvedValue({ data: [{ commandId: 'c1', robotId: 'r1', commandType: 'move', status: 'done' }] });
    const res = await robotMonitorService.getCommandLog('r1');
    expect(res.data[0].commandType).toBe('move');
  });

  it('sendCommand posts commandType and parameters to /v1/robots/:id/commands', async () => {
    post.mockResolvedValue({ data: { commandId: 'cmd1' } });
    await robotMonitorService.sendCommand('r1', 'move', { x: 10, y: 20 });
    expect(post).toHaveBeenCalledWith('/v1/robots/r1/commands', {
      commandType: 'move',
      parameters: { x: 10, y: 20 },
    });
  });

  it('emergencyStop posts to /v1/robots/:id/emergency-stop with optional issuedBy query param', async () => {
    post.mockResolvedValue({ data: {} });
    await robotMonitorService.emergencyStop('r1');
    expect(post).toHaveBeenCalledWith('/v1/robots/r1/emergency-stop', undefined, undefined);

    await robotMonitorService.emergencyStop('r1', 'Tech Lead');
    expect(post).toHaveBeenLastCalledWith('/v1/robots/r1/emergency-stop', undefined, {
      params: { issuedBy: 'Tech Lead' },
    });
  });

  it('resetEmergencyStop posts resumeMission and issuedBy', async () => {
    post.mockResolvedValue({ data: { commandId: 'cmd-reset' } });
    await robotMonitorService.resetEmergencyStop('r1', true, 'tech@vora.vn');
    expect(post).toHaveBeenCalledWith('/v1/robots/r1/reset-emergency-stop', {
      resumeMission: true,
      issuedBy: 'tech@vora.vn',
    });
  });
});
