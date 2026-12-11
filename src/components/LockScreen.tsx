import React, {useEffect, useRef, useState} from 'react';
import {ArrowRight, Check, Delete, Moon, ShieldX, Sun} from 'lucide-react';
import {ProfileConfig, ProfileRole} from '../types';

interface LockScreenProps {
  profiles: Record<ProfileRole, ProfileConfig>;
  accountsStopped: boolean;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onUnlock: (role: ProfileRole) => void;
  onOpenSecretVault: () => void;
}

const PROFILE_ORDER: ProfileRole[] = ['director', 'developer', 'manager'];

export const LockScreen: React.FC<LockScreenProps> = ({
  profiles,
  accountsStopped,
  darkMode,
  onToggleDarkMode,
  onUnlock,
  onOpenSecretVault,
}) => {
  const [selectedRole, setSelectedRole] = useState<ProfileRole | null>(null);
  const [enteredCode, setEnteredCode] = useState('');
  const [codeError, setCodeError] = useState(false);

  const longPressTimerRef = useRef<number | null>(null);
  const longPressTriggeredRef = useRef(false);

  const selectedProfile = selectedRole ? profiles[selectedRole] : null;
  const isBlockedAccount =
    selectedRole !== null &&
    accountsStopped &&
    (selectedRole === 'director' || selectedRole === 'manager');

  const clearLongPress = () => {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  const handlePhotoPointerDown = (role: ProfileRole) => {
    longPressTriggeredRef.current = false;
    clearLongPress();
    if (role === 'developer') {
      longPressTimerRef.current = window.setTimeout(() => {
        longPressTriggeredRef.current = true;
        onOpenSecretVault();
      }, 650);
    }
  };

  const handleProfileClick = (role: ProfileRole) => {
    if (longPressTriggeredRef.current) {
      longPressTriggeredRef.current = false;
      return;
    }
    setSelectedRole(role);
    setEnteredCode('');
    setCodeError(false);
  };

  const handleDigit = (digit: string) => {
    if (!selectedProfile || isBlockedAccount) return;
    if (enteredCode.length >= 10) return;
    setCodeError(false);
    setEnteredCode((prev) => prev + digit);
  };

  const handleDelete = () => {
    setCodeError(false);
    setEnteredCode((prev) => prev.slice(0, -1));
  };

  const handleSubmitCode = () => {
    if (!selectedProfile || isBlockedAccount) return;
    if (enteredCode === selectedProfile.code) {
      onUnlock(selectedProfile.id);
    } else {
      setCodeError(true);
      setEnteredCode('');
    }
  };

  useEffect(() => {
    if (!selectedRole || isBlockedAccount) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key >= '0' && e.key <= '9') {
        handleDigit(e.key);
      } else if (e.key === 'Backspace') {
        handleDelete();
      } else if (e.key === 'Enter') {
        handleSubmitCode();
      } else if (e.key === 'Escape') {
        setSelectedRole(null);
        setEnteredCode('');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const maxDots = Math.max(4, selectedProfile?.code.length ?? 4);

  return (
    <div
      dir="ltr"
      className="relative min-h-screen w-full overflow-hidden bg-[#E0E5EC] dark:bg-[#121212] text-slate-800 dark:text-white select-none flex items-center justify-center px-4"
    >
      {/* Login Card containing TOP-LEFT Dark Mode Toggle + 3 circular profiles / numeric keypad */}
      <main className="neu-card relative z-10 flex w-full max-w-3xl flex-col items-center justify-center rounded-[20px] px-4 pt-16 pb-10 sm:px-10 sm:pt-16 sm:pb-12 dark:bg-[#1E1E1E]">
        <button
          type="button"
          onClick={onToggleDarkMode}
          aria-label={darkMode ? 'Light mode' : 'Dark mode'}
          title={darkMode ? 'Light mode' : 'Dark mode'}
          className="neu-btn-round absolute top-4 left-4 z-20 flex h-10 w-10 items-center justify-center rounded-full active:scale-95"
        >
          {darkMode ? (
            <Sun className="h-5 w-5 text-amber-400" />
          ) : (
            <Moon className="h-5 w-5 text-slate-700" />
          )}
        </button>

        {!selectedRole ? (
          /* 3 CIRCULAR PHOTOS IN THE CENTER + ONLY NAME BELOW EACH PHOTO */
          <div className="grid w-full grid-cols-3 gap-4 sm:gap-10 items-start justify-items-center animate-fade-slide-up">
            {PROFILE_ORDER.map((role) => {
              const profile = profiles[role];
              return (
                <button
                  key={role}
                  type="button"
                  onPointerDown={() => handlePhotoPointerDown(role)}
                  onPointerUp={clearLongPress}
                  onPointerLeave={clearLongPress}
                  onPointerCancel={clearLongPress}
                  onClick={() => handleProfileClick(role)}
                  className="group flex flex-col items-center focus:outline-none active:scale-95 transition-transform duration-200"
                >
                  <div className="h-24 w-24 sm:h-36 sm:w-36 md:h-40 md:w-40 rounded-full bg-[#E0E5EC] dark:bg-[#1E1E1E] p-2 shadow-[8px_8px_16px_#B8BCC4,-8px_-8px_16px_#FFFFFF] group-active:shadow-[inset_4px_4px_8px_#B8BCC4,inset_-4px_-4px_8px_#FFFFFF] transition-all duration-200 overflow-hidden">
                    <img
                      src={profile.photo}
                      alt={profile.name}
                      referrerPolicy="no-referrer"
                      draggable={false}
                      className="h-full w-full rounded-full object-cover bg-[#E0E5EC] dark:bg-[#1E1E1E]"
                    />
                  </div>
                  <span
                    className="mt-3 sm:mt-4 text-base sm:text-2xl font-extrabold text-slate-800 dark:text-white"
                    dir="auto"
                  >
                    {profile.name}
                  </span>
                </button>
              );
            })}
          </div>
        ) : isBlockedAccount ? (
          /* Account Stopped Screen */
          <div className="flex flex-col items-center text-center animate-fade-slide-up">
            <div className="neu-card flex h-24 w-24 items-center justify-center rounded-full text-red-600">
              <ShieldX className="h-12 w-12" />
            </div>
            <p className="mt-4 text-2xl font-extrabold text-slate-800 dark:text-white" dir="auto">
              {selectedProfile?.name}
            </p>
            <p className="mt-2 text-lg font-bold text-red-600">Account stopped</p>
            <button
              type="button"
              onClick={() => {
                setSelectedRole(null);
                setEnteredCode('');
              }}
              aria-label="Retour"
              className="neu-btn-round mt-6 flex h-12 w-12 items-center justify-center text-slate-700 dark:text-white"
            >
              <ArrowRight className="h-5 w-5" />
            </button>
          </div>
        ) : (
          /* Numeric Keypad ONLY (0-9, Delete, OK) */
          <div className="flex flex-col items-center animate-fade-slide-up">
            <div className="h-24 w-24 sm:h-28 sm:w-28 rounded-full bg-[#E0E5EC] dark:bg-[#1E1E1E] p-2 shadow-[8px_8px_16px_#B8BCC4,-8px_-8px_16px_#FFFFFF]">
              <img
                src={selectedProfile!.photo}
                alt={selectedProfile!.name}
                referrerPolicy="no-referrer"
                className="h-full w-full rounded-full object-cover bg-[#E0E5EC] dark:bg-[#1E1E1E]"
              />
            </div>

            <span className="mt-3 text-xl sm:text-2xl font-extrabold text-slate-800 dark:text-white" dir="auto">
              {selectedProfile!.name}
            </span>

            {/* Passcode Dots */}
            <div
              dir="ltr"
              className={`mt-4 mb-6 flex items-center justify-center gap-3.5 ${
                codeError ? 'animate-lock-shake' : ''
              }`}
            >
              {Array.from({length: Math.max(maxDots, enteredCode.length)}).map((_, idx) => {
                const filled = idx < enteredCode.length;
                return (
                  <span
                    key={idx}
                    className={`h-4 w-4 rounded-full transition-all duration-150 ${
                      filled
                        ? 'scale-110 bg-red-600 shadow-[3px_3px_6px_#B8BCC4,-3px_-3px_6px_#FFFFFF]'
                        : codeError
                          ? 'bg-red-200 dark:bg-red-900/60 shadow-[inset_2px_2px_4px_#B8BCC4,inset_-2px_-2px_4px_#FFFFFF]'
                          : 'bg-[#E0E5EC] dark:bg-[#1A1A1A] shadow-[inset_2px_2px_4px_#B8BCC4,inset_-2px_-2px_4px_#FFFFFF]'
                    }`}
                  />
                );
              })}
            </div>

            {/* Round Neumorphic Keypad Buttons 0-9 */}
            <div dir="ltr" className="grid grid-cols-3 gap-4 sm:gap-5">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
                <button
                  key={digit}
                  type="button"
                  onClick={() => handleDigit(digit)}
                  className="neu-btn-round flex h-[68px] w-[68px] sm:h-[76px] sm:w-[76px] items-center justify-center text-2xl sm:text-3xl font-bold text-slate-800 dark:text-white hover:text-red-600 active:scale-95 tabular-nums"
                >
                  {digit}
                </button>
              ))}

              <button
                type="button"
                onClick={handleDelete}
                aria-label="Delete"
                className="neu-btn-round flex h-[68px] w-[68px] sm:h-[76px] sm:w-[76px] items-center justify-center text-red-600 active:scale-95"
              >
                <Delete className="h-6 w-6 text-red-600" />
              </button>

              <button
                type="button"
                onClick={() => handleDigit('0')}
                className="neu-btn-round flex h-[68px] w-[68px] sm:h-[76px] sm:w-[76px] items-center justify-center text-2xl sm:text-3xl font-bold text-slate-800 dark:text-white hover:text-red-600 active:scale-95 tabular-nums"
              >
                0
              </button>

              <button
                type="button"
                onClick={handleSubmitCode}
                aria-label="OK"
                className="neu-btn-round flex h-[68px] w-[68px] sm:h-[76px] sm:w-[76px] items-center justify-center text-emerald-700 active:scale-95"
              >
                <Check className="h-6 w-6 text-emerald-700 stroke-[2.75]" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                setSelectedRole(null);
                setEnteredCode('');
                setCodeError(false);
              }}
              aria-label="Retour"
              className="neu-btn-round mt-6 flex h-12 w-12 items-center justify-center text-slate-700 dark:text-white hover:text-red-600"
            >
              <ArrowRight className="h-5 w-5" />
            </button>
          </div>
        )}
      </main>
    </div>
  );
};
