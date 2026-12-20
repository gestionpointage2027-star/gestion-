import { ArrowLeft } from 'lucide-react';
import { playSound } from '../utils/sounds';

interface SubPageHeaderProps {
  title: string;
  subtitle?: string;
  onBack: () => void;
  right?: React.ReactNode;
}

export function SubPageHeader({ title, subtitle, onBack, right }: SubPageHeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-white/12 bg-[#1A1D21]/82 backdrop-blur-xl text-[#F4F7FA] no-print">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3.5">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => {
              playSound('tick');
              onBack();
            }}
            aria-label="Retour"
            className="glass-circle flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-white"
          >
            <ArrowLeft className="h-5 w-5" strokeWidth={1.8} />
          </button>
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl font-semibold leading-none tracking-wide text-white truncate">
              {title}
            </h1>
            {subtitle && (
              <p className="mt-1 text-xs text-white/60 truncate">
                {subtitle}
              </p>
            )}
          </div>
        </div>
        {right && <div className="flex items-center gap-2 shrink-0">{right}</div>}
      </div>
    </header>
  );
}
