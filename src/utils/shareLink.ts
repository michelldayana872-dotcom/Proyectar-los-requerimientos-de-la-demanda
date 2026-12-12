import { NavTab } from '../components/Header';

export const SHARED_APP_FALLBACK_URL =
  'https://ais-pre-poauq2c2sef7nyuonnhq7c-506018181361.us-west1.run.app';

export const VALID_TABS: NavTab[] = [
  'inicio',
  'cargar-datos',
  'muestreo',
  'tabulacion',
  'estadistica',
  'segmentacion',
  'graficos',
  'analisis-demanda',
  'proyecciones',
  'informe-final',
];

export interface ShareDestinationOption {
  id: NavTab;
  label: string;
  shortLabel: string;
  description: string;
}

export const SHARE_DESTINATIONS: ShareDestinationOption[] = [
  {
    id: 'inicio',
    label: 'Explorador Completo (Inicio + Menú)',
    shortLabel: 'Inicio / Todo',
    description: 'Abre el panel principal con indicadores y acceso a todas las pestañas.',
  },
  {
    id: 'muestreo',
    label: 'Muestreo y Tamaño de Muestra',
    shortLabel: 'Muestreo',
    description: 'Calculadora estadística de población finita, infinita y estratificada.',
  },
  {
    id: 'tabulacion',
    label: 'Tabulación de Resultados',
    shortLabel: 'Tabulaciones',
    description: 'Abre directamente las tablas estadísticas (fi, hi, %, Fi, %acum) y citas temáticas.',
  },
  {
    id: 'estadistica',
    label: 'Medidas y Métodos Estadísticos',
    shortLabel: 'Estadística',
    description: 'Promedios, promedio móvil, mínimos cuadrados y correlación de Pearson.',
  },
  {
    id: 'segmentacion',
    label: 'Segmentación de Mercados',
    shortLabel: 'Segmentación',
    description: 'Análisis de criterios disponibles y cruce de frecuencia vs. necesidad.',
  },
  {
    id: 'graficos',
    label: 'Gráficos Estadísticos',
    shortLabel: 'Gráficos',
    description: 'Abre gráficos de barras, circulares, líneas, comparativos y tendencia.',
  },
  {
    id: 'analisis-demanda',
    label: 'Análisis de la Demanda',
    shortLabel: 'Demanda',
    description: 'Demanda per cápita D=P×C, oferta disponible, demanda insatisfecha y FODA.',
  },
  {
    id: 'proyecciones',
    label: 'Proyecciones de Demanda y Población',
    shortLabel: 'Proyecciones',
    description: 'Tasa fija, tasas variables, mínimos cuadrados, promedios móviles y taxonomía.',
  },
  {
    id: 'informe-final',
    label: 'Informe Final Académico SENA',
    shortLabel: 'Informe Final',
    description: 'Documento completo de 14 secciones listo para imprimir, PDF o Word (.doc).',
  },
];

/**
 * Resolves the best URL that works from a mobile phone camera.
 * Converts internal dev preview URLs (`ais-dev-...`) into the shared preview URL (`ais-pre-...`),
 * and falls back to the Shared App URL when running on localhost.
 */
export function resolveMobileBaseUrl(): string {
  if (typeof window === 'undefined') {
    return SHARED_APP_FALLBACK_URL;
  }

  const origin = window.location.origin;

  if (origin.includes('localhost') || origin.includes('127.0.0.1')) {
    return SHARED_APP_FALLBACK_URL;
  }

  if (origin.includes('https://ais-dev-')) {
    return origin.replace('https://ais-dev-', 'https://ais-pre-');
  }

  return origin;
}

/**
 * Builds a clean, scannable share URL with optional tab deep-link and optional snapshot ID.
 */
export function buildShareUrl(
  baseUrl: string,
  targetTab: NavTab = 'inicio',
  snapshotId?: string | null
): string {
  const cleanBase = baseUrl.trim().replace(/\/+$/, '') || SHARED_APP_FALLBACK_URL;

  try {
    const url = new URL(cleanBase);
    if (targetTab && targetTab !== 'inicio') {
      url.searchParams.set('tab', targetTab);
    }
    if (snapshotId) {
      url.searchParams.set('s', snapshotId);
    }
    return url.toString();
  } catch {
    const params = new URLSearchParams();
    if (targetTab && targetTab !== 'inicio') {
      params.set('tab', targetTab);
    }
    if (snapshotId) {
      params.set('s', snapshotId);
    }
    const qs = params.toString();
    return qs ? `${cleanBase}/?${qs}` : `${cleanBase}/`;
  }
}

export function getInitialTabFromUrl(): NavTab {
  if (typeof window === 'undefined') return 'inicio';
  const params = new URLSearchParams(window.location.search);
  const tabParam = params.get('tab') as NavTab | null;
  if (tabParam && VALID_TABS.includes(tabParam)) {
    return tabParam;
  }
  return 'inicio';
}

export function getSnapshotIdFromUrl(): string | null {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  return params.get('s');
}
