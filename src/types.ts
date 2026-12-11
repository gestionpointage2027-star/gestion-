export type ProfileRole = 'director' | 'manager' | 'developer';

export interface ProfileConfig {
  id: ProfileRole;
  name: string;
  subtitleAr: string;
  photo: string;
  code: string;
}

export interface StockMaterial {
  id: string;
  name: string;
  photo: string;
  line1: string;
  line2: string;
  line3: string;
  quantity: number;
  unitPrice: number;
  barLengthCm: number;
  lowThreshold: number;
}

export interface OvenPiece {
  id: string;
  name: string;
  materialId: string;
  quantity: number;
  sizeCm: number;
  sizeLabel: string;
  cuttingMethod?: string;
}

export interface ModelCategory {
  id: string;
  name: string;
}

export interface ModelMaterialNeed {
  id: string;
  materialId: string;
  qtyPerBatch: number;
  batchFours: number;
  autoFromCuts?: boolean;
}

export interface OvenModel {
  id: string;
  categoryId: string;
  name: string;
  description: string;
  photo: string;
  unitPrice?: number;
  skipStockPrice?: boolean;
  dimensions: {
    width: number;
    depth: number;
    height: number;
  };
  pieces: OvenPiece[];
  recipe?: ModelMaterialNeed[];
  assemblyOrder: string[];
}

export interface DossierItem {
  id: string;
  type: 'photo' | 'hisab';
  title: string;
  photo?: string;
  hisabText?: string;
  createdAt: string;
}

export type MachineKind = 'welder' | 'cutter' | 'painter' | 'bender' | 'press';
export type WorkerCharacterStyle = 'face' | 'helmet' | 'cap';

export interface WorkerDocument {
  id: string;
  title: string;
  image?: string;
  note?: string;
}

export interface Worker {
  id: string;
  name: string;
  photo: string;
  country?: string;
  characterStyle?: WorkerCharacterStyle;
  job?: string;
  salary?: number;
  machineName: string;
  machineKind: MachineKind;
  personalInfo: {
    phone: string;
    cin: string;
    address: string;
    hireDate: string;
    notes: string;
  };
  residencyExpiry: string; // YYYY-MM-DD
  documents: WorkerDocument[];
  archived: boolean;
  archivedAt?: string;
}

export interface CompteCategory {
  id: string;
  name: string;
}

export interface CompteItem {
  id: string;
  categoryId: string;
  title: string;
  measurements: string;
  notes?: string;
  photos: string[];
}

export interface SharedNote {
  id: string;
  authorRole: ProfileRole;
  authorName: string;
  content: string;
  createdAtMs: number;
  createdAtLabel: string;
  readBy: ProfileRole[];
}

export interface WorkerPointageRecord {
  workerId: string;
  date: string;
  status: 'present' | 'absent';
  hours: number;
}

export type SectionId = 'home' | 'stock' | 'models' | 'hisab' | 'workers' | 'compte';

export interface FactoryStoreState {
  appName: string;
  profiles: Record<ProfileRole, ProfileConfig>;
  accountsStopped: boolean;
  secretVaultName: string;
  stock: StockMaterial[];
  modelCategories: ModelCategory[];
  models: OvenModel[];
  workers: Worker[];
  pointage: Record<string, WorkerPointageRecord>;
  compteCategories: CompteCategory[];
  compteItems: CompteItem[];
  notes: SharedNote[];
  dossierItems: DossierItem[];
  totalFoursBuilt: number;
}
