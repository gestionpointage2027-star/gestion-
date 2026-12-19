import { useState } from 'react';
import {
  Archive,
  Bell,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Download,
  Lock,
  Moon,
  Sun,
  User,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { AppData, AppRoute } from '../types';
import { HOME_IMAGES } from '../utils/assets';
import { addDaysISO, formatDateFR, formatMoneyDH, MAX_DATE_ISO, validateAppDate } from '../utils/date';
import { playSound } from '../utils/sounds';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface HomeViewProps {
  data: AppData;
  onNavigate: (route: AppRoute) => void;
  onLock: () => void;
  onToggleTheme: () => void;
  onToggleMute: () => void;
  onChangeActiveDate: (dateISO: string) => void;
}

const HOME_CARDS: Array<{
  route: AppRoute;
  title: string;
  image: string;
  fallbackBg: string;
}> = [
  { route: 'modeles', title: 'Modèles', image: HOME_IMAGES.modeles, fallbackBg: 'from-stone-700 to-stone-900' },
  { route: 'commandes', title: 'Commandes', image: HOME_IMAGES.commandes, fallbackBg: 'from-slate-700 to-slate-900' },
  { route: 'stock', title: 'Stock', image: HOME_IMAGES.stock, fallbackBg: 'from-zinc-700 to-zinc-900' },
  { route: 'ouvriers', title: 'Ouvriers', image: HOME_IMAGES.ouvriers, fallbackBg: 'from-amber-800 to-stone-900' },
  { route: 'clients', title: 'Clients', image: HOME_IMAGES.clients, fallbackBg: 'from-neutral-700 to-neutral-900' },
  { route: 'stats', title: 'Stats', image: HOME_IMAGES.stats, fallbackBg: 'from-slate-800 to-zinc-950' },
];

export function HomeView({
  data,
  onNavigate,
  onLock,
  onToggleTheme,
  onToggleMute,
  onChangeActiveDate,
}: HomeViewProps) {
  const [showNotifs, setShowNotifs] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const [dateError, setDateError] = useState<string | null>(null);
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();

  const today = data.settings.activeDate;

  // Real Daily Totals
  const soldToday = data.invoices
    .filter((inv) => inv.date === today)
    .reduce((sum, inv) => sum + inv.totalAmount, 0);

  const paidWorkersToday = data.workers.reduce((sum, w) => {
    const p = w.payments
      .filter((pay) => pay.date === today)
      .reduce((s, pay) => s + pay.amount, 0);
    return sum + p;
  }, 0);

  // Notifications (always shows 3 concise actionable workshop alerts)
  const zeroStock = data.stock.filter((s) => s.entree - s.sortie <= 0);
  const unpaidClients = data.clients.filter((c) => c.credit > 0);
  const unpointedWorkers = data.workers.filter((w) => !w.attendance[today]);

  const notifications = [
    {
      id: 'stock',
      title: zeroStock.length > 0 ? `${zeroStock.length} matériau(x) épuisé(s)` : 'Stock prêt à vérifier',
      detail: zeroStock.length > 0 ? zeroStock.map((z) => z.name).join(', ') : 'Aucune rupture de stock enregistrée.',
      route: 'stock' as AppRoute,
    },
    {
      id: 'clients',
      title: unpaidClients.length > 0 ? `${unpaidClients.length} client(s) avec crédit` : 'Crédits clients à jour',
      detail:
        unpaidClients.length > 0
          ? `Total dû : ${formatMoneyDH(unpaidClients.reduce((s, c) => s + c.credit, 0))}`
          : 'Aucun crédit en attente.',
      route: 'clients' as AppRoute,
    },
    {
      id: 'pointage',
      title:
        unpointedWorkers.length > 0
          ? `${unpointedWorkers.length} ouvrier(s) sans pointage`
          : 'Pointage du jour',
      detail:
        unpointedWorkers.length > 0
          ? `Pour le ${formatDateFR(today)}`
          : `Ouvriers enregistrés : ${data.workers.length}`,
      route: 'ouvriers' as AppRoute,
    },
  ];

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

  return (
    <div className="flex min-h-screen w-full bg-[#eef1f5] dark:bg-[#0f141c]">
      {/* Narrow LEFT Sidebar */}
      <aside className="sticky top-0 z-30 flex h-screen w-[68px] sm:w-[76px] shrink-0 flex-col items-center justify-between border-r border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#151c27] py-5">
        <div className="flex flex-col items-center gap-5">
          {/* Profile Photo */}
          <button
            type="button"
            onClick={() => {
              playSound('tick');
              setShowNotifs(false);
            }}
            aria-label="Profil FOUR EL-MASSIRA"
            className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800 ring-2 ring-amber-500/70"
          >
            {data.settings.profilePhoto ? (
              <img
                src={data.settings.profilePhoto}
                alt="Profil"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            ) : (
              <User className="h-6 w-6 text-slate-600 dark:text-slate-300" />
            )}
          </button>

          {/* Bell with red badge 3 */}
          <button
            type="button"
            onClick={() => {
              playSound('tick');
              setShowNotifs(true);
            }}
            aria-label="Notifications"
            className="relative flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 active:scale-95 transition"
          >
            <Bell className="h-6 w-6" />
            <span className="absolute -top-1 -right-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-red-600 px-1 text-[11px] font-bold text-white shadow">
              3
            </span>
          </button>

          {/* Theme toggle */}
          <button
            type="button"
            onClick={() => {
              playSound('tick');
              onToggleTheme();
            }}
            aria-label="Mode clair / sombre"
            className="flex h-11 w-11 items-center justify-center rounded-2xl text-slate-600 dark:text-amber-400 hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-95 transition"
          >
            {data.settings.theme === 'light' ? <Moon className="h-5 w-5" /> : <Sun className="h-5 w-5" />}
          </button>

          {/* Mute toggle */}
          <button
            type="button"
            onClick={() => {
              onToggleMute();
              if (data.settings.muted) {
                window.setTimeout(() => playSound('tick'), 30);
              }
            }}
            aria-label={data.settings.muted ? 'Activer le son' : 'Couper le son'}
            className={`flex h-11 w-11 items-center justify-center rounded-2xl hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-95 transition ${
              data.settings.muted ? 'text-red-500' : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            {data.settings.muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
          </button>
        </div>

        {/* Red Lock button at bottom */}
        <button
          type="button"
          onClick={() => {
            playSound('tick');
            onLock();
          }}
          aria-label="Verrouiller l'application"
          title="Verrouiller"
          className="flex h-12 w-12 items-center justify-center rounded-2xl bg-red-600 hover:bg-red-700 text-white shadow-md active:scale-95 transition"
        >
          <Lock className="h-6 w-6" />
        </button>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 min-w-0 px-4 sm:px-6 lg:px-8 py-5 pb-10">
        <div className="mx-auto max-w-4xl">
          {/* Top Header */}
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <h1 className="font-display text-4xl sm:text-5xl font-bold leading-none tracking-tight text-slate-900 dark:text-white">
                {data.settings.company.name || 'FOUR EL-MASSIRA'}
              </h1>
              <button
                type="button"
                onClick={() => {
                  playSound('tick');
                  setDateError(null);
                  setShowDatePicker((v) => !v);
                }}
                className="mt-1.5 inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-amber-700 dark:hover:text-amber-400"
              >
                <Calendar className="h-4 w-4" />
                <span className="font-mono tabular-nums">{formatDateFR(today)}</span>
              </button>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {!isInstalled && (isInstallable || isIOS) && (
                <button
                  type="button"
                  onClick={() => {
                    playSound('tick');
                    if (isInstallable) {
                      void install();
                    } else {
                      setShowIOSGuide(true);
                    }
                  }}
                  aria-label="Installer l'application"
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl bg-amber-600 hover:bg-amber-500 px-3 py-2 text-xs sm:text-sm font-semibold text-white active:scale-95 transition whitespace-nowrap"
                >
                  <Download className="h-4 w-4" />
                  <span className="hidden sm:inline">Installer</span>
                </button>
              )}

              {/* Small Archive icon on top right of home */}
              <button
                type="button"
                onClick={() => {
                  playSound('tick');
                  onNavigate('archive');
                }}
                aria-label="Ouvrir l'Archive"
                title="Archive"
                className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white dark:bg-[#1a2230] text-slate-800 dark:text-slate-100 shadow-sm hover:bg-slate-50 dark:hover:bg-slate-800 active:scale-95 transition"
              >
                <Archive className="h-6 w-6" />
              </button>
            </div>
          </div>

          {/* Inline Date Controller (go back as far as wanted, max 2027-12-31) */}
          {showDatePicker && (
            <div className="mt-4 rounded-2xl bg-white dark:bg-[#1a2230] p-4 shadow-sm border border-slate-200 dark:border-slate-800">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleDateChange(addDaysISO(today, -1))}
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-xl bg-slate-100 dark:bg-slate-800 px-3 py-2 text-sm font-semibold text-slate-800 dark:text-slate-100 active:scale-95"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Hier
                </button>
                <input
                  type="date"
                  max={MAX_DATE_ISO}
                  value={today}
                  onChange={(e) => handleDateChange(e.target.value)}
                  className="min-h-[44px] flex-1 min-w-[160px] rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 font-mono text-base text-slate-900 dark:text-white"
                />
                <button
                  type="button"
                  onClick={() => handleDateChange(addDaysISO(today, 1))}
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-xl bg-slate-100 dark:bg-slate-800 px-3 py-2 text-sm font-semibold text-slate-800 dark:text-slate-100 active:scale-95"
                >
                  Demain
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
              {dateError && (
                <p className="mt-2 text-sm font-semibold text-red-600 dark:text-red-400">{dateError}</p>
              )}
            </div>
          )}

          {/* Total du jour */}
          <section className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-2xl bg-white dark:bg-[#1a2230] px-5 py-4 shadow-sm">
              <div className="text-sm font-medium text-slate-500 dark:text-slate-400">
                Ventes du jour ({formatDateFR(today)})
              </div>
              <div className="mt-1 font-mono tabular-nums text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
                {formatMoneyDH(soldToday)}
              </div>
            </div>
            <div className="rounded-2xl bg-white dark:bg-[#1a2230] px-5 py-4 shadow-sm">
              <div className="text-sm font-medium text-slate-500 dark:text-slate-400">
                Payé aux ouvriers aujourd'hui
              </div>
              <div className="mt-1 font-mono tabular-nums text-2xl sm:text-3xl font-bold text-amber-700 dark:text-amber-400">
                {formatMoneyDH(paidWorkersToday)}
              </div>
            </div>
          </section>

          {/* 6 Big Vertical Stacked Cards */}
          <section className="mt-6 flex flex-col gap-4">
            {HOME_CARDS.map((card) => (
              <button
                key={card.route}
                type="button"
                onClick={() => {
                  playSound('tick');
                  onNavigate(card.route);
                }}
                className={`group relative h-36 sm:h-44 lg:h-48 w-full overflow-hidden rounded-3xl bg-gradient-to-br ${card.fallbackBg} text-left shadow-md active:scale-[0.985] transition-transform`}
              >
                <img
                  src={card.image}
                  alt={card.title}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-black/75 via-black/45 to-black/20" />
                <div className="absolute inset-0 flex items-center justify-between px-6 sm:px-8">
                  <span className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold tracking-wide text-white drop-shadow-md">
                    {card.title}
                  </span>
                  {card.route === 'commandes' && data.cart.length > 0 && (
                    <span className="font-mono text-lg sm:text-xl font-bold text-amber-300">
                      PANIER · {data.cart.reduce((s, c) => s + c.qty, 0)}
                    </span>
                  )}
                </div>
              </button>
            ))}
          </section>
        </div>
      </main>

      {/* Notifications Drawer */}
      {showNotifs && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-4 no-print"
          onClick={() => setShowNotifs(false)}
        >
          <div
            className="w-full max-w-md rounded-3xl bg-white dark:bg-[#1a2230] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
                Notifications
              </h2>
              <button
                type="button"
                onClick={() => {
                  playSound('tick');
                  setShowNotifs(false);
                }}
                aria-label="Fermer"
                className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4 divide-y divide-slate-200 dark:divide-slate-800">
              {notifications.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => {
                    playSound('tick');
                    setShowNotifs(false);
                    onNavigate(n.route);
                  }}
                  className="flex w-full flex-col items-start py-4 text-left hover:opacity-80 active:scale-[0.99]"
                >
                  <span className="text-base font-bold text-slate-900 dark:text-white">{n.title}</span>
                  <span className="mt-1 text-sm text-slate-500 dark:text-slate-400">{n.detail}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* iOS Install Guide */}
      {showIOSGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 no-print">
          <div className="w-full max-w-sm rounded-3xl bg-white dark:bg-[#1a2230] p-6 shadow-2xl">
            <h3 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
              Installer sur iPhone / iPad
            </h3>
            <p className="mt-3 text-base text-slate-700 dark:text-slate-300 leading-relaxed">
              1. Appuyez sur le bouton <strong>Partager</strong> dans Safari.
              <br />
              2. Choisissez <strong>Sur l’écran d’accueil</strong>.
            </p>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="mt-5 min-h-[48px] w-full rounded-2xl bg-slate-900 dark:bg-amber-600 text-base font-semibold text-white"
            >
              Fermer
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
