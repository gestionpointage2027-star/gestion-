import React, {useMemo, useState} from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Lock,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  MODEL_FOUR_803LA45_IMAGE,
  MODEL_FOUR_KBIR_IMAGE,
  STOCK_COPPER_IMAGE,
  STOCK_SHEET_PAINT_IMAGE,
  STOCK_STEEL_IMAGE,
} from '../data/initialData';
import {
  DossierItem,
  FactoryStoreState,
  ModelMaterialNeed,
  OvenModel,
  OvenPiece,
  ProfileConfig,
  ProfileRole,
  SectionId,
  StockMaterial,
  Worker,
} from '../types';
import {EmptyMonochromeArt} from './chrome/EmptyMonochromeArt';
import {GlassLeftSidebar, SidebarNavKey} from './chrome/GlassLeftSidebar';
import {ManagerMiniGlassBar, MiniBarNavKey} from './chrome/ManagerMiniGlassBar';
import {DossierModal} from './desktop/DossierModal';
import {
  DesktopTargetSection,
  DesktopWindowItem,
} from './desktop/FloatingTileWindow';
import {FourExplorerModal} from './desktop/FourExplorerModal';
import {SettingsPopup} from './desktop/SettingsPopup';
import {ModelsFullScreenPage} from './ModelsFullScreenPage';
import {CompteSection} from './sections/CompteSection';
import {HisabSection} from './sections/HisabSection';
import {ManagerHisabNoPriceSection} from './sections/ManagerHisabNoPriceSection';
import {StockSection} from './sections/StockSection';
import {WorkersSection} from './sections/WorkersSection';
import {SharedNotesWidget} from './SharedNotesWidget';

interface StartMenuProps {
  activeRole: ProfileRole;
  store: FactoryStoreState;
  onLock: () => void;
  onUpdateAppName: (name: string) => void;
  onUpdateProfile: (role: ProfileRole, patch: Partial<ProfileConfig>) => void;
  onAddMaterial: (mat: Omit<StockMaterial, 'id'>) => void;
  onUpdateMaterial: (id: string, patch: Partial<StockMaterial>) => void;
  onDeleteMaterial: (id: string) => void;
  onAddModelCategory: (name: string) => void;
  onRenameModelCategory: (id: string, name: string) => void;
  onDeleteModelCategory: (id: string) => void;
  onAddModel: (model: Omit<OvenModel, 'id'>) => void;
  onUpdateModel: (id: string, patch: Partial<OvenModel>) => void;
  onDeleteModel: (id: string) => void;
  onAddPiece: (modelId: string, piece: Omit<OvenPiece, 'id'>) => void;
  onUpdatePiece: (modelId: string, pieceId: string, patch: Partial<OvenPiece>) => void;
  onRemovePiece: (modelId: string, pieceId: string) => void;
  onAddModelRecipeNeed: (modelId: string, need: Omit<ModelMaterialNeed, 'id'>) => void;
  onUpdateModelRecipeNeed: (
    modelId: string,
    needId: string,
    patch: Partial<ModelMaterialNeed>,
  ) => void;
  onRemoveModelRecipeNeed: (modelId: string, needId: string) => void;
  onAddWorker: (worker: Omit<Worker, 'id' | 'archived' | 'archivedAt'>) => void;
  onUpdateWorker: (id: string, patch: Partial<Worker>) => void;
  onArchiveWorker: (id: string) => void;
  onRestoreWorker: (id: string) => void;
  onPermanentDeleteWorker: (id: string) => void;
  onSetWorkerPointage: (workerId: string, status: 'present' | 'absent', hours?: number) => void;
  onAddNote: (authorRole: ProfileRole, content: string) => void;
  onMarkNoteRead: (noteId: string, role: ProfileRole) => void;
  onMarkAllNotesRead: (role: ProfileRole) => void;
  onDeleteNote: (noteId: string) => void;
  onAddDossierItem: (item: Omit<DossierItem, 'id' | 'createdAt'>) => void;
  onDeleteDossierItem: (id: string) => void;
  onDeductStock: (deductions: Record<string, number>, foursBuiltCount: number) => void;
}

function getWorkspaceTiles(isDeveloper: boolean): DesktopWindowItem[] {
  if (isDeveloper) {
    return [
      {
        id: 'win-center-big',
        title: 'Modèles',
        subtitleAr: 'Modèles',
        photo: MODEL_FOUR_803LA45_IMAGE,
        targetSection: 'models',
        style: {},
      },
      {
        id: 'win-bottom-left',
        title: 'Stock',
        subtitleAr: 'Stock',
        photo: STOCK_STEEL_IMAGE,
        targetSection: 'stock',
        style: {},
      },
      {
        id: 'win-right',
        title: 'Ouvriers',
        subtitleAr: 'Ouvriers',
        photo: STOCK_COPPER_IMAGE,
        targetSection: 'workers',
        style: {},
      },
      {
        id: 'win-bottom-center',
        title: 'Calculatrice',
        subtitleAr: 'Calculatrice',
        photo: STOCK_SHEET_PAINT_IMAGE,
        targetSection: 'hisab',
        style: {},
      },
    ];
  }

  return [
    {
      id: 'win-center-big',
      title: 'Calculatrice',
      subtitleAr: 'Calculatrice',
      photo: MODEL_FOUR_803LA45_IMAGE,
      targetSection: 'hisab',
      style: {},
    },
    {
      id: 'win-bottom-left',
      title: 'Découpe',
      subtitleAr: 'Découpe',
      photo: STOCK_STEEL_IMAGE,
      targetSection: 'hisab',
      style: {},
    },
    {
      id: 'win-right',
      title: 'Calculatrice',
      subtitleAr: 'Calculatrice',
      photo: STOCK_COPPER_IMAGE,
      targetSection: 'hisab',
      style: {},
    },
    {
      id: 'win-bottom-center',
      title: 'Peinture',
      subtitleAr: 'Peinture',
      photo: STOCK_COPPER_IMAGE,
      targetSection: 'hisab',
      style: {},
    },
  ];
}

export const StartMenu: React.FC<StartMenuProps> = ({
  activeRole,
  store,
  onLock,
  onUpdateAppName,
  onUpdateProfile,
  onAddMaterial,
  onUpdateMaterial,
  onDeleteMaterial,
  onAddModelCategory,
  onRenameModelCategory,
  onDeleteModelCategory,
  onAddModel,
  onUpdateModel,
  onDeleteModel,
  onAddPiece,
  onUpdatePiece,
  onRemovePiece,
  onAddModelRecipeNeed,
  onUpdateModelRecipeNeed,
  onRemoveModelRecipeNeed,
  onAddWorker,
  onUpdateWorker,
  onArchiveWorker,
  onRestoreWorker,
  onPermanentDeleteWorker,
  onSetWorkerPointage,
  onAddNote,
  onMarkNoteRead,
  onMarkAllNotesRead,
  onDeleteNote,
  onAddDossierItem,
  onDeleteDossierItem,
  onDeductStock,
}) => {
  const isDeveloper = activeRole === 'developer';
  const activeProfile = store.profiles[activeRole];

  const [activeSection, setActiveSection] = useState<SectionId>('home');
  const [dossierOpen, setDossierOpen] = useState(false);
  const [explorerOpen, setExplorerOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [managerAccountOpen, setManagerAccountOpen] = useState(false);
  const [initialModelHitId, setInitialModelHitId] = useState<string | null>(null);
  const [notesModalOpen, setNotesModalOpen] = useState(false);
  const [alertsModalOpen, setAlertsModalOpen] = useState(false);
  const [managerLockNotice, setManagerLockNotice] = useState(false);

  const archivedWorkers = useMemo(
    () => store.workers.filter((w) => w.archived),
    [store.workers],
  );
  const lowStockItems = useMemo(
    () => store.stock.filter((s) => s.quantity <= s.lowThreshold),
    [store.stock],
  );

  const safeActiveSection: SectionId = useMemo(() => {
    if (isDeveloper) return activeSection;
    return activeSection === 'hisab' ||
      activeSection === 'models' ||
      activeSection === 'workers'
      ? activeSection
      : 'home';
  }, [activeSection, isDeveloper]);

  const openSection = (target: DesktopTargetSection) => {
    if (!isDeveloper && target !== 'hisab' && target !== 'models' && target !== 'workers') {
      setManagerLockNotice(true);
      window.setTimeout(() => setManagerLockNotice(false), 2400);
      return;
    }
    setActiveSection(target);
  };

  const handleSidebarSelect = (key: SidebarNavKey) => {
    if (key === 'home') {
      setActiveSection('home');
      return;
    }
    if (key === 'models') {
      openSection('models');
      return;
    }
    if (key === 'cutting') {
      openSection(isDeveloper ? 'stock' : 'hisab');
      return;
    }
    if (key === 'money' || key === 'orders') {
      openSection(isDeveloper ? 'compte' : 'hisab');
      return;
    }
    if (key === 'settings') {
      if (isDeveloper) {
        setSettingsOpen(true);
      } else {
        setManagerAccountOpen(true);
      }
      return;
    }
    if (!isDeveloper) return;
    if (key === 'workers') openSection('workers');
  };

  const disabledSidebarKeys: SidebarNavKey[] = [];

  const handleMiniBarSelect = (key: MiniBarNavKey) => {
    if (key === 'home') setActiveSection('home');
    else if (key === 'models') openSection('models');
    else if (key === 'workers') openSection('workers');
    else if (key === 'calc') openSection('hisab');
  };

  const activeMiniNav: MiniBarNavKey =
    safeActiveSection === 'models'
      ? 'models'
      : safeActiveSection === 'workers'
        ? 'workers'
        : safeActiveSection === 'hisab'
          ? 'calc'
          : 'home';

  const activeSidebarKey: SidebarNavKey = settingsOpen
    ? 'settings'
    : safeActiveSection === 'models'
      ? 'models'
      : safeActiveSection === 'workers'
        ? 'workers'
        : safeActiveSection === 'compte'
          ? 'orders'
          : safeActiveSection === 'hisab' || safeActiveSection === 'stock'
            ? 'cutting'
            : 'home';

  const sectionTitle =
    safeActiveSection === 'stock'
      ? 'Stock'
      : safeActiveSection === 'models'
        ? 'Modèles'
        : safeActiveSection === 'workers'
          ? 'Ouvriers'
          : safeActiveSection === 'compte'
            ? 'Commandes'
            : 'Calculatrice';

  return (
    <div
      dir="ltr"
      className="glass-workspace-bg min-h-screen w-full text-slate-800 pb-6"
    >
      {isDeveloper ? (
        /* LEFT GLASS SIDEBAR (Developer) WITH BOTTOM BELL + LOCK */
        <GlassLeftSidebar
          activeKey={activeSidebarKey}
          onSelect={handleSidebarSelect}
          disabledKeys={disabledSidebarKeys}
          activeRole={activeRole}
          stock={store.stock}
          workers={store.workers}
          notes={store.notes}
          onLock={onLock}
          onMarkAllNotesRead={onMarkAllNotesRead}
          onNavigateTarget={(target) => {
            if (target === 'stock') openSection('stock');
            else if (target === 'workers') openSection('workers');
            else setNotesModalOpen(true);
          }}
        />
      ) : (
        /* LEFT SIDEBAR FOR GÉRANT: ONLY PROFILE, NOTIFICATIONS, LOCK */
        <ManagerMiniGlassBar
          activeProfile={activeProfile}
          activeRole={activeRole}
          activeNav={activeMiniNav}
          minimalOnly
          floating={safeActiveSection !== 'home'}
          onSelectNav={handleMiniBarSelect}
          stock={store.stock}
          workers={store.workers}
          notes={store.notes}
          onOpenProfile={() => setManagerAccountOpen(true)}
          onLock={onLock}
          onMarkAllNotesRead={onMarkAllNotesRead}
          onNavigateTarget={(target) => {
            if (target === 'stock') setAlertsModalOpen(true);
            else if (target === 'workers') openSection('workers');
            else setNotesModalOpen(true);
          }}
        />
      )}

      {/* MAIN WORKSPACE */}
      <main
        className={`mx-auto max-w-7xl ${
          isDeveloper
            ? 'pl-16 pr-3 sm:pl-22 sm:pr-5 py-4'
            : 'pl-20 pr-3 sm:pl-24 sm:pr-6 py-4'
        }`}
      >
        {/* HOME PAGE: ONLY 3 CATEGORIES FOR Gérant (Modèles / Ouvriers / Calculatrice), 4 FOR DEVELOPER */}
        {safeActiveSection === 'home' && (
          <section
            className={`grid gap-4 sm:gap-5 ${
              isDeveloper
                ? 'grid-cols-1 sm:grid-cols-2 min-h-[calc(100vh-2rem)]'
                : 'grid-cols-1 sm:grid-cols-3 min-h-[calc(100vh-2rem)]'
            }`}
          >
            {(isDeveloper
              ? [
                  {
                    key: 'models' as DesktopTargetSection,
                    word: 'Modèles',
                    photo: MODEL_FOUR_803LA45_IMAGE,
                  },
                  {
                    key: 'hisab' as DesktopTargetSection,
                    word: 'Commandes',
                    photo: MODEL_FOUR_KBIR_IMAGE,
                  },
                  {
                    key: 'stock' as DesktopTargetSection,
                    word: 'Stock',
                    photo: STOCK_STEEL_IMAGE,
                  },
                  {
                    key: 'workers' as DesktopTargetSection,
                    word: 'Ouvriers',
                    photo: STOCK_COPPER_IMAGE,
                  },
                ]
              : [
                  {
                    key: 'models' as DesktopTargetSection,
                    word: 'Modèles',
                    photo: MODEL_FOUR_803LA45_IMAGE,
                  },
                  {
                    key: 'workers' as DesktopTargetSection,
                    word: 'Ouvriers',
                    photo: STOCK_COPPER_IMAGE,
                  },
                  {
                    key: 'hisab' as DesktopTargetSection,
                    word: 'Calculatrice',
                    photo: STOCK_STEEL_IMAGE,
                  },
                ]
            ).map((cat, idx) => (
              <button
                key={`${cat.word}-${idx}`}
                type="button"
                onClick={() => openSection(cat.key)}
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

      {/* EXPANDED FULL-SCREEN SUB-PAGE (Non-Models sections — NO STICKY TOP BAR) */}
      {safeActiveSection !== 'home' && safeActiveSection !== 'models' && (
        <div
          dir="ltr"
          className={`fixed inset-0 z-40 ${
            isDeveloper ? 'pl-[68px] sm:pl-[80px]' : ''
          } overflow-y-auto smooth-scroll glass-workspace-bg text-slate-800 animate-fade-slide-up`}
        >
          <div
            dir="ltr"
            className={`mx-auto max-w-6xl px-3 sm:px-6 pt-3 ${
              isDeveloper ? 'pb-8' : 'pb-20'
            } text-slate-800 space-y-6`}
          >
            {/* Inline Non-Sticky Navigation Row (No top bar) */}
            <div className="no-print flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setActiveSection('home')}
                  className="glass-btn flex h-10 items-center gap-1.5 rounded-[20px] px-3.5 text-xs sm:text-sm font-extrabold"
                >
                  <ArrowLeft className="h-4 w-4 text-red-600" />
                  <span>Retour</span>
                </button>
                <span className="style-thermal-title truncate text-sm sm:text-lg font-extrabold" dir="auto">
                  {sectionTitle}
                </span>
              </div>

              {isDeveloper && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveSection('hisab')}
                    className={`rounded-[20px] px-3 py-1.5 text-xs font-extrabold ${
                      safeActiveSection === 'hisab' ? 'neu-pressed text-red-600' : 'glass-btn'
                    }`}
                  >
                    Calculatrice
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveSection('compte')}
                    className={`rounded-[20px] px-3 py-1.5 text-xs font-extrabold ${
                      safeActiveSection === 'compte' ? 'neu-pressed text-red-600' : 'glass-btn'
                    }`}
                  >
                    Commandes
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveSection('stock')}
                    className={`rounded-[20px] px-3 py-1.5 text-xs font-extrabold ${
                      safeActiveSection === 'stock' ? 'neu-pressed text-red-600' : 'glass-btn'
                    }`}
                  >
                    Stock
                  </button>
                </div>
              )}
            </div>

            {safeActiveSection === 'workers' && (
              <WorkersSection
                role={isDeveloper ? 'developer' : 'manager'}
                workers={store.workers}
                pointage={store.pointage}
                onSetPointage={onSetWorkerPointage}
                onAddWorker={onAddWorker}
                onUpdateWorker={onUpdateWorker}
                onArchiveWorker={onArchiveWorker}
                onRestoreWorker={onRestoreWorker}
                onPermanentDeleteWorker={onPermanentDeleteWorker}
                onBack={() => setActiveSection('home')}
              />
            )}
            {isDeveloper && safeActiveSection === 'compte' && (
              <CompteSection
                models={store.models}
                stock={store.stock}
                onUpdateMaterial={onUpdateMaterial}
                onAddMaterial={onAddMaterial}
                onAddRecipeNeed={onAddModelRecipeNeed}
                onUpdateRecipeNeed={onUpdateModelRecipeNeed}
                onRemoveRecipeNeed={onRemoveModelRecipeNeed}
                onAddPiece={onAddPiece}
                onAddNote={onAddNote}
                onBack={() => setActiveSection('home')}
              />
            )}
            {isDeveloper && safeActiveSection === 'stock' && (
              <StockSection
                stock={store.stock}
                onAddMaterial={onAddMaterial}
                onUpdateMaterial={onUpdateMaterial}
                onDeleteMaterial={onDeleteMaterial}
                onBack={() => setActiveSection('home')}
              />
            )}
            {safeActiveSection === 'hisab' &&
              (isDeveloper ? (
                <HisabSection
                  categories={store.modelCategories}
                  models={store.models}
                  stock={store.stock}
                  totalFoursBuilt={store.totalFoursBuilt}
                  canDeductStock={isDeveloper}
                  onDeductStock={onDeductStock}
                  onAddModel={onAddModel}
                  onUpdateModel={onUpdateModel}
                  onDeleteModel={onDeleteModel}
                  onBack={() => setActiveSection('home')}
                />
              ) : (
                <ManagerHisabNoPriceSection
                  categories={store.modelCategories}
                  models={store.models}
                  stock={store.stock}
                  onAddModel={onAddModel}
                  onUpdateModel={onUpdateModel}
                  onDeleteModel={onDeleteModel}
                />
              ))}

            {isDeveloper && (
              <div className="style-topo-divider no-print pt-6">
                <SharedNotesWidget
                  activeRole={activeRole}
                  profiles={store.profiles}
                  notes={store.notes}
                  onAddNote={onAddNote}
                  onMarkRead={onMarkNoteRead}
                  onMarkAllRead={onMarkAllNotesRead}
                  onDeleteNote={onDeleteNote}
                  variant="panel"
                />
              </div>
            )}
          </div>
        </div>
      )}

      {/* FULL-SCREEN STANDALONE MODELS PAGE */}
      {safeActiveSection === 'models' && (
        <ModelsFullScreenPage
          activeRole={activeRole}
          isDeveloper={isDeveloper}
          hidePrices={!isDeveloper}
          startWithCategories={!isDeveloper}
          hideSidebarPadding={!isDeveloper}
          categories={store.modelCategories}
          models={store.models}
          stock={store.stock}
          initialModelId={initialModelHitId}
          onAddCategory={isDeveloper ? onAddModelCategory : undefined}
          onRenameCategory={isDeveloper ? onRenameModelCategory : undefined}
          onDeleteCategory={isDeveloper ? onDeleteModelCategory : undefined}
          onAddModel={isDeveloper ? onAddModel : undefined}
          onUpdateModel={isDeveloper ? onUpdateModel : undefined}
          onDeleteModel={isDeveloper ? onDeleteModel : undefined}
          onAddPiece={isDeveloper ? onAddPiece : undefined}
          onUpdatePiece={onUpdatePiece}
          onRemovePiece={isDeveloper ? onRemovePiece : undefined}
          onAddNote={isDeveloper ? onAddNote : undefined}
          onDeductStock={isDeveloper ? onDeductStock : undefined}
          onBack={() => {
            setInitialModelHitId(null);
            setActiveSection('home');
          }}
        />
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
              <span className="text-base font-extrabold text-slate-800">Notifications</span>
              <button
                type="button"
                onClick={() => setNotesModalOpen(false)}
                className="glass-btn flex h-9 w-9 items-center justify-center rounded-full"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <SharedNotesWidget
              activeRole={activeRole}
              profiles={store.profiles}
              notes={store.notes}
              onAddNote={onAddNote}
              onMarkRead={onMarkNoteRead}
              onMarkAllRead={onMarkAllNotesRead}
              onDeleteNote={isDeveloper ? onDeleteNote : undefined}
              variant="panel"
            />
          </div>
        </div>
      )}

      {managerLockNotice && (
        <div
          dir="ltr"
          className="glass-card fixed bottom-6 inset-x-4 z-50 mx-auto max-w-sm rounded-[20px] px-4 py-3 text-center text-xs sm:text-sm font-extrabold text-red-600 animate-fade-slide-up"
        >
          Restreint
        </div>
      )}

      {/* POPUP WINDOWS */}
      {dossierOpen && (
        <DossierModal
          isDeveloper={isDeveloper}
          items={store.dossierItems}
          archivedWorkers={archivedWorkers}
          onAddItem={onAddDossierItem}
          onDeleteItem={onDeleteDossierItem}
          onRestoreWorker={onRestoreWorker}
          onPermanentDeleteWorker={onPermanentDeleteWorker}
          onClose={() => setDossierOpen(false)}
        />
      )}

      {explorerOpen && (
        <FourExplorerModal
          isDeveloper={isDeveloper}
          onOpenSection={openSection}
          onOpenSettings={() => setSettingsOpen(true)}
          onClose={() => setExplorerOpen(false)}
        />
      )}

      {isDeveloper && settingsOpen && (
        <SettingsPopup
          appName={store.appName}
          profiles={store.profiles}
          onUpdateAppName={onUpdateAppName}
          onUpdateProfile={onUpdateProfile}
          onClose={() => setSettingsOpen(false)}
        />
      )}

      {!isDeveloper && managerAccountOpen && (
        <div
          onClick={() => setManagerAccountOpen(false)}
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
                onClick={() => setManagerAccountOpen(false)}
                className="glass-btn flex h-8 w-8 items-center justify-center rounded-full"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="neu-inset flex items-center gap-3 rounded-[20px] p-3">
              <img
                src={activeProfile.photo}
                alt={activeProfile.name}
                referrerPolicy="no-referrer"
                className="h-14 w-14 rounded-full object-cover shadow"
              />
              <div>
                <p className="text-base font-extrabold text-slate-800">{activeProfile.name}</p>
                <p className="text-xs text-slate-500">{activeProfile.subtitleAr}</p>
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

      {!isDeveloper && alertsModalOpen && (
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

            {lowStockItems.length === 0 ? (
              <EmptyMonochromeArt label="Aucun" />
            ) : (
              <div className="space-y-3">
                {lowStockItems.map((mat) => (
                  <button
                    key={mat.id}
                    type="button"
                    onClick={() => {
                      setAlertsModalOpen(false);
                      openSection('hisab');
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
                    <span className="neu-inset shrink-0 rounded-[20px] px-2.5 py-1 text-xs font-extrabold text-red-600">
                      Calculatrice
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
