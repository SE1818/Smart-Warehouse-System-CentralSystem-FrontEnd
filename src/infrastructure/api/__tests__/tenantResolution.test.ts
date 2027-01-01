import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

vi.mock('@/infrastructure/http/apiClient', () => ({
  __esModule: true,
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
  refreshAccessToken: vi.fn(),
}));

describe('portalClient & tenantService resolution', () => {
  const originalLocation = window.location;

  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    vi.resetModules();
    vi.stubEnv('VITE_API_GATEWAY_URL', '');
    vi.stubEnv('VITE_API_BASE_URL', '');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    Object.defineProperty(window, 'location', {
      writable: true,
      value: originalLocation,
    });
  });

  it('resolvePortalBaseUrl falls back to Cloud Gateway /api/v1 on Vercel host when env vars are unset', async () => {
    Object.defineProperty(window, 'location', {
      writable: true,
      value: {
        ...originalLocation,
        hostname: 'smart-warehouse-system-central-syst.vercel.app',
        port: '',
        protocol: 'https:',
      },
    });

    const { resolvePortalBaseUrl } = await import('@/infrastructure/api/portal/portalClient');
    expect(resolvePortalBaseUrl()).toBe('https://stereo-gravity-humbly.ngrok-free.dev/api/v1');
  });

  it('resolvePortalBaseUrl uses relative /api/v1 when running on port 3200 or .local edge domain', async () => {
    Object.defineProperty(window, 'location', {
      writable: true,
      value: {
        ...originalLocation,
        hostname: 'launuong-saigon.local',
        port: '3200',
        protocol: 'http:',
      },
    });

    const { resolvePortalBaseUrl } = await import('@/infrastructure/api/portal/portalClient');
    expect(resolvePortalBaseUrl()).toBe('/api/v1');
  });

  it('tenantService.resolveUserTenant ignores HTML SPA rewrite strings and falls back to apiClient', async () => {
    const { portalClient } = await import('@/infrastructure/api/portal/portalClient');
    const { default: apiClient } = await import('@/infrastructure/http/apiClient');
    const { tenantService } = await import('@/infrastructure/api/portal/tenantApi');

    vi.spyOn(portalClient, 'get').mockResolvedValueOnce({
      data: '<!doctype html><html><body>SPA</body></html>',
    } as Awaited<ReturnType<typeof portalClient.get>>);

    const apiGetMock = apiClient.get as ReturnType<typeof vi.fn>;
    apiGetMock.mockResolvedValueOnce({
      data: {
        isSuperAdmin: false,
        role: 'Staff',
        tenantId: 'tenant-123',
        tenantSlug: 'lau-nuong-pho',
        tenantName: 'Lẩu Nướng Phố',
        subdomain: 'lau-nuong-pho',
      },
    });

    const resolved = await tenantService.resolveUserTenant('staff@launuong.vn');

    expect(apiGetMock).toHaveBeenCalledWith(
      '/v1/tenant/resolve-user?email=staff%40launuong.vn',
    );
    expect(resolved.tenantName).toBe('Lẩu Nướng Phố');
    expect(resolved.tenantSlug).toBe('lau-nuong-pho');
  });

  it('[N] resolveEffectiveStoreId prioritizes explicit storeId, then user.storeId/tenantId, then fallback GUID', async () => {
    const { resolveEffectiveStoreId } = await import('@/infrastructure/api/portal/portalClient');

    expect(resolveEffectiveStoreId('store-explicit-1')).toBe('store-explicit-1');

    localStorage.setItem('user', JSON.stringify({ storeId: 'store-from-user' }));
    expect(resolveEffectiveStoreId('00000000-0000-0000-0000-000000000000')).toBe('store-from-user');

    localStorage.setItem('user', JSON.stringify({ tenantId: 'tenant-from-user' }));
    expect(resolveEffectiveStoreId(null)).toBe('tenant-from-user');

    localStorage.setItem('user', 'corrupted-json');
    expect(resolveEffectiveStoreId('')).toBe('11111111-1111-1111-1111-111111111111');
  });

  it('[A] extractErrorMessage parses string, message, errors map, title, and default fallback', async () => {
    const { extractErrorMessage } = await import('@/infrastructure/api/portal/portalClient');

    expect(extractErrorMessage({ response: { data: 'Plain error' } }, 'Fallback')).toBe('Plain error');
    expect(extractErrorMessage({ response: { data: { message: 'Quota exceeded' } } }, 'Fallback')).toBe('Quota exceeded');
    expect(extractErrorMessage({ response: { data: { errors: { slug: ['Already exists'] } } } }, 'Fallback')).toBe('slug: Already exists');
    expect(extractErrorMessage({ response: { data: { title: 'Bad Request' } } }, 'Fallback')).toBe('Bad Request');
    expect(extractErrorMessage({}, 'Fallback')).toBe('Fallback');
  });

  it('[N] mapRobotDtoToFleetAMR normalizes statuses and prioritizes float metricX/metricY over runtimeState/worldX', async () => {
    const { mapRobotDtoToFleetAMR } = await import('@/infrastructure/api/portal/tenantApi');

    const topMetric = mapRobotDtoToFleetAMR(
      {
        id: 'rb-1',
        code: 'VORA-01',
        status: 'EmergencyStopped',
        metricX: 3.25,
        metricY: 4.5,
        yaw: 1.57,
        batteryLevel: 88,
        assignedTenantId: 'TN-1',
      },
      'vora-slug',
      'VORA Bistro'
    );
    expect(topMetric).toMatchObject({
      id: 'rb-1',
      status: 'EmergencyStopped',
      ownerTenantId: 'tn-1',
      ownerTenantSlug: 'vora-slug',
      tenantName: 'VORA Bistro',
      worldX: 3.25,
      worldY: 4.5,
      yaw: 1.57,
      battery: 88,
    });

    const rtMetric = mapRobotDtoToFleetAMR({
      id: 'rb-2',
      status: 'LowBatteryWaitingSwap',
      runtimeState: { metricX: 1.2, metricY: 2.4, yaw: 0.5 },
      battery: 15,
    });
    expect(rtMetric.status).toBe('SwappingBattery');
    expect(rtMetric.worldX).toBe(1.2);
    expect(rtMetric.worldY).toBe(2.4);
    expect(rtMetric.targetTable).toContain('Trạm Thay Pin');
  });

  it('[N] tableService.getTables sends user tenant GUID instead of slug and preserves empty list without unscoped fallback', async () => {
    const tenantGuid = 'c3599c44-e87e-46e7-a9f5-815245ace2ca';
    localStorage.setItem('user', JSON.stringify({ tenantId: tenantGuid }));

    const { portalClient } = await import('@/infrastructure/api/portal/portalClient');
    const { default: apiClient } = await import('@/infrastructure/http/apiClient');
    const { tableService } = await import('@/infrastructure/api/portal/tableApi');

    const portalGetSpy = vi.spyOn(portalClient, 'get').mockResolvedValueOnce({
      data: [],
    } as Awaited<ReturnType<typeof portalClient.get>>);
    const apiGetMock = apiClient.get as ReturnType<typeof vi.fn>;

    const result = await tableService.getTables('goldenbbq');

    expect(portalGetSpy).toHaveBeenCalledWith(`/tables?storeId=${tenantGuid}`);
    expect(apiGetMock).not.toHaveBeenCalled();
    expect(result).toEqual([]);
  });
});
