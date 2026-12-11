import React from 'react';

interface EmptyMonochromeArtProps {
  label: string;
  compact?: boolean;
}

export const EmptyMonochromeArt: React.FC<EmptyMonochromeArtProps> = ({
  label,
  compact = false,
}) => {
  return (
    <div
      className={`style-empty-monochrome flex flex-col items-center justify-center text-center ${
        compact ? 'py-4 gap-1.5' : 'py-8 gap-2.5'
      }`}
    >
      <svg
        viewBox="0 0 180 72"
        className={compact ? 'h-10 w-28 opacity-80' : 'h-16 w-44 opacity-85'}
        fill="none"
        aria-hidden="true"
      >
        <circle cx="136" cy="20" r="8" stroke="#64748B" strokeWidth="1.5" strokeOpacity="0.8" />
        <path
          d="M8 62 L44 28 L72 52 L106 20 L144 50 L172 34 L172 62 Z"
          fill="rgba(100,116,139,0.14)"
          stroke="#64748B"
          strokeWidth="1.5"
          strokeOpacity="0.8"
        />
        <line
          x1="4"
          y1="62"
          x2="176"
          y2="62"
          stroke="#64748B"
          strokeWidth="1.4"
          strokeOpacity="0.65"
        />
      </svg>
      <p className="text-xs sm:text-sm font-bold text-slate-600">{label}</p>
    </div>
  );
};
