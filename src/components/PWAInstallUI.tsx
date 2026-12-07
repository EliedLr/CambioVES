import React, {useEffect, useState} from 'react';
import {createPortal} from 'react-dom';
import {CheckCircle2, Download, Share, Smartphone, X} from 'lucide-react';
import {usePWAInstall} from '../hooks/usePWAInstall';

interface InstallGuideModalProps {
  isOpen: boolean;
  isIOS: boolean;
  onClose: () => void;
}

const InstallGuideModal: React.FC<InstallGuideModalProps> = ({isOpen, isIOS, onClose}) => {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 dark:bg-black/70 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="install-guide-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full sm:max-w-md max-h-[90dvh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-xl">
        <div className="w-10 h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full mx-auto mb-4 sm:hidden" />
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/70 flex items-center justify-center text-emerald-700 dark:text-emerald-400 shrink-0">
              <Smartphone className="w-5 h-5" />
            </div>
            <div>
              <h3 id="install-guide-title" className="text-base font-semibold text-slate-900 dark:text-slate-100">
                {isIOS ? 'Instalar en iPhone o iPad' : 'Instalar aplicación web'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">Acceso directo y cálculo sin conexión</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar instrucciones de instalación"
            className="min-h-[44px] min-w-[44px] -mr-2 -mt-2 rounded-xl flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {isIOS ? (
          <ol className="mt-5 space-y-3 text-sm text-slate-700 dark:text-slate-300">
            <li className="flex items-start gap-3">
              <span className="w-6 h-6 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-mono text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5">
                1
              </span>
              <span>
                Toca el botón{' '}
                <strong className="font-semibold text-slate-900 dark:text-slate-100 inline-flex items-center gap-1">
                  Compartir <Share className="w-3.5 h-3.5 inline text-emerald-700 dark:text-emerald-400" />
                </strong>{' '}
                en la barra de Safari.
              </span>
            </li>
            <li className="flex items-start gap-3">
              <span className="w-6 h-6 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-mono text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5">
                2
              </span>
              <span>
                Desliza hacia abajo y selecciona{' '}
                <strong className="font-semibold text-slate-900 dark:text-slate-100">Añadir a pantalla de inicio</strong>.
              </span>
            </li>
            <li className="flex items-start gap-3">
              <span className="w-6 h-6 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-mono text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5">
                3
              </span>
              <span>
                Pulsa <strong className="font-semibold text-slate-900 dark:text-slate-100">Añadir</strong> para abrir CambioVES como aplicación independiente.
              </span>
            </li>
          </ol>
        ) : (
          <ol className="mt-5 space-y-3 text-sm text-slate-700 dark:text-slate-300">
            <li className="flex items-start gap-3">
              <span className="w-6 h-6 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-mono text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5">
                1
              </span>
              <span>
                Abre el menú de tu navegador (o busca el ícono de instalación en la barra de direcciones).
              </span>
            </li>
            <li className="flex items-start gap-3">
              <span className="w-6 h-6 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-mono text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5">
                2
              </span>
              <span>
                Selecciona <strong className="font-semibold text-slate-900 dark:text-slate-100">Instalar CambioVES</strong> o{' '}
                <strong className="font-semibold text-slate-900 dark:text-slate-100">Añadir a pantalla de inicio</strong>.
              </span>
            </li>
          </ol>
        )}

        <button
          type="button"
          onClick={onClose}
          className="mt-6 w-full min-h-[44px] rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-sm font-medium hover:bg-slate-800 dark:hover:bg-slate-200 transition-colors cursor-pointer"
        >
          Entendido
        </button>
      </div>
    </div>,
    document.body,
  );
};

interface PWAInstallButtonProps {
  onFallbackAction?: React.ReactNode;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({onFallbackAction}) => {
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return <>{onFallbackAction ?? null}</>;
  }

  const handleClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (accepted) return;
    }
    setShowGuide(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className="min-h-[40px] inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-emerald-700 active:scale-[0.98] transition duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-950"
      >
        <Download className="w-4 h-4" />
        <span>Instalar app</span>
      </button>
      <InstallGuideModal isOpen={showGuide} isIOS={isIOS} onClose={() => setShowGuide(false)} />
    </>
  );
};

export const PWAInstallEntryBanner: React.FC = () => {
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const [dismissed, setDismissed] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [justInstalled, setJustInstalled] = useState(false);

  if (isInstalled && !justInstalled) return null;
  if (dismissed) return null;

  if (justInstalled) {
    return (
      <div className="mb-5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/70 px-4 py-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 text-sm text-emerald-900 dark:text-emerald-200">
          <CheckCircle2 className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
          <span>Aplicación instalada correctamente en tu dispositivo.</span>
        </div>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Cerrar aviso"
          className="min-h-[40px] min-w-[40px] rounded-lg flex items-center justify-center text-emerald-700 dark:text-emerald-400 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    );
  }

  const handleInstallClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (accepted) {
        setJustInstalled(true);
        return;
      }
    }
    setShowGuide(true);
  };

  return (
    <>
      <div
        role="region"
        aria-label="Instalar aplicación web"
        className="mb-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-4 py-3.5 sm:px-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
      >
        <div className="flex items-start sm:items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/70 flex items-center justify-center text-emerald-700 dark:text-emerald-400 shrink-0">
            <Download className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Instala CambioVES como aplicación web
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
              Úsala desde tu pantalla de inicio en teléfono, iPad o computadora incluso sin internet.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
          <button
            type="button"
            onClick={handleInstallClick}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs sm:text-sm font-semibold hover:bg-emerald-700 active:scale-[0.98] transition duration-150 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isIOS ? 'Cómo instalar' : 'Instalar ahora'}
          </button>
          <button
            type="button"
            onClick={() => setDismissed(true)}
            aria-label="Ocultar aviso de instalación"
            className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      <InstallGuideModal isOpen={showGuide} isIOS={isIOS} onClose={() => setShowGuide(false)} />
    </>
  );
};
