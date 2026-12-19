import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronUp,
  RotateCcw,
  Settings,
  Undo2,
  Volume2,
} from 'lucide-react';
import { LetterTile } from '../lib/types';

interface CircleBackButtonProps {
  onClick: () => void;
  label?: string;
}

export function CircleBackButton({
  onClick,
  label = 'Volver al inicio',
}: CircleBackButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="surface-card inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-[#10233F] transition-transform duration-150 hover:-translate-x-0.5 hover:text-[#2563EB] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] dark:bg-[#121C2E] dark:text-[#EAF1FB] dark:hover:text-[#60A5FA]"
    >
      <ChevronLeft className="h-5 w-5" aria-hidden="true" />
    </button>
  );
}

interface CircleSettingsButtonProps {
  onClick: () => void;
  active?: boolean;
  className?: string;
}

export function CircleSettingsButton({
  onClick,
  active = false,
  className = '',
}: CircleSettingsButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Abrir ajustes"
      className={`surface-card inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] active:scale-95 ${
        active
          ? 'bg-[#2563EB] text-white dark:bg-[#60A5FA] dark:text-[#0A172B]'
          : 'bg-white text-[#10233F] hover:text-[#2563EB] dark:bg-[#121C2E] dark:text-[#EAF1FB] dark:hover:text-[#60A5FA]'
      } ${className}`}
    >
      <Settings className="h-5 w-5" aria-hidden="true" />
    </button>
  );
}

export interface StepItem {
  number: number;
  label: string;
  active: boolean;
  done: boolean;
  onClick?: () => void;
}

export function NumberedStepper({ steps }: { steps: StepItem[] }) {
  return (
    <div
      className="flex items-start justify-center gap-3 sm:gap-4"
      role="group"
      aria-label="Pasos de práctica"
    >
      {steps.map((step, idx) => (
        <div key={step.number} className="flex items-start gap-2 sm:gap-4">
          <button
            type="button"
            disabled={!step.onClick}
            onClick={step.onClick}
            className="group flex flex-col items-center gap-1 focus-visible:outline-none sm:gap-1.5"
          >
            <span
              className={`flex h-8 w-8 items-center justify-center rounded-xl font-mono text-xs font-semibold tabular-nums transition-all duration-150 sm:h-9 sm:w-9 sm:text-sm ${
                step.active
                  ? 'bg-[#2563EB] text-white shadow-md shadow-[#2563EB]/30 dark:bg-[#3B82F6]'
                  : step.done
                    ? 'bg-[#0E4D7B] text-white dark:bg-[#1D4ED8]'
                    : 'bg-[#E2E8F0] text-[#475569] group-hover:bg-[#CBD5E1] dark:bg-[#1C2A42] dark:text-[#94A3B8]'
              }`}
            >
              {step.done && !step.active ? (
                <Check className="h-4 w-4" aria-hidden="true" />
              ) : (
                step.number
              )}
            </span>
            <span
              className={`whitespace-nowrap text-[10px] font-medium sm:text-[11px] ${
                step.active
                  ? 'text-[#10233F] dark:text-[#EAF1FB]'
                  : 'text-[#64748B] dark:text-[#94A3B8]'
              }`}
            >
              {step.label}
            </span>
          </button>

          {idx < steps.length - 1 && (
            <span
              aria-hidden="true"
              className="mt-4 hidden h-0.5 w-8 border-t-2 border-dashed border-[#CBD5E1] sm:block dark:border-[#24344D]"
            />
          )}
        </div>
      ))}
    </div>
  );
}

interface SegmentedProgressProps {
  total: number;
  currentIndex: number;
}

export function SegmentedProgressBar({
  total,
  currentIndex,
}: SegmentedProgressProps) {
  const safeTotal = Math.max(1, Math.min(total, 14));
  const activeDot =
    total <= 14
      ? currentIndex
      : Math.min(
          safeTotal - 1,
          Math.floor((currentIndex / Math.max(1, total - 1)) * (safeTotal - 1)),
        );

  return (
    <div
      className="flex items-center gap-1.5"
      aria-label={`Progreso ${currentIndex + 1} de ${total}`}
    >
      {Array.from({ length: safeTotal }).map((_, idx) => {
        const isCurrent = idx === activeDot;
        const isPast = idx < activeDot;
        return (
          <span
            key={idx}
            className={`h-2 rounded-full transition-all duration-200 ${
              isCurrent
                ? 'flex-[1.6] bg-[#2563EB] dark:bg-[#60A5FA]'
                : isPast
                  ? 'flex-1 bg-[#93C5FD] dark:bg-[#2563EB]/60'
                  : 'flex-1 bg-[#E7EDF5] dark:bg-[#1C2A42]'
            }`}
          />
        );
      })}
    </div>
  );
}

interface WordSlotsRowProps {
  wordLengths: number[];
  selectedLetters: string[];
  status: 'idle' | 'correct' | 'wrong';
  onSlotTap: (slotIndex: number) => void;
}

export function WordSlotsRow({
  wordLengths,
  selectedLetters,
  status,
  onSlotTap,
}: WordSlotsRowProps) {
  const slotStyle =
    status === 'correct'
      ? 'border-[#2563EB] bg-[#DCEEFF] text-[#0E2A4F] dark:border-[#60A5FA] dark:bg-[#17355E] dark:text-[#EAF1FB]'
      : status === 'wrong'
        ? 'border-[#DC2626] bg-[#FEE2E2] text-[#7F1D1D] dark:border-[#F87171] dark:bg-[#431B20] dark:text-[#FECACA]'
        : 'border-[#DCE5F2] bg-[#F8FAFD] text-[#10233F] dark:border-[#24344D] dark:bg-[#0D1626] dark:text-[#EAF1FB]';

  let offset = 0;

  return (
    <div
      className="flex flex-wrap items-center justify-center gap-x-5 gap-y-3"
      role="group"
      aria-label="Casillas de letras"
    >
      {wordLengths.map((len, wordIdx) => {
        const startOffset = offset;
        offset += len;
        return (
          <div key={wordIdx} className="flex items-center gap-1.5 sm:gap-2">
            {Array.from({ length: len }).map((_, charIdx) => {
              const slotIndex = startOffset + charIdx;
              const letter = selectedLetters[slotIndex] ?? '';
              const hasLetter = letter.length > 0;
              return (
                <button
                  key={slotIndex}
                  type="button"
                  disabled={!hasLetter || status === 'correct'}
                  onClick={() => onSlotTap(slotIndex)}
                  aria-label={
                    hasLetter
                      ? `Quitar letra ${letter.toUpperCase()} en posición ${slotIndex + 1}`
                      : `Casilla vacía ${slotIndex + 1}`
                  }
                  className={`flex h-13 w-11 items-center justify-center rounded-2xl border-2 font-mono text-lg font-semibold uppercase transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] sm:h-14 sm:w-12 ${slotStyle} ${
                    hasLetter && status !== 'correct'
                      ? 'cursor-pointer hover:-translate-y-0.5 hover:border-[#2563EB] dark:hover:border-[#60A5FA]'
                      : 'cursor-default'
                  }`}
                >
                  {letter}
                </button>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}

interface ScrambledLetterPadProps {
  tiles: LetterTile[];
  usedIndices: Set<number>;
  disabled?: boolean;
  onTileClick: (tile: LetterTile) => void;
  onUndo: () => void;
  onClear: () => void;
}

export function ScrambledLetterPad({
  tiles,
  usedIndices,
  disabled = false,
  onTileClick,
  onUndo,
  onClear,
}: ScrambledLetterPadProps) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-center gap-2.5">
        {tiles.map((tile) => {
          const used = usedIndices.has(tile.index);
          return (
            <button
              key={tile.index}
              type="button"
              disabled={used || disabled}
              onClick={() => onTileClick(tile)}
              aria-label={`Letra ${tile.ch.toUpperCase()}`}
              className={`flex h-12 w-12 items-center justify-center rounded-2xl border font-mono text-base font-semibold uppercase transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] ${
                used
                  ? 'border-dashed border-[#CBD5E1] bg-transparent text-[#94A3B8] opacity-40 dark:border-[#24344D] dark:text-[#475569]'
                  : 'border-[#DCE5F2] bg-white text-[#10233F] shadow-sm hover:-translate-y-0.5 hover:border-[#2563EB] hover:bg-[#EFF6FF] hover:text-[#1D4ED8] active:scale-95 dark:border-[#24344D] dark:bg-[#17243A] dark:text-[#EAF1FB] dark:hover:border-[#60A5FA] dark:hover:text-[#93C5FD]'
              }`}
            >
              {tile.ch}
            </button>
          );
        })}
      </div>

      <div className="flex items-center justify-center gap-3">
        <button
          type="button"
          onClick={onUndo}
          disabled={usedIndices.size === 0 || disabled}
          className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-[#EDF2F8] px-4 py-2 text-xs font-semibold text-[#10233F] transition-colors hover:bg-[#DCE7F5] disabled:cursor-not-allowed disabled:opacity-40 dark:bg-[#1C2A42] dark:text-[#CBD5E1] dark:hover:bg-[#243656]"
        >
          <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
          Deshacer
        </button>
        <button
          type="button"
          onClick={onClear}
          disabled={usedIndices.size === 0 || disabled}
          className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-[#EDF2F8] px-4 py-2 text-xs font-semibold text-[#10233F] transition-colors hover:bg-[#DCE7F5] disabled:cursor-not-allowed disabled:opacity-40 dark:bg-[#1C2A42] dark:text-[#CBD5E1] dark:hover:bg-[#243656]"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Limpiar
        </button>
      </div>
    </div>
  );
}

interface FeedbackSheetProps {
  status: 'correct' | 'wrong';
  headline: string;
  whyTitle: string;
  bodyText: string;
  secondaryText?: string;
  primaryLabel: string;
  onPrimary: () => void;
  onSecondary?: () => void;
  secondaryLabel?: string;
  onSpeak?: () => void;
}

export function FeedbackSheet({
  status,
  headline,
  whyTitle,
  bodyText,
  secondaryText,
  primaryLabel,
  onPrimary,
  onSecondary,
  secondaryLabel,
  onSpeak,
}: FeedbackSheetProps) {
  const isCorrect = status === 'correct';

  return (
    <div
      role="status"
      className={`animate-sheet-up rounded-[32px] p-6 sm:p-7 ${
        isCorrect
          ? 'bg-[#DCEEFF] text-[#0E2A4F] dark:bg-[#102D54] dark:text-[#EAF1FB]'
          : 'bg-[#FEE2E2] text-[#7F1D1D] dark:bg-[#3F191E] dark:text-[#FEE2E2]'
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h3 className="font-display text-3xl font-extrabold tracking-tight">
            {headline}
          </h3>
          <p className="text-sm font-bold opacity-85">{whyTitle}</p>
        </div>

        {onSpeak && (
          <button
            type="button"
            onClick={onSpeak}
            aria-label="Escuchar pronunciación"
            className={`inline-flex h-10 w-10 items-center justify-center rounded-full transition-colors ${
              isCorrect
                ? 'bg-white/70 text-[#0E4D7B] hover:bg-white dark:bg-white/10 dark:text-[#BFDBFE]'
                : 'bg-white/70 text-[#991B1B] hover:bg-white dark:bg-white/10 dark:text-[#FECACA]'
            }`}
          >
            <Volume2 className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>

      <p className="mt-2.5 text-sm leading-relaxed opacity-90">{bodyText}</p>
      {secondaryText && (
        <p className="mt-1 text-xs leading-relaxed opacity-75">{secondaryText}</p>
      )}

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={onPrimary}
          className={`min-h-[44px] whitespace-nowrap rounded-full px-7 py-2.5 text-sm font-bold transition-transform active:scale-[0.98] ${
            isCorrect
              ? 'bg-[#2563EB] text-white shadow-md shadow-[#2563EB]/25 hover:bg-[#1D4ED8] dark:bg-[#60A5FA] dark:text-[#0B1B35] dark:hover:bg-[#93C5FD]'
              : 'bg-[#DC2626] text-white hover:bg-[#B91C1C] dark:bg-[#F87171] dark:text-[#2D0B0E]'
          }`}
        >
          {primaryLabel}
        </button>

        {onSecondary && secondaryLabel && (
          <button
            type="button"
            onClick={onSecondary}
            className="min-h-[44px] whitespace-nowrap rounded-full bg-white/75 px-5 py-2.5 text-sm font-semibold text-[#10233F] transition-colors hover:bg-white dark:bg-white/10 dark:text-[#EAF1FB] dark:hover:bg-white/20"
          >
            {secondaryLabel}
          </button>
        )}
      </div>
    </div>
  );
}

interface ExampleDisclosureProps {
  label: string;
  sentenceEn: string;
  sentenceEs: string;
  expanded: boolean;
  onToggle: () => void;
  onSpeak: () => void;
}

export function ExampleDisclosure({
  label,
  sentenceEn,
  sentenceEs,
  expanded,
  onToggle,
  onSpeak,
}: ExampleDisclosureProps) {
  return (
    <div className="border-t border-[#E6EDF6] pt-4 dark:border-[#22314A]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={onToggle}
          className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-[#EDF2F8] px-3.5 py-1.5 text-xs font-semibold text-[#0E4D7B] transition-colors hover:bg-[#DCEEFF] dark:bg-[#1C2A42] dark:text-[#93C5FD] dark:hover:bg-[#243656]"
        >
          {expanded ? (
            <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          {expanded ? `Ocultar ejemplo (${label})` : `Ver ejemplo (${label})`}
        </button>

        {expanded && (
          <button
            type="button"
            onClick={onSpeak}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold text-[#2563EB] hover:bg-[#EFF6FF] dark:text-[#60A5FA] dark:hover:bg-[#1C2A42]"
          >
            <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
            Escuchar
          </button>
        )}
      </div>

      {expanded && (
        <div className="mt-3 space-y-1 rounded-2xl bg-[#F3F6FA] px-4 py-3 dark:bg-[#0D1626]">
          <p className="text-sm font-medium text-[#10233F] dark:text-[#EAF1FB]">
            {sentenceEn}
          </p>
          <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
            {sentenceEs}
          </p>
        </div>
      )}
    </div>
  );
}

interface TtsButtonProps {
  label?: string;
  onClick: () => void;
  subtle?: boolean;
}

export function TtsButton({
  label = 'Audio',
  onClick,
  subtle = false,
}: TtsButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={
        subtle
          ? 'inline-flex min-h-[40px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-[#EDF2F8] px-3.5 py-2 text-xs font-semibold text-[#10233F] transition-colors hover:bg-[#DCEEFF] hover:text-[#0E4D7B] dark:bg-[#1C2A42] dark:text-[#EAF1FB] dark:hover:bg-[#243656]'
          : 'inline-flex min-h-[42px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-[#DCE5F2] bg-white px-4 py-2 text-xs font-semibold text-[#10233F] transition-colors hover:border-[#2563EB] hover:text-[#2563EB] dark:border-[#24344D] dark:bg-[#121C2E] dark:text-[#EAF1FB]'
      }
    >
      <Volume2 className="h-4 w-4" aria-hidden="true" />
      <span>{label}</span>
    </button>
  );
}
