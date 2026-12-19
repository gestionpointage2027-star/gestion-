import { Download, Printer } from 'lucide-react';
import { playSound } from '../utils/sounds';

interface PrintDownloadBarProps {
  onPrint?: () => void;
  onDownload: () => void;
  printLabel?: string;
  downloadLabel?: string;
}

export function PrintDownloadBar({
  onPrint,
  onDownload,
  printLabel = 'Imprimer',
  downloadLabel = 'Télécharger',
}: PrintDownloadBarProps) {
  return (
    <div className="flex flex-wrap items-center gap-2 no-print">
      <button
        type="button"
        onClick={() => {
          playSound('print');
          if (onPrint) {
            onPrint();
          } else {
            window.print();
          }
        }}
        className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-2xl bg-blue-600 hover:bg-blue-700 px-4 py-2 text-sm font-semibold text-white active:scale-95 transition whitespace-nowrap shrink-0"
      >
        <Printer className="h-5 w-5" />
        <span>{printLabel}</span>
      </button>
      <button
        type="button"
        onClick={() => {
          playSound('download');
          onDownload();
        }}
        className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-2xl bg-slate-800 hover:bg-slate-900 dark:bg-slate-700 dark:hover:bg-slate-600 px-4 py-2 text-sm font-semibold text-white active:scale-95 transition whitespace-nowrap shrink-0"
      >
        <Download className="h-5 w-5" />
        <span>{downloadLabel}</span>
      </button>
    </div>
  );
}
