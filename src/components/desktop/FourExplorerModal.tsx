import React from 'react';
import {
  Box,
  Calculator,
  FolderSearch,
  Minus,
  Package,
  Settings,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import {DesktopTargetSection} from './FloatingTileWindow';

interface FourExplorerModalProps {
  isDeveloper: boolean;
  onOpenSection: (section: DesktopTargetSection) => void;
  onOpenSettings: () => void;
  onClose: () => void;
}

export const FourExplorerModal: React.FC<FourExplorerModalProps> = ({
  isDeveloper,
  onOpenSection,
  onOpenSettings,
  onClose,
}) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#E0E5EC]/75 backdrop-blur-sm p-3">
      <div className="glass-panel flex w-[320px] sm:w-[430px] flex-col overflow-hidden rounded-[20px] text-slate-800 animate-fade-slide-up">
        <div className="flex h-12 items-center justify-between px-4">
          <div className="flex items-center gap-2">
            <FolderSearch className="h-4.5 w-4.5 text-red-600" />
            <span className="text-xs sm:text-sm font-extrabold text-slate-800">Four Explorer</span>
          </div>
          <div className="flex items-center gap-2" dir="ltr">
            <button
              type="button"
              onClick={onClose}
              className="glass-btn flex h-7 w-7 items-center justify-center rounded-full"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="glass-btn flex h-7 w-7 items-center justify-center rounded-full hover:text-red-600"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div className="p-4 pt-2">
          <div className="grid grid-cols-2 gap-3.5">
            {isDeveloper && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenSection('workers');
                  }}
                  className="glass-card glass-btn flex flex-col items-center gap-1.5 rounded-[20px] p-4 transition-all"
                >
                  <Users className="h-7 w-7 text-red-600" />
                  <span className="text-xs font-extrabold text-slate-800">العمال · WORKERS</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenSection('compte');
                  }}
                  className="glass-card glass-btn flex flex-col items-center gap-1.5 rounded-[20px] p-4 transition-all"
                >
                  <Wallet className="h-7 w-7 text-blue-700" />
                  <span className="text-xs font-extrabold text-slate-800">الحساب · COMPTE</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenSection('stock');
                  }}
                  className="glass-card glass-btn flex flex-col items-center gap-1.5 rounded-[20px] p-4 transition-all"
                >
                  <Package className="h-7 w-7 text-emerald-700" />
                  <span className="text-xs font-extrabold text-slate-800">STOCK · السطوك</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenSection('models');
                  }}
                  className="glass-card glass-btn flex flex-col items-center gap-1.5 rounded-[20px] p-4 transition-all"
                >
                  <Box className="h-7 w-7 text-red-600" />
                  <span className="text-xs font-extrabold text-slate-800">MODELES · الموديلات</span>
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenSection('hisab');
              }}
              className="glass-card glass-btn flex flex-col items-center gap-1.5 rounded-[20px] p-4 transition-all"
            >
              <Calculator className="h-7 w-7 text-blue-700" />
              <span className="text-xs font-extrabold text-slate-800">HISAB / الحاسبة</span>
            </button>

            {isDeveloper && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenSettings();
                }}
                className="glass-card glass-btn flex flex-col items-center gap-1.5 rounded-[20px] p-4 transition-all"
              >
                <Settings className="h-7 w-7 text-red-600" />
                <span className="text-xs font-extrabold text-slate-800">Settings · الإعدادات</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
