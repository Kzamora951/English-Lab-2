import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Bookmark,
  Home,
  Layers,
  Repeat2,
  Settings,
} from 'lucide-react';
import { DictionaryView } from './components/DictionaryView';
import { HomeView } from './components/HomeView';
import { IrregularView } from './components/IrregularView';
import { PhrasalView } from './components/PhrasalView';
import { ReviewView } from './components/ReviewView';
import { SettingsView } from './components/SettingsView';
import {
  applySm2,
  createDefaultProgress,
  isDue,
  makeProgressKey,
  nowEpochSeconds,
} from './lib/sm2';
import { loadState, parseImportedState, saveState } from './lib/storage';
import { speakEnglish } from './lib/tts';
import {
  AppStorageState,
  FocusTarget,
  ModuleType,
  RouteId,
  UserSettings,
} from './lib/types';

const NAV_ITEMS: {
  id: RouteId;
  label: string;
  mobileLabel: string;
  icon: typeof Home;
}[] = [
  { id: 'home', label: 'Inicio', mobileLabel: 'Inicio', icon: Home },
  { id: 'irregular', label: 'Irregulares', mobileLabel: 'Verbos', icon: Layers },
  { id: 'phrasal', label: 'Phrasal', mobileLabel: 'Phrasal', icon: Repeat2 },
  { id: 'dictionary', label: 'Diccionario', mobileLabel: 'Buscar', icon: BookOpen },
  { id: 'review', label: 'Repaso', mobileLabel: 'Repaso', icon: Bookmark },
];

export default function App() {
  const [state, setState] = useState<AppStorageState>(() => loadState());
  const [route, setRoute] = useState<RouteId>('home');
  const [focusTarget, setFocusTarget] = useState<FocusTarget | null>(null);

  useEffect(() => {
    saveState(state);
  }, [state]);

  useEffect(() => {
    const root = document.documentElement;
    if (state.settings.darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [state.settings.darkMode]);

  const handleRecordReview = useCallback(
    (module: ModuleType, itemId: string, quality: number) => {
      const key = makeProgressKey(module, itemId);
      setState((prev) => {
        const current =
          prev.progress[key] ?? createDefaultProgress(module, itemId);
        const updated = applySm2(current, quality, nowEpochSeconds());
        return {
          ...prev,
          progress: {
            ...prev.progress,
            [key]: updated,
          },
        };
      });
    },
    [],
  );

  const handleToggleFavorite = useCallback(
    (module: ModuleType, itemId: string) => {
      const key = makeProgressKey(module, itemId);
      setState((prev) => {
        const current =
          prev.progress[key] ?? createDefaultProgress(module, itemId);
        return {
          ...prev,
          progress: {
            ...prev.progress,
            [key]: {
              ...current,
              isFavorite: !current.isFavorite,
            },
          },
        };
      });
    },
    [],
  );

  const handleUpdateSettings = useCallback((patch: Partial<UserSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        ...patch,
      },
    }));
  }, []);

  const handleImportState = useCallback((rawJson: string): boolean => {
    const parsed = parseImportedState(rawJson);
    if (!parsed) return false;
    setState(parsed);
    return true;
  }, []);

  const handleResetProgress = useCallback(() => {
    setState((prev) => ({
      ...prev,
      progress: {},
    }));
  }, []);

  const handleSpeak = useCallback(
    (text: string) => {
      speakEnglish(text, state.settings.speechRate);
    },
    [state.settings.speechRate],
  );

  const handlePracticeTarget = useCallback((target: FocusTarget) => {
    setFocusTarget(target);
    setRoute(target.module);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleNavigate = useCallback((nextRoute: RouteId) => {
    setRoute(nextRoute);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const clearFocusTarget = useCallback(() => {
    setFocusTarget(null);
  }, []);

  const stats = useMemo(() => {
    const now = nowEpochSeconds();
    let dueCount = 0;
    let favoritesCount = 0;
    let masteredCount = 0;

    for (const entry of Object.values(state.progress)) {
      if (isDue(entry, now)) dueCount += 1;
      if (entry.isFavorite) favoritesCount += 1;
      if (entry.isMastered) masteredCount += 1;
    }

    return { dueCount, favoritesCount, masteredCount };
  }, [state.progress]);

  return (
    <div className="flex min-h-screen flex-col bg-[#F3F6FA] text-[#10233F] transition-colors dark:bg-[#0A111F] dark:text-[#EAF1FB]">
      {/* Desktop Top Bar (3-zone contract) */}
      <header className="sticky top-0 z-30 hidden border-b border-[#E3EAF4]/80 bg-[#F3F6FA]/85 backdrop-blur-md md:block dark:border-[#1E2B42] dark:bg-[#0A111F]/85">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-6 lg:px-8">
          <button
            type="button"
            onClick={() => handleNavigate('home')}
            className="shrink-0 whitespace-nowrap font-display text-xl font-extrabold tracking-tight text-[#0E4D7B] transition-colors hover:text-[#2563EB] dark:text-[#93C5FD] dark:hover:text-[#BFDBFE]"
          >
            EnglishLab
          </button>

          <nav
            aria-label="Navegación principal"
            className="flex items-center gap-2"
          >
            {NAV_ITEMS.map((item) => {
              const active = route === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavigate(item.id)}
                  className={`shrink-0 whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
                    active
                      ? 'bg-[#DCEEFF] text-[#0E4D7B] dark:bg-[#17355E] dark:text-[#BFDBFE]'
                      : 'text-[#475569] hover:bg-white/70 hover:text-[#10233F] dark:text-[#94A3B8] dark:hover:bg-[#121C2E] dark:hover:text-[#EAF1FB]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="flex shrink-0 items-center">
            <button
              type="button"
              onClick={() => handleNavigate('settings')}
              className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-4 py-2 text-xs font-bold transition-colors ${
                route === 'settings'
                  ? 'bg-[#2563EB] text-white dark:bg-[#60A5FA] dark:text-[#0A172B]'
                  : 'bg-[#0E4D7B] text-white hover:bg-[#2563EB] dark:bg-[#EAF1FB] dark:text-[#0A111F] dark:hover:bg-[#60A5FA]'
              }`}
            >
              <Settings className="h-3.5 w-3.5" aria-hidden="true" />
              Ajustes
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-28 pt-5 sm:px-6 md:pb-12 md:pt-8 lg:px-8">
        {route === 'home' && (
          <HomeView
            progressMap={state.progress}
            dueCount={stats.dueCount}
            favoritesCount={stats.favoritesCount}
            masteredCount={stats.masteredCount}
            unlockAllLevels={state.settings.unlockAllLevels}
            onNavigate={handleNavigate}
            onPracticeTarget={handlePracticeTarget}
            onSpeak={handleSpeak}
          />
        )}

        {route === 'irregular' && (
          <IrregularView
            progressMap={state.progress}
            unlockAllLevels={state.settings.unlockAllLevels}
            focusTarget={focusTarget}
            onClearFocus={clearFocusTarget}
            onRecordReview={handleRecordReview}
            onToggleFavorite={handleToggleFavorite}
            onBack={() => handleNavigate('home')}
            onOpenSettings={() => handleNavigate('settings')}
            onSpeak={handleSpeak}
          />
        )}

        {route === 'phrasal' && (
          <PhrasalView
            progressMap={state.progress}
            unlockAllLevels={state.settings.unlockAllLevels}
            focusTarget={focusTarget}
            onClearFocus={clearFocusTarget}
            onRecordReview={handleRecordReview}
            onToggleFavorite={handleToggleFavorite}
            onBack={() => handleNavigate('home')}
            onOpenSettings={() => handleNavigate('settings')}
            onSpeak={handleSpeak}
          />
        )}

        {route === 'dictionary' && (
          <DictionaryView
            progressMap={state.progress}
            onToggleFavorite={handleToggleFavorite}
            onPracticeTarget={handlePracticeTarget}
            onBack={() => handleNavigate('home')}
            onOpenSettings={() => handleNavigate('settings')}
            onSpeak={handleSpeak}
          />
        )}

        {route === 'review' && (
          <ReviewView
            progressMap={state.progress}
            onRecordReview={handleRecordReview}
            onToggleFavorite={handleToggleFavorite}
            onPracticeTarget={handlePracticeTarget}
            onBack={() => handleNavigate('home')}
            onOpenSettings={() => handleNavigate('settings')}
            onSpeak={handleSpeak}
          />
        )}

        {route === 'settings' && (
          <SettingsView
            state={state}
            onUpdateSettings={handleUpdateSettings}
            onImportState={handleImportState}
            onResetProgress={handleResetProgress}
            onBack={() => handleNavigate('home')}
            onSpeak={handleSpeak}
          />
        )}
      </main>

      {/* Quiet Desktop Footer */}
      <footer className="hidden border-t border-[#E3EAF4] py-5 md:block dark:border-[#1E2B42]">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 text-xs text-[#64748B] lg:px-8 dark:text-[#94A3B8]">
          <span>EnglishLab · Práctica offline de verbos irregulares y phrasal verbs</span>
          <span>Repetición espaciada SM-2 · Guardado local</span>
        </div>
      </footer>

      {/* Floating Capsule Bottom Dock (Mobile) — mirrors reference screen 2 */}
      <div className="pointer-events-none fixed inset-x-0 bottom-3 z-40 flex justify-center px-3 md:hidden">
        <nav
          aria-label="Navegación móvil"
          className="dock-shadow pointer-events-auto grid w-full max-w-md grid-cols-5 items-center rounded-full bg-white/95 p-1.5 backdrop-blur-md dark:bg-[#121C2E]/95"
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = route === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                className={`flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-full px-1 py-1.5 text-[10px] font-semibold transition-colors ${
                  active
                    ? 'bg-[#DCEEFF] text-[#0E4D7B] dark:bg-[#1B3A66] dark:text-[#93C5FD]'
                    : 'text-[#64748B] hover:text-[#10233F] dark:text-[#94A3B8]'
                }`}
              >
                <Icon className="h-4.5 w-4.5" strokeWidth={active ? 2.4 : 2} aria-hidden="true" />
                <span className="truncate">{item.mobileLabel}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
