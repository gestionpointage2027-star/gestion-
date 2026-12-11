import React, {useState} from 'react';
import {Download, Share, WifiOff, X} from 'lucide-react';
import {useOnlineStatus} from '../hooks/useOnlineStatus';
import {usePWAInstall} from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC<{compact?: boolean}> = ({compact = false}) => {
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        title="Installer"
        className="glass-btn-red flex items-center gap-2 rounded-[20px] px-3.5 py-2 text-xs font-extrabold active:scale-95 transition-all duration-200 whitespace-nowrap shrink-0 min-h-[40px]"
      >
        <Download className="w-4 h-4 shrink-0" />
        {!compact && <span>Installer</span>}
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          title="Installer"
          className="glass-btn flex items-center gap-2 rounded-[20px] px-3 py-2 text-xs font-semibold text-slate-800 active:scale-95 transition-all duration-200 whitespace-nowrap shrink-0 min-h-[40px]"
        >
          <Share className="w-4 h-4 shrink-0 text-amber-700" />
          {!compact && <span>Installer</span>}
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#E0E5EC]/75 backdrop-blur-sm p-4">
            <div className="glass-panel w-full max-w-sm rounded-[20px] p-6 text-slate-800 animate-fade-slide-up">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-slate-800">Installer</h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="glass-btn rounded-full p-2 text-slate-600"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-slate-600">
                1. <strong>Partager</strong>
                <br />
                2. <strong>Écran d&apos;accueil</strong>
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="glass-btn-red mt-5 w-full rounded-[20px] py-2.5 text-sm font-extrabold transition"
              >
                Fermer
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="glass-card no-print fixed top-3 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 rounded-[20px] px-3.5 py-2 text-xs font-bold text-amber-700">
      <WifiOff className="w-3.5 h-3.5 text-amber-700 shrink-0" />
      <span>Hors-ligne</span>
    </div>
  );
};
