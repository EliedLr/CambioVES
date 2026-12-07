import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {
  AlertCircle,
  ArrowUpDown,
  Check,
  ClipboardPaste,
  Copy,
  RefreshCw,
} from 'lucide-react';
import {OfflineIndicator} from './components/OfflineIndicator';
import {PWAInstallButton, PWAInstallEntryBanner} from './components/PWAInstallUI';
import {QuickSettings} from './components/QuickSettings';
import {RatesComparisonTable} from './components/RatesComparisonTable';
import {useExchangeRates} from './hooks/useExchangeRates';
import {useOnlineStatus} from './hooks/useOnlineStatus';
import type {
  ConversionDirection,
  NumberNotation,
  RateType,
  ThemeMode,
} from './types/currency';
import {
  formatEditableNumber,
  formatInputWithCommas,
  formatNumberVE,
  parseInputByNotation,
} from './utils/calculator';

const PREFS_STORAGE_KEY = 'cambioves_prefs_v1';

interface StoredPrefs {
  rateType: RateType;
  direction: ConversionDirection;
  notation: NumberNotation;
  theme: ThemeMode;
}

function loadPrefs(): StoredPrefs {
  try {
    const raw = window.localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) {
      return {rateType: 'bcv', direction: 'VES_TO_USD', notation: 'us', theme: 'light'};
    }
    const parsed = JSON.parse(raw) as Partial<StoredPrefs>;
    return {
      rateType:
        parsed.rateType === 'bcv' ||
        parsed.rateType === 'paralelo' ||
        parsed.rateType === 'promedio'
          ? parsed.rateType
          : 'bcv',
      direction:
        parsed.direction === 'USD_TO_VES' || parsed.direction === 'VES_TO_USD'
          ? parsed.direction
          : 'VES_TO_USD',
      notation: parsed.notation === 've' || parsed.notation === 'us' ? parsed.notation : 'us',
      theme: parsed.theme === 'dark' || parsed.theme === 'light' ? parsed.theme : 'light',
    };
  } catch {
    return {rateType: 'bcv', direction: 'VES_TO_USD', notation: 'us', theme: 'light'};
  }
}

const RATE_OPTIONS: Array<{value: RateType; label: string}> = [
  {value: 'bcv', label: 'BCV'},
  {value: 'paralelo', label: 'Paralelo'},
  {value: 'promedio', label: 'Promedio'},
];

const USD_PRESETS = [1, 5, 10, 20, 50, 100];
const VES_PRESETS = [100, 500, 1000, 5000, 10000];

export default function App() {
  const isOnline = useOnlineStatus();
  const {rates, isLoading, isRefreshing, error, refreshRates} = useExchangeRates(isOnline);

  const initialPrefs = useMemo(() => loadPrefs(), []);
  const [selectedRateType, setSelectedRateType] = useState<RateType>(initialPrefs.rateType);
  const [direction, setDirection] = useState<ConversionDirection>(initialPrefs.direction);
  const [notation, setNotation] = useState<NumberNotation>(initialPrefs.notation);
  const [theme, setTheme] = useState<ThemeMode>(initialPrefs.theme);
  const [amountInput, setAmountInput] = useState<string>('100');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [pasteMessage, setPasteMessage] = useState<string | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const themeColorMeta = document.querySelector('meta[name="theme-color"]');
    if (themeColorMeta) {
      themeColorMeta.setAttribute('content', theme === 'dark' ? '#020617' : '#F8FAFC');
    }
  }, [theme]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        PREFS_STORAGE_KEY,
        JSON.stringify({rateType: selectedRateType, direction, notation, theme}),
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [selectedRateType, direction, notation, theme]);

  const numericAmount = useMemo(
    () => parseInputByNotation(amountInput, notation),
    [amountInput, notation],
  );

  const activeRate = rates ? rates[selectedRateType] : 0;

  const convertedAmount = useMemo(() => {
    if (activeRate <= 0) return 0;
    return direction === 'VES_TO_USD'
      ? numericAmount / activeRate
      : numericAmount * activeRate;
  }, [activeRate, direction, numericAmount]);

  const handleAmountChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      setAmountInput(formatInputWithCommas(e.target.value, notation));
    },
    [notation],
  );

  const handleClear = useCallback(() => {
    setAmountInput('');
  }, []);

  const handleSwapDirection = useCallback(() => {
    setDirection((prev) => (prev === 'VES_TO_USD' ? 'USD_TO_VES' : 'VES_TO_USD'));
  }, []);

  const handleToggleNotation = useCallback(() => {
    setNotation((prev) => {
      const next: NumberNotation = prev === 'us' ? 've' : 'us';
      setAmountInput((currentInput) => {
        if (!currentInput) return '';
        const value = parseInputByNotation(currentInput, prev);
        return formatEditableNumber(value, next);
      });
      return next;
    });
  }, []);

  const handleToggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  const handleCopy = useCallback(
    async (key: string, value: number) => {
      if (!Number.isFinite(value)) return;
      const textToCopy =
        notation === 'us' ? value.toFixed(2) : value.toFixed(2).replace('.', ',');
      try {
        await navigator.clipboard.writeText(textToCopy);
        setCopiedKey(key);
        window.setTimeout(() => {
          setCopiedKey((current) => (current === key ? null : current));
        }, 1500);
      } catch {
        // Clipboard API unavailable in restricted contexts
      }
    },
    [notation],
  );

  const handlePasteAmount = useCallback(async () => {
    try {
      const raw = await navigator.clipboard.readText();
      const cleaned = raw.trim().replace(/\s+/g, '');
      let normalized = cleaned.replace(/[^0-9.,]/g, '');
      const lastDot = normalized.lastIndexOf('.');
      const lastComma = normalized.lastIndexOf(',');
      if (lastDot !== -1 && lastComma !== -1) {
        if (lastDot > lastComma) {
          normalized = normalized.replace(/,/g, '');
        } else {
          normalized = normalized.replace(/\./g, '').replace(',', '.');
        }
      } else if (lastComma !== -1) {
        const afterComma = normalized.slice(lastComma + 1);
        if (afterComma.length === 3 && normalized.indexOf(',') === lastComma) {
          normalized = normalized.replace(/,/g, '');
        } else if ((normalized.match(/,/g) || []).length > 1) {
          normalized = normalized.replace(/,/g, '');
        } else {
          normalized = normalized.replace(',', '.');
        }
      }
      const num = Number(normalized);
      if (Number.isFinite(num) && num >= 0 && normalized.length > 0) {
        setAmountInput(formatEditableNumber(num, notation));
        setPasteMessage(null);
      } else {
        setPasteMessage('No se detectó un monto válido en el portapapeles.');
        window.setTimeout(() => setPasteMessage(null), 2200);
      }
    } catch {
      setPasteMessage('Permite acceso al portapapeles o escribe el monto.');
      window.setTimeout(() => setPasteMessage(null), 2200);
    }
  }, [notation]);

  const sourceCode = direction === 'VES_TO_USD' ? 'VES' : 'USD';
  const sourceName = direction === 'VES_TO_USD' ? 'Bolívares' : 'Dólares';
  const sourceSymbol = direction === 'VES_TO_USD' ? 'Bs' : '$';

  const targetCode = direction === 'VES_TO_USD' ? 'USD' : 'VES';
  const targetName = direction === 'VES_TO_USD' ? 'Dólares' : 'Bolívares';
  const targetSymbol = direction === 'VES_TO_USD' ? '$' : 'Bs';

  const presets = direction === 'VES_TO_USD' ? VES_PRESETS : USD_PRESETS;

  const formattedUpdatedAt = useMemo(() => {
    if (!rates) return null;
    const rawDate =
      selectedRateType === 'bcv'
        ? rates.bcvUpdatedAt
        : selectedRateType === 'paralelo'
          ? rates.paraleloUpdatedAt
          : rates.lastSyncedAt;
    const date = new Date(rawDate);
    if (Number.isNaN(date.getTime())) return null;
    return new Intl.DateTimeFormat('es-VE', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  }, [rates, selectedRateType]);

  const rateLabelText =
    selectedRateType === 'bcv'
      ? 'Tasa Oficial BCV'
      : selectedRateType === 'paralelo'
        ? 'Tasa Paralelo'
        : 'Tasa Promedio';

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 flex flex-col transition-colors duration-150">
      {/* Top Bar: Title and Install App button */}
      <header className="sticky top-0 z-30 bg-[#F8FAFC]/90 dark:bg-slate-950/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-4">
          <a
            href="#conversor"
            className="text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0"
          >
            CambioVES
          </a>

          <div className="flex items-center shrink-0">
            <PWAInstallButton
              onFallbackAction={
                <button
                  type="button"
                  onClick={() => void refreshRates()}
                  disabled={isRefreshing}
                  className="min-h-[40px] inline-flex items-center gap-2 rounded-xl bg-slate-900 dark:bg-emerald-600 px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-slate-800 dark:hover:bg-emerald-700 disabled:opacity-60 transition duration-150 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
                  <span>{isRefreshing ? 'Actualizando' : 'Actualizar tasa'}</span>
                </button>
              }
            />
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-8">
        <PWAInstallEntryBanner />

        <OfflineIndicator
          isOnline={isOnline}
          hasCachedRates={!!rates}
          lastSyncedAt={rates?.lastSyncedAt}
        />

        {error && (
          <div
            role="alert"
            className="mb-5 rounded-2xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800/80 px-4 py-3 flex items-center justify-between gap-3 text-rose-900 dark:text-rose-200"
          >
            <div className="flex items-center gap-2.5 text-xs sm:text-sm font-medium">
              <AlertCircle className="w-4 h-4 text-rose-700 dark:text-rose-400 shrink-0" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={() => void refreshRates()}
              className="min-h-[36px] px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-800 text-xs font-semibold text-rose-800 dark:text-rose-200 hover:bg-rose-100/60 dark:hover:bg-rose-900/40 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Reintentar
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-start">
          {/* Primary Converter Card */}
          <section
            id="conversor"
            aria-label="Conversor principal de divisas"
            className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-6"
          >
            {/* Rate Selector & Refresh Row */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
              <div
                role="tablist"
                aria-label="Selector de tasa de cambio"
                className="inline-flex items-center p-1 bg-slate-100 dark:bg-slate-800 rounded-xl"
              >
                {RATE_OPTIONS.map((option) => {
                  const active = selectedRateType === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setSelectedRateType(option.value)}
                      className={`min-h-[40px] px-3.5 sm:px-4 py-1.5 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 shadow-xs'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                      }`}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => void refreshRates()}
                disabled={isRefreshing || !isOnline}
                aria-label="Actualizar tasas del día"
                className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
                <span>{isRefreshing ? 'Sincronizando...' : 'Actualizar'}</span>
              </button>
            </div>

            {/* Quiet Unboxed Rate Metadata */}
            <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
              <span className="font-medium text-slate-700 dark:text-slate-300">
                {rateLabelText}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums text-slate-900 dark:text-slate-100 font-semibold">
                {isLoading && !rates
                  ? 'Cargando tasa...'
                  : activeRate > 0
                    ? `1 USD = ${formatNumberVE(activeRate, 2, notation)} Bs`
                    : 'Sin tasa disponible'}
              </span>
              {formattedUpdatedAt && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>
                    {rates?.source === 'cache' ? 'Caché ' : 'Act. '}
                    {formattedUpdatedAt}
                  </span>
                </>
              )}
            </div>

            {/* Source Input Field */}
            <div className="mt-5">
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label
                  htmlFor="amount-input"
                  className="text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-300"
                >
                  Monto en {sourceName} ({sourceCode})
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handlePasteAmount()}
                    className="min-h-[36px] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    <ClipboardPaste className="w-3.5 h-3.5" />
                    <span>Pegar</span>
                  </button>
                  {amountInput !== '' && amountInput !== '0' && (
                    <button
                      type="button"
                      onClick={handleClear}
                      className="min-h-[36px] px-2.5 py-1 rounded-lg text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                    >
                      Limpiar
                    </button>
                  )}
                </div>
              </div>

              <div className="rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-700 focus-within:border-emerald-600 focus-within:ring-2 focus-within:ring-emerald-600/20 px-4 py-3.5 sm:py-4 transition">
                <div className="flex items-center justify-between gap-3">
                  <span className="font-mono text-base sm:text-lg font-semibold text-slate-500 dark:text-slate-400 shrink-0">
                    {sourceSymbol}
                  </span>
                  <input
                    id="amount-input"
                    type="text"
                    inputMode="decimal"
                    autoComplete="off"
                    value={amountInput}
                    onChange={handleAmountChange}
                    placeholder={notation === 'us' ? '0.00' : '0,00'}
                    aria-label={`Monto en ${sourceName}`}
                    className="w-full bg-transparent text-right font-mono tabular-nums text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-100 placeholder:text-slate-300 dark:placeholder:text-slate-600 focus:outline-none"
                  />
                </div>
                {pasteMessage && (
                  <p className="mt-2 text-xs text-amber-700 dark:text-amber-400">
                    {pasteMessage}
                  </p>
                )}
              </div>
            </div>

            {/* Swap Direction Control */}
            <div className="relative my-4 flex items-center justify-center">
              <div
                className="absolute inset-x-0 border-t border-slate-100 dark:border-slate-800"
                aria-hidden="true"
              />
              <button
                type="button"
                onClick={handleSwapDirection}
                aria-label={`Invertir conversión a ${targetName} hacia ${sourceName}`}
                className="relative min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 hover:border-slate-300 dark:hover:border-slate-600 active:scale-[0.98] transition duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
              >
                <ArrowUpDown className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                <span>Invertir ({sourceCode} → {targetCode})</span>
              </button>
            </div>

            {/* Converted Result Display */}
            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-300">
                  Equivalente en {targetName} ({targetCode})
                </span>
                <button
                  type="button"
                  disabled={activeRate <= 0}
                  onClick={() => void handleCopy('main-result', convertedAmount)}
                  className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/70 text-xs font-semibold text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 disabled:opacity-40 transition-colors cursor-pointer"
                >
                  {copiedKey === 'main-result' ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>Copiado</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copiar resultado</span>
                    </>
                  )}
                </button>
              </div>

              <div className="rounded-xl bg-emerald-50/60 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-800/70 px-4 py-4">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="font-mono text-lg sm:text-xl font-semibold text-emerald-800 dark:text-emerald-300 shrink-0">
                    {targetSymbol}
                  </span>
                  <div
                    aria-live="polite"
                    className="font-mono tabular-nums text-3xl sm:text-4xl font-bold text-emerald-950 dark:text-emerald-100 text-right break-all"
                  >
                    {activeRate > 0 ? formatNumberVE(convertedAmount, 2, notation) : '—'}
                  </div>
                </div>
              </div>
            </div>

            {/* Quick Amount Presets */}
            <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800">
              <div className="flex items-center justify-between gap-2 mb-2.5">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Montos rápidos
                </span>
                <span className="text-xs text-slate-400 dark:text-slate-500">{sourceCode}</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {presets.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setAmountInput(formatEditableNumber(preset, notation))}
                    className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200/80 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 font-mono tabular-nums text-xs sm:text-sm font-semibold active:scale-[0.97] transition duration-150 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {direction === 'VES_TO_USD'
                      ? `Bs ${formatNumberVE(preset, 0, notation)}`
                      : `$${preset}`}
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* Multi-Rate Comparison Matrix & Quick Settings */}
          <div className="lg:col-span-5 space-y-5 sm:space-y-6">
            <RatesComparisonTable
              rates={rates}
              amount={numericAmount}
              direction={direction}
              selectedRateType={selectedRateType}
              notation={notation}
              onSelectRate={setSelectedRateType}
              copiedKey={copiedKey}
              onCopy={(key, val) => void handleCopy(key, val)}
            />

            <QuickSettings
              notation={notation}
              theme={theme}
              onToggleNotation={handleToggleNotation}
              onToggleTheme={handleToggleTheme}
            />
          </div>
        </div>
      </main>

      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 mt-8">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span>CambioVES · Conversor cambiario con actualización diaria y soporte sin conexión</span>
          <span>Referencia informativa vía DolarApi Venezuela</span>
        </div>
      </footer>
    </div>
  );
}
