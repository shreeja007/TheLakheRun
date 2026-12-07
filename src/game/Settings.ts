/** Player settings (T039), saved on this device. Storage may be blocked; settings then last the session. */
export interface GameSettings {
  musicVolume: number; // 0–1
  effectsVolume: number; // 0–1
  reduceShake: boolean;
  vibration: boolean;
  showOnScreenButtons: boolean;
  tapHalfSteer: boolean;
}

const STORAGE_KEY = 'lakhey-run.settings.v1';

export function isTouchDevice(): boolean {
  return navigator.maxTouchPoints > 0 || 'ontouchstart' in window;
}

// Safe storage access shared by settings and once-only UI guidance. Callers keep session state.
export function readStoredValue(key: string): string | null {
  try { return localStorage.getItem(key); } catch { return null; }
}

export function writeStoredValue(key: string, value: string): boolean {
  try { localStorage.setItem(key, value); return true; } catch { return false; }
}

export function isSettingsStorageAvailable(): boolean {
  try {
    const probe = '__lakhey_storage_probe__';
    localStorage.setItem(probe, '1');
    localStorage.removeItem(probe);
    return true;
  } catch {
    return false;
  }
}

export function defaultSettings(): GameSettings {
  return {
    musicVolume: 1,
    effectsVolume: 1,
    // Respect the device's reduced-motion preference until the player chooses.
    reduceShake: typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches,
    vibration: true,
    showOnScreenButtons: false,
    tapHalfSteer: false,
  };
}

export function loadSettings(): GameSettings {
  const settings = defaultSettings();
  try {
    const saved = JSON.parse(readStoredValue(STORAGE_KEY) ?? 'null') as Partial<GameSettings> | null;
    if (saved && typeof saved === 'object') {
      if (typeof saved.musicVolume === 'number') settings.musicVolume = clampVolume(saved.musicVolume);
      if (typeof saved.effectsVolume === 'number') settings.effectsVolume = clampVolume(saved.effectsVolume);
      if (typeof saved.reduceShake === 'boolean') settings.reduceShake = saved.reduceShake;
      if (typeof saved.vibration === 'boolean') settings.vibration = saved.vibration;
      if (typeof saved.showOnScreenButtons === 'boolean') settings.showOnScreenButtons = saved.showOnScreenButtons;
      if (typeof saved.tapHalfSteer === 'boolean') settings.tapHalfSteer = saved.tapHalfSteer;
    }
  } catch {
    // Unreadable or blocked storage: keep defaults.
  }
  return settings;
}

export function saveSettings(settings: GameSettings): boolean {
  return writeStoredValue(STORAGE_KEY, JSON.stringify(settings));
}

function clampVolume(value: number): number {
  return Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : 1;
}
