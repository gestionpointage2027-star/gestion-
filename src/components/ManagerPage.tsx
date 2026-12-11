import React, {useMemo, useState} from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Calculator,
  Check,
  Lock,
  Scissors,
  ShieldCheck,
  ShoppingBag,
  X,
} from 'lucide-react';
import {
  MODEL_FOUR_803LA45_IMAGE,
  MODEL_FOUR_KBIR_IMAGE,
  STOCK_COPPER_IMAGE,
  STOCK_STEEL_IMAGE,
} from '../data/initialData';
import {FactoryStoreState, OvenModel, OvenPiece, ProfileRole, Worker} from '../types';
import {calculateCompteQuote} from '../utils/cuttingOptimizer';
import {isResidencyExpiringSoon} from '../utils/residency';
import {isStockMaterialProblem} from '../utils/smartAlerts';
import {EmptyMonochromeArt} from './chrome/EmptyMonochromeArt';
import {ManagerMiniGlassBar, MiniBarNavKey} from './chrome/ManagerMiniGlassBar';
import {CuttingOrderSheetModal} from './CuttingOrderSheetModal';
import {
  getWorkerTodayStatus,
  ManagerWorkerDetailsContent,
  ManagerWorkersList,
} from './ManagerWorkersList';
import {ModelsFullScreenPage} from './ModelsFullScreenPage';
import {SharedNotesWidget} from './SharedNotesWidget';
import {SmartMultiCalculator} from './SmartMultiCalculator';

interface ManagerPageProps {
  store: FactoryStoreState;
  onLock: () => void;
  onArchiveWorker: (workerId: string) => void;
  onAddNote: (authorRole: ProfileRole, content: string) => void;
  onMarkNoteRead: (noteId: string, role: ProfileRole) => void;
  onMarkAllNotesRead: (role: ProfileRole) => void;
  onAddModel?: (model: Omit<OvenModel, 'id'>) => void;
  onUpdateModel?: (id: string, patch: Partial<OvenModel>) => void;
  onDeleteModel?: (id: string) => void;
  onUpdatePiece?: (modelId: string, pieceId: string, patch: Partial<OvenPiece>) => void;
}

type ManagerTileView = 'home' | 'workers' | 'compte' | 'stock' | 'modeles';

export const ManagerPage: React.FC<ManagerPageProps> = ({
  store,
  onLock,
  onAddNote,
  onMarkNoteRead,
  onMarkAllNotesRead,
  onAddModel,
  onUpdateModel,
  onDeleteModel,
  onUpdatePiece,
}) => {
  const directorProfile = store.profiles.director;

  const [view, setView] = useState<ManagerTileView>('home');
  const [compteMode, setCompteMode] = useState<'smart' | 'single'>('smart');
  const [compteModelId, setCompteModelId] = useState<string>(store.models[0]?.id ?? '');
  const [compteQty, setCompteQty] = useState<number>(10);
  const [cuttingSheetOpen, setCuttingSheetOpen] = useState(false);
  const [accountInfoOpen, setAccountInfoOpen] = useState(false);
  const [notesModalOpen, setNotesModalOpen] = useState(false);
  const [alertsModalOpen, setAlertsModalOpen] = useState(false);
  const [orderAddedFlash, setOrderAddedFlash] = useState(false);
  const [selectedModelCatId, setSelectedModelCatId] = useState<string | null>(null);
  const [selectedModelId, setSelectedModelId] = useState<string | null>(null);
  const [confirmArchiveId, setConfirmArchiveId] = useState<string | null>(null);
  const [selectedWorkerId, setSelectedWorkerId] = useState<string | null>(null);
  const [previewImage, setPreviewImage] = useState<{src: string; title: string} | null>(null);

  const activeWorkers = useMemo(
    () => store.workers.filter((w) => !w.archived),
    [store.workers],
  );

  const selectedWorker = useMemo(
    () => activeWorkers.find((w) => w.id === selectedWorkerId) ?? null,
    [activeWorkers, selectedWorkerId],
  );

  const expiringWorkers = useMemo(
    () => activeWorkers.filter((w) => isResidencyExpiringSoon(w.residencyExpiry)),
    [activeWorkers],
  );

  const lowStockItems = useMemo(
    () => store.stock.filter((s) => s.quantity <= s.lowThreshold),
    [store.stock],
  );

  const alertsCount = expiringWorkers.length + lowStockItems.length;

  const compteModel = useMemo(
    () => store.models.find((m) => m.id === compteModelId) ?? store.models[0],
    [store.models, compteModelId],
  );

  const compteQuote = useMemo(() => {
    if (!compteModel) return null;
    return calculateCompteQuote(compteModel, compteQty, store.stock);
  }, [compteModel, compteQty, store.stock]);

  const handleOpenTile = (target: ManagerTileView) => {
    setView(target);
    setCuttingSheetOpen(false);
    setOrderAddedFlash(false);
    setSelectedModelCatId(null);
    setSelectedModelId(null);
    setConfirmArchiveId(null);
  };

  const handleAddOrderFromCompte = () => {
    if (!compteModel || !compteQuote) return;
    const summaryLines = [
      `Commandes: ${compteQty} × ${compteModel.name}`,
      `Total: ${compteQuote.grandTotalPrice.toLocaleString('fr-FR')} DH`,
      ...compteQuote.costRows.map(
        (r) => `- ${r.materialName}: ${r.neededUnits} ${r.unitLabel}`,
      ),
    ];
    onAddNote('director', summaryLines.join('\n'));
    setOrderAddedFlash(true);
    window.setTimeout(() => setOrderAddedFlash(false), 3000);
  };

  const renderWorkerCard = (worker: Worker) => {
    const {hasAlert} = getWorkerTodayStatus(worker, store.pointage);

    return (
      <article
        key={worker.id}
        className={`rounded-[20px] p-5 ${
          hasAlert
            ? 'glass-card ring-2 ring-red-500/80 bg-red-50/90 dark:bg-red-950/75'
            : 'glass-card'
        }`}
      >
        <ManagerWorkerDetailsContent
          worker={worker}
          pointage={store.pointage}
          onPreviewImage={setPreviewImage}
        />
      </article>
    );
  };

  const activeNavKey: MiniBarNavKey =
    view === 'modeles'
      ? 'models'
      : view === 'compte'
        ? 'orders'
        : view === 'stock'
          ? 'stock'
          : view === 'workers'
            ? 'workers'
            : 'home';

  const handleMiniBarSelect = (key: MiniBarNavKey) => {
    if (key === 'home') handleOpenTile('home');
    else if (key === 'models') handleOpenTile('modeles');
    else if (key === 'orders') handleOpenTile('compte');
    else if (key === 'stock') handleOpenTile('stock');
    else if (key === 'workers') handleOpenTile('workers');
  };

  return (
    <div
      dir="ltr"
      className="glass-workspace-bg min-h-screen w-full text-slate-800 pb-6"
    >
      {/* LEFT GLASS SIDE BAR FOR DIRECTEUR: ONLY PROFILE, NOTIFICATIONS, LOCK */}
      {!cuttingSheetOpen && (
        <ManagerMiniGlassBar
          activeProfile={directorProfile}
          activeRole="director"
          activeNav={activeNavKey}
          minimalOnly
          floating={view !== 'home'}
          onSelectNav={handleMiniBarSelect}
          stock={store.stock}
          workers={store.workers}
          notes={store.notes}
          onOpenProfile={() => setAccountInfoOpen(true)}
          onLock={onLock}
          onMarkAllNotesRead={onMarkAllNotesRead}
          onNavigateTarget={(target) => {
            if (target === 'stock') setView('stock');
            else if (target === 'workers') setView('workers');
            else setNotesModalOpen(true);
          }}
        />
      )}

      <main
        className={`mx-auto max-w-7xl pl-20 pr-3 sm:pl-24 sm:pr-6 py-4 ${
          cuttingSheetOpen ? 'no-print' : ''
        }`}
      >
        {/* HOME PAGE: ONLY 4 BIG FULL-SCREEN CATEGORIES (IMAGE + ONE WORD IN THE MIDDLE) */}
        {view === 'home' && (
          <section className="grid min-h-[calc(100vh-2rem)] grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
            {[
              {
                key: 'modeles' as ManagerTileView,
                word: 'Modèles',
                photo: MODEL_FOUR_803LA45_IMAGE,
              },
              {
                key: 'compte' as ManagerTileView,
                word: 'Commandes',
                photo: MODEL_FOUR_KBIR_IMAGE,
              },
              {
                key: 'stock' as ManagerTileView,
                word: 'Stock',
                photo: STOCK_STEEL_IMAGE,
              },
              {
                key: 'workers' as ManagerTileView,
                word: 'Ouvriers',
                photo: STOCK_COPPER_IMAGE,
              },
            ].map((cat) => (
              <button
                key={cat.key}
                type="button"
                onClick={() => handleOpenTile(cat.key)}
                className="style-impressionist-card group relative flex min-h-[190px] sm:min-h-[250px] items-center justify-center overflow-hidden rounded-[20px] transition-all duration-300 hover:scale-[1.015] active:scale-[0.98]"
              >
                <img
                  src={cat.photo}
                  alt={cat.word}
                  referrerPolicy="no-referrer"
                  draggable={false}
                  className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#03091B]/80 via-[#071530]/45 to-[#03091B]/65 transition-colors duration-300 group-hover:from-red-950/75 group-hover:via-[#071530]/40" />
                <span className="relative z-10 text-4xl sm:text-5xl lg:text-6xl font-black text-white drop-shadow-[0_6px_22px_rgba(0,0,0,0.9)] transition-transform duration-300 group-hover:scale-110">
                  {cat.word}
                </span>
              </button>
            ))}
          </section>
        )}
      </main>

      {/* EXPANDED VIEW 1 (AFTER CLICK): Ouvriers - FULL SCREEN (NO TOP BAR) */}
      {view === 'workers' && (
        <div
          dir="ltr"
          className="fixed inset-0 z-40 overflow-y-auto smooth-scroll glass-workspace-bg text-slate-800 animate-fade-slide-up"
        >
          <div className="mx-auto max-w-6xl px-3 sm:px-6 pt-3 pb-20 space-y-5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setView('home')}
                  className="glass-btn flex h-10 items-center gap-1.5 rounded-[20px] px-3.5 text-xs sm:text-sm font-extrabold"
                >
                  <ArrowLeft className="h-4 w-4 text-red-600" />
                  <span>Retour</span>
                </button>
                <h1 className="style-thermal-title text-lg sm:text-2xl font-extrabold">
                  Ouvriers ({activeWorkers.length})
                </h1>
              </div>
            </div>
            {activeWorkers.length === 0 ? (
              <EmptyMonochromeArt label="Aucun" />
            ) : (
              <ManagerWorkersList
                workers={activeWorkers}
                pointage={store.pointage}
                onSelectWorker={(worker) => {
                  setConfirmArchiveId(null);
                  setSelectedWorkerId(worker.id);
                }}
              />
            )}
          </div>

          {selectedWorker && (
            <div
              onClick={() => {
                setConfirmArchiveId(null);
                setSelectedWorkerId(null);
              }}
              className="fixed inset-0 z-[60] flex items-center justify-center bg-[#E0E5EC]/75 backdrop-blur-sm p-4"
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="relative w-full max-w-xl max-h-[88vh] overflow-y-auto rounded-[20px] space-y-2.5 animate-fade-slide-up"
              >
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmArchiveId(null);
                      setSelectedWorkerId(null);
                    }}
                    aria-label="Fermer"
                    className="glass-btn flex h-9 w-9 items-center justify-center rounded-full text-slate-700 hover:text-red-600"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                {renderWorkerCard(selectedWorker)}
              </div>
            </div>
          )}
        </div>
      )}

      {/* EXPANDED VIEW 2 (AFTER CLICK): Commandes - FULL SCREEN (NO TOP BAR) */}
      {view === 'compte' && (
        <div
          dir="ltr"
          className={`fixed inset-0 z-40 overflow-y-auto smooth-scroll glass-workspace-bg text-slate-800 animate-fade-slide-up ${
            cuttingSheetOpen ? 'no-print' : ''
          }`}
        >
          <div className="mx-auto max-w-6xl px-3 sm:px-6 pt-3 pb-20 space-y-5">
            <div className="no-print flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setView('home')}
                  className="glass-btn flex h-10 items-center gap-1.5 rounded-[20px] px-3.5 text-xs sm:text-sm font-extrabold"
                >
                  <ArrowLeft className="h-4 w-4 text-red-600" />
                  <span>Retour</span>
                </button>
                <h1 className="style-thermal-title text-lg sm:text-2xl font-extrabold">
                  Commandes
                </h1>
              </div>
            </div>
            <div className="no-print flex justify-center">
              <div className="neu-inset inline-flex items-center rounded-[20px] p-1.5 gap-1.5">
                <button
                  type="button"
                  onClick={() => setCompteMode('smart')}
                  className={`rounded-[16px] px-4 py-2 text-xs sm:text-sm font-black transition-all ${
                    compteMode === 'smart' ? 'glass-btn-red' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Smart Calculatrice · Multi-Modèles
                </button>
                <button
                  type="button"
                  onClick={() => setCompteMode('single')}
                  className={`rounded-[16px] px-4 py-2 text-xs sm:text-sm font-black transition-all ${
                    compteMode === 'single' ? 'glass-btn-red' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Commande Simple
                </button>
              </div>
            </div>

            {compteMode === 'smart' ? (
              <SmartMultiCalculator
                categories={store.modelCategories}
                models={store.models}
                stock={store.stock}
                hidePrices={false}
                activeRole="director"
                onAddModel={onAddModel}
                onUpdateModel={onUpdateModel}
                onDeleteModel={onDeleteModel}
                onAddNote={onAddNote}
              />
            ) : (
              <>
            {/* Step 1: Choose Model + Enter Quantity */}
            <div className="glass-panel rounded-[20px] p-4 sm:p-5 space-y-4">
              <div>
                <p className="text-xs font-extrabold text-slate-600 mb-2.5">
                  Modèles
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {store.models.map((m) => {
                    const active = compteModel?.id === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setCompteModelId(m.id)}
                        className={`flex flex-col overflow-hidden rounded-[20px] bg-[#E0E5EC] text-left transition-all ${
                          active
                            ? 'shadow-[inset_4px_4px_8px_#B8BCC4,inset_-4px_-4px_8px_#FFFFFF] text-red-600'
                            : 'shadow-[8px_8px_16px_#B8BCC4,-8px_-8px_16px_#FFFFFF] text-slate-800'
                        }`}
                      >
                        <img
                          src={m.photo}
                          alt={m.name}
                          referrerPolicy="no-referrer"
                          className="h-24 w-full object-cover"
                        />
                        <div className="p-2.5">
                          <p
                            className="truncate text-xs sm:text-sm font-extrabold"
                            dir="auto"
                          >
                            {m.name}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Step 2: Enter Quantity + Cutting Sheet + Add Order */}
              <div className="style-topo-divider grid grid-cols-1 lg:grid-cols-12 gap-3 items-end">
                <label className="lg:col-span-3 block">
                  <span className="text-xs font-extrabold text-slate-600">
                    Quantité
                  </span>
                  <input
                    type="number"
                    min={1}
                    max={10000}
                    value={compteQty}
                    onChange={(e) => setCompteQty(Math.max(1, Number(e.target.value)))}
                    className="glass-input style-fluted-input mt-1.5 w-full rounded-[20px] px-4 py-3 text-2xl font-extrabold text-slate-800 tabular-nums outline-none"
                  />
                </label>

                <div className="lg:col-span-3 flex gap-2">
                  {[1, 10, 50, 150].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setCompteQty(preset)}
                      className={`flex-1 rounded-[20px] py-3 text-xs font-extrabold tabular-nums transition-all ${
                        compteQty === preset ? 'neu-pressed text-red-600' : 'glass-btn'
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>

                <div className="lg:col-span-3">
                  <button
                    type="button"
                    disabled={!compteQuote}
                    onClick={() => setCuttingSheetOpen(true)}
                    className="glass-btn-red flex w-full items-center justify-center gap-2 rounded-[20px] px-4 py-3 text-base font-extrabold active:scale-95 min-h-[52px]"
                  >
                    <Scissors className="h-5 w-5" />
                    <span>Découpe</span>
                  </button>
                </div>

                <div className="lg:col-span-3">
                  <button
                    type="button"
                    disabled={!compteQuote}
                    onClick={handleAddOrderFromCompte}
                    className={`flex w-full items-center justify-center gap-2 rounded-[20px] px-4 py-3 text-base font-extrabold min-h-[52px] transition-all ${
                      orderAddedFlash
                        ? 'neu-pressed text-emerald-700'
                        : 'glass-btn text-slate-800'
                    }`}
                  >
                    {orderAddedFlash ? (
                      <>
                        <Check className="h-5 w-5" />
                        <span>Validé</span>
                      </>
                    ) : (
                      <>
                        <ShoppingBag className="h-5 w-5 text-red-600" />
                        <span>Commander</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>

            {/* Automatic Breakdown */}
            {compteQuote && (
              <div className="space-y-4">
                {/* Grand Total Banner */}
                <div className="glass-card style-ascii-box flex flex-wrap items-center justify-between gap-4 rounded-[20px] p-4 sm:p-5 text-slate-800">
                  <div>
                    <p className="text-xs font-bold text-red-600">
                      Total ({compteQuote.quantity} × {compteQuote.model.name})
                    </p>
                    <p className="style-grainy-orange mt-1 inline-block rounded-[20px] px-4 py-1.5 text-2xl sm:text-3xl font-extrabold tabular-nums">
                      {compteQuote.grandTotalPrice.toLocaleString('fr-FR')} DH
                    </p>
                  </div>
                  <div className="neu-inset rounded-[20px] px-4 py-2.5 text-left">
                    <p className="text-[11px] font-bold text-slate-500">Unité</p>
                    <p className="text-lg sm:text-xl font-extrabold text-amber-700 tabular-nums">
                      {compteQuote.pricePerFour.toLocaleString('fr-FR')} DH
                    </p>
                  </div>
                </div>

                {/* Materials Table */}
                <div className="style-felt-surface glass-panel rounded-[20px] overflow-hidden">
                  <div className="flex items-center justify-between px-4 py-3">
                    <div className="flex items-center gap-2">
                      <Calculator className="h-4 w-4 text-red-600" />
                      <h3 className="text-sm sm:text-base font-extrabold text-slate-800">
                        Matériaux
                      </h3>
                    </div>
                    <span className="text-xs font-bold text-slate-600">
                      {compteQuote.costRows.length}
                    </span>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs sm:text-sm">
                      <thead className="neu-inset text-slate-600">
                        <tr>
                          <th className="px-3.5 py-2.5 font-extrabold">Matériau</th>
                          <th className="px-3.5 py-2.5 font-extrabold">Quantité</th>
                          <th className="px-3.5 py-2.5 font-extrabold">Prix</th>
                          <th className="px-3.5 py-2.5 font-extrabold">Total</th>
                        </tr>
                      </thead>
                      <tbody>
                        {compteQuote.costRows.map((row) => (
                          <tr key={row.materialId} className="hover:bg-white/25 transition-colors">
                            <td className="px-3.5 py-3">
                              <div className="flex items-center gap-2.5">
                                {row.materialPhoto && (
                                  <img
                                    src={row.materialPhoto}
                                    alt={row.materialName}
                                    referrerPolicy="no-referrer"
                                    className="h-10 w-10 shrink-0 rounded-xl object-cover shadow"
                                  />
                                )}
                                <div>
                                  <p className="font-extrabold text-slate-800" dir="auto">
                                    {row.materialName}
                                  </p>
                                  {row.shortage > 0 ? (
                                    <p className="text-[11px] font-bold text-red-600 tabular-nums">
                                      Manque: {row.shortage}
                                    </p>
                                  ) : (
                                    <p className="text-[11px] font-bold text-emerald-700 tabular-nums">
                                      Disponible ({row.inStock})
                                    </p>
                                  )}
                                </div>
                              </div>
                            </td>

                            <td className="px-3.5 py-3 font-extrabold text-slate-600 tabular-nums">
                              <span className="text-base text-slate-800">{row.neededUnits}</span>{' '}
                              <span className="text-xs text-slate-500">{row.unitLabel}</span>
                              {!row.autoFromCuts && row.exactUnits !== row.neededUnits && (
                                <span className="block text-[10px] text-slate-500">
                                  Réel: {row.exactUnits}
                                </span>
                              )}
                            </td>

                            <td className="px-3.5 py-3 font-mono font-bold text-slate-700 tabular-nums">
                              {row.unitPrice.toLocaleString('fr-FR')} DH
                            </td>

                            <td className="px-3.5 py-3 font-mono text-base font-extrabold text-red-600 tabular-nums">
                              {row.totalPrice.toLocaleString('fr-FR')} DH
                            </td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot className="neu-inset">
                        <tr>
                          <td colSpan={3} className="px-3.5 py-3 text-sm font-extrabold text-slate-800">
                            Total
                          </td>
                          <td className="px-3.5 py-3 font-mono text-lg font-extrabold text-red-600 tabular-nums">
                            {compteQuote.grandTotalPrice.toLocaleString('fr-FR')} DH
                          </td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                </div>
              </div>
            )}
              </>
            )}

            <SharedNotesWidget
              activeRole="director"
              profiles={store.profiles}
              notes={store.notes}
              onAddNote={onAddNote}
              onMarkRead={onMarkNoteRead}
              onMarkAllRead={onMarkAllNotesRead}
              variant="panel"
            />
          </div>
        </div>
      )}

      {/* EXPANDED VIEW 3 (AFTER CLICK): Stock - FULL SCREEN (NO TOP BAR) */}
      {view === 'stock' && (
        <div
          dir="ltr"
          className={`fixed inset-0 z-40 overflow-y-auto smooth-scroll glass-workspace-bg text-slate-800 animate-fade-slide-up ${
            cuttingSheetOpen ? 'no-print' : ''
          }`}
        >
          <div className="mx-auto max-w-6xl px-3 sm:px-6 pt-3 pb-20 space-y-6">
            <div className="no-print flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setView('home')}
                  className="glass-btn flex h-10 items-center gap-1.5 rounded-[20px] px-3.5 text-xs sm:text-sm font-extrabold"
                >
                  <ArrowLeft className="h-4 w-4 text-red-600" />
                  <span>Retour</span>
                </button>
                <h1 className="style-thermal-title text-lg sm:text-2xl font-extrabold">
                  Stock
                </h1>
              </div>
            </div>
            {/* Quick Cutting Sheet Generator Banner */}
            <div className="style-water-caustics glass-panel rounded-[20px] p-4 sm:p-5 flex flex-wrap items-end justify-between gap-4">
              <div className="flex flex-wrap items-end gap-3 flex-1">
                <label className="min-w-[190px] flex-1 block">
                  <span className="text-xs font-extrabold text-slate-600">Modèles</span>
                  <select
                    value={compteModel?.id ?? ''}
                    onChange={(e) => setCompteModelId(e.target.value)}
                    className="glass-input mt-1.5 w-full rounded-[20px] px-3.5 py-3 text-sm font-bold text-slate-800 outline-none"
                  >
                    {store.models.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="w-32 block">
                  <span className="text-xs font-extrabold text-slate-600">Quantité</span>
                  <input
                    type="number"
                    min={1}
                    max={10000}
                    value={compteQty}
                    onChange={(e) => setCompteQty(Math.max(1, Number(e.target.value)))}
                    className="glass-input style-fluted-input mt-1.5 w-full rounded-[20px] px-3 py-3 text-lg font-extrabold text-slate-800 tabular-nums outline-none"
                  />
                </label>
              </div>

              <button
                type="button"
                disabled={!compteQuote}
                onClick={() => setCuttingSheetOpen(true)}
                className="glass-btn-red flex items-center justify-center gap-2 rounded-[20px] px-6 py-3 text-base font-extrabold min-h-[50px]"
              >
                <Scissors className="h-5 w-5" />
                <span>Découpe</span>
              </button>
            </div>

            <div className="style-dot-matrix grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 p-1">
              {store.stock.map((mat) => {
                const isLow = isStockMaterialProblem(mat);
                const fillPct = Math.min(
                  100,
                  Math.max(8, Math.round((mat.quantity / Math.max(1, mat.lowThreshold * 4)) * 100)),
                );
                return (
                  <article
                    key={mat.id}
                    className="relative glass-card flex flex-col overflow-hidden rounded-[20px]"
                  >
                    {isLow && (
                      <div
                        aria-hidden="true"
                        className="pulse-red-card-overlay pointer-events-none absolute inset-0 z-20 rounded-[20px]"
                      />
                    )}
                    <div className="relative h-40 w-full bg-slate-200">
                      <img
                        src={mat.photo}
                        alt={mat.name}
                        referrerPolicy="no-referrer"
                        className="style-lens-img h-full w-full object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-transparent" />
                      <div
                        className={`neu-card absolute top-2.5 right-2.5 rounded-[20px] px-3 py-1 text-xs sm:text-sm font-extrabold tabular-nums ${
                          isLow ? 'text-red-600' : 'text-blue-700'
                        }`}
                      >
                        Reste: {mat.quantity}
                      </div>
                    </div>
                    <div className="p-3.5 space-y-1.5">
                      <h3 className="text-base font-extrabold text-slate-800" dir="auto">
                        {mat.name}
                      </h3>
                      <p className="text-xs text-slate-600">{mat.line1}</p>
                      <p className="text-xs font-bold text-red-600">{mat.line2}</p>
                      <p className="text-xs text-slate-500">{mat.line3}</p>
                      <div className="style-stippled-bar-track mt-1 h-2 w-full overflow-hidden rounded-full">
                        <div
                          className="style-stippled-bar-fill h-full rounded-full transition-all"
                          style={{width: `${fillPct}%`}}
                        />
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            <SharedNotesWidget
              activeRole="director"
              profiles={store.profiles}
              notes={store.notes}
              onAddNote={onAddNote}
              onMarkRead={onMarkNoteRead}
              onMarkAllRead={onMarkAllNotesRead}
              variant="panel"
            />
          </div>
        </div>
      )}

      {/* Notes Popup Modal when opened from Notification Bell */}
      {notesModalOpen && (
        <div
          onClick={() => setNotesModalOpen(false)}
          className="fixed inset-0 z-[55] flex items-center justify-center bg-[#E0E5EC]/75 backdrop-blur-sm p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            dir="ltr"
            className="glass-panel w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-[20px] p-4 sm:p-5 space-y-4 animate-fade-slide-up"
          >
            <div className="flex items-center justify-between pb-2">
              <span className="text-base font-extrabold text-slate-800">Notes</span>
              <button
                type="button"
                onClick={() => setNotesModalOpen(false)}
                className="glass-btn flex h-9 w-9 items-center justify-center rounded-full"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <SharedNotesWidget
              activeRole="director"
              profiles={store.profiles}
              notes={store.notes}
              onAddNote={onAddNote}
              onMarkRead={onMarkNoteRead}
              onMarkAllRead={onMarkAllNotesRead}
              variant="panel"
            />
          </div>
        </div>
      )}

      {/* VIEW 4: FULL-SCREEN STANDALONE MODELS PAGE */}
      {view === 'modeles' && (
        <ModelsFullScreenPage
          activeRole="director"
          isDeveloper={false}
          startWithCategories
          hideSidebarPadding
          categories={store.modelCategories}
          models={store.models}
          stock={store.stock}
          initialCategoryId={selectedModelCatId}
          initialModelId={selectedModelId}
          onUpdatePiece={onUpdatePiece}
          onAddNote={onAddNote}
          onBack={() => setView('home')}
        />
      )}

      {/* Cutting Order Sheet Modal ("ورقة القطاع") */}
      {cuttingSheetOpen && compteQuote && (
        <CuttingOrderSheetModal
          report={compteQuote}
          senderRole="director"
          onSendAsNote={onAddNote}
          onClose={() => setCuttingSheetOpen(false)}
        />
      )}

      {/* Director Account / Quick Lock Popup */}
      {accountInfoOpen && (
        <div
          onClick={() => setAccountInfoOpen(false)}
          className="fixed inset-0 z-[70] flex items-center justify-center bg-[#E0E5EC]/75 backdrop-blur-sm p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="glass-panel w-full max-w-sm rounded-[20px] p-5 text-slate-800 space-y-4 animate-fade-slide-up"
          >
            <div className="flex items-center justify-between pb-2">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-red-600" />
                <span className="text-sm font-extrabold text-slate-800">Profil</span>
              </div>
              <button
                type="button"
                onClick={() => setAccountInfoOpen(false)}
                className="glass-btn flex h-8 w-8 items-center justify-center rounded-full"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="neu-inset flex items-center gap-3 rounded-[20px] p-3">
              <img
                src={directorProfile.photo}
                alt={directorProfile.name}
                referrerPolicy="no-referrer"
                className="h-14 w-14 rounded-full object-cover shadow"
              />
              <div>
                <p className="text-base font-extrabold text-slate-800">{directorProfile.name}</p>
                <p className="text-xs text-slate-500">{directorProfile.subtitleAr}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={onLock}
              className="glass-btn-red flex w-full items-center justify-center gap-2 rounded-[20px] py-3 text-sm font-extrabold"
            >
              <Lock className="h-4 w-4" />
              <span>Déconnexion</span>
            </button>
          </div>
        </div>
      )}

      {/* Lightbox for Document / Material Photos */}
      {previewImage && (
        <div
          onClick={() => setPreviewImage(null)}
          className="fixed inset-0 z-[80] flex items-center justify-center bg-[#E0E5EC]/80 backdrop-blur-sm p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="glass-panel max-w-lg w-full overflow-hidden rounded-[20px] p-2.5"
          >
            <div className="flex h-9 items-center justify-between px-3 text-slate-800">
              <span className="truncate text-xs font-bold">{previewImage.title}</span>
              <button
                type="button"
                onClick={() => setPreviewImage(null)}
                className="glass-btn flex h-7 w-7 items-center justify-center rounded-full"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="style-blurred-photo-frame rounded-[20px] p-2 mt-1">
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
                className="style-lens-img relative z-10 max-h-[70vh] w-full rounded-[16px] object-contain"
              />
            </div>
          </div>
        </div>
      )}

      {/* Alerts / التنبيهات Popup */}
      {alertsModalOpen && (
        <div
          onClick={() => setAlertsModalOpen(false)}
          className="fixed inset-0 z-[55] flex items-center justify-center bg-[#E0E5EC]/75 backdrop-blur-sm p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            dir="ltr"
            className="glass-panel w-full max-w-lg max-h-[82vh] overflow-y-auto rounded-[20px] p-4 sm:p-5 space-y-4 animate-fade-slide-up"
          >
            <div className="flex items-center justify-between pb-2">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-red-600" />
                <span className="text-base font-extrabold text-slate-800">Alertes</span>
              </div>
              <button
                type="button"
                onClick={() => setAlertsModalOpen(false)}
                className="glass-btn flex h-9 w-9 items-center justify-center rounded-full"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {alertsCount === 0 ? (
              <EmptyMonochromeArt label="Aucun" />
            ) : (
              <div className="space-y-3">
                {expiringWorkers.map((w) => (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => {
                      setAlertsModalOpen(false);
                      handleOpenTile('workers');
                    }}
                    className="glass-card glass-btn flex w-full items-center justify-between gap-3 rounded-[20px] px-3.5 py-3 text-left text-slate-800 transition-all"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={w.photo}
                        alt={w.name}
                        referrerPolicy="no-referrer"
                        className="h-10 w-10 shrink-0 rounded-full object-cover shadow"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-extrabold text-slate-800">
                          {w.name}
                        </p>
                        <p className="text-xs text-red-600 tabular-nums" dir="ltr">
                          {w.residencyExpiry}
                        </p>
                      </div>
                    </div>
                    <span className="neu-inset shrink-0 rounded-[20px] px-2.5 py-1 text-xs font-extrabold text-red-600">
                      Ouvriers
                    </span>
                  </button>
                ))}

                {lowStockItems.map((mat) => (
                  <button
                    key={mat.id}
                    type="button"
                    onClick={() => {
                      setAlertsModalOpen(false);
                      handleOpenTile('stock');
                    }}
                    className="glass-card glass-btn flex w-full items-center justify-between gap-3 rounded-[20px] px-3.5 py-3 text-left text-slate-800 transition-all"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={mat.photo}
                        alt={mat.name}
                        referrerPolicy="no-referrer"
                        className="h-10 w-10 shrink-0 rounded-xl object-cover shadow"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-extrabold text-slate-800" dir="auto">
                          {mat.name}
                        </p>
                        <p className="text-xs text-amber-700 font-bold tabular-nums">
                          Reste: {mat.quantity}
                        </p>
                      </div>
                    </div>
                    <span className="neu-inset shrink-0 rounded-[20px] px-2.5 py-1 text-xs font-extrabold text-slate-700">
                      Stock
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
