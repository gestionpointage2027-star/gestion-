import React, {useMemo, useState} from 'react';
import {
  AlertTriangle,
  Bell,
  Crown,
  Flame,
  Lock,
  MessageSquare,
  Search,
  X,
} from 'lucide-react';
import {OvenModel, ProfileConfig, ProfileRole, SharedNote, StockMaterial, Worker} from '../../types';
import {isResidencyExpiringSoon} from '../../utils/residency';
import {EmptyMonochromeArt} from './EmptyMonochromeArt';

export interface SearchHit {
  id: string;
  title: string;
  subtitle: string;
  kind: 'model' | 'worker' | 'stock';
}

interface GlassTopNavbarProps {
  activeRole: ProfileRole;
  activeProfile: ProfileConfig;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  models: OvenModel[];
  workers: Worker[];
  stock: StockMaterial[];
  notes: SharedNote[];
  onSelectSearchHit?: (hit: SearchHit) => void;
  onMarkAllNotesRead?: (role: ProfileRole) => void;
  onOpenNotificationsTarget?: (target: 'workers' | 'notes') => void;
  onLock: () => void;
}

export const GlassTopNavbar: React.FC<GlassTopNavbarProps> = ({
  activeRole,
  activeProfile,
  searchQuery,
  onSearchChange,
  models,
  workers,
  stock,
  notes,
  onSelectSearchHit,
  onMarkAllNotesRead,
  onOpenNotificationsTarget,
  onLock,
}) => {
  const [notifOpen, setNotifOpen] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);

  const expiringWorkers = useMemo(
    () => workers.filter((w) => !w.archived && isResidencyExpiringSoon(w.residencyExpiry)),
    [workers],
  );

  const unreadNotes = useMemo(
    () => notes.filter((n) => !n.readBy.includes(activeRole)),
    [notes, activeRole],
  );

  const totalAlerts = expiringWorkers.length + unreadNotes.length;

  const searchHits = useMemo<SearchHit[]>(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];

    const hits: SearchHit[] = [];
    models.forEach((m) => {
      if (m.name.toLowerCase().includes(q) || m.description.toLowerCase().includes(q)) {
        hits.push({
          id: m.id,
          title: m.name,
          subtitle: `Modèles · ${m.dimensions.width}×${m.dimensions.depth} cm`,
          kind: 'model',
        });
      }
    });
    workers
      .filter((w) => !w.archived)
      .forEach((w) => {
        if (w.name.toLowerCase().includes(q) || w.machineName.toLowerCase().includes(q)) {
          hits.push({
            id: w.id,
            title: w.name,
            subtitle: `Ouvriers · ${w.machineName}`,
            kind: 'worker',
          });
        }
      });
    stock.forEach((s) => {
      if (s.name.toLowerCase().includes(q) || s.line1.toLowerCase().includes(q)) {
        hits.push({
          id: s.id,
          title: s.name,
          subtitle: `Stock · ${s.quantity}`,
          kind: 'stock',
        });
      }
    });
    return hits.slice(0, 8);
  }, [searchQuery, models, workers, stock]);

  return (
    <header
      dir="ltr"
      className="no-print sticky top-2.5 z-40 mx-auto w-full max-w-6xl px-2 sm:px-4"
    >
      <div className="glass-navbar style-thermal-header relative flex flex-wrap sm:flex-nowrap items-center justify-between gap-2.5 rounded-[20px] px-3 sm:px-4 py-2 text-slate-800">
        {/* LEFT: SYSTEM FOUR Logo */}
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="style-pixel-icon flex h-9 w-9 items-center justify-center text-red-600">
            <Flame className="h-5 w-5" />
          </div>
          <div className="leading-tight">
            <span className="style-thermal-title block text-sm sm:text-base font-black tracking-wider">
              SYSTEM FOUR
            </span>
            <span className="hidden md:block text-[10px] font-semibold tracking-widest text-slate-500 uppercase">
              Workshop Core 150
            </span>
          </div>
        </div>

        {/* MIDDLE: Search Bar */}
        <div className="relative order-3 sm:order-2 w-full sm:w-auto sm:flex-1 sm:max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            type="search"
            dir="auto"
            value={searchQuery}
            onFocus={() => setSearchFocused(true)}
            onBlur={() => window.setTimeout(() => setSearchFocused(false), 180)}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Rechercher..."
            className="glass-input w-full rounded-[20px] py-2 pl-9 pr-8 text-xs sm:text-sm font-semibold text-slate-800 placeholder-slate-500 outline-none transition-all"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Effacer"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-red-600"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}

          {/* Quick Search Results Popover */}
          {searchFocused && searchHits.length > 0 && (
            <div
              dir="ltr"
              className="glass-panel absolute inset-x-0 top-full mt-2 z-50 rounded-[20px] p-1.5"
            >
              {searchHits.map((hit) => (
                <button
                  key={`${hit.kind}-${hit.id}`}
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    onSelectSearchHit?.(hit);
                    setSearchFocused(false);
                  }}
                  className="flex w-full items-center justify-between gap-2 rounded-[14px] px-3 py-2 text-left hover:shadow-[inset_4px_4px_8px_#B8BCC4,inset_-4px_-4px_8px_#FFFFFF] transition-all"
                >
                  <span className="truncate text-xs font-extrabold text-slate-800">{hit.title}</span>
                  <span className="shrink-0 text-[11px] font-semibold text-red-600">
                    {hit.subtitle}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* RIGHT: Notification Bell + User Profile "Premium Account" + Lock */}
        <div className="relative order-2 sm:order-3 flex items-center gap-2 shrink-0">
          {/* Notification Bell */}
          <button
            type="button"
            onClick={() => setNotifOpen((v) => !v)}
            aria-label="Notifications"
            className="glass-btn relative flex h-10 w-10 items-center justify-center rounded-[20px] text-slate-700"
          >
            <Bell className="h-4.5 w-4.5" />
            {totalAlerts > 0 && (
              <span className="absolute -top-1 -right-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-extrabold text-white shadow tabular-nums">
                {totalAlerts}
              </span>
            )}
          </button>

          {/* User Profile "Premium Account" */}
          <div className="neu-inset flex items-center gap-2 rounded-[20px] py-1 pl-1.5 pr-2">
            <img
              src={activeProfile.photo}
              alt={activeProfile.name}
              referrerPolicy="no-referrer"
              className="h-8 w-8 rounded-full object-cover shadow-[2px_2px_6px_#B8BCC4,-2px_-2px_6px_#FFFFFF]"
            />
            <div dir="ltr" className="hidden xs:block text-left leading-tight">
              <p className="text-xs font-extrabold text-slate-800 truncate max-w-[90px]">
                {activeProfile.name}
              </p>
              <p className="style-iridescent-3d inline-flex items-center gap-1 rounded-[20px] px-1.5 py-0.5 text-[10px] font-black mt-0.5" dir="ltr">
                <Crown className="h-2.5 w-2.5 shrink-0" />
                <span>Premium Account</span>
              </p>
            </div>
            <button
              type="button"
              onClick={onLock}
              title="Verrouiller"
              className="glass-btn-red flex h-8 w-8 items-center justify-center rounded-full"
            >
              <Lock className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Notifications Dropdown */}
          {notifOpen && (
            <div
              dir="ltr"
              className="glass-panel absolute right-0 top-full mt-2.5 z-50 w-72 sm:w-80 rounded-[20px] p-3 animate-fade-slide-up"
            >
              <div className="flex items-center justify-between pb-2 mb-2">
                <span className="text-xs font-extrabold text-slate-800">
                  Notifications ({totalAlerts})
                </span>
                <div className="flex items-center gap-2">
                  {unreadNotes.length > 0 && onMarkAllNotesRead && (
                    <button
                      type="button"
                      onClick={() => onMarkAllNotesRead(activeRole)}
                      className="text-[11px] font-bold text-red-600 hover:text-red-700"
                    >
                      Lire
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setNotifOpen(false)}
                    className="glass-btn rounded-full p-1 text-slate-600"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="max-h-60 overflow-y-auto smooth-scroll space-y-2 p-1">
                {expiringWorkers.map((w) => (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => {
                      setNotifOpen(false);
                      onOpenNotificationsTarget?.('workers');
                    }}
                    className="style-dithered-alert flex w-full items-start gap-2 rounded-[20px] p-2.5 text-left transition-all"
                  >
                    <AlertTriangle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-slate-800">
                        {w.name}
                      </p>
                      <p className="text-[11px] text-red-600 tabular-nums">{w.residencyExpiry}</p>
                    </div>
                  </button>
                ))}

                {unreadNotes.map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => {
                      setNotifOpen(false);
                      onOpenNotificationsTarget?.('notes');
                    }}
                    className="glass-card flex w-full items-start gap-2 rounded-[20px] p-2.5 text-left transition-all"
                  >
                    <MessageSquare className="h-4 w-4 text-blue-700 shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-slate-800">{n.authorName}</p>
                      <p className="text-[11px] text-slate-600 line-clamp-2">{n.content}</p>
                    </div>
                  </button>
                ))}

                {totalAlerts === 0 && (
                  <EmptyMonochromeArt label="Aucun" compact />
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
