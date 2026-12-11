import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Copy,
  Check,
  Edit3,
  Layers,
  Package,
  Plus,
  Printer,
  Ruler,
  Scissors,
  Sparkles,
  Trash2,
  Wallet,
} from 'lucide-react';
import {ModelCategory, OvenModel, ProfileRole, StockMaterial} from '../types';
import {
  optimizeMultiModelCutting,
  SmartTubePatternGroup,
  SmartTubePlan,
} from '../utils/cuttingOptimizer';
import {DynamicModuleModal} from './DynamicModuleModal';

interface SelectionRow {
  rowId: string;
  modelId: string;
  quantity: number;
}

interface SmartMultiCalculatorProps {
  categories: ModelCategory[];
  models: OvenModel[];
  stock: StockMaterial[];
  hidePrices?: boolean;
  activeRole?: ProfileRole;
  onAddModel?: (model: Omit<OvenModel, 'id'>) => void;
  onUpdateModel?: (id: string, patch: Partial<OvenModel>) => void;
  onDeleteModel?: (id: string) => void;
  onAddNote?: (authorRole: ProfileRole, content: string) => void;
}

const ROW_COLORS = [
  '#F97316',
  '#38BDF8',
  '#34D399',
  '#A78BFA',
  '#FB7185',
  '#FACC15',
  '#2DD4BF',
  '#60A5FA',
];

export const SmartMultiCalculator: React.FC<SmartMultiCalculatorProps> = ({
  categories,
  models,
  stock,
  hidePrices = false,
  onAddModel,
  onUpdateModel,
  onDeleteModel,
}) => {
  const [rows, setRows] = useState<SelectionRow[]>(() =>
    models[0]
      ? [{rowId: 'row-init-1', modelId: models[0].id, quantity: 10}]
      : [],
  );
  const [kerfCm, setKerfCm] = useState<number>(0);
  const [mergeAll600Materials, setMergeAll600Materials] = useState<boolean>(false);
  const [selectedTubeNumber, setSelectedTubeNumber] = useState<number>(1);
  const [viewMode, setViewMode] = useState<'tubes' | 'patterns'>('tubes');
  const [moduleModalOpen, setModuleModalOpen] = useState<boolean>(false);
  const [editingModel, setEditingModel] = useState<OvenModel | null>(null);
  const [copiedFlash, setCopiedFlash] = useState<boolean>(false);

  const pendingNewModuleSnapshotRef = useRef<Set<string> | null>(null);

  const modelById = useMemo(() => new Map(models.map((m) => [m.id, m])), [models]);

  // Keep rows valid when models are added, edited, or deleted
  useEffect(() => {
    if (pendingNewModuleSnapshotRef.current) {
      const prevIds = pendingNewModuleSnapshotRef.current;
      const created = models.find((m) => !prevIds.has(m.id));
      if (created) {
        pendingNewModuleSnapshotRef.current = null;
        setRows((prev) => {
          if (prev.length === 0) {
            return [{rowId: `row-${Date.now()}`, modelId: created.id, quantity: 10}];
          }
          return [
            ...prev,
            {rowId: `row-${Date.now()}`, modelId: created.id, quantity: 10},
          ];
        });
        return;
      }
    }

    setRows((prev) => {
      const valid = prev.filter((r) => modelById.has(r.modelId));
      if (valid.length === 0 && models[0]) {
        return [{rowId: `row-${Date.now()}`, modelId: models[0].id, quantity: 10}];
      }
      return valid.length === prev.length ? prev : valid;
    });
  }, [models, modelById]);

  const selections = useMemo(
    () =>
      rows
        .map((r) => {
          const model = modelById.get(r.modelId);
          return model ? {model, quantity: Math.max(1, Math.floor(r.quantity || 1))} : null;
        })
        .filter((x): x is {model: OvenModel; quantity: number} => x !== null),
    [rows, modelById],
  );

  // Check if multiple distinct bar materials exist among selected modules
  const distinctBarMaterialsCount = useMemo(() => {
    const stockById = new Map(stock.map((s) => [s.id, s]));
    const matIds = new Set<string>();
    for (const s of selections) {
      for (const p of s.model.pieces) {
        const mat = stockById.get(p.materialId);
        if (p.sizeCm > 0 && (!mat || mat.barLengthCm > 0)) {
          matIds.add(p.materialId);
        }
      }
    }
    return matIds.size;
  }, [selections, stock]);

  const report = useMemo(
    () =>
      optimizeMultiModelCutting(selections, stock, {
        kerfCm,
        mergeAll600Materials,
      }),
    [selections, stock, kerfCm, mergeAll600Materials],
  );

  // Auto-switch to grouped view if > 60 tubes so huge 500-unit orders stay snappy, still allowing 1-tap toggle to tube-by-tube
  useEffect(() => {
    if (report.totalBars > 60) {
      setViewMode('patterns');
    }
  }, [report.totalBars]);

  useEffect(() => {
    if (report.tubes.length === 0) {
      setSelectedTubeNumber(1);
    } else if (selectedTubeNumber > report.tubes.length) {
      setSelectedTubeNumber(1);
    }
  }, [report.tubes.length, selectedTubeNumber]);

  const activeTube: SmartTubePlan | null = useMemo(() => {
    if (report.tubes.length === 0) return null;
    return (
      report.tubes.find((t) => t.tubeNumber === selectedTubeNumber) ?? report.tubes[0]
    );
  }, [report.tubes, selectedTubeNumber]);

  const handleAddAnotherModel = () => {
    if (models.length === 0) return;
    const usedIds = new Set(rows.map((r) => r.modelId));
    const nextModel = models.find((m) => !usedIds.has(m.id)) ?? models[0];
    setRows((prev) => [
      ...prev,
      {
        rowId: `row-${Date.now()}-${prev.length + 1}`,
        modelId: nextModel.id,
        quantity: 5,
      },
    ]);
  };

  const handleUpdateRow = (rowId: string, patch: Partial<SelectionRow>) => {
    setRows((prev) => prev.map((r) => (r.rowId === rowId ? {...r, ...patch} : r)));
  };

  const handleRemoveRow = (rowId: string) => {
    setRows((prev) => (prev.length <= 1 ? prev : prev.filter((r) => r.rowId !== rowId)));
  };

  const handleOpenNewModuleModal = () => {
    pendingNewModuleSnapshotRef.current = new Set(models.map((m) => m.id));
    setEditingModel(null);
    setModuleModalOpen(true);
  };

  const handleOpenEditModuleModal = (model: OvenModel) => {
    pendingNewModuleSnapshotRef.current = null;
    setEditingModel(model);
    setModuleModalOpen(true);
  };

  const formatTubeBreakdown = (tube: SmartTubePlan | SmartTubePatternGroup) => {
    return tube.cutGroups
      .map((g) => `${g.count}× ${g.lengthCm}cm (${g.moduleName})`)
      .join(' + ');
  };

  const handleCopyPlan = async () => {
    const lines: string[] = [
      `Plan Découpe 600cm — ${selections
        .map((s) => `${s.quantity}× ${s.model.name}`)
        .join(' + ')}`,
      `Total Tubes: ${report.totalBars} | Chat Total: ${report.totalChatCm} cm | Tubes Économisés: ${report.tubesSaved}`,
      ...(!hidePrices && report.hasPrice
        ? [`Total Prix: ${report.totalPrice.toLocaleString('fr-FR')} DH`]
        : []),
      '',
      ...report.tubes.map(
        (t) =>
          `Tube ${t.tubeNumber} (${t.materialName}): ${formatTubeBreakdown(t)} = ${t.usedCm}cm (Chat ${t.chatCm}cm)`,
      ),
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopiedFlash(true);
      window.setTimeout(() => setCopiedFlash(false), 2200);
    } catch {
      // Clipboard blocked in some iframe contexts; fallback print still works
    }
  };

  return (
    <div dir="rtl" className="space-y-5 animate-fade-slide-up pb-10 text-slate-800">
      {/* TOP BAR: ACTIONS FOR ADDING MODELS & CUSTOM MODULES */}
      <section className="no-print neu-card rounded-[20px] p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="neu-card flex h-10 w-10 items-center justify-center rounded-[20px] text-red-600">
              <Sparkles className="h-5 w-5" />
            </span>
            <div>
              <h2 className="style-thermal-title text-base sm:text-xl font-black">
                Smart Calculatrice · تقطيع مشترك 600cm
              </h2>
              <p className="text-[11px] sm:text-xs font-bold text-slate-600">
                كيجمع العبارات ديال كاع الموديلات المختارة ويقطّعهم فـ بارة واحدة بأقل شاط
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onAddModel && (
              <button
                type="button"
                onClick={handleOpenNewModuleModal}
                className="glass-btn-red inline-flex items-center gap-1.5 rounded-[20px] px-4 py-2.5 text-xs sm:text-sm font-black min-h-[46px]"
              >
                <Plus className="h-4 w-4 stroke-[2.75]" />
                <span>+ Zid Module Jdid + b l3barat dyalo</span>
              </button>
            )}
          </div>
        </div>

        {/* SELECTED MODULES ROWS */}
        <div className="space-y-3.5">
          {rows.map((row, idx) => {
            const currentModel = modelById.get(row.modelId);
            const rowColor = ROW_COLORS[idx % ROW_COLORS.length];
            const barPieces = currentModel?.pieces.filter((p) => p.sizeCm > 0) ?? [];

            return (
              <div
                key={row.rowId}
                className="neu-card rounded-[20px] p-3.5 sm:p-4 space-y-3"
              >
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-center">
                  {/* Model Selector + Edit Module Button */}
                  <div className="lg:col-span-6 flex items-center gap-2.5">
                    <span
                      className="h-10 w-2.5 rounded-full shrink-0"
                      style={{backgroundColor: rowColor}}
                      aria-hidden="true"
                    />
                    <div className="flex-1 min-w-0">
                      <span className="block text-[11px] font-extrabold text-slate-600 mb-1">
                        موديل #{idx + 1}
                      </span>
                      <select
                        value={row.modelId}
                        onChange={(e) => handleUpdateRow(row.rowId, {modelId: e.target.value})}
                        className="neu-inset w-full rounded-[20px] px-3.5 py-2.5 text-sm sm:text-base font-extrabold text-slate-800 outline-none"
                      >
                        {models.map((m) => (
                          <option key={m.id} value={m.id} className="bg-[#E0E5EC] text-slate-800">
                            {m.name} ({m.pieces.length} قطع)
                          </option>
                        ))}
                      </select>
                    </div>

                    {currentModel && onUpdateModel && (
                      <button
                        type="button"
                        onClick={() => handleOpenEditModuleModal(currentModel)}
                        title="تعديل الموديل والعبارات"
                        aria-label={`تعديل ${currentModel.name}`}
                        className="neu-btn mt-5 flex h-11 w-11 shrink-0 items-center justify-center rounded-[20px] text-slate-700 hover:text-red-600"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                    )}
                  </div>

                  {/* Big Touch-Friendly - / Input / + Counter */}
                  <div className="lg:col-span-5 flex flex-col gap-1.5">
                    <span className="text-[11px] font-extrabold text-slate-600">
                      العدد (Quantité)
                    </span>
                    <div className="flex items-center gap-2.5" dir="ltr">
                      <button
                        type="button"
                        onClick={() =>
                          handleUpdateRow(row.rowId, {
                            quantity: Math.max(1, row.quantity - (row.quantity > 50 ? 10 : 1)),
                          })
                        }
                        aria-label="نقص الكمية"
                        className="neu-btn-round flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-xl font-black text-slate-800 hover:text-red-600 active:scale-95"
                      >
                        −
                      </button>

                      <input
                        type="number"
                        min={1}
                        max={10000}
                        value={row.quantity}
                        onChange={(e) =>
                          handleUpdateRow(row.rowId, {
                            quantity: Math.max(1, Math.min(10000, Number(e.target.value) || 1)),
                          })
                        }
                        className="neu-inset h-12 w-full min-w-[78px] rounded-[20px] px-3 text-center font-mono text-xl font-black text-red-600 tabular-nums outline-none"
                      />

                      <button
                        type="button"
                        onClick={() =>
                          handleUpdateRow(row.rowId, {
                            quantity: Math.min(
                              10000,
                              row.quantity + (row.quantity >= 50 ? 10 : 1),
                            ),
                          })
                        }
                        aria-label="زيد الكمية"
                        className="neu-btn-round flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-xl font-black text-red-600 active:scale-95"
                      >
                        +
                      </button>
                    </div>

                    {/* Quick Quantity Touch Pills */}
                    <div className="grid grid-cols-4 gap-2 pt-1" dir="ltr">
                      {[10, 50, 100, 500].map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => handleUpdateRow(row.rowId, {quantity: preset})}
                          className={`rounded-[20px] py-1.5 font-mono text-[11px] font-black tabular-nums transition-all ${
                            row.quantity === preset
                              ? 'neu-pressed text-red-600'
                              : 'neu-btn text-slate-700 hover:text-red-600'
                          }`}
                        >
                          {preset}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Delete Row Button */}
                  <div className="lg:col-span-1 flex justify-end lg:pt-4">
                    <button
                      type="button"
                      disabled={rows.length <= 1}
                      onClick={() => handleRemoveRow(row.rowId)}
                      aria-label="حذف الموديل من الحساب"
                      className="neu-btn-round flex h-11 w-11 items-center justify-center rounded-full text-red-600 disabled:opacity-35"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* Live Piece Measurement Chips for Selected Module */}
                {currentModel && (
                  <div className="style-topo-divider flex flex-wrap items-center gap-2 pt-3">
                    {barPieces.length === 0 ? (
                      <span className="text-[11px] font-bold text-amber-700">
                        هاد الموديل مفيهش عبارات 600cm — ضغط على زر التعديل باش تزيد العبارات
                      </span>
                    ) : (
                      barPieces.map((p) => (
                        <span
                          key={p.id}
                          dir="ltr"
                          className="neu-inset rounded-[20px] px-3 py-1 text-[11px] font-bold text-slate-700 tabular-nums"
                        >
                          {p.name}: <strong className="text-red-600">{p.sizeCm}cm</strong> ×{' '}
                          {p.quantity}/u ({p.quantity * row.quantity} total)
                        </span>
                      ))
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Bottom Controls: + Zid Model Akhor + Saw Kerf + Merge Option */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <button
            type="button"
            disabled={models.length === 0}
            onClick={handleAddAnotherModel}
            className="glass-btn inline-flex items-center gap-2 rounded-[20px] px-5 py-3 text-sm font-black text-slate-800 hover:text-red-600 min-h-[48px]"
          >
            <Plus className="h-4 w-4 text-red-600 stroke-[2.75]" />
            <span>+ Zid Model Akhor</span>
          </button>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Optional Saw Kerf Toggle */}
            <div className="neu-inset flex items-center gap-1.5 rounded-[20px] p-1.5">
              <span className="px-2 text-[11px] font-bold text-slate-600">Lame:</span>
              {[
                {val: 0, label: '0 cm'},
                {val: 0.3, label: '0.3 cm'},
              ].map((opt) => (
                <button
                  key={opt.val}
                  type="button"
                  onClick={() => setKerfCm(opt.val)}
                  className={`rounded-[20px] px-3 py-1 text-[11px] font-black tabular-nums ${
                    kerfCm === opt.val
                      ? 'neu-btn text-red-600'
                      : 'text-slate-600 hover:text-slate-800'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {/* Optional 600cm Pool Merge when multiple bar materials are present */}
            {distinctBarMaterialsCount > 1 && (
              <button
                type="button"
                onClick={() => setMergeAll600Materials((v) => !v)}
                className={`rounded-[20px] px-3.5 py-2 text-xs font-extrabold transition-all ${
                  mergeAll600Materials
                    ? 'neu-pressed text-emerald-700'
                    : 'neu-btn text-slate-700 hover:text-emerald-700'
                }`}
              >
                {mergeAll600Materials ? '✓ دمج كل 600cm مفعّل' : 'دمج كل 600cm مع بعض'}
              </button>
            )}
          </div>
        </div>
      </section>

      {/* OVERSIZED PIECE WARNING */}
      {report.oversizedPieces.length > 0 && (
        <div className="style-dithered-alert flex items-center gap-3 rounded-[20px] px-4 py-3 text-xs sm:text-sm font-bold text-red-600">
          <AlertTriangle className="h-5 w-5 shrink-0 text-amber-700" />
          <div>
            كاينين عبارات فايتين {report.oversizedPieces[0].barLengthCm}cm وما يدخلوش فـ بارة وحدة:{' '}
            {report.oversizedPieces
              .map((o) => `${o.moduleName} (${o.pieceName}: ${o.lengthCm}cm)`)
              .join(' · ')}
          </div>
        </div>
      )}

      {/* KPI SUMMARY CARDS */}
      <section
        className={`grid grid-cols-2 ${
          !hidePrices && report.hasPrice ? 'lg:grid-cols-4' : 'lg:grid-cols-3'
        } gap-4`}
      >
        <div className="neu-card rounded-[20px] p-4">
          <div className="flex items-center gap-2 text-red-600">
            <Ruler className="h-4 w-4" />
            <span className="text-xs font-extrabold text-slate-700">مجموع البارات (600cm)</span>
          </div>
          <p className="mt-2 font-mono text-3xl sm:text-4xl font-black text-slate-800 tabular-nums">
            {report.totalBars.toLocaleString('fr-FR')}
          </p>
          <p className="mt-1 text-[11px] font-bold text-slate-600 tabular-nums">
            {report.mixedTubesCount > 0
              ? `${report.mixedTubesCount} بارة مخلّطة بين الموديلات`
              : `نسبة الاستغلال: ${report.efficiencyPct}%`}
          </p>
        </div>

        <div className="neu-card rounded-[20px] p-4">
          <div className="flex items-center gap-2 text-amber-700">
            <Scissors className="h-4 w-4" />
            <span className="text-xs font-extrabold text-slate-700">الشاط المتبقي (Chat)</span>
          </div>
          <p className="mt-2 font-mono text-3xl sm:text-4xl font-black text-amber-700 tabular-nums">
            {report.totalChatCm.toLocaleString('fr-FR')} <span className="text-base">cm</span>
          </p>
          <p className="mt-1 text-[11px] font-bold text-slate-600 tabular-nums">
            كفاءة التقطيع: {report.efficiencyPct}%
          </p>
        </div>

        <div className="neu-card rounded-[20px] p-4">
          <div className="flex items-center gap-2 text-emerald-700">
            <Sparkles className="h-4 w-4" />
            <span className="text-xs font-extrabold text-slate-700">ربح التقطيع المشترك</span>
          </div>
          <p className="mt-2 font-mono text-3xl sm:text-4xl font-black text-emerald-700 tabular-nums">
            -{report.tubesSaved} <span className="text-base">Tubes</span>
          </p>
          <p className="mt-1 text-[11px] font-bold text-emerald-700 tabular-nums">
            بوحدهم: {report.aloneTotalBars} ← مجموعين: {report.totalBars} ({report.chatSavedCm}cm أقل شاط)
          </p>
        </div>

        {/* PRICE CARD: SHOWN ONLY IF NOT MANAGER AND PRICE EXISTS */}
        {!hidePrices && report.hasPrice && (
          <div className="neu-card rounded-[20px] p-4">
            <div className="flex items-center gap-2 text-red-600">
              <Wallet className="h-4 w-4" />
              <span className="text-xs font-extrabold text-slate-700">المجموع بالدرهم</span>
            </div>
            <p
              className="neu-inset mt-2 inline-block rounded-[20px] px-3.5 py-1 font-mono text-2xl sm:text-3xl font-black text-red-600 tabular-nums"
              dir="ltr"
            >
              {report.totalPrice.toLocaleString('fr-FR')} DH
            </p>
            <p className="mt-1 text-[11px] font-bold text-slate-600 tabular-nums">
              {report.priceSaved > 0
                ? `وفّرتي ${report.priceSaved.toLocaleString('fr-FR')} DH بالتجميع`
                : 'الثمن حسب الموديل/المخزون'}
            </p>
          </div>
        )}
      </section>

      {/* ANIMATED RULER: 0 TO 600 CM */}
      {activeTube && (
        <section className="neu-card rounded-[20px] p-4 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="text-xs font-extrabold text-red-600 uppercase">
                مسطرة التقطيع المتحركة · 0 → {activeTube.barLengthCm} cm
              </span>
              <h3 className="text-lg sm:text-xl font-black text-slate-800 flex flex-wrap items-center gap-2">
                <span>Tube {activeTube.tubeNumber}</span>
                <span className="text-xs font-bold text-slate-600">
                  ({activeTube.materialName})
                </span>
                {activeTube.isMixedModules && (
                  <span className="neu-inset rounded-[20px] px-3 py-0.5 text-xs font-black text-emerald-700">
                    مخلّط (Mixed)
                  </span>
                )}
              </h3>
            </div>

            <div className="flex items-center gap-2" dir="ltr">
              <button
                type="button"
                disabled={activeTube.tubeNumber <= 1}
                onClick={() => setSelectedTubeNumber((n) => Math.max(1, n - 1))}
                aria-label="Tube précédent"
                className="neu-btn-round flex h-10 w-10 items-center justify-center rounded-full text-slate-700 disabled:opacity-35"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <span className="neu-inset rounded-[20px] px-4 py-2 font-mono text-xs font-black text-slate-800 tabular-nums">
                {activeTube.tubeNumber} / {report.tubes.length}
              </span>
              <button
                type="button"
                disabled={activeTube.tubeNumber >= report.tubes.length}
                onClick={() =>
                  setSelectedTubeNumber((n) => Math.min(report.tubes.length, n + 1))
                }
                aria-label="Tube suivant"
                className="neu-btn-round flex h-10 w-10 items-center justify-center rounded-full text-slate-700 disabled:opacity-35"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>
          </div>

          {/* 0..600cm Ruler Ticks */}
          <div dir="ltr" className="space-y-1.5">
            <div className="relative h-5 w-full font-mono text-[10px] sm:text-xs font-bold text-slate-600 tabular-nums">
              {[0, 100, 200, 300, 400, 500, 600]
                .filter((t) => t <= activeTube.barLengthCm)
                .map((tick) => {
                  const leftPct = (tick / activeTube.barLengthCm) * 100;
                  return (
                    <span
                      key={tick}
                      style={{
                        left: `${leftPct}%`,
                        transform:
                          tick === 0
                            ? 'translateX(0)'
                            : tick === activeTube.barLengthCm
                              ? 'translateX(-100%)'
                              : 'translateX(-50%)',
                      }}
                      className="absolute top-0 flex flex-col items-center"
                    >
                      <span>{tick}</span>
                    </span>
                  );
                })}
            </div>

            {/* Animated Segmented Bar */}
            <div className="style-stippled-bar-track relative flex h-14 sm:h-16 w-full overflow-hidden rounded-[20px] p-1">
              {activeTube.segments.map((seg, sIdx) => {
                const widthPct = (seg.lengthCm / activeTube.barLengthCm) * 100;
                return (
                  <div
                    key={`${activeTube.tubeNumber}-seg-${sIdx}`}
                    style={{
                      width: `${widthPct}%`,
                      backgroundColor: seg.color,
                    }}
                    title={`${seg.moduleName} · ${seg.pieceName}: ${seg.lengthCm} cm`}
                    className="flex flex-col items-center justify-center border-r-2 border-[#E0E5EC] px-1 text-slate-950 transition-all duration-500 ease-out overflow-hidden first:rounded-l-[16px] last:rounded-r-[16px]"
                  >
                    <span className="font-mono text-xs sm:text-sm font-black leading-tight tabular-nums truncate">
                      {seg.lengthCm}
                    </span>
                    {widthPct >= 7 && (
                      <span className="text-[9px] sm:text-[10px] font-extrabold leading-tight truncate max-w-full opacity-90">
                        {seg.moduleName}
                      </span>
                    )}
                  </div>
                );
              })}

              {activeTube.chatCm > 0 && (
                <div
                  style={{
                    width: `${(activeTube.chatCm / activeTube.barLengthCm) * 100}%`,
                    backgroundImage:
                      'repeating-linear-gradient(45deg, rgba(100,116,139,0.14) 0 6px, rgba(224,229,236,0.6) 6px 12px)',
                  }}
                  title={`Chat: ${activeTube.chatCm} cm`}
                  className="flex items-center justify-center px-1 text-amber-700 transition-all duration-500 ease-out overflow-hidden rounded-r-[16px]"
                >
                  <span className="font-mono text-[10px] sm:text-xs font-black tabular-nums truncate">
                    {activeTube.chatCm}cm
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Active Tube Formula Readout */}
          <div className="neu-inset flex flex-wrap items-center justify-between gap-2 rounded-[20px] px-4 py-3 text-xs sm:text-sm">
            <p className="font-bold text-slate-800" dir="ltr">
              <strong className="text-red-600">Tube {activeTube.tubeNumber}:</strong>{' '}
              {formatTubeBreakdown(activeTube)}
            </p>
            <p className="font-mono font-black tabular-nums" dir="ltr">
              <span className="text-emerald-700">{activeTube.usedCm}cm</span>
              {' · '}
              <span className="text-amber-700">Chat {activeTube.chatCm}cm</span>
            </p>
          </div>
        </section>
      )}

      {/* PER-MODEL ALONE VS COMBINED COMPARISON */}
      {report.perModelAlone.length > 1 && (
        <section className="neu-card rounded-[20px] p-4 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-extrabold text-slate-700">
              المقارنة: كل موديل بوحدو vs مدموجين مع بعض
            </span>
            <span className="text-xs font-black text-emerald-700 tabular-nums">
              {report.tubesSaved > 0
                ? `ربح ديال ${report.tubesSaved} بارة (و ${report.chatSavedCm} cm أقل شاط)`
                : report.chatSavedCm > 0
                  ? `${report.chatSavedCm} cm أقل شاط بالتجميع`
                  : 'أحسن تقطيع ممكن'}
            </span>
          </div>
          <div className="flex flex-wrap gap-2.5">
            {report.perModelAlone.map((item) => (
              <div
                key={item.modelId}
                className="neu-inset rounded-[20px] px-3.5 py-2 text-xs font-bold text-slate-800 tabular-nums"
              >
                <span className="font-black text-red-600">{item.quantity}×</span> {item.modelName}:{' '}
                <span className="text-blue-700">{item.aloneBars} بارة بوحدو</span>{' '}
                <span className="text-slate-500">(شاط {item.aloneChatCm}cm)</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* TUBE-BY-TUBE CUTTING PLAN */}
      <section className="neu-card rounded-[20px] p-4 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Scissors className="h-5 w-5 text-red-600" />
            <h3 className="text-base sm:text-lg font-black text-slate-800">
              خطة التقطيع ({report.totalBars} بارة · {report.patternGroups.length} أشكال)
            </h3>
          </div>

          <div className="no-print flex flex-wrap items-center gap-2.5">
            <div className="neu-inset flex items-center gap-1 rounded-[20px] p-1">
              <button
                type="button"
                onClick={() => setViewMode('tubes')}
                className={`rounded-[20px] px-3 py-1.5 text-xs font-black ${
                  viewMode === 'tubes' ? 'neu-btn text-red-600' : 'text-slate-600 hover:text-slate-800'
                }`}
              >
                Tube by Tube ({report.tubes.length})
              </button>
              <button
                type="button"
                onClick={() => setViewMode('patterns')}
                className={`rounded-[20px] px-3 py-1.5 text-xs font-black ${
                  viewMode === 'patterns'
                    ? 'neu-btn text-red-600'
                    : 'text-slate-600 hover:text-slate-800'
                }`}
              >
                مجموعة ({report.patternGroups.length})
              </button>
            </div>

            <button
              type="button"
              onClick={handleCopyPlan}
              className="glass-btn inline-flex items-center gap-1.5 rounded-[20px] px-3.5 py-2 text-xs font-extrabold"
            >
              {copiedFlash ? (
                <Check className="h-4 w-4 text-emerald-700" />
              ) : (
                <Copy className="h-4 w-4" />
              )}
              <span>{copiedFlash ? 'تم النسخ' : 'نسخ'}</span>
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="glass-btn inline-flex items-center gap-1.5 rounded-[20px] px-3.5 py-2 text-xs font-extrabold"
            >
              <Printer className="h-4 w-4" />
              <span>طباعة</span>
            </button>
          </div>
        </div>

        {report.tubes.length === 0 ? (
          <div className="neu-inset rounded-[20px] p-6 text-center text-sm font-bold text-slate-600">
            زيد عبارات (cm) للموديل المختار باش يبان خط التقطيع.
          </div>
        ) : viewMode === 'tubes' ? (
          <div className="space-y-3 max-h-[540px] overflow-y-auto smooth-scroll p-2">
            {report.tubes.map((tube) => {
              const isSelected = activeTube?.tubeNumber === tube.tubeNumber;
              return (
                <button
                  key={tube.tubeNumber}
                  type="button"
                  onClick={() => setSelectedTubeNumber(tube.tubeNumber)}
                  className={`w-full rounded-[20px] p-3.5 text-left transition-all ${
                    isSelected ? 'neu-pressed' : 'neu-btn'
                  }`}
                  dir="ltr"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-[20px] px-3 py-1 font-mono text-xs font-black tabular-nums ${
                          isSelected ? 'neu-btn text-red-600' : 'neu-inset text-slate-800'
                        }`}
                      >
                        Tube {tube.tubeNumber}
                      </span>
                      <span className="text-xs font-bold text-slate-600">{tube.materialName}</span>
                      {tube.isMixedModules && (
                        <span className="neu-inset rounded-[20px] px-2.5 py-0.5 text-[10px] font-black text-emerald-700">
                          Mixed
                        </span>
                      )}
                    </div>

                    <span className="font-mono text-xs font-black tabular-nums">
                      <span className="text-emerald-700">{tube.usedCm}cm</span>
                      {' · '}
                      <span className={tube.chatCm === 0 ? 'text-emerald-700' : 'text-amber-700'}>
                        Chat {tube.chatCm}cm
                      </span>
                    </span>
                  </div>

                  {/* Mini Bar Diagram */}
                  <div className="style-stippled-bar-track mb-2 flex h-5 w-full overflow-hidden rounded-[20px] p-0.5">
                    {tube.segments.map((seg, sIdx) => (
                      <div
                        key={sIdx}
                        style={{
                          width: `${(seg.lengthCm / tube.barLengthCm) * 100}%`,
                          backgroundColor: seg.color,
                        }}
                        className="flex items-center justify-center border-r border-[#E0E5EC] font-mono text-[9px] font-black text-slate-950 truncate px-0.5"
                      >
                        {seg.lengthCm}
                      </div>
                    ))}
                  </div>

                  <p className="text-xs sm:text-sm font-bold text-slate-700 leading-relaxed">
                    <span className="text-slate-500">Tube {tube.tubeNumber}:</span>{' '}
                    {tube.cutGroups.map((g, gIdx) => (
                      <span key={gIdx}>
                        {gIdx > 0 && ' + '}
                        <strong className="text-slate-900">{g.count}× {g.lengthCm}cm</strong>{' '}
                        <span style={{color: g.color}} className="font-extrabold">
                          ({g.moduleName})
                        </span>
                      </span>
                    ))}{' '}
                    <span className="text-amber-700 font-black">= Chat {tube.chatCm}cm</span>
                  </p>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="space-y-3 max-h-[540px] overflow-y-auto smooth-scroll p-2">
            {report.patternGroups.map((grp) => (
              <button
                key={grp.patternKey}
                type="button"
                onClick={() => {
                  setSelectedTubeNumber(grp.firstTubeNumber);
                  setViewMode('tubes');
                }}
                className="neu-btn w-full rounded-[20px] p-3.5 text-left transition-all"
                dir="ltr"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="neu-inset rounded-[20px] px-3 py-1 font-mono text-xs font-black text-red-600 tabular-nums">
                      {grp.tubeCount}× Tubes (#{grp.firstTubeNumber}
                      {grp.lastTubeNumber > grp.firstTubeNumber ? `–#${grp.lastTubeNumber}` : ''})
                    </span>
                    <span className="text-xs font-bold text-slate-600">{grp.materialName}</span>
                    {grp.isMixedModules && (
                      <span className="neu-inset rounded-[20px] px-2.5 py-0.5 text-[10px] font-black text-emerald-700">
                        Mixed
                      </span>
                    )}
                  </div>
                  <span className="font-mono text-xs font-black text-amber-700 tabular-nums">
                    Chat {grp.chatCm}cm / tube
                  </span>
                </div>

                <div className="style-stippled-bar-track mb-2 flex h-5 w-full overflow-hidden rounded-[20px] p-0.5">
                  {grp.segments.map((seg, sIdx) => (
                    <div
                      key={sIdx}
                      style={{
                        width: `${(seg.lengthCm / grp.barLengthCm) * 100}%`,
                        backgroundColor: seg.color,
                      }}
                      className="flex items-center justify-center border-r border-[#E0E5EC] font-mono text-[9px] font-black text-slate-950 truncate px-0.5"
                    >
                      {seg.lengthCm}
                    </div>
                  ))}
                </div>

                <p className="text-xs sm:text-sm font-bold text-slate-700">
                  {grp.cutGroups.map((g, gIdx) => (
                    <span key={gIdx}>
                      {gIdx > 0 && ' + '}
                      <strong className="text-slate-900">{g.count}× {g.lengthCm}cm</strong>{' '}
                      <span style={{color: g.color}} className="font-extrabold">
                        ({g.moduleName})
                      </span>
                    </span>
                  ))}{' '}
                  <span className="text-amber-700 font-black">= Chat {grp.chatCm}cm</span>
                </p>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* NON-BAR UNIT MATERIALS (Tola, Sbagha, Robini, etc.) IF ANY */}
      {report.unitMaterials.length > 0 && (
        <section className="neu-card rounded-[20px] p-4 sm:p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-blue-700" />
            <h3 className="text-sm sm:text-base font-black text-slate-800">
              لوازم ومواد إضافية ({report.unitMaterials.length})
            </h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {report.unitMaterials.map((u) => (
              <div
                key={u.materialId}
                className="neu-inset flex items-center justify-between gap-2 rounded-[20px] px-4 py-3"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Package className="h-4 w-4 text-blue-700 shrink-0" />
                  <div className="min-w-0">
                    <p className="truncate text-xs sm:text-sm font-extrabold text-slate-800">
                      {u.materialName}
                    </p>
                    {!hidePrices && u.unitPrice > 0 && (
                      <p className="text-[11px] font-bold text-amber-700 tabular-nums">
                        {u.totalPrice.toLocaleString('fr-FR')} DH
                      </p>
                    )}
                  </div>
                </div>
                <span className="font-mono text-sm font-black text-slate-800 tabular-nums shrink-0">
                  {u.neededUnits} {u.unitLabel}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* DYNAMIC MODULE ADD/EDIT/DELETE MODAL */}
      {moduleModalOpen && (
        <DynamicModuleModal
          categories={categories}
          stock={stock}
          hidePrices={hidePrices}
          editingModel={editingModel}
          onSaveNew={onAddModel}
          onSaveEdit={onUpdateModel}
          onDeleteModel={onDeleteModel}
          onClose={() => {
            setModuleModalOpen(false);
            setEditingModel(null);
          }}
        />
      )}
    </div>
  );
};
