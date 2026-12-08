import { useCallback, useEffect, useRef, useState } from 'react';

export interface CursorPageResponse<T> {
  items: T[];
  nextCursor: string | null;
  hasMore: boolean;
  error?: string | null;
}

export interface UseCursorPaginationOptions<T> {
  fetcher: (cursor: string | null, signal: AbortSignal) => Promise<CursorPageResponse<T>>;
  resetKey: string;
  enabled?: boolean;
}

export interface UseCursorPaginationResult<T> {
  items: T[];
  nextCursor: string | null;
  hasMore: boolean;
  pageNumber: number;
  canGoPrev: boolean;
  canGoNext: boolean;
  isLoading: boolean;
  error: string | null;
  goNext: () => void;
  goPrev: () => void;
  goFirst: () => void;
  refresh: (options?: { silent?: boolean }) => Promise<void>;
}

const isRequestCanceled = (err: unknown): boolean => {
  if (!err || typeof err !== 'object') return false;
  const candidate = err as { name?: string; code?: string };
  return (
    candidate.name === 'AbortError' ||
    candidate.name === 'CanceledError' ||
    candidate.code === 'ERR_CANCELED'
  );
};

export function useCursorPagination<T>({
  fetcher,
  resetKey,
  enabled = true,
}: UseCursorPaginationOptions<T>): UseCursorPaginationResult<T> {
  const [cursorStack, setCursorStack] = useState<(string | null)[]>([null]);
  const [items, setItems] = useState<T[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(enabled);
  const [error, setError] = useState<string | null>(null);

  const fetcherRef = useRef(fetcher);
  const abortControllerRef = useRef<AbortController | null>(null);
  const prevResetKeyRef = useRef<string>(resetKey);
  const requestSeqRef = useRef<number>(0);

  useEffect(() => {
    fetcherRef.current = fetcher;
  }, [fetcher]);

  const currentCursor = cursorStack[cursorStack.length - 1] ?? null;

  const executeFetch = useCallback(
    async (cursorToFetch: string | null, silent = false) => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }

      const controller = new AbortController();
      abortControllerRef.current = controller;
      const requestSeq = ++requestSeqRef.current;

      if (!silent) {
        setIsLoading(true);
      }
      setError(null);

      try {
        const res = await fetcherRef.current(cursorToFetch, controller.signal);
        if (controller.signal.aborted || requestSeq !== requestSeqRef.current) {
          return;
        }

        setItems(Array.isArray(res.items) ? res.items : []);
        setNextCursor(res.nextCursor ?? null);
        setHasMore(Boolean(res.hasMore));
        setError(res.error ?? null);
      } catch (err) {
        if (controller.signal.aborted || isRequestCanceled(err)) {
          return;
        }
        if (requestSeq !== requestSeqRef.current) {
          return;
        }
        const message =
          err instanceof Error && err.message
            ? err.message
            : 'Không thể tải dữ liệu phân trang.';
        setError(message);
      } finally {
        if (!controller.signal.aborted && requestSeq === requestSeqRef.current) {
          setIsLoading(false);
        }
      }
    },
    []
  );

  useEffect(() => {
    if (!enabled) {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      setIsLoading(false);
      return;
    }

    if (prevResetKeyRef.current !== resetKey) {
      prevResetKeyRef.current = resetKey;
      if (cursorStack.length > 1 || cursorStack[0] !== null) {
        setCursorStack([null]);
        return;
      }
    }

    void executeFetch(currentCursor, false);

    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, [enabled, resetKey, currentCursor, cursorStack, executeFetch]);

  const pageNumber = cursorStack.length;
  const canGoPrev = cursorStack.length > 1;
  const canGoNext = hasMore && Boolean(nextCursor);

  const goNext = useCallback(() => {
    if (!hasMore || !nextCursor || isLoading) return;
    setCursorStack((prev) => [...prev, nextCursor]);
  }, [hasMore, nextCursor, isLoading]);

  const goPrev = useCallback(() => {
    if (cursorStack.length <= 1 || isLoading) return;
    setCursorStack((prev) => (prev.length > 1 ? prev.slice(0, -1) : prev));
  }, [cursorStack.length, isLoading]);

  const goFirst = useCallback(() => {
    if (cursorStack.length <= 1) return;
    setCursorStack([null]);
  }, [cursorStack.length]);

  const refresh = useCallback(
    async (options?: { silent?: boolean }) => {
      if (!enabled) return;
      await executeFetch(currentCursor, Boolean(options?.silent));
    },
    [enabled, currentCursor, executeFetch]
  );

  return {
    items,
    nextCursor,
    hasMore,
    pageNumber,
    canGoPrev,
    canGoNext,
    isLoading,
    error,
    goNext,
    goPrev,
    goFirst,
    refresh,
  };
}
