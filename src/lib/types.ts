export type ModuleType = 'irregular' | 'phrasal';

export type RouteId =
  | 'home'
  | 'irregular'
  | 'phrasal'
  | 'dictionary'
  | 'review'
  | 'settings';

export type Separability = 'separable' | 'inseparable' | 'both';
export type Formality = 'formal' | 'neutral' | 'informal';

export interface IrregularVerb {
  id: string;
  level_id: number;
  frequency_rank: number;
  base_form: string;
  past_simple: string;
  past_participle: string;
  meaning_es: string;
  image_path: string;
  extra_letters: string;
  example_base: string;
  example_base_es: string;
  example_past: string;
  example_past_es: string;
  example_participle: string;
  example_part_es: string;
}

export interface PhrasalVerb {
  id: string;
  level_id: number;
  frequency_rank: number;
  base_verb: string;
  particle: string;
  full_form: string;
  meaning_es: string;
  simple_equivalent: string;
  separability: Separability;
  formality: Formality;
  image_path: string;
  extra_letters: string;
  example_en: string;
  example_es: string;
}

export interface LevelDefinition {
  id: number;
  module: ModuleType;
  title: string;
  description: string;
  min_mastery_ratio: number;
}

export interface LevelStatus {
  level: LevelDefinition;
  totalItems: number;
  masteredItems: number;
  practicedItems: number;
  masteryRatio: number;
  unlocked: boolean;
  completed: boolean;
}

export interface ItemProgress {
  itemType: ModuleType;
  itemId: string;
  repetitions: number;
  intervalDays: number;
  easeFactor: number;
  correctCount: number;
  wrongCount: number;
  isFavorite: boolean;
  isMastered: boolean;
  lastReviewedAt: number | null;
  nextReviewAt: number;
}

export interface LetterTile {
  index: number;
  ch: string;
  isDistractor: boolean;
}

export interface ScrambledWord {
  wordLengths: number[];
  tiles: LetterTile[];
}

export interface TriadValidation {
  baseCorrect: boolean;
  pastCorrect: boolean;
  participleCorrect: boolean;
  allCorrect: boolean;
}

export interface ManifestImageAsset {
  path: string;
  url: string;
  sha256: string;
  size_bytes: number;
}

export interface Manifest {
  schema_version: number;
  catalog_version: number;
  min_app_version_code: number;
  published_at: string;
  notes: string;
  catalog: {
    url: string;
    sha256: string;
    size_bytes: number;
  };
  images: ManifestImageAsset[];
}

export type OtaDecision =
  | 'UpToDate'
  | 'UpdateAvailable'
  | 'RequiresAppUpdate'
  | 'IncompatibleSchema';

export interface OtaPlan {
  decision: OtaDecision;
  downloadCatalog: boolean;
  imagesToDownloadCount: number;
  reason: string;
}

export interface UserSettings {
  darkMode: boolean;
  speechRate: number;
  unlockAllLevels: boolean;
}

export interface AppStorageState {
  version: number;
  progress: Record<string, ItemProgress>;
  settings: UserSettings;
}

export interface SearchEntry {
  itemType: ModuleType;
  id: string;
  title: string;
  subtitle: string;
  meaningEs: string;
  levelId: number;
  irregular?: IrregularVerb;
  phrasal?: PhrasalVerb;
}

export interface FocusTarget {
  module: ModuleType;
  itemId: string;
  levelId: number;
}
