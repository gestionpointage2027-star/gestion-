import { useState } from 'react';
import { Delete, Moon, Sun, User, Volume2, VolumeX } from 'lucide-react';
import { PhotoPicker } from './PhotoPicker';
import { playSound } from '../utils/sounds';

interface LoginViewProps {
  profilePhoto: string;
  theme: 'light' | 'dark';
  muted: boolean;
  onUpdatePhoto: (dataUrl: string) => void;
  onToggleTheme: () => void;
  onToggleMute: () => void;
  onUnlock: () => void;
}

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

export function LoginView({
  profilePhoto,
  theme,
  muted,
  onUpdatePhoto,
  onToggleTheme,
  onToggleMute,
  onUnlock,
}: LoginViewProps) {
  const [code, setCode] = useState('');
  const [shaking, setShaking] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleDigit = (digit: string) => {
    if (shaking || code.length >= 4) return;
    playSound('tick');
    setErrorMsg('');
    const next = code + digit;
    setCode(next);

    if (next.length === 4) {
      if (next === '0000') {
        playSound('success');
        window.setTimeout(() => onUnlock(), 220);
      } else {
        playSound('error');
        setErrorMsg('Code incorrect');
        setShaking(true);
        window.setTimeout(() => {
          setShaking(false);
          setCode('');
        }, 480);
      }
    }
  };

  const handleDelete = () => {
    if (!code.length || shaking) return;
    playSound('delete');
    setErrorMsg('');
    setCode((prev) => prev.slice(0, -1));
  };

  const handleClear = () => {
    if (!code.length || shaking) return;
    playSound('delete');
    setErrorMsg('');
    setCode('');
  };

  return (
    <main className="relative flex min-h-screen w-full flex-col items-center justify-center bg-[#eef1f5] dark:bg-[#0f141c] px-4 py-8 transition-colors">
      {/* Top-left round theme & sound buttons */}
      <div className="fixed top-4 left-4 z-20 flex items-center gap-3">
        <button
          type="button"
          onClick={() => {
            playSound('tick');
            onToggleTheme();
          }}
          aria-label="Changer mode clair ou sombre"
          title="Mode clair / sombre"
          className="neu-key flex h-12 w-12 items-center justify-center rounded-full text-slate-700 dark:text-amber-400"
        >
          {theme === 'light' ? <Moon className="h-5 w-5" /> : <Sun className="h-5 w-5" />}
        </button>
        <button
          type="button"
          onClick={() => {
            onToggleMute();
            if (muted) {
              // Play tick right after unmuting
              window.setTimeout(() => playSound('tick'), 30);
            }
          }}
          aria-label={muted ? 'Activer les sons' : 'Couper les sons'}
          title={muted ? 'Sons coupés' : 'Sons activés'}
          className={`neu-key flex h-12 w-12 items-center justify-center rounded-full ${
            muted ? 'text-red-500' : 'text-slate-700 dark:text-slate-200'
          }`}
        >
          {muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
        </button>
      </div>

      {/* Centered Neumorphic Login Card */}
      <div className="flex w-full max-w-sm flex-col items-center">
        <h1 className="font-display text-5xl sm:text-6xl font-bold tracking-tight text-slate-900 dark:text-white leading-none">
          ONE
        </h1>
        <p className="mt-1.5 text-sm font-medium tracking-widest text-slate-500 dark:text-slate-400">
          FOUR EL-MASSIRA
        </p>

        {/* Round Profile Photo in middle with small camera button */}
        <div className="relative mt-6">
          <div className="neu-surface flex h-28 w-28 sm:h-32 sm:w-32 items-center justify-center overflow-hidden rounded-full p-1.5">
            {profilePhoto ? (
              <img
                src={profilePhoto}
                alt="Profil"
                referrerPolicy="no-referrer"
                className="h-full w-full rounded-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center rounded-full bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
                <User className="h-14 w-14" />
              </div>
            )}
          </div>
          <div className="absolute -right-1 bottom-0">
            <PhotoPicker
              capture="user"
              maxDim={280}
              iconOnly
              label="Changer la photo"
              onPhotoSelected={onUpdatePhoto}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-amber-600 hover:bg-amber-500 text-white shadow-lg border-2 border-[#eef1f5] dark:border-[#0f141c] active:scale-95 transition"
            />
          </div>
        </div>

        {/* 4 Code Dots */}
        <div
          className={`mt-7 flex items-center justify-center gap-5 ${shaking ? 'animate-shake' : ''}`}
          aria-label={`Code saisi : ${code.length} sur 4`}
        >
          {[0, 1, 2, 3].map((i) => {
            const filled = i < code.length;
            return (
              <div
                key={i}
                className={`h-5 w-5 rounded-full transition-all duration-150 ${
                  errorMsg
                    ? 'bg-red-500 shadow-[0_0_12px_rgba(239,68,68,0.55)]'
                    : filled
                      ? 'bg-slate-900 dark:bg-amber-400 scale-110 shadow-md'
                      : 'neu-inset'
                }`}
              />
            );
          })}
        </div>

        <div className="mt-3 h-6 text-center text-sm font-semibold text-red-600 dark:text-red-400">
          {errorMsg || <span className="text-slate-400 dark:text-slate-500 font-normal">Entrez votre code</span>}
        </div>

        {/* Round Neumorphic Keypad */}
        <div className="mt-4 grid grid-cols-3 gap-5 sm:gap-6">
          {KEYS.map((digit) => (
            <button
              key={digit}
              type="button"
              onClick={() => handleDigit(digit)}
              className="neu-key flex h-20 w-20 sm:h-[84px] sm:w-[84px] items-center justify-center rounded-full font-mono text-3xl font-bold text-slate-800 dark:text-slate-100 select-none"
            >
              {digit}
            </button>
          ))}
          <button
            type="button"
            onClick={handleClear}
            aria-label="Effacer tout"
            className="neu-key flex h-20 w-20 sm:h-[84px] sm:w-[84px] items-center justify-center rounded-full text-sm font-bold text-slate-500 dark:text-slate-400 select-none"
          >
            C
          </button>
          <button
            type="button"
            onClick={() => handleDigit('0')}
            className="neu-key flex h-20 w-20 sm:h-[84px] sm:w-[84px] items-center justify-center rounded-full font-mono text-3xl font-bold text-slate-800 dark:text-slate-100 select-none"
          >
            0
          </button>
          <button
            type="button"
            onClick={handleDelete}
            aria-label="Effacer un chiffre"
            className="neu-key flex h-20 w-20 sm:h-[84px] sm:w-[84px] items-center justify-center rounded-full text-slate-600 dark:text-slate-300 select-none"
          >
            <Delete className="h-7 w-7" />
          </button>
        </div>
      </div>
    </main>
  );
}
