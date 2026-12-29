import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// vitest hoists `vi.mock` calls to the top of the file, so mock handles
// must be hoisted/declared before the factory closure runs.
// eslint-disable-next-line no-var
var mockCreate: ReturnType<typeof vi.fn>;
// eslint-disable-next-line no-var
var mockAxiosPost: ReturnType<typeof vi.fn>;
// eslint-disable-next-line no-var
var mockInstanceCall: ReturnType<typeof vi.fn>;
let capturedRequestHandler: ((config: Record<string, unknown>) => Record<string, unknown>) | null = null;
let capturedResponseHandler: ((error: unknown) => Promise<unknown>) | null = null;

vi.mock('axios', () => {
  mockAxiosPost = vi.fn();
  mockInstanceCall = vi.fn();
  mockCreate = vi.fn((config: Record<string, unknown>) => {
    const instance = Object.assign(
      (cfg: Record<string, unknown>) => mockInstanceCall(cfg),
      {
        defaults: config as Record<string, unknown>,
        interceptors: {
          request: {
            use: vi.fn((handler: (config: Record<string, unknown>) => Record<string, unknown>) => {
              capturedRequestHandler = handler;
              return 0;
            }),
          },
          response: {
            use: vi.fn((_successHandler: unknown, errorHandler: (error: unknown) => Promise<unknown>) => {
              capturedResponseHandler = errorHandler;
              return 0;
            }),
          },
        },
        post: vi.fn(),
        get: vi.fn(),
        put: vi.fn(),
        delete: vi.fn(),
      }
    );
    return instance;
  });

  return { default: { create: mockCreate, post: mockAxiosPost } };
});

describe('infrastructure/http/apiClient.ts', () => {
  const originalLocation = window.location;

  beforeEach(() => {
    capturedRequestHandler = null;
    capturedResponseHandler = null;
    vi.clearAllMocks();
    localStorage.clear();
    sessionStorage.clear();
    vi.resetModules();
    Object.defineProperty(window, 'location', {
      writable: true,
      value: { pathname: '/staff', href: '', port: '', hostname: 'localhost', protocol: 'http:' } as unknown as Location,
    });
  });

  afterEach(() => {
    Object.defineProperty(window, 'location', {
      writable: true,
      value: originalLocation,
    });
  });

  // ── Module create config & default headers ─────────────────────────────

  it('[N] calls axios.create once with JSON and ngrok default headers', async () => {
    await import('@/infrastructure/http/apiClient');
    expect(mockCreate).toHaveBeenCalledTimes(1);
    const cfg = mockCreate.mock.calls[0][0] as Record<string, Record<string, string>>;
    expect(cfg.headers['Content-Type']).toBe('application/json');
    expect(cfg.headers['ngrok-skip-browser-warning']).toBe('true');
  });

  // ── Request interceptor (auth & dual routing) ──────────────────────────

  it('[N] attaches Authorization Bearer header for relative/app URLs when authToken exists', async () => {
    await import('@/infrastructure/http/apiClient');
    localStorage.setItem('authToken', 'test-jwt-token');

    const config: Record<string, Record<string, string>> = { url: '/v1/robots' as unknown as Record<string, string>, headers: {} };
    capturedRequestHandler!(config);

    expect(config.headers['Authorization']).toBe('Bearer test-jwt-token');
  });

  it('[B] omits Authorization header when authToken is missing or target is an external domain', async () => {
    await import('@/infrastructure/http/apiClient');

    const noTokenCfg: Record<string, unknown> = { url: '/v1/robots', headers: {} };
    capturedRequestHandler!(noTokenCfg);
    expect((noTokenCfg.headers as Record<string, string>)['Authorization']).toBeUndefined();

    localStorage.setItem('authToken', 'secret-jwt');
    const externalCfg: Record<string, unknown> = { url: 'https://evil.example.com/leak', headers: {} };
    capturedRequestHandler!(externalCfg);
    expect((externalCfg.headers as Record<string, string>)['Authorization']).toBeUndefined();
  });

  it('[N] routes edge endpoints to EDGE_BASE_URL and cloud endpoints to API_BASE_URL', async () => {
    const { isEdgeEndpoint, EDGE_BASE_URL, API_BASE_URL } = await import('@/infrastructure/http/apiClient');
    expect(isEdgeEndpoint('/v1/robots')).toBe(true);
    expect(isEdgeEndpoint('/robots/123')).toBe(true);
    expect(isEdgeEndpoint('/v1/commands/robot/456')).toBe(true);
    expect(isEdgeEndpoint('/auth/login')).toBe(false);
    expect(isEdgeEndpoint('/orders')).toBe(false);
    expect(isEdgeEndpoint('/tenants')).toBe(false);

    const robotConfig: Record<string, unknown> = { url: '/v1/robots', headers: {} };
    capturedRequestHandler!(robotConfig);
    expect(robotConfig.baseURL).toBe(EDGE_BASE_URL);

    const authConfig: Record<string, unknown> = { url: '/auth/login', headers: {} };
    capturedRequestHandler!(authConfig);
    expect(authConfig.baseURL).toBe(API_BASE_URL);
  });

  // ── Response interceptor (401 refresh, 403 ban, Edge fallback, 500/network) ──

  it('[A] clears localStorage and redirects to /login on 401 without refreshToken', async () => {
    await import('@/infrastructure/http/apiClient');
    localStorage.setItem('authToken', 'token');
    localStorage.setItem('user', 'user');

    await expect(capturedResponseHandler!({ response: { status: 401, data: {} }, config: { url: '/v1/orders' } })).rejects.toBeDefined();

    expect(localStorage.getItem('authToken')).toBeNull();
    expect(localStorage.getItem('user')).toBeNull();
    expect(window.location.href).toBe('/login');
  });

  it('[A] performs single-flight silent refresh on 401 with refreshToken and replays original request', async () => {
    const { API_BASE_URL } = await import('@/infrastructure/http/apiClient');
    localStorage.setItem('authToken', 'expired-token');
    localStorage.setItem('refreshToken', 'valid-rt');
    mockAxiosPost.mockResolvedValueOnce({
      data: { accessToken: 'new-at', refreshToken: 'new-rt' },
    });
    mockInstanceCall.mockResolvedValueOnce({ data: { ok: true } });

    const reqCfg: Record<string, unknown> = { url: '/v1/orders', headers: {} };
    const result = await capturedResponseHandler!({ response: { status: 401, data: {} }, config: reqCfg });

    expect(mockAxiosPost).toHaveBeenCalledWith(
      `${API_BASE_URL}/auth/refresh-token`,
      { refreshToken: 'valid-rt' },
      expect.any(Object)
    );
    expect(localStorage.getItem('authToken')).toBe('new-at');
    expect(localStorage.getItem('refreshToken')).toBe('new-rt');
    expect((reqCfg.headers as Record<string, string>)['Authorization']).toBe('Bearer new-at');
    expect(result).toEqual({ data: { ok: true } });
  });

  it('[A] stores ban context in sessionStorage, clears session, and redirects on USER_BANNED / TENANT_SUSPENDED', async () => {
    await import('@/infrastructure/http/apiClient');
    localStorage.setItem('authToken', 'active-token');
    localStorage.setItem('user', '{"id":"1"}');

    await expect(
      capturedResponseHandler!({
        response: {
          status: 403,
          data: { code: 'TENANT_SUSPENDED', reason: 'OVERDUE', message: 'Cửa hàng tạm khóa.' },
        },
        config: { url: '/v1/orders' },
      })
    ).rejects.toBeDefined();

    expect(localStorage.getItem('authToken')).toBeNull();
    expect(window.location.href).toBe('/login');
    expect(JSON.parse(sessionStorage.getItem('vora_ban_context') || '{}')).toMatchObject({
      scope: 'Store',
      reason: 'OVERDUE',
      message: 'Cửa hàng tạm khóa.',
    });
  });

  it('[A] falls back from unreachable Edge Node to Cloud API_BASE_URL once on network error', async () => {
    const { API_BASE_URL } = await import('@/infrastructure/http/apiClient');
    mockInstanceCall.mockResolvedValueOnce({ data: [{ id: 'r1' }] });

    const edgeConfig: Record<string, unknown> = { url: '/v1/robots', headers: {} };
    const result = await capturedResponseHandler!({ request: {}, config: edgeConfig });

    expect(edgeConfig.baseURL).toBe(API_BASE_URL);
    expect(edgeConfig._edgeFallbackRetried).toBe(true);
    expect(result).toEqual({ data: [{ id: 'r1' }] });
  });

  it('[A] preserves localStorage on 500 error and cloud network error', async () => {
    localStorage.setItem('authToken', 'safe');
    localStorage.setItem('user', '{"id":"42"}');
    await import('@/infrastructure/http/apiClient');

    await expect(capturedResponseHandler!({ response: { status: 500, data: {} }, config: { url: '/v1/orders' } })).rejects.toBeDefined();
    expect(localStorage.getItem('authToken')).toBe('safe');

    await expect(capturedResponseHandler!({ request: {}, config: { url: '/v1/orders' } })).rejects.toBeDefined();
    expect(localStorage.getItem('authToken')).toBe('safe');
    expect(localStorage.getItem('user')).toBe('{"id":"42"}');
  });

  // ── SignalR 401 & JWT expiry helpers ───────────────────────────────────

  it('[A] correctly detects 401 unauthorized errors across status codes and Error messages', async () => {
    const { isUnauthorizedError } = await import('@/infrastructure/http/apiClient');
    expect(isUnauthorizedError({ statusCode: 401 })).toBe(true);
    expect(isUnauthorizedError({ status: 401 })).toBe(true);
    expect(isUnauthorizedError(new Error('Failed to start connection: Error: Unauthorized'))).toBe(true);
    expect(isUnauthorizedError(new Error('Error: 401 Unauthorized during negotiate'))).toBe(true);
    expect(isUnauthorizedError(new Error('Network error: 500 Internal Server Error'))).toBe(false);
    expect(isUnauthorizedError(null)).toBe(false);
  });

  it('[B] detects expired vs valid JWT tokens based on exp claim boundary', async () => {
    const { isJwtTokenExpired } = await import('@/infrastructure/http/apiClient');
    expect(isJwtTokenExpired(null)).toBe(true);
    expect(isJwtTokenExpired('')).toBe(true);
    expect(isJwtTokenExpired('invalid-token')).toBe(true);

    const pastExp = Math.floor(Date.now() / 1000) - 60;
    const expiredPayload = btoa(JSON.stringify({ exp: pastExp }));
    expect(isJwtTokenExpired(`header.${expiredPayload}.signature`)).toBe(true);

    const futureExp = Math.floor(Date.now() / 1000) + 3600;
    const validPayload = btoa(JSON.stringify({ exp: futureExp }));
    expect(isJwtTokenExpired(`header.${validPayload}.signature`)).toBe(false);
  });

  it('[A] handleSignalR401 and getValidAuthTokenOrRefresh clear auth session when refreshToken is absent or refresh fails', async () => {
    const { handleSignalR401, getValidAuthTokenOrRefresh } = await import('@/infrastructure/http/apiClient');

    localStorage.setItem('authToken', 'expired-token');
    localStorage.removeItem('refreshToken');
    expect(await handleSignalR401()).toBe(false);
    expect(localStorage.getItem('authToken')).toBeNull();
    expect(window.location.href).toBe('/login');

    // Refresh succeeds via getValidAuthTokenOrRefresh
    const pastExp = Math.floor(Date.now() / 1000) - 60;
    localStorage.setItem('authToken', `h.${btoa(JSON.stringify({ exp: pastExp }))}.s`);
    localStorage.setItem('refreshToken', 'rt-live');
    mockAxiosPost.mockResolvedValueOnce({ data: { accessToken: 'fresh-at', refreshToken: 'fresh-rt' } });

    const token = await getValidAuthTokenOrRefresh();
    expect(token).toBe('fresh-at');
    expect(localStorage.getItem('authToken')).toBe('fresh-at');
  });
});
