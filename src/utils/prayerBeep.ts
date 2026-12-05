import { getAndroidBridge } from './nativeAutoSilent';

const PRAYER_BEEP_KEY = 'khanqah_prayer_beep_enabled_v1';

let sharedAudioCtx: AudioContext | null = null;
let audioUnlocked = false;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Ctx) return null;
  if (!sharedAudioCtx || sharedAudioCtx.state === 'closed') {
    sharedAudioCtx = new Ctx();
  }
  return sharedAudioCtx;
}

export function initPrayerBeepAudioUnlock(): () => void {
  if (typeof window === 'undefined' || audioUnlocked) return () => {};
  const unlock = () => {
    try {
      const ctx = getAudioContext();
      if (ctx && ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      audioUnlocked = true;
    } catch {
      // Ignore unlock quirks
    }
  };
  window.addEventListener('pointerdown', unlock, { passive: true, once: true });
  window.addEventListener('keydown', unlock, { passive: true, once: true });
  return () => {
    window.removeEventListener('pointerdown', unlock);
    window.removeEventListener('keydown', unlock);
  };
}

export function isPrayerBeepEnabled(): boolean {
  try {
    const bridge = getAndroidBridge();
    if (bridge && typeof bridge.isPrayerBeepEnabled === 'function') {
      return Boolean(bridge.isPrayerBeepEnabled());
    }
    const raw = localStorage.getItem(PRAYER_BEEP_KEY);
    if (raw === null) return true;
    return raw !== 'false';
  } catch {
    return true;
  }
}

export function setPrayerBeepEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(PRAYER_BEEP_KEY, enabled ? 'true' : 'false');
  } catch {
    // Ignore storage errors
  }
  try {
    const bridge = getAndroidBridge();
    if (bridge && typeof bridge.setPrayerBeepEnabled === 'function') {
      bridge.setPrayerBeepEnabled(enabled);
    }
  } catch {
    // Ignore bridge errors
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('kdf-prayer-beep-changed', { detail: enabled }));
  }
}

/**
 * Plays a gentle, respectful two-tone prayer-time beep (works completely offline).
 */
export function playPrayerBeep(forceNativeTest = false): boolean {
  try {
    const bridge = getAndroidBridge();
    if (forceNativeTest && bridge && typeof bridge.testPrayerBeep === 'function') {
      bridge.testPrayerBeep();
      return true;
    }

    const ctx = getAudioContext();
    if (!ctx) return false;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    const now = ctx.currentTime;
    const notes = [
      { freq: 880, start: 0, dur: 0.16 },
      { freq: 1174.66, start: 0.2, dur: 0.24 },
    ];

    for (const note of notes) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(note.freq, now + note.start);

      gain.gain.setValueAtTime(0.0001, now + note.start);
      gain.gain.exponentialRampToValueAtTime(0.22, now + note.start + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + note.start + note.dur);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + note.start);
      osc.stop(now + note.start + note.dur + 0.02);
    }
    return true;
  } catch {
    return false;
  }
}
