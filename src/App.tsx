import {useEffect, useState} from 'react';
import {LockScreen} from './components/LockScreen';
import {ManagerPage} from './components/ManagerPage';
import {OfflineIndicator} from './components/PWAControls';
import {SecretVaultModal} from './components/SecretVaultModal';
import {StartMenu} from './components/StartMenu';
import {useFactoryStore} from './hooks/useFactoryStore';
import {ProfileRole} from './types';

export default function App() {
  const {
    state,
    setAppName,
    updateProfile,
    toggleAccountsStopped,
    setSecretVaultName,
    addMaterial,
    updateMaterial,
    deleteMaterial,
    addModelCategory,
    renameModelCategory,
    deleteModelCategory,
    addModel,
    updateModel,
    deleteModel,
    addPieceToModel,
    updatePieceInModel,
    removePieceFromModel,
    addModelRecipeNeed,
    updateModelRecipeNeed,
    removeModelRecipeNeed,
    addWorker,
    updateWorker,
    archiveWorker,
    restoreWorker,
    permanentDeleteWorker,
    setWorkerPointage,
    addNote,
    markNoteRead,
    markAllNotesRead,
    deleteNote,
    addDossierItem,
    deleteDossierItem,
    deductStockBatch,
  } = useFactoryStore();

  const [unlockedRole, setUnlockedRole] = useState<ProfileRole | null>(null);
  const [secretVaultOpen, setSecretVaultOpen] = useState(false);
  const [bootLoading, setBootLoading] = useState(true);
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      const saved = window.localStorage.getItem('system-four-theme') === 'dark';
      document.documentElement.classList.toggle('dark', saved);
      return saved;
    } catch {
      return false;
    }
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    try {
      window.localStorage.setItem('system-four-theme', darkMode ? 'dark' : 'light');
    } catch {
      // Ignore storage quota errors
    }
  }, [darkMode]);

  useEffect(() => {
    const id = window.setTimeout(() => setBootLoading(false), 380);
    return () => window.clearTimeout(id);
  }, []);

  const handleUnlock = (role: ProfileRole) => {
    if (state.accountsStopped && (role === 'director' || role === 'manager')) {
      return;
    }
    setUnlockedRole(role);
  };

  return (
    <>
      <div className="style-noise-overlay" aria-hidden="true" />

      {bootLoading && (
        <div
          aria-hidden="true"
          className="style-cloudy-sky pointer-events-none fixed inset-0 z-[99] flex flex-col items-center justify-center transition-opacity duration-300"
        >
          <span className="style-thermal-title text-2xl sm:text-3xl font-black tracking-wider">
            SYSTEM FOUR
          </span>
        </div>
      )}

      <OfflineIndicator />

      {!unlockedRole ? (
        <LockScreen
          profiles={state.profiles}
          accountsStopped={state.accountsStopped}
          darkMode={darkMode}
          onToggleDarkMode={() => setDarkMode((prev) => !prev)}
          onUnlock={handleUnlock}
          onOpenSecretVault={() => setSecretVaultOpen(true)}
        />
      ) : unlockedRole === 'director' ? (
        <ManagerPage
          store={state}
          onLock={() => setUnlockedRole(null)}
          onArchiveWorker={archiveWorker}
          onAddNote={addNote}
          onMarkNoteRead={markNoteRead}
          onMarkAllNotesRead={markAllNotesRead}
          onAddModel={addModel}
          onUpdateModel={updateModel}
          onDeleteModel={deleteModel}
          onUpdatePiece={updatePieceInModel}
        />
      ) : (
        <StartMenu
          activeRole={unlockedRole}
          store={state}
          onLock={() => setUnlockedRole(null)}
          onUpdateAppName={setAppName}
          onUpdateProfile={updateProfile}
          onAddMaterial={addMaterial}
          onUpdateMaterial={updateMaterial}
          onDeleteMaterial={deleteMaterial}
          onAddModelCategory={addModelCategory}
          onRenameModelCategory={renameModelCategory}
          onDeleteModelCategory={deleteModelCategory}
          onAddModel={addModel}
          onUpdateModel={updateModel}
          onDeleteModel={deleteModel}
          onAddPiece={addPieceToModel}
          onUpdatePiece={updatePieceInModel}
          onRemovePiece={removePieceFromModel}
          onAddModelRecipeNeed={addModelRecipeNeed}
          onUpdateModelRecipeNeed={updateModelRecipeNeed}
          onRemoveModelRecipeNeed={removeModelRecipeNeed}
          onAddWorker={addWorker}
          onUpdateWorker={updateWorker}
          onArchiveWorker={archiveWorker}
          onRestoreWorker={restoreWorker}
          onPermanentDeleteWorker={permanentDeleteWorker}
          onSetWorkerPointage={setWorkerPointage}
          onAddNote={addNote}
          onMarkNoteRead={markNoteRead}
          onMarkAllNotesRead={markAllNotesRead}
          onDeleteNote={deleteNote}
          onAddDossierItem={addDossierItem}
          onDeleteDossierItem={deleteDossierItem}
          onDeductStock={deductStockBatch}
        />
      )}

      {secretVaultOpen && (
        <SecretVaultModal
          vaultName={state.secretVaultName}
          accountsStopped={state.accountsStopped}
          onToggleStop={toggleAccountsStopped}
          onRenameVault={setSecretVaultName}
          onClose={() => setSecretVaultOpen(false)}
        />
      )}
    </>
  );
}
