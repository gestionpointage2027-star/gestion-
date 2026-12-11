import React, {useMemo, useState} from 'react';
import {Check, Layers, Plus, Ruler, Trash2, X} from 'lucide-react';
import {MODEL_FOUR_803LA45_IMAGE} from '../data/initialData';
import {ModelCategory, OvenModel, OvenPiece, StockMaterial} from '../types';

interface DraftPiece {
  id: string;
  name: string;
  sizeCm: number;
  quantity: number;
  materialId: string;
}

interface DynamicModuleModalProps {
  categories: ModelCategory[];
  stock: StockMaterial[];
  hidePrices?: boolean;
  editingModel?: OvenModel | null;
  onSaveNew?: (model: Omit<OvenModel, 'id'>) => void;
  onSaveEdit?: (id: string, patch: Partial<OvenModel>) => void;
  onDeleteModel?: (id: string) => void;
  onClose: () => void;
}

export const DynamicModuleModal: React.FC<DynamicModuleModalProps> = ({
  categories,
  stock,
  hidePrices = false,
  editingModel = null,
  onSaveNew,
  onSaveEdit,
  onDeleteModel,
  onClose,
}) => {
  const barMaterials = useMemo(
    () => stock.filter((s) => s.barLengthCm > 0),
    [stock],
  );
  const defaultBarMatId = barMaterials[0]?.id ?? stock[0]?.id ?? 'mat-jaaba-20';

  const [name, setName] = useState(editingModel?.name ?? '');
  const [categoryId, setCategoryId] = useState(
    editingModel?.categoryId ?? categories[0]?.id ?? 'mcat-1',
  );
  const [priceText, setPriceText] = useState(
    editingModel?.unitPrice && editingModel.unitPrice > 0
      ? String(editingModel.unitPrice)
      : '',
  );
  const [pieces, setPieces] = useState<DraftPiece[]>(() => {
    if (editingModel && editingModel.pieces.length > 0) {
      return editingModel.pieces.map((p) => ({
        id: p.id,
        name: p.name,
        sizeCm: p.sizeCm,
        quantity: p.quantity,
        materialId: p.materialId || defaultBarMatId,
      }));
    }
    return [
      {
        id: `dp-${Date.now()}-1`,
        name: 'عبارة 1',
        sizeCm: 60,
        quantity: 2,
        materialId: defaultBarMatId,
      },
    ];
  });
  const [confirmDelete, setConfirmDelete] = useState(false);

  const handleAddPieceRow = () => {
    setPieces((prev) => [
      ...prev,
      {
        id: `dp-${Date.now()}-${prev.length + 1}`,
        name: `عبارة ${prev.length + 1}`,
        sizeCm: 48,
        quantity: 1,
        materialId: prev[prev.length - 1]?.materialId || defaultBarMatId,
      },
    ]);
  };

  const handleUpdatePiece = (id: string, patch: Partial<DraftPiece>) => {
    setPieces((prev) => prev.map((p) => (p.id === id ? {...p, ...patch} : p)));
  };

  const handleRemovePiece = (id: string) => {
    setPieces((prev) => (prev.length <= 1 ? prev : prev.filter((p) => p.id !== id)));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedName = name.trim();
    if (!cleanedName) return;

    const validPieces: OvenPiece[] = pieces
      .filter((p) => p.sizeCm >= 0 && p.quantity > 0)
      .map((p, idx) => {
        const safeCm = Math.max(0, Number(p.sizeCm) || 0);
        const safeQty = Math.max(1, Math.floor(Number(p.quantity) || 1));
        return {
          id: p.id.startsWith('dp-') ? `p-${Date.now()}-${idx}` : p.id,
          name: p.name.trim() || `قطعة ${safeCm}cm`,
          materialId: p.materialId || defaultBarMatId,
          quantity: safeQty,
          sizeCm: safeCm,
          sizeLabel: safeCm > 0 ? `${safeCm} cm` : 'قطعة كاملة',
        };
      });

    if (validPieces.length === 0) return;

    const parsedPrice = Number(priceText);
    const hasExplicitPrice = !hidePrices && Number.isFinite(parsedPrice) && parsedPrice > 0;

    if (editingModel && onSaveEdit) {
      onSaveEdit(editingModel.id, {
        name: cleanedName,
        categoryId: categoryId || editingModel.categoryId,
        unitPrice: hasExplicitPrice ? parsedPrice : undefined,
        skipStockPrice: editingModel.skipStockPrice ?? (!hasExplicitPrice && !editingModel.recipe?.length),
        pieces: validPieces,
      });
      onClose();
      return;
    }

    if (onSaveNew) {
      const maxLen = validPieces.reduce((m, p) => Math.max(m, p.sizeCm), 80);
      onSaveNew({
        categoryId: categoryId || categories[0]?.id || 'mcat-1',
        name: cleanedName,
        description: `${validPieces.length} عبارات`,
        photo: MODEL_FOUR_803LA45_IMAGE,
        unitPrice: hasExplicitPrice ? parsedPrice : undefined,
        skipStockPrice: !hasExplicitPrice,
        dimensions: {
          width: Math.min(200, Math.max(30, maxLen)),
          depth: 45,
          height: 100,
        },
        pieces: validPieces,
        assemblyOrder: ['1. تقطيع العبارات 600cm', '2. التجميع واللحام'],
      });
      onClose();
    }
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[90] flex items-center justify-center bg-[#E0E5EC]/75 backdrop-blur-sm p-3 sm:p-5 overflow-y-auto"
    >
      <div
        dir="rtl"
        onClick={(e) => e.stopPropagation()}
        className="neu-card w-full max-w-2xl rounded-[20px] p-4 sm:p-6 text-slate-800 animate-fade-slide-up my-auto max-h-[92vh] overflow-y-auto smooth-scroll"
      >
        <div className="flex items-center justify-between gap-3 mb-4 pb-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <Ruler className="h-5 w-5 text-red-600 shrink-0" />
            <h3 className="style-thermal-title text-lg sm:text-xl font-black truncate">
              {editingModel
                ? `تعديل الموديل: ${editingModel.name}`
                : '+ Zid Module Jdid + b l3barat dyalo'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="neu-btn-round flex h-10 w-10 items-center justify-center rounded-full text-slate-700 hover:text-red-600 shrink-0"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs font-extrabold text-slate-700">
                سمية الموديل (مثال: Fran, Fourneau, Meqla...)
              </span>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="كتب سمية الموديل..."
                className="neu-inset mt-1 w-full rounded-[20px] px-3.5 py-3 text-base font-extrabold text-slate-800 outline-none"
              />
            </label>

            <label className="block">
              <span className="text-xs font-extrabold text-slate-700">الكاتيكوري</span>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="neu-inset mt-1 w-full rounded-[20px] px-3.5 py-3 text-sm font-bold text-slate-800 outline-none"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id} className="bg-[#E0E5EC] text-slate-800">
                    {cat.name}
                  </option>
                ))}
              </select>
            </label>

            {!hidePrices && (
              <label className="block sm:col-span-2">
                <span className="text-xs font-extrabold text-slate-700">
                  ثمن الموديل للواحد (DH) — اختياري (خليه خاوي إلا ما بغيتيش الثمن)
                </span>
                <input
                  type="number"
                  min={0}
                  step="1"
                  value={priceText}
                  onChange={(e) => setPriceText(e.target.value)}
                  placeholder="مثال: 450 (اختياري)"
                  className="neu-inset mt-1 w-full rounded-[20px] px-3.5 py-2.5 text-sm font-bold text-red-600 tabular-nums outline-none"
                />
              </label>
            )}
          </div>

          {/* Pieces List: Piece Name + Length (cm) + Quantity per 1 unit */}
          <div className="neu-inset rounded-[20px] p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Layers className="h-4 w-4 text-red-600" />
                <span className="text-sm font-extrabold text-slate-800">
                  العبارات والقطع ديال 1 موديل ({pieces.length})
                </span>
              </div>

              <button
                type="button"
                onClick={handleAddPieceRow}
                className="glass-btn-red inline-flex items-center gap-1.5 rounded-[20px] px-3.5 py-2 text-xs font-extrabold min-h-[40px]"
              >
                <Plus className="h-4 w-4" />
                <span>+ Zid 9t3a</span>
              </button>
            </div>

            <div className="space-y-3">
              {pieces.map((p, idx) => (
                <div
                  key={p.id}
                  className="neu-card grid grid-cols-1 sm:grid-cols-12 gap-2.5 rounded-[20px] p-3 items-end"
                >
                  <label className="sm:col-span-4 block">
                    <span className="text-[11px] font-bold text-slate-600">
                      اسم القطعة #{idx + 1}
                    </span>
                    <input
                      type="text"
                      required
                      value={p.name}
                      onChange={(e) => handleUpdatePiece(p.id, {name: e.target.value})}
                      placeholder="مثال: Cadre / Rejl"
                      className="neu-inset mt-1 w-full rounded-[20px] px-3 py-2 text-xs sm:text-sm font-bold text-slate-800 outline-none"
                    />
                  </label>

                  <label className="sm:col-span-3 block">
                    <span className="text-[11px] font-bold text-amber-700">
                      العبار (cm)
                    </span>
                    <input
                      type="number"
                      min={0}
                      max={600}
                      step="0.5"
                      required
                      value={p.sizeCm}
                      onChange={(e) =>
                        handleUpdatePiece(p.id, {sizeCm: Math.max(0, Number(e.target.value))})
                      }
                      className="neu-inset mt-1 w-full rounded-[20px] px-3 py-2 text-sm font-mono font-black text-slate-800 tabular-nums outline-none"
                    />
                  </label>

                  <label className="sm:col-span-2 block">
                    <span className="text-[11px] font-bold text-slate-600">
                      العدد فـ 1
                    </span>
                    <input
                      type="number"
                      min={1}
                      max={200}
                      required
                      value={p.quantity}
                      onChange={(e) =>
                        handleUpdatePiece(p.id, {
                          quantity: Math.max(1, Math.floor(Number(e.target.value) || 1)),
                        })
                      }
                      className="neu-inset mt-1 w-full rounded-[20px] px-3 py-2 text-sm font-mono font-black text-red-600 tabular-nums outline-none"
                    />
                  </label>

                  <label className="sm:col-span-2 block">
                    <span className="text-[11px] font-bold text-slate-600">البارة</span>
                    <select
                      value={p.materialId}
                      onChange={(e) => handleUpdatePiece(p.id, {materialId: e.target.value})}
                      className="neu-inset mt-1 w-full rounded-[20px] px-2.5 py-2 text-xs font-bold text-slate-800 outline-none"
                    >
                      {barMaterials.map((m) => (
                        <option key={m.id} value={m.id} className="bg-[#E0E5EC] text-slate-800">
                          {m.name}
                        </option>
                      ))}
                    </select>
                  </label>

                  <div className="sm:col-span-1 flex justify-end">
                    <button
                      type="button"
                      disabled={pieces.length <= 1}
                      onClick={() => handleRemovePiece(p.id)}
                      aria-label="حذف القطعة"
                      className="neu-btn-round flex h-9 w-9 items-center justify-center rounded-full text-red-600 disabled:opacity-30"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Save & Delete Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              type="submit"
              className="glass-btn-red flex flex-1 sm:flex-none items-center justify-center gap-2 rounded-[20px] px-6 py-3 text-sm sm:text-base font-black min-h-[50px]"
            >
              <Check className="h-5 w-5" />
              <span>{editingModel ? 'حفظ التعديلات' : 'حفظ الموديل الجديد'}</span>
            </button>

            {editingModel && onDeleteModel && (
              !confirmDelete ? (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="glass-btn flex items-center gap-1.5 rounded-[20px] px-4 py-3 text-xs sm:text-sm font-extrabold text-red-600 min-h-[50px]"
                >
                  <Trash2 className="h-4 w-4" />
                  <span>حذف الموديل</span>
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onDeleteModel(editingModel.id);
                      onClose();
                    }}
                    className="neu-pressed rounded-[20px] px-4 py-2.5 text-xs font-black text-red-600 min-h-[44px]"
                  >
                    تأكيد الحذف
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="glass-btn rounded-[20px] px-3 py-2.5 text-xs font-bold min-h-[44px]"
                  >
                    إلغاء
                  </button>
                </div>
              )
            )}
          </div>
        </form>
      </div>
    </div>
  );
};
