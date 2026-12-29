/** @vitest-environment jsdom */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { createRoot } from 'react-dom/client';

const mockRender = vi.fn();
vi.mock('react-dom/client', () => ({
  createRoot: vi.fn(() => ({ render: mockRender })),
}));

import { queryClient } from '../infrastructure/http/queryClient';

describe('main.tsx bootstrap & fetch interceptor', () => {
  let container: HTMLDivElement;
  const originalFetch = window.fetch;

  beforeEach(() => {
    localStorage.clear();
    queryClient.clear();
    container = document.createElement('div');
    container.id = 'root';
    document.body.appendChild(container);
    window.history.pushState(null, '', '/login');
    vi.clearAllMocks();
  });

  afterEach(() => {
    window.fetch = originalFetch;
    document.body.removeChild(container);
  });

  it('[N] mounts React root on #root and injects ngrok-skip-browser-warning header into native fetch', async () => {
    const fetchSpy = vi.fn().mockResolvedValue(new Response('ok'));
    window.fetch = fetchSpy as unknown as typeof window.fetch;
    vi.resetModules();

    await import('../main');

    expect(createRoot).toHaveBeenCalledWith(container);
    expect(mockRender).toHaveBeenCalledTimes(1);

    await window.fetch('/api/health');
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const [url, init] = fetchSpy.mock.calls[0];
    expect(url).toBe('/api/health');
    expect((init.headers as Headers).get('ngrok-skip-browser-warning')).toBe('true');
  });

  it('[B] preserves caller-supplied custom headers and existing ngrok-skip-browser-warning value', async () => {
    const fetchSpy = vi.fn().mockResolvedValue(new Response('ok'));
    window.fetch = fetchSpy as unknown as typeof window.fetch;
    vi.resetModules();

    await import('../main');

    await window.fetch('/api/ping', {
      headers: {
        'X-Tenant-Slug': 'vora-bistro',
        'ngrok-skip-browser-warning': 'custom',
      },
    });

    const [, init] = fetchSpy.mock.calls[0];
    const headers = init.headers as Headers;
    expect(headers.get('X-Tenant-Slug')).toBe('vora-bistro');
    expect(headers.get('ngrok-skip-browser-warning')).toBe('custom');
  });
});
