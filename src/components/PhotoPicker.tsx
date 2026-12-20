import { useRef, useState } from 'react';
import { Camera } from 'lucide-react';
import { compressImageFile } from '../utils/storage';
import { playSound } from '../utils/sounds';

interface PhotoPickerProps {
  onPhotoSelected: (dataUrl: string) => void;
  capture?: 'user' | 'environment';
  className?: string;
  label?: string;
  iconOnly?: boolean;
  maxDim?: number;
}

export function PhotoPicker({
  onPhotoSelected,
  capture = 'environment',
  className = '',
  label = 'Photo',
  iconOnly = false,
  maxDim = 420,
}: PhotoPickerProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [busy, setBusy] = useState(false);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBusy(true);
    try {
      const dataUrl = await compressImageFile(file, maxDim, 0.7);
      playSound('success');
      onPhotoSelected(dataUrl);
    } catch {
      playSound('error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        capture={capture}
        onChange={handleFile}
        className="hidden"
      />
      <button
        type="button"
        disabled={busy}
        onClick={(e) => {
          e.stopPropagation();
          playSound('tick');
          inputRef.current?.click();
        }}
        aria-label={label}
        title={label}
        className={
          className ||
          'inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-2 rounded-full border border-white/22 bg-white/12 hover:bg-white/20 px-4 py-2 text-sm font-semibold text-white active:scale-95 transition whitespace-nowrap backdrop-blur-md'
        }
      >
        <Camera className={iconOnly ? 'h-5 w-5' : 'h-5 w-5 shrink-0'} />
        {!iconOnly && <span>{busy ? '...' : label}</span>}
      </button>
    </>
  );
}
