import { useEffect, useState } from 'react';
import { Truck } from 'lucide-react';
import { LottieState } from './LottieState';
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
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden iron-bg text-white no-print">
      {phase === 'driving' ? (
        <div className="relative flex h-full w-full flex-col items-center justify-center">
          <div className="w-full overflow-hidden py-10">
            <div className="animate-truck-drive flex flex-col items-center justify-center">
              <div className="animate-truck-bounce flex flex-col items-center">
                <div className="flex items-end gap-0">
                  <div className="glass-card flex h-36 w-56 sm:h-44 sm:w-72 items-center justify-center rounded-t-3xl rounded-bl-xl px-3">
                    <span className="text-2xl sm:text-3xl font-bold tracking-[0.14em] text-white text-center">
                      FOUR EL-MASSIRA
                    </span>
                  </div>
                  <div className="flex h-24 w-24 sm:h-28 sm:w-28 items-center justify-center rounded-tr-3xl rounded-br-xl border border-white/30 bg-white/18 text-white shadow-xl backdrop-blur-md">
                    <Truck className="h-14 w-14 sm:h-16 sm:w-16" strokeWidth={1.6} />
                  </div>
                </div>
                <div className="flex w-80 sm:w-[25rem] justify-between px-8 -mt-4">
                  <div className="h-12 w-12 rounded-full border-4 border-white/70 bg-[#14171A]" />
                  <div className="h-12 w-12 rounded-full border-4 border-white/70 bg-[#14171A]" />
                </div>
              </div>
            </div>
          </div>
          <div className="h-px w-full bg-white/25" />
          <p className="mt-8 text-2xl sm:text-3xl font-semibold tracking-wide text-white/90">
            Validation de la commande…
          </p>
        </div>
      ) : (
        <div className="glass-card flex flex-col items-center rounded-[32px] px-8 py-9 text-center animate-card-pop mx-4">
          <LottieState kind="success" size={116} />
          <h2 className="mt-3 text-4xl sm:text-5xl font-bold tracking-tight text-white">
            Confirmé
          </h2>
          <p className="mt-3 text-xl font-mono tabular-nums text-sky-300 font-semibold">
            Facture N° {invoiceNumber}
          </p>
          <p className="mt-1 text-sm text-white/65">
            Date : {formatDateFR(dateISO)}
          </p>
          <button
            type="button"
            onClick={() => {
              playSound('tick');
              onContinue();
            }}
            className="mt-7 min-h-[54px] w-full max-w-xs rounded-2xl border border-white/30 bg-white/18 hover:bg-white/26 px-8 py-3.5 text-base font-semibold text-white"
          >
            Choisir le client
          </button>
        </div>
      )}
    </div>
  );
}
