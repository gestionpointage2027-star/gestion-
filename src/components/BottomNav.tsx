import { useState } from 'react';
import {
  BarChart3,
  Boxes,
  Calendar,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Clock,
  Download,
  FileText,
  HardHat,
  Home,
  LayoutGrid,
  Lock,
  Moon,
  PenTool,
  Plus,
  ShoppingCart,
  Sun,
  User,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { AppData, AppRoute } from '../types';
import { addDaysISO, formatDateFR, MAX_DATE_ISO, validateAppDate } from '../utils/date';
import { playSound } from '../utils/sounds';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { PhotoPicker } from './PhotoPicker';

interface BottomNavProps {
  activeRoute: AppRoute;
  data: AppData;
  onNavigate: (route: AppRoute) => void;
  onLock: () => void;
  onToggleTheme: () => void;
  onToggleMute: () => void;
  onUpdatePhoto: (url: string) => void;
  onChangeActiveDate: (dateISO: string) => void;
}

type SheetKind = null | 'menu' | 'add' | 'profile';

export function BottomNav({
  activeRoute,
  data,
  onNavigate,
  onLock,
  onToggleTheme,
  onToggleMute,
  onUpdatePhoto,
  onChangeActiveDate,
}: BottomNavProps) {
  const [sheet, setSheet] = useState<SheetKind>(null);
  const [dateError, setDateError] = useState<string | null>(null);
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();

  const today = data.settings.activeDate;

  const go = (route: AppRoute) => {
    playSound('tick');
    setSheet(null);
    onNavigate(route);
  };

  const handleDateChange = (nextISO: string) => {
    const err = validateAppDate(nextISO);
    if (err) {
      playSound('error');
      setDateError(err);
      return;
    }
    playSound('tick');
    setDateError(null);
    onChangeActiveDate(nextISO);
  };

  const isHomeActive = activeRoute === 'home' && !sheet;
  const isMenuActive = sheet === 'menu';
  const isProjetsActive = (activeRoute === 'archive' || activeRoute === 'commandes') && !sheet;
  const isProfileActive = sheet === 'profile';

  const MENU_ITEMS: Array<{ route: AppRoute; label: string; Icon: typeof Home }> = [
    { route: 'stock', label: 'Stock', Icon: Boxes },
    { route: 'ouvriers', label: 'Ouvriers', Icon: HardHat },
    { route: 'pointage', label: 'Pointage', Icon: Clock },
    { route: 'clients', label: 'Clients', Icon: User },
    { route: 'stats', label: 'Stats', Icon: BarChart3 },
    { route: 'modeles', label: 'Modeles', Icon: PenTool },
    { route: 'commandes', label: 'Commandes', Icon: ClipboardCheck },
    { route: 'archive', label: 'Factures', Icon: FileText },
  ];

  const ADD_ITEMS: Array<{ route: AppRoute; label: string; Icon: typeof Home }> = [
    { route: 'stock', label: 'Stock', Icon: Boxes },
    { route: 'ouvriers', label: 'Ouvriers', Icon: HardHat },
    { route: 'modeles', label: 'Modeles', Icon: PenTool },
    { route: 'clients', label: 'Clients', Icon: User },
    { route: 'commandes', label: 'PANIER', Icon: ShoppingCart },
  ];

  return (
    <>
      {/* Floating Glassmorphism Pill Bottom Bar */}
      <nav
        aria-label="Navigation principale"
        className="no-print fixed left-3 right-3 z-40 mx-auto max-w-md"
        style={{ bottom: 'max(14px, env(safe-area-inset-bottom, 0px))' }}
      >
        <div className="glass-pill flex h-[68px] items-center justify-between rounded-full px-2">
          {/* Accueil */}
          <button
            type="button"
            onClick={() => go('home')}
            className={`flex h-[54px] flex-1 flex-col items-center justify-center gap-0.5 rounded-full transition-all ${
              isHomeActive
                ? 'bg-white/14 border border-white/25 text-white shadow-[inset_0_1px_1px_rgba(255,255,255,0.32)]'
                : 'border border-transparent text-white/62 hover:text-white/90'
            }`}
          >
            <Home className="h-[19px] w-[19px]" strokeWidth={isHomeActive ? 2.2 : 1.75} />
            <span className="text-[11px] font-medium leading-none whitespace-nowrap">Accueil</span>
          </button>

          {/* Menu */}
          <button
            type="button"
            onClick={() => {
              playSound('tick');
              setSheet((prev) => (prev === 'menu' ? null : 'menu'));
            }}
            className={`flex h-[54px] flex-1 flex-col items-center justify-center gap-0.5 rounded-full transition-all ${
              isMenuActive
                ? 'bg-white/14 border border-white/25 text-white shadow-[inset_0_1px_1px_rgba(255,255,255,0.32)]'
                : 'border border-transparent text-white/62 hover:text-white/90'
            }`}
          >
            <LayoutGrid className="h-[19px] w-[19px]" strokeWidth={isMenuActive ? 2.2 : 1.75} />
            <span className="text-[11px] font-medium leading-none whitespace-nowrap">Menu</span>
          </button>

          {/* Center + Glass Circle */}
          <div className="flex shrink-0 items-center justify-center px-1.5">
            <button
              type="button"
              aria-label="Ajouter"
              onClick={() => {
                playSound('tick');
                setSheet((prev) => (prev === 'add' ? null : 'add'));
              }}
              className={`glass-circle flex h-[48px] w-[48px] items-center justify-center rounded-full text-white ${
                sheet === 'add' ? 'border-white/55 bg-white/20' : ''
              }`}
            >
              <Plus
                className={`h-6 w-6 transition-transform duration-200 ${
                  sheet === 'add' ? 'rotate-45' : ''
                }`}
                strokeWidth={1.8}
              />
            </button>
          </div>

          {/* Projets (Factures & Archive) */}
          <button
            type="button"
            onClick={() => go('archive')}
            className={`flex h-[54px] flex-1 flex-col items-center justify-center gap-0.5 rounded-full transition-all ${
              isProjetsActive
                ? 'bg-white/14 border border-white/25 text-white shadow-[inset_0_1px_1px_rgba(255,255,255,0.32)]'
                : 'border border-transparent text-white/62 hover:text-white/90'
            }`}
          >
            <FileText className="h-[19px] w-[19px]" strokeWidth={isProjetsActive ? 2.2 : 1.75} />
            <span className="text-[11px] font-medium leading-none whitespace-nowrap">Projets</span>
          </button>

          {/* Profil */}
          <button
            type="button"
            onClick={() => {
              playSound('tick');
              setDateError(null);
              setSheet((prev) => (prev === 'profile' ? null : 'profile'));
            }}
            className={`flex h-[54px] flex-1 flex-col items-center justify-center gap-0.5 rounded-full transition-all ${
              isProfileActive
                ? 'bg-white/14 border border-white/25 text-white shadow-[inset_0_1px_1px_rgba(255,255,255,0.32)]'
                : 'border border-transparent text-white/62 hover:text-white/90'
            }`}
          >
            <User className="h-[19px] w-[19px]" strokeWidth={isProfileActive ? 2.2 : 1.75} />
            <span className="text-[11px] font-medium leading-none whitespace-nowrap">Profil</span>
          </button>
        </div>
      </nav>

      {/* Menu Quick Navigation Sheet */}
      {sheet === 'menu' && (
        <div
          className="no-print fixed inset-0 z-50 flex items-end justify-center bg-black/55 p-4 pb-24 backdrop-blur-sm"
          onClick={() => setSheet(null)}
        >
          <div
            className="glass-card animate-card-pop w-full max-w-md rounded-[30px] p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold tracking-wide text-white">Menu</h2>
              <button
                type="button"
                aria-label="Fermer"
                onClick={() => {
                  playSound('tick');
                  setSheet(null);
                }}
                className="glass-circle flex h-9 w-9 items-center justify-center rounded-full text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {MENU_ITEMS.map(({ route, label, Icon }) => (
                <button
                  key={route}
                  type="button"
                  onClick={() => go(route)}
                  className={`flex min-h-[54px] items-center gap-3 rounded-2xl border px-3.5 text-left transition ${
                    activeRoute === route
                      ? 'bg-white/18 border-white/35 text-white'
                      : 'bg-white/6 border-white/12 text-white/90 hover:bg-white/12'
                  }`}
                >
                  <div className="glass-circle flex h-9 w-9 shrink-0 items-center justify-center rounded-full">
                    <Icon className="h-4 w-4 text-white" strokeWidth={1.7} />
                  </div>
                  <span className="text-sm font-medium truncate">{label}</span>
                </button>
              ))}
            </div>
            {!isInstalled && (isInstallable || isIOS) && (
              <button
                type="button"
                onClick={() => {
                  playSound('tick');
                  if (isInstallable) {
                    void install();
                    setSheet(null);
                  } else {
                    setShowIOSGuide(true);
                  }
                }}
                className="mt-3 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl border border-white/25 bg-white/12 text-sm font-semibold text-white"
              >
                <Download className="h-4 w-4" />
                <span>Installer l’application</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Center + Quick Open / Add Sheet */}
      {sheet === 'add' && (
        <div
          className="no-print fixed inset-0 z-50 flex items-end justify-center bg-black/55 p-4 pb-24 backdrop-blur-sm"
          onClick={() => setSheet(null)}
        >
          <div
            className="glass-card animate-card-pop w-full max-w-md rounded-[30px] p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold tracking-wide text-white">Nouveau</h2>
              <button
                type="button"
                aria-label="Fermer"
                onClick={() => {
                  playSound('tick');
                  setSheet(null);
                }}
                className="glass-circle flex h-9 w-9 items-center justify-center rounded-full text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-2.5">
              {ADD_ITEMS.map(({ route, label, Icon }) => (
                <button
                  key={route}
                  type="button"
                  onClick={() => go(route)}
                  className="flex min-h-[52px] w-full items-center justify-between rounded-2xl border border-white/14 bg-white/7 px-4 text-white hover:bg-white/14"
                >
                  <div className="flex items-center gap-3">
                    <div className="glass-circle flex h-9 w-9 items-center justify-center rounded-full">
                      <Icon className="h-4 w-4" strokeWidth={1.7} />
                    </div>
                    <span className="text-sm font-medium">{label}</span>
                  </div>
                  <Plus className="h-4 w-4 text-white/60" />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Profil & Settings Sheet */}
      {sheet === 'profile' && (
        <div
          className="no-print fixed inset-0 z-50 flex items-end justify-center bg-black/55 p-4 pb-24 backdrop-blur-sm"
          onClick={() => setSheet(null)}
        >
          <div
            className="glass-card animate-card-pop w-full max-w-md rounded-[30px] p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3 min-w-0">
                <div className="relative h-14 w-14 shrink-0">
                  <div className="glass-circle flex h-14 w-14 items-center justify-center overflow-hidden rounded-full">
                    {data.settings.profilePhoto ? (
                      <img
                        src={data.settings.profilePhoto}
                        alt="Profil"
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <User className="h-6 w-6 text-white/85" />
                    )}
                  </div>
                  <div className="absolute -right-1 -bottom-1">
                    <PhotoPicker
                      capture="user"
                      maxDim={280}
                      iconOnly
                      label="Changer la photo"
                      onPhotoSelected={onUpdatePhoto}
                      className="flex h-7 w-7 items-center justify-center rounded-full border border-white/35 bg-[#1A1D21] text-white shadow"
                    />
                  </div>
                </div>
                <div className="min-w-0">
                  <h2 className="text-base font-semibold tracking-wider text-white truncate">
                    {data.settings.company.name || 'FOUR EL-MASSIRA'}
                  </h2>
                  <p className="text-xs font-mono text-white/60">{formatDateFR(today)}</p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Fermer"
                onClick={() => {
                  playSound('tick');
                  setSheet(null);
                }}
                className="glass-circle flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Active Date Control */}
            <div className="rounded-2xl border border-white/14 bg-black/25 p-3">
              <div className="flex items-center gap-1.5 text-xs font-medium text-white/70 mb-2">
                <Calendar className="h-3.5 w-3.5" />
                <span>Date active</span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleDateChange(addDaysISO(today, -1))}
                  className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-white/15 bg-white/8 px-2.5 text-xs font-medium text-white"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  Hier
                </button>
                <input
                  type="date"
                  max={MAX_DATE_ISO}
                  value={today}
                  onChange={(e) => handleDateChange(e.target.value)}
                  className="glass-input min-h-[38px] flex-1 min-w-[130px] rounded-xl px-2.5 font-mono text-xs"
                />
                <button
                  type="button"
                  onClick={() => handleDateChange(addDaysISO(today, 1))}
                  className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-white/15 bg-white/8 px-2.5 text-xs font-medium text-white"
                >
                  Demain
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
              {dateError && <p className="mt-2 text-xs font-semibold text-red-400">{dateError}</p>}
            </div>

            {/* Theme & Sound Toggles */}
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  playSound('tick');
                  onToggleTheme();
                }}
                className="flex min-h-[46px] items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/8 text-xs font-medium text-white"
              >
                {data.settings.theme === 'dark' ? (
                  <>
                    <Sun className="h-4 w-4" />
                    <span>Acier clair</span>
                  </>
                ) : (
                  <>
                    <Moon className="h-4 w-4" />
                    <span>Fer sombre</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  onToggleMute();
                  if (data.settings.muted) {
                    window.setTimeout(() => playSound('tick'), 30);
                  }
                }}
                className={`flex min-h-[46px] items-center justify-center gap-2 rounded-2xl border text-xs font-medium ${
                  data.settings.muted
                    ? 'border-red-400/40 bg-red-500/15 text-red-300'
                    : 'border-white/15 bg-white/8 text-white'
                }`}
              >
                {data.settings.muted ? (
                  <>
                    <VolumeX className="h-4 w-4" />
                    <span>Sons coupés</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="h-4 w-4" />
                    <span>Sons actifs</span>
                  </>
                )}
              </button>
            </div>

            {/* Lock App Button */}
            <button
              type="button"
              onClick={() => {
                playSound('tick');
                setSheet(null);
                onLock();
              }}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl border border-red-400/35 bg-red-600/80 hover:bg-red-600 text-sm font-semibold text-white"
            >
              <Lock className="h-4 w-4" />
              <span>Verrouiller (0000)</span>
            </button>
          </div>
        </div>
      )}

      {/* iOS Install Guide */}
      {showIOSGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm no-print">
          <div className="glass-card w-full max-w-sm rounded-3xl p-6 text-white">
            <h3 className="text-xl font-semibold">Installer sur iPhone / iPad</h3>
            <p className="mt-3 text-sm text-white/80 leading-relaxed">
              1. Appuyez sur <strong>Partager</strong> dans Safari.
              <br />
              2. Choisissez <strong>Sur l’écran d’accueil</strong>.
            </p>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="mt-5 min-h-[46px] w-full rounded-2xl border border-white/25 bg-white/16 text-sm font-semibold text-white"
            >
              Fermer
            </button>
          </div>
        </div>
      )}
    </>
  );
}
