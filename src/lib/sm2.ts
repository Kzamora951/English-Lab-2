import { ItemProgress, ModuleType } from './types';

export const DEFAULT_EASE_FACTOR = 2.5;
export const MIN_EASE_FACTOR = 1.3;
export const MASTERED_MIN_REPETITIONS = 2;
export const MASTERED_MIN_INTERVAL_DAYS = 6;
export const SECONDS_PER_DAY = 86_400;

export function nowEpochSeconds(): number {
  return Math.floor(Date.now() / 1000);
}

export function makeProgressKey(itemType: ModuleType, itemId: string): string {
  return `${itemType}:${itemId}`;
}

export function createDefaultProgress(
  itemType: ModuleType,
  itemId: string,
): ItemProgress {
  return {
    itemType,
    itemId,
    repetitions: 0,
    intervalDays: 0,
    easeFactor: DEFAULT_EASE_FACTOR,
    correctCount: 0,
    wrongCount: 0,
    isFavorite: false,
    isMastered: false,
    lastReviewedAt: null,
    nextReviewAt: 0,
  };
}

export function isMasteredState(
  repetitions: number,
  intervalDays: number,
): boolean {
  return (
    repetitions >= MASTERED_MIN_REPETITIONS &&
    intervalDays >= MASTERED_MIN_INTERVAL_DAYS
  );
}

export function isDue(
  progress: ItemProgress,
  nowEpoch: number = nowEpochSeconds(),
): boolean {
  if (progress.lastReviewedAt === null) {
    return false;
  }
  return progress.nextReviewAt <= nowEpoch;
}

/**
 * Exact port of core/src/srs/sm2.rs apply_sm2.
 * Quality scale (0..=5):
 * - 0..=2: failed recall (resets repetitions and schedules short retry).
 * - 3..=5: successful recall (advances interval and updates ease factor).
 */
export function applySm2(
  current: ItemProgress,
  quality: number,
  nowEpoch: number = nowEpochSeconds(),
): ItemProgress {
  const q = Math.max(0, Math.min(5, Math.round(quality)));
  const next: ItemProgress = { ...current };

  if (q < 3) {
    next.repetitions = 0;
    next.intervalDays = 1;
    next.wrongCount += 1;
    next.isMastered = false;
  } else {
    if (next.repetitions === 0) {
      next.intervalDays = 1;
    } else if (next.repetitions === 1) {
      next.intervalDays = 6;
    } else {
      next.intervalDays = Math.max(
        1,
        Math.round(next.intervalDays * next.easeFactor),
      );
    }
    next.repetitions += 1;
    next.correctCount += 1;
    next.isMastered = isMasteredState(next.repetitions, next.intervalDays);
  }

  const diff = 5 - q;
  const delta = 0.1 - diff * (0.08 + diff * 0.02);
  next.easeFactor = Math.max(MIN_EASE_FACTOR, next.easeFactor + delta);
  next.lastReviewedAt = nowEpoch;
  next.nextReviewAt = nowEpoch + next.intervalDays * SECONDS_PER_DAY;

  return next;
}

export function formatIntervalLabel(intervalDays: number): string {
  if (intervalDays <= 0) return 'Nuevo';
  if (intervalDays === 1) return '1 día';
  if (intervalDays < 30) return `${intervalDays} días`;
  const months = Math.round(intervalDays / 30);
  return months === 1 ? '1 mes' : `${months} meses`;
}
