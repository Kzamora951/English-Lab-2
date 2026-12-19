import { useMemo, useState } from 'react';
import { ArrowRight, Bookmark, Play, Volume2 } from 'lucide-react';
import { ALL_SEARCH_ENTRIES, getProgress } from '../lib/catalog';
import { formatIntervalLabel, isDue, nowEpochSeconds } from '../lib/sm2';
import { FocusTarget, ItemProgress, ModuleType } from '../lib/types';
import { CircleBackButton, CircleSettingsButton } from './GameComponents';

type ReviewTab = 'due' | 'favorites';

interface ReviewViewProps {
  progressMap: Record<string, ItemProgress>;
  onRecordReview: (module: ModuleType, itemId: string, quality: number) => void;
  onToggleFavorite: (module: ModuleType, itemId: string) => void;
  onPracticeTarget: (target: FocusTarget) => void;
  onBack: () => void;
  onOpenSettings: () => void;
  onSpeak: (text: string) => void;
}

export function ReviewView({
  progressMap,
  onRecordReview,
  onToggleFavorite,
  onPracticeTarget,
  onBack,
  onOpenSettings,
  onSpeak,
}: ReviewViewProps) {
  const [tab, setTab] = useState<ReviewTab>('due');
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});

  const { dueEntries, favoriteEntries } = useMemo(() => {
    const now = nowEpochSeconds();
    const due = ALL_SEARCH_ENTRIES.filter((entry) => {
      const p = getProgress(progressMap, entry.itemType, entry.id);
      return isDue(p, now);
    });
    const favs = ALL_SEARCH_ENTRIES.filter((entry) => {
      const p = getProgress(progressMap, entry.itemType, entry.id);
      return p.isFavorite;
    });
    return { dueEntries: due, favoriteEntries: favs };
  }, [progressMap]);

  const activeList = tab === 'due' ? dueEntries : favoriteEntries;

  return (
    <div className="space-y-6">
      {/* Header matching reference screen 3 */}
      <div className="flex items-center justify-between gap-4">
        <CircleBackButton onClick={onBack} label="Volver al inicio" />
        <h1 className="font-display text-xl font-bold text-[#10233F] sm:text-2xl dark:text-[#EAF1FB]">
          Repaso y Favoritos
        </h1>
        <CircleSettingsButton onClick={onOpenSettings} className="md:hidden" />
        <span className="hidden h-11 w-11 shrink-0 md:inline-block" aria-hidden="true" />
      </div>

      <div className="space-y-1.5 text-center sm:text-left">
        <h2 className="font-display text-2xl font-extrabold tracking-tight text-[#10233F] dark:text-[#EAF1FB]">
          Refuerza lo que más importa
        </h2>
        <p className="text-sm text-[#5B6E88] dark:text-[#94A3B8]">
          Tarjetas pendientes del algoritmo SM-2 y verbos guardados para acceso rápido.
        </p>
      </div>

      {/* Outline chips matching reference screen 3 */}
      <div className="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={() => setTab('due')}
          className={`min-h-[44px] whitespace-nowrap rounded-full border-2 px-5 py-2 text-sm font-bold transition-colors ${
            tab === 'due'
              ? 'border-[#0E4D7B] bg-[#DCEEFF] text-[#0E4D7B] dark:border-[#60A5FA] dark:bg-[#17355E] dark:text-[#BFDBFE]'
              : 'border-[#DCE5F2] bg-white text-[#475569] hover:border-[#2563EB] dark:border-[#24344D] dark:bg-[#121C2E] dark:text-[#94A3B8]'
          }`}
        >
          Pendientes SM-2 ({dueEntries.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('favorites')}
          className={`min-h-[44px] whitespace-nowrap rounded-full border-2 px-5 py-2 text-sm font-bold transition-colors ${
            tab === 'favorites'
              ? 'border-[#0E4D7B] bg-[#DCEEFF] text-[#0E4D7B] dark:border-[#60A5FA] dark:bg-[#17355E] dark:text-[#BFDBFE]'
              : 'border-[#DCE5F2] bg-white text-[#475569] hover:border-[#2563EB] dark:border-[#24344D] dark:bg-[#121C2E] dark:text-[#94A3B8]'
          }`}
        >
          Favoritos ({favoriteEntries.length})
        </button>
      </div>

      {activeList.length === 0 ? (
        <div className="surface-card rounded-[28px] bg-white p-10 text-center dark:bg-[#121C2E]">
          <p className="font-display text-lg font-bold text-[#10233F] dark:text-[#EAF1FB]">
            {tab === 'due'
              ? 'No tienes repasos pendientes por ahora'
              : 'Aún no has guardado favoritos'}
          </p>
          <p className="mt-1.5 text-sm text-[#64748B] dark:text-[#94A3B8]">
            {tab === 'due'
              ? 'Practica verbos irregulares o phrasal verbs para programar tus repasos.'
              : 'Pulsa guardar en cualquier verbo o en el diccionario para encontrarlo aquí.'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {activeList.map((entry) => {
            const key = `${entry.itemType}_${entry.id}`;
            const p = getProgress(progressMap, entry.itemType, entry.id);
            const revealed = Boolean(revealedIds[key]) || tab === 'favorites';
            const speakText = entry.irregular
              ? `${entry.irregular.base_form}, ${entry.irregular.past_simple}, ${entry.irregular.past_participle}`
              : entry.phrasal?.full_form ?? entry.title;

            return (
              /* Deep ocean blue stacked horizontal card matching reference screen 3 */
              <article
                key={key}
                className="flex flex-col justify-between gap-4 rounded-[28px] bg-gradient-to-br from-[#0F5284] to-[#0B3C62] p-6 text-white sm:flex-row sm:items-center dark:from-[#164A82] dark:to-[#0E2F57]"
              >
                <div className="min-w-0 flex-1 space-y-1.5">
                  <p className="text-xs font-medium text-white/75">
                    {entry.itemType === 'irregular' ? 'Irregular' : 'Phrasal verb'} · Nivel {entry.levelId} · {formatIntervalLabel(p.intervalDays)}
                  </p>
                  <h3 className="font-display text-2xl font-bold leading-tight">
                    {entry.meaningEs}
                  </h3>
                  {revealed ? (
                    <p className="font-mono text-sm font-semibold text-[#BFDBFE]">
                      {entry.title}
                    </p>
                  ) : (
                    <p className="text-xs text-white/75">
                      Pulsa mostrar para ver la forma en inglés y calificarte.
                    </p>
                  )}

                  {tab === 'due' && revealed && (
                    <div className="flex flex-wrap items-center gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => onRecordReview(entry.itemType, entry.id, 1)}
                        className="rounded-full bg-[#FEE2E2] px-4 py-1.5 text-xs font-bold text-[#7F1D1D] transition-colors hover:bg-white"
                      >
                        De nuevo
                      </button>
                      <button
                        type="button"
                        onClick={() => onRecordReview(entry.itemType, entry.id, 4)}
                        className="rounded-full bg-white/20 px-4 py-1.5 text-xs font-bold text-white transition-colors hover:bg-white/30"
                      >
                        Bien
                      </button>
                      <button
                        type="button"
                        onClick={() => onRecordReview(entry.itemType, entry.id, 5)}
                        className="rounded-full bg-white px-4 py-1.5 text-xs font-bold text-[#0E4D7B] transition-colors hover:bg-[#DCEEFF]"
                      >
                        Fácil
                      </button>
                    </div>
                  )}
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  {revealed ? (
                    <button
                      type="button"
                      onClick={() => onSpeak(speakText)}
                      className="inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-full bg-white/20 px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-white/30"
                    >
                      <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                      Oír
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        setRevealedIds((prev) => ({ ...prev, [key]: true }))
                      }
                      className="inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-full bg-white/20 px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-white/30"
                    >
                      Mostrar
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => onToggleFavorite(entry.itemType, entry.id)}
                    aria-label={
                      p.isFavorite ? 'Quitar de favoritos' : 'Guardar favorito'
                    }
                    className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white transition-colors hover:bg-white/25"
                  >
                    <Bookmark
                      className="h-4 w-4"
                      fill={p.isFavorite ? 'currentColor' : 'none'}
                      aria-hidden="true"
                    />
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      onPracticeTarget({
                        module: entry.itemType,
                        itemId: entry.id,
                        levelId: entry.levelId,
                      })
                    }
                    className="inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-full bg-white px-5 py-2 text-sm font-bold text-[#0E4D7B] transition-colors hover:bg-[#DCEEFF]"
                  >
                    Practicar
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Subtle audio reminder */}
      <button
        type="button"
        onClick={() => onSpeak('Consistency builds fluency.')}
        className="inline-flex items-center gap-2 rounded-full bg-[#EDF2F8] px-4 py-2 text-xs font-semibold text-[#0E4D7B] hover:bg-[#DCEEFF] dark:bg-[#1C2A42] dark:text-[#93C5FD]"
      >
        <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
        Probar audio
      </button>
    </div>
  );
}
