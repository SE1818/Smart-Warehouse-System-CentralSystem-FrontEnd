/**
 * Web Audio API helper for KDS station arrival chime (TC-WF03-10).
 */
export function ensureUnlockedAudioContext(
  audioCtxRef: { current: AudioContext | null }
): AudioContext | null {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!audioCtxRef.current || audioCtxRef.current.state === 'closed') {
      audioCtxRef.current = new AudioCtx();
    }
    if (audioCtxRef.current.state === 'suspended') {
      void audioCtxRef.current.resume().catch(() => {});
    }
    return audioCtxRef.current;
  } catch {
    return null;
  }
}

export function playDualToneArrivalChime(ctx: AudioContext): boolean {
  try {
    const scheduleTone = () => {
      const now = ctx.currentTime;
      [587.33, 880].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.14);
        gain.gain.setValueAtTime(0.12, now + idx * 0.14);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.14 + 0.25);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.onended = () => {
          osc.disconnect();
          gain.disconnect();
        };
        osc.start(now + idx * 0.14);
        osc.stop(now + idx * 0.14 + 0.26);
      });
    };

    if (ctx.state === 'suspended') {
      void ctx.resume().then(scheduleTone).catch(() => {});
    } else {
      scheduleTone();
    }
    return true;
  } catch {
    return false;
  }
}
