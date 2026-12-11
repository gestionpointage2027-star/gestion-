export function getDaysUntilResidencyExpiry(expiryDateStr: string): number | null {
  if (!expiryDateStr) return null;
  const parsed = new Date(`${expiryDateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diffMs = parsed.getTime() - today.getTime();
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
}

export function isResidencyExpiringSoon(expiryDateStr: string, thresholdDays = 30): boolean {
  const days = getDaysUntilResidencyExpiry(expiryDateStr);
  if (days === null) return false;
  return days <= thresholdDays;
}

export function formatOffsetDateISO(offsetDays: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
