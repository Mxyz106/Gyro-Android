import { DEFAULT_PREFERRED_DAYS } from '../data/constants';
import { GyroStore } from '../types/gyro';

const STORAGE_KEY = 'gyro_local_store_v1';

export function createDefaultStore(): GyroStore {
  return {
    profile: {
      experience: 'beginner',
      goal: 'muscle',
      daysPerWeek: 4,
      preferredDays: DEFAULT_PREFERRED_DAYS[4],
      sessionLength: 45,
      equipment: 'full_gym',
      unit: 'kg',
      onboarded: false,
    },
    theme: {
      mode: 'dark',
      accent: 'glacial',
      restSound: true,
    },
    plan: null,
    progression: {},
    activeSession: null,
    logs: [],
    bodyweights: [],
  };
}

export function loadStore(): GyroStore {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultStore();
    const parsed = JSON.parse(raw) as Partial<GyroStore>;
    const defaults = createDefaultStore();
    return {
      profile: { ...defaults.profile, ...(parsed.profile ?? {}) },
      theme: { ...defaults.theme, ...(parsed.theme ?? {}) },
      plan: parsed.plan ?? null,
      progression: parsed.progression ?? {},
      activeSession: parsed.activeSession ?? null,
      logs: Array.isArray(parsed.logs) ? parsed.logs : [],
      bodyweights: Array.isArray(parsed.bodyweights) ? parsed.bodyweights : [],
    };
  } catch {
    return createDefaultStore();
  }
}

export function saveStore(store: GyroStore): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Storage full or unavailable; fail silently to stay calm.
  }
}

export function clearStore(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage clear errors.
  }
}

export function playRestChime(): void {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(523.25, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(659.25, ctx.currentTime + 0.14);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.46);
  } catch {
    // Ignore audio errors if blocked by browser autoplay policy.
  }
}
