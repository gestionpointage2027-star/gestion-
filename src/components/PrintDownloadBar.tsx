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
        className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-full border border-sky-300/35 bg-sky-500/20 hover:bg-sky-500/30 px-4 py-2 text-sm font-semibold text-sky-100 whitespace-nowrap shrink-0 backdrop-blur-md"
      >
        <Printer className="h-4 w-4 text-sky-300" />
        <span>{printLabel}</span>
      </button>
      <button
        type="button"
        onClick={() => {
          playSound('download');
          onDownload();
        }}
        className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-full border border-white/22 bg-white/10 hover:bg-white/16 px-4 py-2 text-sm font-semibold text-white whitespace-nowrap shrink-0 backdrop-blur-md"
      >
        <Download className="h-4 w-4 text-white/85" />
        <span>{downloadLabel}</span>
      </button>
    </div>
  );
}
