import { jsPDF } from 'jspdf';
import type { AppData, Client, CompanyInfo, Invoice, StockItem, Worker } from '../types';
import { formatDateFR, formatMoneyDH, formatMonthYearFR } from './date';
import { getWorkerMonthSummary } from './storage';

export interface SelectionBundle {
  invoiceIds: string[];
  workerIds: string[]; // covers both active & archived workers
  clientIds: string[];
  stockIds: string[];
}

const PAGE_W = 210; // A4 portrait width (mm)
const PAGE_H = 297; // A4 portrait height (mm)
const MARGIN = 14;
const CONTENT_W = PAGE_W - MARGIN * 2;

function pdfText(value: string | number | undefined | null): string {
  return String(value ?? '')
    .replace(/\u2014|\u2013/g, '-') // em/en dash -> hyphen
    .replace(/\u2212/g, '-') // math minus -> hyphen
    .replace(/\u2019|\u2018/g, "'") // curly quotes -> straight
    .replace(/\u00a0|\u202f/g, ' ') // non-breaking / narrow spaces -> space
    .replace(/\u2026/g, '...');
}

function pdfMoney(amount: number): string {
  return pdfText(formatMoneyDH(amount));
}

function safeFile(str: string): string {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '') || 'item';
}

function drawTopBanner(doc: jsPDF, pageTitle: string, rightNote: string) {
  doc.setFillColor(244, 246, 248);
  doc.rect(MARGIN, MARGIN, CONTENT_W, 11, 'F');
  doc.setDrawColor(26, 29, 33);
  doc.setLineWidth(0.5);
  doc.rect(MARGIN, MARGIN, CONTENT_W, 11, 'S');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(17, 24, 39);
  doc.text(pdfText(pageTitle), MARGIN + 3.5, MARGIN + 7.2);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(75, 85, 99);
  doc.text(pdfText(rightNote), PAGE_W - MARGIN - 3.5, MARGIN + 7.0, { align: 'right' });
}

function drawFooter(doc: jsPDF, companyName: string, pageNum?: number, totalPages?: number) {
  doc.setDrawColor(200, 205, 212);
  doc.setLineWidth(0.25);
  doc.line(MARGIN, PAGE_H - 12, PAGE_W - MARGIN, PAGE_H - 12);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(107, 114, 128);
  doc.text(pdfText(companyName || 'FOUR EL-MASSIRA'), MARGIN, PAGE_H - 7.5);
  if (pageNum !== undefined && totalPages !== undefined) {
    doc.text(`Page ${pageNum} / ${totalPages}`, PAGE_W - MARGIN, PAGE_H - 7.5, { align: 'right' });
  }
}

function drawSignatureBox(doc: jsPDF, y: number, leftTitle: string, rightTitle: string) {
  const safeY = Math.min(y, PAGE_H - 46);
  const h = 28;
  const half = CONTENT_W / 2;

  doc.setDrawColor(17, 24, 39);
  doc.setLineWidth(0.45);
  doc.rect(MARGIN, safeY, CONTENT_W, h, 'S');
  doc.line(MARGIN + half, safeY, MARGIN + half, safeY + h);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(17, 24, 39);
  doc.text(pdfText(leftTitle), MARGIN + 3.5, safeY + 6);
  doc.text(pdfText(rightTitle), MARGIN + half + 3.5, safeY + 6);
}

/**
 * Draws ONE Facture cleanly on a single A4 page (NO photos inside).
 */
export function drawInvoicePage(doc: jsPDF, invoice: Invoice, company: CompanyInfo) {
  const compName = company.name || 'FOUR EL-MASSIRA';
  drawTopBanner(doc, `Facture N° ${invoice.number}`, formatDateFR(invoice.date));

  let y = MARGIN + 19;

  // Company block (left) & Invoice meta (right)
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(0, 0, 0);
  doc.text(pdfText(compName), MARGIN, y);

  let leftY = y + 5.5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(65, 70, 78);
  if (company.address) {
    doc.text(pdfText(company.address), MARGIN, leftY);
    leftY += 4.5;
  }
  if (company.phone) {
    doc.text(pdfText(`Tél : ${company.phone}`), MARGIN, leftY);
    leftY += 4.5;
  }
  if (company.email) {
    doc.text(pdfText(`Email : ${company.email}`), MARGIN, leftY);
    leftY += 4.5;
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(0, 0, 0);
  doc.text(pdfText(`FACTURE N° ${invoice.number}`), PAGE_W - MARGIN, y, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(55, 65, 81);
  doc.text(pdfText(`Date : ${formatDateFR(invoice.date)}`), PAGE_W - MARGIN, y + 5.5, { align: 'right' });
  doc.text(pdfText(`Heure : ${invoice.time}`), PAGE_W - MARGIN, y + 10, { align: 'right' });
  doc.text(pdfText(`Paiement : ${invoice.paymentMode}`), PAGE_W - MARGIN, y + 14.5, { align: 'right' });

  y = Math.max(leftY, y + 18) + 4;
  doc.setDrawColor(0, 0, 0);
  doc.setLineWidth(0.6);
  doc.line(MARGIN, y, PAGE_W - MARGIN, y);
  y += 6;

  // Client box
  const clientBoxH = invoice.clientPhone ? 18 : 14;
  doc.setLineWidth(0.4);
  doc.rect(MARGIN, y, CONTENT_W, clientBoxH, 'S');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(85, 90, 100);
  doc.text(pdfText('FACTURÉ À :'), MARGIN + 3.5, y + 5);
  doc.setFontSize(12);
  doc.setTextColor(0, 0, 0);
  doc.text(pdfText(invoice.clientName), MARGIN + 3.5, y + 10.5);
  if (invoice.clientPhone) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(65, 70, 78);
    doc.text(pdfText(`Tél : ${invoice.clientPhone}`), MARGIN + 3.5, y + 15);
  }

  y += clientBoxH + 8;

  // Table header
  const colDesig = MARGIN;
  const colQty = MARGIN + 108;
  const colUnit = MARGIN + 128;
  const colTotal = PAGE_W - MARGIN;
  const rowH = 8.2;

  doc.setFillColor(238, 240, 243);
  doc.rect(MARGIN, y, CONTENT_W, rowH, 'F');
  doc.setDrawColor(0, 0, 0);
  doc.setLineWidth(0.4);
  doc.rect(MARGIN, y, CONTENT_W, rowH, 'S');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(0, 0, 0);
  doc.text(pdfText('Désignation'), colDesig + 3, y + 5.6);
  doc.text(pdfText('Qté'), colQty + 14, y + 5.6, { align: 'right' });
  doc.text(pdfText('Prix Unit.'), colUnit + 25, y + 5.6, { align: 'right' });
  doc.text(pdfText('Total'), colTotal - 3, y + 5.6, { align: 'right' });
  y += rowH;

  // Keep table within single page cleanly
  const maxLines = 14;
  const lines = invoice.lines.slice(0, maxLines);
  const compactRowH = lines.length > 10 ? 6.6 : 8;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(lines.length > 10 ? 8.5 : 9.5);
  for (const line of lines) {
    doc.setDrawColor(0, 0, 0);
    doc.setLineWidth(0.25);
    doc.rect(MARGIN, y, CONTENT_W, compactRowH, 'S');
    const desigClipped = doc.splitTextToSize(pdfText(line.designation), 102)[0] || '';
    doc.setTextColor(0, 0, 0);
    doc.text(desigClipped, colDesig + 3, y + compactRowH - 2.3);
    doc.text(pdfText(line.qty), colQty + 14, y + compactRowH - 2.3, { align: 'right' });
    doc.text(pdfMoney(line.unitPrice), colUnit + 25, y + compactRowH - 2.3, { align: 'right' });
    doc.setFont('helvetica', 'bold');
    doc.text(pdfMoney(line.total), colTotal - 3, y + compactRowH - 2.3, { align: 'right' });
    doc.setFont('helvetica', 'normal');
    y += compactRowH;
  }

  if (invoice.lines.length > maxLines) {
    doc.setFontSize(8);
    doc.setTextColor(100, 100, 100);
    doc.text(
      pdfText(`... (+${invoice.lines.length - maxLines} autre(s) ligne(s))`),
      MARGIN + 3,
      y + 4.5
    );
    y += 7;
  }

  y += 7;

  // Totals box on the right
  const sumW = 86;
  const sumX = PAGE_W - MARGIN - sumW;
  const hasAvance = invoice.avanceUsed > 0;
  const sumH = hasAvance ? 34 : 27.5;

  doc.setDrawColor(0, 0, 0);
  doc.setLineWidth(0.45);
  doc.rect(sumX, y, sumW, sumH, 'S');

  let sy = y + 6.5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(35, 35, 35);
  doc.text(pdfText('Montant de la facture'), sumX + 3.5, sy);
  doc.setFont('helvetica', 'bold');
  doc.text(pdfMoney(invoice.totalAmount), PAGE_W - MARGIN - 3.5, sy, { align: 'right' });
  sy += 6.2;

  if (hasAvance) {
    doc.setFont('helvetica', 'normal');
    doc.text(pdfText('Avance déduite'), sumX + 3.5, sy);
    doc.text(`- ${pdfMoney(invoice.avanceUsed)}`, PAGE_W - MARGIN - 3.5, sy, { align: 'right' });
    sy += 6.2;
  }

  doc.setFont('helvetica', 'normal');
  doc.text(pdfText('Montant payé'), sumX + 3.5, sy);
  doc.text(pdfMoney(invoice.paidAmount), PAGE_W - MARGIN - 3.5, sy, { align: 'right' });
  sy += 3.5;

  doc.setLineWidth(0.45);
  doc.line(sumX, sy, PAGE_W - MARGIN, sy);
  sy += 6.8;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  if (invoice.remainingToPay > 0) {
    doc.setTextColor(185, 28, 28); // Red RESTE À PAYER
  } else {
    doc.setTextColor(21, 128, 61); // Green paid
  }
  doc.text(pdfText('RESTE À PAYER'), sumX + 3.5, sy);
  doc.text(
    invoice.remainingToPay <= 0 ? '0 DH' : pdfMoney(invoice.remainingToPay),
    PAGE_W - MARGIN - 3.5,
    sy,
    { align: 'right' }
  );

  y += sumH + 14;
  drawSignatureBox(doc, y, "Signature de l'entreprise", 'Signature du client');
}

/**
 * Draws ONE Ouvrier fiche cleanly on a single A4 page.
 */
export function drawWorkerPage(
  doc: jsPDF,
  worker: Worker,
  year: number,
  monthIndex: number,
  dateISO: string,
  companyName: string
) {
  const summary = getWorkerMonthSummary(worker, year, monthIndex);
  const periodText = formatMonthYearFR(year, monthIndex);
  drawTopBanner(doc, `Fiche Ouvrier: ${worker.name}`, periodText);

  let y = MARGIN + 18;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(0, 0, 0);
  doc.text(pdfText(companyName || 'FOUR EL-MASSIRA'), MARGIN, y);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(70, 75, 85);
  doc.text(pdfText(`Édité le : ${formatDateFR(dateISO)}`), PAGE_W - MARGIN, y, { align: 'right' });

  y += 6;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(25, 28, 34);
  doc.text(pdfText(`Ouvrier : ${worker.name}`), MARGIN, y);

  if (worker.archivedAt) {
    doc.setFontSize(9);
    doc.setTextColor(185, 28, 28);
    doc.text(pdfText(`Archivé le ${formatDateFR(worker.archivedAt)}`), PAGE_W - MARGIN, y, {
      align: 'right',
    });
  }

  y += 5;
  doc.setDrawColor(0, 0, 0);
  doc.setLineWidth(0.5);
  doc.line(MARGIN, y, PAGE_W - MARGIN, y);
  y += 5;

  // Dynamic infos table (compact so everything fits on 1 page)
  if (worker.infos.length > 0) {
    const infoRows = worker.infos.slice(0, 6);
    for (const inf of infoRows) {
      doc.setDrawColor(190, 196, 205);
      doc.setLineWidth(0.25);
      doc.rect(MARGIN, y, CONTENT_W, 6.8, 'S');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.8);
      doc.setTextColor(55, 65, 81);
      doc.text(pdfText(inf.label), MARGIN + 3, y + 4.6);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(0, 0, 0);
      doc.text(pdfText(inf.value), PAGE_W - MARGIN - 3, y + 4.6, { align: 'right' });
      y += 6.8;
    }
    y += 5;
  }

  // 4 KPI Cards
  const cardGap = 3;
  const cardW = (CONTENT_W - cardGap * 3) / 4;
  const cardH = 16;
  const kpis = [
    { label: 'TOTAL JOURS', value: `${summary.presentDays} j`, color: [21, 128, 61] as [number, number, number] },
    { label: 'ABSENCES', value: `${summary.absentDays} j`, color: [185, 28, 28] as [number, number, number] },
    { label: 'TOTAL HEURES', value: `${summary.totalHours} h`, color: [17, 24, 39] as [number, number, number] },
    { label: 'SALAIRE / JOUR', value: pdfMoney(summary.dailyRate), color: [3, 105, 161] as [number, number, number] },
  ];

  kpis.forEach((k, idx) => {
    const kx = MARGIN + idx * (cardW + cardGap);
    doc.setFillColor(247, 248, 250);
    doc.rect(kx, y, cardW, cardH, 'F');
    doc.setDrawColor(140, 148, 160);
    doc.setLineWidth(0.3);
    doc.rect(kx, y, cardW, cardH, 'S');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    doc.setTextColor(95, 102, 112);
    doc.text(pdfText(k.label), kx + 2.5, y + 5.2);
    doc.setFontSize(11);
    doc.setTextColor(k.color[0], k.color[1], k.color[2]);
    doc.text(pdfText(k.value), kx + 2.5, y + 12.2);
  });

  y += cardH + 6;

  // Salary calculation box
  const salH = 31;
  doc.setDrawColor(0, 0, 0);
  doc.setLineWidth(0.45);
  doc.rect(MARGIN, y, CONTENT_W, salH, 'S');

  let sy = y + 6;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(35, 35, 35);
  doc.text(pdfText(`Salaire calculé (${summary.equivalentDays} j)`), MARGIN + 3.5, sy);
  doc.setFont('helvetica', 'bold');
  doc.text(pdfMoney(summary.earnedSalary), PAGE_W - MARGIN - 3.5, sy, { align: 'right' });
  sy += 5.8;

  doc.setFont('helvetica', 'normal');
  doc.text(pdfText('Avance'), MARGIN + 3.5, sy);
  doc.text(`- ${pdfMoney(worker.avance)}`, PAGE_W - MARGIN - 3.5, sy, { align: 'right' });
  sy += 5.8;

  doc.text(pdfText('Payé ce mois'), MARGIN + 3.5, sy);
  doc.text(`- ${pdfMoney(summary.paidThisMonth)}`, PAGE_W - MARGIN - 3.5, sy, { align: 'right' });
  sy += 3.2;

  doc.line(MARGIN, sy, PAGE_W - MARGIN, sy);
  sy += 6.5;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  if (summary.balance < 0) {
    doc.setTextColor(185, 28, 28);
    doc.text(pdfText('TROP PERÇU (Avance en plus)'), MARGIN + 3.5, sy);
  } else {
    doc.setTextColor(21, 128, 61);
    doc.text(pdfText('RESTE À PAYER'), MARGIN + 3.5, sy);
  }
  doc.text(pdfMoney(Math.abs(summary.balance)), PAGE_W - MARGIN - 3.5, sy, { align: 'right' });

  y += salH + 7;

  // Compact 7-column monthly pointage grid (fits all 31 days on ONE page)
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(0, 0, 0);
  doc.text(pdfText(`Pointage détaillé - ${periodText}`), MARGIN, y);
  y += 3.5;

  const cols = 7;
  const gap = 1.6;
  const cellW = (CONTENT_W - gap * (cols - 1)) / cols;
  const cellH = 12.2;

  summary.days.forEach((d, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const cx = MARGIN + col * (cellW + gap);
    const cy = y + row * (cellH + gap);
    const code = worker.attendance[d.iso] ?? '';
    const isAbs = code === '0';
    const isPres = code !== '' && code !== '0';

    if (isAbs) {
      doc.setFillColor(254, 226, 226);
      doc.setDrawColor(220, 38, 38);
    } else if (isPres) {
      doc.setFillColor(220, 252, 231);
      doc.setDrawColor(22, 163, 74);
    } else {
      doc.setFillColor(250, 250, 251);
      doc.setDrawColor(200, 205, 212);
    }
    doc.setLineWidth(0.25);
    doc.rect(cx, cy, cellW, cellH, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.2);
    doc.setTextColor(31, 41, 55);
    doc.text(pdfText(`${d.weekday} ${d.day}`), cx + cellW / 2, cy + 4.8, { align: 'center' });

    doc.setFontSize(8);
    if (isAbs) {
      doc.setTextColor(185, 28, 28);
    } else if (isPres) {
      doc.setTextColor(21, 128, 61);
    } else {
      doc.setTextColor(120, 126, 136);
    }
    const label = code === '' ? '-' : code === '0' ? 'Ghayeb' : code === '8.4' ? '8,4h' : `${code}h`;
    doc.text(pdfText(label), cx + cellW / 2, cy + 9.6, { align: 'center' });
  });

  const rowsCount = Math.ceil(summary.days.length / cols);
  y += rowsCount * (cellH + gap) + 8;
  drawSignatureBox(doc, y, "Signature de l'entreprise", "Signature de l'ouvrier");
}

/**
 * Draws ONE Client fiche cleanly on a single A4 page.
 */
export function drawClientPage(
  doc: jsPDF,
  client: Client,
  invoices: Invoice[],
  dateISO: string,
  companyName: string
) {
  drawTopBanner(doc, `Fiche Client: ${client.name}`, formatDateFR(dateISO));

  let y = MARGIN + 18;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(0, 0, 0);
  doc.text(pdfText(companyName || 'FOUR EL-MASSIRA'), MARGIN, y);

  y += 6.5;
  doc.setFontSize(12);
  doc.text(pdfText(`Client : ${client.name}`), MARGIN, y);
  if (client.phone) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(70, 75, 85);
    doc.text(pdfText(`Tél : ${client.phone}`), PAGE_W - MARGIN, y, { align: 'right' });
  }

  y += 5;
  doc.setDrawColor(0, 0, 0);
  doc.setLineWidth(0.5);
  doc.line(MARGIN, y, PAGE_W - MARGIN, y);
  y += 6;

  if (client.infos.length > 0) {
    for (const inf of client.infos.slice(0, 6)) {
      doc.setDrawColor(190, 196, 205);
      doc.setLineWidth(0.25);
      doc.rect(MARGIN, y, CONTENT_W, 7, 'S');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(55, 65, 81);
      doc.text(pdfText(inf.label), MARGIN + 3, y + 4.8);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(0, 0, 0);
      doc.text(pdfText(inf.value), PAGE_W - MARGIN - 3, y + 4.8, { align: 'right' });
      y += 7;
    }
    y += 5;
  }

  // Avance / Crédit boxes
  const half = (CONTENT_W - 4) / 2;
  doc.setFillColor(240, 253, 244);
  doc.setDrawColor(22, 163, 74);
  doc.setLineWidth(0.35);
  doc.rect(MARGIN, y, half, 18, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(55, 65, 81);
  doc.text(pdfText('AVANCE DISPONIBLE'), MARGIN + 3.5, y + 6);
  doc.setFontSize(13);
  doc.setTextColor(21, 128, 61);
  doc.text(pdfMoney(client.avance), MARGIN + 3.5, y + 13.5);

  const rx = MARGIN + half + 4;
  if (client.credit > 0) {
    doc.setFillColor(254, 242, 242);
    doc.setDrawColor(220, 38, 38);
  } else {
    doc.setFillColor(240, 253, 244);
    doc.setDrawColor(22, 163, 74);
  }
  doc.rect(rx, y, half, 18, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(55, 65, 81);
  doc.text(pdfText('CRÉDIT RESTANT'), rx + 3.5, y + 6);
  doc.setFontSize(13);
  doc.setTextColor(client.credit > 0 ? 185 : 21, client.credit > 0 ? 28 : 128, client.credit > 0 ? 28 : 61);
  doc.text(pdfMoney(client.credit), rx + 3.5, y + 13.5);

  y += 26;

  // Client invoices table
  const clientInvoices = invoices.filter((i) => i.clientId === client.id);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(0, 0, 0);
  doc.text(pdfText(`Factures du client (${clientInvoices.length})`), MARGIN, y);
  y += 4;

  doc.setFillColor(238, 240, 243);
  doc.rect(MARGIN, y, CONTENT_W, 8, 'F');
  doc.setDrawColor(0, 0, 0);
  doc.setLineWidth(0.35);
  doc.rect(MARGIN, y, CONTENT_W, 8, 'S');
  doc.setFontSize(9);
  doc.text(pdfText('N°'), MARGIN + 3, y + 5.5);
  doc.text(pdfText('Date'), MARGIN + 34, y + 5.5);
  doc.text(pdfText('Total'), MARGIN + 108, y + 5.5, { align: 'right' });
  doc.text(pdfText('Payé'), MARGIN + 144, y + 5.5, { align: 'right' });
  doc.text(pdfText('Reste'), PAGE_W - MARGIN - 3, y + 5.5, { align: 'right' });
  y += 8;

  if (clientInvoices.length === 0) {
    doc.rect(MARGIN, y, CONTENT_W, 9, 'S');
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(110, 115, 125);
    doc.text(pdfText('Aucune facture enregistrée pour ce client.'), MARGIN + 3, y + 6);
    y += 12;
  } else {
    doc.setFont('helvetica', 'normal');
    for (const inv of clientInvoices.slice(0, 16)) {
      doc.setDrawColor(0, 0, 0);
      doc.setLineWidth(0.25);
      doc.rect(MARGIN, y, CONTENT_W, 7.2, 'S');
      doc.setTextColor(0, 0, 0);
      doc.text(pdfText(`N° ${inv.number}`), MARGIN + 3, y + 5);
      doc.text(pdfText(formatDateFR(inv.date)), MARGIN + 34, y + 5);
      doc.text(pdfMoney(inv.totalAmount), MARGIN + 108, y + 5, { align: 'right' });
      doc.text(pdfMoney(inv.paidAmount), MARGIN + 144, y + 5, { align: 'right' });
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(inv.remainingToPay > 0 ? 185 : 21, inv.remainingToPay > 0 ? 28 : 128, inv.remainingToPay > 0 ? 28 : 61);
      doc.text(pdfMoney(inv.remainingToPay), PAGE_W - MARGIN - 3, y + 5, { align: 'right' });
      doc.setFont('helvetica', 'normal');
      y += 7.2;
    }
  }
}

/**
 * Draws ONE Stock Product cleanly on a single A4 page.
 */
export function drawStockItemPage(
  doc: jsPDF,
  item: StockItem,
  dateISO: string,
  companyName: string
) {
  const reste = Math.round((item.entree - item.sortie) * 100) / 100;
  const isEmpty = reste <= 0;
  const unitLabel = item.unit ? ` ${item.unit}` : '';

  drawTopBanner(doc, `Produit Stock: ${item.name}`, formatDateFR(dateISO));

  let y = MARGIN + 20;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(0, 0, 0);
  doc.text(pdfText(companyName || 'FOUR EL-MASSIRA'), MARGIN, y);

  y += 8;
  doc.setFontSize(14);
  doc.text(pdfText(`FICHE STOCK - ${item.name}`), MARGIN, y);
  y += 6;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(75, 85, 99);
  doc.text(pdfText(`Créé le : ${formatDateFR(item.createdAt)}   |   Mis à jour le : ${formatDateFR(item.updatedAt)}`), MARGIN, y);

  y += 8;
  doc.setDrawColor(0, 0, 0);
  doc.setLineWidth(0.5);
  doc.line(MARGIN, y, PAGE_W - MARGIN, y);
  y += 10;

  // Entrée / Sortie / Reste Table
  const rows: Array<{ label: string; value: string; color: [number, number, number]; bg?: [number, number, number] }> = [
    { label: 'ENTRÉE', value: `${item.entree}${unitLabel}`, color: [21, 128, 61] },
    { label: 'SORTIE', value: `${item.sortie}${unitLabel}`, color: [31, 41, 55] },
    {
      label: isEmpty ? 'RESTE (ÉPUISÉ)' : 'RESTE (Entrée - Sortie)',
      value: `${reste}${unitLabel}`,
      color: isEmpty ? [146, 64, 14] : [17, 24, 39],
      bg: isEmpty ? [254, 249, 195] : [243, 244, 246],
    },
  ];

  for (const r of rows) {
    if (r.bg) {
      doc.setFillColor(r.bg[0], r.bg[1], r.bg[2]);
      doc.rect(MARGIN, y, CONTENT_W, 18, 'F');
    }
    doc.setDrawColor(0, 0, 0);
    doc.setLineWidth(0.45);
    doc.rect(MARGIN, y, CONTENT_W, 18, 'S');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(55, 65, 81);
    doc.text(pdfText(r.label), MARGIN + 6, y + 11);
    doc.setFontSize(16);
    doc.setTextColor(r.color[0], r.color[1], r.color[2]);
    doc.text(pdfText(r.value), PAGE_W - MARGIN - 6, y + 11.5, { align: 'right' });
    y += 22;
  }

  if (isEmpty) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(161, 98, 7);
    doc.text(pdfText('ALERTE : Ce matériau est épuisé (quantité restante = 0).'), MARGIN, y + 4);
  }
}

export function downloadSingleInvoicePdf(invoice: Invoice, company: CompanyInfo) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  drawInvoicePage(doc, invoice, company);
  drawFooter(doc, company.name, 1, 1);
  doc.save(`Facture_N${invoice.number}_${invoice.date}.pdf`);
}

export function downloadSingleWorkerPdf(worker: Worker, activeDate: string, companyName: string) {
  const [y, m] = activeDate.split('-').map(Number);
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  drawWorkerPage(doc, worker, y, m - 1, activeDate, companyName);
  drawFooter(doc, companyName, 1, 1);
  doc.save(`Fiche_Ouvrier_${safeFile(worker.name)}_${activeDate}.pdf`);
}

export function downloadSingleClientPdf(
  client: Client,
  invoices: Invoice[],
  activeDate: string,
  companyName: string
) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  drawClientPage(doc, client, invoices, activeDate, companyName);
  drawFooter(doc, companyName, 1, 1);
  doc.save(`Fiche_Client_${safeFile(client.name)}_${activeDate}.pdf`);
}

export function downloadSingleStockItemPdf(item: StockItem, activeDate: string, companyName: string) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  drawStockItemPage(doc, item, activeDate, companyName);
  drawFooter(doc, companyName, 1, 1);
  doc.save(`Stock_${safeFile(item.name)}_${activeDate}.pdf`);
}

/**
 * Generates ONE PDF containing all selected items.
 * Strictly ONE item per A4 page with explicit page break after every item.
 */
export function downloadSelectedItemsPdf(data: AppData, selection: SelectionBundle): number {
  const company = data.settings.company;
  const activeDate = data.settings.activeDate;
  const [year, month] = activeDate.split('-').map(Number);

  const selectedInvoices = data.invoices
    .filter((i) => selection.invoiceIds.includes(i.id))
    .sort((a, b) => a.number - b.number);

  const allWorkers = [...data.workers, ...data.archivedWorkers];
  const selectedWorkers = allWorkers.filter((w) => selection.workerIds.includes(w.id));
  const selectedClients = data.clients.filter((c) => selection.clientIds.includes(c.id));
  const selectedStock = data.stock.filter((s) => selection.stockIds.includes(s.id));

  const jobs: Array<() => void> = [];

  for (const inv of selectedInvoices) {
    jobs.push(() => drawInvoicePage(doc, inv, company));
  }
  for (const w of selectedWorkers) {
    jobs.push(() => drawWorkerPage(doc, w, year, month - 1, activeDate, company.name));
  }
  for (const c of selectedClients) {
    jobs.push(() => drawClientPage(doc, c, data.invoices, activeDate, company.name));
  }
  for (const s of selectedStock) {
    jobs.push(() => drawStockItemPage(doc, s, activeDate, company.name));
  }

  if (jobs.length === 0) return 0;

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  jobs.forEach((render, index) => {
    if (index > 0) doc.addPage();
    render();
    drawFooter(doc, company.name, index + 1, jobs.length);
  });

  doc.save(`Selection_${safeFile(company.name || 'ONE')}_${activeDate}.pdf`);
  return jobs.length;
}
