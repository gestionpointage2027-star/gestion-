import { useEffect } from 'react';
import { AlertTriangle } from 'lucide-react';
import { playSound } from '../utils/sounds';

interface ConfirmDialogProps {
  open: boolean;
  title?: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title = 'Êtes-vous sûr ?',
  message,
  confirmLabel = 'Oui, supprimer',
  cancelLabel = 'Non, annuler',
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  useEffect(() => {
    if (open) {
      playSound('warning');
    }
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/68 p-4 backdrop-blur-sm no-print"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="confirm-title"
    >
      <div className="glass-card w-full max-w-sm rounded-[28px] p-6 animate-card-pop text-white">
        <div className="flex items-center gap-3">
          <div className="glass-circle flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-amber-300">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <h3 id="confirm-title" className="text-xl font-semibold tracking-tight text-white">
            {title}
          </h3>
        </div>
        <p className="mt-4 text-sm sm:text-base text-white/80 leading-relaxed">
          {message}
        </p>
        <div className="mt-6 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => {
              playSound('back');
              onCancel();
            }}
            className="min-h-[48px] rounded-2xl border border-white/18 bg-white/10 hover:bg-white/16 px-4 py-3 text-sm font-semibold text-white whitespace-nowrap"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={() => {
              playSound('delete');
              onConfirm();
            }}
            className="min-h-[48px] rounded-2xl border border-red-400/40 bg-red-600/85 hover:bg-red-600 px-4 py-3 text-sm font-semibold text-white whitespace-nowrap"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
