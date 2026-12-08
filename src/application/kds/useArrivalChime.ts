import { useCallback, useEffect, useRef, useState } from 'react';
import { normalizeTaskKey } from '@/domain/services/transferFormattingService';
import {
  ensureUnlockedAudioContext,
  playDualToneArrivalChime,
} from '@/infrastructure/audio/arrivalChimePlayer';

export function useArrivalChime(showToast?: (message: string, type?: 'success' | 'info') => void) {
  const lastChimedLegRef = useRef<string>('');
  const audioCtxRef = useRef<AudioContext | null>(null);
  const chimedTaskKeysRef = useRef<Set<string>>(new Set());

  const [isChimeEnabled, setIsChimeEnabled] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('kds_arrival_chime_enabled');
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });

  const isChimeEnabledRef = useRef<boolean>(isChimeEnabled);
  useEffect(() => {
    isChimeEnabledRef.current = isChimeEnabled;
  }, [isChimeEnabled]);

  const unlockAudio = useCallback(() => {
    return ensureUnlockedAudioContext(audioCtxRef);
  }, []);

  useEffect(() => {
    const unlock = () => {
      unlockAudio();
    };
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('touchstart', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('touchstart', unlock);
      window.removeEventListener('keydown', unlock);
      if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
        void audioCtxRef.current.close().catch(() => {});
      }
      audioCtxRef.current = null;
    };
  }, [unlockAudio]);

  const playStationArrivalChime = useCallback(
    (dedupeKey?: string): boolean => {
      if (!isChimeEnabledRef.current) return false;
      const normKey = dedupeKey ? normalizeTaskKey(dedupeKey) : '';
      if (normKey) {
        if (chimedTaskKeysRef.current.has(normKey)) return false;
        chimedTaskKeysRef.current.add(normKey);
        if (chimedTaskKeysRef.current.size > 50) {
          const first = chimedTaskKeysRef.current.values().next().value;
          if (first) chimedTaskKeysRef.current.delete(first);
        }
      }

      const ctx = unlockAudio();
      if (!ctx) return false;
      return playDualToneArrivalChime(ctx);
    },
    [unlockAudio]
  );

  const handleToggleChime = useCallback(() => {
    setIsChimeEnabled((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('kds_arrival_chime_enabled', String(next));
      } catch {
        // ignore storage errors
      }
      if (next) {
        const ctx = unlockAudio();
        if (ctx) {
          playDualToneArrivalChime(ctx);
        }
        showToast?.('Đã bật âm báo khi AMR đến trạm/bàn.', 'success');
      } else {
        showToast?.('Đã tắt âm báo khi AMR đến trạm/bàn.', 'info');
      }
      return next;
    });
  }, [showToast, unlockAudio]);

  return {
    isChimeEnabled,
    lastChimedLegRef,
    playStationArrivalChime,
    handleToggleChime,
  };
}
