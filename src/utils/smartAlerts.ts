import {ProfileRole, SharedNote, StockMaterial, Worker} from '../types';
import {getDaysUntilResidencyExpiry} from './residency';

export interface SmartNotificationItem {
  id: string;
  kind: 'stock' | 'worker' | 'note';
  targetId: string;
  title: string;
  message: string;
}

export function getWorkerProblems(worker: Worker): string[] {
  if (worker.archived) return [];
  const problems: string[] = [];

  const daysLeft = getDaysUntilResidencyExpiry(worker.residencyExpiry);
  if (daysLeft !== null && daysLeft <= 30) {
    if (daysLeft < 0) {
      problems.push(`Ouvrier: ${worker.name} - résidence expirée (${Math.abs(daysLeft)} j)`);
    } else if (daysLeft === 0) {
      problems.push(`Ouvrier: ${worker.name} - résidence expire aujourd'hui`);
    } else {
      problems.push(`Ouvrier: ${worker.name} - résidence expire dans ${daysLeft} jours`);
    }
  }

  if (worker.documents.length === 0) {
    problems.push(`Ouvrier: ${worker.name} - document manquant`);
  }

  if (!worker.personalInfo.cin?.trim()) {
    problems.push(`Ouvrier: ${worker.name} - CIN manquant`);
  }

  return problems;
}

export function isStockMaterialProblem(mat: StockMaterial): boolean {
  return mat.quantity <= mat.lowThreshold;
}

export function buildSmartNotifications({
  activeRole,
  stock,
  workers,
  notes,
}: {
  activeRole: ProfileRole;
  stock: StockMaterial[];
  workers: Worker[];
  notes: SharedNote[];
}): SmartNotificationItem[] {
  const items: SmartNotificationItem[] = [];

  stock.forEach((mat) => {
    if (mat.quantity <= 0) {
      items.push({
        id: `stock-${mat.id}`,
        kind: 'stock',
        targetId: mat.id,
        title: mat.name,
        message: `Stock: ${mat.name} - fini (0)`,
      });
    } else if (mat.quantity <= mat.lowThreshold) {
      items.push({
        id: `stock-${mat.id}`,
        kind: 'stock',
        targetId: mat.id,
        title: mat.name,
        message: `Stock: ${mat.name} - il reste ${mat.quantity} - bientôt fini`,
      });
    }
  });

  workers
    .filter((w) => !w.archived)
    .forEach((worker) => {
      const problems = getWorkerProblems(worker);
      problems.forEach((msg, idx) => {
        items.push({
          id: `worker-${worker.id}-${idx}`,
          kind: 'worker',
          targetId: worker.id,
          title: worker.name,
          message: msg,
        });
      });
    });

  notes
    .filter((n) => !n.readBy.includes(activeRole))
    .forEach((note) => {
      items.push({
        id: `note-${note.id}`,
        kind: 'note',
        targetId: note.id,
        title: note.authorName,
        message: note.content,
      });
    });

  return items;
}
