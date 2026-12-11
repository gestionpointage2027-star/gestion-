import {useCallback, useEffect, useRef, useState} from 'react';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  setDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {INITIAL_FACTORY_STATE} from '../data/initialData';
import {db, handleFirestoreError, OperationType, WORKSPACE_ID} from '../firebase';
import {
  CompteCategory,
  CompteItem,
  DossierItem,
  FactoryStoreState,
  ModelCategory,
  ModelMaterialNeed,
  OvenModel,
  OvenPiece,
  ProfileConfig,
  ProfileRole,
  SharedNote,
  StockMaterial,
  Worker,
  WorkerPointageRecord,
} from '../types';

export const STORAGE_KEY = 'system_four_150_factory_v1';

const LEGACY_LABEL_MAP: Record<string, string> = {
  أفران: 'Fours',
  'شوايات وطاولات': 'Tables',
  'أبواب ومعدات': 'Portes',
  المدير: 'Directeur',
  المسير: 'Gérant',
  المبرمج: 'Admin',
  'فرن 803la45': 'Four 80/45',
  'طاولة ورشة 120x60': 'Table 120/60',
  'باب فرن مزدوج 76cm': 'Porte 76cm',
  دوزاني: 'Coffre',
};

function cleanLegacyText(val: string | undefined, fallback: string): string {
  if (!val) return fallback;
  if (LEGACY_LABEL_MAP[val]) return LEGACY_LABEL_MAP[val];
  return /[\u0600-\u06FF]/.test(val) ? fallback : val;
}

function stripUndefined<T>(obj: T): T {
  if (Array.isArray(obj)) {
    return obj.map((item) => stripUndefined(item)) as unknown as T;
  }
  if (obj && typeof obj === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(obj as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefined(v);
      }
    }
    return out as T;
  }
  return obj;
}

function toFirestoreWorker(w: Worker): Record<string, unknown> {
  const payload: Record<string, unknown> = {
    workspaceId: WORKSPACE_ID,
    id: String(w.id),
    name: String(w.name || 'Ouvrier').slice(0, 120),
    photo: String(w.photo || '').slice(0, 180000),
    machineName: String(w.machineName || 'Machine').slice(0, 120),
    machineKind: w.machineKind || 'welder',
    personalInfo: {
      phone: String(w.personalInfo?.phone ?? ''),
      cin: String(w.personalInfo?.cin ?? ''),
      address: String(w.personalInfo?.address ?? ''),
      hireDate: String(w.personalInfo?.hireDate ?? ''),
      notes: String(w.personalInfo?.notes ?? ''),
    },
    residencyExpiry: String(w.residencyExpiry || '').slice(0, 32),
    documents: Array.isArray(w.documents)
      ? w.documents.slice(0, 30).map((d) =>
          stripUndefined({
            id: d.id,
            title: d.title,
            image: d.image ? d.image.slice(0, 180000) : undefined,
            note: d.note,
          }),
        )
      : [],
    archived: Boolean(w.archived),
  };
  if (w.country) payload.country = String(w.country).slice(0, 32);
  if (w.characterStyle) payload.characterStyle = w.characterStyle;
  if (w.job !== undefined) payload.job = String(w.job).slice(0, 120);
  if (typeof w.salary === 'number' && Number.isFinite(w.salary)) {
    payload.salary = Math.max(0, w.salary);
  }
  if (w.archivedAt !== undefined && w.archivedAt !== null) {
    payload.archivedAt = String(w.archivedAt).slice(0, 64);
  }
  return payload;
}

function toFirestoreModel(m: OvenModel): Record<string, unknown> {
  const payload: Record<string, unknown> = {
    workspaceId: WORKSPACE_ID,
    id: String(m.id),
    categoryId: String(m.categoryId || 'mcat-1').slice(0, 64),
    name: String(m.name || 'Modèle').slice(0, 120),
    description: String(m.description || '').slice(0, 500),
    photo: String(m.photo || '').slice(0, 180000),
    dimensions: {
      width: Number(m.dimensions?.width ?? 80),
      depth: Number(m.dimensions?.depth ?? 45),
      height: Number(m.dimensions?.height ?? 100),
    },
    pieces: Array.isArray(m.pieces)
      ? m.pieces.slice(0, 100).map((p) =>
          stripUndefined({
            id: p.id,
            name: p.name,
            materialId: p.materialId,
            quantity: Number(p.quantity) || 1,
            sizeCm: Number(p.sizeCm) || 0,
            sizeLabel: p.sizeLabel || `${p.sizeCm} cm`,
            cuttingMethod: p.cuttingMethod ? String(p.cuttingMethod).slice(0, 300) : undefined,
          }),
        )
      : [],
    assemblyOrder: Array.isArray(m.assemblyOrder) ? m.assemblyOrder.slice(0, 50) : [],
  };
  if (typeof m.unitPrice === 'number' && Number.isFinite(m.unitPrice)) {
    payload.unitPrice = Math.max(0, m.unitPrice);
  }
  if (typeof m.skipStockPrice === 'boolean') {
    payload.skipStockPrice = m.skipStockPrice;
  }
  if (Array.isArray(m.recipe)) {
    payload.recipe = m.recipe.slice(0, 100).map((r) => stripUndefined(r));
  }
  return payload;
}

function toFirestoreStock(s: StockMaterial): Record<string, unknown> {
  return {
    workspaceId: WORKSPACE_ID,
    id: String(s.id),
    name: String(s.name || 'Matériau').slice(0, 160),
    photo: String(s.photo || '').slice(0, 180000),
    line1: String(s.line1 || '').slice(0, 200),
    line2: String(s.line2 || '').slice(0, 200),
    line3: String(s.line3 || '').slice(0, 200),
    quantity: Math.max(0, Number(s.quantity) || 0),
    unitPrice: Math.max(0, Number(s.unitPrice) || 0),
    barLengthCm: Math.max(0, Number(s.barLengthCm) || 0),
    lowThreshold: Math.max(0, Number(s.lowThreshold) || 0),
  };
}

function toFirestorePointage(rec: WorkerPointageRecord): Record<string, unknown> {
  return {
    workspaceId: WORKSPACE_ID,
    workerId: String(rec.workerId),
    date: String(rec.date).slice(0, 20),
    status: rec.status === 'absent' ? 'absent' : 'present',
    hours: Math.max(0, Math.min(24, Number(rec.hours) || 0)),
  };
}

function toFirestoreNote(n: SharedNote): Record<string, unknown> {
  return {
    workspaceId: WORKSPACE_ID,
    id: String(n.id),
    authorRole: n.authorRole,
    authorName: String(n.authorName || 'Profil').slice(0, 120),
    content: String(n.content || '').slice(0, 4000),
    createdAtMs: Number(n.createdAtMs) || Date.now(),
    createdAtLabel: String(n.createdAtLabel || '').slice(0, 64),
    readBy: Array.isArray(n.readBy) ? n.readBy.slice(0, 10) : [],
  };
}

function toFirestoreMeta(state: FactoryStoreState): Record<string, unknown> {
  return {
    workspaceId: WORKSPACE_ID,
    appName: String(state.appName ?? '').slice(0, 120),
    profiles: stripUndefined(state.profiles),
    accountsStopped: Boolean(state.accountsStopped),
    secretVaultName: String(state.secretVaultName || 'Coffre').slice(0, 120),
    modelCategories: state.modelCategories.slice(0, 100),
    compteCategories: state.compteCategories.slice(0, 100),
    compteItems: state.compteItems.slice(0, 200).map((i) => stripUndefined(i)),
    dossierItems: state.dossierItems.slice(0, 200).map((d) => stripUndefined(d)),
    totalFoursBuilt: Math.max(0, Number(state.totalFoursBuilt) || 0),
    seeded: true,
  };
}

function normalizeState(rawParsed: Partial<FactoryStoreState> | null): FactoryStoreState {
  const parsed = rawParsed ?? {};
  const rawCats: ModelCategory[] =
    Array.isArray(parsed.modelCategories) && parsed.modelCategories.length > 0
      ? parsed.modelCategories
      : INITIAL_FACTORY_STATE.modelCategories;

  const modelCategories: ModelCategory[] = rawCats.map((c) => {
    const seed = INITIAL_FACTORY_STATE.modelCategories.find((ic) => ic.id === c.id);
    return {
      ...c,
      name: cleanLegacyText(c.name, seed?.name ?? 'Fours'),
    };
  });

  const defaultCatId = modelCategories[0]?.id ?? 'mcat-1';

  const loadedModels: OvenModel[] = Array.isArray(parsed.models)
    ? parsed.models.map((m) => {
        const seedMatch = INITIAL_FACTORY_STATE.models.find((im) => im.id === m.id);
        return {
          ...m,
          name: cleanLegacyText(m.name, seedMatch?.name ?? m.name),
          categoryId: m.categoryId || defaultCatId,
          recipe:
            Array.isArray(m.recipe) && m.recipe.length > 0
              ? m.recipe
              : seedMatch?.recipe,
        };
      })
    : INITIAL_FACTORY_STATE.models;

  return {
    appName: typeof parsed.appName === 'string' ? parsed.appName : INITIAL_FACTORY_STATE.appName,
    profiles: {
      director: {
        ...INITIAL_FACTORY_STATE.profiles.director,
        ...(parsed.profiles?.director ?? {}),
        name: cleanLegacyText(
          parsed.profiles?.director?.name,
          INITIAL_FACTORY_STATE.profiles.director.name,
        ),
        subtitleAr: cleanLegacyText(
          parsed.profiles?.director?.subtitleAr,
          INITIAL_FACTORY_STATE.profiles.director.subtitleAr,
        ),
      },
      manager: {
        ...INITIAL_FACTORY_STATE.profiles.manager,
        ...(parsed.profiles?.manager ?? {}),
        name: cleanLegacyText(
          parsed.profiles?.manager?.name,
          INITIAL_FACTORY_STATE.profiles.manager.name,
        ),
        subtitleAr: cleanLegacyText(
          parsed.profiles?.manager?.subtitleAr,
          INITIAL_FACTORY_STATE.profiles.manager.subtitleAr,
        ),
      },
      developer: {
        ...INITIAL_FACTORY_STATE.profiles.developer,
        ...(parsed.profiles?.developer ?? {}),
        name: cleanLegacyText(
          parsed.profiles?.developer?.name,
          INITIAL_FACTORY_STATE.profiles.developer.name,
        ),
        subtitleAr: cleanLegacyText(
          parsed.profiles?.developer?.subtitleAr,
          INITIAL_FACTORY_STATE.profiles.developer.subtitleAr,
        ),
      },
    },
    accountsStopped: Boolean(parsed.accountsStopped),
    secretVaultName:
      typeof parsed.secretVaultName === 'string' && parsed.secretVaultName.trim().length > 0
        ? cleanLegacyText(parsed.secretVaultName, INITIAL_FACTORY_STATE.secretVaultName)
        : INITIAL_FACTORY_STATE.secretVaultName,
    stock: Array.isArray(parsed.stock) ? parsed.stock : INITIAL_FACTORY_STATE.stock,
    modelCategories,
    models: loadedModels,
    workers: Array.isArray(parsed.workers) ? parsed.workers : INITIAL_FACTORY_STATE.workers,
    pointage:
      parsed.pointage && typeof parsed.pointage === 'object'
        ? (parsed.pointage as Record<string, WorkerPointageRecord>)
        : {},
    compteCategories:
      Array.isArray(parsed.compteCategories) && parsed.compteCategories.length > 0
        ? parsed.compteCategories
        : INITIAL_FACTORY_STATE.compteCategories,
    compteItems: Array.isArray(parsed.compteItems)
      ? parsed.compteItems
      : INITIAL_FACTORY_STATE.compteItems,
    notes: Array.isArray(parsed.notes) ? parsed.notes : INITIAL_FACTORY_STATE.notes,
    dossierItems: Array.isArray(parsed.dossierItems)
      ? parsed.dossierItems
      : INITIAL_FACTORY_STATE.dossierItems,
    totalFoursBuilt:
      typeof parsed.totalFoursBuilt === 'number'
        ? parsed.totalFoursBuilt
        : INITIAL_FACTORY_STATE.totalFoursBuilt,
  };
}

function loadFactoryState(): FactoryStoreState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_FACTORY_STATE;
    const parsed = JSON.parse(raw) as Partial<FactoryStoreState>;
    return normalizeState(parsed);
  } catch {
    return INITIAL_FACTORY_STATE;
  }
}

export function useFactoryStore() {
  const [state, setState] = useState<FactoryStoreState>(loadFactoryState);
  const stateRef = useRef<FactoryStoreState>(state);
  stateRef.current = state;

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }, [state]);

  // Same-device browser-tab sync fallback
  useEffect(() => {
    const handleStorage = (e: StorageEvent) => {
      if (e.key !== STORAGE_KEY || !e.newValue) return;
      try {
        const parsed = JSON.parse(e.newValue) as Partial<FactoryStoreState>;
        setState(normalizeState(parsed));
      } catch {
        // Ignore malformed storage payload
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  // Cross-device real-time Firestore sync (Workers, Models, Stock, Pointage, Notes, Meta)
  useEffect(() => {
    let active = true;
    let seedCompleted = false;
    let seedPromise: Promise<void> | null = null;
    const unsubs: Array<() => void> = [];

    const seedIfFirstBoot = async () => {
      if (seedCompleted) return;
      if (seedPromise) return seedPromise;
      seedPromise = (async () => {
        try {
          const metaRef = doc(db, 'meta', 'shared');
          const metaSnap = await getDoc(metaRef);
          if (!metaSnap.exists()) {
            const initial = stateRef.current;
            const batch = writeBatch(db);
            batch.set(metaRef, toFirestoreMeta(initial));
            initial.workers.forEach((w) => {
              batch.set(doc(db, 'workers', w.id), toFirestoreWorker(w));
            });
            initial.models.forEach((m) => {
              batch.set(doc(db, 'models', m.id), toFirestoreModel(m));
            });
            initial.stock.forEach((s) => {
              batch.set(doc(db, 'stock', s.id), toFirestoreStock(s));
            });
            initial.notes.forEach((n) => {
              batch.set(doc(db, 'notes', n.id), toFirestoreNote(n));
            });
            Object.entries(initial.pointage).forEach(([key, rec]) => {
              batch.set(doc(db, 'pointage', key), toFirestorePointage(rec));
            });
            await batch.commit();
          }
          seedCompleted = true;
        } catch (err) {
          if (err instanceof Error && err.message.includes('permission')) {
            handleFirestoreError(err, OperationType.WRITE, 'meta/shared');
          }
        } finally {
          seedPromise = null;
        }
      })();
      return seedPromise;
    };

    void seedIfFirstBoot().then(() => {
      if (!active) return;

      unsubs.push(
        onSnapshot(
          doc(db, 'meta', 'shared'),
          (snap) => {
            if (!snap.exists()) {
              if (!snap.metadata.fromCache && !seedCompleted) {
                void seedIfFirstBoot();
              }
              return;
            }
            seedCompleted = true;
            const d = snap.data() as Partial<FactoryStoreState>;
            setState((prev) =>
              normalizeState({
                ...prev,
                appName: typeof d.appName === 'string' ? d.appName : prev.appName,
                profiles: d.profiles ?? prev.profiles,
                accountsStopped:
                  typeof d.accountsStopped === 'boolean' ? d.accountsStopped : prev.accountsStopped,
                secretVaultName: d.secretVaultName ?? prev.secretVaultName,
                modelCategories: d.modelCategories ?? prev.modelCategories,
                compteCategories: d.compteCategories ?? prev.compteCategories,
                compteItems: d.compteItems ?? prev.compteItems,
                dossierItems: d.dossierItems ?? prev.dossierItems,
                totalFoursBuilt:
                  typeof d.totalFoursBuilt === 'number' ? d.totalFoursBuilt : prev.totalFoursBuilt,
              }),
            );
          },
          (err) => {
            handleFirestoreError(err, OperationType.GET, 'meta/shared');
          },
        ),
      );

      unsubs.push(
        onSnapshot(
          query(collection(db, 'workers'), where('workspaceId', '==', WORKSPACE_ID), limit(250)),
          (snap) => {
            if (snap.empty && snap.metadata.fromCache) return;
            const rows: Worker[] = snap.docs.map((docSnap) => {
              const data = docSnap.data() as Worker & {workspaceId?: string};
              const {workspaceId: _ws, ...rest} = data;
              void _ws;
              return rest;
            });
            setState((prev) => ({...prev, workers: rows}));
          },
          (err) => {
            handleFirestoreError(err, OperationType.LIST, 'workers');
          },
        ),
      );

      unsubs.push(
        onSnapshot(
          query(collection(db, 'models'), where('workspaceId', '==', WORKSPACE_ID), limit(200)),
          (snap) => {
            if (snap.empty && snap.metadata.fromCache) return;
            const rows: OvenModel[] = snap.docs.map((docSnap) => {
              const data = docSnap.data() as OvenModel & {workspaceId?: string};
              const {workspaceId: _ws, ...rest} = data;
              void _ws;
              return rest;
            });
            if (rows.length > 0 || !snap.metadata.fromCache) {
              setState((prev) => ({
                ...prev,
                models: rows.length > 0 ? rows : prev.models,
              }));
            }
          },
          (err) => {
            handleFirestoreError(err, OperationType.LIST, 'models');
          },
        ),
      );

      unsubs.push(
        onSnapshot(
          query(collection(db, 'stock'), where('workspaceId', '==', WORKSPACE_ID), limit(200)),
          (snap) => {
            if (snap.empty && snap.metadata.fromCache) return;
            const rows: StockMaterial[] = snap.docs.map((docSnap) => {
              const data = docSnap.data() as StockMaterial & {workspaceId?: string};
              const {workspaceId: _ws, ...rest} = data;
              void _ws;
              return rest;
            });
            if (rows.length > 0 || !snap.metadata.fromCache) {
              setState((prev) => ({
                ...prev,
                stock: rows.length > 0 ? rows : prev.stock,
              }));
            }
          },
          (err) => {
            handleFirestoreError(err, OperationType.LIST, 'stock');
          },
        ),
      );

      unsubs.push(
        onSnapshot(
          query(collection(db, 'pointage'), where('workspaceId', '==', WORKSPACE_ID), limit(500)),
          (snap) => {
            if (snap.empty && snap.metadata.fromCache) return;
            const map: Record<string, WorkerPointageRecord> = {};
            snap.docs.forEach((docSnap) => {
              const data = docSnap.data() as WorkerPointageRecord & {workspaceId?: string};
              const {workspaceId: _ws, ...rec} = data;
              void _ws;
              map[docSnap.id] = rec;
            });
            setState((prev) => ({...prev, pointage: map}));
          },
          (err) => {
            handleFirestoreError(err, OperationType.LIST, 'pointage');
          },
        ),
      );

      unsubs.push(
        onSnapshot(
          query(collection(db, 'notes'), where('workspaceId', '==', WORKSPACE_ID), limit(200)),
          (snap) => {
            if (snap.empty && snap.metadata.fromCache) return;
            const rows: SharedNote[] = snap.docs
              .map((docSnap) => {
                const data = docSnap.data() as SharedNote & {workspaceId?: string};
                const {workspaceId: _ws, ...rest} = data;
                void _ws;
                return rest;
              })
              .sort((a, b) => (b.createdAtMs ?? 0) - (a.createdAtMs ?? 0));
            setState((prev) => ({...prev, notes: rows}));
          },
          (err) => {
            handleFirestoreError(err, OperationType.LIST, 'notes');
          },
        ),
      );
    });

    return () => {
      active = false;
      unsubs.forEach((fn) => fn());
    };
  }, []);

  const persistMeta = useCallback((nextState: FactoryStoreState) => {
    void setDoc(doc(db, 'meta', 'shared'), toFirestoreMeta(nextState)).catch((err) => {
      handleFirestoreError(err, OperationType.WRITE, 'meta/shared');
    });
  }, []);

  const setAppName = useCallback(
    (appName: string) => {
      setState((prev) => {
        const next = {...prev, appName};
        persistMeta(next);
        return next;
      });
    },
    [persistMeta],
  );

  const updateProfile = useCallback(
    (role: ProfileRole, patch: Partial<ProfileConfig>) => {
      setState((prev) => {
        const next = {
          ...prev,
          profiles: {
            ...prev.profiles,
            [role]: {
              ...prev.profiles[role],
              ...patch,
            },
          },
        };
        persistMeta(next);
        return next;
      });
    },
    [persistMeta],
  );

  const toggleAccountsStopped = useCallback(() => {
    setState((prev) => {
      const next = {...prev, accountsStopped: !prev.accountsStopped};
      persistMeta(next);
      return next;
    });
  }, [persistMeta]);

  const setSecretVaultName = useCallback(
    (name: string) => {
      const cleaned = name.trim();
      if (!cleaned) return;
      setState((prev) => {
        const next = {...prev, secretVaultName: cleaned};
        persistMeta(next);
        return next;
      });
    },
    [persistMeta],
  );

  // Stock
  const addMaterial = useCallback((mat: Omit<StockMaterial, 'id'>) => {
    const newMat: StockMaterial = {...mat, id: `mat-${Date.now()}`};
    setState((prev) => ({
      ...prev,
      stock: [newMat, ...prev.stock],
    }));
    void setDoc(doc(db, 'stock', newMat.id), toFirestoreStock(newMat)).catch((err) => {
      handleFirestoreError(err, OperationType.CREATE, `stock/${newMat.id}`);
    });
  }, []);

  const updateMaterial = useCallback((id: string, patch: Partial<StockMaterial>) => {
    setState((prev) => {
      const nextStock = prev.stock.map((m) => (m.id === id ? {...m, ...patch} : m));
      const updated = nextStock.find((m) => m.id === id);
      if (updated) {
        void setDoc(doc(db, 'stock', id), toFirestoreStock(updated)).catch((err) => {
          handleFirestoreError(err, OperationType.UPDATE, `stock/${id}`);
        });
      }
      return {...prev, stock: nextStock};
    });
  }, []);

  const deleteMaterial = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      stock: prev.stock.filter((m) => m.id !== id),
    }));
    void deleteDoc(doc(db, 'stock', id)).catch((err) => {
      handleFirestoreError(err, OperationType.DELETE, `stock/${id}`);
    });
  }, []);

  // Model Categories & Models
  const addModelCategory = useCallback(
    (name: string) => {
      const cleaned = name.trim();
      if (!cleaned) return;
      setState((prev) => {
        const next = {
          ...prev,
          modelCategories: [...prev.modelCategories, {id: `mcat-${Date.now()}`, name: cleaned}],
        };
        persistMeta(next);
        return next;
      });
    },
    [persistMeta],
  );

  const renameModelCategory = useCallback(
    (id: string, name: string) => {
      const cleaned = name.trim();
      if (!cleaned) return;
      setState((prev) => {
        const next = {
          ...prev,
          modelCategories: prev.modelCategories.map((c) => (c.id === id ? {...c, name: cleaned} : c)),
        };
        persistMeta(next);
        return next;
      });
    },
    [persistMeta],
  );

  const deleteModelCategory = useCallback(
    (id: string) => {
      setState((prev) => {
        if (prev.modelCategories.length <= 1) return prev;
        const remaining = prev.modelCategories.filter((c) => c.id !== id);
        const fallbackId = remaining[0]?.id ?? 'mcat-1';
        const affectedModels: OvenModel[] = [];
        const nextModels = prev.models.map((m) => {
          if (m.categoryId === id) {
            const updated = {...m, categoryId: fallbackId};
            affectedModels.push(updated);
            return updated;
          }
          return m;
        });
        const next = {
          ...prev,
          modelCategories: remaining,
          models: nextModels,
        };
        persistMeta(next);
        affectedModels.forEach((m) => {
          void setDoc(doc(db, 'models', m.id), toFirestoreModel(m)).catch((err) => {
            handleFirestoreError(err, OperationType.UPDATE, `models/${m.id}`);
          });
        });
        return next;
      });
    },
    [persistMeta],
  );

  const addModel = useCallback((model: Omit<OvenModel, 'id'>) => {
    const newModel: OvenModel = {...model, id: `model-${Date.now()}`};
    setState((prev) => ({
      ...prev,
      models: [newModel, ...prev.models],
    }));
    void setDoc(doc(db, 'models', newModel.id), toFirestoreModel(newModel)).catch((err) => {
      handleFirestoreError(err, OperationType.CREATE, `models/${newModel.id}`);
    });
  }, []);

  const updateModel = useCallback((id: string, patch: Partial<OvenModel>) => {
    setState((prev) => {
      const nextModels = prev.models.map((m) => (m.id === id ? {...m, ...patch} : m));
      const updated = nextModels.find((m) => m.id === id);
      if (updated) {
        void setDoc(doc(db, 'models', id), toFirestoreModel(updated)).catch((err) => {
          handleFirestoreError(err, OperationType.UPDATE, `models/${id}`);
        });
      }
      return {...prev, models: nextModels};
    });
  }, []);

  const deleteModel = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      models: prev.models.filter((m) => m.id !== id),
    }));
    void deleteDoc(doc(db, 'models', id)).catch((err) => {
      handleFirestoreError(err, OperationType.DELETE, `models/${id}`);
    });
  }, []);

  const addPieceToModel = useCallback((modelId: string, piece: Omit<OvenPiece, 'id'>) => {
    setState((prev) => {
      const nextModels = prev.models.map((m) =>
        m.id === modelId
          ? {...m, pieces: [...m.pieces, {...piece, id: `p-${Date.now()}`}]}
          : m,
      );
      const updated = nextModels.find((m) => m.id === modelId);
      if (updated) {
        void setDoc(doc(db, 'models', modelId), toFirestoreModel(updated)).catch((err) => {
          handleFirestoreError(err, OperationType.UPDATE, `models/${modelId}`);
        });
      }
      return {...prev, models: nextModels};
    });
  }, []);

  const updatePieceInModel = useCallback(
    (modelId: string, pieceId: string, patch: Partial<OvenPiece>) => {
      setState((prev) => {
        const nextModels = prev.models.map((m) =>
          m.id === modelId
            ? {
                ...m,
                pieces: m.pieces.map((p) => (p.id === pieceId ? {...p, ...patch} : p)),
              }
            : m,
        );
        const updated = nextModels.find((m) => m.id === modelId);
        if (updated) {
          void setDoc(doc(db, 'models', modelId), toFirestoreModel(updated)).catch((err) => {
            handleFirestoreError(err, OperationType.UPDATE, `models/${modelId}`);
          });
        }
        return {...prev, models: nextModels};
      });
    },
    [],
  );

  const removePieceFromModel = useCallback((modelId: string, pieceId: string) => {
    setState((prev) => {
      const nextModels = prev.models.map((m) =>
        m.id === modelId
          ? {...m, pieces: m.pieces.filter((p) => p.id !== pieceId)}
          : m,
      );
      const updated = nextModels.find((m) => m.id === modelId);
      if (updated) {
        void setDoc(doc(db, 'models', modelId), toFirestoreModel(updated)).catch((err) => {
          handleFirestoreError(err, OperationType.UPDATE, `models/${modelId}`);
        });
      }
      return {...prev, models: nextModels};
    });
  }, []);

  const addModelRecipeNeed = useCallback(
    (modelId: string, need: Omit<ModelMaterialNeed, 'id'>) => {
      setState((prev) => {
        const nextModels = prev.models.map((m) => {
          if (m.id !== modelId) return m;
          const current = m.recipe ?? [];
          if (current.some((r) => r.materialId === need.materialId)) {
            return {
              ...m,
              recipe: current.map((r) =>
                r.materialId === need.materialId ? {...need, id: r.id} : r,
              ),
            };
          }
          return {
            ...m,
            recipe: [...current, {...need, id: `rec-${Date.now()}`}],
          };
        });
        const updated = nextModels.find((m) => m.id === modelId);
        if (updated) {
          void setDoc(doc(db, 'models', modelId), toFirestoreModel(updated)).catch((err) => {
            handleFirestoreError(err, OperationType.UPDATE, `models/${modelId}`);
          });
        }
        return {...prev, models: nextModels};
      });
    },
    [],
  );

  const updateModelRecipeNeed = useCallback(
    (modelId: string, needId: string, patch: Partial<ModelMaterialNeed>) => {
      setState((prev) => {
        const nextModels = prev.models.map((m) =>
          m.id === modelId
            ? {
                ...m,
                recipe: (m.recipe ?? []).map((r) =>
                  r.id === needId ? {...r, ...patch} : r,
                ),
              }
            : m,
        );
        const updated = nextModels.find((m) => m.id === modelId);
        if (updated) {
          void setDoc(doc(db, 'models', modelId), toFirestoreModel(updated)).catch((err) => {
            handleFirestoreError(err, OperationType.UPDATE, `models/${modelId}`);
          });
        }
        return {...prev, models: nextModels};
      });
    },
    [],
  );

  const removeModelRecipeNeed = useCallback((modelId: string, needId: string) => {
    setState((prev) => {
      const nextModels = prev.models.map((m) =>
        m.id === modelId
          ? {...m, recipe: (m.recipe ?? []).filter((r) => r.id !== needId)}
          : m,
      );
      const updated = nextModels.find((m) => m.id === modelId);
      if (updated) {
        void setDoc(doc(db, 'models', modelId), toFirestoreModel(updated)).catch((err) => {
          handleFirestoreError(err, OperationType.UPDATE, `models/${modelId}`);
        });
      }
      return {...prev, models: nextModels};
    });
  }, []);

  // Workers (Unlimited + Shared in Cloud)
  const addWorker = useCallback((worker: Omit<Worker, 'id' | 'archived' | 'archivedAt'>) => {
    const newWorker: Worker = {
      ...worker,
      id: `wrk-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      archived: false,
    };
    setState((prev) => ({
      ...prev,
      workers: [newWorker, ...prev.workers],
    }));
    void setDoc(doc(db, 'workers', newWorker.id), toFirestoreWorker(newWorker)).catch((err) => {
      handleFirestoreError(err, OperationType.CREATE, `workers/${newWorker.id}`);
    });
  }, []);

  const updateWorker = useCallback((id: string, patch: Partial<Worker>) => {
    setState((prev) => {
      const nextWorkers = prev.workers.map((w) => (w.id === id ? {...w, ...patch} : w));
      const updated = nextWorkers.find((w) => w.id === id);
      if (updated) {
        void setDoc(doc(db, 'workers', id), toFirestoreWorker(updated)).catch((err) => {
          handleFirestoreError(err, OperationType.UPDATE, `workers/${id}`);
        });
      }
      return {...prev, workers: nextWorkers};
    });
  }, []);

  const archiveWorker = useCallback((id: string) => {
    const nowLabel = new Date().toLocaleString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
    setState((prev) => {
      const nextWorkers = prev.workers.map((w) =>
        w.id === id ? {...w, archived: true, archivedAt: nowLabel} : w,
      );
      const updated = nextWorkers.find((w) => w.id === id);
      if (updated) {
        void setDoc(doc(db, 'workers', id), toFirestoreWorker(updated)).catch((err) => {
          handleFirestoreError(err, OperationType.UPDATE, `workers/${id}`);
        });
      }
      return {...prev, workers: nextWorkers};
    });
  }, []);

  const restoreWorker = useCallback((id: string) => {
    setState((prev) => {
      const nextWorkers = prev.workers.map((w) =>
        w.id === id ? {...w, archived: false, archivedAt: undefined} : w,
      );
      const updated = nextWorkers.find((w) => w.id === id);
      if (updated) {
        void setDoc(doc(db, 'workers', id), toFirestoreWorker(updated)).catch((err) => {
          handleFirestoreError(err, OperationType.UPDATE, `workers/${id}`);
        });
      }
      return {...prev, workers: nextWorkers};
    });
  }, []);

  const permanentDeleteWorker = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      workers: prev.workers.filter((w) => w.id !== id),
    }));
    void deleteDoc(doc(db, 'workers', id)).catch((err) => {
      handleFirestoreError(err, OperationType.DELETE, `workers/${id}`);
    });
  }, []);

  const setWorkerPointage = useCallback(
    (workerId: string, status: 'present' | 'absent', hours?: number) => {
      const today = new Date().toISOString().slice(0, 10);
      const key = `${today}__${workerId}`;
      setState((prev) => {
        const existing = prev.pointage[key];
        const nextHours =
          status === 'absent'
            ? 0
            : typeof hours === 'number'
              ? Math.max(0, Math.min(24, hours))
              : existing && existing.status === 'present' && existing.hours > 0
                ? existing.hours
                : 8;
        const rec: WorkerPointageRecord = {
          workerId,
          date: today,
          status,
          hours: nextHours,
        };
        void setDoc(doc(db, 'pointage', key), toFirestorePointage(rec)).catch((err) => {
          handleFirestoreError(err, OperationType.WRITE, `pointage/${key}`);
        });
        return {
          ...prev,
          pointage: {
            ...prev.pointage,
            [key]: rec,
          },
        };
      });
    },
    [],
  );

  // Compte Categories & Items
  const addCompteCategory = useCallback(
    (name: string) => {
      const cleaned = name.trim();
      if (!cleaned) return;
      setState((prev) => {
        const next = {
          ...prev,
          compteCategories: [...prev.compteCategories, {id: `cat-${Date.now()}`, name: cleaned}],
        };
        persistMeta(next);
        return next;
      });
    },
    [persistMeta],
  );

  const renameCompteCategory = useCallback(
    (id: string, name: string) => {
      const cleaned = name.trim();
      if (!cleaned) return;
      setState((prev) => {
        const next = {
          ...prev,
          compteCategories: prev.compteCategories.map((c) => (c.id === id ? {...c, name: cleaned} : c)),
        };
        persistMeta(next);
        return next;
      });
    },
    [persistMeta],
  );

  const deleteCompteCategory = useCallback(
    (id: string) => {
      setState((prev) => {
        const next = {
          ...prev,
          compteCategories: prev.compteCategories.filter((c) => c.id !== id),
          compteItems: prev.compteItems.filter((item) => item.categoryId !== id),
        };
        persistMeta(next);
        return next;
      });
    },
    [persistMeta],
  );

  const addCompteItem = useCallback(
    (item: Omit<CompteItem, 'id'>) => {
      setState((prev) => {
        const next = {
          ...prev,
          compteItems: [{...item, id: `ci-${Date.now()}`}, ...prev.compteItems],
        };
        persistMeta(next);
        return next;
      });
    },
    [persistMeta],
  );

  const updateCompteItem = useCallback(
    (id: string, patch: Partial<CompteItem>) => {
      setState((prev) => {
        const next = {
          ...prev,
          compteItems: prev.compteItems.map((i) => (i.id === id ? {...i, ...patch} : i)),
        };
        persistMeta(next);
        return next;
      });
    },
    [persistMeta],
  );

  const deleteCompteItem = useCallback(
    (id: string) => {
      setState((prev) => {
        const next = {
          ...prev,
          compteItems: prev.compteItems.filter((i) => i.id !== id),
        };
        persistMeta(next);
        return next;
      });
    },
    [persistMeta],
  );

  // Shared Notes across Director, Developer, Manager
  const addNote = useCallback((authorRole: ProfileRole, content: string) => {
    const cleaned = content.trim();
    if (!cleaned) return;
    const now = new Date();
    const timeLabel = now.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
    const dateLabel = now.toLocaleDateString('fr-FR', {day: '2-digit', month: '2-digit'});

    setState((prev) => {
      const authorName = prev.profiles[authorRole]?.name ?? 'Profil';
      const newNote: SharedNote = {
        id: `note-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        authorRole,
        authorName,
        content: cleaned,
        createdAtMs: Date.now(),
        createdAtLabel: `${timeLabel} · ${dateLabel}`,
        readBy: [authorRole],
      };
      void setDoc(doc(db, 'notes', newNote.id), toFirestoreNote(newNote)).catch((err) => {
        handleFirestoreError(err, OperationType.CREATE, `notes/${newNote.id}`);
      });
      return {
        ...prev,
        notes: [newNote, ...prev.notes],
      };
    });
  }, []);

  const markNoteRead = useCallback((noteId: string, role: ProfileRole) => {
    setState((prev) => {
      const nextNotes = prev.notes.map((n) =>
        n.id === noteId && !n.readBy.includes(role)
          ? {...n, readBy: [...n.readBy, role]}
          : n,
      );
      const updated = nextNotes.find((n) => n.id === noteId);
      if (updated) {
        void setDoc(doc(db, 'notes', noteId), toFirestoreNote(updated)).catch((err) => {
          handleFirestoreError(err, OperationType.UPDATE, `notes/${noteId}`);
        });
      }
      return {...prev, notes: nextNotes};
    });
  }, []);

  const markAllNotesRead = useCallback((role: ProfileRole) => {
    setState((prev) => {
      const changed: SharedNote[] = [];
      const nextNotes = prev.notes.map((n) => {
        if (n.readBy.includes(role)) return n;
        const updated = {...n, readBy: [...n.readBy, role]};
        changed.push(updated);
        return updated;
      });
      changed.forEach((n) => {
        void setDoc(doc(db, 'notes', n.id), toFirestoreNote(n)).catch((err) => {
          handleFirestoreError(err, OperationType.UPDATE, `notes/${n.id}`);
        });
      });
      return {...prev, notes: nextNotes};
    });
  }, []);

  const deleteNote = useCallback((noteId: string) => {
    setState((prev) => ({
      ...prev,
      notes: prev.notes.filter((n) => n.id !== noteId),
    }));
    void deleteDoc(doc(db, 'notes', noteId)).catch((err) => {
      handleFirestoreError(err, OperationType.DELETE, `notes/${noteId}`);
    });
  }, []);

  // Dossier & Stock Deduction
  const addDossierItem = useCallback(
    (item: Omit<DossierItem, 'id' | 'createdAt'>) => {
      const now = new Date();
      const timeStr = now.toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
      });
      setState((prev) => {
        const next = {
          ...prev,
          dossierItems: [
            {...item, id: `dos-${Date.now()}`, createdAt: timeStr},
            ...prev.dossierItems,
          ],
        };
        persistMeta(next);
        return next;
      });
    },
    [persistMeta],
  );

  const deleteDossierItem = useCallback(
    (id: string) => {
      setState((prev) => {
        const next = {
          ...prev,
          dossierItems: prev.dossierItems.filter((d) => d.id !== id),
        };
        persistMeta(next);
        return next;
      });
    },
    [persistMeta],
  );

  const deductStockBatch = useCallback(
    (deductions: Record<string, number>, foursBuiltCount: number) => {
      setState((prev) => {
        const changedMats: StockMaterial[] = [];
        const nextStock = prev.stock.map((mat) => {
          const amount = deductions[mat.id] ?? 0;
          if (!amount) return mat;
          const updated = {
            ...mat,
            quantity: Math.max(0, Number((mat.quantity - amount).toFixed(1))),
          };
          changedMats.push(updated);
          return updated;
        });
        const next: FactoryStoreState = {
          ...prev,
          totalFoursBuilt: prev.totalFoursBuilt + Math.max(0, foursBuiltCount),
          stock: nextStock,
        };
        persistMeta(next);
        changedMats.forEach((m) => {
          void setDoc(doc(db, 'stock', m.id), toFirestoreStock(m)).catch((err) => {
            handleFirestoreError(err, OperationType.UPDATE, `stock/${m.id}`);
          });
        });
        return next;
      });
    },
    [persistMeta],
  );

  const resetFactoryData = useCallback(() => {
    setState(INITIAL_FACTORY_STATE);
    persistMeta(INITIAL_FACTORY_STATE);
  }, [persistMeta]);

  return {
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
    addCompteCategory,
    renameCompteCategory,
    deleteCompteCategory,
    addCompteItem,
    updateCompteItem,
    deleteCompteItem,
    addNote,
    markNoteRead,
    markAllNotesRead,
    deleteNote,
    addDossierItem,
    deleteDossierItem,
    deductStockBatch,
    resetFactoryData,
  };
}
