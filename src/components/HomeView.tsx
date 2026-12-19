import {
  ArrowRight,
  BookOpen,
  Bookmark,
  Layers,
  Play,
  Repeat2,
  Settings,
  Sparkles,
  Volume2,
} from 'lucide-react';
import {
  IRREGULAR_VERBS,
  LOCAL_MANIFEST,
  PHRASAL_VERBS,
  getLevelStatuses,
  getWordOfDay,
} from '../lib/catalog';
import { FocusTarget, ItemProgress, RouteId } from '../lib/types';
import { CircleSettingsButton } from './GameComponents';

interface HomeViewProps {
  progressMap: Record<string, ItemProgress>;
  dueCount: number;
  favoritesCount: number;
  masteredCount: number;
  unlockAllLevels: boolean;
  onNavigate: (route: RouteId) => void;
  onPracticeTarget: (target: FocusTarget) => void;
  onSpeak: (text: string) => void;
}

export function HomeView({
  progressMap,
  dueCount,
  favoritesCount,
  masteredCount,
  unlockAllLevels,
  onNavigate,
  onPracticeTarget,
  onSpeak,
}: HomeViewProps) {
  const wordOfDay = getWordOfDay();
  const totalCatalogItems = IRREGULAR_VERBS.length + PHRASAL_VERBS.length;
  const irrStatuses = getLevelStatuses('irregular', progressMap, unlockAllLevels);
  const pvStatuses = getLevelStatuses('phrasal', progressMap, unlockAllLevels);
  const irrMastered = irrStatuses.reduce((sum, s) => sum + s.masteredItems, 0);
  const pvMastered = pvStatuses.reduce((sum, s) => sum + s.masteredItems, 0);

  const wordOfDaySpeakText = wordOfDay.irregular
    ? `${wordOfDay.irregular.base_form}, ${wordOfDay.irregular.past_simple}, ${wordOfDay.irregular.past_participle}`
    : wordOfDay.phrasal?.full_form ?? wordOfDay.title;

  const actionCards: {
    id: RouteId;
    title: string;
    cta: string;
    subtitle: string;
    icon: typeof Layers;
    badgeClass: string;
  }[] = [
    {
      id: 'irregular',
      title: 'Verbos irregulares',
      cta: 'Practicar tríadas',
      subtitle: `${IRREGULAR_VERBS.length} verbos · 5 niveles`,
      icon: Layers,
      badgeClass: 'from-[#2563EB] to-[#0E4D7B] text-white',
    },
    {
      id: 'phrasal',
      title: 'Phrasal verbs',
      cta: 'Explorar ahora',
      subtitle: `${PHRASAL_VERBS.length} expresiones · 4 niveles`,
      icon: Repeat2,
      badgeClass: 'from-[#0284C7] to-[#0F4C81] text-white',
    },
    {
      id: 'review',
      title: 'Repaso diario',
      cta: dueCount > 0 ? `Repasar (${dueCount})` : 'Empezar repaso',
      subtitle: 'Algoritmo SM-2',
      icon: Sparkles,
      badgeClass: 'from-[#3B82F6] to-[#1D4ED8] text-white',
    },
    {
      id: 'dictionary',
      title: 'Diccionario offline',
      cta: 'Buscar verbos',
      subtitle: `${totalCatalogItems} entradas`,
      icon: BookOpen,
      badgeClass: 'from-[#0EA5E9] to-[#0369A1] text-white',
    },
    {
      id: 'review',
      title: 'Favoritos guardados',
      cta: favoritesCount > 0 ? `Ver (${favoritesCount})` : 'Abrir lista',
      subtitle: 'Acceso rápido',
      icon: Bookmark,
      badgeClass: 'from-[#1D4ED8] to-[#1E3A8A] text-white',
    },
    {
      id: 'settings',
      title: 'Ajustes y audio',
      cta: 'Configurar',
      subtitle: 'Tema, voz y OTA',
      icon: Settings,
      badgeClass: 'from-[#38BDF8] to-[#0284C7] text-white',
    },
  ];

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Mobile top bar with Settings access */}
      <div className="flex items-center justify-between gap-4 md:hidden">
        <span className="font-display text-xl font-extrabold tracking-tight text-[#0E4D7B] dark:text-[#93C5FD]">
          EnglishLab
        </span>
        <CircleSettingsButton onClick={() => onNavigate('settings')} />
      </div>

      {/* Greeting header (no mascot, crisp blue typography) */}
      <section className="flex flex-wrap items-end justify-between gap-4 md:pt-2">
        <div className="space-y-1.5">
          <p className="text-xs font-semibold text-[#2563EB] sm:text-sm dark:text-[#60A5FA]">
            Catálogo v{LOCAL_MANIFEST.catalog_version} · {totalCatalogItems} entradas
          </p>
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-[#10233F] sm:text-4xl dark:text-[#EAF1FB]">
            ¡Hola! ¿Qué practicamos hoy?
          </h1>
          <p className="text-xs text-[#5B6E88] sm:text-sm dark:text-[#94A3B8]">
            {masteredCount} de {totalCatalogItems} dominados · {dueCount} pendientes · {favoritesCount} favoritos
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('irregular')}
          className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 whitespace-nowrap rounded-full bg-[#2563EB] px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-[#2563EB]/25 transition-colors hover:bg-[#1D4ED8] sm:w-auto md:hidden"
        >
          Continuar práctica
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </section>

      {/* 2-column / 3-column grid of rounded-3xl action cards */}
      <section
        aria-label="Accesos principales"
        className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3"
      >
        {actionCards.map((card, index) => {
          const Icon = card.icon;
          return (
            <article
              key={`${card.id}-${index}`}
              className="surface-card flex flex-col justify-between gap-4 rounded-[24px] bg-white p-3.5 sm:gap-5 sm:rounded-[28px] sm:p-6 dark:bg-[#121C2E]"
            >
              <div className="flex items-start justify-between gap-2 sm:gap-3">
                <div className="min-w-0 space-y-1">
                  <h2 className="font-display text-[15px] font-bold leading-snug text-[#10233F] sm:text-xl dark:text-[#EAF1FB]">
                    {card.title}
                  </h2>
                  <p className="text-[11px] leading-snug text-[#64748B] sm:text-xs dark:text-[#94A3B8]">
                    {card.subtitle}
                  </p>
                </div>

                <div
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br shadow-sm sm:h-12 sm:w-12 sm:rounded-2xl ${card.badgeClass}`}
                >
                  <Icon className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true" />
                </div>
              </div>

              <button
                type="button"
                onClick={() => onNavigate(card.id)}
                className="min-h-[40px] w-full truncate rounded-full bg-[#EDF2F8] px-2.5 py-2 text-center text-[11px] font-bold text-[#10233F] transition-colors hover:bg-[#2563EB] hover:text-white sm:min-h-[44px] sm:px-4 sm:py-2.5 sm:text-sm dark:bg-[#1C2A42] dark:text-[#EAF1FB] dark:hover:bg-[#3B82F6] dark:hover:text-white"
              >
                {card.cta}
              </button>
            </article>
          );
        })}
      </section>

      {/* "Sigue tu progreso" card + deep ocean blue Palabra del día banner (mirrors reference screens 2 & 3) */}
      <section className="surface-card space-y-5 rounded-[30px] bg-white p-5 sm:p-7 dark:bg-[#121C2E]">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-xl font-bold text-[#10233F] dark:text-[#EAF1FB]">
            Sigue tu progreso
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('review')}
            className="whitespace-nowrap rounded-full bg-[#EDF2F8] px-4 py-2 text-xs font-bold text-[#10233F] transition-colors hover:bg-[#DCEEFF] hover:text-[#0E4D7B] dark:bg-[#1C2A42] dark:text-[#EAF1FB] dark:hover:bg-[#243656]"
          >
            Ver todo
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* Deep Ocean Blue featured card */}
          <article className="flex flex-col justify-between gap-5 rounded-[26px] bg-gradient-to-br from-[#0F5284] to-[#0B3C62] p-6 text-white lg:col-span-7 dark:from-[#164A82] dark:to-[#0E2F57]">
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-white/75">
                Palabra del día · {wordOfDay.subtitle}
              </p>
              <h3 className="font-mono text-2xl font-semibold tracking-tight sm:text-3xl">
                {wordOfDay.title}
              </h3>
              <p className="text-sm text-white/85">{wordOfDay.meaningEs}</p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onSpeak(wordOfDaySpeakText)}
                className="inline-flex min-h-[42px] items-center gap-2 whitespace-nowrap rounded-full bg-white/18 px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-white/28"
              >
                <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                Escuchar
              </button>
              <button
                type="button"
                onClick={() =>
                  onPracticeTarget({
                    module: wordOfDay.itemType,
                    itemId: wordOfDay.id,
                    levelId: wordOfDay.levelId,
                  })
                }
                className="inline-flex min-h-[42px] items-center gap-1.5 whitespace-nowrap rounded-full bg-white px-5 py-2 text-sm font-bold text-[#0E4D7B] transition-colors hover:bg-[#DCEEFF]"
              >
                Practicar
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </article>

          {/* Compact blue progress meters */}
          <div className="flex flex-col justify-center gap-4 rounded-[26px] bg-[#F3F6FA] p-5 lg:col-span-5 dark:bg-[#0D1626]">
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="font-semibold text-[#10233F] dark:text-[#EAF1FB]">
                  Verbos irregulares
                </span>
                <span className="font-mono text-xs font-semibold tabular-nums text-[#2563EB] dark:text-[#60A5FA]">
                  {irrMastered} / {IRREGULAR_VERBS.length}
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#DCE6F3] dark:bg-[#1C2A42]">
                <div
                  className="h-full rounded-full bg-[#2563EB] transition-all duration-300 dark:bg-[#60A5FA]"
                  style={{
                    width: `${Math.round((irrMastered / IRREGULAR_VERBS.length) * 100)}%`,
                  }}
                />
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="font-semibold text-[#10233F] dark:text-[#EAF1FB]">
                  Phrasal verbs
                </span>
                <span className="font-mono text-xs font-semibold tabular-nums text-[#0E4D7B] dark:text-[#38BDF8]">
                  {pvMastered} / {PHRASAL_VERBS.length}
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#DCE6F3] dark:bg-[#1C2A42]">
                <div
                  className="h-full rounded-full bg-[#0E4D7B] transition-all duration-300 dark:bg-[#38BDF8]"
                  style={{
                    width: `${Math.round((pvMastered / PHRASAL_VERBS.length) * 100)}%`,
                  }}
                />
              </div>
            </div>

            <button
              type="button"
              onClick={() => onSpeak('Keep practicing every day.')}
              className="mt-1 inline-flex items-center gap-1.5 self-start whitespace-nowrap text-xs font-semibold text-[#0E4D7B] hover:text-[#2563EB] dark:text-[#93C5FD]"
            >
              <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
              Probar audio del sistema
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
