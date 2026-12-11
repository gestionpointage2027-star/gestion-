import React from 'react';
import {ArrowUpLeft} from 'lucide-react';

export type DesktopTargetSection = 'stock' | 'models' | 'hisab' | 'workers' | 'compte';

export interface DesktopWindowItem {
  id: string;
  title: string;
  subtitleAr: string;
  photo: string;
  targetSection: DesktopTargetSection;
  style: React.CSSProperties;
}

interface FloatingTileWindowProps {
  win: DesktopWindowItem;
  onOpen: (target: DesktopTargetSection) => void;
}

export const FloatingTileWindow: React.FC<FloatingTileWindowProps> = ({win, onOpen}) => {
  return (
    <div
      onClick={() => onOpen(win.targetSection)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onOpen(win.targetSection);
        }
      }}
      className="glass-card group flex flex-col overflow-hidden rounded-[20px] transition-all duration-300 hover:scale-[1.02] active:scale-95 select-none cursor-pointer"
    >
      {/* Neumorphic Header */}
      <div className="flex h-10 shrink-0 items-center justify-between gap-2 px-3 text-slate-800">
        <span className="truncate text-xs font-extrabold tracking-tight" dir="ltr">
          {win.title}
        </span>
        <span className="glass-btn flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-red-600 transition-colors">
          <ArrowUpLeft className="h-3.5 w-3.5" />
        </span>
      </div>

      {/* Body with Photo */}
      <div className="relative h-36 sm:h-40 w-full overflow-hidden rounded-b-[20px] bg-slate-800">
        <img
          src={win.photo}
          alt={win.title}
          referrerPolicy="no-referrer"
          draggable={false}
          className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-900/30 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 px-3 py-2 text-right">
          <p className="truncate text-xs sm:text-sm font-extrabold text-white drop-shadow">
            {win.subtitleAr}
          </p>
        </div>
      </div>
    </div>
  );
};
