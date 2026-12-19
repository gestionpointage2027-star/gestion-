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
    <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 bg-[#eef1f5]/95 dark:bg-[#0f141c]/95 px-4 py-3 backdrop-blur-md no-print">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={() => {
            playSound('tick');
            onBack();
          }}
          aria-label="Retour"
          className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-2xl bg-white dark:bg-[#1a2230] text-slate-900 dark:text-white shadow-xs active:scale-95 transition"
        >
          <ArrowLeft className="h-6 w-6" />
        </button>
        <div className="min-w-0">
          <h1 className="font-display text-3xl sm:text-4xl font-bold leading-none tracking-tight text-slate-900 dark:text-white truncate">
            {title}
          </h1>
          {subtitle && (
            <p className="mt-1 text-xs sm:text-sm text-slate-500 dark:text-slate-400 truncate">
              {subtitle}
            </p>
          )}
        </div>
      </div>
      {right && <div className="flex items-center gap-2 shrink-0">{right}</div>}
    </header>
  );
}
