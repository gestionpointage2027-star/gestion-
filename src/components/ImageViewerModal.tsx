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
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/92 p-4 backdrop-blur-md no-print"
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
        className="glass-circle absolute top-4 right-4 flex h-12 w-12 items-center justify-center rounded-full text-white"
      >
        <X className="h-6 w-6" />
      </button>
      <img
        src={src}
        alt={title || 'Photo'}
        referrerPolicy="no-referrer"
        onClick={(e) => e.stopPropagation()}
        className="max-h-[78vh] max-w-full rounded-2xl border border-white/20 object-contain shadow-2xl"
      />
      {title && (
        <div className="mt-4 text-lg font-semibold tracking-wide text-white text-center">
          {title}
        </div>
      )}
    </div>
  );
}
