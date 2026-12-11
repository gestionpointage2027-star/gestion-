import React, {useRef, useState} from 'react';
import {
  Archive,
  Calculator,
  Camera,
  FolderOpen,
  Minus,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {DossierItem, Worker} from '../../types';

interface DossierModalProps {
  isDeveloper: boolean;
  items: DossierItem[];
  archivedWorkers: Worker[];
  onAddItem: (item: Omit<DossierItem, 'id' | 'createdAt'>) => void;
  onDeleteItem: (id: string) => void;
  onRestoreWorker: (workerId: string) => void;
  onPermanentDeleteWorker: (workerId: string) => void;
  onClose: () => void;
}

function resizePhoto(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const w = 360;
        const h = 240;
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.onerror = reject;
      img.src = String(reader.result);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export const DossierModal: React.FC<DossierModalProps> = ({
  isDeveloper,
  items,
  archivedWorkers,
  onAddItem,
  onDeleteItem,
  onRestoreWorker,
  onPermanentDeleteWorker,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'files' | 'archive'>('files');
  const [mode, setMode] = useState<'none' | 'photo' | 'hisab'>('none');
  const [title, setTitle] = useState('');
  const [photoData, setPhotoData] = useState('');
  const [hisabText, setHisabText] = useState('');
  const fileRef = useRef<HTMLInputElement | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const url = await resizePhoto(file);
      setPhotoData(url);
    } catch {
      // Ignore error
    } finally {
      e.target.value = '';
    }
  };

  const handleSubmitPhoto = (e: React.FormEvent) => {
    e.preventDefault();
    if (!photoData) return;
    onAddItem({
      type: 'photo',
      title: title.trim() || 'صورة ورشة',
      photo: photoData,
    });
    setTitle('');
    setPhotoData('');
    setMode('none');
  };

  const handleSubmitHisab = (e: React.FormEvent) => {
    e.preventDefault();
    if (!hisabText.trim()) return;
    onAddItem({
      type: 'hisab',
      title: title.trim() || 'ورقة حساب',
      hisabText: hisabText.trim(),
    });
    setTitle('');
    setHisabText('');
    setMode('none');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#E0E5EC]/75 backdrop-blur-sm p-3">
      <div
        dir="rtl"
        className="glass-panel flex h-[74vh] w-full max-w-4xl flex-col overflow-hidden rounded-[20px] text-slate-800 animate-fade-slide-up"
      >
        {/* Title Bar */}
        <div className="flex h-12 shrink-0 items-center justify-between px-4 text-slate-800">
          <div className="flex items-center gap-2 min-w-0">
            <FolderOpen className="h-4.5 w-4.5 text-red-600 shrink-0" />
            <span className="truncate text-xs sm:text-sm font-extrabold">
              My Documents · الدوسي ({items.length})
            </span>
          </div>
          <div className="flex items-center gap-2" dir="ltr">
            <button
              type="button"
              onClick={onClose}
              aria-label="تصغير"
              className="glass-btn flex h-7 w-7 items-center justify-center rounded-full"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق"
              className="glass-btn flex h-7 w-7 items-center justify-center rounded-full hover:text-red-600"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Action Toolbar */}
        <div className="flex shrink-0 flex-wrap items-center gap-2 px-4 py-2.5">
          {isDeveloper && (
            <div className="flex items-center gap-2 ml-2">
              <button
                type="button"
                onClick={() => setActiveTab('files')}
                className={`rounded-[20px] px-3.5 py-1.5 text-xs font-extrabold transition-all ${
                  activeTab === 'files' ? 'neu-pressed text-red-600' : 'glass-btn'
                }`}
              >
                الملفات ({items.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('archive')}
                className={`inline-flex items-center gap-1.5 rounded-[20px] px-3.5 py-1.5 text-xs font-extrabold transition-all ${
                  activeTab === 'archive' ? 'neu-pressed text-red-600' : 'glass-btn'
                }`}
              >
                <Archive className="h-3.5 w-3.5" />
                <span>أرشيف العمال ({archivedWorkers.length})</span>
              </button>
            </div>
          )}

          {activeTab === 'files' && (
            <>
              <button
                type="button"
                onClick={() => setMode(mode === 'photo' ? 'none' : 'photo')}
                className="glass-btn-red inline-flex items-center gap-1.5 rounded-[20px] px-3.5 py-1.5 text-xs font-extrabold"
              >
                <Camera className="h-3.5 w-3.5" />
                <span>+ Zid Taswira</span>
              </button>

              <button
                type="button"
                onClick={() => setMode(mode === 'hisab' ? 'none' : 'hisab')}
                className="glass-btn inline-flex items-center gap-1.5 rounded-[20px] px-3.5 py-1.5 text-xs font-extrabold"
              >
                <Calculator className="h-3.5 w-3.5 text-red-600" />
                <span>+ Zid Hisab</span>
              </button>
            </>
          )}
        </div>

        {/* Add Forms */}
        {activeTab === 'files' && mode === 'photo' && (
          <form
            onSubmit={handleSubmitPhoto}
            className="neu-inset mx-4 mb-2 shrink-0 rounded-[20px] p-3 space-y-2"
          >
            <input
              type="text"
              placeholder="عنوان الصورة..."
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="glass-input w-full rounded-[20px] px-3 py-2 text-xs text-slate-800 outline-none"
            />
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="glass-btn inline-flex items-center gap-1.5 rounded-[20px] px-3 py-1.5 text-xs font-bold"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>{photoData ? 'تغيير الصورة' : 'اختر صورة'}</span>
              </button>
              {photoData && (
                <img
                  src={photoData}
                  alt="preview"
                  referrerPolicy="no-referrer"
                  className="h-9 w-12 rounded-xl object-cover shadow"
                />
              )}
              <button
                type="submit"
                disabled={!photoData}
                className="glass-btn-red mr-auto inline-flex items-center gap-1 rounded-[20px] px-3.5 py-1.5 text-xs font-extrabold disabled:opacity-50"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>حفظ</span>
              </button>
            </div>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
            />
          </form>
        )}

        {activeTab === 'files' && mode === 'hisab' && (
          <form
            onSubmit={handleSubmitHisab}
            className="neu-inset mx-4 mb-2 shrink-0 rounded-[20px] p-3 space-y-2"
          >
            <input
              type="text"
              placeholder="عنوان الحساب (مثال: 150 Four Kbir)"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="glass-input w-full rounded-[20px] px-3 py-2 text-xs text-slate-800 outline-none"
            />
            <textarea
              rows={2}
              required
              placeholder="تفاصيل الحساب أو ورقة التقطيع..."
              value={hisabText}
              onChange={(e) => setHisabText(e.target.value)}
              className="glass-input w-full rounded-[20px] px-3 py-2 text-xs text-slate-800 outline-none"
            />
            <button
              type="submit"
              className="glass-btn-red inline-flex items-center gap-1 rounded-[20px] px-3.5 py-1.5 text-xs font-extrabold"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>إضافة الحساب</span>
            </button>
          </form>
        )}

        {/* Inner Folder Content */}
        <div className="flex-1 min-h-0 overflow-y-auto smooth-scroll p-4">
          {activeTab === 'archive' && isDeveloper ? (
            archivedWorkers.length === 0 ? (
              <p className="py-10 text-center text-xs font-bold text-slate-500">
                أرشيف العمال فارغ — أي عامل يمسحو المدير غادي يبان هنا.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {archivedWorkers.map((worker) => (
                  <div
                    key={worker.id}
                    className="glass-card flex flex-col justify-between gap-2.5 rounded-[20px] p-3.5"
                  >
                    <div className="flex items-center gap-2.5">
                      <img
                        src={worker.photo}
                        alt={worker.name}
                        referrerPolicy="no-referrer"
                        className="h-11 w-11 rounded-full object-cover shadow"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-xs font-extrabold text-slate-800">
                          {worker.name}
                        </p>
                        <p className="truncate text-[10px] font-semibold text-slate-600">
                          {worker.machineName}
                        </p>
                        <p className="text-[10px] font-bold text-red-600">
                          تأرشف: {worker.archivedAt ?? '—'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onRestoreWorker(worker.id)}
                        className="glass-btn flex flex-1 items-center justify-center gap-1 rounded-[20px] py-1.5 text-[11px] font-extrabold text-emerald-700"
                      >
                        <RotateCcw className="h-3 w-3" />
                        <span>إرجاع</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onPermanentDeleteWorker(worker.id)}
                        className="glass-btn-red flex items-center justify-center gap-1 rounded-[20px] px-3 py-1.5 text-[11px] font-extrabold"
                      >
                        <Trash2 className="h-3 w-3" />
                        <span>حذف</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )
          ) : items.length === 0 ? (
            <p className="py-10 text-center text-xs font-bold text-slate-500">
              الملف فارغ — أضف تصويرة أو حساب
            </p>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3.5">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="glass-card flex h-[142px] flex-col justify-between overflow-hidden rounded-[20px]"
                >
                  {item.type === 'photo' && item.photo ? (
                    <img
                      src={item.photo}
                      alt={item.title}
                      referrerPolicy="no-referrer"
                      className="h-22 w-full shrink-0 object-cover"
                    />
                  ) : (
                    <div className="neu-inset h-22 shrink-0 overflow-hidden m-1.5 rounded-[14px] p-2">
                      <p className="text-[10px] sm:text-[11px] font-semibold text-slate-700 leading-snug line-clamp-3">
                        {item.hisabText}
                      </p>
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-1 px-2.5 py-1.5">
                    <div className="min-w-0">
                      <p className="truncate text-[10px] font-bold text-slate-800">{item.title}</p>
                      <p className="text-[9px] text-slate-500">{item.createdAt}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteItem(item.id)}
                      aria-label="حذف"
                      className="glass-btn flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-slate-500 hover:text-red-600"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
