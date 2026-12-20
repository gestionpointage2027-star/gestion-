import { useState } from 'react';
import {
  Bell,
  Boxes,
  ChevronRight,
  ClipboardCheck,
  HardHat,
  PenTool,
  TrendingUp,
  UserRound,
  X,
} from 'lucide-react';
import type { AppData, AppRoute } from '../types';
import { formatDateFR, formatMoneyDH } from '../utils/date';
import { playSound } from '../utils/sounds';

interface HomeViewProps {
  data: AppData;
  onNavigate: (route: AppRoute) => void;
}

const HOME_TILES: Array<{
  route: AppRoute;
  label: string;
  Icon: typeof Boxes;
  delay: number;
}> = [
  { route: 'stock', label: 'Stock', Icon: Boxes, delay: 40 },
  { route: 'ouvriers', label: 'Ouvriers', Icon: HardHat, delay: 95 },
  { route: 'clients', label: 'Clients', Icon: UserRound, delay: 150 },
  { route: 'stats', label: 'Stats', Icon: TrendingUp, delay: 205 },
  { route: 'modeles', label: 'Modeles', Icon: PenTool, delay: 260 },
  { route: 'commandes', label: 'Commandes', Icon: ClipboardCheck, delay: 315 },
];

export function HomeView({ data, onNavigate }: HomeViewProps) {
  const [showNotifs, setShowNotifs] = useState(false);

  const today = data.settings.activeDate;
  const zeroStock = data.stock.filter((s) => s.entree - s.sortie <= 0);
  const unpaidClients = data.clients.filter((c) => c.credit > 0);
  const unpointedWorkers = data.workers.filter((w) => !w.attendance[today]);
  const hasAlert = zeroStock.length > 0 || unpaidClients.length > 0 || unpointedWorkers.length > 0;

  const notifications = [
    {
      id: 'stock',
      title: zeroStock.length > 0 ? `${zeroStock.length} matériau(x) épuisé(s)` : 'Stock',
      detail: zeroStock.length > 0 ? zeroStock.map((z) => z.name).join(', ') : 'Aucune rupture enregistrée.',
      route: 'stock' as AppRoute,
    },
    {
      id: 'clients',
      title: unpaidClients.length > 0 ? `${unpaidClients.length} client(s) avec crédit` : 'Clients',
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
          : 'Pointage',
      detail:
        unpointedWorkers.length > 0
          ? `Date : ${formatDateFR(today)}`
          : `Ouvriers enregistrés : ${data.workers.length}`,
      route: 'pointage' as AppRoute,
    },
  ];

  return (
    <div className="iron-bg relative min-h-screen overflow-x-hidden pb-28 text-white">
      {/* Subtle diagonal brushed metallic curves matching the reference iron texture */}
      <svg
        aria-hidden="true"
        viewBox="0 0 430 932"
        preserveAspectRatio="xMidYMid slice"
        className="iron-arcs h-full w-full opacity-55"
      >
        <defs>
          <radialGradient id="ironGlowTop" cx="72%" cy="14%" r="55%">
            <stop offset="0%" stopColor="#94A3B8" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#1A1D21" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="ironGlowBot" cx="18%" cy="84%" r="48%">
            <stop offset="0%" stopColor="#93C5FD" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#1A1D21" stopOpacity="0" />
          </radialGradient>
        </defs>
        <path
          d="M 290 -30 C 170 210, 140 520, 440 690 L 440 -30 Z"
          fill="url(#ironGlowTop)"
        />
        <path
          d="M -40 520 C 140 560, 220 710, 175 960 L -40 960 Z"
          fill="url(#ironGlowBot)"
        />
        <path
          d="M 265 -20 C 155 210, 130 500, 430 675"
          fill="none"
          stroke="rgba(255,255,255,0.08)"
          strokeWidth="1.2"
        />
        <path
          d="M -30 535 C 125 570, 200 710, 160 950"
          fill="none"
          stroke="rgba(255,255,255,0.07)"
          strokeWidth="1.1"
        />
      </svg>

      <div className="relative z-10 mx-auto flex min-h-[calc(100vh-7rem)] max-w-md flex-col px-5 pt-7">
        {/* Top Bar — ONLY "FOUR EL-MASSIRA" + minimal glass notification bell */}
        <header className="flex items-center justify-between gap-3">
          <h1 className="text-[22px] sm:text-[25px] font-bold uppercase tracking-[0.11em] text-white leading-none truncate">
            FOUR EL-MASSIRA
          </h1>

          <button
            type="button"
            aria-label="Notifications"
            onClick={() => {
              playSound('tick');
              setShowNotifs(true);
            }}
            className="glass-circle relative flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-white"
          >
            <Bell className="h-[22px] w-[22px]" strokeWidth={1.7} />
            <span
              className={`absolute right-2.5 top-2.5 h-2 w-2 rounded-full ${
                hasAlert ? 'bg-sky-400 shadow-[0_0_8px_#38BDF8]' : 'bg-sky-400/80'
              }`}
            />
          </button>
        </header>

        {/* BIG 2×3 Glassmorphism Square Tiles — icon in glass circle + 1 word label only */}
        <main className="mt-7 grid flex-1 grid-cols-2 content-center gap-4 pb-2">
          {HOME_TILES.map(({ route, label, Icon, delay }) => (
            <button
              key={route}
              type="button"
              onClick={() => {
                playSound('tick');
                onNavigate(route);
              }}
              style={{ animationDelay: `${delay}ms` }}
              className="glass-tile glass-shine animate-card-pop group flex aspect-square flex-col items-center justify-center rounded-[28px] p-4 text-center"
            >
              <ChevronRight
                className="absolute right-4 top-4 h-4 w-4 text-white/55 transition-transform group-hover:translate-x-0.5"
                strokeWidth={1.9}
              />

              <div className="glass-circle flex h-[78px] w-[78px] sm:h-[88px] sm:w-[88px] items-center justify-center rounded-full text-white transition-transform duration-200 group-hover:scale-105">
                <Icon className="h-9 w-9 sm:h-10 sm:w-10 text-white" strokeWidth={1.5} />
              </div>

              <span className="mt-4 text-[17px] sm:text-[19px] font-medium tracking-wide text-white leading-none">
                {label}
              </span>
            </button>
          ))}
        </main>
      </div>

      {/* Frosted Glass Notifications Modal */}
      {showNotifs && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 p-4 backdrop-blur-sm no-print"
          onClick={() => setShowNotifs(false)}
        >
          <div
            className="glass-card animate-card-pop w-full max-w-md rounded-[30px] p-6 text-white"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold tracking-wide text-white">Notifications</h2>
              <button
                type="button"
                aria-label="Fermer"
                onClick={() => {
                  playSound('tick');
                  setShowNotifs(false);
                }}
                className="glass-circle flex h-9 w-9 items-center justify-center rounded-full text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4 divide-y divide-white/12">
              {notifications.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => {
                    playSound('tick');
                    setShowNotifs(false);
                    onNavigate(n.route);
                  }}
                  className="flex w-full items-center justify-between gap-3 py-4 text-left"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-white">{n.title}</div>
                    <div className="mt-0.5 text-xs text-white/65 truncate">{n.detail}</div>
                  </div>
                  <ChevronRight className="h-4 w-4 shrink-0 text-white/50" />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
