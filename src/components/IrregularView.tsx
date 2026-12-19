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
  IRREGULAR_VERBS,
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
  NumberedStepper,
  ScrambledLetterPad,
  SegmentedProgressBar,
  TtsButton,
  WordSlotsRow,
} from './GameComponents';

type TriadStage = 'base' | 'past' | 'participle';

const STAGES: { key: TriadStage; label: string; hint: string; number: number }[] = [
  { key: 'base', label: 'Presente', hint: 'Forma base', number: 1 },
  { key: 'past', label: 'Pasado', hint: 'Past simple', number: 2 },
  { key: 'participle', label: 'Participio', hint: 'Past participle', number: 3 },
];

interface IrregularViewProps {
  progressMap: Record<string, ItemProgress>;
  unlockAllLevels: boolean;
  focusTarget: FocusTarget | null;
  onClearFocus: () => void;
  onRecordReview: (module: 'irregular', itemId: string, quality: number) => void;
  onToggleFavorite: (module: 'irregular', itemId: string) => void;
  onBack: () => void;
  onOpenSettings: () => void;
  onSpeak: (text: string) => void;
}

export function IrregularView({
  progressMap,
  unlockAllLevels,
  focusTarget,
  onClearFocus,
  onRecordReview,
  onToggleFavorite,
  onBack,
  onOpenSettings,
  onSpeak,
}: IrregularViewProps) {
  const levelStatuses = useMemo(
    () => getLevelStatuses('irregular', progressMap, unlockAllLevels),
    [progressMap, unlockAllLevels],
  );

  const [selectedLevelId, setSelectedLevelId] = useState<number>(1);
  const [verbIndex, setVerbIndex] = useState<number>(0);
  const [stage, setStage] = useState<TriadStage>('base');
  const [selectedIndices, setSelectedIndices] = useState<number[]>([]);
  const [status, setStatus] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [mistakesInTriad, setMistakesInTriad] = useState<number>(0);
  const [completedStages, setCompletedStages] = useState<Record<TriadStage, boolean>>({
    base: false,
    past: false,
    participle: false,
  });
  const [exampleExpanded, setExampleExpanded] = useState<boolean>(false);
  const [attemptSeed, setAttemptSeed] = useState<number>(1);
  const [revealedAnswer, setRevealedAnswer] = useState<boolean>(false);

  const verbsInLevel = useMemo(
    () =>
      IRREGULAR_VERBS.filter((v) => v.level_id === selectedLevelId).sort(
        (a, b) => a.frequency_rank - b.frequency_rank,
      ),
    [selectedLevelId],
  );

  useEffect(() => {
    if (!focusTarget || focusTarget.module !== 'irregular') return;
    setSelectedLevelId(focusTarget.levelId);
    const list = IRREGULAR_VERBS.filter(
      (v) => v.level_id === focusTarget.levelId,
    ).sort((a, b) => a.frequency_rank - b.frequency_rank);
    const idx = list.findIndex((v) => v.id === focusTarget.itemId);
    setVerbIndex(idx >= 0 ? idx : 0);
    setStage('base');
    setSelectedIndices([]);
    setStatus('idle');
    setMistakesInTriad(0);
    setCompletedStages({ base: false, past: false, participle: false });
    setExampleExpanded(false);
    setRevealedAnswer(false);
    onClearFocus();
  }, [focusTarget, onClearFocus]);

  const currentVerb = verbsInLevel[verbIndex] ?? verbsInLevel[0];
  const stageTargetWord = useMemo(() => {
    if (!currentVerb) return '';
    if (stage === 'base') return currentVerb.base_form;
    if (stage === 'past') return currentVerb.past_simple;
    return currentVerb.past_participle;
  }, [currentVerb, stage]);

  const scrambled = useMemo(() => {
    if (!currentVerb || !stageTargetWord) {
      return { wordLengths: [], tiles: [] as LetterTile[] };
    }
    return scrambleWord(
      stageTargetWord,
      currentVerb.extra_letters,
      `${currentVerb.id}_${stage}_${attemptSeed}`,
    );
  }, [currentVerb, stage, stageTargetWord, attemptSeed]);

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
    ? getProgress(progressMap, 'irregular', currentVerb.id)
    : null;

  const currentExample = useMemo(() => {
    if (!currentVerb) return { en: '', es: '', label: '' };
    if (stage === 'base') {
      return {
        en: currentVerb.example_base,
        es: currentVerb.example_base_es,
        label: 'Presente',
      };
    }
    if (stage === 'past') {
      return {
        en: currentVerb.example_past,
        es: currentVerb.example_past_es,
        label: 'Pasado',
      };
    }
    return {
      en: currentVerb.example_participle,
      es: currentVerb.example_part_es,
      label: 'Participio',
    };
  }, [currentVerb, stage]);

  const resetStageInput = useCallback(() => {
    setSelectedIndices([]);
    setStatus('idle');
    setRevealedAnswer(false);
  }, []);

  const handleSelectLevel = (levelId: number) => {
    setSelectedLevelId(levelId);
    setVerbIndex(0);
    setStage('base');
    setMistakesInTriad(0);
    setCompletedStages({ base: false, past: false, participle: false });
    setExampleExpanded(false);
    setAttemptSeed((s) => s + 1);
    resetStageInput();
  };

  const handleSwitchVerb = useCallback(
    (nextIdx: number) => {
      const safeIdx =
        (nextIdx + verbsInLevel.length) % Math.max(1, verbsInLevel.length);
      setVerbIndex(safeIdx);
      setStage('base');
      setMistakesInTriad(0);
      setCompletedStages({ base: false, past: false, participle: false });
      setExampleExpanded(false);
      setAttemptSeed((s) => s + 1);
      resetStageInput();
    },
    [verbsInLevel.length, resetStageInput],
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
    const ok = validateCompactLetters(stageTargetWord, selectedLetters);
    if (ok) {
      setStatus('correct');
      setCompletedStages((prev) => ({ ...prev, [stage]: true }));
      onSpeak(stageTargetWord);
      if (stage === 'participle') {
        const quality =
          mistakesInTriad === 0 ? 5 : mistakesInTriad === 1 ? 4 : 3;
        onRecordReview('irregular', currentVerb.id, quality);
      }
    } else {
      setStatus('wrong');
      setMistakesInTriad((m) => m + 1);
    }
  }, [
    currentVerb,
    selectedIndices.length,
    totalSlots,
    stageTargetWord,
    selectedLetters,
    stage,
    mistakesInTriad,
    onSpeak,
    onRecordReview,
  ]);

  const handleNext = useCallback(() => {
    if (stage === 'base') {
      setStage('past');
      setExampleExpanded(false);
      resetStageInput();
    } else if (stage === 'past') {
      setStage('participle');
      setExampleExpanded(false);
      resetStageInput();
    } else {
      handleSwitchVerb(verbIndex + 1);
    }
  }, [stage, verbIndex, handleSwitchVerb, resetStageInput]);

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
          handleNext();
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
    handleNext,
    handleCheck,
    handleTileClick,
    status,
    selectedIndices.length,
    totalSlots,
    scrambled.tiles,
    usedIndices,
  ]);

  if (!currentVerb || !currentProgress) {
    return (
      <div className="surface-card rounded-[28px] bg-white p-8 text-center dark:bg-[#121C2E]">
        <p className="text-sm text-[#64748B] dark:text-[#94A3B8]">
          No hay verbos disponibles para este nivel.
        </p>
      </div>
    );
  }

  const activeStageMeta = STAGES.find((s) => s.key === stage)!;

  return (
    <div className="space-y-6">
      {/* Top Bar with Circular Back Button + Numbered Stepper + mobile Settings */}
      <div className="flex items-center justify-between gap-2 sm:gap-4">
        <CircleBackButton onClick={onBack} label="Volver al inicio" />

        <NumberedStepper
          steps={STAGES.map((item) => ({
            number: item.number,
            label: item.label,
            active: item.key === stage,
            done: completedStages[item.key],
            onClick: () => {
              setStage(item.key);
              setExampleExpanded(false);
              resetStageInput();
            },
          }))}
        />

        <CircleSettingsButton onClick={onOpenSettings} className="md:hidden" />
        <span className="hidden shrink-0 font-mono text-sm font-semibold tabular-nums text-[#64748B] md:inline dark:text-[#94A3B8]">
          {verbIndex + 1} / {verbsInLevel.length}
        </span>
      </div>

      {/* Horizontal pill level selector */}
      <div
        className="flex flex-wrap items-center justify-center gap-2"
        role="tablist"
        aria-label="Niveles de verbos irregulares"
      >
        {levelStatuses.map((ls) => {
          const isSelected = ls.level.id === selectedLevelId;
          const pct = Math.round(ls.masteryRatio * 100);
          return (
            <button
              key={ls.level.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              disabled={!ls.unlocked}
              onClick={() => handleSelectLevel(ls.level.id)}
              className={`inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-full border px-4 py-1.5 text-xs font-bold transition-colors ${
                isSelected
                  ? 'border-[#0E4D7B] bg-[#DCEEFF] text-[#0E4D7B] dark:border-[#60A5FA] dark:bg-[#17355E] dark:text-[#BFDBFE]'
                  : ls.unlocked
                    ? 'border-[#DCE5F2] bg-white text-[#475569] hover:border-[#2563EB] hover:text-[#10233F] dark:border-[#24344D] dark:bg-[#121C2E] dark:text-[#94A3B8]'
                    : 'cursor-not-allowed border-[#E2E8F0] bg-[#EDF2F8] text-[#94A3B8] dark:border-[#1E2B42] dark:bg-[#0D1626] dark:text-[#475569]'
              }`}
            >
              {!ls.unlocked && <Lock className="h-3 w-3" aria-hidden="true" />}
              <span>Nivel {ls.level.id}</span>
              <span className="font-mono tabular-nums opacity-75">{pct}%</span>
            </button>
          );
        })}
      </div>

      {/* Main Practice Layout */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <section className="surface-card space-y-6 rounded-[32px] bg-white p-6 sm:p-8 lg:col-span-8 dark:bg-[#121C2E]">
          {/* Segmented mini-progress bar */}
          <SegmentedProgressBar
            total={verbsInLevel.length}
            currentIndex={verbIndex}
          />

          {/* Utility Row */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-semibold text-[#2563EB] dark:text-[#60A5FA]">
              {activeStageMeta.label} · {activeStageMeta.hint}
              <span className="ml-1.5 font-mono tabular-nums text-[#64748B] md:hidden dark:text-[#94A3B8]">
                ({verbIndex + 1}/{verbsInLevel.length})
              </span>
            </p>
            <div className="flex items-center gap-2">
              <TtsButton
                label="Audio"
                subtle
                onClick={() => onSpeak(stageTargetWord)}
              />
              <button
                type="button"
                onClick={() => onToggleFavorite('irregular', currentVerb.id)}
                aria-label={
                  currentProgress.isFavorite
                    ? 'Quitar de favoritos'
                    : 'Guardar favorito'
                }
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

          {/* Prompt */}
          <div className="space-y-2 py-1 text-center">
            <h1 className="font-display text-3xl font-extrabold tracking-tight text-[#10233F] sm:text-4xl dark:text-[#EAF1FB]">
              {currentVerb.meaning_es}
            </h1>
            {stage !== 'base' && (
              <p className="font-mono text-xs font-medium text-[#64748B] sm:text-sm dark:text-[#94A3B8]">
                Presente: {currentVerb.base_form}
                {stage === 'participle' ? ` · Pasado: ${currentVerb.past_simple}` : ''}
              </p>
            )}
          </div>

          {/* Word Slots */}
          <WordSlotsRow
            wordLengths={scrambled.wordLengths}
            selectedLetters={selectedLetters}
            status={status}
            onSlotTap={handleSlotTap}
          />

          {/* Letter Tiles */}
          <ScrambledLetterPad
            tiles={scrambled.tiles}
            usedIndices={usedIndices}
            disabled={status === 'correct'}
            onTileClick={handleTileClick}
            onUndo={handleUndo}
            onClear={resetStageInput}
          />

          {/* Signature Curved Bottom-Sheet Feedback (mirrors screens 1 & 4 — NO mascot!) */}
          {status !== 'idle' ? (
            <FeedbackSheet
              status={status}
              headline={status === 'correct' ? '¡CORRECTO!' : 'REVISA LAS LETRAS'}
              whyTitle={status === 'correct' ? 'En contexto:' : 'Pista:'}
              bodyText={
                status === 'correct'
                  ? currentExample.en
                  : revealedAnswer
                    ? `La forma correcta es "${stageTargetWord}". ${currentExample.en}`
                    : 'Compara las letras elegidas con la conjugación en inglés o pide ver la respuesta.'
              }
              secondaryText={
                status === 'correct'
                  ? stage === 'participle'
                    ? `${currentExample.es} — Tríada completada y progreso SM-2 actualizado.`
                    : currentExample.es
                  : revealedAnswer
                    ? currentExample.es
                    : undefined
              }
              primaryLabel={
                status === 'correct'
                  ? stage === 'participle'
                    ? 'Siguiente verbo'
                    : 'Continuar'
                  : 'Reintentar'
              }
              onPrimary={status === 'correct' ? handleNext : resetStageInput}
              onSecondary={
                status === 'wrong' && !revealedAnswer
                  ? () => {
                      setRevealedAnswer(true);
                      onRecordReview('irregular', currentVerb.id, 1);
                    }
                  : undefined
              }
              secondaryLabel="Mostrar respuesta"
              onSpeak={() => onSpeak(status === 'correct' ? currentExample.en : stageTargetWord)}
            />
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={() => handleSwitchVerb(verbIndex - 1)}
                className="inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-full bg-[#EDF2F8] px-4 py-2 text-sm font-semibold text-[#10233F] transition-colors hover:bg-[#DCE7F5] dark:bg-[#1C2A42] dark:text-[#EAF1FB]"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Anterior
              </button>

              <button
                type="button"
                onClick={handleCheck}
                disabled={selectedIndices.length < totalSlots}
                className="inline-flex min-h-[48px] items-center gap-2 whitespace-nowrap rounded-full bg-[#2563EB] px-8 py-2.5 text-sm font-bold text-white shadow-md shadow-[#2563EB]/25 transition-all hover:bg-[#1D4ED8] disabled:cursor-not-allowed disabled:opacity-40 dark:bg-[#3B82F6]"
              >
                Comprobar
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          )}

          {status === 'idle' && (
            <ExampleDisclosure
              label={currentExample.label}
              sentenceEn={currentExample.en}
              sentenceEs={currentExample.es}
              expanded={exampleExpanded}
              onToggle={() => setExampleExpanded((e) => !e)}
              onSpeak={() => onSpeak(currentExample.en)}
            />
          )}
        </section>

        {/* Side Deck */}
        <aside className="space-y-4 lg:col-span-4">
          <div className="rounded-[28px] bg-gradient-to-br from-[#0F5284] to-[#0B3C62] p-5 text-white dark:from-[#164A82] dark:to-[#0E2F57]">
            <h3 className="font-display text-base font-bold">Estado SM-2</h3>
            <dl className="mt-3 space-y-2 text-sm">
              <div className="flex items-center justify-between">
                <dt className="text-white/75">Dominio</dt>
                <dd className="font-semibold">
                  {currentProgress.isMastered ? (
                    <span className="inline-flex items-center gap-1 text-[#93C5FD]">
                      <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                      Dominado
                    </span>
                  ) : currentProgress.lastReviewedAt ? (
                    'En práctica'
                  ) : (
                    'Sin practicar'
                  )}
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-white/75">Intervalo</dt>
                <dd className="font-mono tabular-nums">
                  {formatIntervalLabel(currentProgress.intervalDays)}
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-white/75">Aciertos / Fallos</dt>
                <dd className="font-mono tabular-nums">
                  {currentProgress.correctCount} / {currentProgress.wrongCount}
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-white/75">Facilidad</dt>
                <dd className="font-mono tabular-nums">
                  {currentProgress.easeFactor.toFixed(2)}
                </dd>
              </div>
            </dl>
          </div>

          <div className="surface-card rounded-[28px] bg-white p-5 dark:bg-[#121C2E]">
            <h3 className="font-display text-base font-bold text-[#10233F] dark:text-[#EAF1FB]">
              Verbos del nivel {selectedLevelId}
            </h3>
            <div className="mt-3 max-h-72 space-y-1 overflow-y-auto pr-1">
              {verbsInLevel.map((verb, idx) => {
                const p = getProgress(progressMap, 'irregular', verb.id);
                const active = idx === verbIndex;
                return (
                  <button
                    key={verb.id}
                    type="button"
                    onClick={() => handleSwitchVerb(idx)}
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
    </div>
  );
}
