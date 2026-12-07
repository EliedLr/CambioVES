import React from 'react';
import {Check, Copy} from 'lucide-react';
import type {
  ConversionDirection,
  ExchangeRatesSnapshot,
  NumberNotation,
  RateType,
} from '../types/currency';
import {formatNumberVE} from '../utils/calculator';

interface RatesComparisonTableProps {
  rates: ExchangeRatesSnapshot | null;
  amount: number;
  direction: ConversionDirection;
  selectedRateType: RateType;
  notation: NumberNotation;
  onSelectRate: (rateType: RateType) => void;
  copiedKey: string | null;
  onCopy: (key: string, numericValue: number) => void;
}

const RATE_LABELS: Array<{key: RateType; title: string; subtitle: string}> = [
  {key: 'bcv', title: 'BCV Oficial', subtitle: 'Banco Central de Venezuela'},
  {key: 'paralelo', title: 'Paralelo', subtitle: 'Referencia de mercado'},
  {key: 'promedio', title: 'Promedio', subtitle: 'Media entre BCV y Paralelo'},
];

export const RatesComparisonTable: React.FC<RatesComparisonTableProps> = ({
  rates,
  amount,
  direction,
  selectedRateType,
  notation,
  onSelectRate,
  copiedKey,
  onCopy,
}) => {
  const targetCurrency = direction === 'VES_TO_USD' ? 'USD' : 'VES';

  return (
    <section
      id="comparativa"
      aria-label="Comparativa simultánea de tasas"
      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden"
    >
      <div className="px-4 sm:px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Comparativa de tasas
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Toca una fila para seleccionarla como tasa activa
          </p>
        </div>
        <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 whitespace-nowrap">
          {targetCurrency === 'USD' ? 'Equivalente en $' : 'Equivalente en Bs'}
        </span>
      </div>

      <div className="divide-y divide-slate-100 dark:divide-slate-800">
        {RATE_LABELS.map(({key, title, subtitle}) => {
          const rateValue = rates ? rates[key] : 0;
          const converted =
            rateValue > 0
              ? direction === 'VES_TO_USD'
                ? amount / rateValue
                : amount * rateValue
              : 0;
          const isActive = selectedRateType === key;
          const rowCopyKey = `row-${key}`;
          const isCopied = copiedKey === rowCopyKey;

          return (
            <div
              key={key}
              className={`px-4 sm:px-6 py-3.5 flex items-center justify-between gap-3 transition-colors ${
                isActive
                  ? 'bg-emerald-50/70 dark:bg-emerald-950/40'
                  : 'hover:bg-slate-50/80 dark:hover:bg-slate-800/60'
              }`}
            >
              <button
                type="button"
                onClick={() => onSelectRate(key)}
                className="flex-1 min-w-0 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 rounded-lg py-1"
              >
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {title}
                  </span>
                  {isActive && (
                    <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                      · Activa
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  <span className="truncate">{subtitle}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums whitespace-nowrap">
                    {rateValue > 0 ? `${formatNumberVE(rateValue, 2, notation)} Bs/$` : '—'}
                  </span>
                </div>
              </button>

              <div className="flex items-center gap-2 shrink-0">
                <span className="font-mono tabular-nums text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                  {rateValue > 0
                    ? direction === 'VES_TO_USD'
                      ? `$ ${formatNumberVE(converted, 2, notation)}`
                      : `Bs ${formatNumberVE(converted, 2, notation)}`
                    : '—'}
                </span>

                <button
                  type="button"
                  disabled={rateValue <= 0}
                  onClick={() => onCopy(rowCopyKey, converted)}
                  aria-label={`Copiar equivalente en ${title}`}
                  className="min-h-[40px] min-w-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-40 flex items-center justify-center transition-colors cursor-pointer"
                >
                  {isCopied ? (
                    <Check className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
