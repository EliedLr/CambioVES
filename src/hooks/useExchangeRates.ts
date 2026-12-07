import {useCallback, useEffect, useState} from 'react';
import {
  fetchLatestRates,
  loadCachedRates,
  needsDailyRefresh,
} from '../services/ratesService';
import type {ExchangeRatesSnapshot} from '../types/currency';

export function useExchangeRates(isOnline: boolean) {
  const [rates, setRates] = useState<ExchangeRatesSnapshot | null>(() => loadCachedRates());
  const [isLoading, setIsLoading] = useState<boolean>(() => !loadCachedRates());
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const refreshRates = useCallback(async () => {
    if (!navigator.onLine) {
      const cached = loadCachedRates();
      if (cached) {
        setRates({...cached, source: 'cache'});
        setError(null);
      } else {
        setError('Sin conexión y sin tasa previa guardada en caché.');
      }
      setIsLoading(false);
      setIsRefreshing(false);
      return;
    }

    const controller = new AbortController();
    setIsRefreshing(true);
    setError(null);

    try {
      const fresh = await fetchLatestRates(controller.signal);
      setRates(fresh);
    } catch (err) {
      if ((err as Error).name === 'AbortError') return;
      const cached = loadCachedRates();
      if (cached) {
        setRates({...cached, source: 'cache'});
        setError('No se pudo actualizar la tasa ahora; usando última tasa guardada.');
      } else {
        setError('No se pudo conectar con la API de tasas. Intenta de nuevo.');
      }
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    const cached = loadCachedRates();
    if (!cached || (isOnline && needsDailyRefresh(cached))) {
      void refreshRates();
    } else {
      setIsLoading(false);
    }
  }, [isOnline, refreshRates]);

  useEffect(() => {
    const checkDailyOnFocus = () => {
      if (document.visibilityState === 'visible' && navigator.onLine) {
        const cached = loadCachedRates();
        if (needsDailyRefresh(cached)) {
          void refreshRates();
        }
      }
    };

    document.addEventListener('visibilitychange', checkDailyOnFocus);
    return () => document.removeEventListener('visibilitychange', checkDailyOnFocus);
  }, [refreshRates]);

  return {
    rates,
    isLoading,
    isRefreshing,
    error,
    refreshRates,
  };
}
