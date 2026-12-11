import React, {useMemo, useState} from 'react';
import {AlertTriangle, Bell, Lock, MessageSquare, Package, X} from 'lucide-react';
import {ProfileRole, SharedNote, StockMaterial, Worker} from '../../types';
import {buildSmartNotifications, SmartNotificationItem} from '../../utils/smartAlerts';
import {EmptyMonochromeArt} from './EmptyMonochromeArt';

interface SidebarBellAndLockProps {
  activeRole: ProfileRole;
  stock: StockMaterial[];
  workers: Worker[];
  notes: SharedNote[];
  onLock: () => void;
  onMarkAllNotesRead?: (role: ProfileRole) => void;
  onNavigateTarget?: (target: 'stock' | 'workers' | 'notes') => void;
  expanded?: boolean;
  compact?: boolean;
  horizontal?: boolean;
}

export const SidebarBellAndLock: React.FC<SidebarBellAndLockProps> = ({
  activeRole,
  stock,
  workers,
  notes,
  onLock,
  onMarkAllNotesRead,
  onNavigateTarget,
  expanded = false,
  compact = false,
  horizontal = false,
}) => {
  const [notifOpen, setNotifOpen] = useState(false);

  const notifications = useMemo(
    () => buildSmartNotifications({activeRole, stock, workers, notes}),
    [activeRole, stock, workers, notes],
  );

  const unreadNotesCount = useMemo(
    () => notes.filter((n) => !n.readBy.includes(activeRole)).length,
    [notes, activeRole],
  );

  const handleItemClick = (item: SmartNotificationItem) => {
    setNotifOpen(false);
    if (item.kind === 'stock') onNavigateTarget?.('stock');
    else if (item.kind === 'worker') onNavigateTarget?.('workers');
    else onNavigateTarget?.('notes');
  };

  return (
    <>
      {notifOpen && (
        <div
          onClick={() => setNotifOpen(false)}
          className="no-print fixed inset-0 z-[78]"
          aria-hidden="true"
        />
      )}

      <div
        dir="ltr"
        className={
          horizontal
            ? 'relative flex flex-row items-center gap-2.5'
            : 'relative flex flex-col gap-1.5 pt-2'
        }
      >
        {/* Bell Notification Button */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setNotifOpen((v) => !v)}
            aria-label="Notifications"
            title="Notifications"
            className={
              compact
                ? 'glass-btn style-pixel-icon relative flex h-10 w-10 items-center justify-center rounded-full text-slate-700 hover:text-red-600 transition-transform active:scale-95'
                : 'group flex h-11 w-full items-center gap-3 overflow-visible rounded-[20px] px-2.5 text-slate-700 hover:text-red-600 active:shadow-[inset_4px_4px_8px_#B8BCC4,inset_-4px_-4px_8px_#FFFFFF] transition-all duration-200'
            }
          >
            <span className="style-pixel-icon relative flex h-7 w-7 shrink-0 items-center justify-center">
              <Bell className="h-[19px] w-[19px]" />
              {notifications.length > 0 && (
                <span className="absolute -top-1.5 -right-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-600 px-1 text-[9px] font-extrabold text-white shadow tabular-nums">
                  {notifications.length}
                </span>
              )}
            </span>

            {!compact && (
              <span
                className={`whitespace-nowrap text-xs sm:text-sm font-extrabold transition-all duration-300 ${
                  expanded
                    ? 'opacity-100 translate-x-0'
                    : 'opacity-0 -translate-x-2 pointer-events-none'
                }`}
              >
                Notifications
              </span>
            )}
          </button>

          {notifOpen && (
            <div
              dir="ltr"
              onClick={(e) => e.stopPropagation()}
              className={`glass-panel fixed z-[90] w-72 sm:w-80 rounded-[20px] p-3 animate-fade-slide-up shadow-2xl ${
                horizontal ? 'left-3 bottom-16' : 'left-[72px] sm:left-[84px] bottom-4'
              }`}
            >
              <div className="flex items-center justify-between pb-2 mb-2">
                <span className="text-xs font-extrabold text-slate-800">
                  Notifications ({notifications.length})
                </span>
                <div className="flex items-center gap-2">
                  {unreadNotesCount > 0 && onMarkAllNotesRead && (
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
                    aria-label="Fermer"
                    className="neu-btn-round flex h-7 w-7 items-center justify-center rounded-full text-slate-600 hover:text-red-600"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="max-h-72 overflow-y-auto smooth-scroll space-y-2 p-1">
                {notifications.length === 0 ? (
                  <EmptyMonochromeArt label="Aucun" compact />
                ) : (
                  notifications.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleItemClick(item)}
                      className={`flex w-full items-start gap-2.5 rounded-[16px] p-2.5 text-left transition-all ${
                        item.kind === 'note' ? 'glass-card' : 'style-dithered-alert'
                      }`}
                    >
                      {item.kind === 'stock' ? (
                        <Package className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
                      ) : item.kind === 'worker' ? (
                        <AlertTriangle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
                      ) : (
                        <MessageSquare className="h-4 w-4 text-blue-700 shrink-0 mt-0.5" />
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold leading-snug text-slate-800" dir="auto">
                          {item.message}
                        </p>
                      </div>
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Logout Lock Button */}
        <button
          type="button"
          onClick={onLock}
          aria-label="Verrouiller"
          title="Verrouiller"
          className={
            compact
              ? 'glass-btn-red flex h-10 w-10 items-center justify-center rounded-full transition-transform active:scale-95'
              : 'glass-btn-red flex h-11 w-full items-center gap-3 overflow-hidden rounded-[20px] px-2.5 transition-all duration-200 active:scale-95'
          }
        >
          <span className="flex h-7 w-7 shrink-0 items-center justify-center">
            <Lock className="h-[18px] w-[18px]" />
          </span>

          {!compact && (
            <span
              className={`whitespace-nowrap text-xs sm:text-sm font-extrabold transition-all duration-300 ${
                expanded
                  ? 'opacity-100 translate-x-0'
                  : 'opacity-0 -translate-x-2 pointer-events-none'
              }`}
            >
              Déconnexion
            </span>
          )}
        </button>
      </div>
    </>
  );
};
