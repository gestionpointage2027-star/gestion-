import JSZip from 'jszip';
import type { AppData, Client, CompanyInfo, Invoice, StockItem, Worker } from '../types';
import { formatDateFR, formatMoneyDH, formatMonthYearFR } from './date';
import { getWorkerMonthSummary } from './storage';

function esc(value: string | number): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function wrapHtmlDoc(title: string, bodyHtml: string): string {
  return `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${esc(title)}</title>
<style>
  body { font-family: "Segoe UI", Arial, sans-serif; color: #111; background: #fff; margin: 0; padding: 24px; line-height: 1.45; }
  .sheet { max-width: 820px; margin: 0 auto; }
  h1, h2, h3 { margin: 0 0 8px 0; letter-spacing: 0.02em; }
  .row { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; flex-wrap: wrap; }
  .muted { color: #555; font-size: 13px; }
  table { width: 100%; border-collapse: collapse; margin-top: 16px; font-size: 14px; }
  th, td { border: 1px solid #222; padding: 8px 10px; text-align: left; }
  th { background: #f3f4f6; font-weight: 700; }
  .num { text-align: right; font-variant-numeric: tabular-nums; }
  .red { color: #b91c1c; font-weight: 700; }
  .yellow { background: #fef9c3; }
  .green { color: #15803d; font-weight: 700; }
  .box { border: 1.5px solid #111; padding: 12px; margin-top: 18px; }
  .sig-grid { display: grid; grid-template-columns: 1fr 1fr; border: 1.5px solid #111; margin-top: 28px; }
  .sig-cell { padding: 12px 14px; min-height: 110px; }
  .sig-cell + .sig-cell { border-left: 1.5px solid #111; }
  .summary { margin-top: 16px; margin-left: auto; max-width: 340px; border: 1.5px solid #111; padding: 10px 14px; }
  .summary-row { display: flex; justify-content: space-between; padding: 4px 0; }
  .summary-total { border-top: 1.5px solid #111; margin-top: 6px; padding-top: 8px; font-size: 16px; font-weight: 700; }
  @media print { body { padding: 0; } }
</style>
</head>
<body><div class="sheet">${bodyHtml}</div></body>
</html>`;
}

export function triggerDownloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, 250);
}

export function downloadTextFile(content: string, filename: string, mime = 'text/html;charset=utf-8') {
  triggerDownloadBlob(new Blob([content], { type: mime }), filename);
}

export function buildInvoiceHtml(invoice: Invoice, company: CompanyInfo): string {
  const rows = invoice.lines
    .map(
      (line) => `
      <tr>
        <td>${esc(line.designation)}</td>
        <td class="num">${esc(line.qty)}</td>
        <td class="num">${esc(formatMoneyDH(line.unitPrice))}</td>
        <td class="num"><strong>${esc(formatMoneyDH(line.total))}</strong></td>
      </tr>`
    )
    .join('');

  return wrapHtmlDoc(
    `FACTURE N° ${invoice.number} — ${company.name}`,
    `
    <div class="row" style="border-bottom:2px solid #111;padding-bottom:14px;">
      <div>
        <h1 style="font-size:26px;">${esc(company.name || 'FOUR EL-MASSIRA')}</h1>
        ${company.address ? `<div class="muted">${esc(company.address)}</div>` : ''}
        ${company.phone ? `<div class="muted">Tél : ${esc(company.phone)}</div>` : ''}
        ${company.email ? `<div class="muted">Email : ${esc(company.email)}</div>` : ''}
      </div>
      <div style="text-align:right;">
        <h2 style="font-size:22px;">FACTURE N° ${esc(invoice.number)}</h2>
        <div class="muted">Date : <strong>${esc(formatDateFR(invoice.date))}</strong></div>
        <div class="muted">Heure : <strong>${esc(invoice.time)}</strong></div>
        <div class="muted">Paiement : <strong>${esc(invoice.paymentMode)}</strong></div>
      </div>
    </div>

    <div class="box">
      <div class="muted" style="font-weight:700;">FACTURÉ À :</div>
      <div style="font-size:18px;font-weight:700;margin-top:4px;">${esc(invoice.clientName)}</div>
      ${invoice.clientPhone ? `<div class="muted">Tél : ${esc(invoice.clientPhone)}</div>` : ''}
    </div>

    <table>
      <thead>
        <tr>
          <th>Désignation</th>
          <th class="num" style="width:80px;">Qté</th>
          <th class="num" style="width:140px;">Prix Unit.</th>
          <th class="num" style="width:150px;">Total</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>

    <div class="summary">
      <div class="summary-row"><span>Montant de la facture</span><strong>${esc(formatMoneyDH(invoice.totalAmount))}</strong></div>
      ${invoice.avanceUsed > 0 ? `<div class="summary-row"><span>Avance déduite</span><span>- ${esc(formatMoneyDH(invoice.avanceUsed))}</span></div>` : ''}
      <div class="summary-row"><span>Montant payé</span><span>${esc(formatMoneyDH(invoice.paidAmount))}</span></div>
      <div class="summary-row summary-total ${invoice.remainingToPay > 0 ? 'red' : 'green'}">
        <span>RESTE À PAYER</span>
        <span>${esc(formatMoneyDH(invoice.remainingToPay))}</span>
      </div>
    </div>

    <div class="sig-grid">
      <div class="sig-cell"><strong>Signature de l'entreprise</strong></div>
      <div class="sig-cell"><strong>Signature du client</strong></div>
    </div>
    `
  );
}

export function buildStockHtml(items: StockItem[], dateISO: string, companyName: string): string {
  const rows = items
    .map((item) => {
      const reste = item.entree - item.sortie;
      return `
      <tr class="${reste <= 0 ? 'yellow' : ''}">
        <td><strong>${esc(item.name)}</strong>${reste <= 0 ? ' <span class="red">(Épuisé)</span>' : ''}</td>
        <td class="num">${esc(item.entree)} ${esc(item.unit)}</td>
        <td class="num">${esc(item.sortie)} ${esc(item.unit)}</td>
        <td class="num"><strong>${esc(reste)} ${esc(item.unit)}</strong></td>
      </tr>`;
    })
    .join('');

  return wrapHtmlDoc(
    `STOCK — ${formatDateFR(dateISO)}`,
    `
    <div class="row" style="border-bottom:2px solid #111;padding-bottom:12px;">
      <div>
        <h1>${esc(companyName)}</h1>
        <h2>FICHE DE STOCK — Matières premières</h2>
      </div>
      <div style="text-align:right;" class="muted">Date : <strong>${esc(formatDateFR(dateISO))}</strong></div>
    </div>
    <table>
      <thead>
        <tr>
          <th>Matériau</th>
          <th class="num">Entrée</th>
          <th class="num">Sortie</th>
          <th class="num">Reste</th>
        </tr>
      </thead>
      <tbody>${rows || '<tr><td colspan="4" class="muted">Aucun matériau enregistré.</td></tr>'}</tbody>
    </table>
    `
  );
}

export function buildWorkerHtml(
  worker: Worker,
  year: number,
  monthIndex: number,
  dateISO: string,
  companyName: string
): string {
  const summary = getWorkerMonthSummary(worker, year, monthIndex);
  const infosHtml = worker.infos
    .map((info) => `<tr><td><strong>${esc(info.label)}</strong></td><td>${esc(info.value)}</td></tr>`)
    .join('');
  const dayRows = summary.days
    .filter((d) => worker.attendance[d.iso])
    .map((d) => {
      const code = worker.attendance[d.iso];
      const label = code === '0' ? '0 Ghayeb (Absent)' : code === '8.4' ? '8,4h' : `${code}h`;
      return `<tr><td>${esc(formatDateFR(d.iso))} (${esc(d.weekday)})</td><td class="${code === '0' ? 'red' : 'green'}">${esc(label)}</td></tr>`;
    })
    .join('');

  return wrapHtmlDoc(
    `FICHE OUVRIER — ${worker.name}`,
    `
    <div class="row" style="border-bottom:2px solid #111;padding-bottom:12px;">
      <div>
        <h1>${esc(companyName)}</h1>
        <h2>FICHE OUVRIER — ${esc(worker.name)}</h2>
        <div class="muted">Période : ${esc(formatMonthYearFR(year, monthIndex))}</div>
      </div>
      <div style="text-align:right;" class="muted">
        <div>Date : <strong>${esc(formatDateFR(dateISO))}</strong></div>
        ${worker.archivedAt ? `<div class="red">Archivé le ${esc(formatDateFR(worker.archivedAt))}</div>` : ''}
      </div>
    </div>

    ${infosHtml ? `<table><thead><tr><th>Information</th><th>Valeur</th></tr></thead><tbody>${infosHtml}</tbody></table>` : ''}

    <div class="summary" style="max-width:100%;margin-left:0;">
      <div class="summary-row"><span>TOTAL JOURS (présent)</span><strong>${esc(summary.presentDays)} jours</strong></div>
      <div class="summary-row"><span>Absences (Ghayeb)</span><strong class="red">${esc(summary.absentDays)} jours</strong></div>
      <div class="summary-row"><span>TOTAL HEURES</span><strong>${esc(summary.totalHours)} h (${esc(summary.equivalentDays)} j)</strong></div>
      <div class="summary-row"><span>Salaire journalier (infos)</span><strong>${esc(formatMoneyDH(summary.dailyRate))}</strong></div>
      <div class="summary-row"><span>Salaire calculé</span><strong>${esc(formatMoneyDH(summary.earnedSalary))}</strong></div>
      <div class="summary-row"><span>Avance</span><span>- ${esc(formatMoneyDH(worker.avance))}</span></div>
      <div class="summary-row"><span>Déjà payé ce mois</span><span>- ${esc(formatMoneyDH(summary.paidThisMonth))}</span></div>
      <div class="summary-row summary-total ${summary.balance < 0 ? 'red' : 'green'}">
        <span>${summary.balance < 0 ? 'TROP PERÇU (avance en plus)' : 'RESTE À PAYER'}</span>
        <span>${esc(formatMoneyDH(Math.abs(summary.balance)))}</span>
      </div>
    </div>

    <h3 style="margin-top:20px;">Pointage — ${esc(formatMonthYearFR(year, monthIndex))}</h3>
    <table>
      <thead><tr><th>Date</th><th>Présence / Heures</th></tr></thead>
      <tbody>${dayRows || '<tr><td colspan="2" class="muted">Aucun pointage ce mois.</td></tr>'}</tbody>
    </table>

    <div class="sig-grid">
      <div class="sig-cell"><strong>Signature de l'entreprise</strong></div>
      <div class="sig-cell"><strong>Signature de l'ouvrier</strong></div>
    </div>
    `
  );
}

export function buildClientHtml(client: Client, invoices: Invoice[], dateISO: string, companyName: string): string {
  const infosHtml = client.infos
    .map((info) => `<tr><td><strong>${esc(info.label)}</strong></td><td>${esc(info.value)}</td></tr>`)
    .join('');
  const clientInvoices = invoices.filter((inv) => inv.clientId === client.id);
  const invRows = clientInvoices
    .map(
      (inv) => `
      <tr>
        <td>N° ${esc(inv.number)}</td>
        <td>${esc(formatDateFR(inv.date))}</td>
        <td class="num">${esc(formatMoneyDH(inv.totalAmount))}</td>
        <td class="num">${esc(formatMoneyDH(inv.paidAmount))}</td>
        <td class="num ${inv.remainingToPay > 0 ? 'red' : ''}">${esc(formatMoneyDH(inv.remainingToPay))}</td>
      </tr>`
    )
    .join('');

  return wrapHtmlDoc(
    `FICHE CLIENT — ${client.name}`,
    `
    <div class="row" style="border-bottom:2px solid #111;padding-bottom:12px;">
      <div>
        <h1>${esc(companyName)}</h1>
        <h2>FICHE CLIENT — ${esc(client.name)}</h2>
        ${client.phone ? `<div class="muted">Tél : ${esc(client.phone)}</div>` : ''}
      </div>
      <div style="text-align:right;" class="muted">Date : <strong>${esc(formatDateFR(dateISO))}</strong></div>
    </div>

    ${infosHtml ? `<table><thead><tr><th>Information</th><th>Valeur</th></tr></thead><tbody>${infosHtml}</tbody></table>` : ''}

    <div class="summary" style="max-width:100%;margin-left:0;">
      <div class="summary-row"><span>Avance disponible</span><strong class="green">${esc(formatMoneyDH(client.avance))}</strong></div>
      <div class="summary-row summary-total ${client.credit > 0 ? 'red' : 'green'}">
        <span>CRÉDIT RESTANT</span>
        <span>${esc(formatMoneyDH(client.credit))}</span>
      </div>
    </div>

    <h3 style="margin-top:20px;">Factures du client</h3>
    <table>
      <thead><tr><th>Facture</th><th>Date</th><th class="num">Total</th><th class="num">Payé</th><th class="num">Reste</th></tr></thead>
      <tbody>${invRows || '<tr><td colspan="5" class="muted">Aucune facture enregistrée.</td></tr>'}</tbody>
    </table>
    `
  );
}

export function buildStatsHtml(
  title: string,
  dateISO: string,
  companyName: string,
  metrics: Array<{ label: string; value: string }>,
  modelRanking: Array<{ name: string; qty: number; revenue: number }>
): string {
  const metricRows = metrics
    .map((m) => `<div class="summary-row"><span>${esc(m.label)}</span><strong>${esc(m.value)}</strong></div>`)
    .join('');
  const rankRows = modelRanking
    .map(
      (item, idx) => `
      <tr>
        <td>#${idx + 1}</td>
        <td><strong>${esc(item.name)}</strong></td>
        <td class="num">${esc(item.qty)}</td>
        <td class="num"><strong>${esc(formatMoneyDH(item.revenue))}</strong></td>
      </tr>`
    )
    .join('');

  return wrapHtmlDoc(
    `STATISTIQUES — ${title}`,
    `
    <div class="row" style="border-bottom:2px solid #111;padding-bottom:12px;">
      <div>
        <h1>${esc(companyName)}</h1>
        <h2>STATISTIQUES — ${esc(title)}</h2>
      </div>
      <div style="text-align:right;" class="muted">Date : <strong>${esc(formatDateFR(dateISO))}</strong></div>
    </div>
    <div class="summary" style="max-width:100%;margin-left:0;">${metricRows}</div>
    <h3 style="margin-top:20px;">Classement des modèles (du plus vendu au moins vendu)</h3>
    <table>
      <thead><tr><th>Rang</th><th>Modèle</th><th class="num">Qté vendue</th><th class="num">Chiffre d'affaires</th></tr></thead>
      <tbody>${rankRows || '<tr><td colspan="4" class="muted">Aucune vente sur cette période.</td></tr>'}</tbody>
    </table>
    `
  );
}

export function buildArchiveSummaryHtml(data: AppData): string {
  const company = data.settings.company;
  const invRows = data.invoices
    .map(
      (inv) => `
      <tr>
        <td>N° ${esc(inv.number)}</td>
        <td>${esc(formatDateFR(inv.date))}</td>
        <td>${esc(inv.clientName)}</td>
        <td class="num">${esc(formatMoneyDH(inv.totalAmount))}</td>
        <td class="num">${esc(formatMoneyDH(inv.paidAmount))}</td>
        <td class="num ${inv.remainingToPay > 0 ? 'red' : ''}">${esc(formatMoneyDH(inv.remainingToPay))}</td>
      </tr>`
    )
    .join('');
  const workerRows = data.archivedWorkers
    .map(
      (w) => `
      <tr>
        <td><strong>${esc(w.name)}</strong></td>
        <td>${esc(w.archivedAt ? formatDateFR(w.archivedAt) : '-')}</td>
        <td>${esc(w.infos.map((i) => `${i.label}: ${i.value}`).join(' · ') || '-')}</td>
      </tr>`
    )
    .join('');

  return wrapHtmlDoc(
    `ARCHIVE COMPLÈTE — ${company.name}`,
    `
    <div class="row" style="border-bottom:2px solid #111;padding-bottom:12px;">
      <div>
        <h1>${esc(company.name)}</h1>
        <h2>ARCHIVE COMPLÈTE</h2>
      </div>
      <div style="text-align:right;" class="muted">Exporté le <strong>${esc(formatDateFR(data.settings.activeDate))}</strong></div>
    </div>
    <h3 style="margin-top:20px;">Factures (${data.invoices.length})</h3>
    <table>
      <thead><tr><th>N°</th><th>Date</th><th>Client</th><th class="num">Montant</th><th class="num">Payé</th><th class="num">Reste</th></tr></thead>
      <tbody>${invRows || '<tr><td colspan="6" class="muted">Aucune facture.</td></tr>'}</tbody>
    </table>
    <h3 style="margin-top:24px;">Ouvriers archivés (${data.archivedWorkers.length})</h3>
    <table>
      <thead><tr><th>Nom</th><th>Date d'archivage</th><th>Informations</th></tr></thead>
      <tbody>${workerRows || '<tr><td colspan="3" class="muted">Aucun ouvrier archivé.</td></tr>'}</tbody>
    </table>
    `
  );
}

export async function downloadArchiveFolderZip(data: AppData) {
  const zip = new JSZip();
  const root = zip.folder(`ONE_Archive_${data.settings.activeDate}`)!;
  const company = data.settings.company;
  const [y, m] = data.settings.activeDate.split('-').map(Number);

  root.file('archive-complete.html', buildArchiveSummaryHtml(data));
  root.file('backup-one.json', JSON.stringify(data, null, 2));
  root.file('stock/stock-actuel.html', buildStockHtml(data.stock, data.settings.activeDate, company.name));

  const facturesFolder = root.folder('factures')!;
  for (const inv of data.invoices) {
    facturesFolder.file(`facture_${inv.number}_${inv.date}.html`, buildInvoiceHtml(inv, company));
  }

  const ouvriersFolder = root.folder('ouvriers_archives')!;
  for (const w of data.archivedWorkers) {
    const safeName = w.name.replace(/[^a-zA-Z0-9_-]/g, '_');
    ouvriersFolder.file(`ouvrier_${safeName}_${w.id}.html`, buildWorkerHtml(w, y, m - 1, data.settings.activeDate, company.name));
  }

  const clientsFolder = root.folder('clients')!;
  for (const c of data.clients) {
    const safeName = c.name.replace(/[^a-zA-Z0-9_-]/g, '_');
    clientsFolder.file(`client_${safeName}_${c.id}.html`, buildClientHtml(c, data.invoices, data.settings.activeDate, company.name));
  }

  const blob = await zip.generateAsync({ type: 'blob' });
  triggerDownloadBlob(blob, `ONE_Archive_FOUR_EL-MASSIRA_${data.settings.activeDate}.zip`);
}
