import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  ChevronDown,
  ChevronUp,
  Search,
  Volume2,
  X,
} from 'lucide-react';
import {
  ALL_SEARCH_ENTRIES,
  formatFormality,
  formatSeparability,
  getProgress,
} from '../lib/catalog';
import { FocusTarget, ItemProgress, ModuleType } from '../lib/types';
import { CircleBackButton, CircleSettingsButton } from './GameComponents';

type TypeFilter = 'all' | ModuleType;

interface DictionaryViewProps {
  progressMap: Record<string, ItemProgress>;
  onToggleFavorite: (module: ModuleType, itemId: string) => void;
  onPracticeTarget: (target: FocusTarget) => void;
  onBack: () => void;
  onOpenSettings: () => void;
  onSpeak: (text: string) => void;
}

export function DictionaryView({
  progressMap,
  onToggleFavorite,
  onPracticeTarget,
  onBack,
  onOpenSettings,
  onSpeak,
}: DictionaryViewProps) {
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');
  const [expandedKey, setExpandedKey] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ALL_SEARCH_ENTRIES.filter((entry) => {
      if (typeFilter !== 'all' && entry.itemType !== typeFilter) return false;
      if (!q) return true;
      return (
        entry.title.toLowerCase().includes(q) ||
        entry.meaningEs.toLowerCase().includes(q) ||
        entry.subtitle.toLowerCase().includes(q) ||
        (entry.irregular
          ? `${entry.irregular.base_form} ${entry.irregular.past_simple} ${entry.irregular.past_participle}`
              .toLowerCase()
              .includes(q)
          : false) ||
        (entry.phrasal
          ? `${entry.phrasal.base_verb} ${entry.phrasal.particle} ${entry.phrasal.simple_equivalent}`
              .toLowerCase()
              .includes(q)
          : false)
      );
    });
  }, [query, typeFilter]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <CircleBackButton onClick={onBack} label="Volver al inicio" />
        <h1 className="font-display text-xl font-bold text-[#10233F] sm:text-2xl dark:text-[#EAF1FB]">
          Diccionario
        </h1>
        <CircleSettingsButton onClick={onOpenSettings} className="md:hidden" />
        <span className="hidden shrink-0 font-mono text-sm font-semibold tabular-nums text-[#64748B] md:inline dark:text-[#94A3B8]">
          {filtered.length} / {ALL_SEARCH_ENTRIES.length}
        </span>
      </div>

      {/* Rounded Search + Filter Chips */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="surface-card relative flex-1 rounded-full bg-white dark:bg-[#121C2E]">
          <Search
            className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar verbo, partícula o significado"
            className="w-full rounded-full bg-transparent py-3 pl-11 pr-10 text-sm text-[#10233F] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 dark:text-[#EAF1FB]"
          />
          {query && (
            <button
              type="button"
              aria-label="Limpiar búsqueda"
              onClick={() => setQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-[#94A3B8] hover:text-[#10233F] dark:hover:text-[#EAF1FB]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          {(
            [
              { id: 'all', label: 'Todos' },
              { id: 'irregular', label: 'Irregulares' },
              { id: 'phrasal', label: 'Phrasal' },
            ] as const
          ).map((tab) => {
            const active = typeFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setTypeFilter(tab.id)}
                className={`min-h-[42px] whitespace-nowrap rounded-full border-2 px-4 py-1.5 text-xs font-bold transition-colors ${
                  active
                    ? 'border-[#0E4D7B] bg-[#DCEEFF] text-[#0E4D7B] dark:border-[#60A5FA] dark:bg-[#17355E] dark:text-[#BFDBFE]'
                    : 'border-[#DCE5F2] bg-white text-[#475569] hover:border-[#2563EB] dark:border-[#24344D] dark:bg-[#121C2E] dark:text-[#94A3B8]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Results */}
      {filtered.length === 0 ? (
        <div className="surface-card rounded-[28px] bg-white p-10 text-center dark:bg-[#121C2E]">
          <p className="text-sm text-[#64748B] dark:text-[#94A3B8]">
            No se encontraron resultados para “{query}”.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((entry) => {
            const key = `${entry.itemType}_${entry.id}`;
            const expanded = expandedKey === key;
            const progress = getProgress(progressMap, entry.itemType, entry.id);
            const speakText = entry.irregular
              ? `${entry.irregular.base_form}, ${entry.irregular.past_simple}, ${entry.irregular.past_participle}`
              : entry.phrasal?.full_form ?? entry.title;

            return (
              <article
                key={key}
                className="surface-card rounded-[26px] bg-white px-5 py-4 dark:bg-[#121C2E]"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setExpandedKey(expanded ? null : key)}
                    className="min-w-0 flex-1 text-left"
                  >
                    <p className="text-xs font-medium text-[#2563EB] dark:text-[#60A5FA]">
                      {entry.subtitle}
                    </p>
                    <p className="mt-0.5 font-mono text-base font-semibold text-[#10233F] dark:text-[#EAF1FB]">
                      {entry.title}
                    </p>
                    <p className="text-sm text-[#475569] dark:text-[#94A3B8]">
                      {entry.meaningEs}
                    </p>
                  </button>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onSpeak(speakText)}
                      aria-label={`Oír ${entry.title}`}
                      className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#EDF2F8] text-[#0E4D7B] transition-colors hover:bg-[#DCEEFF] dark:bg-[#1C2A42] dark:text-[#93C5FD]"
                    >
                      <Volume2 className="h-4 w-4" aria-hidden="true" />
                    </button>

                    <button
                      type="button"
                      onClick={() => onToggleFavorite(entry.itemType, entry.id)}
                      aria-label={
                        progress.isFavorite
                          ? 'Quitar de favoritos'
                          : 'Guardar favorito'
                      }
                      className={`inline-flex h-10 w-10 items-center justify-center rounded-full transition-colors ${
                        progress.isFavorite
                          ? 'bg-[#DCEEFF] text-[#2563EB] dark:bg-[#17355E] dark:text-[#60A5FA]'
                          : 'bg-[#EDF2F8] text-[#475569] hover:text-[#10233F] dark:bg-[#1C2A42] dark:text-[#94A3B8]'
                      }`}
                    >
                      <Bookmark
                        className="h-4 w-4"
                        fill={progress.isFavorite ? 'currentColor' : 'none'}
                        aria-hidden="true"
                      />
                    </button>

                    <button
                      type="button"
                      onClick={() => setExpandedKey(expanded ? null : key)}
                      aria-label={expanded ? 'Contraer ejemplos' : 'Ver ejemplos'}
                      className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#EDF2F8] text-[#475569] hover:text-[#10233F] dark:bg-[#1C2A42] dark:text-[#94A3B8]"
                    >
                      {expanded ? (
                        <ChevronUp className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <ChevronDown className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>

                {expanded && (
                  <div className="mt-4 space-y-3 border-t border-[#E6EDF6] pt-4 dark:border-[#22314A]">
                    {entry.irregular ? (
                      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                        <div className="rounded-2xl bg-[#F3F6FA] p-3.5 dark:bg-[#0D1626]">
                          <p className="text-xs font-semibold text-[#2563EB] dark:text-[#60A5FA]">
                            Presente · {entry.irregular.base_form}
                          </p>
                          <p className="mt-1 text-sm font-medium text-[#10233F] dark:text-[#EAF1FB]">
                            {entry.irregular.example_base}
                          </p>
                          <p className="mt-0.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
                            {entry.irregular.example_base_es}
                          </p>
                        </div>
                        <div className="rounded-2xl bg-[#F3F6FA] p-3.5 dark:bg-[#0D1626]">
                          <p className="text-xs font-semibold text-[#2563EB] dark:text-[#60A5FA]">
                            Pasado · {entry.irregular.past_simple}
                          </p>
                          <p className="mt-1 text-sm font-medium text-[#10233F] dark:text-[#EAF1FB]">
                            {entry.irregular.example_past}
                          </p>
                          <p className="mt-0.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
                            {entry.irregular.example_past_es}
                          </p>
                        </div>
                        <div className="rounded-2xl bg-[#F3F6FA] p-3.5 dark:bg-[#0D1626]">
                          <p className="text-xs font-semibold text-[#2563EB] dark:text-[#60A5FA]">
                            Participio · {entry.irregular.past_participle}
                          </p>
                          <p className="mt-1 text-sm font-medium text-[#10233F] dark:text-[#EAF1FB]">
                            {entry.irregular.example_participle}
                          </p>
                          <p className="mt-0.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
                            {entry.irregular.example_part_es}
                          </p>
                        </div>
                      </div>
                    ) : entry.phrasal ? (
                      <div className="space-y-1.5 rounded-2xl bg-[#F3F6FA] p-4 dark:bg-[#0D1626]">
                        <p className="text-xs font-semibold text-[#0E4D7B] dark:text-[#60A5FA]">
                          {formatSeparability(entry.phrasal.separability)} · {formatFormality(entry.phrasal.formality)}
                        </p>
                        <p className="text-sm font-medium text-[#10233F] dark:text-[#EAF1FB]">
                          {entry.phrasal.example_en}
                        </p>
                        <p className="text-sm text-[#475569] dark:text-[#94A3B8]">
                          {entry.phrasal.example_es}
                        </p>
                      </div>
                    ) : null}

                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() =>
                          onPracticeTarget({
                            module: entry.itemType,
                            itemId: entry.id,
                            levelId: entry.levelId,
                          })
                        }
                        className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-[#2563EB] px-5 py-2 text-xs font-bold text-white transition-colors hover:bg-[#1D4ED8] dark:bg-[#3B82F6]"
                      >
                        Practicar ahora
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
