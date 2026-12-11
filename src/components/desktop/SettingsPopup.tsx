import React, {useRef, useState} from 'react';
import {Check, Upload, X} from 'lucide-react';
import {ProfileConfig, ProfileRole} from '../../types';

interface SettingsPopupProps {
  appName: string;
  profiles: Record<ProfileRole, ProfileConfig>;
  onUpdateAppName: (name: string) => void;
  onUpdateProfile: (role: ProfileRole, patch: Partial<ProfileConfig>) => void;
  onClose: () => void;
}

function resizePhoto(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const size = 280;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        resolve(canvas.toDataURL('image/jpeg', 0.86));
      };
      img.onerror = reject;
      img.src = String(reader.result);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export const SettingsPopup: React.FC<SettingsPopupProps> = ({
  appName,
  profiles,
  onUpdateAppName,
  onUpdateProfile,
  onClose,
}) => {
  const [appNameDraft, setAppNameDraft] = useState(appName);
  const [selectedRole, setSelectedRole] = useState<ProfileRole>('developer');
  const [nameInput, setNameInput] = useState(profiles.developer.name);
  const [codeInput, setCodeInput] = useState(profiles.developer.code);
  const [saved, setSaved] = useState(false);

  const fileRef = useRef<HTMLInputElement | null>(null);

  const handleSelectRole = (role: ProfileRole) => {
    setSelectedRole(role);
    setNameInput(profiles[role].name);
    setCodeInput(profiles[role].code);
    setSaved(false);
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const url = await resizePhoto(file);
      onUpdateProfile(selectedRole, {photo: url});
      setSaved(true);
    } catch {
      // Ignore error
    } finally {
      e.target.value = '';
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateAppName(appNameDraft);
    const cleanName = nameInput.trim();
    const cleanCode = codeInput.replace(/\D/g, '');
    onUpdateProfile(selectedRole, {
      ...(cleanName ? {name: cleanName} : {}),
      ...(cleanCode ? {code: cleanCode} : {}),
    });
    setSaved(true);
    window.setTimeout(() => setSaved(false), 1800);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#E0E5EC]/75 backdrop-blur-sm p-3">
      <div
        dir="rtl"
        className="glass-panel flex h-[300px] w-[320px] sm:h-[330px] sm:w-[400px] flex-col justify-between overflow-hidden rounded-[20px] p-4 text-slate-800 animate-fade-slide-up"
      >
        <div className="flex shrink-0 items-center justify-between pb-2">
          <span className="text-xs sm:text-sm font-extrabold text-slate-800">الإعدادات</span>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="glass-btn flex h-7 w-7 items-center justify-center rounded-full text-slate-700 hover:text-red-600"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Profile Selector */}
        <div className="neu-inset grid shrink-0 grid-cols-3 gap-1.5 rounded-[20px] p-1">
          {(['director', 'developer', 'manager'] as ProfileRole[]).map((role) => (
            <button
              key={role}
              type="button"
              onClick={() => handleSelectRole(role)}
              className={`rounded-[16px] py-1 text-[10px] sm:text-xs font-bold transition-all ${
                selectedRole === role
                  ? 'glass-btn-red'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {profiles[role].name}
            </button>
          ))}
        </div>

        <form
          onSubmit={handleSave}
          className="flex flex-1 min-h-0 flex-col justify-between gap-2 overflow-y-auto pt-2"
        >
          <label className="block">
            <span className="block text-[9px] sm:text-[10px] font-bold text-slate-600">
              اسم التطبيق
            </span>
            <input
              type="text"
              value={appNameDraft}
              onChange={(e) => setAppNameDraft(e.target.value)}
              placeholder="اكتب اسم التطبيق هنا..."
              className="glass-input mt-0.5 w-full rounded-[20px] px-3 py-1.5 text-[11px] sm:text-xs font-bold text-slate-800 outline-none"
            />
          </label>

          {/* Photo + Name + Code */}
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              title="بدل التصويرة"
              className="relative shrink-0 rounded-full p-0.5 bg-[#E0E5EC] shadow-[4px_4px_8px_#B8BCC4,-4px_-4px_8px_#FFFFFF] overflow-hidden"
            >
              <img
                src={profiles[selectedRole].photo}
                alt={profiles[selectedRole].name}
                referrerPolicy="no-referrer"
                className="h-10 w-10 sm:h-11 sm:w-11 rounded-full object-cover"
              />
            </button>

            <div className="flex-1 min-w-0 grid grid-cols-2 gap-1.5">
              <label className="block">
                <span className="block text-[9px] sm:text-[10px] font-bold text-slate-600">
                  بدل السمية
                </span>
                <input
                  type="text"
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  className="glass-input mt-0.5 w-full rounded-[20px] px-2.5 py-1 text-[11px] sm:text-xs font-bold text-slate-800 outline-none"
                />
              </label>

              <label className="block">
                <span className="block text-[9px] sm:text-[10px] font-bold text-slate-600">
                  بدل الكود
                </span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={codeInput}
                  onChange={(e) => setCodeInput(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  className="glass-input mt-0.5 w-full rounded-[20px] px-2.5 py-1 font-mono text-[11px] sm:text-xs font-bold text-slate-800 outline-none"
                />
              </label>
            </div>
          </div>

          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="glass-btn flex items-center justify-center gap-1 rounded-[20px] px-3 py-1.5 text-[10px] sm:text-xs font-bold text-slate-800"
            >
              <Upload className="h-3 w-3 text-red-600" />
              <span>بدل التصويرة</span>
            </button>

            <button
              type="submit"
              className="glass-btn-red flex flex-1 items-center justify-center gap-1 rounded-[20px] py-1.5 text-[11px] sm:text-xs font-extrabold"
            >
              <Check className="h-3.5 w-3.5" />
              <span>{saved ? 'تم الحفظ!' : 'حفظ'}</span>
            </button>
          </div>
        </form>

        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          onChange={handleUpload}
          className="hidden"
        />
      </div>
    </div>
  );
};
