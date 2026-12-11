import React, {useRef, useState} from 'react';
import {
  ArrowRight,
  Box,
  Check,
  Edit3,
  FolderPlus,
  ListOrdered,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {MODEL_FOUR_803LA45_IMAGE} from '../../data/initialData';
import {ModelCategory, OvenModel, OvenPiece, StockMaterial} from '../../types';
import {InteractiveOven3DBox} from '../InteractiveOven3DBox';

interface ModelsSectionProps {
  categories: ModelCategory[];
  models: OvenModel[];
  stock: StockMaterial[];
  onAddCategory: (name: string) => void;
  onRenameCategory: (id: string, name: string) => void;
  onDeleteCategory: (id: string) => void;
  onAddModel: (model: Omit<OvenModel, 'id'>) => void;
  onDeleteModel: (id: string) => void;
  onAddPiece: (modelId: string, piece: Omit<OvenPiece, 'id'>) => void;
  onRemovePiece: (modelId: string, pieceId: string) => void;
  onBack: () => void;
}

function resizePhoto(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const w = 480;
        const h = 360;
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

export const ModelsSection: React.FC<ModelsSectionProps> = ({
  categories,
  models,
  stock,
  onAddCategory,
  onRenameCategory,
  onDeleteCategory,
  onAddModel,
  onDeleteModel,
  onAddPiece,
  onRemovePiece,
  onBack,
}) => {
  const [selectedCatFilter, setSelectedCatFilter] = useState<string>('all');
  const [newCatName, setNewCatName] = useState('');
  const [renamingCatId, setRenamingCatId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');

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

  // "+ Zid 9t3a" state per model
  const [addingPieceForModel, setAddingPieceForModel] = useState<string | null>(null);
  const [pieceName, setPieceName] = useState('');
  const [pieceMaterialId, setPieceMaterialId] = useState(stock[0]?.id ?? '');
  const [pieceQty, setPieceQty] = useState(1);
  const [pieceSizeCm, setPieceSizeCm] = useState(76);

  const fileRef = useRef<HTMLInputElement | null>(null);
  const stockById = new Map(stock.map((m) => [m.id, m]));
  const catNameById = new Map(categories.map((c) => [c.id, c.name]));

  const filteredModels =
    selectedCatFilter === 'all'
      ? models
      : models.filter((m) => m.categoryId === selectedCatFilter);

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
    if (!newCatName.trim()) return;
    onAddCategory(newCatName);
    setNewCatName('');
  };

  const handleCreateModel = (e: React.FormEvent) => {
    e.preventDefault();
    if (!modelName.trim()) return;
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
    if (!pieceName.trim() || !pieceMaterialId) return;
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
    <div className="space-y-6 animate-fade-slide-up pb-10 text-slate-800">
      {/* Header + Big + Button */}
      <div className="neu-card rounded-[20px] flex flex-wrap items-center justify-between gap-4 p-4">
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
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-800">
              MODELS / FOUR · إدارة الموديلات والكاتيكوري
            </h2>
            <p className="text-xs sm:text-sm text-slate-600">
              إضافة كاتيكوري غير محدودة، موديلات الأفران، القطع اللازمة من المخزون، والمعاينة 3D
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setModelCategoryId(
              selectedCatFilter !== 'all' ? selectedCatFilter : categories[0]?.id ?? 'mcat-1',
            );
            setShowNewModelForm((v) => !v);
          }}
          className="glass-btn-red flex items-center gap-2 rounded-[20px] px-5 py-3 text-base font-extrabold min-h-[52px]"
        >
          <Plus className="h-6 w-6 stroke-[2.75]" />
          <span>إضافة موديل جديد</span>
        </button>
      </div>

      {/* Category Manager Bar */}
      <section className="rounded-[20px] neu-card p-4 space-y-3">
        <form onSubmit={handleCreateCategory} className="flex flex-wrap items-center gap-2.5">
          <input
            type="text"
            value={newCatName}
            onChange={(e) => setNewCatName(e.target.value)}
            placeholder="إضافة كاتيكوري جديدة (مثال: أفران خاصة)..."
            className="neu-inset flex-1 min-w-[180px] rounded-[20px] px-3.5 py-2.5 text-sm font-bold text-slate-800 outline-none"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-[20px] glass-btn-red px-4 min-h-[44px] font-extrabold text-sm"
          >
            <FolderPlus className="h-4 w-4" />
            <span>+ كاتيكوري</span>
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setSelectedCatFilter('all')}
            className={`rounded-[20px] px-3.5 py-2 text-xs sm:text-sm font-extrabold transition-all ${
              selectedCatFilter === 'all'
                ? 'neu-pressed text-red-600'
                : 'neu-btn text-slate-700 hover:text-red-600'
            }`}
          >
            الكل ({models.length})
          </button>

          {categories.map((cat) => {
            const active = selectedCatFilter === cat.id;
            const isRenaming = renamingCatId === cat.id;
            const count = models.filter((m) => m.categoryId === cat.id).length;

            return (
              <div
                key={cat.id}
                className={`flex items-center gap-1 rounded-[20px] p-1 ${
                  active ? 'neu-pressed text-red-600' : 'neu-btn text-slate-700'
                }`}
              >
                {isRenaming ? (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      onRenameCategory(cat.id, renameDraft);
                      setRenamingCatId(null);
                    }}
                    className="flex items-center gap-1.5"
                  >
                    <input
                      type="text"
                      value={renameDraft}
                      onChange={(e) => setRenameDraft(e.target.value)}
                      className="neu-inset w-28 rounded-[20px] px-2.5 py-1 text-xs font-bold outline-none"
                    />
                    <button
                      type="submit"
                      className="glass-btn-red rounded-[20px] px-2.5 py-1 text-xs font-extrabold"
                    >
                      حفظ
                    </button>
                  </form>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => setSelectedCatFilter(cat.id)}
                      className="px-3 py-1 text-xs sm:text-sm font-extrabold"
                    >
                      {cat.name} ({count})
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setRenamingCatId(cat.id);
                        setRenameDraft(cat.name);
                      }}
                      title="تغيير الاسم"
                      className="p-1.5 text-slate-500 hover:text-red-600"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    {categories.length > 1 && (
                      <button
                        type="button"
                        onClick={() => onDeleteCategory(cat.id)}
                        title="حذف الكاتيكوري"
                        className="p-1.5 text-slate-500 hover:text-red-600"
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
      </section>

      {/* Add New Model Form */}
      {showNewModelForm && (
        <section className="rounded-[20px] neu-card p-5 sm:p-6 animate-fade-slide-up">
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
                className="h-24 w-32 rounded-[20px] object-cover"
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="neu-btn inline-flex items-center gap-2 rounded-[20px] px-4 py-2.5 text-sm font-semibold text-slate-800 hover:text-red-600 min-h-[44px]"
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
      )}

      {/* Models List */}
      <div className="space-y-6">
        {filteredModels.map((model) => (
          <article
            key={model.id}
            className="rounded-[20px] neu-card p-5 sm:p-6"
          >
            {/* Top Row: Photo + 3D Rotating Box + Model Info */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
              <div className="lg:col-span-4 overflow-hidden rounded-[20px] neu-inset p-1">
                <img
                  src={model.photo}
                  alt={model.name}
                  referrerPolicy="no-referrer"
                  className="h-56 lg:h-full w-full rounded-[16px] object-cover"
                />
              </div>

              <div className="lg:col-span-4">
                <InteractiveOven3DBox
                  width={model.dimensions.width}
                  depth={model.dimensions.depth}
                  height={model.dimensions.height}
                />
              </div>

              <div className="lg:col-span-4 flex flex-col justify-between rounded-[20px] neu-inset p-4">
                <div>
                  <p className="text-xs font-bold text-slate-500 mb-1">
                    {catNameById.get(model.categoryId) ?? 'أفران'}
                  </p>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-xl font-extrabold text-red-600" dir="auto">
                      {model.name}
                    </h3>
                    <button
                      type="button"
                      onClick={() => onDeleteModel(model.id)}
                      aria-label="حذف الموديل"
                      className="neu-btn-round flex h-9 w-9 items-center justify-center rounded-full text-red-600 shrink-0"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-slate-700">
                    {model.description}
                  </p>
                </div>

                <div className="style-topo-divider mt-4 flex items-center justify-between pt-3 text-xs text-slate-600 tabular-nums">
                  <span>عدد القطع: {model.pieces.length}</span>
                  <span>
                    الأبعاد: {model.dimensions.width}×{model.dimensions.depth}×
                    {model.dimensions.height} cm
                  </span>
                </div>
              </div>
            </div>

            {/* Pieces List + "+ Zid 9t3a" Button */}
            <div className="style-topo-divider mt-6 pt-5">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <h4 className="text-base sm:text-lg font-bold text-slate-800">
                  القطع المكونة للموديل ({model.pieces.length})
                </h4>
                <button
                  type="button"
                  onClick={() => {
                    setAddingPieceForModel(
                      addingPieceForModel === model.id ? null : model.id,
                    );
                    setPieceMaterialId(stock[0]?.id ?? '');
                  }}
                  className="inline-flex items-center gap-2 rounded-[20px] glass-btn-red px-4 min-h-[44px] font-extrabold text-sm"
                >
                  <Plus className="h-4 w-4 stroke-[2.5]" />
                  <span>+ Zid 9t3a</span>
                </button>
              </div>

              {/* Add Piece Form */}
              {addingPieceForModel === model.id && (
                <form
                  onSubmit={(e) => handleAddPieceSubmit(e, model.id)}
                  className="mb-4 grid grid-cols-1 sm:grid-cols-5 gap-2.5 rounded-[20px] neu-inset p-4"
                >
                  <select
                    value={pieceMaterialId}
                    onChange={(e) => setPieceMaterialId(e.target.value)}
                    className="rounded-[20px] neu-btn px-3 py-2.5 text-sm font-semibold text-slate-800 outline-none"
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
                    className="rounded-[20px] neu-inset px-3 py-2.5 text-sm text-slate-800 outline-none"
                  />
                  <input
                    type="number"
                    min={1}
                    placeholder="الكمية"
                    value={pieceQty}
                    onChange={(e) => setPieceQty(Number(e.target.value))}
                    className="rounded-[20px] neu-inset px-3 py-2.5 text-sm text-slate-800 tabular-nums outline-none"
                  />
                  <input
                    type="number"
                    min={0}
                    placeholder="القياس cm"
                    value={pieceSizeCm}
                    onChange={(e) => setPieceSizeCm(Number(e.target.value))}
                    className="rounded-[20px] neu-inset px-3 py-2.5 text-sm text-slate-800 tabular-nums outline-none"
                  />
                  <button
                    type="submit"
                    className="rounded-[20px] glass-btn-red min-h-[44px] font-extrabold text-sm"
                  >
                    إضافة القطعة
                  </button>
                </form>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {model.pieces.map((p) => {
                  const mat = stockById.get(p.materialId);
                  return (
                    <div
                      key={p.id}
                      className="flex items-center justify-between gap-3 rounded-[20px] neu-inset px-4 py-3"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        {mat?.photo && (
                          <img
                            src={mat.photo}
                            alt={mat.name}
                            referrerPolicy="no-referrer"
                            className="h-10 w-10 shrink-0 rounded-[14px] object-cover"
                          />
                        )}
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-slate-800 truncate" dir="auto">
                            {p.name}
                          </p>
                          <p className="text-xs text-slate-500 truncate">
                            المادة: <span className="text-red-600">{mat?.name ?? '—'}</span> ·{' '}
                            القياس: {p.sizeLabel}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span
                          className="neu-btn rounded-[20px] px-2.5 py-1 font-mono text-sm font-extrabold text-slate-800 tabular-nums"
                          dir="ltr"
                        >
                          ×{p.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => onRemovePiece(model.id, p.id)}
                          aria-label="حذف القطعة"
                          className="neu-btn-round flex h-9 w-9 items-center justify-center rounded-full text-red-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Assembly Order */}
            <div className="style-topo-divider mt-6 pt-5">
              <div className="flex items-center gap-2 text-red-600 mb-3">
                <ListOrdered className="h-5 w-5" />
                <h4 className="text-base font-bold text-slate-800">
                  ترتيب التجميع واللحام (Assembly Order)
                </h4>
              </div>
              <ol className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm text-slate-700">
                {model.assemblyOrder.map((step, i) => (
                  <li
                    key={i}
                    className="rounded-[20px] neu-inset px-4 py-2.5 leading-relaxed"
                  >
                    {step}
                  </li>
                ))}
              </ol>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
};
