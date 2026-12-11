export interface WorkerCountryOption {
  code: string;
  labelAr: string;
  labelFr: string;
  emoji: string;
}

export const WORKER_COUNTRIES: WorkerCountryOption[] = [
  {code: 'MA', labelAr: 'المغرب', labelFr: 'Maroc', emoji: '🇲🇦'},
  {code: 'DZ', labelAr: 'الجزائر', labelFr: 'Algérie', emoji: '🇩🇿'},
  {code: 'TN', labelAr: 'تونس', labelFr: 'Tunisie', emoji: '🇹🇳'},
  {code: 'EG', labelAr: 'مصر', labelFr: 'Égypte', emoji: '🇪🇬'},
  {code: 'SN', labelAr: 'السنغال', labelFr: 'Sénégal', emoji: '🇸🇳'},
  {code: 'FR', labelAr: 'فرنسا', labelFr: 'France', emoji: '🇫🇷'},
  {code: 'OTHER', labelAr: 'أخرى', labelFr: 'Autre', emoji: '🌍'},
];

export function resolveCountryOption(code?: string): WorkerCountryOption {
  const normalized = (code ?? 'MA').trim().toUpperCase();
  return (
    WORKER_COUNTRIES.find(
      (c) =>
        c.code === normalized ||
        c.labelFr.toLowerCase() === (code ?? '').trim().toLowerCase() ||
        c.labelAr === (code ?? '').trim(),
    ) ?? WORKER_COUNTRIES[0]
  );
}
