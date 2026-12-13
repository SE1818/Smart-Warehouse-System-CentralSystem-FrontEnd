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
});
