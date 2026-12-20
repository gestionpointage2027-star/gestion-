import { useState } from 'react';
import { Delete, Moon, Sun, User, Volume2, VolumeX } from 'lucide-react';
import { PhotoPicker } from './PhotoPicker';
import { LottieState } from './LottieState';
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
  const [unlockedAnim, setUnlockedAnim] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleDigit = (digit: string) => {
    if (shaking || unlockedAnim || code.length >= 4) return;
    playSound('tick');
    setErrorMsg('');
    const next = code + digit;
    setCode(next);

    if (next.length === 4) {
      if (next === '0000') {
        playSound('success');
        setUnlockedAnim(true);
        window.setTimeout(() => onUnlock(), 620);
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
    if (!code.length || shaking || unlockedAnim) return;
    playSound('delete');
    setErrorMsg('');
    setCode((prev) => prev.slice(0, -1));
  };

  const handleClear = () => {
    if (!code.length || shaking || unlockedAnim) return;
    playSound('delete');
    setErrorMsg('');
    setCode('');
  };

  return (
    <main className="iron-bg relative flex min-h-screen w-full flex-col items-center justify-center overflow-hidden px-4 py-8 text-white">
      {/* Subtle brushed metallic curves */}
      <svg
        aria-hidden="true"
        viewBox="0 0 430 932"
        preserveAspectRatio="xMidYMid slice"
        className="iron-arcs h-full w-full opacity-50"
      >
        <path
          d="M 275 -30 C 160 210, 130 520, 440 690"
          fill="none"
          stroke="rgba(255,255,255,0.08)"
          strokeWidth="1.2"
        />
        <path
          d="M -30 535 C 125 570, 200 710, 160 950"
          fill="none"
          stroke="rgba(255,255,255,0.07)"
          strokeWidth="1.1"
        />
      </svg>

      {/* Top-left round glass theme & sound buttons */}
      <div className="fixed top-4 left-4 z-20 flex items-center gap-3">
        <button
          type="button"
          onClick={() => {
            playSound('tick');
            onToggleTheme();
          }}
          aria-label="Changer mode fer ou acier"
          title="Mode fer / acier"
          className="glass-circle flex h-11 w-11 items-center justify-center rounded-full text-white"
        >
          {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
        </button>
        <button
          type="button"
          onClick={() => {
            onToggleMute();
            if (muted) {
              window.setTimeout(() => playSound('tick'), 30);
            }
          }}
          aria-label={muted ? 'Activer les sons' : 'Couper les sons'}
          title={muted ? 'Sons coupés' : 'Sons activés'}
          className={`glass-circle flex h-11 w-11 items-center justify-center rounded-full ${
            muted ? 'text-red-400 border-red-400/40' : 'text-white'
          }`}
        >
          {muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
        </button>
      </div>

      {/* Centered Iron + Glass Keypad */}
      <div className="relative z-10 flex w-full max-w-sm flex-col items-center">
        <h1 className="text-xl sm:text-2xl font-bold uppercase tracking-[0.2em] text-white">
          FOUR EL-MASSIRA
        </h1>

        {/* Round Profile Photo with Glass Ring */}
        <div className="relative mt-7">
          <div className="glass-circle flex h-28 w-28 sm:h-32 sm:w-32 items-center justify-center overflow-hidden rounded-full p-1.5">
            {profilePhoto ? (
              <img
                src={profilePhoto}
                alt="Profil"
                referrerPolicy="no-referrer"
                className="h-full w-full rounded-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center rounded-full bg-white/10 text-white/90">
                <User className="h-14 w-14" strokeWidth={1.5} />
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
              className="glass-circle flex h-10 w-10 items-center justify-center rounded-full text-white"
            />
          </div>
        </div>

        {unlockedAnim ? (
          <div className="mt-10 flex flex-col items-center">
            <LottieState kind="success" size={110} />
            <p className="mt-2 text-2xl font-semibold tracking-wide text-white">
              Bienvenue
            </p>
          </div>
        ) : (
          <>
            {/* 4 Code Dots */}
            <div
              className={`mt-8 flex items-center justify-center gap-5 ${shaking ? 'animate-shake' : ''}`}
              aria-label={`Code saisi : ${code.length} sur 4`}
            >
              {[0, 1, 2, 3].map((i) => {
                const filled = i < code.length;
                return (
                  <div
                    key={i}
                    className={`h-4 w-4 rounded-full transition-all duration-150 ${
                      errorMsg
                        ? 'bg-red-500 shadow-[0_0_12px_rgba(239,68,68,0.65)]'
                        : filled
                          ? 'bg-white scale-125 shadow-[0_0_14px_rgba(255,255,255,0.75)]'
                          : 'glass-inset'
                    }`}
                  />
                );
              })}
            </div>

            <div className="mt-3 h-5 text-center text-sm font-medium text-red-400">
              {errorMsg}
            </div>

            {/* Round Frosted Glass Keypad */}
            <div className="mt-4 grid grid-cols-3 gap-5 sm:gap-6">
              {KEYS.map((digit) => (
                <button
                  key={digit}
                  type="button"
                  onClick={() => handleDigit(digit)}
                  className="glass-key flex h-20 w-20 sm:h-[82px] sm:w-[82px] items-center justify-center rounded-full text-3xl font-medium text-white select-none"
                >
                  {digit}
                </button>
              ))}
              <button
                type="button"
                onClick={handleClear}
                aria-label="Effacer tout"
                className="glass-key flex h-20 w-20 sm:h-[82px] sm:w-[82px] items-center justify-center rounded-full text-sm font-semibold text-white/75 select-none"
              >
                C
              </button>
              <button
                type="button"
                onClick={() => handleDigit('0')}
                className="glass-key flex h-20 w-20 sm:h-[82px] sm:w-[82px] items-center justify-center rounded-full text-3xl font-medium text-white select-none"
              >
                0
              </button>
              <button
                type="button"
                onClick={handleDelete}
                aria-label="Effacer un chiffre"
                className="glass-key flex h-20 w-20 sm:h-[82px] sm:w-[82px] items-center justify-center rounded-full text-white/85 select-none"
              >
                <Delete className="h-7 w-7" strokeWidth={1.6} />
              </button>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
