import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  ArrowRight,
  Box,
  Calculator,
  Check,
  Delete,
  Edit3,
  FolderPlus,
  Layers,
  ListOrdered,
  Maximize2,
  Package,
  Plus,
  Scissors,
  ShoppingBag,
  SlidersHorizontal,
  Stamp,
  Trash2,
  Upload,
  Wrench,
  X,
} from 'lucide-react';
import {MODEL_FOUR_803LA45_IMAGE} from '../data/initialData';
import {ModelCategory, OvenModel, OvenPiece, ProfileRole, StockMaterial} from '../types';
import {calculateCompteQuote, formatDefaultCuttingMethod} from '../utils/cuttingOptimizer';
import {CircularCarousel, CircularCarouselItem} from './chrome/CircularCarousel';
import {EmptyMonochromeArt} from './chrome/EmptyMonochromeArt';
import {CuttingOrderSheetModal} from './CuttingOrderSheetModal';
import {DynamicModuleModal} from './DynamicModuleModal';
import {InteractiveOven3DBox, InteractiveOven3DStage} from './InteractiveOven3DBox';

interface ModelsFullScreenPageProps {
  activeRole: ProfileRole;
  isDeveloper: boolean;
  hidePrices?: boolean;
  startWithCategories?: boolean;
  hideSidebarPadding?: boolean;
  categories: ModelCategory[];
  models: OvenModel[];
  stock: StockMaterial[];
  initialCategoryId?: string | null;
  initialModelId?: string | null;
  onAddCategory?: (name: string) => void;
  onRenameCategory?: (id: string, name: string) => void;
  onDeleteCategory?: (id: string) => void;
  onAddModel?: (model: Omit<OvenModel, 'id'>) => void;
  onUpdateModel?: (id: string, patch: Partial<OvenModel>) => void;
  onDeleteModel?: (id: string) => void;
  onAddPiece?: (modelId: string, piece: Omit<OvenPiece, 'id'>) => void;
  onUpdatePiece?: (modelId: string, pieceId: string, patch: Partial<OvenPiece>) => void;
  onRemovePiece?: (modelId: string, pieceId: string) => void;
  onAddNote?: (authorRole: ProfileRole, content: string) => void;
  onDeductStock?: (deductions: Record<string, number>, foursBuiltCount: number) => void;
  onBack: () => void;
}

interface CarouselSlotMeta {
  slotId: string;
  model: OvenModel;
}

function resizePhoto(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const w = 240;
        const h = 180;
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.72));
      };
      img.onerror = reject;
      img.src = String(reader.result);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export const ModelsFullScreenPage: React.FC<ModelsFullScreenPageProps> = ({
  activeRole,
  isDeveloper,
  hidePrices = false,
  startWithCategories = false,
  hideSidebarPadding = false,
  categories,
  models,
  stock,
  initialCategoryId = null,
  initialModelId = null,
  onAddCategory,
  onRenameCategory,
  onDeleteCategory,
  onAddModel,
  onUpdateModel,
  onDeleteModel,
  onAddPiece,
  onUpdatePiece,
  onRemovePiece,
  onAddNote,
  onDeductStock,
  onBack,
}) => {
  const noMoney = hidePrices || (!isDeveloper && activeRole === 'manager');

  // Open on the Categories grid when startWithCategories is enabled; Admin defaults directly to the carousel
  const [selectedCatFilter, setSelectedCatFilter] = useState<string>(() => {
    if (initialModelId) {
      return (
        models.find((m) => m.id === initialModelId)?.categoryId ??
        (startWithCategories ? 'categories' : 'all')
      );
    }
    if (initialCategoryId) return initialCategoryId;
    return startWithCategories ? 'categories' : 'all';
  });
  const [expandedModelId, setExpandedModelId] = useState<string | null>(
    initialModelId ?? null,
  );

  // Calculator & order quantity states
  const [orderQty, setOrderQty] = useState<number>(100);
  const [calcDraftText, setCalcDraftText] = useState<string>('100');
  const [qtyPadOpen, setQtyPadOpen] = useState<boolean>(false);
  const [showCalcMaterials, setShowCalcMaterials] = useState<boolean>(false);

  // Step 3 Full-Screen Block states
  const [media3DFullScreenOpen, setMedia3DFullScreenOpen] = useState(false);
  const [media3DTab, setMedia3DTab] = useState<'photo' | '3d'>('photo');
  const [materialsFullScreenOpen, setMaterialsFullScreenOpen] = useState(false);
  const [calculatorFullScreenOpen, setCalculatorFullScreenOpen] = useState(false);

  const [cuttingSheetOpen, setCuttingSheetOpen] = useState(false);
  const [orderAddedFlash, setOrderAddedFlash] = useState(false);
  const [deductedFlash, setDeductedFlash] = useState(false);
  const [devPiecesOpen, setDevPiecesOpen] = useState(true);
  const [calcPiecesOpen, setCalcPiecesOpen] = useState(false);
  const [editingPieceId, setEditingPieceId] = useState<string | null>(null);
  const [cuttingMethodDraft, setCuttingMethodDraft] = useState<string>('');
  const [editingModuleOpen, setEditingModuleOpen] = useState(false);
  const [previewImage, setPreviewImage] = useState<{src: string; title: string} | null>(null);

  // Developer category management drawer
  const [devCatBarOpen, setDevCatBarOpen] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [renamingCatId, setRenamingCatId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');

  // Developer add new model modal state
  const [showNewModelForm, setShowNewModelForm] = useState(false);
  const [modelCategoryId, setModelCategoryId] = useState(categories[0]?.id ?? 'mcat-1');
  const [modelName, setModelName] = useState('');
  const [modelDesc, setModelDesc] = useState('');
  const [modelPhoto, setModelPhoto] = useState(MODEL_FOUR_803LA45_IMAGE);
  const [dimW, setDimW] = useState(80);
  const [dimD, setDimD] = useState(45);
  const [dimH, setDimH] = useState(110);
  const [assemblyText, setAssemblyText] = useState(
    '1. تقطيع الحديد حسب الورقة\n2. لحام الكادر والأرجل\n3. تركيب الأقواس وبارات العافية\n4. الصباغة والتغليف',
  );

  // Developer "+ Zid 9t3a" form state
  const [addingPieceForModel, setAddingPieceForModel] = useState<string | null>(null);
  const [pieceName, setPieceName] = useState('');
  const [pieceMaterialId, setPieceMaterialId] = useState(stock[0]?.id ?? '');
  const [pieceQty, setPieceQty] = useState(1);
  const [pieceSizeCm, setPieceSizeCm] = useState(76);

  const fileRef = useRef<HTMLInputElement | null>(null);

  const stockById = useMemo(() => new Map(stock.map((m) => [m.id, m])), [stock]);
  const catNameById = useMemo(
    () => new Map(categories.map((c) => [c.id, c.name])),
    [categories],
  );

  useEffect(() => {
    if (initialCategoryId) setSelectedCatFilter(initialCategoryId);
  }, [initialCategoryId]);

  useEffect(() => {
    if (initialModelId) {
      setExpandedModelId(initialModelId);
      const found = models.find((m) => m.id === initialModelId);
      if (found) setSelectedCatFilter(found.categoryId);
    }
  }, [initialModelId, models]);

  useEffect(() => {
    if (
      selectedCatFilter !== 'all' &&
      selectedCatFilter !== 'categories' &&
      categories.length > 0 &&
      !categories.some((c) => c.id === selectedCatFilter)
    ) {
      setSelectedCatFilter(startWithCategories ? 'categories' : 'all');
    }
  }, [categories, selectedCatFilter, startWithCategories]);

  const showingCategoriesPage =
    startWithCategories && selectedCatFilter === 'categories';

  const filteredModels = useMemo(() => {
    if (selectedCatFilter === 'categories') return [];
    if (!selectedCatFilter || selectedCatFilter === 'all') return models;
    return models.filter((m) => m.categoryId === selectedCatFilter);
  }, [models, selectedCatFilter]);

  const expandedModel = useMemo(
    () => (expandedModelId ? models.find((m) => m.id === expandedModelId) ?? null : null),
    [models, expandedModelId],
  );

  const expandedQuote = useMemo(() => {
    if (!expandedModel) return null;
    return calculateCompteQuote(expandedModel, Math.max(1, orderQty), stock);
  }, [expandedModel, orderQty, stock]);

  // Quote for 1 single oven (used cleanly inside Block B materials card)
  const singleUnitQuote = useMemo(() => {
    if (!expandedModel) return null;
    return calculateCompteQuote(expandedModel, 1, stock);
  }, [expandedModel, stock]);

  // Build CircularCarousel cards strictly from the user's real models (no placeholders or duplicates)
  const {carouselItems, slotLookup} = useMemo(() => {
    const lookup = new Map<string, CarouselSlotMeta>();
    const items: CircularCarouselItem[] = filteredModels.map((m) => {
      lookup.set(m.id, {slotId: m.id, model: m});
      return {
        id: m.id,
        src: m.photo,
        alt: m.name,
        title: m.name,
      };
    });
    return {carouselItems: items, slotLookup: lookup};
  }, [filteredModels]);

  const handleSelectCarouselItem = (item: CircularCarouselItem) => {
    const meta = slotLookup.get(item.id);
    if (!meta) return;
    setOrderAddedFlash(false);
    setDeductedFlash(false);
    setMedia3DFullScreenOpen(false);
    setMedia3DTab('photo');
    setMaterialsFullScreenOpen(false);
    setCalculatorFullScreenOpen(false);
    setShowCalcMaterials(false);
    setQtyPadOpen(false);
    setDevPiecesOpen(true);
    setExpandedModelId(meta.model.id);
  };

  const commitCalculatorQty = (rawVal?: string) => {
    const parsed = parseInt((rawVal ?? calcDraftText).replace(/[^\d]/g, ''), 10);
    const safeQty = Number.isFinite(parsed) && parsed > 0 ? Math.min(50000, parsed) : 1;
    setOrderQty(safeQty);
    setCalcDraftText(String(safeQty));
  };

  const handleQuickPreset = (preset: number) => {
    setCalcDraftText(String(preset));
    setOrderQty(preset);
  };

  const handlePadDigit = (digit: string) => {
    setCalcDraftText((prev) => {
      const cleaned = prev === '0' ? '' : prev;
      if (cleaned.length >= 5) return cleaned;
      const next = `${cleaned}${digit}`;
      const parsed = parseInt(next.replace(/[^\d]/g, ''), 10);
      if (Number.isFinite(parsed) && parsed > 0) {
        setOrderQty(Math.min(50000, parsed));
      }
      return next;
    });
  };

  const handlePadBackspace = () => {
    setCalcDraftText((prev) => {
      const next = prev.length <= 1 ? '0' : prev.slice(0, -1);
      const parsed = parseInt(next.replace(/[^\d]/g, ''), 10);
      if (Number.isFinite(parsed) && parsed > 0) {
        setOrderQty(Math.min(50000, parsed));
      }
      return next;
    });
  };

  const handleAddOrder = () => {
    if (!expandedModel || !expandedQuote || !onAddNote) return;
    const summaryLines = [
      `طلبية جديدة: ${orderQty} × ${expandedModel.name}`,
      `المجموع: ${expandedQuote.grandTotalPrice.toLocaleString('fr-FR')} DH`,
      ...expandedQuote.costRows.map(
        (r) => `- ${r.materialName}: ${r.neededUnits} ${r.unitLabel}`,
      ),
    ];
    onAddNote(activeRole, summaryLines.join('\n'));
    setOrderAddedFlash(true);
    window.setTimeout(() => setOrderAddedFlash(false), 3000);
  };

  const handleDeductFromStock = () => {
    if (!expandedQuote || !onDeductStock) return;
    const deductions: Record<string, number> = {};
    expandedQuote.costRows.forEach((row) => {
      if (row.neededUnits > 0) {
        deductions[row.materialId] = row.neededUnits;
      }
    });
    onDeductStock(deductions, expandedQuote.quantity);
    setDeductedFlash(true);
    window.setTimeout(() => setDeductedFlash(false), 3000);
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await resizePhoto(file);
      setModelPhoto(dataUrl);
    } catch {
      // Ignore error
    } finally {
      e.target.value = '';
    }
  };

  const handleCreateCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim() || !onAddCategory) return;
    onAddCategory(newCatName);
    setNewCatName('');
  };

  const handleCreateModel = (e: React.FormEvent) => {
    e.preventDefault();
    if (!modelName.trim() || !onAddModel) return;
    const steps = assemblyText
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);

    onAddModel({
      categoryId: modelCategoryId || categories[0]?.id || 'mcat-1',
      name: modelName.trim(),
      description: modelDesc.trim() || 'موديل فرن معدني مصنع داخل الورشة',
      photo: modelPhoto || MODEL_FOUR_803LA45_IMAGE,
      dimensions: {width: dimW, depth: dimD, height: dimH},
      pieces: [],
      assemblyOrder: steps.length > 0 ? steps : ['1. التقطيع', '2. اللحام', '3. الصباغة'],
    });
    setModelName('');
    setModelDesc('');
    setShowNewModelForm(false);
  };

  const handleAddPieceSubmit = (e: React.FormEvent, modelId: string) => {
    e.preventDefault();
    if (!pieceName.trim() || !pieceMaterialId || !onAddPiece) return;
    const mat = stockById.get(pieceMaterialId);
    const isBar = mat && mat.barLengthCm > 0;
    onAddPiece(modelId, {
      name: pieceName.trim(),
      materialId: pieceMaterialId,
      quantity: Math.max(1, Number(pieceQty)),
      sizeCm: isBar ? Math.max(1, Number(pieceSizeCm)) : 0,
      sizeLabel: isBar ? `${pieceSizeCm} cm` : 'قطعة كاملة',
    });
    setPieceName('');
    setPieceQty(1);
    setAddingPieceForModel(null);
  };

  return (
    <div
      dir="rtl"
      className={`fixed inset-0 z-40 ${
        hideSidebarPadding ? '' : 'pl-[68px] sm:pl-[80px]'
      } overflow-hidden glass-workspace-bg text-slate-800 animate-fade-slide-up`}
    >
      {/* ===================================================================== */}
      {/* STEP 1 & STEP 2 ROOT LAYER                                            */}
      {/* ===================================================================== */}
      <div className="relative flex h-full w-full flex-col justify-between">
        {/* Minimal Floating Corner Controls (No Top Bar) */}
        <div className="pointer-events-none absolute inset-x-0 top-0 z-30 flex items-center justify-between p-3 sm:p-5">
          <div className="pointer-events-auto flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (startWithCategories) {
                  if (selectedCatFilter !== 'categories' && !initialCategoryId) {
                    setSelectedCatFilter('categories');
                  } else {
                    onBack();
                  }
                  return;
                }
                if (selectedCatFilter !== 'all' && !initialCategoryId) {
                  setSelectedCatFilter('all');
                } else {
                  onBack();
                }
              }}
              className="neu-btn flex h-11 items-center gap-2 rounded-[20px] px-4 text-sm font-extrabold text-slate-800 hover:text-red-600"
            >
              <ArrowRight className="h-4 w-4 text-red-600" />
              <span>Retour</span>
            </button>
            {showingCategoriesPage ? (
              <span className="style-thermal-title px-2 text-lg sm:text-2xl font-extrabold">
                Catégories
              </span>
            ) : (
              selectedCatFilter !== 'all' && (
                <span className="neu-inset rounded-[20px] px-3.5 py-2 text-xs sm:text-sm font-extrabold text-slate-800">
                  {catNameById.get(selectedCatFilter) ?? ''} ({filteredModels.length})
                </span>
              )
            )}
          </div>

          {isDeveloper && (
            <div className="pointer-events-auto flex items-center gap-2">
              <button
                type="button"
                onClick={() => setDevCatBarOpen((v) => !v)}
                className={`flex h-11 items-center gap-2 rounded-[20px] px-3.5 text-xs sm:text-sm font-extrabold ${
                  devCatBarOpen ? 'neu-pressed text-red-600' : 'neu-btn text-slate-800'
                }`}
              >
                <SlidersHorizontal className="h-4 w-4 text-slate-600" />
                <span>كاتيكوري</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setModelCategoryId(
                    selectedCatFilter && selectedCatFilter !== 'all'
                      ? selectedCatFilter
                      : categories[0]?.id ?? 'mcat-1',
                  );
                  setShowNewModelForm(true);
                }}
                className="glass-btn-red flex h-11 items-center gap-2 rounded-[20px] px-4 text-xs sm:text-sm font-extrabold"
              >
                <Plus className="h-4 w-4 stroke-[2.75]" />
                <span>إضافة موديل</span>
              </button>
            </div>
          )}
        </div>

        {/* Optional Developer Category Management Bar */}
        {isDeveloper && devCatBarOpen && (
          <div className="absolute inset-x-4 top-20 z-30 mx-auto max-w-4xl neu-card rounded-[20px] p-3 sm:p-4 space-y-3 animate-fade-slide-up">
            {onAddCategory && (
              <form onSubmit={handleCreateCategory} className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  placeholder="إضافة كاتيكوري جديدة..."
                  className="neu-inset flex-1 min-w-[180px] rounded-[20px] px-3 py-2 text-xs sm:text-sm font-bold text-slate-800 outline-none"
                />
                <button
                  type="submit"
                  className="glass-btn-red inline-flex items-center gap-1.5 rounded-[20px] px-4 py-2 text-xs font-extrabold"
                >
                  <FolderPlus className="h-4 w-4" />
                  <span>+ كاتيكوري</span>
                </button>
              </form>
            )}

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setSelectedCatFilter('all')}
                className={`rounded-[20px] px-3 py-1.5 text-xs font-extrabold ${
                  selectedCatFilter === 'all' ? 'neu-pressed text-red-600' : 'neu-btn text-slate-800'
                }`}
              >
                الكل ({models.length})
              </button>
              {categories.map((cat) => {
                const active = selectedCatFilter === cat.id;
                const isRenaming = renamingCatId === cat.id;
                return (
                  <div
                    key={cat.id}
                    className={`flex items-center gap-1 rounded-[20px] p-1 ${
                      active ? 'neu-pressed text-red-600' : 'neu-btn text-slate-700'
                    }`}
                  >
                    {isRenaming && onRenameCategory ? (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          onRenameCategory(cat.id, renameDraft);
                          setRenamingCatId(null);
                        }}
                        className="flex items-center gap-1"
                      >
                        <input
                          type="text"
                          value={renameDraft}
                          onChange={(e) => setRenameDraft(e.target.value)}
                          className="neu-inset w-24 rounded-[14px] px-2 py-0.5 text-xs font-bold text-slate-800 outline-none"
                        />
                        <button
                          type="submit"
                          className="glass-btn-red rounded-[14px] px-2 py-0.5 text-xs font-extrabold"
                        >
                          حفظ
                        </button>
                      </form>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => setSelectedCatFilter(cat.id)}
                          className="px-2.5 py-0.5 text-xs font-extrabold"
                        >
                          {cat.name}
                        </button>
                        {onRenameCategory && (
                          <button
                            type="button"
                            onClick={() => {
                              setRenamingCatId(cat.id);
                              setRenameDraft(cat.name);
                            }}
                            className="p-1 text-slate-600 hover:text-red-600"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                        )}
                        {onDeleteCategory && categories.length > 1 && (
                          <button
                            type="button"
                            onClick={() => onDeleteCategory(cat.id)}
                            className="p-1 text-slate-600 hover:text-red-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* STEP 1 (MANAGER): CATEGORIES PAGE | STEP 2: MODÈLES CIRCULAR CAROUSEL */}
        {showingCategoriesPage ? (
          <div
            className={`flex-1 overflow-y-auto smooth-scroll px-4 sm:px-8 pt-20 ${
              hideSidebarPadding ? 'pb-20' : 'pb-8'
            }`}
          >
            {categories.length === 0 ? (
              <div className="flex h-full items-center justify-center">
                <EmptyMonochromeArt label="Aucune catégorie" />
              </div>
            ) : (
              <div className="mx-auto grid w-full max-w-6xl min-h-full grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 content-center">
                {categories.map((cat) => {
                  const catModels = models.filter((m) => m.categoryId === cat.id);
                  const coverPhoto = catModels[0]?.photo;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setSelectedCatFilter(cat.id)}
                      className="style-impressionist-card neu-card group relative flex min-h-[200px] sm:min-h-[260px] flex-col items-center justify-center gap-2 overflow-hidden rounded-[20px] p-6 text-center transition-all duration-300 hover:scale-[1.015] active:scale-[0.98]"
                    >
                      {coverPhoto ? (
                        <>
                          <img
                            src={coverPhoto}
                            alt={cat.name}
                            referrerPolicy="no-referrer"
                            draggable={false}
                            className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-[#03091B]/85 via-[#071530]/45 to-[#03091B]/65 transition-colors duration-300 group-hover:from-red-950/75 group-hover:via-[#071530]/40" />
                        </>
                      ) : (
                        <Box className="relative z-10 h-12 w-12 text-slate-500 mb-1" />
                      )}
                      <span
                        dir="auto"
                        className={`relative z-10 text-3xl sm:text-4xl font-black transition-transform duration-300 group-hover:scale-105 ${
                          coverPhoto
                            ? 'text-white drop-shadow-[0_6px_22px_rgba(0,0,0,0.9)]'
                            : 'text-slate-800 dark:text-white'
                        }`}
                      >
                        {cat.name}
                      </span>
                      <span
                        dir="ltr"
                        className={`relative z-10 text-xs sm:text-sm font-extrabold tabular-nums ${
                          coverPhoto ? 'text-white/85' : 'text-slate-500 dark:text-slate-300'
                        }`}
                      >
                        {catModels.length} {catModels.length <= 1 ? 'modèle' : 'modèles'}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          <div className="flex flex-1 items-center justify-center px-2">
            {carouselItems.length === 0 ? (
              <EmptyMonochromeArt label="Aucun modèle" />
            ) : (
              <div style={{width: '100%', height: '560px', position: 'relative'}}>
                <CircularCarousel
                  key={selectedCatFilter}
                  items={carouselItems}
                  preset="cylinder"
                  intro="rise"
                  cardWidth={280}
                  aspectRatio={1}
                  speed={14}
                  captions={false}
                  gap={25}
                  tilt={-5}
                  curve={1}
                  perspective={2500}
                  autoplay={false}
                  interval={3}
                  direction="left"
                  momentum={0.6}
                  snap
                  pauseOnHover
                  focusOnClick
                  draggable
                  parallax={0.3}
                  stretch={0.5}
                  fadeColor={
                    typeof document !== 'undefined' &&
                    document.documentElement.classList.contains('dark')
                      ? '#121212'
                      : '#E0E5EC'
                  }
                  depthFade={0.55}
                  innerShade={0.6}
                  cornerRadius={20}
                  cleanCards
                  onSelectItem={handleSelectCarouselItem}
                />
              </div>
            )}
          </div>
        )}
      </div>

      {/* ===================================================================== */}
      {/* STEP 3: SELECTED MODEL -> 4 SQUARES + PIÈCES & CUTTING METHOD         */}
      {/* ===================================================================== */}
      {expandedModel && expandedQuote && (
        <div
          dir="rtl"
          className={`fixed inset-0 z-[45] ${
            hideSidebarPadding ? '' : 'pl-[68px] sm:pl-[80px]'
          } flex flex-col overflow-y-auto smooth-scroll glass-workspace-bg text-slate-800 animate-fade-slide-up`}
        >
          {/* Main Content Container (Non-sticky inline header — NO top bar) */}
          <div
            className={`mx-auto flex w-full max-w-5xl flex-1 flex-col items-center px-3 sm:px-6 justify-start py-3 ${
              hideSidebarPadding ? 'pb-20' : devPiecesOpen ? 'pb-10' : ''
            }`}
          >
            <div className="mb-3 flex w-full flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <button
                  type="button"
                  onClick={() => setExpandedModelId(null)}
                  className="neu-btn flex h-10 items-center gap-1.5 rounded-[20px] px-3.5 text-xs sm:text-sm font-extrabold text-slate-800 hover:text-red-600 shrink-0"
                >
                  <ArrowRight className="h-4 w-4 text-red-600" />
                  <span>Retour</span>
                </button>
                <div className="min-w-0">
                  <h1 className="style-thermal-title truncate text-base sm:text-2xl font-extrabold" dir="auto">
                    {expandedModel.name}
                  </h1>
                  {startWithCategories && (
                    <p className="truncate text-xs font-bold text-slate-600 dark:text-slate-300" dir="auto">
                      {[
                        catNameById.get(expandedModel.categoryId),
                        `${expandedModel.dimensions.width}×${expandedModel.dimensions.depth}×${expandedModel.dimensions.height} cm`,
                        expandedModel.description &&
                        expandedModel.description.trim() !==
                          `${expandedModel.dimensions.width}×${expandedModel.dimensions.depth}×${expandedModel.dimensions.height} cm`
                          ? expandedModel.description.trim()
                          : null,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setDevPiecesOpen((v) => !v)}
                  className={`flex h-10 items-center gap-1.5 rounded-[20px] px-3 text-xs font-extrabold ${
                    devPiecesOpen ? 'neu-pressed text-red-600' : 'neu-btn text-slate-800'
                  }`}
                >
                  <Wrench className="h-4 w-4" />
                  <span>Pièces ({expandedModel.pieces.length})</span>
                </button>
                {isDeveloper && onUpdateModel && (
                  <button
                    type="button"
                    onClick={() => setEditingModuleOpen(true)}
                    aria-label="تعديل الموديل"
                    className="neu-btn-round flex h-10 w-10 items-center justify-center rounded-full text-slate-700 hover:text-red-600"
                  >
                    <Edit3 className="h-4 w-4" />
                  </button>
                )}
                {isDeveloper && onDeleteModel && (
                  <button
                    type="button"
                    onClick={() => {
                      const targetId = expandedModel.id;
                      setExpandedModelId(null);
                      onDeleteModel(targetId);
                    }}
                    aria-label="حذف الموديل"
                    className="neu-btn-round flex h-10 w-10 items-center justify-center rounded-full text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
            <div className="grid w-full max-w-[min(92vw,540px)] sm:max-w-[min(74vh,620px)] grid-cols-2 grid-rows-2 gap-3 sm:gap-5">
              {/* 1. CALCULATRICE */}
              <button
                type="button"
                onClick={() => {
                  setCalcDraftText(String(orderQty));
                  setShowCalcMaterials(false);
                  setCalculatorFullScreenOpen(true);
                }}
                className="neu-btn group relative flex aspect-square w-full flex-col justify-between overflow-hidden rounded-[20px] p-3 sm:p-5 text-center transition-all duration-300 hover:scale-[1.02] active:scale-[0.98]"
              >
                <div className="flex w-full items-center justify-between gap-1.5">
                  <span className="style-pixel-icon flex h-8 w-8 sm:h-10 sm:w-10 items-center justify-center text-red-600">
                    <Calculator className="h-4 w-4 sm:h-5 sm:w-5" />
                  </span>
                  <span className="neu-btn-round flex h-8 w-8 items-center justify-center rounded-full text-slate-600 group-hover:text-red-600">
                    <Maximize2 className="h-3.5 w-3.5" />
                  </span>
                </div>

                <div className="neu-inset my-auto flex w-full flex-col items-center justify-center gap-1 rounded-[20px] px-3 py-3 sm:py-4">
                  <p
                    className="font-mono text-xl sm:text-3xl font-black text-slate-800 tabular-nums truncate"
                    dir="ltr"
                  >
                    {orderQty} ×
                  </p>
                  {!noMoney && (
                    <p
                      className="px-2 py-0.5 font-mono text-xs sm:text-base font-extrabold text-red-600 tabular-nums truncate"
                      dir="ltr"
                    >
                      {expandedQuote.grandTotalPrice.toLocaleString('fr-FR')} DH
                    </p>
                  )}
                </div>

                <span className="w-full truncate text-sm sm:text-lg font-black text-slate-800">
                  Calculatrice
                </span>
              </button>

              {/* 2. MATIÈRES PREMIÈRES */}
              <button
                type="button"
                onClick={() => setMaterialsFullScreenOpen(true)}
                className="neu-btn group relative flex aspect-square w-full flex-col justify-between overflow-hidden rounded-[20px] p-3 sm:p-5 text-center transition-all duration-300 hover:scale-[1.02] active:scale-[0.98]"
              >
                <div className="flex w-full items-center justify-between gap-1.5">
                  <span className="style-pixel-icon flex h-8 w-8 sm:h-10 sm:w-10 items-center justify-center text-slate-700">
                    <Layers className="h-4 w-4 sm:h-5 sm:w-5" />
                  </span>
                  <span className="neu-btn-round flex h-8 w-8 items-center justify-center rounded-full text-slate-600 group-hover:text-red-600">
                    <Maximize2 className="h-3.5 w-3.5" />
                  </span>
                </div>

                {/* 2x2 Mini Preview of Raw Materials */}
                <div className="my-auto grid w-full grid-cols-2 gap-1.5 sm:gap-2 py-1">
                  {expandedQuote.costRows.slice(0, 4).map((row) => (
                    <div
                      key={row.materialId}
                      className="neu-inset relative aspect-[16/10] w-full overflow-hidden rounded-[14px]"
                    >
                      {row.materialPhoto ? (
                        <img
                          src={row.materialPhoto}
                          alt={row.materialName}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-[#E0E5EC]">
                          <Package className="h-4 w-4 text-slate-500" />
                        </div>
                      )}
                      {!noMoney && (
                        <span
                          className="absolute top-0.5 left-0.5 rounded-md bg-[#E0E5EC]/90 px-1 py-0.5 font-mono text-[8px] sm:text-[9px] font-black text-red-600 tabular-nums"
                          dir="ltr"
                        >
                          {row.unitPrice}
                        </span>
                      )}
                    </div>
                  ))}
                </div>

                <span className="w-full truncate text-sm sm:text-lg font-black text-slate-800">
                  Matières Premières
                </span>
              </button>

              {/* 3. 3D */}
              <button
                type="button"
                onClick={() => {
                  setMedia3DTab('3d');
                  setMedia3DFullScreenOpen(true);
                }}
                className="neu-btn group relative flex aspect-square w-full flex-col justify-between overflow-hidden rounded-[20px] p-3 sm:p-5 text-center transition-all duration-300 hover:scale-[1.02] active:scale-[0.98]"
              >
                <div className="flex w-full items-center justify-between gap-1.5 z-10">
                  <span className="style-iridescent-3d rounded-[20px] px-2.5 py-1 text-[11px] sm:text-xs font-black">
                    360°
                  </span>
                  <span className="neu-btn-round flex h-8 w-8 items-center justify-center rounded-full text-slate-600 group-hover:text-red-600">
                    <Maximize2 className="h-3.5 w-3.5" />
                  </span>
                </div>

                <div className="relative flex flex-1 w-full items-center justify-center overflow-hidden">
                  <div className="scale-[0.62] sm:scale-[0.82] md:scale-95 pointer-events-none">
                    <InteractiveOven3DBox
                      width={expandedModel.dimensions.width}
                      depth={expandedModel.dimensions.depth}
                      height={expandedModel.dimensions.height}
                      modelName={expandedModel.name}
                      previewOnly
                    />
                  </div>
                </div>

                <span className="relative z-10 w-full truncate text-sm sm:text-lg font-black text-slate-800">
                  3D
                </span>
              </button>

              {/* 4. PHOTO */}
              <button
                type="button"
                onClick={() => {
                  setMedia3DTab('photo');
                  setMedia3DFullScreenOpen(true);
                }}
                className="neu-card style-impressionist-card group relative flex aspect-square w-full flex-col justify-between overflow-hidden rounded-[20px] p-3 sm:p-5 text-center transition-all duration-300 hover:scale-[1.02] active:scale-[0.98]"
              >
                <img
                  src={expandedModel.photo}
                  alt={expandedModel.name}
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-black/30" />

                <div className="relative z-10 flex w-full items-center justify-end">
                  <span className="neu-btn-round flex h-8 w-8 items-center justify-center rounded-full text-slate-700 group-hover:text-red-600">
                    <Maximize2 className="h-3.5 w-3.5" />
                  </span>
                </div>

                <span
                  className="relative z-10 w-full truncate text-sm sm:text-lg font-black text-white"
                  style={{textShadow: '0 2px 10px rgba(0,0,0,0.95)'}}
                >
                  Photo
                </span>
              </button>
            </div>

            {/* Detail Popup Pieces & Assembly Section */}
            {devPiecesOpen && (
              <div className="space-y-4 pt-4 animate-fade-slide-up w-full">
                <section className="neu-card rounded-[20px] p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h3 className="text-base sm:text-lg font-extrabold text-slate-800">
                      Pièces · {expandedModel.name} ({expandedModel.pieces.length})
                    </h3>
                    {isDeveloper && onAddPiece && (
                      <button
                        type="button"
                        onClick={() => {
                          setAddingPieceForModel(
                            addingPieceForModel === expandedModel.id ? null : expandedModel.id,
                          );
                          setPieceMaterialId(stock[0]?.id ?? '');
                        }}
                        className="glass-btn-red inline-flex items-center gap-2 rounded-[20px] px-4 py-2 text-xs sm:text-sm font-extrabold min-h-[42px]"
                      >
                        <Plus className="h-4 w-4 stroke-[2.5]" />
                        <span>+ Zid 9t3a</span>
                      </button>
                    )}
                  </div>

                  {isDeveloper && addingPieceForModel === expandedModel.id && (
                    <form
                      onSubmit={(e) => handleAddPieceSubmit(e, expandedModel.id)}
                      className="neu-inset grid grid-cols-1 sm:grid-cols-5 gap-2.5 rounded-[20px] p-4"
                    >
                      <select
                        value={pieceMaterialId}
                        onChange={(e) => setPieceMaterialId(e.target.value)}
                        className="neu-inset rounded-[20px] px-3 py-2.5 text-sm font-semibold text-slate-800 outline-none"
                      >
                        {stock.map((m) => (
                          <option key={m.id} value={m.id} className="bg-[#E0E5EC] text-slate-800">
                            {m.name}
                          </option>
                        ))}
                      </select>
                      <input
                        type="text"
                        required
                        placeholder="اسم القطعة (مثال: Cadre 250cm)"
                        value={pieceName}
                        onChange={(e) => setPieceName(e.target.value)}
                        className="neu-inset rounded-[20px] px-3 py-2.5 text-sm text-slate-800 outline-none"
                      />
                      <input
                        type="number"
                        min={1}
                        placeholder="الكمية"
                        value={pieceQty}
                        onChange={(e) => setPieceQty(Number(e.target.value))}
                        className="neu-inset rounded-[20px] px-3 py-2.5 text-sm text-slate-800 tabular-nums outline-none"
                      />
                      <input
                        type="number"
                        min={0}
                        placeholder="القياس cm"
                        value={pieceSizeCm}
                        onChange={(e) => setPieceSizeCm(Number(e.target.value))}
                        className="neu-inset rounded-[20px] px-3 py-2.5 text-sm text-slate-800 tabular-nums outline-none"
                      />
                      <button
                        type="submit"
                        className="glass-btn-red rounded-[20px] text-sm font-extrabold min-h-[44px]"
                      >
                        إضافة القطعة
                      </button>
                    </form>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {expandedModel.pieces.map((piece) => {
                      const mat = stockById.get(piece.materialId);
                      const cuttingDesc = formatDefaultCuttingMethod(piece, mat);
                      const isEditingCutting = editingPieceId === piece.id;
                      return (
                        <div
                          key={piece.id}
                          className="neu-card flex flex-col gap-2.5 rounded-[20px] p-3"
                        >
                          <div className="flex items-center justify-between gap-3">
                            <div className="flex items-center gap-3 min-w-0">
                              {mat?.photo ? (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setPreviewImage({
                                      src: mat.photo,
                                      title: `${piece.name} — ${mat.name}`,
                                    })
                                  }
                                  className="neu-inset h-12 w-12 shrink-0 overflow-hidden rounded-[14px]"
                                >
                                  <img
                                    src={mat.photo}
                                    alt={mat.name}
                                    referrerPolicy="no-referrer"
                                    className="h-full w-full object-cover"
                                  />
                                </button>
                              ) : (
                                <div className="neu-inset flex h-12 w-12 shrink-0 items-center justify-center rounded-[14px] text-slate-600">
                                  <Package className="h-5 w-5" />
                                </div>
                              )}
                              <div className="min-w-0">
                                <p className="text-sm font-extrabold text-slate-800 truncate" dir="auto">
                                  {piece.name}
                                </p>
                                <p className="text-xs font-bold text-red-600 truncate">
                                  {mat?.name ?? 'مادة أولية'}
                                </p>
                                <p className="text-xs text-slate-600 mt-0.5 tabular-nums">
                                  {piece.sizeLabel}
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              <span
                                className="neu-inset rounded-[14px] px-2.5 py-1 font-mono text-xs sm:text-sm font-extrabold text-slate-800 tabular-nums"
                                dir="ltr"
                              >
                                ×{piece.quantity}
                              </span>
                              {isDeveloper && onRemovePiece && (
                                <button
                                  type="button"
                                  onClick={() => onRemovePiece(expandedModel.id, piece.id)}
                                  aria-label="حذف القطعة"
                                  className="neu-btn-round flex h-8 w-8 items-center justify-center rounded-full text-slate-500 hover:text-red-600 transition-colors"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              )}
                            </div>
                          </div>

                          {/* Editable Méthode de Découpe shared across all roles */}
                          <div className="neu-inset rounded-[14px] p-2.5 space-y-1.5">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[10px] font-black text-slate-500">
                                Méthode de Découpe / طريقة التقطاع
                              </span>
                              {onUpdatePiece && !isEditingCutting && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingPieceId(piece.id);
                                    setCuttingMethodDraft(piece.cuttingMethod ?? cuttingDesc);
                                  }}
                                  className="inline-flex items-center gap-1 rounded-[10px] px-2 py-0.5 text-[10px] font-extrabold text-red-600 hover:bg-white/60"
                                >
                                  <Edit3 className="h-3 w-3" />
                                  <span>تعديل</span>
                                </button>
                              )}
                            </div>

                            {isEditingCutting ? (
                              <div className="space-y-1.5">
                                <input
                                  type="text"
                                  dir="auto"
                                  value={cuttingMethodDraft}
                                  onChange={(e) => setCuttingMethodDraft(e.target.value)}
                                  className="w-full rounded-[10px] bg-white/80 px-2.5 py-1.5 text-xs font-bold text-slate-800 outline-none"
                                />
                                <div className="flex items-center gap-1.5 justify-end">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      onUpdatePiece?.(expandedModel.id, piece.id, {
                                        cuttingMethod: cuttingMethodDraft.trim(),
                                      });
                                      setEditingPieceId(null);
                                    }}
                                    className="glass-btn-red rounded-[10px] px-2.5 py-1 text-[11px] font-extrabold"
                                  >
                                    حفظ
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setEditingPieceId(null)}
                                    className="neu-btn rounded-[10px] px-2.5 py-1 text-[11px] font-bold text-slate-600"
                                  >
                                    ✕
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <p className="text-xs font-bold text-slate-700 leading-snug" dir="auto">
                                {cuttingDesc}
                              </p>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>

                {expandedModel.assemblyOrder.length > 0 && (
                  <section className="neu-card rounded-[20px] p-5 space-y-3">
                    <div className="flex items-center gap-2 text-red-600">
                      <ListOrdered className="h-5 w-5" />
                      <h3 className="text-base font-extrabold text-slate-800">ترتيب التجميع واللحام</h3>
                    </div>
                    <ol className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-sm text-slate-700">
                      {expandedModel.assemblyOrder.map((step, i) => (
                        <li
                          key={i}
                          className="neu-inset rounded-[20px] px-4 py-2.5 leading-relaxed"
                        >
                          {step}
                        </li>
                      ))}
                    </ol>
                  </section>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* FULL-SCREEN PHOTO ONLY (NO COMBINED BAR)                              */}
      {/* ===================================================================== */}
      {expandedModel && media3DFullScreenOpen && media3DTab === 'photo' && (
        <div
          dir="ltr"
          className="fixed inset-0 z-[75] flex flex-col justify-between bg-[#E0E5EC] text-slate-800 select-none animate-fade-slide-up"
        >
          <div className="style-thermal-header flex items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <span className="style-thermal-title truncate text-base sm:text-xl font-black" dir="auto">
              {expandedModel.name}
            </span>
            <button
              type="button"
              onClick={() => setMedia3DFullScreenOpen(false)}
              aria-label="Fermer"
              className="neu-btn-round glass-btn-red flex h-11 w-11 items-center justify-center rounded-full shrink-0"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="style-blurred-photo-frame flex flex-1 items-center justify-center m-3 sm:m-6 p-4 sm:p-8">
            <img
              src={expandedModel.photo}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              className="style-blurred-photo-bg"
            />
            <img
              src={expandedModel.photo}
              alt={expandedModel.name}
              referrerPolicy="no-referrer"
              className="style-lens-img relative z-10 max-h-full max-w-full rounded-[20px] object-contain"
            />
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* FULL-SCREEN 3D ONLY (NO COMBINED BAR)                                 */}
      {/* ===================================================================== */}
      {expandedModel && media3DFullScreenOpen && media3DTab === '3d' && (
        <div
          dir="ltr"
          className="fixed inset-0 z-[75] flex flex-col justify-between bg-[#E0E5EC] text-slate-800 select-none animate-fade-slide-up"
        >
          <div className="style-thermal-header flex items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <div className="flex items-center gap-3 min-w-0">
              <span className="truncate text-base sm:text-xl font-black text-slate-800" dir="auto">
                {expandedModel.name} · 3D
              </span>
              <span className="hidden sm:inline font-mono text-xs text-slate-500 tabular-nums">
                {expandedModel.dimensions.width}×{expandedModel.dimensions.depth}×
                {expandedModel.dimensions.height} cm
              </span>
            </div>

            <button
              type="button"
              onClick={() => setMedia3DFullScreenOpen(false)}
              aria-label="Fermer"
              className="neu-btn-round glass-btn-red flex h-11 w-11 items-center justify-center rounded-full shrink-0"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="flex flex-1 flex-col overflow-hidden">
            <InteractiveOven3DStage
              width={expandedModel.dimensions.width}
              depth={expandedModel.dimensions.depth}
              height={expandedModel.dimensions.height}
              initialScale={1.6}
            />
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* FULL-SCREEN MATIÈRES PREMIÈRES (NO SCROLL, COMPACT SQUARES, TOP-RIGHT 35px X) */}
      {/* ===================================================================== */}
      {expandedModel && expandedQuote && materialsFullScreenOpen && (
        <div
          dir="ltr"
          className="fixed inset-0 z-[82] flex h-screen w-screen flex-col overflow-hidden bg-[#E0E5EC] p-3 sm:p-5 text-slate-800 animate-fade-slide-up"
        >
          <div className="flex shrink-0 items-center justify-between gap-3 pb-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <Layers className="h-5 w-5 text-red-600 shrink-0" />
              <h2 className="style-thermal-title truncate text-base sm:text-xl font-black" dir="auto">
                Matières Premières · {expandedModel.name}
              </h2>
            </div>

            <button
              type="button"
              onClick={() => setMaterialsFullScreenOpen(false)}
              aria-label="Fermer"
              className="flex h-[35px] w-[35px] shrink-0 items-center justify-center rounded-full bg-white text-red-600 shadow-md transition-transform hover:scale-105 active:scale-95"
            >
              <X className="h-4 w-4 stroke-[2.75]" />
            </button>
          </div>

          <div
            className={`mx-auto grid w-full max-w-4xl flex-1 min-h-0 overflow-hidden auto-rows-fr gap-2.5 sm:gap-4 ${
              expandedQuote.costRows.length > 4 ? 'grid-cols-2 sm:grid-cols-3' : 'grid-cols-2'
            }`}
          >
            {expandedQuote.costRows.map((row) => {
              const oneFourRow = singleUnitQuote?.costRows.find(
                (r) => r.materialId === row.materialId,
              );
              const qtyValue = oneFourRow?.neededUnits ?? row.neededUnits;
              return (
                <article
                  key={row.materialId}
                  className="neu-card flex h-full min-h-0 flex-col items-center justify-center gap-1.5 overflow-hidden rounded-[20px] p-3 text-center"
                >
                  <h3 className="w-full truncate text-xs sm:text-base font-black text-slate-800" dir="auto">
                    {row.materialName}
                  </h3>
                  <p className="neu-inset rounded-[14px] px-3 py-1 font-mono text-sm sm:text-lg font-black text-slate-800 tabular-nums">
                    {qtyValue} {row.unitLabel}
                  </p>
                  {!noMoney && (
                    <p className="font-mono text-sm sm:text-lg font-black text-red-600 tabular-nums">
                      {row.unitPrice.toLocaleString('fr-FR')} DH
                    </p>
                  )}
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* FULL-SCREEN CALCULATRICE (NO SCROLL, NO CALCULER BTN, PIÈCES BTN)     */}
      {/* ===================================================================== */}
      {expandedModel && expandedQuote && calculatorFullScreenOpen && (
        <div
          dir="ltr"
          className="fixed inset-0 z-[75] flex h-screen w-screen flex-col justify-between overflow-hidden bg-[#E0E5EC] p-3 sm:p-4 text-slate-800 animate-fade-slide-up"
        >
          {/* Compact Top Row: Pièces(N) on left + Model Name + small 35px round white/red X on top-right */}
          <div className="mx-auto flex w-full max-w-xl shrink-0 items-center justify-between gap-2 pb-1">
            <button
              type="button"
              onClick={() => setCalcPiecesOpen(true)}
              className="neu-btn flex h-9 items-center gap-1.5 rounded-[20px] px-3 text-xs font-extrabold text-slate-800 hover:text-red-600 shrink-0"
            >
              <Wrench className="h-3.5 w-3.5 text-red-600" />
              <span>Pièces ({expandedModel.pieces.length})</span>
            </button>

            <span className="style-thermal-title truncate text-xs sm:text-sm font-black" dir="auto">
              {expandedModel.name}
            </span>

            <button
              type="button"
              onClick={() => {
                setShowCalcMaterials(false);
                setCalcPiecesOpen(false);
                setCalculatorFullScreenOpen(false);
              }}
              aria-label="Fermer"
              className="flex h-[35px] w-[35px] shrink-0 items-center justify-center rounded-full bg-white text-red-600 shadow-md transition-transform hover:scale-105 active:scale-95"
            >
              <X className="h-4 w-4 stroke-[2.75]" />
            </button>
          </div>

          {/* Center Stack: Fits 100vh cleanly with ZERO Scroll */}
          <div className="mx-auto flex w-full max-w-xl flex-1 min-h-0 flex-col justify-center gap-2 sm:gap-2.5 overflow-hidden">
            {/* Top Neumorphic Card: Auto Live Calculation (NO Calculer Button) */}
            <section className="neu-card flex flex-col items-center rounded-[20px] px-3 py-2.5 sm:px-5 sm:py-3 gap-1.5">
              <span className="text-center text-[11px] sm:text-xs font-extrabold uppercase tracking-wider text-slate-600">
                Total d Four
              </span>

              <input
                type="number"
                min={1}
                max={50000}
                value={calcDraftText}
                onChange={(e) => {
                  const val = e.target.value;
                  setCalcDraftText(val);
                  const parsed = parseInt(val.replace(/[^\d]/g, ''), 10);
                  if (Number.isFinite(parsed) && parsed > 0) {
                    setOrderQty(Math.min(50000, parsed));
                  }
                }}
                className="neu-inset style-fluted-input mx-auto h-12 sm:h-14 w-40 sm:w-48 rounded-[20px] px-3 text-center font-mono text-3xl sm:text-4xl font-black text-slate-800 tabular-nums outline-none"
              />

              <button
                type="button"
                onClick={() => setQtyPadOpen(true)}
                className="neu-btn mx-auto h-7 rounded-[20px] px-4 text-[11px] font-extrabold text-slate-700 hover:text-red-600"
              >
                Modifier
              </button>

              {/* Small Equal 100 - 150 - 300 Centered */}
              <div className="mx-auto grid w-full max-w-[240px] grid-cols-3 gap-2">
                {[100, 150, 300].map((preset) => {
                  const isSelected = orderQty === preset && Number(calcDraftText) === preset;
                  return (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => handleQuickPreset(preset)}
                      className={`h-8 rounded-[20px] font-mono text-xs font-black tabular-nums transition-all ${
                        isSelected
                          ? 'neu-pressed text-red-600'
                          : 'neu-btn text-slate-700 hover:text-red-600'
                      }`}
                    >
                      {preset}
                    </button>
                  );
                })}
              </div>
            </section>

            {/* TOTAL NET Card */}
            <section className="neu-card style-ascii-box flex items-center justify-between gap-2 rounded-[20px] px-4 py-2.5 sm:py-3">
              <div className="min-w-0">
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-red-600">
                  {noMoney ? 'TOTAL' : 'TOTAL NET'}
                </p>
                <p className="truncate text-sm sm:text-base font-black text-slate-800 tabular-nums" dir="auto">
                  {expandedQuote.quantity.toLocaleString('fr-FR')} × {expandedModel.name}
                </p>
              </div>

              {!noMoney && (
                <div className="text-right shrink-0">
                  <p className="neu-inset inline-block rounded-[16px] px-2.5 py-0.5 font-mono text-lg sm:text-xl font-black text-red-600 tabular-nums">
                    {expandedQuote.grandTotalPrice.toLocaleString('fr-FR')} DH
                  </p>
                  <p className="mt-0.5 font-mono text-[10px] font-bold text-slate-600 tabular-nums">
                    1 Four : {expandedQuote.pricePerFour.toLocaleString('fr-FR')} DH
                  </p>
                </div>
              )}
            </section>

            {/* Matières Premières Card */}
            <button
              type="button"
              onClick={() => setShowCalcMaterials(true)}
              className="neu-btn flex items-center justify-between gap-3 rounded-[20px] px-4 py-2.5 text-left"
            >
              <div className="flex items-center gap-2.5">
                <span className="neu-inset flex h-8 w-8 items-center justify-center rounded-[12px] text-slate-700">
                  <Layers className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-xs sm:text-sm font-black text-slate-800">
                    Matières Premières
                  </p>
                  <p className="text-[11px] font-bold text-slate-500">
                    {expandedQuote.costRows.length} matériaux
                  </p>
                </div>
              </div>
              <span className="neu-btn-round flex h-7 w-7 items-center justify-center rounded-full text-slate-600">
                <Maximize2 className="h-3.5 w-3.5" />
              </span>
            </button>

            {/* Bottom Buttons: Découpe + Commander */}
            <div className={`grid gap-2 ${noMoney ? 'grid-cols-1' : 'grid-cols-2'}`}>
              <button
                type="button"
                onClick={() => setCuttingSheetOpen(true)}
                className="glass-btn-red flex h-10 items-center justify-center gap-2 rounded-[20px] px-4 text-xs sm:text-sm font-extrabold"
              >
                <Scissors className="h-4 w-4" />
                <span>Découpe</span>
              </button>

              {!noMoney && (
                <button
                  type="button"
                  onClick={handleAddOrder}
                  className={`flex h-10 items-center justify-center gap-2 rounded-[20px] px-4 text-xs sm:text-sm font-extrabold transition-all ${
                    orderAddedFlash
                      ? 'neu-pressed text-emerald-700'
                      : 'neu-btn text-slate-800 hover:text-red-600'
                  }`}
                >
                  {orderAddedFlash ? (
                    <>
                      <Check className="h-4 w-4" />
                      <span>Validé</span>
                    </>
                  ) : (
                    <>
                      <ShoppingBag className="h-4 w-4 text-slate-600" />
                      <span>Commander</span>
                    </>
                  )}
                </button>
              )}

              {isDeveloper && onDeductStock && (
                <button
                  type="button"
                  onClick={handleDeductFromStock}
                  className={`col-span-full h-9 rounded-[20px] px-4 text-xs font-extrabold transition-all ${
                    deductedFlash
                      ? 'neu-pressed text-emerald-700'
                      : 'neu-btn text-slate-700 hover:text-red-600'
                  }`}
                >
                  {deductedFlash
                    ? 'Stock mis à jour'
                    : `Stock (${expandedQuote.quantity})`}
                </button>
              )}
            </div>
          </div>

          {/* Pièces (N) + Editable Méthode de Découpe Modal inside Calculator */}
          {calcPiecesOpen && (
            <div className="fixed inset-0 z-[82] flex flex-col bg-[#E0E5EC] p-3 sm:p-5 text-slate-800 animate-fade-slide-up">
              <div className="mx-auto flex w-full max-w-4xl items-center justify-between gap-3 pb-3">
                <h3 className="style-thermal-title truncate text-base sm:text-xl font-black" dir="auto">
                  Pièces · {expandedModel.name} ({expandedModel.pieces.length})
                </h3>
                <button
                  type="button"
                  onClick={() => setCalcPiecesOpen(false)}
                  aria-label="Fermer"
                  className="flex h-[35px] w-[35px] shrink-0 items-center justify-center rounded-full bg-white text-red-600 shadow-md"
                >
                  <X className="h-4 w-4 stroke-[2.75]" />
                </button>
              </div>

              <div className="mx-auto grid w-full max-w-4xl flex-1 min-h-0 overflow-y-auto smooth-scroll grid-cols-1 sm:grid-cols-2 gap-3 pb-4 content-start">
                {expandedModel.pieces.map((piece) => {
                  const mat = stockById.get(piece.materialId);
                  const cuttingDesc = formatDefaultCuttingMethod(piece, mat);
                  const isEditing = editingPieceId === piece.id;
                  return (
                    <div key={piece.id} className="neu-card rounded-[20px] p-3.5 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-sm font-black text-slate-800 truncate" dir="auto">
                            {piece.name}
                          </p>
                          <p className="text-xs font-bold text-red-600">
                            {mat?.name ?? 'Matière'} · {piece.sizeLabel}
                          </p>
                        </div>
                        <span className="neu-inset rounded-[12px] px-2.5 py-1 font-mono text-xs font-black">
                          ×{piece.quantity}
                        </span>
                      </div>

                      <div className="neu-inset rounded-[14px] p-2.5 space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[10px] font-black text-slate-500">
                            Méthode de Découpe / طريقة التقطاع
                          </span>
                          {onUpdatePiece && !isEditing && (
                            <button
                              type="button"
                              onClick={() => {
                                setEditingPieceId(piece.id);
                                setCuttingMethodDraft(piece.cuttingMethod ?? cuttingDesc);
                              }}
                              className="inline-flex items-center gap-1 rounded-[10px] px-2 py-0.5 text-[10px] font-extrabold text-red-600"
                            >
                              <Edit3 className="h-3 w-3" />
                              <span>تعديل</span>
                            </button>
                          )}
                        </div>
                        {isEditing ? (
                          <div className="space-y-1.5">
                            <input
                              type="text"
                              dir="auto"
                              value={cuttingMethodDraft}
                              onChange={(e) => setCuttingMethodDraft(e.target.value)}
                              className="w-full rounded-[10px] bg-white/85 px-2.5 py-1.5 text-xs font-bold text-slate-800 outline-none"
                            />
                            <div className="flex items-center gap-1.5 justify-end">
                              <button
                                type="button"
                                onClick={() => {
                                  onUpdatePiece?.(expandedModel.id, piece.id, {
                                    cuttingMethod: cuttingMethodDraft.trim(),
                                  });
                                  setEditingPieceId(null);
                                }}
                                className="glass-btn-red rounded-[10px] px-2.5 py-1 text-[11px] font-extrabold"
                              >
                                حفظ
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingPieceId(null)}
                                className="neu-btn rounded-[10px] px-2.5 py-1 text-[11px] font-bold text-slate-600"
                              >
                                ✕
                              </button>
                            </div>
                          </div>
                        ) : (
                          <p className="text-xs font-bold text-slate-700 leading-snug" dir="auto">
                            {cuttingDesc}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Expanded Materials Overlay: NO SCROLL, COMPACT SQUARES (Name + Qty + Price), TOP-RIGHT 35px X */}
          {showCalcMaterials && (
            <div className="fixed inset-0 z-[82] flex h-screen w-screen flex-col overflow-hidden bg-[#E0E5EC] p-3 sm:p-5 text-slate-800 animate-fade-slide-up">
              <div className="mx-auto flex w-full max-w-4xl shrink-0 items-center justify-between gap-3 pb-3">
                <h3 className="style-thermal-title truncate text-base sm:text-xl font-black" dir="auto">
                  Matières Premières · {expandedQuote.quantity} × {expandedModel.name}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowCalcMaterials(false)}
                  aria-label="Fermer"
                  className="flex h-[35px] w-[35px] shrink-0 items-center justify-center rounded-full bg-white text-red-600 shadow-md transition-transform hover:scale-105 active:scale-95"
                >
                  <X className="h-4 w-4 stroke-[2.75]" />
                </button>
              </div>

              <div
                className={`mx-auto grid w-full max-w-4xl flex-1 min-h-0 overflow-hidden auto-rows-fr gap-2.5 sm:gap-4 ${
                  expandedQuote.costRows.length > 4 ? 'grid-cols-2 sm:grid-cols-3' : 'grid-cols-2'
                }`}
              >
                {expandedQuote.costRows.map((row) => (
                  <div
                    key={row.materialId}
                    className="neu-card flex h-full min-h-0 flex-col items-center justify-center gap-1.5 overflow-hidden rounded-[20px] p-3 text-center"
                  >
                    <p className="w-full truncate text-xs sm:text-base font-black text-slate-800" dir="auto">
                      {row.materialName}
                    </p>
                    <p className="neu-inset rounded-[14px] px-3 py-1 font-mono text-sm sm:text-lg font-black text-slate-800 tabular-nums">
                      {row.neededUnits.toLocaleString('fr-FR')} {row.unitLabel}
                    </p>
                    {!noMoney && (
                      <p className="font-mono text-sm sm:text-lg font-black text-red-600 tabular-nums">
                        {row.totalPrice.toLocaleString('fr-FR')} DH
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ===================================================================== */}
      {/* FULL-SCREEN MODIFIER HISAB (NO CALCULER BTN, TOP-RIGHT 35px X)        */}
      {/* ===================================================================== */}
      {qtyPadOpen && (
        <div
          dir="ltr"
          className="fixed inset-0 z-[85] flex flex-col justify-center overflow-hidden bg-[#E0E5EC] p-4 sm:p-6 text-slate-800 animate-fade-slide-up"
        >
          <button
            type="button"
            onClick={() => {
              commitCalculatorQty();
              setQtyPadOpen(false);
            }}
            aria-label="Fermer"
            className="fixed top-3.5 right-3.5 z-20 flex h-[35px] w-[35px] items-center justify-center rounded-full bg-white text-red-600 shadow-md"
          >
            <X className="h-4 w-4 stroke-[2.75]" />
          </button>

          <div className="mx-auto flex w-full max-w-md flex-col gap-2.5">
            <span className="text-sm font-black text-slate-600 text-center">
              Total d Four
            </span>

            <input
              type="number"
              min={1}
              max={50000}
              value={calcDraftText}
              onChange={(e) => {
                const val = e.target.value;
                setCalcDraftText(val);
                const parsed = parseInt(val.replace(/[^\d]/g, ''), 10);
                if (Number.isFinite(parsed) && parsed > 0) {
                  setOrderQty(Math.min(50000, parsed));
                }
              }}
              className="neu-inset style-fluted-input h-14 sm:h-16 w-full rounded-[20px] px-5 text-center font-mono text-4xl sm:text-5xl font-black text-slate-800 tabular-nums outline-none"
            />

            <div className="grid grid-cols-3 gap-2">
              {[100, 150, 300].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    handleQuickPreset(preset);
                    setQtyPadOpen(false);
                  }}
                  className="neu-btn h-10 rounded-[20px] font-mono text-base font-black text-red-600 tabular-nums"
                >
                  {preset}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-3 gap-2">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => handlePadDigit(d)}
                  className="neu-btn flex h-12 sm:h-14 items-center justify-center rounded-[20px] font-mono text-2xl font-black text-slate-800 active:scale-95"
                >
                  {d}
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  setCalcDraftText('1');
                  setOrderQty(1);
                }}
                className="neu-btn flex h-12 sm:h-14 items-center justify-center rounded-[20px] text-sm font-black text-red-600 active:scale-95"
              >
                Effacer
              </button>
              <button
                type="button"
                onClick={() => handlePadDigit('0')}
                className="neu-btn flex h-12 sm:h-14 items-center justify-center rounded-[20px] font-mono text-2xl font-black text-slate-800 active:scale-95"
              >
                0
              </button>
              <button
                type="button"
                onClick={handlePadBackspace}
                aria-label="Effacer un chiffre"
                className="neu-btn flex h-12 sm:h-14 items-center justify-center rounded-[20px] text-red-600 active:scale-95"
              >
                <Delete className="h-6 w-6 text-red-600" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                commitCalculatorQty();
                setQtyPadOpen(false);
              }}
              className="glass-btn-red flex h-11 w-full items-center justify-center gap-2 rounded-[20px] text-base font-black"
            >
              <Check className="h-5 w-5" />
              <span>OK</span>
            </button>
          </div>
        </div>
      )}


      {/* Cutting Order Sheet Modal ("ورقة القطاع") */}
      {cuttingSheetOpen && expandedQuote && (
        <CuttingOrderSheetModal
          report={expandedQuote}
          senderRole={activeRole}
          fullScreen={noMoney}
          hidePrices={noMoney}
          onSendAsNote={noMoney ? undefined : onAddNote}
          onClose={() => setCuttingSheetOpen(false)}
        />
      )}

      {/* Developer Add New Model Modal */}
      {isDeveloper && showNewModelForm && (
        <div
          onClick={() => setShowNewModelForm(false)}
          className="fixed inset-0 z-[60] flex items-center justify-center bg-[#E0E5EC]/75 backdrop-blur-sm p-4 overflow-y-auto"
        >
          <section
            onClick={(e) => e.stopPropagation()}
            className="neu-card w-full max-w-2xl rounded-[20px] p-5 sm:p-6 animate-fade-slide-up"
          >
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2 text-red-600">
                <Box className="h-5 w-5" />
                <h3 className="text-lg font-bold text-slate-800">إنشاء موديل جديد</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowNewModelForm(false)}
                className="neu-btn-round flex h-10 w-10 items-center justify-center rounded-full text-slate-700 hover:text-red-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateModel} className="space-y-4">
              <div className="flex flex-wrap items-center gap-4">
                <img
                  src={modelPhoto}
                  alt="صورة الموديل"
                  referrerPolicy="no-referrer"
                  className="neu-inset h-24 w-32 rounded-[20px] object-cover"
                />
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="neu-btn inline-flex items-center gap-2 rounded-[20px] px-4 py-2.5 text-sm font-semibold text-slate-800 min-h-[44px]"
                >
                  <Upload className="h-4 w-4 text-red-600" />
                  <span>رفع صورة الموديل</span>
                </button>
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
                  <span className="text-xs font-semibold text-slate-600">الكاتيكوري</span>
                  <select
                    value={modelCategoryId}
                    onChange={(e) => setModelCategoryId(e.target.value)}
                    className="neu-inset mt-1 w-full rounded-[20px] px-3.5 py-3 text-sm font-bold text-slate-800 outline-none"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id} className="bg-[#E0E5EC] text-slate-800">
                        {c.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className="text-xs font-semibold text-slate-600">اسم الموديل</span>
                  <input
                    type="text"
                    required
                    placeholder="مثال: فرن 803la45"
                    value={modelName}
                    onChange={(e) => setModelName(e.target.value)}
                    className="neu-inset mt-1 w-full rounded-[20px] px-3.5 py-3 text-sm font-bold text-slate-800 outline-none"
                  />
                </label>

                <div className="grid grid-cols-3 gap-2 sm:col-span-2">
                  <label className="block">
                    <span className="text-xs text-slate-600">العرض (cm)</span>
                    <input
                      type="number"
                      value={dimW}
                      onChange={(e) => setDimW(Number(e.target.value))}
                      className="neu-inset mt-1 w-full rounded-[20px] px-3 py-3 text-sm text-slate-800 tabular-nums outline-none"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs text-slate-600">العمق (cm)</span>
                    <input
                      type="number"
                      value={dimD}
                      onChange={(e) => setDimD(Number(e.target.value))}
                      className="neu-inset mt-1 w-full rounded-[20px] px-3 py-3 text-sm text-slate-800 tabular-nums outline-none"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs text-slate-600">العلو (cm)</span>
                    <input
                      type="number"
                      value={dimH}
                      onChange={(e) => setDimH(Number(e.target.value))}
                      className="neu-inset mt-1 w-full rounded-[20px] px-3 py-3 text-sm text-slate-800 tabular-nums outline-none"
                    />
                  </label>
                </div>

                <label className="block sm:col-span-2">
                  <span className="text-xs font-semibold text-slate-600">الوصف</span>
                  <input
                    type="text"
                    placeholder="مواصفات الفرن والمواد المستعملة..."
                    value={modelDesc}
                    onChange={(e) => setModelDesc(e.target.value)}
                    className="neu-inset mt-1 w-full rounded-[20px] px-3.5 py-3 text-sm text-slate-800 outline-none"
                  />
                </label>

                <label className="block sm:col-span-2">
                  <span className="text-xs font-semibold text-slate-600">
                    ترتيب التجميع (كل خطوة في سطر)
                  </span>
                  <textarea
                    rows={3}
                    value={assemblyText}
                    onChange={(e) => setAssemblyText(e.target.value)}
                    className="neu-inset mt-1 w-full rounded-[20px] px-3.5 py-2.5 text-sm text-slate-800 outline-none"
                  />
                </label>
              </div>

              <button
                type="submit"
                className="glass-btn-red flex items-center gap-2 rounded-[20px] px-6 py-3 text-sm font-extrabold min-h-[48px]"
              >
                <Check className="h-5 w-5" />
                <span>حفظ الموديل</span>
              </button>
            </form>
          </section>
        </div>
      )}

      {/* Material Photo Lightbox */}
      {previewImage && (
        <div
          onClick={() => setPreviewImage(null)}
          className="fixed inset-0 z-[70] flex items-center justify-center bg-[#E0E5EC]/75 backdrop-blur-sm p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="neu-card max-w-lg w-full overflow-hidden rounded-[20px] p-3"
          >
            <div className="flex h-9 items-center justify-between px-3 text-slate-800">
              <span className="truncate text-xs font-bold">{previewImage.title}</span>
              <button
                type="button"
                onClick={() => setPreviewImage(null)}
                className="neu-btn-round flex h-7 w-7 items-center justify-center rounded-full text-slate-700 hover:text-red-600"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="style-blurred-photo-frame rounded-[20px] p-2">
              <img
                src={previewImage.src}
                alt=""
                aria-hidden="true"
                referrerPolicy="no-referrer"
                className="style-blurred-photo-bg"
              />
              <img
                src={previewImage.src}
                alt={previewImage.title}
                referrerPolicy="no-referrer"
                className="style-lens-img relative z-10 max-h-[70vh] w-full rounded-[20px] object-contain"
              />
            </div>
          </div>
        </div>
      )}

      {isDeveloper && editingModuleOpen && expandedModel && onUpdateModel && (
        <DynamicModuleModal
          categories={categories}
          stock={stock}
          hidePrices={noMoney}
          editingModel={expandedModel}
          onSaveEdit={onUpdateModel}
          onDeleteModel={(id) => {
            setEditingModuleOpen(false);
            setExpandedModelId(null);
            onDeleteModel?.(id);
          }}
          onClose={() => setEditingModuleOpen(false)}
        />
      )}
    </div>
  );
};
