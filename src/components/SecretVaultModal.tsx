import React, {useState} from 'react';
import {AlertTriangle, Check, CheckCircle2, Pencil, Power, ShieldAlert, X} from 'lucide-react';

interface SecretVaultModalProps {
  vaultName: string;
  accountsStopped: boolean;
  onToggleStop: () => void;
  onRenameVault: (name: string) => void;
  onClose: () => void;
}

export const SecretVaultModal: React.FC<SecretVaultModalProps> = ({
  vaultName,
  accountsStopped,
  onToggleStop,
  onRenameVault,
  onClose,
}) => {
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(vaultName);

  const commitRename = (e: React.FormEvent) => {
    e.preventDefault();
    if (nameDraft.trim()) {
      onRenameVault(nameDraft.trim());
    }
    setEditingName(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#E0E5EC]/80 backdrop-blur-sm p-4 animate-fade-slide-up">
      <div className="glass-panel relative w-full max-w-md rounded-[20px] p-6 sm:p-8 text-slate-800">
        <div className="flex items-center justify-between pb-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="neu-inset flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-red-600">
              <ShieldAlert className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              {editingName ? (
                <form onSubmit={commitRename} className="flex items-center gap-1.5">
                  <input
                    type="text"
                    autoFocus
                    value={nameDraft}
                    onChange={(e) => setNameDraft(e.target.value)}
                    dir="auto"
                    className="glass-input w-36 rounded-[20px] px-3 py-1 text-sm font-bold text-slate-800 outline-none"
                  />
                  <button
                    type="submit"
                    className="glass-btn flex h-8 w-8 items-center justify-center rounded-full text-emerald-700"
                  >
                    <Check className="h-4 w-4" />
                  </button>
                </form>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setNameDraft(vaultName);
                    setEditingName(true);
                  }}
                  className="inline-flex items-center gap-1.5 text-lg font-extrabold text-slate-800 hover:text-red-600"
                  dir="auto"
                >
                  <span className="truncate">{vaultName}</span>
                  <Pencil className="h-3.5 w-3.5 text-slate-500" />
                </button>
              )}
              <p className="text-xs text-slate-500">Contrôle</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="glass-btn flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-slate-700 hover:text-red-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 text-center">
          {accountsStopped ? (
            <div className="neu-inset inline-flex items-center gap-2 rounded-[20px] px-4 py-1.5 text-sm font-bold text-red-600">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>Arrêté</span>
            </div>
          ) : (
            <div className="neu-inset inline-flex items-center gap-2 rounded-[20px] px-4 py-1.5 text-sm font-bold text-emerald-700">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>Actif</span>
            </div>
          )}
        </div>

        {/* BIG NEUMORPHIC POWER BUTTON */}
        <div className="my-8 flex flex-col items-center justify-center">
          <div className="relative flex h-52 w-52 items-center justify-center rounded-full bg-[#E0E5EC] p-4 shadow-[inset_6px_6px_12px_#B8BCC4,inset_-6px_-6px_12px_#FFFFFF]">
            <button
              type="button"
              onClick={onToggleStop}
              className={`group relative flex h-40 w-40 flex-col items-center justify-center rounded-full bg-[#E0E5EC] transition-all duration-200 ease-out active:scale-95 ${
                accountsStopped
                  ? 'shadow-[inset_4px_4px_8px_#B8BCC4,inset_-4px_-4px_8px_#FFFFFF] text-red-600'
                  : 'shadow-[8px_8px_16px_#B8BCC4,-8px_-8px_16px_#FFFFFF] hover:scale-[1.03] text-red-600 active:shadow-[inset_4px_4px_8px_#B8BCC4,inset_-4px_-4px_8px_#FFFFFF]'
              }`}
            >
              <Power className="h-11 w-11 text-red-600 transition-transform duration-200 group-hover:scale-110" />
              <span className="mt-2 text-sm font-extrabold text-red-600">
                {accountsStopped ? 'Activer' : 'Arrêter'}
              </span>
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="glass-btn mt-4 w-full rounded-[20px] py-3 text-sm font-bold text-slate-800 min-h-[44px]"
        >
          Retour
        </button>
      </div>
    </div>
  );
};
