import { Manifest, OtaPlan } from './types';

export const LOCAL_SCHEMA_VERSION = 1;
export const APP_VERSION_CODE = 1;
export const APP_VERSION_NAME = '0.1.0';
export const REMOTE_MANIFEST_URL =
  'https://kzamora951.github.io/English-Lab-2/data/manifest.json';
export const GITHUB_RELEASES_API_URL =
  'https://api.github.com/repos/Kzamora951/English-Lab-2/releases/latest';

export function evaluateOtaUpdate(
  localCatalogVersion: number,
  localSchemaVersion: number,
  appVersionCode: number,
  remote: Manifest,
): OtaPlan {
  if (appVersionCode < remote.min_app_version_code) {
    return {
      decision: 'RequiresAppUpdate',
      downloadCatalog: false,
      imagesToDownloadCount: 0,
      reason: `La versión de la app (${appVersionCode}) es menor que la requerida (${remote.min_app_version_code}).`,
    };
  }

  if (remote.schema_version > localSchemaVersion) {
    return {
      decision: 'RequiresAppUpdate',
      downloadCatalog: false,
      imagesToDownloadCount: 0,
      reason: `El esquema remoto (${remote.schema_version}) es más nuevo que el soportado (${localSchemaVersion}).`,
    };
  }

  if (remote.schema_version < localSchemaVersion) {
    return {
      decision: 'IncompatibleSchema',
      downloadCatalog: false,
      imagesToDownloadCount: 0,
      reason: `El esquema remoto (${remote.schema_version}) es anterior al local (${localSchemaVersion}).`,
    };
  }

  if (remote.catalog_version <= localCatalogVersion) {
    return {
      decision: 'UpToDate',
      downloadCatalog: false,
      imagesToDownloadCount: 0,
      reason: `El catálogo está al día en la versión v${localCatalogVersion}.`,
    };
  }

  return {
    decision: 'UpdateAvailable',
    downloadCatalog: true,
    imagesToDownloadCount: remote.images.length,
    reason: `Actualización disponible: v${localCatalogVersion} -> v${remote.catalog_version}.`,
  };
}

function parseSemver(raw: string): [number, number, number] | null {
  const cleaned = raw.trim().replace(/^[vV]/, '');
  const parts = cleaned.split('.').map((p) => {
    const match = p.match(/^\d+/);
    return match ? Number.parseInt(match[0], 10) : NaN;
  });
  if (parts.length === 0 || Number.isNaN(parts[0])) return null;
  return [
    parts[0],
    Number.isNaN(parts[1]) ? 0 : (parts[1] ?? 0),
    Number.isNaN(parts[2]) ? 0 : (parts[2] ?? 0),
  ];
}

export function isNewerSemver(current: string, remoteTag: string): boolean {
  const curr = parseSemver(current);
  const rem = parseSemver(remoteTag);
  if (!curr || !rem) return false;
  for (let i = 0; i < 3; i += 1) {
    if (rem[i] !== curr[i]) return rem[i] > curr[i];
  }
  return false;
}
