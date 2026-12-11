import React, {useEffect, useMemo, useState} from 'react';
import {Layers, Maximize2, Scissors, X} from 'lucide-react';
import {ModelCategory, OvenModel, StockMaterial} from '../../types';
import {calculateCompteQuote} from '../../utils/cuttingOptimizer';
import {CuttingOrderSheetModal} from '../CuttingOrderSheetModal';
import {SmartMultiCalculator} from '../SmartMultiCalculator';

interface ManagerHisabNoPriceSectionProps {
  categories: ModelCategory[];
  models: OvenModel[];
  stock: StockMaterial[];
  onAddModel?: (model: Omit<OvenModel, 'id'>) => void;
  onUpdateModel?: (id: string, patch: Partial<OvenModel>) => void;
  onDeleteModel?: (id: string) => void;
}

export const ManagerHisabNoPriceSection: React.FC<ManagerHisabNoPriceSectionProps> = ({
  categories,
  models,
  stock,
  onAddModel,
  onUpdateModel,
  onDeleteModel,
}) => {
  const [mode, setMode] = useState<'smart' | 'single'>('smart');
  const [selectedCatId, setSelectedCatId] = useState<string>(categories[0]?.id ?? '');

  const modelsInCategory = useMemo(() => {
    if (!selectedCatId) return models;
    const filtered = models.filter((m) => m.categoryId === selectedCatId);
    return filtered.length > 0 ? filtered : models;
  }, [models, selectedCatId]);

  const [selectedModelId, setSelectedModelId] = useState<string>(
    modelsInCategory[0]?.id ?? models[0]?.id ?? '',
  );
  const [quantity, setQuantity] = useState<number>(100);
  const [showMaterials, setShowMaterials] = useState(false);
  const [fullScreenCuttingOpen, setFullScreenCuttingOpen] = useState(false);

  useEffect(() => {
    if (!modelsInCategory.some((m) => m.id === selectedModelId)) {
      setSelectedModelId(modelsInCategory[0]?.id ?? '');
    }
  }, [modelsInCategory, selectedModelId]);

  const selectedModel = useMemo(
    () => models.find((m) => m.id === selectedModelId) ?? modelsInCategory[0] ?? models[0],
    [models, modelsInCategory, selectedModelId],
  );

  const report = useMemo(() => {
    if (!selectedModel) return null;
    return calculateCompteQuote(selectedModel, Math.max(1, quantity), stock);
  }, [selectedModel, quantity, stock]);

  return (
    <div dir="ltr" className="mx-auto max-w-5xl space-y-4 pt-6 animate-fade-slide-up text-slate-800">
      {/* Mode Switcher */}
      <div className="no-print flex justify-center">
        <div className="neu-inset inline-flex items-center gap-1.5 rounded-[20px] p-1.5">
          <button
            type="button"
            onClick={() => setMode('smart')}
            className={`rounded-[20px] px-4 py-2 text-xs sm:text-sm font-black transition-all ${
              mode === 'smart' ? 'neu-btn text-red-600' : 'text-slate-600 hover:text-slate-800'
            }`}
          >
            Smart Calculatrice · Multi-Modèles
          </button>
          <button
            type="button"
            onClick={() => setMode('single')}
            className={`rounded-[20px] px-4 py-2 text-xs sm:text-sm font-black transition-all ${
              mode === 'single' ? 'neu-btn text-red-600' : 'text-slate-600 hover:text-slate-800'
            }`}
          >
            Modèle Unique
          </button>
        </div>
      </div>

      {mode === 'smart' ? (
        <SmartMultiCalculator
          categories={categories}
          models={models}
          stock={stock}
          hidePrices={true}
          activeRole="manager"
          onAddModel={onAddModel}
          onUpdateModel={onUpdateModel}
          onDeleteModel={onDeleteModel}
        />
      ) : (
        <>
          {/* Catégories */}
      <section className="neu-card rounded-[20px] p-4 space-y-2.5">
        <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-600">
          Catégories
        </h2>
        <div className="flex flex-wrap gap-2.5">
          {categories.map((cat) => {
            const active = selectedCatId === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCatId(cat.id)}
                className={`rounded-[20px] px-4 py-2 text-sm font-extrabold min-h-[42px] transition-all ${
                  active ? 'neu-pressed text-red-600' : 'neu-btn text-slate-700 hover:text-red-600'
                }`}
              >
                {cat.name}
              </button>
            );
          })}
        </div>
      </section>

      {/* Modèles */}
      <section className="neu-card rounded-[20px] p-4 space-y-2.5">
        <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-600">
          Modèles
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {modelsInCategory.map((m) => {
            const active = selectedModel?.id === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setSelectedModelId(m.id)}
                className={`group flex flex-col overflow-hidden rounded-[20px] text-left transition-all ${
                  active ? 'neu-pressed' : 'neu-btn'
                }`}
              >
                <img
                  src={m.photo}
                  alt={m.name}
                  referrerPolicy="no-referrer"
                  className="h-20 w-full object-cover"
                />
                <div className="p-2.5">
                  <p
                    className={`truncate text-xs sm:text-sm font-extrabold ${
                      active ? 'text-red-600' : 'text-slate-800'
                    }`}
                    dir="auto"
                  >
                    {m.name}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Total d Four */}
      <section className="neu-card rounded-[20px] p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
          <label className="sm:col-span-5 block">
            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-600">
              Total d Four
            </span>
            <input
              type="number"
              min={1}
              max={10000}
              value={quantity}
              onChange={(e) => setQuantity(Math.max(1, Number(e.target.value)))}
              className="neu-inset mt-1.5 w-full rounded-[20px] px-4 py-2.5 text-2xl font-black text-slate-800 tabular-nums outline-none"
            />
          </label>

          <div className="sm:col-span-7 grid grid-cols-3 gap-2.5">
            {[100, 150, 300].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setQuantity(preset)}
                className={`h-11 rounded-[20px] font-mono text-base font-black tabular-nums transition-all ${
                  quantity === preset ? 'neu-pressed text-red-600' : 'neu-btn text-slate-800'
                }`}
              >
                {preset}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Compact Actions: Matières Premières (Click to Open) + Découpe */}
      {report && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <button
            type="button"
            onClick={() => setShowMaterials(true)}
            className="neu-btn flex items-center justify-between gap-3 rounded-[20px] px-5 py-3.5 text-left"
          >
            <div className="flex items-center gap-3">
              <Layers className="h-5 w-5 text-blue-700" />
              <div>
                <p className="text-sm sm:text-base font-black text-slate-800">
                  Matières Premières
                </p>
                <p className="text-xs font-bold text-slate-600">
                  {report.costRows.length} matériaux
                </p>
              </div>
            </div>
            <Maximize2 className="h-4 w-4 text-red-600" />
          </button>

          <button
            type="button"
            onClick={() => setFullScreenCuttingOpen(true)}
            className="glass-btn-red flex items-center justify-center gap-2 rounded-[20px] px-5 py-3.5 text-sm sm:text-base font-black min-h-[56px]"
          >
            <Scissors className="h-5 w-5" />
            <span>Découpe</span>
          </button>
        </div>
      )}

      {/* Expanded Materials Modal: 100vh NO SCROLL, COMPACT SQUARES, 35px WHITE/RED X */}
      {showMaterials && report && (
        <div className="fixed inset-0 z-[82] flex h-screen w-screen flex-col overflow-hidden bg-[#E0E5EC] p-3 sm:p-5 animate-fade-slide-up">
          <div className="mx-auto flex w-full max-w-4xl shrink-0 items-center justify-between gap-3 pb-3">
            <h3 className="style-thermal-title truncate text-base sm:text-xl font-black">
              Matières Premières · {report.quantity} × {report.model.name}
            </h3>
            <button
              type="button"
              onClick={() => setShowMaterials(false)}
              aria-label="Fermer"
              className="flex h-[35px] w-[35px] shrink-0 items-center justify-center rounded-full bg-white text-red-600 shadow-md transition-transform hover:scale-105 active:scale-95"
            >
              <X className="h-4 w-4 stroke-[2.75]" />
            </button>
          </div>

          <div
            className={`mx-auto grid w-full max-w-4xl flex-1 min-h-0 overflow-hidden auto-rows-fr gap-2.5 sm:gap-4 ${
              report.costRows.length > 4 ? 'grid-cols-2 sm:grid-cols-3' : 'grid-cols-2'
            }`}
          >
            {report.costRows.map((row) => (
              <div
                key={row.materialId}
                className="neu-card flex h-full min-h-0 flex-col items-center justify-center gap-1.5 overflow-hidden rounded-[20px] p-3 text-center"
              >
                <p className="w-full truncate text-xs sm:text-base font-black text-slate-800" dir="auto">
                  {row.materialName}
                </p>
                <p className="neu-inset rounded-[14px] px-3 py-1 font-mono text-sm sm:text-lg font-black text-red-600 tabular-nums">
                  {row.neededUnits} {row.unitLabel}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {fullScreenCuttingOpen && report && (
        <CuttingOrderSheetModal
          report={report}
          senderRole="manager"
          fullScreen
          hidePrices
          onClose={() => setFullScreenCuttingOpen(false)}
        />
      )}
        </>
      )}
    </div>
  );
};
