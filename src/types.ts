export type AppRoute =
  | 'home'
  | 'modeles'
  | 'commandes'
  | 'stock'
  | 'ouvriers'
  | 'pointage'
  | 'clients'
  | 'stats'
  | 'archive';

export type AttendanceCode = '' | '0' | '4' | '8' | '8.4' | '16';

export type PaymentMode = 'Espèce' | 'Chèque' | 'Virement';

export interface InfoField {
  id: string;
  label: string;
  value: string;
}

export interface StockItem {
  id: string;
  name: string;
  entree: number;
  sortie: number;
  unit: string;
  photo: string; // compressed data URL or ''
  createdAt: string; // ISO date
  updatedAt: string; // ISO date
}

export interface WorkerPayment {
  id: string;
  date: string; // YYYY-MM-DD
  amount: number;
  note: string;
}

export interface Worker {
  id: string;
  name: string;
  photo?: string; // compressed circular photo data URL
  infos: InfoField[];
  attendance: Record<string, AttendanceCode>; // keyed by YYYY-MM-DD
  avance: number; // manual avance / already given
  payments: WorkerPayment[];
  createdAt: string;
  archivedAt?: string;
}

export interface ModelItem {
  id: string;
  name: string;
  price: number | null; // null = Prix à saisir
  photo: string; // compressed data URL or ''
  createdAt: string;
}

export interface CartItem {
  id: string;
  modelId: string;
  name: string;
  photo: string;
  unitPrice: number | null; // editable if null or changed at checkout
  qty: number;
}

export interface ClientPayment {
  id: string;
  date: string; // YYYY-MM-DD
  amount: number;
  mode: PaymentMode;
  note: string;
}

export interface Client {
  id: string;
  name: string;
  phone: string;
  infos: InfoField[];
  avance: number; // prepaid balance held by shop
  credit: number; // remaining debt owed by client
  payments: ClientPayment[];
  createdAt: string;
}

export interface InvoiceLine {
  modelId: string;
  designation: string;
  qty: number;
  unitPrice: number;
  total: number;
}

export interface Invoice {
  id: string;
  number: number; // sequential: 1, 2, 3...
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  clientId: string;
  clientName: string;
  clientPhone: string;
  lines: InvoiceLine[];
  totalAmount: number;
  oldDebtBefore: number;
  avanceUsed: number;
  paidAmount: number;
  paymentMode: PaymentMode;
  remainingToPay: number; // RESTE À PAYER for this facture
}

export interface CompanyInfo {
  name: string;
  address: string;
  phone: string;
  email: string;
}

export interface AppSettings {
  theme: 'light' | 'dark';
  muted: boolean;
  profilePhoto: string;
  activeDate: string; // YYYY-MM-DD (controlled date, max 2027-12-31)
  autoDateSync: boolean; // updates automatically with device date
  lastRealDate: string; // tracks day rollover
  company: CompanyInfo;
  nextInvoiceNumber: number;
}

export interface AppData {
  settings: AppSettings;
  stock: StockItem[];
  workers: Worker[];
  archivedWorkers: Worker[];
  models: ModelItem[];
  cart: CartItem[];
  clients: Client[];
  invoices: Invoice[];
}
