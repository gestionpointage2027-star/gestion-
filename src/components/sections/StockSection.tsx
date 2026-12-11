import React, {useRef, useState} from 'react';
import {
  ArrowRight,
  Check,
  Edit3,
  Package,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {STOCK_STEEL_IMAGE} from '../../data/initialData';
import {StockMaterial} from '../../types';
import {isStockMaterialProblem} from '../../utils/smartAlerts';

interface StockSectionProps {
  stock: StockMaterial[];
  onAddMaterial: (mat: Omit<StockMaterial, 'id'>) => void;
  onUpdateMaterial: (id: string, patch: Partial<StockMaterial>) => void;
  onDeleteMaterial: (id: string) => void;
  onBack: () => void;
}

function resizePhoto(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const size = 220;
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
        resolve(canvas.toDataURL('image/jpeg', 0.72));
      };
      img.onerror = reject;
      img.src = String(reader.result);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export const StockSection: React.FC<StockSectionProps> = ({
  stock,
  onAddMaterial,
  onUpdateMaterial,
  onDeleteMaterial,
  onBack,
}) => {
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [photo, setPhoto] = useState(STOCK_STEEL_IMAGE);
  const [line1, setLine1] = useState('');
  const [line2, setLine2] = useState('');
  const [line3, setLine3] = useState('');
  const [quantity, setQuantity] = useState(100);
  const [unitPrice, setUnitPrice] = useState(95);
  const [barLengthCm, setBarLengthCm] = useState(600);
  const [lowThreshold, setLowThreshold] = useState(30);

  const fileRef = useRef<HTMLInputElement | null>(null);

  const openAddForm = () => {
    setEditingId(null);
    setName('');
    setPhoto(STOCK_STEEL_IMAGE);
    setLine1('');
    setLine2('');
    setLine3('');
    setQuantity(50);
    setUnitPrice(100);
    setBarLengthCm(600);
    setLowThreshold(25);
    setShowForm(true);
  };

  const openEditForm = (mat: StockMaterial) => {
    setEditingId(mat.id);
    setName(mat.name);
    setPhoto(mat.photo);
    setLine1(mat.line1);
    setLine2(mat.line2);
    setLine3(mat.line3);
    setQuantity(mat.quantity);
    setUnitPrice(mat.unitPrice);
    setBarLengthCm(mat.barLengthCm);
    setLowThreshold(mat.lowThreshold);
    setShowForm(true);
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await resizePhoto(file);
      setPhoto(dataUrl);
    } catch {
      // Ignore error
    } finally {
      e.target.value = '';
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const payload = {
      name: name.trim(),
      photo: photo || STOCK_STEEL_IMAGE,
      line1: line1.trim() || 'القياس: 600 cm',
      line2: line2.trim() || `الثمن: ${unitPrice} DH`,
      line3: line3.trim() || 'مادة أولية للتصنيع',
      quantity: Math.max(0, Number(quantity)),
      unitPrice: Math.max(0, Number(unitPrice)),
      barLengthCm: Math.max(0, Number(barLengthCm)),
      lowThreshold: Math.max(0, Number(lowThreshold)),
    };

    if (editingId) {
      onUpdateMaterial(editingId, payload);
    } else {
      onAddMaterial(payload);
    }
    setShowForm(false);
    setEditingId(null);
  };

  return (
    <div className="space-y-6 animate-fade-slide-up pb-10 text-slate-800">
      {/* Header + Big + Button */}
      <div className="neu-card rounded-[20px] px-4 flex flex-wrap items-center justify-between gap-4 py-3.5">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="neu-btn flex h-12 w-12 items-center justify-center rounded-[20px] text-slate-800 hover:text-red-600 shrink-0"
            aria-label="رجوع"
          >
            <ArrowRight className="h-5 w-5" />
          </button>
          <div>
            <h2 className="style-thermal-title text-xl sm:text-2xl font-extrabold">
              STOCK · المواد الأولية
            </h2>
            <p className="text-xs sm:text-sm text-slate-600">
              إدارة الحديد، النحاس، الطولا، الروبينيات والصباغة ({stock.length} مادة)
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={openAddForm}
          className="glass-btn-red flex items-center gap-2 rounded-[20px] px-5 py-3 text-base font-extrabold min-h-[52px]"
        >
          <Plus className="h-6 w-6 stroke-[2.75]" />
          <span>إضافة مادة جديدة</span>
        </button>
      </div>

      {/* Add / Edit Modal Form */}
      {showForm && (
        <section className="rounded-[20px] neu-card p-5 sm:p-6 animate-fade-slide-up">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2 text-red-600">
              <Package className="h-5 w-5" />
              <h3 className="text-lg font-bold text-slate-800">
                {editingId ? 'تعديل المادة الأولية' : 'إضافة مادة أولية جديدة'}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="neu-btn-round flex h-10 w-10 items-center justify-center rounded-full text-slate-700 hover:text-red-600"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <form onSubmit={handleSave} className="space-y-4">
            <div className="flex flex-wrap items-center gap-4">
              <img
                src={photo}
                alt="معاينة الصورة"
                referrerPolicy="no-referrer"
                className="h-24 w-24 rounded-[20px] object-cover"
              />
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="neu-btn inline-flex items-center gap-2 rounded-[20px] px-4 py-2.5 text-sm font-semibold text-slate-800 hover:text-red-600 min-h-[44px]"
                >
                  <Upload className="h-4 w-4 text-red-600" />
                  <span>رفع صورة المادة</span>
                </button>
                <p className="text-xs text-slate-500">يمكنك اختيار صورة من الهاتف أو الحاسوب</p>
              </div>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                onChange={handlePhotoUpload}
                className="hidden"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <label className="block">
                <span className="text-xs font-semibold text-slate-600">اسم المادة (Name)</span>
                <input
                  type="text"
                  required
                  placeholder="مثال: Jaaba 600 morabba 20x20"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="neu-inset mt-1 w-full rounded-[20px] px-3.5 py-3 text-sm font-bold text-slate-800 outline-none"
                />
              </label>

              <label className="block">
                <span className="text-xs font-semibold text-slate-600">
                  الكمية المتبقية (Ba9i)
                </span>
                <input
                  type="number"
                  step="0.5"
                  min={0}
                  required
                  value={quantity}
                  onChange={(e) => setQuantity(Number(e.target.value))}
                  className="neu-inset mt-1 w-full rounded-[20px] px-3.5 py-3 text-sm font-bold text-red-600 tabular-nums outline-none"
                />
              </label>

              <label className="block">
                <span className="text-xs font-semibold text-slate-600">السطر 1: القياس (Size)</span>
                <input
                  type="text"
                  placeholder="مثال: القياس: 600 cm × 20x20"
                  value={line1}
                  onChange={(e) => setLine1(e.target.value)}
                  className="neu-inset mt-1 w-full rounded-[20px] px-3.5 py-3 text-sm text-slate-800 outline-none"
                />
              </label>

              <label className="block">
                <span className="text-xs font-semibold text-slate-600">
                  السطر 2: النوع والثمن (Type / Price)
                </span>
                <input
                  type="text"
                  placeholder="مثال: حديد صلب · 95 DH"
                  value={line2}
                  onChange={(e) => setLine2(e.target.value)}
                  className="neu-inset mt-1 w-full rounded-[20px] px-3.5 py-3 text-sm text-slate-800 outline-none"
                />
              </label>

              <label className="block sm:col-span-2">
                <span className="text-xs font-semibold text-slate-600">السطر 3: ملاحظة (Note)</span>
                <input
                  type="text"
                  placeholder="مثال: مخصصة للكادر والأرجل"
                  value={line3}
                  onChange={(e) => setLine3(e.target.value)}
                  className="neu-inset mt-1 w-full rounded-[20px] px-3.5 py-3 text-sm text-slate-800 outline-none"
                />
              </label>

              <label className="block">
                <span className="text-xs font-semibold text-slate-600">الثمن للوحدة (DH)</span>
                <input
                  type="number"
                  min={0}
                  value={unitPrice}
                  onChange={(e) => setUnitPrice(Number(e.target.value))}
                  className="neu-inset mt-1 w-full rounded-[20px] px-3.5 py-3 text-sm text-slate-800 tabular-nums outline-none"
                />
              </label>

              <label className="block">
                <span className="text-xs font-semibold text-slate-600">
                  طول البارة (600 لبارة 6m، أو 0 للقطعة)
                </span>
                <input
                  type="number"
                  min={0}
                  value={barLengthCm}
                  onChange={(e) => setBarLengthCm(Number(e.target.value))}
                  className="neu-inset mt-1 w-full rounded-[20px] px-3.5 py-3 text-sm text-slate-800 tabular-nums outline-none"
                />
              </label>
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="submit"
                className="glass-btn-red flex items-center gap-2 rounded-[20px] px-6 py-3 text-sm font-extrabold min-h-[48px]"
              >
                <Check className="h-5 w-5" />
                <span>{editingId ? 'حفظ التعديلات' : 'حفظ المادة في المخزون'}</span>
              </button>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="neu-btn rounded-[20px] px-5 py-3 text-sm font-semibold text-slate-700 min-h-[48px]"
              >
                إلغاء
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Material Cards Grid: Big Photo, Name, 3 Lines, Badge "Ba9i: X" */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {stock.map((mat) => {
          const isLow = isStockMaterialProblem(mat);
          const levelPct = Math.min(100, Math.max(8, Math.round((mat.quantity / Math.max(mat.lowThreshold * 3, 1)) * 100)));
          return (
            <article
              key={mat.id}
              className="relative flex flex-col overflow-hidden rounded-[20px] neu-card transition-transform duration-300 ease-out hover:-translate-y-0.5"
            >
              {isLow && (
                <div
                  aria-hidden="true"
                  className="pulse-red-card-overlay pointer-events-none absolute inset-0 z-20 rounded-[20px]"
                />
              )}
              {/* Big Photo */}
              <div className="relative h-48 w-full overflow-hidden">
                <img
                  src={mat.photo}
                  alt={mat.name}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-black/20" />

                {/* Top Badge: Ba9i: X */}
                <div
                  className={`neu-card absolute top-3 left-3 rounded-[20px] px-3.5 py-1.5 text-sm font-extrabold tabular-nums ${
                    isLow ? 'text-red-600' : 'text-slate-800'
                  }`}
                >
                  Ba9i: {mat.quantity}
                </div>
              </div>

              {/* Card Body: Name + 3 Lines */}
              <div className="flex flex-1 flex-col justify-between p-5">
                <div>
                  <h3 className="text-lg font-extrabold text-slate-800 leading-snug" dir="auto">
                    {mat.name}
                  </h3>
                  <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full style-stippled-bar-track">
                    <div
                      className="h-full rounded-full style-stippled-bar-fill transition-all duration-300"
                      style={{width: `${levelPct}%`}}
                    />
                  </div>
                  <div className="mt-3 space-y-1.5 text-xs sm:text-sm text-slate-600">
                    <p className="truncate">{mat.line1}</p>
                    <p className="truncate text-amber-700 font-semibold">{mat.line2}</p>
                    <p className="line-clamp-2 text-slate-500">{mat.line3}</p>
                  </div>
                </div>

                {/* Big Worker-Friendly Action Buttons */}
                <div className="mt-5 flex items-center gap-2.5 style-topo-divider pt-4">
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateMaterial(mat.id, {
                        quantity: Math.max(0, mat.quantity + 10),
                      })
                    }
                    className="neu-btn flex-1 rounded-[20px] py-2.5 text-xs font-extrabold text-red-600 min-h-[44px]"
                  >
                    +10
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditForm(mat)}
                    className="neu-btn flex h-11 items-center justify-center gap-1.5 rounded-[20px] px-4 text-xs font-bold text-slate-700 hover:text-red-600"
                  >
                    <Edit3 className="h-4 w-4 text-red-600" />
                    <span>تعديل</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteMaterial(mat.id)}
                    aria-label="حذف"
                    className="neu-btn-round flex h-11 w-11 items-center justify-center rounded-full text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};
