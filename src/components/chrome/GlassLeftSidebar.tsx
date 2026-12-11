import React, {useState} from 'react';
import {
  Box,
  ChevronRight,
  ClipboardList,
  Home,
  Scissors,
  Settings,
  Users,
  Wallet,
} from 'lucide-react';
import {ProfileRole, SharedNote, StockMaterial, Worker} from '../../types';
import {SidebarBellAndLock} from './SidebarBellAndLock';

export type SidebarNavKey =
  | 'home'
  | 'models'
  | 'orders'
  | 'cutting'
  | 'workers'
  | 'money'
  | 'settings';

interface GlassLeftSidebarProps {
  activeKey: SidebarNavKey;
  onSelect: (key: SidebarNavKey) => void;
  disabledKeys?: SidebarNavKey[];
  activeRole: ProfileRole;
  stock: StockMaterial[];
  workers: Worker[];
  notes: SharedNote[];
  onLock: () => void;
  onMarkAllNotesRead?: (role: ProfileRole) => void;
  onNavigateTarget?: (target: 'stock' | 'workers' | 'notes') => void;
}

const SIDEBAR_ITEMS: Array<{
  key: SidebarNavKey;
  labelAr: string;
  icon: React.ComponentType<{className?: string}>;
}> = [
  {key: 'home', labelAr: 'Accueil', icon: Home},
  {key: 'models', labelAr: 'Modèles', icon: Box},
  {key: 'orders', labelAr: 'Commandes', icon: ClipboardList},
  {key: 'cutting', labelAr: 'Découpe', icon: Scissors},
  {key: 'workers', labelAr: 'Ouvriers', icon: Users},
  {key: 'money', labelAr: 'Finances', icon: Wallet},
  {key: 'settings', labelAr: 'Paramètres', icon: Settings},
];

export const GlassLeftSidebar: React.FC<GlassLeftSidebarProps> = ({
  activeKey,
  onSelect,
  disabledKeys = [],
  activeRole,
  stock,
  workers,
  notes,
  onLock,
  onMarkAllNotesRead,
  onNavigateTarget,
}) => {
  const [expanded, setExpanded] = useState(false);

  return (
    <aside
      dir="ltr"
      onMouseEnter={() => setExpanded(true)}
      onMouseLeave={() => setExpanded(false)}
      className={`no-print glass-sidebar fixed left-2 sm:left-3 top-3 bottom-3 z-[65] flex flex-col justify-between py-2.5 px-1.5 transition-all duration-300 ease-out select-none ${
        expanded ? 'w-[186px]' : 'w-[54px] sm:w-[60px]'
      }`}
      aria-label="Menu"
    >
      <div className="flex flex-col gap-1.5 overflow-y-auto smooth-scroll">
        {/* Mobile / Touch Expand Toggle */}
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          aria-label="Menu"
          className="glass-btn mb-1 flex h-9 w-full shrink-0 items-center justify-center rounded-[20px] text-slate-700 hover:text-red-600 transition-colors sm:hidden"
        >
          <ChevronRight
            className={`h-4 w-4 transition-transform duration-300 ${
              expanded ? 'rotate-180' : ''
            }`}
          />
        </button>

        <nav className="flex flex-col gap-1.5">
          {SIDEBAR_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeKey === item.key;
            const isDisabled = disabledKeys.includes(item.key);

            return (
              <button
                key={item.key}
                type="button"
                disabled={isDisabled}
                onClick={() => {
                  if (isDisabled) return;
                  onSelect(item.key);
                  setExpanded(false);
                }}
                onTouchStart={() => {
                  if (!expanded) setExpanded(true);
                }}
                title={item.labelAr}
                className={`group flex h-11 w-full shrink-0 items-center gap-3 overflow-hidden rounded-[20px] px-2.5 transition-all duration-200 ${
                  isActive
                    ? 'neu-pressed text-red-600'
                    : isDisabled
                      ? 'text-slate-400 cursor-not-allowed opacity-50'
                      : 'text-slate-700 hover:text-red-600 active:shadow-[inset_4px_4px_8px_#B8BCC4,inset_-4px_-4px_8px_#FFFFFF]'
                }`}
              >
                <span className="style-pixel-icon flex h-7 w-7 shrink-0 items-center justify-center">
                  <Icon className="h-[19px] w-[19px]" />
                </span>

                <span
                  dir="ltr"
                  className={`whitespace-nowrap text-xs sm:text-sm font-extrabold transition-all duration-300 ${
                    expanded ? 'opacity-100 translate-x-0' : 'opacity-0 -translate-x-2 pointer-events-none'
                  }`}
                >
                  {item.labelAr}
                </span>
              </button>
            );
          })}
        </nav>
      </div>

      <SidebarBellAndLock
        activeRole={activeRole}
        stock={stock}
        workers={workers}
        notes={notes}
        onLock={onLock}
        onMarkAllNotesRead={onMarkAllNotesRead}
        onNavigateTarget={onNavigateTarget}
        expanded={expanded}
      />
    </aside>
  );
};
