import React from 'react';
import {WifiOff} from 'lucide-react';

interface OfflineIndicatorProps {
  isOnline: boolean;
  hasCachedRates: boolean;
  lastSyncedAt?: string;
}

export const OfflineIndicator: React.FC<OfflineIndicatorProps> = ({
  isOnline,
  hasCachedRates,
  lastSyncedAt,
}) => {
  if (isOnline) return null;

  const formattedSync = lastSyncedAt
    ? new Intl.DateTimeFormat('es-VE', {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(lastSyncedAt))
    : null;

  return (
    <div
      role="status"
      className="mb-5 rounded-2xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800/70 px-4 py-3 flex items-center gap-3 text-amber-900 dark:text-amber-200"
    >
      <WifiOff className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0" />
      <p className="text-xs sm:text-sm font-medium">
        {hasCachedRates
          ? `Modo sin conexión · Usando última tasa guardada${formattedSync ? ` (${formattedSync})` : ''}.`
          : 'Sin conexión a internet · Conéctate una vez para guardar la tasa del día.'}
      </p>
    </div>
  );
};
