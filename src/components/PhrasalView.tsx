import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Check,
  Lock,
  Sparkles,
} from 'lucide-react';
import {
  PHRASAL_BASE_VERBS,
  PHRASAL_PARTICLES,
  PHRASAL_VERBS,
  formatFormality,
  formatSeparability,
  getLevelStatuses,
  getProgress,
} from '../lib/catalog';
import { scrambleWord, validateCompactLetters } from '../lib/game';
import { formatIntervalLabel } from '../lib/sm2';
import { FocusTarget, ItemProgress, LetterTile } from '../lib/types';
import {
  CircleBackButton,
  CircleSettingsButton,
  ExampleDisclosure,
  FeedbackSheet,
  ScrambledLetterPad,
  SegmentedProgressBar,
  TtsButton,
  WordSlotsRow,
} from './GameComponents';

type FilterMode = 'level' | 'base_verb' | 'particle';

interface PhrasalViewProps {
  progressMap: Record<string, ItemProgress>;
  unlockAllLevels: boolean;
  focusTarget: FocusTarget | null;
  onClearFocus: () => void;
  onRecordReview: (module: 'phrasal', itemId: string, quality: number) => void;
  onToggleFavorite: (module: 'phrasal', itemId: string) => void;
  onBack: () => void;
  onOpenSettings: () => void;
  onSpeak: (text: string) => void;
}

export function PhrasalView({
  progressMap,
  unlockAllLevels,
  focusTarget,
  onClearFocus,
  onRecordReview,
  onToggleFavorite,
  onBack,
  onOpenSettings,
  onSpeak,
}: PhrasalViewProps) {
  const levelStatuses = useMemo(
    () => getLevelStatuses('phrasal', progressMap, unlockAllLevels),
    [progressMap, unlockAllLevels],
  );

  const [filterMode, setFilterMode] = useState<FilterMode>('level');
  const [selectedLevelId, setSelectedLevelId] = useState<number>(1);
  const [selectedBaseVerb, setSelectedBaseVerb] = useState<string>(
    PHRASAL_BASE_VERBS[0] ?? 'get',
  );
  const [selectedParticle, setSelectedParticle] = useState<string>(
    PHRASAL_PARTICLES[0] ?? 'up',
  );

  const [itemIndex, setItemIndex] = useState<number>(0);
  const [selectedIndices, setSelectedIndices] = useState<number[]>([]);
  const [status, setStatus] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [mistakes, setMistakes] = useState<number>(0);
  const [exampleExpanded, setExampleExpanded] = useState<boolean>(false);
  const [attemptSeed, setAttemptSeed] = useState<number>(1);
  const [revealedAnswer, setRevealedAnswer] = useState<boolean>(false);

  const filteredItems = useMemo(() => {
    let list = PHRASAL_VERBS;
    if (filterMode === 'level') {
      list = PHRASAL_VERBS.filter((v) => v.level_id === selectedLevelId);
    } else if (filterMode === 'base_verb') {
      list = PHRASAL_VERBS.filter((v) => v.base_verb === selectedBaseVerb);
    } else {
      list = PHRASAL_VERBS.filter((v) => v.particle === selectedParticle);
    }
    return [...list].sort((a, b) => a.frequency_rank - b.frequency_rank);
  }, [filterMode, selectedLevelId, selectedBaseVerb, selectedParticle]);

  useEffect(() => {
    if (!focusTarget || focusTarget.module !== 'phrasal') return;
    setFilterMode('level');
    setSelectedLevelId(focusTarget.levelId);
    const list = PHRASAL_VERBS.filter(
      (v) => v.level_id === focusTarget.levelId,
    ).sort((a, b) => a.frequency_rank - b.frequency_rank);
    const idx = list.findIndex((v) => v.id === focusTarget.itemId);
    setItemIndex(idx >= 0 ? idx : 0);
    setSelectedIndices([]);
    setStatus('idle');
    setMistakes(0);
    setExampleExpanded(false);
    setRevealedAnswer(false);
    onClearFocus();
  }, [focusTarget, onClearFocus]);

  const currentVerb = filteredItems[itemIndex] ?? filteredItems[0];

  const scrambled = useMemo(() => {
    if (!currentVerb) {
      return { wordLengths: [], tiles: [] as LetterTile[] };
    }
    return scrambleWord(
      currentVerb.full_form,
      currentVerb.extra_letters,
      `${currentVerb.id}_${attemptSeed}`,
    );
  }, [currentVerb, attemptSeed]);

  const totalSlots = useMemo(
    () => scrambled.wordLengths.reduce((sum, n) => sum + n, 0),
    [scrambled.wordLengths],
  );

  const selectedLetters = useMemo(
    () =>
      selectedIndices.map(
        (tileIdx) => scrambled.tiles.find((t) => t.index === tileIdx)?.ch ?? '',
      ),
    [selectedIndices, scrambled.tiles],
  );

  const usedIndices = useMemo(
    () => new Set<number>(selectedIndices),
    [selectedIndices],
  );

  const currentProgress = currentVerb
    ? getProgress(progressMap, 'phrasal', currentVerb.id)
    : null;

  const resetInput = useCallback(() => {
    setSelectedIndices([]);
    setStatus('idle');
    setRevealedAnswer(false);
  }, []);

  const handleFilterChange = (nextMode: FilterMode) => {
    setFilterMode(nextMode);
    setItemIndex(0);
    setMistakes(0);
    setExampleExpanded(false);
    setAttemptSeed((s) => s + 1);
    resetInput();
  };

  const handleSwitchItem = useCallback(
    (nextIdx: number) => {
      if (filteredItems.length === 0) return;
      const safeIdx = (nextIdx + filteredItems.length) % filteredItems.length;
      setItemIndex(safeIdx);
      setMistakes(0);
      setExampleExpanded(false);
      setAttemptSeed((s) => s + 1);
      resetInput();
    },
    [filteredItems.length, resetInput],
  );

  const handleTileClick = useCallback(
    (tile: LetterTile) => {
      if (status === 'correct') return;
      if (selectedIndices.length >= totalSlots) return;
      if (usedIndices.has(tile.index)) return;
      setSelectedIndices((prev) => [...prev, tile.index]);
      if (status === 'wrong') {
        setStatus('idle');
        setRevealedAnswer(false);
      }
    },
    [status, selectedIndices.length, totalSlots, usedIndices],
  );

  const handleSlotTap = (slotIdx: number) => {
    if (status === 'correct') return;
    setSelectedIndices((prev) => prev.filter((_, idx) => idx !== slotIdx));
    if (status === 'wrong') {
      setStatus('idle');
      setRevealedAnswer(false);
    }
  };

  const handleUndo = useCallback(() => {
    if (status === 'correct') return;
    setSelectedIndices((prev) => prev.slice(0, -1));
    if (status === 'wrong') {
      setStatus('idle');
      setRevealedAnswer(false);
    }
  }, [status]);

  const handleCheck = useCallback(() => {
    if (!currentVerb || selectedIndices.length < totalSlots) return;
    const ok = validateCompactLetters(currentVerb.full_form, selectedLetters);
    if (ok) {
      setStatus('correct');
      const quality = mistakes === 0 ? 5 : mistakes === 1 ? 4 : 3;
      onRecordReview('phrasal', currentVerb.id, quality);
      onSpeak(currentVerb.full_form);
    } else {
      setStatus('wrong');
      setMistakes((m) => m + 1);
    }
  }, [
    currentVerb,
    selectedIndices.length,
    totalSlots,
    selectedLetters,
    mistakes,
    onRecordReview,
    onSpeak,
  ]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const tag = (event.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (event.key === 'Backspace') {
        event.preventDefault();
        handleUndo();
        return;
      }

      if (event.key === 'Enter') {
        event.preventDefault();
        if (status === 'correct') {
          handleSwitchItem(itemIndex + 1);
        } else if (selectedIndices.length === totalSlots && totalSlots > 0) {
          handleCheck();
        }
        return;
      }

      if (/^[a-zA-Z]$/.test(event.key) && status !== 'correct') {
        const lower = event.key.toLowerCase();
        const match = scrambled.tiles.find(
          (t) => t.ch === lower && !usedIndices.has(t.index),
        );
        if (match) {
          event.preventDefault();
          handleTileClick(match);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    handleUndo,
    handleSwitchItem,
    handleCheck,
    handleTileClick,
    itemIndex,
    status,
    selectedIndices.length,
    totalSlots,
    scrambled.tiles,
    usedIndices,
  ]);

  return (
    <div className="space-y-6">
      {/* Header matching reference screen 3 */}
      <div className="flex items-center justify-between gap-4">
        <CircleBackButton onClick={onBack} label="Volver al inicio" />
        <h1 className="font-display text-xl font-bold text-[#10233F] sm:text-2xl dark:text-[#EAF1FB]">
          Phrasal Verbs
        </h1>
        <CircleSettingsButton onClick={onOpenSettings} className="md:hidden" />
        <span className="hidden shrink-0 font-mono text-sm font-semibold tabular-nums text-[#64748B] md:inline dark:text-[#94A3B8]">
          {filteredItems.length > 0 ? `${itemIndex + 1} / ${filteredItems.length}` : '0'}
        </span>
      </div>

      {/* Outline Filter Chips (mirrors reference screen 3) */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-center gap-2">
          {(
            [
              { id: 'level', label: 'Por nivel' },
              { id: 'base_verb', label: 'Por verbo base' },
              { id: 'particle', label: 'Por partícula' },
            ] as const
          ).map((tab) => {
            const active = filterMode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleFilterChange(tab.id)}
                className={`min-h-[42px] whitespace-nowrap rounded-full border-2 px-5 py-1.5 text-sm font-semibold transition-colors ${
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

        {filterMode === 'level' && (
          <div className="flex flex-wrap items-center justify-center gap-2">
            {levelStatuses.map((ls) => {
              const active = ls.level.id === selectedLevelId;
              const pct = Math.round(ls.masteryRatio * 100);
              return (
                <button
                  key={ls.level.id}
                  type="button"
                  disabled={!ls.unlocked}
                  onClick={() => {
                    setSelectedLevelId(ls.level.id);
                    setItemIndex(0);
                    setMistakes(0);
                    setExampleExpanded(false);
                    setAttemptSeed((s) => s + 1);
                    resetInput();
                  }}
                  className={`inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-full border px-4 py-1.5 text-xs font-bold transition-colors ${
                    active
                      ? 'border-[#0E4D7B] bg-[#0E4D7B] text-white dark:border-[#60A5FA] dark:bg-[#2563EB]'
                      : ls.unlocked
                        ? 'border-[#DCE5F2] bg-white text-[#10233F] hover:border-[#0E4D7B] dark:border-[#24344D] dark:bg-[#121C2E] dark:text-[#EAF1FB]'
                        : 'cursor-not-allowed border-[#E2E8F0] bg-[#EDF2F8] text-[#94A3B8] dark:border-[#1E2B42] dark:bg-[#0D1626]'
                  }`}
                >
                  {!ls.unlocked && <Lock className="h-3 w-3" aria-hidden="true" />}
                  <span>Nivel {ls.level.id}</span>
                  <span className="font-mono tabular-nums opacity-80">{pct}%</span>
                </button>
              );
            })}
          </div>
        )}

        {filterMode === 'base_verb' && (
          <div className="flex flex-wrap items-center justify-center gap-1.5">
            {PHRASAL_BASE_VERBS.map((baseVerb) => {
              const active = baseVerb === selectedBaseVerb;
              return (
                <button
                  key={baseVerb}
                  type="button"
                  onClick={() => {
                    setSelectedBaseVerb(baseVerb);
                    setItemIndex(0);
                    setMistakes(0);
                    setExampleExpanded(false);
                    setAttemptSeed((s) => s + 1);
                    resetInput();
                  }}
                  className={`min-h-[38px] whitespace-nowrap rounded-full border px-3.5 py-1 font-mono text-xs font-semibold transition-colors ${
                    active
                      ? 'border-[#0E4D7B] bg-[#0E4D7B] text-white dark:border-[#60A5FA] dark:bg-[#2563EB]'
                      : 'border-[#DCE5F2] bg-white text-[#475569] hover:border-[#0E4D7B] dark:border-[#24344D] dark:bg-[#121C2E] dark:text-[#94A3B8]'
                  }`}
                >
                  {baseVerb}
                </button>
              );
            })}
          </div>
        )}

        {filterMode === 'particle' && (
          <div className="flex flex-wrap items-center justify-center gap-1.5">
            {PHRASAL_PARTICLES.map((particle) => {
              const active = particle === selectedParticle;
              return (
                <button
                  key={particle}
                  type="button"
                  onClick={() => {
                    setSelectedParticle(particle);
                    setItemIndex(0);
                    setMistakes(0);
                    setExampleExpanded(false);
                    setAttemptSeed((s) => s + 1);
                    resetInput();
                  }}
                  className={`min-h-[38px] whitespace-nowrap rounded-full border px-3.5 py-1 font-mono text-xs font-semibold transition-colors ${
                    active
                      ? 'border-[#0E4D7B] bg-[#0E4D7B] text-white dark:border-[#60A5FA] dark:bg-[#2563EB]'
                      : 'border-[#DCE5F2] bg-white text-[#475569] hover:border-[#0E4D7B] dark:border-[#24344D] dark:bg-[#121C2E] dark:text-[#94A3B8]'
                  }`}
                >
                  {particle}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {!currentVerb || !currentProgress ? (
        <div className="surface-card rounded-[28px] bg-white p-8 text-center dark:bg-[#121C2E]">
          <p className="text-sm text-[#64748B] dark:text-[#94A3B8]">
            No hay phrasal verbs en este filtro.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          <section className="surface-card space-y-6 rounded-[32px] bg-white p-6 sm:p-8 lg:col-span-8 dark:bg-[#121C2E]">
            <SegmentedProgressBar
              total={filteredItems.length}
              currentIndex={itemIndex}
            />

            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold text-[#0E4D7B] dark:text-[#60A5FA]">
                Nivel {currentVerb.level_id} · {scrambled.wordLengths.join(' + ')} letras
                <span className="ml-1.5 font-mono tabular-nums text-[#64748B] md:hidden dark:text-[#94A3B8]">
                  ({itemIndex + 1}/{filteredItems.length})
                </span>
              </p>
              <div className="flex items-center gap-2">
                <TtsButton
                  label="Audio"
                  subtle
                  onClick={() => onSpeak(currentVerb.full_form)}
                />
                <button
                  type="button"
                  onClick={() => onToggleFavorite('phrasal', currentVerb.id)}
                  className={`inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-2 text-xs font-semibold transition-colors ${
                    currentProgress.isFavorite
                      ? 'bg-[#DCEEFF] text-[#0E4D7B] dark:bg-[#17355E] dark:text-[#93C5FD]'
                      : 'bg-[#EDF2F8] text-[#475569] hover:text-[#10233F] dark:bg-[#1C2A42] dark:text-[#94A3B8]'
                  }`}
                >
                  <Bookmark
                    className="h-3.5 w-3.5"
                    fill={currentProgress.isFavorite ? 'currentColor' : 'none'}
                    aria-hidden="true"
                  />
                  <span>{currentProgress.isFavorite ? 'Guardado' : 'Guardar'}</span>
                </button>
              </div>
            </div>

            <div className="space-y-2 py-1 text-center">
              <p className="text-xs font-semibold text-[#64748B] dark:text-[#94A3B8]">
                Equivalente simple: {currentVerb.simple_equivalent}
              </p>
              <h2 className="font-display text-3xl font-extrabold tracking-tight text-[#10233F] sm:text-4xl dark:text-[#EAF1FB]">
                {currentVerb.meaning_es}
              </h2>
            </div>

            <WordSlotsRow
              wordLengths={scrambled.wordLengths}
              selectedLetters={selectedLetters}
              status={status}
              onSlotTap={handleSlotTap}
            />

            <ScrambledLetterPad
              tiles={scrambled.tiles}
              usedIndices={usedIndices}
              disabled={status === 'correct'}
              onTileClick={handleTileClick}
              onUndo={handleUndo}
              onClear={resetInput}
            />

            {status !== 'idle' ? (
              <FeedbackSheet
                status={status}
                headline={status === 'correct' ? '¡EXCELENTE!' : 'CASI LO TIENES'}
                whyTitle={status === 'correct' ? 'Uso real:' : 'Pista:'}
                bodyText={
                  status === 'correct'
                    ? currentVerb.example_en
                    : revealedAnswer
                      ? `La expresión correcta es "${currentVerb.full_form}". ${currentVerb.example_en}`
                      : 'Revisa la combinación de verbo base y partícula.'
                }
                secondaryText={
                  status === 'correct' || revealedAnswer
                    ? currentVerb.example_es
                    : undefined
                }
                primaryLabel={
                  status === 'correct' ? 'Siguiente phrasal verb' : 'Reintentar'
                }
                onPrimary={
                  status === 'correct'
                    ? () => handleSwitchItem(itemIndex + 1)
                    : resetInput
                }
                onSecondary={
                  status === 'wrong' && !revealedAnswer
                    ? () => {
                        setRevealedAnswer(true);
                        onRecordReview('phrasal', currentVerb.id, 1);
                      }
                    : undefined
                }
                secondaryLabel="Mostrar respuesta"
                onSpeak={() =>
                  onSpeak(
                    status === 'correct'
                      ? currentVerb.example_en
                      : currentVerb.full_form,
                  )
                }
              />
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => handleSwitchItem(itemIndex - 1)}
                  className="inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-full bg-[#EDF2F8] px-4 py-2 text-sm font-semibold text-[#10233F] transition-colors hover:bg-[#DCE7F5] dark:bg-[#1C2A42] dark:text-[#EAF1FB]"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  Anterior
                </button>

                <button
                  type="button"
                  onClick={handleCheck}
                  disabled={selectedIndices.length < totalSlots}
                  className="inline-flex min-h-[48px] items-center gap-2 whitespace-nowrap rounded-full bg-[#0E4D7B] px-8 py-2.5 text-sm font-bold text-white shadow-md shadow-[#0E4D7B]/25 transition-all hover:bg-[#2563EB] disabled:cursor-not-allowed disabled:opacity-40 dark:bg-[#3B82F6]"
                >
                  Comprobar
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            )}

            {status === 'idle' && (
              <ExampleDisclosure
                label="uso real"
                sentenceEn={currentVerb.example_en}
                sentenceEs={currentVerb.example_es}
                expanded={exampleExpanded}
                onToggle={() => setExampleExpanded((e) => !e)}
                onSpeak={() => onSpeak(currentVerb.example_en)}
              />
            )}
          </section>

          {/* Deep Ocean Blue Ficha Técnica + List */}
          <aside className="space-y-4 lg:col-span-4">
            <div className="rounded-[28px] bg-gradient-to-br from-[#0F5284] to-[#0B3C62] p-5 text-white dark:from-[#164A82] dark:to-[#0E2F57]">
              <h3 className="font-display text-base font-bold">Ficha técnica</h3>
              <dl className="mt-3 space-y-2.5 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-white/75">Equivalente</dt>
                  <dd className="font-mono font-semibold">
                    {currentVerb.simple_equivalent}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-white/75">Separabilidad</dt>
                  <dd className="text-right font-semibold">
                    {formatSeparability(currentVerb.separability)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-white/75">Registro</dt>
                  <dd className="font-semibold">
                    {formatFormality(currentVerb.formality)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2 border-t border-white/15 pt-2.5">
                  <dt className="text-white/75">Dominio SM-2</dt>
                  <dd className="font-semibold">
                    {currentProgress.isMastered ? (
                      <span className="inline-flex items-center gap-1 text-[#93C5FD]">
                        <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                        Dominado
                      </span>
                    ) : (
                      formatIntervalLabel(currentProgress.intervalDays)
                    )}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="surface-card rounded-[28px] bg-white p-5 dark:bg-[#121C2E]">
              <h3 className="font-display text-base font-bold text-[#10233F] dark:text-[#EAF1FB]">
                Lista filtrada ({filteredItems.length})
              </h3>
              <div className="mt-3 max-h-64 space-y-1 overflow-y-auto pr-1">
                {filteredItems.map((verb, idx) => {
                  const p = getProgress(progressMap, 'phrasal', verb.id);
                  const active = idx === itemIndex;
                  return (
                    <button
                      key={verb.id}
                      type="button"
                      onClick={() => handleSwitchItem(idx)}
                      className={`flex min-h-[42px] w-full items-center justify-between rounded-2xl px-3.5 py-2 text-left text-sm transition-colors ${
                        active
                          ? 'bg-[#DCEEFF] font-bold text-[#0E4D7B] dark:bg-[#17355E] dark:text-[#BFDBFE]'
                          : 'text-[#475569] hover:bg-[#F3F6FA] hover:text-[#10233F] dark:text-[#94A3B8] dark:hover:bg-[#1C2A42]'
                      }`}
                    >
                      <span className="truncate">{verb.meaning_es}</span>
                      <span className="ml-2 shrink-0 text-xs">
                        {p.isMastered ? (
                          <Check
                            className="h-4 w-4 text-[#2563EB] dark:text-[#60A5FA]"
                            aria-hidden="true"
                          />
                        ) : (
                          <span className="font-mono tabular-nums opacity-60">
                            {idx + 1}
                          </span>
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
