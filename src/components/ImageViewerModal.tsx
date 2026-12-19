import { X } from 'lucide-react';
import { playSound } from '../utils/sounds';

interface ImageViewerModalProps {
  src: string | null;
  title?: string;
  onClose: () => void;
}

export function ImageViewerModal({ src, title, onClose }: ImageViewerModalProps) {
  if (!src) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/90 p-4 no-print"
      onClick={() => {
        playSound('tick');
        onClose();
      }}
    >
      <button
        type="button"
        aria-label="Fermer la photo"
        onClick={(e) => {
          e.stopPropagation();
          playSound('tick');
          onClose();
        }}
        className="absolute top-4 right-4 flex h-12 w-12 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 active:scale-95 transition"
      >
        <X className="h-7 w-7" />
      </button>
      <img
        src={src}
        alt={title || 'Photo'}
        referrerPolicy="no-referrer"
        onClick={(e) => e.stopPropagation()}
        className="max-h-[78vh] max-w-full rounded-2xl object-contain shadow-2xl"
      />
      {title && (
        <div className="mt-4 font-display text-2xl font-bold text-white text-center">
          {title}
        </div>
      )}
    </div>
  );
}
