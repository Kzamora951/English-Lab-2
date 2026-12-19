import { AppStorageState, UserSettings } from './types';

const STORAGE_KEY = 'englishlab_state_v1';

export const DEFAULT_SETTINGS: UserSettings = {
  darkMode: false,
  speechRate: 0.92,
  unlockAllLevels: false,
};

export function createInitialState(): AppStorageState {
  return {
    version: 1,
    progress: {},
    settings: { ...DEFAULT_SETTINGS },
  };
}

export function loadState(): AppStorageState {
  if (typeof window === 'undefined') return createInitialState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw) as Partial<AppStorageState>;
    return {
      version: 1,
      progress:
        parsed.progress && typeof parsed.progress === 'object'
          ? parsed.progress
          : {},
      settings: {
        ...DEFAULT_SETTINGS,
        ...(parsed.settings ?? {}),
      },
    };
  } catch {
    return createInitialState();
  }
}

export function saveState(state: AppStorageState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore quota errors
  }
}

export function parseImportedState(rawJson: string): AppStorageState | null {
  try {
    const parsed = JSON.parse(rawJson) as Partial<AppStorageState>;
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      !parsed.progress ||
      typeof parsed.progress !== 'object'
    ) {
      return null;
    }
    return {
      version: 1,
      progress: parsed.progress,
      settings: {
        ...DEFAULT_SETTINGS,
        ...(parsed.settings ?? {}),
      },
    };
  } catch {
    return null;
  }
}
