import { useEffect, useState } from 'react';
import { CheckCircle2, Truck } from 'lucide-react';
import { formatDateFR } from '../utils/date';
import { playSound } from '../utils/sounds';

interface TruckTransitionProps {
  open: boolean;
  invoiceNumber: number;
  dateISO: string;
  onContinue: () => void;
}

export function TruckTransition({ open, invoiceNumber, dateISO, onContinue }: TruckTransitionProps) {
  const [phase, setPhase] = useState<'driving' | 'confirmed'>('driving');

  useEffect(() => {
    if (!open) return;
    setPhase('driving');
    playSound('truck');
    const timer = window.setTimeout(() => {
      setPhase('confirmed');
      playSound('success');
    }, 1800);
    return () => window.clearTimeout(timer);
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-slate-900 text-white no-print">
      {phase === 'driving' ? (
        <div className="relative flex h-full w-full flex-col items-center justify-center">
          <div className="w-full overflow-hidden py-10">
            <div className="animate-truck-drive flex flex-col items-center justify-center">
              <div className="animate-truck-bounce flex flex-col items-center">
                <div className="flex items-end gap-0">
                  <div className="flex h-36 w-56 sm:h-44 sm:w-72 items-center justify-center rounded-t-3xl rounded-bl-xl bg-amber-500 shadow-2xl">
                    <span className="font-display text-4xl sm:text-5xl font-bold tracking-wide text-slate-950">
                      FOUR EL-MASSIRA
                    </span>
                  </div>
                  <div className="flex h-24 w-24 sm:h-28 sm:w-28 items-center justify-center rounded-tr-3xl rounded-br-xl bg-slate-100 text-slate-900 shadow-xl">
                    <Truck className="h-14 w-14 sm:h-16 sm:w-16" />
                  </div>
                </div>
                <div className="flex w-80 sm:w-[25rem] justify-between px-8 -mt-4">
                  <div className="h-12 w-12 rounded-full border-4 border-slate-300 bg-slate-950" />
                  <div className="h-12 w-12 rounded-full border-4 border-slate-300 bg-slate-950" />
                </div>
              </div>
            </div>
          </div>
          <div className="h-1.5 w-full bg-amber-500/40" />
          <p className="mt-8 font-display text-3xl sm:text-4xl font-bold tracking-wide text-white">
            Validation de la commande…
          </p>
        </div>
      ) : (
        <div className="flex flex-col items-center px-6 text-center">
          <div className="flex h-24 w-24 items-center justify-center rounded-full bg-emerald-500 text-white shadow-2xl">
            <CheckCircle2 className="h-14 w-14" />
          </div>
          <h2 className="mt-6 font-display text-5xl sm:text-6xl font-bold tracking-tight text-white">
            Confirmé
          </h2>
          <p className="mt-3 text-2xl font-mono tabular-nums text-amber-400 font-bold">
            Facture N° {invoiceNumber}
          </p>
          <p className="mt-1 text-lg text-slate-300">
            Date : {formatDateFR(dateISO)}
          </p>
          <button
            type="button"
            onClick={() => {
              playSound('tick');
              onContinue();
            }}
            className="mt-8 min-h-[56px] w-full max-w-xs rounded-2xl bg-amber-500 hover:bg-amber-400 px-8 py-4 text-xl font-bold text-slate-950 active:scale-95 transition"
          >
            Choisir le client
          </button>
        </div>
      )}
    </div>
  );
}
