import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, waitFor } from '@testing-library/react';
import { SlamFloorMapViewer } from '../SlamFloorMapViewer';

vi.mock('@/infrastructure/api/robotApi', () => ({
  robotService: {
    getActiveSlamMap: vi.fn().mockResolvedValue(null),
    getWaypoints: vi.fn().mockResolvedValue([]),
  },
}));

describe('SlamFloorMapViewer mouse wheel zoom', () => {
  const originalResizeObserver = globalThis.ResizeObserver;
  const originalGetContext = HTMLCanvasElement.prototype.getContext;

  beforeEach(() => {
    globalThis.ResizeObserver = class MockResizeObserver {
      observe = vi.fn();
      unobserve = vi.fn();
      disconnect = vi.fn();
    } as unknown as typeof ResizeObserver;

    HTMLCanvasElement.prototype.getContext = vi.fn(() => null) as unknown as typeof originalGetContext;
  });

  afterEach(() => {
    globalThis.ResizeObserver = originalResizeObserver;
    HTMLCanvasElement.prototype.getContext = originalGetContext;
    vi.restoreAllMocks();
  });

  it('prevents default page scroll when wheel zooming over the map canvas', async () => {
    const { container } = render(
      <SlamFloorMapViewer
        tables={[]}
        robots={[]}
        mode="simplified"
      />,
    );

    const canvas = await waitFor(() => {
      const el = container.querySelector('canvas');
      expect(el).not.toBeNull();
      return el!;
    });

    const wheelEvent = new WheelEvent('wheel', {
      bubbles: true,
      cancelable: true,
      deltaY: -100,
    });

    const dispatchResult = canvas.dispatchEvent(wheelEvent);

    expect(wheelEvent.defaultPrevented).toBe(true);
    expect(dispatchResult).toBe(false);
  });
});
