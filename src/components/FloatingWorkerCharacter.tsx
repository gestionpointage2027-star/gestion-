import React from 'react';
import {MachineKind, Worker, WorkerCharacterStyle} from '../types';
import {resolveCountryOption} from '../utils/countries';

interface FloatingWorkerCharacterProps {
  worker: Worker;
  onClick: () => void;
  dimmed?: boolean;
  hasProblem?: boolean;
}

const SKIN_TONES = [
  {base: '#D99B72', shadow: '#B5744B'},
  {base: '#C98960', shadow: '#A3643E'},
  {base: '#E2AC85', shadow: '#BF845B'},
  {base: '#B87852', shadow: '#915836'},
];

const JACKET_COLORS: Record<MachineKind, {main: string; shade: string; collar: string}> = {
  welder: {main: '#1E3A5F', shade: '#132742', collar: '#294C7A'},
  cutter: {main: '#2D3748', shade: '#1A202C', collar: '#4A5568'},
  painter: {main: '#1D4ED8', shade: '#1E3A8A', collar: '#3B82F6'},
  bender: {main: '#334155', shade: '#1E293B', collar: '#475569'},
  press: {main: '#7C2D12', shade: '#431407', collar: '#9A3412'},
};

function hashIndex(seed: string, modulo: number): number {
  let h = 0;
  for (let i = 0; i < seed.length; i += 1) {
    h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return h % modulo;
}

function getEffectiveStyle(worker: Worker): WorkerCharacterStyle {
  if (worker.characterStyle) return worker.characterStyle;
  if (worker.machineKind === 'welder' || worker.machineKind === 'bender' || worker.machineKind === 'press') {
    return 'helmet';
  }
  if (worker.machineKind === 'painter') return 'cap';
  return 'face';
}

export const CountryFlagSvg: React.FC<{country?: string; idPrefix: string; className?: string}> = ({
  country,
  idPrefix,
  className = 'h-6 w-9 sm:h-7 sm:w-11 drop-shadow-[0_4px_8px_rgba(0,0,0,0.45)]',
}) => {
  const {code} = resolveCountryOption(country);

  if (code === 'DZ') {
    return (
      <svg viewBox="0 0 42 28" className={className} aria-hidden="true">
        <rect x="2" y="3" width="19" height="22" rx="1.5" fill="#006233" />
        <rect x="21" y="3" width="19" height="22" rx="1.5" fill="#FFFFFF" />
        <circle cx="22" cy="14" r="6" fill="#D21034" />
        <circle cx="23.8" cy="14" r="4.8" fill="#FFFFFF" />
        <polygon points="24,11.4 24.8,13.6 27,13.6 25.2,14.9 25.9,17 24,15.7 22.1,17 22.8,14.9 21,13.6 23.2,13.6" fill="#D21034" />
      </svg>
    );
  }

  if (code === 'TN') {
    return (
      <svg viewBox="0 0 42 28" className={className} aria-hidden="true">
        <rect x="2" y="3" width="38" height="22" rx="2" fill="#E70013" />
        <circle cx="21" cy="14" r="6.5" fill="#FFFFFF" />
        <circle cx="21.6" cy="14" r="4.8" fill="#E70013" />
        <circle cx="22.9" cy="14" r="3.9" fill="#FFFFFF" />
        <polygon points="23.5,11.5 24.2,13.4 26.1,13.4 24.6,14.5 25.1,16.4 23.5,15.3 21.9,16.4 22.4,14.5 20.9,13.4 22.8,13.4" fill="#E70013" />
      </svg>
    );
  }

  if (code === 'FR') {
    return (
      <svg viewBox="0 0 42 28" className={className} aria-hidden="true">
        <rect x="2" y="3" width="12.7" height="22" fill="#0055A4" />
        <rect x="14.7" y="3" width="12.6" height="22" fill="#FFFFFF" />
        <rect x="27.3" y="3" width="12.7" height="22" fill="#EF4135" />
      </svg>
    );
  }

  if (code === 'EG') {
    return (
      <svg viewBox="0 0 42 28" className={className} aria-hidden="true">
        <rect x="2" y="3" width="38" height="7.3" fill="#CE1126" />
        <rect x="2" y="10.3" width="38" height="7.4" fill="#FFFFFF" />
        <rect x="2" y="17.7" width="38" height="7.3" fill="#000000" />
        <circle cx="21" cy="14" r="2.2" fill="#C09300" />
      </svg>
    );
  }

  if (code === 'SN') {
    return (
      <svg viewBox="0 0 42 28" className={className} aria-hidden="true">
        <rect x="2" y="3" width="12.7" height="22" fill="#00853F" />
        <rect x="14.7" y="3" width="12.6" height="22" fill="#FDEF42" />
        <rect x="27.3" y="3" width="12.7" height="22" fill="#E31B23" />
        <polygon points="21,10.5 22,13.3 24.9,13.3 22.5,15 23.4,17.8 21,16.1 18.6,17.8 19.5,15 17.1,13.3 20,13.3" fill="#00853F" />
      </svg>
    );
  }

  if (code === 'OTHER') {
    return (
      <svg viewBox="0 0 42 28" className={className} aria-hidden="true">
        <rect x="2" y="3" width="38" height="22" rx="4" fill="#1E3A8A" />
        <circle cx="21" cy="14" r="7.5" fill="none" stroke="#93C5FD" strokeWidth="1.6" />
        <ellipse cx="21" cy="14" rx="3.5" ry="7.5" fill="none" stroke="#93C5FD" strokeWidth="1.4" />
        <line x1="13.5" y1="14" x2="28.5" y2="14" stroke="#93C5FD" strokeWidth="1.4" />
      </svg>
    );
  }

  // Default Morocco (MA)
  return (
    <svg viewBox="0 0 42 28" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`${idPrefix}-flag`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#D62828" />
          <stop offset="55%" stopColor="#C1272D" />
          <stop offset="100%" stopColor="#9E1B20" />
        </linearGradient>
      </defs>
      <path
        d="M2,4 Q12,1.5 21,3.5 T40,3 L40,23 Q30,25.5 21,23.5 T2,24 Z"
        fill={`url(#${idPrefix}-flag)`}
      />
      <polygon
        points="21,7.5 24.4,18.2 15.3,11.6 26.7,11.6 17.6,18.2"
        fill="none"
        stroke="#006233"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
};

const FloatingSmallMachine: React.FC<{kind: MachineKind; idPrefix: string}> = ({kind, idPrefix}) => {
  if (kind === 'welder') {
    return (
      <svg
        viewBox="0 0 56 56"
        className="h-11 w-11 sm:h-13 sm:w-13 drop-shadow-[0_6px_10px_rgba(0,0,0,0.5)]"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`${idPrefix}-weld`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#EF4444" />
            <stop offset="100%" stopColor="#991B1B" />
          </linearGradient>
        </defs>
        <path d="M18 13 V9 H34 V13" fill="none" stroke="#94A3B8" strokeWidth="3" strokeLinecap="round" />
        <rect x="10" y="13" width="32" height="28" rx="4" fill={`url(#${idPrefix}-weld)`} />
        <rect x="14" y="18" width="16" height="8" rx="1.5" fill="#1E293B" />
        <text x="22" y="24" textAnchor="middle" fill="#FBBF24" fontSize="6" fontWeight="900">
          250A
        </text>
        <circle cx="35" cy="22" r="2.8" fill="#E2E8F0" />
        <circle cx="35" cy="22" r="1.2" fill="#0F172A" />
        <circle cx="17" cy="34" r="2.3" fill="#0F172A" />
        <circle cx="25" cy="34" r="2.3" fill="#0F172A" />
        <path d="M25 36 Q38 46 47 36" fill="none" stroke="#334155" strokeWidth="2.5" strokeLinecap="round" />
        <polygon points="48,29 50,33 54,32 51,35 53,39 49,37 46,40 47,36 44,34 48,33" fill="#FDE047" />
      </svg>
    );
  }

  if (kind === 'cutter') {
    return (
      <svg
        viewBox="0 0 56 56"
        className="h-11 w-11 sm:h-13 sm:w-13 drop-shadow-[0_6px_10px_rgba(0,0,0,0.5)]"
        aria-hidden="true"
      >
        <circle cx="22" cy="33" r="13" fill="#CBD5E1" stroke="#475569" strokeWidth="2" strokeDasharray="3 2" />
        <circle cx="22" cy="33" r="4" fill="#334155" />
        <path d="M10 30 A13 13 0 0 1 34 28 L34 33 H10 Z" fill="#DC2626" />
        <rect x="26" y="16" width="22" height="11" rx="4" fill="#1E293B" />
        <path d="M36 16 L40 10 H49 L47 16" fill="#475569" />
      </svg>
    );
  }

  if (kind === 'painter') {
    return (
      <svg
        viewBox="0 0 56 56"
        className="h-11 w-11 sm:h-13 sm:w-13 drop-shadow-[0_6px_10px_rgba(0,0,0,0.5)]"
        aria-hidden="true"
      >
        <path d="M15 9 H29 L27 21 H17 Z" fill="#E2E8F0" />
        <rect x="14" y="7" width="16" height="3" rx="1.5" fill="#94A3B8" />
        <rect x="16" y="21" width="24" height="7" rx="2.5" fill="#334155" />
        <rect x="39" y="22.5" width="5" height="4" rx="1" fill="#CBD5E1" />
        <path d="M18 28 L14 45 H21 L24 28 Z" fill="#1E293B" />
        <path d="M25 28 L27 36" fill="none" stroke="#EF4444" strokeWidth="2.5" strokeLinecap="round" />
        <circle cx="48" cy="21" r="1.5" fill="#38BDF8" />
        <circle cx="51" cy="24.5" r="2" fill="#38BDF8" />
        <circle cx="48" cy="28" r="1.4" fill="#38BDF8" />
      </svg>
    );
  }

  if (kind === 'bender') {
    return (
      <svg
        viewBox="0 0 56 56"
        className="h-11 w-11 sm:h-13 sm:w-13 drop-shadow-[0_6px_10px_rgba(0,0,0,0.5)]"
        aria-hidden="true"
      >
        <rect x="10" y="34" width="36" height="10" rx="3" fill="#334155" />
        <polygon points="16,34 28,22 40,34" fill="#94A3B8" />
        <path d="M28 10 V24" stroke="#EF4444" strokeWidth="4" strokeLinecap="round" />
        <circle cx="28" cy="10" r="4" fill="#DC2626" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 56 56"
      className="h-11 w-11 sm:h-13 sm:w-13 drop-shadow-[0_6px_10px_rgba(0,0,0,0.5)]"
      aria-hidden="true"
    >
      <rect x="12" y="10" width="32" height="8" rx="2" fill="#DC2626" />
      <rect x="14" y="18" width="5" height="22" fill="#475569" />
      <rect x="37" y="18" width="5" height="22" fill="#475569" />
      <rect x="24" y="18" width="8" height="12" fill="#CBD5E1" />
      <rect x="10" y="40" width="36" height="7" rx="2" fill="#1E293B" />
    </svg>
  );
};

export const FloatingWorkerCharacter: React.FC<FloatingWorkerCharacterProps> = ({
  worker,
  onClick,
  dimmed = false,
  hasProblem = false,
}) => {
  const uid = `wrk-${worker.id.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const skin = SKIN_TONES[hashIndex(worker.id + worker.name, SKIN_TONES.length)];
  const jacket = JACKET_COLORS[worker.machineKind] ?? JACKET_COLORS.welder;
  const style = getEffectiveStyle(worker);

  return (
    <button
      type="button"
      onClick={onClick}
      className="group relative flex flex-col items-center justify-end bg-transparent border-0 p-2 text-center outline-none focus-visible:ring-2 focus-visible:ring-red-500/60 cursor-pointer select-none transition-transform duration-300 hover:-translate-y-1.5 active:scale-95"
    >
      {/* Country flag floating above head */}
      <div className="mb-1 flex items-center justify-center transition-transform duration-300 group-hover:-translate-y-1">
        <CountryFlagSvg country={worker.country} idPrefix={uid} />
      </div>

      {/* Transparent head-to-shoulders character + small floating machine beside */}
      <div
        className={`relative flex items-end justify-center transition-all duration-300 ${
          dimmed ? 'grayscale opacity-70' : ''
        }`}
      >
        <svg
          viewBox="0 0 140 132"
          className={`h-32 w-32 sm:h-40 sm:w-40 ${
            hasProblem
              ? 'pulse-red-character'
              : 'drop-shadow-[0_12px_16px_rgba(0,0,0,0.42)]'
          }`}
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={`${uid}-skin`} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor={skin.base} />
              <stop offset="100%" stopColor={skin.shadow} />
            </linearGradient>
            <linearGradient id={`${uid}-jacket`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={jacket.main} />
              <stop offset="100%" stopColor={jacket.shade} />
            </linearGradient>
          </defs>

          {/* Shoulders & work jacket torso (head to shoulders) */}
          <path
            d="M14,132 C16,101 34,89 55,86 L85,86 C106,89 124,101 126,132 Z"
            fill={`url(#${uid}-jacket)`}
          />
          <path d="M56,86 L70,108 L84,86 Z" fill="#111827" />
          <path d="M53,86 L64,107 L44,104 Z" fill={jacket.collar} />
          <path d="M87,86 L76,107 L96,104 Z" fill={jacket.collar} />
          <rect x="86" y="110" width="18" height="14" rx="2.5" fill={jacket.shade} opacity="0.65" />

          {/* Neck */}
          <path d="M58,69 L58,90 Q70,96 82,90 L82,69 Z" fill={skin.shadow} />

          {/* Ears */}
          <ellipse cx="45" cy="52" rx="4.5" ry="7.5" fill={skin.shadow} />
          <ellipse cx="95" cy="52" rx="4.5" ry="7.5" fill={skin.shadow} />

          {/* Head */}
          <path
            d="M46,45 C46,24 94,24 94,45 L93,61 C92,75 80,82 70,82 C60,82 48,75 47,61 Z"
            fill={`url(#${uid}-skin)`}
          />

          {/* Trimmed beard / stubble */}
          <path
            d="M47,57 C49,73 59,82 70,82 C81,82 91,73 93,57 C90,63 83,67 70,67 C57,67 50,63 47,57 Z"
            fill="#1F2937"
            opacity="0.72"
          />

          {/* Eyes & eyebrows */}
          <path d="M54,44 Q60,41 65,44" fill="none" stroke="#1F2937" strokeWidth="2.3" strokeLinecap="round" />
          <path d="M75,44 Q80,41 86,44" fill="none" stroke="#1F2937" strokeWidth="2.3" strokeLinecap="round" />
          <ellipse cx="60" cy="49.5" rx="2.6" ry="2.2" fill="#111827" />
          <ellipse cx="80" cy="49.5" rx="2.6" ry="2.2" fill="#111827" />
          <circle cx="60.8" cy="48.8" r="0.7" fill="#FFFFFF" />
          <circle cx="80.8" cy="48.8" r="0.7" fill="#FFFFFF" />

          {/* Nose */}
          <path d="M70,48 L68,58 Q70,60 72.5,58" fill="none" stroke={skin.shadow} strokeWidth="2" strokeLinecap="round" />

          {/* Friendly smile */}
          <path d="M62,67 Q70,71.5 78,67" fill="none" stroke="#F8FAFC" strokeWidth="2.1" strokeLinecap="round" />

          {/* Hair */}
          <path d="M46,43 C46,23 94,23 94,43 C88,33 52,33 46,43 Z" fill="#1E293B" />

          {/* Selectable Character Style: Face (bare) / Helmet / Cap */}
          {style === 'helmet' && (
            <g>
              <path d="M45,35 C47,16 93,16 95,35 Z" fill="#F59E0B" />
              <path d="M42,35 Q70,31 98,35 L96,38 Q70,34 44,38 Z" fill="#D97706" />
              {worker.machineKind === 'welder' && (
                <>
                  <rect x="49" y="10" width="42" height="20" rx="6" fill="#111827" />
                  <rect x="56" y="14" width="28" height="9" rx="2" fill="#0F172A" stroke="#38BDF8" strokeWidth="1.2" />
                </>
              )}
            </g>
          )}
          {style === 'cap' && (
            <g>
              <path d="M45,35 C47,18 93,18 95,35 Z" fill="#2563EB" />
              <path d="M44,34 Q70,29 99,35 L95,38 Q70,33 44,37 Z" fill="#1D4ED8" />
            </g>
          )}
          {style === 'face' && worker.machineKind === 'cutter' && (
            <g>
              <rect x="49" y="25" width="19" height="9" rx="3" fill="#38BDF8" opacity="0.72" stroke="#1E293B" strokeWidth="1.5" />
              <rect x="72" y="25" width="19" height="9" rx="3" fill="#38BDF8" opacity="0.72" stroke="#1E293B" strokeWidth="1.5" />
              <path d="M68,29 H72" stroke="#1E293B" strokeWidth="2" />
            </g>
          )}
        </svg>

        {/* Small machine floating beside worker */}
        <div className="absolute -right-2 sm:-right-3 bottom-2 pointer-events-none transition-transform duration-300 group-hover:scale-110">
          <FloatingSmallMachine kind={worker.machineKind} idPrefix={uid} />
        </div>
      </div>

      {/* Name below in big white bold */}
      <span
        dir="auto"
        className="mt-2.5 block w-full text-center text-lg sm:text-xl md:text-2xl font-black leading-tight text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.78)] group-hover:text-red-400 transition-colors"
      >
        {worker.name}
      </span>
    </button>
  );
};
