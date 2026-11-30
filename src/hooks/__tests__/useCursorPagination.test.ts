import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import { useDebouncedValue } from '../useDebouncedValue';
import { useCursorPagination } from '../useCursorPagination';

describe('useDebouncedValue', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('delays value updates by 300ms and coalesces rapid keystrokes', () => {
    const { result, rerender } = renderHook(
      ({ val }) => useDebouncedValue(val, 300),
      { initialProps: { val: '' } }
    );

    expect(result.current).toBe('');

    rerender({ val: 'A' });
    act(() => {
      vi.advanceTimersByTime(150);
    });
    expect(result.current).toBe('');

    rerender({ val: 'AMR' });
    act(() => {
      vi.advanceTimersByTime(299);
    });
    expect(result.current).toBe('');

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(result.current).toBe('AMR');
  });
});

describe('useCursorPagination', () => {
  it('fetches page 1 with null cursor and traverses forward/backward using cursorStack', async () => {
    const fetcher = vi.fn(async (cursor: string | null) => {
      if (cursor === null) {
        return { items: [{ id: '1' }], nextCursor: 'cur_p2', hasMore: true };
      }
      if (cursor === 'cur_p2') {
        return { items: [{ id: '2' }], nextCursor: null, hasMore: false };
      }
      return { items: [], nextCursor: null, hasMore: false };
    });

    const { result } = renderHook(() =>
      useCursorPagination({ fetcher, resetKey: 'all' })
    );

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(fetcher).toHaveBeenCalledWith(null, expect.any(AbortSignal));
    expect(result.current.items).toEqual([{ id: '1' }]);
    expect(result.current.pageNumber).toBe(1);
    expect(result.current.canGoPrev).toBe(false);
    expect(result.current.canGoNext).toBe(true);

    act(() => {
      result.current.goNext();
    });

    await waitFor(() => expect(result.current.pageNumber).toBe(2));
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(fetcher).toHaveBeenCalledWith('cur_p2', expect.any(AbortSignal));
    expect(result.current.items).toEqual([{ id: '2' }]);
    expect(result.current.canGoPrev).toBe(true);
    expect(result.current.canGoNext).toBe(false);

    act(() => {
      result.current.goPrev();
    });

    await waitFor(() => expect(result.current.pageNumber).toBe(1));
    await waitFor(() => expect(result.current.items).toEqual([{ id: '1' }]));
  });

  it('aborts in-flight requests and resets to page 1 when resetKey changes', async () => {
    const signals: AbortSignal[] = [];
    const fetcher = vi.fn(
      (cursor: string | null, signal: AbortSignal) =>
        new Promise<{ items: { id: string }[]; nextCursor: string | null; hasMore: boolean }>((resolve) => {
          signals.push(signal);
          setTimeout(() => {
            if (!signal.aborted) {
              resolve({ items: [{ id: cursor ?? 'page1' }], nextCursor: 'next', hasMore: true });
            }
          }, 20);
        })
    );

    const { result, rerender } = renderHook(
      ({ filter }) => useCursorPagination({ fetcher, resetKey: filter }),
      { initialProps: { filter: 'first' } }
    );

    expect(signals.length).toBe(1);
    expect(signals[0].aborted).toBe(false);

    rerender({ filter: 'second' });

    expect(signals[0].aborted).toBe(true);
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.pageNumber).toBe(1);
  });

  it('sets error for non-abort failures and stays idle when disabled', async () => {
    const fetcher = vi.fn(async () => {
      throw new Error('Network unavailable');
    });

    const { result, rerender } = renderHook(
      ({ enabled }) => useCursorPagination({ fetcher, resetKey: 'k', enabled }),
      { initialProps: { enabled: false } }
    );

    expect(fetcher).not.toHaveBeenCalled();
    expect(result.current.isLoading).toBe(false);

    rerender({ enabled: true });

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.error).toBe('Network unavailable');
  });
});
