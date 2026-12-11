import React, {useMemo, useState} from 'react';
import {
  ArrowRight,
  Calculator,
  Plus,
  Scissors,
  Trash2,
  Wallet,
} from 'lucide-react';
import {STOCK_STEEL_IMAGE} from '../../data/initialData';
import {
  ModelMaterialNeed,
  OvenModel,
  OvenPiece,
  ProfileRole,
  StockMaterial,
} from '../../types';
import {calculateCompteQuote, deriveModelRecipe} from '../../utils/cuttingOptimizer';
import {CuttingOrderSheetModal} from '../CuttingOrderSheetModal';

interface CompteSectionProps {
  models: OvenModel[];
  stock: StockMaterial[];
  onUpdateMaterial: (id: string, patch: Partial<StockMaterial>) => void;
  onAddMaterial: (mat: Omit<StockMaterial, 'id'>) => void;
  onAddRecipeNeed: (modelId: string, need: Omit<ModelMaterialNeed, 'id'>) => void;
  onUpdateRecipeNeed: (
    modelId: string,
    needId: string,
    patch: Partial<ModelMaterialNeed>,
  ) => void;
  onRemoveRecipeNeed: (modelId: string, needId: string) => void;
  onAddPiece: (modelId: string, piece: Omit<OvenPiece, 'id'>) => void;
  onAddNote: (authorRole: ProfileRole, content: string) => void;
  onBack: () => void;
}

export const CompteSection: React.FC<CompteSectionProps> = ({
  models,
  stock,
  onUpdateMaterial,
  onAddMaterial,
  onAddRecipeNeed,
  onUpdateRecipeNeed,
  onRemoveRecipeNeed,
  onAddPiece,
  onAddNote,
  onBack,
}) => {
  const [selectedModelId, setSelectedModelId] = useState<string>(models[0]?.id ?? '');
  const [testQty, setTestQty] = useState<number>(10);
  const [cuttingSheetOpen, setCuttingSheetOpen] = useState(false);

  // Add existing material to model recipe
  const [newMatId, setNewMatId] = useState<string>(stock[0]?.id ?? '');
  const [newQtyPerBatch, setNewQtyPerBatch] = useState<number>(1);
  const [newBatchFours, setNewBatchFours] = useState<number>(1);
  const [newAutoCuts, setNewAutoCuts] = useState<boolean>(false);

  // Quick-add brand new raw material if not in stock yet
  const [showQuickMat, setShowQuickMat] = useState(false);
  const [quickMatName, setQuickMatName] = useState('');
  const [quickMatPrice, setQuickMatPrice] = useState(100);
  const [quickMatBarCm, setQuickMatBarCm] = useState(0);

  // Quick-add cut piece for Cutting Sheet
  const [pieceName, setPieceName] = useState('');
  const [pieceMatId, setPieceMatId] = useState(stock[0]?.id ?? '');
  const [pieceQty, setPieceQty] = useState(2);
  const [pieceCm, setPieceCm] = useState(80);

  const selectedModel = useMemo(
    () => models.find((m) => m.id === selectedModelId) ?? models[0],
    [models, selectedModelId],
  );

  const stockById = useMemo(() => new Map(stock.map((s) => [s.id, s])), [stock]);

  const activeRecipe = useMemo(() => {
    if (!selectedModel) return [];
    return deriveModelRecipe(selectedModel, stock);
  }, [selectedModel, stock]);

  const quote = useMemo(() => {
    if (!selectedModel) return null;
    return calculateCompteQuote(selectedModel, testQty, stock);
  }, [selectedModel, testQty, stock]);

  const handleAddRecipeEntry = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedModel || !newMatId) return;
    onAddRecipeNeed(selectedModel.id, {
      materialId: newMatId,
      qtyPerBatch: Math.max(0.1, Number(newQtyPerBatch)),
      batchFours: Math.max(1, Number(newBatchFours)),
      autoFromCuts: newAutoCuts,
    });
  };

  const handleCreateQuickMaterial = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickMatName.trim()) return;
    onAddMaterial({
      name: quickMatName.trim(),
      photo: STOCK_STEEL_IMAGE,
      line1: quickMatBarCm > 0 ? `القياس: ${quickMatBarCm} cm` : 'مادة أولية للتصنيع',
      line2: `الثمن: ${quickMatPrice} DH`,
      line3: 'مضافة من إعدادات الحساب',
      quantity: 50,
      unitPrice: Math.max(0, Number(quickMatPrice)),
      barLengthCm: Math.max(0, Number(quickMatBarCm)),
      lowThreshold: 10,
    });
    setQuickMatName('');
    setShowQuickMat(false);
  };

  const handleQuickAddCutPiece = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedModel || !pieceName.trim() || !pieceMatId) return;
    const mat = stockById.get(pieceMatId);
    const isBar = mat && mat.barLengthCm > 0 && pieceCm > 0;
    onAddPiece(selectedModel.id, {
      name: pieceName.trim(),
      materialId: pieceMatId,
      quantity: Math.max(1, Number(pieceQty)),
      sizeCm: isBar ? Math.max(1, Number(pieceCm)) : 0,
      sizeLabel: isBar ? `${pieceCm} cm` : 'قطعة كاملة',
    });
    setPieceName('');
  };

  return (
    <div className="space-y-6 animate-fade-slide-up pb-10 text-slate-800">
      {/* Header */}
      <div className="no-print neu-card rounded-[20px] px-4 flex flex-wrap items-center justify-between gap-4 py-3.5">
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
              إعدادات الحساب الأوتوماتيك · COMPTE
            </h2>
            <p className="text-xs sm:text-sm text-slate-600">
              حدد لكل موديل شحال كيحتاج من جعبا، صباغة، طولا، روبيني وأي مادة أخرى + الثمن ديالها
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowQuickMat((v) => !v)}
          className="glass-btn-red flex items-center gap-2 rounded-[20px] px-4 py-3 text-sm font-extrabold min-h-[48px]"
        >
          <Plus className="h-5 w-5" />
          <span>مادة أولية جديدة</span>
        </button>
      </div>

      {/* Quick Create Raw Material */}
      {showQuickMat && (
        <form
          onSubmit={handleCreateQuickMaterial}
          className="no-print rounded-[20px] neu-card p-4 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
        >
          <label className="block">
            <span className="text-xs text-slate-600">اسم المادة الجديدة</span>
            <input
              type="text"
              required
              value={quickMatName}
              onChange={(e) => setQuickMatName(e.target.value)}
              placeholder="مثال: زجاج حراري"
              className="neu-inset mt-1 w-full rounded-[20px] px-3 py-2 text-sm text-slate-800 outline-none"
            />
          </label>
          <label className="block">
            <span className="text-xs text-slate-600">الثمن للوحدة (DH)</span>
            <input
              type="number"
              min={0}
              value={quickMatPrice}
              onChange={(e) => setQuickMatPrice(Number(e.target.value))}
              className="neu-inset mt-1 w-full rounded-[20px] px-3 py-2 text-sm text-slate-800 tabular-nums outline-none"
            />
          </label>
          <label className="block">
            <span className="text-xs text-slate-600">طول البارة cm (أو 0 للقطعة)</span>
            <input
              type="number"
              min={0}
              value={quickMatBarCm}
              onChange={(e) => setQuickMatBarCm(Number(e.target.value))}
              className="neu-inset mt-1 w-full rounded-[20px] px-3 py-2 text-sm text-slate-800 tabular-nums outline-none"
            />
          </label>
          <button
            type="submit"
            className="rounded-[20px] glass-btn-red min-h-[42px] font-extrabold text-sm"
          >
            إضافة للمخزون
          </button>
        </form>
      )}

      {/* Step 1: Select Model to Configure */}
      <section className="no-print rounded-[20px] neu-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-red-600">
            <Wallet className="h-5 w-5" />
            <h3 className="text-base sm:text-lg font-extrabold text-slate-800">
              1. اختر الموديل لضبط المواد والأثمنة ديالو
            </h3>
          </div>
          <select
            value={selectedModel?.id ?? ''}
            onChange={(e) => setSelectedModelId(e.target.value)}
            className="neu-inset rounded-[20px] px-4 py-2.5 text-sm font-extrabold text-red-600 outline-none"
          >
            {models.map((m) => (
              <option key={m.id} value={m.id} className="bg-[#E0E5EC] text-slate-800">
                {m.name}
              </option>
            ))}
          </select>
        </div>

        {/* Recipe Materials Table */}
        {selectedModel && (
          <div className="space-y-4">
            <div className="neu-inset overflow-x-auto rounded-[20px] p-2">
              <table className="w-full text-right text-xs sm:text-sm">
                <thead className="text-slate-600">
                  <tr>
                    <th className="px-3 py-3 font-bold">المادة الأولية</th>
                    <th className="px-3 py-3 font-bold">طريقة الحساب</th>
                    <th className="px-3 py-3 font-bold">الكمية</th>
                    <th className="px-3 py-3 font-bold">لكل X موديل</th>
                    <th className="px-3 py-3 font-bold">ثمن الوحدة (DH)</th>
                    <th className="px-3 py-3 font-bold">حذف</th>
                  </tr>
                </thead>
                <tbody>
                  {activeRecipe.map((need) => {
                    const mat = stockById.get(need.materialId);
                    const isSavedInModel = Boolean(
                      selectedModel.recipe?.some((r) => r.id === need.id),
                    );
                    const canAutoCuts = Boolean(
                      mat &&
                        mat.barLengthCm > 0 &&
                        selectedModel.pieces.some(
                          (p) => p.materialId === mat.id && p.sizeCm > 0,
                        ),
                    );

                    const ensureAndUpdate = (patch: Partial<ModelMaterialNeed>) => {
                      if (isSavedInModel) {
                        onUpdateRecipeNeed(selectedModel.id, need.id, patch);
                      } else {
                        onAddRecipeNeed(selectedModel.id, {
                          materialId: need.materialId,
                          qtyPerBatch: patch.qtyPerBatch ?? need.qtyPerBatch,
                          batchFours: patch.batchFours ?? need.batchFours,
                          autoFromCuts: patch.autoFromCuts ?? need.autoFromCuts,
                        });
                      }
                    };

                    return (
                      <tr key={need.id} className="hover:bg-white/25 transition-colors">
                        <td className="px-3 py-3">
                          <div className="flex items-center gap-2">
                            {mat?.photo && (
                              <img
                                src={mat.photo}
                                alt={mat.name}
                                referrerPolicy="no-referrer"
                                className="h-9 w-9 rounded-[12px] object-cover"
                              />
                            )}
                            <span className="font-bold text-slate-800">{mat?.name ?? '—'}</span>
                          </div>
                        </td>

                        <td className="px-3 py-3">
                          {canAutoCuts ? (
                            <select
                              value={need.autoFromCuts ? 'auto' : 'manual'}
                              onChange={(e) =>
                                ensureAndUpdate({autoFromCuts: e.target.value === 'auto'})
                              }
                              className="neu-btn rounded-[20px] px-2.5 py-1.5 text-xs font-bold text-amber-700 outline-none"
                            >
                              <option value="auto" className="bg-[#E0E5EC] text-slate-800">أوتوماتيك (من التقطيع 600cm)</option>
                              <option value="manual" className="bg-[#E0E5EC] text-slate-800">عدد ثابت يدوي</option>
                            </select>
                          ) : (
                            <span className="text-xs text-slate-500">حسب العدد</span>
                          )}
                        </td>

                        <td className="px-3 py-3">
                          <input
                            type="number"
                            step="0.1"
                            min={0.1}
                            disabled={Boolean(need.autoFromCuts && canAutoCuts)}
                            value={need.qtyPerBatch}
                            onChange={(e) =>
                              ensureAndUpdate({
                                qtyPerBatch: Math.max(0.1, Number(e.target.value)),
                              })
                            }
                            className="neu-inset w-20 rounded-[20px] px-2.5 py-1.5 text-sm font-bold text-slate-800 tabular-nums outline-none disabled:opacity-40"
                          />
                        </td>

                        <td className="px-3 py-3">
                          <input
                            type="number"
                            min={1}
                            disabled={Boolean(need.autoFromCuts && canAutoCuts)}
                            value={need.batchFours}
                            onChange={(e) =>
                              ensureAndUpdate({
                                batchFours: Math.max(1, Number(e.target.value)),
                              })
                            }
                            className="neu-inset w-20 rounded-[20px] px-2.5 py-1.5 text-sm font-bold text-slate-800 tabular-nums outline-none disabled:opacity-40"
                          />
                        </td>

                        <td className="px-3 py-3">
                          {mat && (
                            <input
                              type="number"
                              min={0}
                              value={mat.unitPrice}
                              onChange={(e) =>
                                onUpdateMaterial(mat.id, {
                                  unitPrice: Math.max(0, Number(e.target.value)),
                                })
                              }
                              className="neu-inset w-24 rounded-[20px] px-2.5 py-1.5 text-sm font-extrabold text-red-600 tabular-nums outline-none"
                            />
                          )}
                        </td>

                        <td className="px-3 py-3">
                          {isSavedInModel && (
                            <button
                              type="button"
                              onClick={() => onRemoveRecipeNeed(selectedModel.id, need.id)}
                              className="neu-btn-round flex h-8 w-8 items-center justify-center rounded-full text-red-600"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Add Material to Model Recipe */}
            <form
              onSubmit={handleAddRecipeEntry}
              className="grid grid-cols-1 sm:grid-cols-5 gap-2.5 rounded-[20px] neu-inset p-3.5 items-end"
            >
              <label className="block sm:col-span-2">
                <span className="text-[11px] text-slate-600">إضافة مادة لهاد الموديل</span>
                <select
                  value={newMatId}
                  onChange={(e) => setNewMatId(e.target.value)}
                  className="neu-btn mt-1 w-full rounded-[20px] px-3 py-2 text-xs sm:text-sm font-bold text-slate-800 outline-none"
                >
                  {stock.map((m) => (
                    <option key={m.id} value={m.id} className="bg-[#E0E5EC] text-slate-800">
                      {m.name} ({m.unitPrice} DH)
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="text-[11px] text-slate-600">شحال كيحتاج</span>
                <input
                  type="number"
                  step="0.1"
                  min={0.1}
                  value={newQtyPerBatch}
                  onChange={(e) => setNewQtyPerBatch(Number(e.target.value))}
                  className="neu-btn mt-1 w-full rounded-[20px] px-3 py-2 text-sm font-bold text-slate-800 tabular-nums outline-none"
                />
              </label>

              <label className="block">
                <span className="text-[11px] text-slate-600">لكل (عدد الموديل)</span>
                <input
                  type="number"
                  min={1}
                  value={newBatchFours}
                  onChange={(e) => setNewBatchFours(Number(e.target.value))}
                  className="neu-btn mt-1 w-full rounded-[20px] px-3 py-2 text-sm font-bold text-slate-800 tabular-nums outline-none"
                />
              </label>

              <button
                type="submit"
                onClick={() => setNewAutoCuts(false)}
                className="rounded-[20px] glass-btn-red min-h-[40px] font-extrabold text-xs sm:text-sm"
              >
                + زيادة للموديل
              </button>
            </form>

            {/* Quick Add Cutting Dimension ("عبارة تقطيع") for ورقة القطاع */}
            <form
              onSubmit={handleQuickAddCutPiece}
              className="grid grid-cols-1 sm:grid-cols-5 gap-2.5 rounded-[20px] neu-inset p-3.5 items-end"
            >
              <label className="block">
                <span className="text-[11px] text-slate-600">اسم قطعة التقطيع</span>
                <input
                  type="text"
                  required
                  value={pieceName}
                  onChange={(e) => setPieceName(e.target.value)}
                  placeholder="مثال: Bar 80cm"
                  className="neu-btn mt-1 w-full rounded-[20px] px-3 py-2 text-xs text-slate-800 outline-none"
                />
              </label>
              <label className="block">
                <span className="text-[11px] text-slate-600">المادة</span>
                <select
                  value={pieceMatId}
                  onChange={(e) => setPieceMatId(e.target.value)}
                  className="neu-btn mt-1 w-full rounded-[20px] px-3 py-2 text-xs text-slate-800 outline-none"
                >
                  {stock.map((m) => (
                    <option key={m.id} value={m.id} className="bg-[#E0E5EC] text-slate-800">
                      {m.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="text-[11px] text-slate-600">العدد فالواحد</span>
                <input
                  type="number"
                  min={1}
                  value={pieceQty}
                  onChange={(e) => setPieceQty(Number(e.target.value))}
                  className="neu-btn mt-1 w-full rounded-[20px] px-3 py-2 text-xs text-slate-800 tabular-nums outline-none"
                />
              </label>
              <label className="block">
                <span className="text-[11px] text-slate-600">عبار التقطيع (cm)</span>
                <input
                  type="number"
                  min={0}
                  value={pieceCm}
                  onChange={(e) => setPieceCm(Number(e.target.value))}
                  className="neu-btn mt-1 w-full rounded-[20px] px-3 py-2 text-xs text-slate-800 tabular-nums outline-none"
                />
              </label>
              <button
                type="submit"
                className="neu-btn rounded-[20px] px-3 py-2 text-xs font-extrabold text-slate-800 hover:text-red-600 min-h-[40px]"
              >
                + عبار لورقة القطاع
              </button>
            </form>
          </div>
        )}
      </section>

      {/* Step 2: Live Calculator Preview & Cutting Sheet Test */}
      {quote && (
        <section className="no-print rounded-[20px] neu-card p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-red-600">
              <Calculator className="h-5 w-5" />
              <h3 className="text-base sm:text-lg font-extrabold text-slate-800">
                معاينة الحساب عند المدير ({quote.model.name})
              </h3>
            </div>

            <div className="flex items-center gap-2.5">
              <input
                type="number"
                min={1}
                value={testQty}
                onChange={(e) => setTestQty(Math.max(1, Number(e.target.value)))}
                className="neu-inset w-24 rounded-[20px] px-3 py-2 text-base font-extrabold text-red-600 tabular-nums outline-none text-center"
              />
              <button
                type="button"
                onClick={() => setCuttingSheetOpen(true)}
                className="inline-flex items-center gap-2 rounded-[20px] glass-btn-red px-4 min-h-[42px] font-extrabold text-sm"
              >
                <Scissors className="h-4 w-4" />
                <span>ورقة القطاع</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {quote.costRows.map((r) => (
              <div
                key={r.materialId}
                className="rounded-[20px] neu-inset p-3.5"
              >
                <p className="truncate text-xs font-bold text-slate-600">{r.materialName}</p>
                <p className="mt-1 text-base font-extrabold text-red-600 tabular-nums">
                  {r.neededUnits} {r.unitLabel}
                </p>
                <p className="text-xs font-bold text-emerald-700 tabular-nums">
                  {r.totalPrice.toLocaleString('fr-FR')} DH
                </p>
              </div>
            ))}
          </div>

          <div className="neu-inset flex items-center justify-between rounded-[20px] px-4 py-4">
            <span className="text-sm font-bold text-slate-700">المجموع الكامل:</span>
            <span className="neu-card rounded-[20px] px-4 py-1.5 text-2xl font-extrabold text-red-600 tabular-nums">
              {quote.grandTotalPrice.toLocaleString('fr-FR')} DH
            </span>
          </div>
        </section>
      )}

      {cuttingSheetOpen && quote && (
        <CuttingOrderSheetModal
          report={quote}
          senderRole="developer"
          onSendAsNote={onAddNote}
          onClose={() => setCuttingSheetOpen(false)}
        />
      )}
    </div>
  );
};
