import { ChangeEvent, useRef, useState } from 'react';
import { Download, Moon, Sun, Trash2, Upload, Volume2 } from 'lucide-react';
import {
  IRREGULAR_LEVELS,
  IRREGULAR_VERBS,
  LOCAL_MANIFEST,
  PHRASAL_LEVELS,
  PHRASAL_VERBS,
} from '../lib/catalog';
import {
  APP_VERSION_CODE,
  APP_VERSION_NAME,
  GITHUB_RELEASES_API_URL,
  LOCAL_SCHEMA_VERSION,
  REMOTE_MANIFEST_URL,
  evaluateOtaUpdate,
  isNewerSemver,
} from '../lib/ota';
import { isTtsSupported } from '../lib/tts';
import { AppStorageState, Manifest, UserSettings } from '../lib/types';
import { CircleBackButton } from './GameComponents';

interface SettingsViewProps {
  state: AppStorageState;
  onUpdateSettings: (patch: Partial<UserSettings>) => void;
  onImportState: (rawJson: string) => boolean;
  onResetProgress: () => void;
  onBack: () => void;
  onSpeak: (text: string) => void;
}

export function SettingsView({
  state,
  onUpdateSettings,
  onImportState,
  onResetProgress,
  onBack,
  onSpeak,
}: SettingsViewProps) {
  const { settings } = state;
  const [otaStatus, setOtaStatus] = useState<string>(
    `Catálogo local activo: v${LOCAL_MANIFEST.catalog_version} (${LOCAL_MANIFEST.notes})`,
  );
  const [checkingOta, setCheckingOta] = useState(false);
  const [releaseStatus, setReleaseStatus] = useState<string>(
    `Versión actual de referencia: v${APP_VERSION_NAME}`,
  );
  const [checkingRelease, setCheckingRelease] = useState(false);
  const [backupMessage, setBackupMessage] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleCheckOta = async () => {
    setCheckingOta(true);
    setOtaStatus('Consultando manifest.json en GitHub Pages...');
    try {
      const res = await fetch(REMOTE_MANIFEST_URL, { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const remote = (await res.json()) as Manifest;
      const plan = evaluateOtaUpdate(
        LOCAL_MANIFEST.catalog_version,
        LOCAL_SCHEMA_VERSION,
        APP_VERSION_CODE,
        remote,
      );
      setOtaStatus(plan.reason);
    } catch {
      setOtaStatus(
        `No se pudo consultar el manifiesto remoto en este entorno. Usando catálogo local v${LOCAL_MANIFEST.catalog_version}.`,
      );
    } finally {
      setCheckingOta(false);
    }
  };

  const handleCheckRelease = async () => {
    setCheckingRelease(true);
    setReleaseStatus('Consultando GitHub Releases...');
    try {
      const res = await fetch(GITHUB_RELEASES_API_URL, { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as { tag_name?: string };
      if (!data.tag_name) {
        setReleaseStatus('Aún no hay una publicación disponible en Releases.');
      } else if (isNewerSemver(APP_VERSION_NAME, data.tag_name)) {
        setReleaseStatus(
          `Hay una versión Android más reciente disponible: ${data.tag_name}.`,
        );
      } else {
        setReleaseStatus(`Al día con la última publicación (${data.tag_name}).`);
      }
    } catch {
      setReleaseStatus(
        `Sin acceso a GitHub Releases desde este navegador. Versión de referencia: v${APP_VERSION_NAME}.`,
      );
    } finally {
      setCheckingRelease(false);
    }
  };

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'englishlab-progreso.json';
    a.click();
    URL.revokeObjectURL(url);
    setBackupMessage('Respaldo exportado en JSON.');
  };

  const handleImportFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const ok = onImportState(text);
      setBackupMessage(
        ok
          ? 'Progreso restaurado correctamente.'
          : 'El archivo no tiene un formato válido de EnglishLab.',
      );
    };
    reader.readAsText(file);
    event.target.value = '';
  };

  const reviewedCount = Object.values(state.progress).filter(
    (p) => p.lastReviewedAt !== null,
  ).length;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <CircleBackButton onClick={onBack} label="Volver al inicio" />
        <h1 className="font-display text-xl font-bold text-[#10233F] sm:text-2xl dark:text-[#EAF1FB]">
          Ajustes
        </h1>
        <span className="h-11 w-11 shrink-0" aria-hidden="true" />
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section className="surface-card space-y-5 rounded-[30px] bg-white p-6 dark:bg-[#121C2E]">
          <h2 className="font-display text-lg font-bold text-[#10233F] dark:text-[#EAF1FB]">
            Preferencias
          </h2>

          <div className="flex items-center justify-between gap-4 border-b border-[#E6EDF6] pb-4 dark:border-[#22314A]">
            <div>
              <p className="text-sm font-semibold text-[#10233F] dark:text-[#EAF1FB]">
                Tema de color
              </p>
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                Alterna entre el tema claro y oscuro azul.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onUpdateSettings({ darkMode: !settings.darkMode })}
              className="inline-flex min-h-[42px] shrink-0 items-center gap-2 whitespace-nowrap rounded-full bg-[#EDF2F8] px-4 py-2 text-xs font-bold text-[#10233F] transition-colors hover:bg-[#DCEEFF] hover:text-[#0E4D7B] dark:bg-[#1C2A42] dark:text-[#EAF1FB]"
            >
              {settings.darkMode ? (
                <>
                  <Sun className="h-4 w-4" aria-hidden="true" />
                  Claro
                </>
              ) : (
                <>
                  <Moon className="h-4 w-4" aria-hidden="true" />
                  Oscuro
                </>
              )}
            </button>
          </div>

          <div className="space-y-2 border-b border-[#E6EDF6] pb-4 dark:border-[#22314A]">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="speech-rate"
                className="text-sm font-semibold text-[#10233F] dark:text-[#EAF1FB]"
              >
                Velocidad de audio: {settings.speechRate.toFixed(2)}×
              </label>
              <button
                type="button"
                onClick={() => onSpeak('Practice makes progress.')}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-[#DCEEFF] px-3 py-1.5 text-xs font-bold text-[#0E4D7B] dark:bg-[#17355E] dark:text-[#93C5FD]"
              >
                <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                Probar
              </button>
            </div>
            <input
              id="speech-rate"
              type="range"
              min="0.6"
              max="1.2"
              step="0.05"
              value={settings.speechRate}
              onChange={(e) =>
                onUpdateSettings({ speechRate: Number(e.target.value) })
              }
              className="w-full accent-[#2563EB] dark:accent-[#60A5FA]"
            />
            {!isTtsSupported() && (
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                Tu navegador no expone síntesis de voz nativa.
              </p>
            )}
          </div>

          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-[#10233F] dark:text-[#EAF1FB]">
                Desbloquear todos los niveles
              </p>
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                Accede a todos los niveles sin esperar al 80% de dominio.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.unlockAllLevels}
              onClick={() =>
                onUpdateSettings({ unlockAllLevels: !settings.unlockAllLevels })
              }
              className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] ${
                settings.unlockAllLevels
                  ? 'bg-[#2563EB] dark:bg-[#60A5FA]'
                  : 'bg-[#CBD5E1] dark:bg-[#24344D]'
              }`}
            >
              <span
                className={`inline-block h-5.5 w-5.5 translate-y-[3px] rounded-full bg-white shadow transition-transform ${
                  settings.unlockAllLevels ? 'translate-x-[23px]' : 'translate-x-[3px]'
                }`}
              />
            </button>
          </div>
        </section>

        <section className="space-y-4 rounded-[30px] bg-gradient-to-br from-[#0F5284] to-[#0B3C62] p-6 text-white dark:from-[#164A82] dark:to-[#0E2F57]">
          <h2 className="font-display text-lg font-bold">
            Catálogo y actualizaciones
          </h2>

          <div className="space-y-2.5 border-b border-white/15 pb-4">
            <p className="text-sm font-semibold">Contenido OTA (GitHub Pages)</p>
            <p className="text-xs leading-relaxed text-white/80">{otaStatus}</p>
            <button
              type="button"
              disabled={checkingOta}
              onClick={handleCheckOta}
              className="min-h-[42px] whitespace-nowrap rounded-full bg-white px-5 py-2 text-xs font-bold text-[#0E4D7B] transition-colors hover:bg-[#DCEEFF] disabled:opacity-50"
            >
              {checkingOta ? 'Comprobando...' : 'Buscar contenido nuevo'}
            </button>
          </div>

          <div className="space-y-2.5">
            <p className="text-sm font-semibold">App Android (GitHub Releases)</p>
            <p className="text-xs leading-relaxed text-white/80">{releaseStatus}</p>
            <button
              type="button"
              disabled={checkingRelease}
              onClick={handleCheckRelease}
              className="min-h-[42px] whitespace-nowrap rounded-full bg-white/20 px-5 py-2 text-xs font-bold text-white transition-colors hover:bg-white/30 disabled:opacity-50"
            >
              {checkingRelease ? 'Consultando...' : 'Comprobar nueva APK'}
            </button>
          </div>
        </section>

        <section className="surface-card space-y-4 rounded-[30px] bg-white p-6 lg:col-span-2 dark:bg-[#121C2E]">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-lg font-bold text-[#10233F] dark:text-[#EAF1FB]">
                Progreso local y respaldo
              </h2>
              <p className="mt-0.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
                {IRREGULAR_VERBS.length} verbos irregulares ({IRREGULAR_LEVELS.length} niveles) · {PHRASAL_VERBS.length} phrasal verbs ({PHRASAL_LEVELS.length} niveles) · {reviewedCount} practicados
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleExport}
                className="inline-flex min-h-[42px] items-center gap-1.5 whitespace-nowrap rounded-full bg-[#EDF2F8] px-4 py-2 text-xs font-bold text-[#10233F] hover:bg-[#DCEEFF] hover:text-[#0E4D7B] dark:bg-[#1C2A42] dark:text-[#EAF1FB]"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                Exportar JSON
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex min-h-[42px] items-center gap-1.5 whitespace-nowrap rounded-full bg-[#EDF2F8] px-4 py-2 text-xs font-bold text-[#10233F] hover:bg-[#DCEEFF] hover:text-[#0E4D7B] dark:bg-[#1C2A42] dark:text-[#EAF1FB]"
              >
                <Upload className="h-4 w-4" aria-hidden="true" />
                Importar JSON
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json"
                onChange={handleImportFile}
                className="hidden"
              />

              {confirmReset ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onResetProgress();
                      setConfirmReset(false);
                      setBackupMessage('Progreso reiniciado.');
                    }}
                    className="min-h-[42px] whitespace-nowrap rounded-full bg-[#DC2626] px-4 py-2 text-xs font-bold text-white hover:bg-[#B91C1C]"
                  >
                    Confirmar
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="min-h-[42px] whitespace-nowrap rounded-full px-3 py-2 text-xs font-semibold text-[#64748B]"
                  >
                    Cancelar
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="inline-flex min-h-[42px] items-center gap-1.5 whitespace-nowrap rounded-full bg-[#FEE2E2] px-4 py-2 text-xs font-bold text-[#991B1B] hover:bg-[#FECACA] dark:bg-[#3F191E] dark:text-[#FCA5A5]"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                  Reiniciar progreso
                </button>
              )}
            </div>
          </div>

          {backupMessage && (
            <p className="text-sm font-semibold text-[#2563EB] dark:text-[#60A5FA]">
              {backupMessage}
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
