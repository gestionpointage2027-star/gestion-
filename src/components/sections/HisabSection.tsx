import React, {useMemo, useState} from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Factory,
  MinusCircle,
  PaintBucket,
  Printer,
  Scissors,
  Wallet,
} from 'lucide-react';
import {ModelCategory, OvenModel, StockMaterial} from '../../types';
import {calculateHisabReport} from '../../utils/cuttingOptimizer';
import {SmartMultiCalculator} from '../SmartMultiCalculator';

interface HisabSectionProps {
  categories?: ModelCategory[];
  models: OvenModel[];
  stock: StockMaterial[];
  totalFoursBuilt: number;
  canDeductStock: boolean;
  onDeductStock: (deductions: Record<string, number>, foursBuiltCount: number) => void;
  onAddModel?: (model: Omit<OvenModel, 'id'>) => void;
  onUpdateModel?: (id: string, patch: Partial<OvenModel>) => void;
  onDeleteModel?: (id: string) => void;
  onBack: () => void;
}

export const HisabSection: React.FC<HisabSectionProps> = ({
  categories = [{id: 'mcat-1', name: 'فران'}],
  models,
  stock,
  totalFoursBuilt,
  canDeductStock,
  onDeductStock,
  onAddModel,
  onUpdateModel,
  onDeleteModel,
  onBack,
}) => {
  const [calcMode, setCalcMode] = useState<'smart' | 'single'>('smart');
  const [selectedModelId, setSelectedModelId] = useState(models[0]?.id ?? '');
  const [quantity, setQuantity] = useState(150);
  const [deductedNotice, setDeductedNotice] = useState(false);

  const report = useMemo(() => {
    const model = models.find((m) => m.id === selectedModelId) ?? models[0];
    if (!model) return null;
    return calculateHisabReport(model, Math.max(1, quantity), stock);
  }, [models, selectedModelId, quantity, stock]);

  // Manager Dashboard metrics
  const totalStockValue = stock.reduce((sum, s) => sum + s.quantity * s.unitPrice, 0);
  const lowStockItems = stock.filter((s) => s.quantity <= s.lowThreshold);

  const handleDeduct = () => {
    if (!canDeductStock || !report) return;
    onDeductStock(report.materialDeductions, report.quantity);
    setDeductedNotice(true);
  };

  const handlePrint = () => {
    window.print();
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
              HISAB / CALCULATION · حساب الإنتاج والورقة
            </h2>
            <p className="text-xs sm:text-sm text-slate-600">
              حساب المواد، ورقة التقطيع (600cm بدون ضياع)، ورقة الصباغة، ولوحة المدير
            </p>
          </div>
        </div>

        <div className="neu-inset flex items-center gap-1.5 rounded-[20px] p-1.5">
          <button
            type="button"
            onClick={() => setCalcMode('smart')}
            className={`rounded-[20px] px-3.5 py-2 text-xs sm:text-sm font-black transition-all ${
              calcMode === 'smart' ? 'neu-btn text-red-600' : 'text-slate-600 hover:text-slate-800'
            }`}
          >
            Smart Calculatrice (عدة موديلات)
          </button>
          <button
            type="button"
            onClick={() => setCalcMode('single')}
            className={`rounded-[20px] px-3.5 py-2 text-xs sm:text-sm font-black transition-all ${
              calcMode === 'single' ? 'neu-btn text-red-600' : 'text-slate-600 hover:text-slate-800'
            }`}
          >
            War9a (موديل واحد)
          </button>
        </div>
      </div>

      {calcMode === 'smart' ? (
        <SmartMultiCalculator
          categories={categories}
          models={models}
          stock={stock}
          hidePrices={false}
          activeRole="developer"
          onAddModel={onAddModel}
          onUpdateModel={onUpdateModel}
          onDeleteModel={onDeleteModel}
        />
      ) : (
        <>

      {/* Manager Dashboard (Total Stock Value, Low Stock Alerts, Total Fours Built) */}
      <section className="no-print grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-[20px] neu-card p-5">
          <div className="flex items-center gap-2 text-red-600">
            <Wallet className="h-5 w-5" />
            <span className="text-xs font-bold text-slate-600">قيمة المخزون الإجمالية</span>
          </div>
          <p className="mt-2 text-2xl sm:text-3xl font-extrabold text-slate-800 tabular-nums">
            {totalStockValue.toLocaleString('fr-FR')} DH
          </p>
          <p className="mt-1 text-xs text-slate-500">{stock.length} مادة مسجلة في المخزون</p>
        </div>

        <div className="rounded-[20px] neu-card p-5">
          <div className="flex items-center gap-2 text-amber-700">
            <AlertTriangle className="h-5 w-5" />
            <span className="text-xs font-bold text-slate-600">تنبيهات نقص المخزون</span>
          </div>
          <p className="mt-2 text-2xl sm:text-3xl font-extrabold text-amber-700 tabular-nums">
            {lowStockItems.length}
          </p>
          <p className="mt-1 text-xs text-slate-500 truncate">
            {lowStockItems.length === 0
              ? 'جميع المواد في مستوى جيد'
              : lowStockItems.map((i) => i.name).join(' · ')}
          </p>
        </div>

        <div className="rounded-[20px] neu-card p-5">
          <div className="flex items-center gap-2 text-emerald-700">
            <Factory className="h-5 w-5" />
            <span className="text-xs font-bold text-slate-600">مجموع الأفران المصنوعة</span>
          </div>
          <p className="mt-2 text-2xl sm:text-3xl font-extrabold text-emerald-700 tabular-nums">
            {totalFoursBuilt.toLocaleString('fr-FR')} Four
          </p>
          <p className="mt-1 text-xs text-slate-500">إنتاج الورشة التراكمي</p>
        </div>
      </section>

      {/* Auto-Calculating Model + Quantity Selector (No Calculer Button) */}
      <section className="no-print rounded-[20px] neu-card p-5 sm:p-6">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
          <label className="md:col-span-6 block">
            <span className="text-xs font-bold text-slate-600">اختر الموديل (Model)</span>
            <select
              value={selectedModelId}
              onChange={(e) => {
                setDeductedNotice(false);
                setSelectedModelId(e.target.value);
              }}
              className="neu-inset mt-1.5 w-full rounded-[20px] px-4 py-3.5 text-base font-bold text-slate-800 outline-none"
            >
              {models.map((m) => (
                <option key={m.id} value={m.id} className="bg-[#E0E5EC] text-slate-800">
                  {m.name}
                </option>
              ))}
            </select>
          </label>

          <div className="md:col-span-6">
            <label className="block">
              <span className="text-xs font-bold text-slate-600">
                الكمية المطلوبة (تحديث تلقائي)
              </span>
              <input
                type="number"
                min={1}
                max={10000}
                value={quantity}
                onChange={(e) => {
                  setDeductedNotice(false);
                  setQuantity(Math.max(1, Number(e.target.value)));
                }}
                className="neu-inset mt-1.5 w-full rounded-[20px] px-4 py-3.5 text-lg font-extrabold text-red-600 tabular-nums outline-none"
              />
            </label>
            <div className="mt-2.5 flex gap-2">
              {[50, 150, 300].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    setDeductedNotice(false);
                    setQuantity(preset);
                  }}
                  className={`flex-1 rounded-[20px] py-1.5 text-xs font-bold transition-all tabular-nums ${
                    quantity === preset
                      ? 'neu-pressed text-red-600'
                      : 'neu-btn text-slate-700 hover:text-red-600'
                  }`}
                >
                  {preset} Four
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* PRINTABLE SHEET: WAR9A */}
      {report && (
        <div className="print-only-sheet space-y-6 neu-card rounded-[20px] p-5 sm:p-8">
          {/* War9a Header + Actions */}
          <div className="flex flex-wrap items-center justify-between gap-4 pb-3 pt-1">
            <div>
              <p className="text-xs font-bold text-red-600 uppercase">
                WAR9A · ورقة التصنيع والتقطيع
              </p>
              <h3 className="mt-1 text-2xl font-extrabold text-slate-800" dir="auto">
                {report.model.name} — {report.quantity} Four
              </h3>
              <p className="mt-0.5 text-xs text-slate-500">
                التاريخ: {new Date().toLocaleDateString('fr-FR')}
              </p>
            </div>

            <div className="no-print flex flex-wrap items-center gap-3">
              {canDeductStock && (
                <button
                  type="button"
                  onClick={handleDeduct}
                  className="neu-btn inline-flex items-center gap-2 rounded-[20px] px-5 py-3 text-sm font-extrabold text-emerald-700 min-h-[48px]"
                >
                  <MinusCircle className="h-5 w-5" />
                  <span>N9es men Stock · نقص من المخزون</span>
                </button>
              )}

              <button
                type="button"
                onClick={handlePrint}
                className="neu-btn inline-flex items-center gap-2 rounded-[20px] px-5 py-3 text-sm font-extrabold text-slate-800 hover:text-red-600 min-h-[48px]"
              >
                <Printer className="h-5 w-5" />
                <span>Print · طباعة الورقة</span>
              </button>
            </div>
          </div>

          {deductedNotice && (
            <div className="no-print neu-inset flex items-center gap-2 rounded-[20px] px-4 py-3 text-sm font-bold text-emerald-700">
              <CheckCircle2 className="h-5 w-5 shrink-0" />
              <span>
                تم خصم الكمية من المخزون بنجاح وإضافة {report.quantity} فرن إلى مجموع الإنتاج!
              </span>
            </div>
          )}

          {/* a) TABLE: Piece | Qty per Four | Total Needed | In Stock | Remaining | Need to Buy */}
          <section className="style-topo-divider pt-5">
            <h4 className="mb-3 text-base sm:text-lg font-extrabold text-slate-800">
              أ) جدول القطع والمواد المطلوبة
            </h4>
            <div className="neu-inset overflow-x-auto rounded-[20px] p-2">
              <table className="w-full text-right text-xs sm:text-sm">
                <thead className="text-slate-600">
                  <tr>
                    <th className="px-3.5 py-3 font-bold">القطعة (Piece)</th>
                    <th className="px-3.5 py-3 font-bold">للـفرن (Qty/Four)</th>
                    <th className="px-3.5 py-3 font-bold">المطلوب (Total Needed)</th>
                    <th className="px-3.5 py-3 font-bold">في المخزون (In Stock)</th>
                    <th className="px-3.5 py-3 font-bold">الباقي (Remaining)</th>
                    <th className="px-3.5 py-3 font-bold">خصنا نشريو (Need to Buy)</th>
                  </tr>
                </thead>
                <tbody>
                  {report.rows.map((row, idx) => (
                    <tr key={idx} className="hover:bg-white/25 transition-colors">
                      <td className="px-3.5 py-3">
                        <p className="font-bold text-slate-800" dir="auto">
                          {row.pieceName}
                        </p>
                        <p className="text-[11px] text-slate-500">{row.materialName}</p>
                      </td>
                      <td className="px-3.5 py-3 font-mono font-bold text-slate-700 tabular-nums">
                        {row.qtyPerFour}
                      </td>
                      <td className="px-3.5 py-3 font-mono font-bold text-red-600 tabular-nums">
                        {row.totalPiecesNeeded.toLocaleString('fr-FR')} قطعة
                        <span className="block text-[11px] text-slate-500">
                          {row.barsOrUnitsNeeded} {row.unitLabel}
                        </span>
                      </td>
                      <td className="px-3.5 py-3 font-mono font-bold text-slate-800 tabular-nums">
                        {row.inStock}
                      </td>
                      <td className="px-3.5 py-3 font-mono font-bold text-emerald-700 tabular-nums">
                        {row.remainingAfter}
                      </td>
                      <td className="px-3.5 py-3 font-mono font-extrabold tabular-nums">
                        {row.needToBuy > 0 ? (
                          <span className="text-red-600">+{row.needToBuy} شراء</span>
                        ) : (
                          <span className="text-emerald-700">كافي (0)</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* b) CUTTING SHEET: War9at Ta9ti3 */}
          <section className="style-topo-divider pt-5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-2 text-red-600">
                <Scissors className="h-5 w-5" />
                <h4 className="text-base sm:text-lg font-extrabold text-slate-800">
                  ب) War9at Ta9ti3 · ورقة التقطيع (بارات 600 cm بدون ضياع)
                </h4>
              </div>
              <div className="text-xs font-bold text-slate-600 tabular-nums">
                مجموع البارات: <span className="text-red-600">{report.totalBars600Used}</span>{' '}
                بارة · إجمالي الضياع: {report.totalWasteCm} cm
              </div>
            </div>

            <div className="space-y-3.5">
              {report.cuttingPatterns.map((pattern, pIdx) => (
                <div
                  key={pattern.patternKey}
                  className="rounded-[20px] neu-inset p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                    <div className="flex items-center gap-2">
                      <span className="neu-btn rounded-[20px] px-3 py-1 text-xs font-extrabold text-red-600 tabular-nums">
                        Bar {pIdx + 1} × {pattern.barCount} بارة
                      </span>
                      <span className="text-sm font-bold text-slate-800" dir="auto">
                        {pattern.materialName}
                      </span>
                    </div>
                    <div className="text-xs font-mono font-bold tabular-nums">
                      <span className="text-emerald-700">المستعمل: {pattern.usedCm} cm</span>
                      {' · '}
                      <span className="text-amber-700">الضياع (Chute): {pattern.wasteCm} cm</span>
                    </div>
                  </div>

                  {/* Visual 600cm Bar Diagram */}
                  <div
                    className="style-stippled-bar-track flex h-7 w-full overflow-hidden rounded-[20px] p-0.5"
                    dir="ltr"
                  >
                    {pattern.cuts.map((c, cIdx) => {
                      const pct = ((c.lengthCm * c.count) / 600) * 100;
                      return (
                        <div
                          key={cIdx}
                          style={{width: `${pct}%`, backgroundColor: c.color}}
                          title={`${c.count}x ${c.label} (${c.lengthCm}cm)`}
                          className="flex items-center justify-center border-r border-[#E0E5EC] text-[10px] font-extrabold text-slate-950 truncate px-1"
                        >
                          {c.count}×{c.lengthCm}
                        </div>
                      );
                    })}
                    {pattern.wasteCm > 0 && (
                      <div
                        style={{width: `${(pattern.wasteCm / 600) * 100}%`}}
                        className="flex items-center justify-center bg-slate-300/60 text-[9px] text-slate-700"
                      />
                    )}
                  </div>

                  {/* Text breakdown */}
                  <p className="mt-2.5 text-xs sm:text-sm text-slate-700" dir="ltr">
                    {pattern.cuts.map((c) => `${c.count}× ${c.label} (${c.lengthCm}cm)`).join(' + ')}{' '}
                    = <strong className="text-red-600">{pattern.usedCm}cm</strong> (waste{' '}
                    <strong>{pattern.wasteCm}cm</strong>)
                  </p>
                  <p className="mt-1 text-xs text-emerald-700 font-semibold">{pattern.reusableNote}</p>
                </div>
              ))}
            </div>
          </section>

          {/* c) PAINT SHEET: War9at Sbagha */}
          <section className="style-topo-divider pt-5">
            <div className="flex items-center gap-2 text-red-600 mb-3">
              <PaintBucket className="h-5 w-5" />
              <h4 className="text-base sm:text-lg font-extrabold text-slate-800">
                ج) War9at Sbagha · ورقة الصباغة (1 Stl = 12 Four)
              </h4>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 rounded-[20px] neu-inset p-4">
              <div>
                <p className="text-xs text-slate-600">السطولة المطلوبة (Stl)</p>
                <p className="mt-1 text-2xl font-extrabold text-red-600 tabular-nums">
                  {report.paint.stlPer12Fours} Stl
                </p>
                <p className="text-[11px] text-slate-500 tabular-nums">
                  الحساب الدقيق: {report.paint.exactStl} stl
                </p>
              </div>

              <div>
                <p className="text-xs text-slate-600">مجموع اللترات (Liters)</p>
                <p className="mt-1 text-2xl font-extrabold text-slate-800 tabular-nums">
                  {report.paint.totalLiters} L
                </p>
                <p className="text-[11px] text-slate-500">15 لتر لكل سطل</p>
              </div>

              <div>
                <p className="text-xs text-slate-600">المتوفر في المخزون</p>
                <p className="mt-1 text-2xl font-extrabold text-emerald-700 tabular-nums">
                  {report.paint.inStockStl} Stl
                </p>
              </div>

              <div>
                <p className="text-xs text-slate-600">خصنا نشريو (Sbagha)</p>
                <p
                  className={`mt-1 text-2xl font-extrabold tabular-nums ${
                    report.paint.needToBuyStl > 0 ? 'text-red-600' : 'text-emerald-700'
                  }`}
                >
                  {report.paint.needToBuyStl > 0
                    ? `+${report.paint.needToBuyStl} Stl`
                    : 'كافي (0)'}
                </p>
              </div>
            </div>
          </section>
        </div>
      )}
        </>
      )}
    </div>
  );
};
