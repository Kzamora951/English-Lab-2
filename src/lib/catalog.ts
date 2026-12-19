import irregularRaw from '../data/irregular_verbs.json';
import levelsRaw from '../data/levels.json';
import manifestRaw from '../data/manifest.json';
import phrasalRaw from '../data/phrasal_verbs.json';
import { isLevelCompleted, masteryRatio } from './game';
import { createDefaultProgress, makeProgressKey } from './sm2';
import {
  IrregularVerb,
  ItemProgress,
  LevelDefinition,
  LevelStatus,
  Manifest,
  ModuleType,
  PhrasalVerb,
  SearchEntry,
} from './types';

export const IRREGULAR_VERBS: IrregularVerb[] =
  irregularRaw as IrregularVerb[];

export const PHRASAL_VERBS: PhrasalVerb[] = phrasalRaw as PhrasalVerb[];

export const LEVELS: LevelDefinition[] = levelsRaw as LevelDefinition[];

export const LOCAL_MANIFEST: Manifest = manifestRaw as Manifest;

export const IRREGULAR_LEVELS = LEVELS.filter(
  (l) => l.module === 'irregular',
).sort((a, b) => a.id - b.id);

export const PHRASAL_LEVELS = LEVELS.filter((l) => l.module === 'phrasal').sort(
  (a, b) => a.id - b.id,
);

export const PHRASAL_BASE_VERBS: string[] = Array.from(
  new Set(PHRASAL_VERBS.map((v) => v.base_verb)),
).sort((a, b) => a.localeCompare(b));

export const PHRASAL_PARTICLES: string[] = Array.from(
  new Set(PHRASAL_VERBS.map((v) => v.particle)),
).sort((a, b) => a.localeCompare(b));

export const ALL_SEARCH_ENTRIES: SearchEntry[] = [
  ...IRREGULAR_VERBS.map((v) => ({
    itemType: 'irregular' as const,
    id: v.id,
    title: `${v.base_form} · ${v.past_simple} · ${v.past_participle}`,
    subtitle: `Irregular · Nivel ${v.level_id}`,
    meaningEs: v.meaning_es,
    levelId: v.level_id,
    irregular: v,
  })),
  ...PHRASAL_VERBS.map((v) => ({
    itemType: 'phrasal' as const,
    id: v.id,
    title: v.full_form,
    subtitle: `Phrasal verb · Nivel ${v.level_id} · Equiv.: ${v.simple_equivalent}`,
    meaningEs: v.meaning_es,
    levelId: v.level_id,
    phrasal: v,
  })),
];

export function getLevelStatuses(
  module: ModuleType,
  progressMap: Record<string, ItemProgress>,
  unlockAllLevels: boolean = false,
): LevelStatus[] {
  const levels = module === 'irregular' ? IRREGULAR_LEVELS : PHRASAL_LEVELS;
  const items = module === 'irregular' ? IRREGULAR_VERBS : PHRASAL_VERBS;

  let previousCompleted = true;

  return levels.map((level, index) => {
    const levelItems = items.filter((item) => item.level_id === level.id);
    const totalItems = levelItems.length;
    let masteredItems = 0;
    let practicedItems = 0;

    for (const item of levelItems) {
      const p = progressMap[makeProgressKey(module, item.id)];
      if (p) {
        if (p.isMastered) masteredItems += 1;
        if (p.lastReviewedAt !== null) practicedItems += 1;
      }
    }

    const ratio = masteryRatio(totalItems, masteredItems);
    const completed = isLevelCompleted(
      totalItems,
      masteredItems,
      level.min_mastery_ratio,
    );
    const unlocked = unlockAllLevels || index === 0 || previousCompleted;
    previousCompleted = completed;

    return {
      level,
      totalItems,
      masteredItems,
      practicedItems,
      masteryRatio: ratio,
      unlocked,
      completed,
    };
  });
}

export function getProgress(
  progressMap: Record<string, ItemProgress>,
  itemType: ModuleType,
  itemId: string,
): ItemProgress {
  return (
    progressMap[makeProgressKey(itemType, itemId)] ??
    createDefaultProgress(itemType, itemId)
  );
}

/**
 * Deterministic daily word picker matching WordOfDayWidget behavior.
 */
export function getWordOfDay(): SearchEntry {
  const now = new Date();
  const daySeed =
    now.getFullYear() * 10000 + (now.getMonth() + 1) * 100 + now.getDate();
  const index = daySeed % ALL_SEARCH_ENTRIES.length;
  return ALL_SEARCH_ENTRIES[index];
}

export function formatSeparability(value: PhrasalVerb['separability']): string {
  switch (value) {
    case 'separable':
      return 'Separable';
    case 'inseparable':
      return 'Inseparable';
    case 'both':
      return 'Separable / inseparable';
  }
}

export function formatFormality(value: PhrasalVerb['formality']): string {
  switch (value) {
    case 'formal':
      return 'Formal';
    case 'informal':
      return 'Informal';
    case 'neutral':
      return 'Neutral';
  }
}
