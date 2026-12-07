import type {DolarApiItem, ExchangeRatesSnapshot} from '../types/currency';

const RATES_STORAGE_KEY = 'cambioves_rates_cache_v1';
const DOLAR_API_URL = 'https://ve.dolarapi.com/v1/dolares';
const SIX_HOURS_MS = 6 * 60 * 60 * 1000;

function extractValidRate(item: DolarApiItem | undefined): number {
  if (!item) return 0;
  const candidate = item.promedio || item.venta || item.compra || 0;
  return typeof candidate === 'number' && Number.isFinite(candidate) && candidate > 0
    ? candidate
    : 0;
}

export function loadCachedRates(): ExchangeRatesSnapshot | null {
  try {
    const raw = window.localStorage.getItem(RATES_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ExchangeRatesSnapshot>;
    if (
      typeof parsed.bcv === 'number' &&
      parsed.bcv > 0 &&
      typeof parsed.paralelo === 'number' &&
      parsed.paralelo > 0 &&
      typeof parsed.promedio === 'number' &&
      parsed.promedio > 0 &&
      typeof parsed.lastSyncedAt === 'string'
    ) {
      return {
        bcv: parsed.bcv,
        paralelo: parsed.paralelo,
        promedio: parsed.promedio,
        bcvUpdatedAt: parsed.bcvUpdatedAt || parsed.lastSyncedAt,
        paraleloUpdatedAt: parsed.paraleloUpdatedAt || parsed.lastSyncedAt,
        lastSyncedAt: parsed.lastSyncedAt,
        source: 'cache',
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function saveCachedRates(snapshot: ExchangeRatesSnapshot): void {
  try {
    window.localStorage.setItem(RATES_STORAGE_KEY, JSON.stringify(snapshot));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function needsDailyRefresh(snapshot: ExchangeRatesSnapshot | null): boolean {
  if (!snapshot) return true;
  const syncedDate = new Date(snapshot.lastSyncedAt);
  if (Number.isNaN(syncedDate.getTime())) return true;

  const now = new Date();
  const isDifferentDay =
    syncedDate.getFullYear() !== now.getFullYear() ||
    syncedDate.getMonth() !== now.getMonth() ||
    syncedDate.getDate() !== now.getDate();

  if (isDifferentDay) return true;
  return now.getTime() - syncedDate.getTime() > SIX_HOURS_MS;
}

export async function fetchLatestRates(signal?: AbortSignal): Promise<ExchangeRatesSnapshot> {
  const response = await fetch(DOLAR_API_URL, {
    method: 'GET',
    headers: {Accept: 'application/json'},
    cache: 'no-store',
    signal,
  });

  if (!response.ok) {
    throw new Error(`Error HTTP ${response.status} al consultar tasas`);
  }

  const data = (await response.json()) as DolarApiItem[];
  if (!Array.isArray(data) || data.length === 0) {
    throw new Error('La API devolvió un formato inesperado');
  }

  const bcvItem = data.find(
    (item) =>
      item.fuente?.toLowerCase() === 'oficial' ||
      item.fuente?.toLowerCase() === 'bcv' ||
      item.nombre?.toLowerCase().includes('oficial'),
  );

  const paraleloItem = data.find(
    (item) =>
      item.fuente?.toLowerCase() === 'paralelo' ||
      item.fuente?.toLowerCase() === 'yadio' ||
      item.nombre?.toLowerCase().includes('paralelo'),
  );

  const bcv = extractValidRate(bcvItem);
  const paralelo = extractValidRate(paraleloItem);

  if (bcv <= 0 && paralelo <= 0) {
    throw new Error('No se encontraron cotizaciones válidas');
  }

  const resolvedBcv = bcv > 0 ? bcv : paralelo;
  const resolvedParalelo = paralelo > 0 ? paralelo : bcv;
  const promedio = Number(((resolvedBcv + resolvedParalelo) / 2).toFixed(4));
  const nowIso = new Date().toISOString();

  const snapshot: ExchangeRatesSnapshot = {
    bcv: resolvedBcv,
    paralelo: resolvedParalelo,
    promedio,
    bcvUpdatedAt: bcvItem?.fechaActualizacion || nowIso,
    paraleloUpdatedAt: paraleloItem?.fechaActualizacion || nowIso,
    lastSyncedAt: nowIso,
    source: 'network',
  };

  saveCachedRates(snapshot);
  return snapshot;
}
