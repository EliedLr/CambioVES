import React from 'react';
import {ArrowLeftRight, Moon, Sun} from 'lucide-react';
import type {NumberNotation, ThemeMode} from '../types/currency';

interface QuickSettingsProps {
  notation: NumberNotation;
  theme: ThemeMode;
  onToggleNotation: () => void;
  onToggleTheme: () => void;
}

export const QuickSettings: React.FC<QuickSettingsProps> = ({
  notation,
  theme,
  onToggleNotation,
  onToggleTheme,
}) => {
  const isUS = notation === 'us';
  const isDark = theme === 'dark';

  return (
    <section
      id="configuraciones"
      aria-label="Configuraciones rápidas"
      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden"
    >
      <div className="px-4 sm:px-6 py-4 border-b border-slate-100 dark:border-slate-800">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          Configuraciones rápidas
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          Ajusta el formato numérico y la apariencia de la aplicación
        </p>
      </div>

      <div className="divide-y divide-slate-100 dark:divide-slate-800">
        <div className="px-4 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {isUS ? 'Notación estadounidense' : 'Notación venezolana'}
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
              <span className="font-mono tabular-nums font-semibold text-slate-700 dark:text-slate-300">
                {isUS ? '1,250.50' : '1.250,50'}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {isUS
                  ? 'Miles con coma · Decimales con punto'
                  : 'Miles con punto · Decimales con coma'}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onToggleNotation}
            aria-pressed={!isUS}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200/80 dark:hover:bg-slate-700 text-slate-900 dark:text-slate-100 text-xs sm:text-sm font-semibold active:scale-[0.98] transition duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
          >
            <ArrowLeftRight className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
            <span>{isUS ? 'Cambiar a venezolana' : 'Cambiar a estadounidense'}</span>
          </button>
        </div>

        <div className="px-4 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {isDark ? 'Tema oscuro' : 'Tema claro'}
            </div>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              {isDark
                ? 'Fondo oscuro para reducir el brillo en ambientes nocturnos'
                : 'Superficie clara de alto contraste para uso diurno'}
            </p>
          </div>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-pressed={isDark}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200/80 dark:hover:bg-slate-700 text-slate-900 dark:text-slate-100 text-xs sm:text-sm font-semibold active:scale-[0.98] transition duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
          >
            {isDark ? (
              <>
                <Sun className="w-4 h-4 text-amber-400 shrink-0" />
                <span>Cambiar a claro</span>
              </>
            ) : (
              <>
                <Moon className="w-4 h-4 text-slate-700 shrink-0" />
                <span>Cambiar a oscuro</span>
              </>
            )}
          </button>
        </div>
      </div>
    </section>
  );
};
