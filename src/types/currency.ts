export type RateType = 'bcv' | 'paralelo' | 'promedio';

export type ConversionDirection = 'VES_TO_USD' | 'USD_TO_VES';

export type NumberNotation = 'us' | 've';

export type ThemeMode = 'light' | 'dark';

export interface DolarApiItem {
  fuente: string;
  nombre: string;
  compra: number | null;
  venta: number | null;
  promedio: number;
  fechaActualizacion: string;
}

export interface ExchangeRatesSnapshot {
  bcv: number;
  paralelo: number;
  promedio: number;
  bcvUpdatedAt: string;
  paraleloUpdatedAt: string;
  lastSyncedAt: string;
  source: 'network' | 'cache';
}
