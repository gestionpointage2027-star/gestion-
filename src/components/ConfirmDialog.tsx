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
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs no-print"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="confirm-title"
    >
      <div className="w-full max-w-sm rounded-3xl bg-white dark:bg-[#1a2230] p-6 shadow-2xl border border-slate-200 dark:border-slate-700">
        <div className="flex items-center gap-3 text-amber-600 dark:text-amber-400">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-amber-100 dark:bg-amber-900/40">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <h3 id="confirm-title" className="font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            {title}
          </h3>
        </div>
        <p className="mt-4 text-base text-slate-700 dark:text-slate-200 leading-relaxed">
          {message}
        </p>
        <div className="mt-6 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => {
              playSound('back');
              onCancel();
            }}
            className="min-h-[48px] rounded-2xl bg-slate-100 dark:bg-slate-800 px-4 py-3 text-base font-semibold text-slate-800 dark:text-slate-100 active:scale-95 transition-transform whitespace-nowrap"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={() => {
              playSound('delete');
              onConfirm();
            }}
            className="min-h-[48px] rounded-2xl bg-red-600 hover:bg-red-700 px-4 py-3 text-base font-semibold text-white active:scale-95 transition-transform whitespace-nowrap"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
