import React from 'react';
import {
  Box,
  Calculator,
  ClipboardList,
  Home,
  Package,
  Settings,
  Users,
} from 'lucide-react';
import {ProfileConfig, ProfileRole, SharedNote, StockMaterial, Worker} from '../../types';
import {SidebarBellAndLock} from './SidebarBellAndLock';

export type MiniBarNavKey = 'home' | 'models' | 'orders' | 'stock' | 'workers' | 'calc';

interface ManagerMiniGlassBarProps {
  activeProfile: ProfileConfig;
  activeRole: ProfileRole;
  activeNav?: MiniBarNavKey;
  navItems?: Array<{key: MiniBarNavKey; label: string}>;
  onSelectNav?: (key: MiniBarNavKey) => void;
  minimalOnly?: boolean;
  floating?: boolean;
  stock: StockMaterial[];
  workers: Worker[];
  notes: SharedNote[];
  onOpenProfile: () => void;
  onLock: () => void;
  onMarkAllNotesRead?: (role: ProfileRole) => void;
  onNavigateTarget?: (target: 'stock' | 'workers' | 'notes') => void;
}

const ICONS: Record<MiniBarNavKey, React.ComponentType<{className?: string}>> = {
  home: Home,
  models: Box,
  orders: ClipboardList,
  stock: Package,
  workers: Users,
  calc: Calculator,
};

export const ManagerMiniGlassBar: React.FC<ManagerMiniGlassBarProps> = ({
  activeProfile,
  activeRole,
  activeNav = 'home',
  navItems = [
    {key: 'home', label: 'Accueil'},
    {key: 'models', label: 'Modèles'},
    {key: 'workers', label: 'Ouvriers'},
    {key: 'calc', label: 'Calculatrice'},
  ],
  onSelectNav,
  minimalOnly = false,
  floating = false,
  stock,
  workers,
  notes,
  onOpenProfile,
  onLock,
  onMarkAllNotesRead,
  onNavigateTarget,
}) => {
  const profileButton = (
    <button
      type="button"
      onClick={onOpenProfile}
      title={activeProfile.name}
      aria-label="Profil"
      className="relative flex h-10 w-10 items-center justify-center rounded-full bg-[#E0E5EC] p-0.5 shadow-[6px_6px_12px_#B8BCC4,-6px_-6px_12px_#FFFFFF] overflow-hidden transition-transform duration-200 hover:scale-105 active:scale-95"
    >
      <img
        src={activeProfile.photo}
        alt={activeProfile.name}
        referrerPolicy="no-referrer"
        className="h-full w-full rounded-full object-cover"
      />
    </button>
  );

  if (floating) {
    return (
      <div
        dir="ltr"
        className="no-print fixed bottom-3 left-3 z-[65] flex flex-row items-center gap-2.5 select-none"
      >
        {profileButton}
        <SidebarBellAndLock
          activeRole={activeRole}
          stock={stock}
          workers={workers}
          notes={notes}
          onLock={onLock}
          onMarkAllNotesRead={onMarkAllNotesRead}
          onNavigateTarget={onNavigateTarget}
          compact
          horizontal
        />
      </div>
    );
  }

  return (
    <aside
      dir="ltr"
      aria-label="Menu"
      className="no-print glass-sidebar fixed left-2 sm:left-3 top-3 bottom-3 z-[65] flex flex-col items-center justify-between py-2.5 px-1.5 w-[54px] sm:w-[60px] select-none"
    >
      <div className="flex flex-col items-center gap-2">
        {/* Profil */}
        {profileButton}

        {/* Page Nav */}
        {!minimalOnly && (
          <nav className="flex flex-col items-center gap-1.5 pt-1">
            {navItems.map((item) => {
              const Icon = ICONS[item.key];
              const isActive = activeNav === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => onSelectNav?.(item.key)}
                  title={item.label}
                  aria-label={item.label}
                  className={`style-pixel-icon flex h-10 w-10 items-center justify-center rounded-[16px] transition-all ${
                    isActive
                      ? 'neu-pressed text-red-600'
                      : 'text-slate-700 hover:text-red-600'
                  }`}
                >
                  <Icon className="h-[18px] w-[18px]" />
                </button>
              );
            })}

            <button
              type="button"
              onClick={onOpenProfile}
              title="Paramètres"
              aria-label="Paramètres"
              className="style-pixel-icon flex h-10 w-10 items-center justify-center rounded-[16px] text-slate-700 hover:text-red-600 transition-all"
            >
              <Settings className="h-[18px] w-[18px]" />
            </button>
          </nav>
        )}
      </div>

      {/* Bottom: Bell + Lock */}
      <SidebarBellAndLock
        activeRole={activeRole}
        stock={stock}
        workers={workers}
        notes={notes}
        onLock={onLock}
        onMarkAllNotesRead={onMarkAllNotesRead}
        onNavigateTarget={onNavigateTarget}
        compact
      />
    </aside>
  );
};
