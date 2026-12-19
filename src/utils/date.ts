export const MAX_DATE_ISO = '2027-12-31';

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

export function dateToISO(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function getRealTodayISO(): string {
  return dateToISO(new Date());
}

export function getRealTomorrowISO(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return dateToISO(d);
}

export function getCurrentTimeHHMM(): string {
  const d = new Date();
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function isValidDateISO(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  if (m < 1 || m > 12 || d < 1 || d > 31) return false;
  const dt = new Date(y, m - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
}

export function validateAppDate(value: string): string | null {
  if (!isValidDateISO(value)) {
    return 'Erreur : date invalide (format AAAA-MM-JJ requis).';
  }
  if (value > MAX_DATE_ISO) {
    return 'Erreur : la date ne peut pas dépasser le 31/12/2027.';
  }
  return null;
}

export function validateSerialNumber(value: number, existingNumbers: number[], ignore?: number): string | null {
  if (!Number.isInteger(value) || value < 1) {
    return 'Erreur : le numéro de série doit être un entier supérieur ou égal à 1.';
  }
  if (existingNumbers.some((n) => n === value && n !== ignore)) {
    return `Erreur : le N° ${value} existe déjà.`;
  }
  return null;
}

export function addDaysISO(iso: string, delta: number): string {
  if (!isValidDateISO(iso)) return getRealTodayISO();
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + delta);
  return dateToISO(dt);
}

export function formatDateFR(iso: string): string {
  if (!isValidDateISO(iso)) return iso;
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

const MONTHS_FR = [
  'Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin',
  'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre',
];

const DAYS_SHORT_FR = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];

export function formatMonthYearFR(year: number, monthIndex: number): string {
  return `${MONTHS_FR[monthIndex] ?? ''} ${year}`;
}

export function getMonthDays(year: number, monthIndex: number): Array<{ iso: string; day: number; weekday: string }> {
  const days: Array<{ iso: string; day: number; weekday: string }> = [];
  const total = new Date(year, monthIndex + 1, 0).getDate();
  for (let d = 1; d <= total; d++) {
    const dt = new Date(year, monthIndex, d);
    days.push({
      iso: `${year}-${pad(monthIndex + 1)}-${pad(d)}`,
      day: d,
      weekday: DAYS_SHORT_FR[dt.getDay()],
    });
  }
  return days;
}

export function formatMoneyDH(amount: number): string {
  const num = Number.isFinite(amount) ? amount : 0;
  const rounded = Math.round(num * 100) / 100;
  return `${rounded.toLocaleString('fr-FR', { minimumFractionDigits: rounded % 1 === 0 ? 0 : 2, maximumFractionDigits: 2 })} DH`;
}

export function makeId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}
