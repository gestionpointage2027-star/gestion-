import type { AppData, AttendanceCode, Worker } from '../types';
import { getRealTodayISO, getRealTomorrowISO, MAX_DATE_ISO, getMonthDays } from './date';

const STORAGE_KEY = 'one_four_el_massira_v1';

export function createInitialData(): AppData {
  const realToday = getRealTodayISO();
  const tomorrow = getRealTomorrowISO();
  const startDate = tomorrow <= MAX_DATE_ISO ? tomorrow : MAX_DATE_ISO;
  return {
    settings: {
      theme: 'light',
      muted: false,
      profilePhoto: '',
      activeDate: startDate,
      autoDateSync: true,
      lastRealDate: realToday,
      company: {
        name: 'FOUR EL-MASSIRA',
        address: '',
        phone: '',
        email: '',
      },
      nextInvoiceNumber: 1,
    },
    stock: [],
    workers: [],
    archivedWorkers: [],
    models: [],
    cart: [],
    clients: [],
    invoices: [],
  };
}

export function loadAppData(): AppData {
  const fallback = createInitialData();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<AppData>;
    const merged: AppData = {
      settings: {
        ...fallback.settings,
        ...(parsed.settings ?? {}),
        company: {
          ...fallback.settings.company,
          ...(parsed.settings?.company ?? {}),
        },
      },
      stock: Array.isArray(parsed.stock) ? parsed.stock : [],
      workers: Array.isArray(parsed.workers) ? parsed.workers : [],
      archivedWorkers: Array.isArray(parsed.archivedWorkers) ? parsed.archivedWorkers : [],
      models: Array.isArray(parsed.models) ? parsed.models : [],
      cart: Array.isArray(parsed.cart) ? parsed.cart : [],
      clients: Array.isArray(parsed.clients) ? parsed.clients : [],
      invoices: Array.isArray(parsed.invoices) ? parsed.invoices : [],
    };

    // Automatic day rollover like a phone clock (when autoDateSync is enabled)
    const realToday = getRealTodayISO();
    if (merged.settings.autoDateSync && merged.settings.lastRealDate !== realToday) {
      const tomorrow = getRealTomorrowISO();
      merged.settings.activeDate = tomorrow <= MAX_DATE_ISO ? tomorrow : MAX_DATE_ISO;
      merged.settings.lastRealDate = realToday;
    }

    return merged;
  } catch {
    return fallback;
  }
}

export function saveAppData(data: AppData): { ok: boolean; error?: string } {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    return { ok: true };
  } catch {
    return {
      ok: false,
      error: 'Mémoire pleine sur cet appareil. Exportez une sauvegarde et réduisez le nombre de photos.',
    };
  }
}

export function compressImageFile(file: File, maxDim = 420, quality = 0.7): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Impossible de lire la photo.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Format d’image non supporté.'));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width >= height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function parseWorkerDailySalary(worker: Worker): number {
  const byLabel = worker.infos.find((i) =>
    /salaire|salair|paie|tarif|journ|day|wage|dh/i.test(i.label)
  );
  const candidate = byLabel ?? worker.infos.find((i) => /dh|\d/i.test(i.value));
  if (!candidate) return 0;
  const cleaned = candidate.value.replace(',', '.').match(/\d+(\.\d+)?/);
  return cleaned ? Number(cleaned[0]) : 0;
}

export function attendanceToHours(code: AttendanceCode | undefined): number {
  switch (code) {
    case '4': return 4;
    case '8': return 8;
    case '8.4': return 8.4;
    case '16': return 16;
    default: return 0;
  }
}

export function getWorkerMonthSummary(worker: Worker, year: number, monthIndex: number) {
  const days = getMonthDays(year, monthIndex);
  let presentDays = 0;
  let absentDays = 0;
  let totalHours = 0;

  for (const d of days) {
    const code = worker.attendance[d.iso];
    if (code === '0') {
      absentDays += 1;
    } else if (code) {
      presentDays += 1;
      totalHours += attendanceToHours(code);
    }
  }

  const dailyRate = parseWorkerDailySalary(worker);
  const equivalentDays = Math.round((totalHours / 8) * 100) / 100;
  const earnedSalary = Math.round(equivalentDays * dailyRate * 100) / 100;
  const monthPrefix = `${year}-${String(monthIndex + 1).padStart(2, '0')}`;
  const paidThisMonth = worker.payments
    .filter((p) => p.date.startsWith(monthPrefix))
    .reduce((sum, p) => sum + p.amount, 0);
  const totalDeducted = worker.avance + paidThisMonth;
  const balance = Math.round((earnedSalary - totalDeducted) * 100) / 100;

  return {
    days,
    presentDays,
    absentDays,
    totalHours: Math.round(totalHours * 100) / 100,
    equivalentDays,
    dailyRate,
    earnedSalary,
    paidThisMonth,
    balance,
  };
}

export function validateBackupPayload(raw: string): { data?: AppData; error?: string } {
  try {
    const parsed = JSON.parse(raw) as Partial<AppData>;
    if (!parsed || typeof parsed !== 'object' || !parsed.settings) {
      return { error: 'Fichier de sauvegarde invalide.' };
    }
    const base = createInitialData();
    return {
      data: {
        settings: {
          ...base.settings,
          ...parsed.settings,
          company: {
            ...base.settings.company,
            ...(parsed.settings.company ?? {}),
          },
        },
        stock: Array.isArray(parsed.stock) ? parsed.stock : [],
        workers: Array.isArray(parsed.workers) ? parsed.workers : [],
        archivedWorkers: Array.isArray(parsed.archivedWorkers) ? parsed.archivedWorkers : [],
        models: Array.isArray(parsed.models) ? parsed.models : [],
        cart: Array.isArray(parsed.cart) ? parsed.cart : [],
        clients: Array.isArray(parsed.clients) ? parsed.clients : [],
        invoices: Array.isArray(parsed.invoices) ? parsed.invoices : [],
      },
    };
  } catch {
    return { error: 'Impossible de lire ce fichier JSON.' };
  }
}
