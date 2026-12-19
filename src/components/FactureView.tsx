import { useEffect, useState } from 'react';
import { Download, Edit3, Printer, X } from 'lucide-react';
import type { CompanyInfo, Invoice } from '../types';
import { formatDateFR, formatMoneyDH } from '../utils/date';
import { buildInvoiceHtml, downloadTextFile } from '../utils/export';
import { playSound } from '../utils/sounds';

interface FactureViewProps {
  invoice: Invoice;
  company: CompanyInfo;
  onSaveCompany: (info: CompanyInfo) => void;
  onClose: () => void;
}

export function FactureView({
  invoice,
  company,
  onSaveCompany,
  onClose,
}: FactureViewProps) {
  const needsInitialInfo = !company.address && !company.phone && !company.email;
  const [editingCompany, setEditingCompany] = useState(needsInitialInfo);
  const [draft, setDraft] = useState<CompanyInfo>(company);

  useEffect(() => {
    playSound('cash');
  }, [invoice.id]);

  useEffect(() => {
    setDraft(company);
  }, [company]);

  const handleSaveCompany = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveCompany({
      name: draft.name.trim() || 'FOUR EL-MASSIRA',
      address: draft.address.trim(),
      phone: draft.phone.trim(),
      email: draft.email.trim(),
    });
    playSound('success');
    setEditingCompany(false);
  };

  const handleDownload = () => {
    playSound('download');
    const html = buildInvoiceHtml(invoice, company);
    downloadTextFile(html, `Facture_${invoice.number}_${invoice.date}.html`);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-200 dark:bg-[#0f141c] p-3 sm:p-6">
      <div className="mx-auto max-w-3xl">
        {/* Optional Shop Header Setup (saved once, reused on every future facture) */}
        {editingCompany && (
          <form
            onSubmit={handleSaveCompany}
            className="no-print mb-4 rounded-3xl bg-white dark:bg-[#1a2230] p-5 shadow-md border border-amber-300 dark:border-amber-700"
          >
            <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
              Informations de l'entreprise (enregistrées pour les prochaines factures)
            </h2>
            <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                placeholder="Nom de l'entreprise"
                value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                className="min-h-[46px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 text-base"
              />
              <input
                type="tel"
                placeholder="Téléphone"
                value={draft.phone}
                onChange={(e) => setDraft({ ...draft, phone: e.target.value })}
                className="min-h-[46px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 text-base"
              />
              <input
                type="text"
                placeholder="Adresse"
                value={draft.address}
                onChange={(e) => setDraft({ ...draft, address: e.target.value })}
                className="min-h-[46px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 text-base"
              />
              <input
                type="email"
                placeholder="Email"
                value={draft.email}
                onChange={(e) => setDraft({ ...draft, email: e.target.value })}
                className="min-h-[46px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 text-base"
              />
            </div>
            <div className="mt-3 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  playSound('back');
                  setEditingCompany(false);
                }}
                className="min-h-[44px] rounded-xl bg-slate-100 dark:bg-slate-800 px-4 text-sm font-semibold"
              >
                Plus tard
              </button>
              <button
                type="submit"
                className="min-h-[44px] rounded-xl bg-emerald-600 hover:bg-emerald-700 px-5 text-sm font-bold text-white"
              >
                Enregistrer
              </button>
            </div>
          </form>
        )}

        {/* Clean Printable FACTURE Sheet — NO photos inside */}
        <article className="print-sheet rounded-2xl bg-white text-black p-6 sm:p-10 shadow-xl border border-slate-300">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b-2 border-black pb-5">
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-display text-4xl font-bold tracking-tight text-black">
                  {company.name || 'FOUR EL-MASSIRA'}
                </h1>
                <button
                  type="button"
                  onClick={() => {
                    playSound('tick');
                    setEditingCompany(true);
                  }}
                  aria-label="Modifier les infos de l'entreprise"
                  className="no-print flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200"
                >
                  <Edit3 className="h-4 w-4" />
                </button>
              </div>
              {company.address && <p className="mt-1 text-sm text-neutral-700">{company.address}</p>}
              {company.phone && <p className="text-sm text-neutral-700">Tél : {company.phone}</p>}
              {company.email && <p className="text-sm text-neutral-700">Email : {company.email}</p>}
            </div>

            <div className="sm:text-right">
              <div className="font-display text-3xl font-bold text-black">
                FACTURE N° {invoice.number}
              </div>
              <div className="mt-1 text-sm text-neutral-700">
                Date : <strong className="font-mono">{formatDateFR(invoice.date)}</strong>
              </div>
              <div className="text-sm text-neutral-700">
                Heure : <strong className="font-mono">{invoice.time}</strong>
              </div>
              <div className="text-sm text-neutral-700">
                Mode : <strong>{invoice.paymentMode}</strong>
              </div>
            </div>
          </div>

          {/* Client Box */}
          <div className="mt-6 border-[1.5px] border-black p-4">
            <div className="text-xs font-bold tracking-wide text-neutral-600">FACTURÉ À :</div>
            <div className="mt-1 text-2xl font-bold text-black">{invoice.clientName}</div>
            {invoice.clientPhone && (
              <div className="text-sm font-mono text-neutral-700">Tél : {invoice.clientPhone}</div>
            )}
          </div>

          {/* Clean Items Table */}
          <div className="mt-6 overflow-x-auto">
            <table className="w-full border-collapse text-sm sm:text-base">
              <thead>
                <tr className="bg-neutral-100">
                  <th className="border-[1.5px] border-black px-3 py-2.5 text-left font-bold">
                    Désignation
                  </th>
                  <th className="border-[1.5px] border-black px-3 py-2.5 text-right font-bold w-20">
                    Qté
                  </th>
                  <th className="border-[1.5px] border-black px-3 py-2.5 text-right font-bold w-32">
                    Prix Unit.
                  </th>
                  <th className="border-[1.5px] border-black px-3 py-2.5 text-right font-bold w-36">
                    Total
                  </th>
                </tr>
              </thead>
              <tbody>
                {invoice.lines.map((line, idx) => (
                  <tr key={idx}>
                    <td className="border border-black px-3 py-2.5 font-medium">
                      {line.designation}
                    </td>
                    <td className="border border-black px-3 py-2.5 text-right font-mono tabular-nums">
                      {line.qty}
                    </td>
                    <td className="border border-black px-3 py-2.5 text-right font-mono tabular-nums">
                      {formatMoneyDH(line.unitPrice)}
                    </td>
                    <td className="border border-black px-3 py-2.5 text-right font-mono tabular-nums font-bold">
                      {formatMoneyDH(line.total)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Totals Box */}
          <div className="mt-6 ml-auto w-full sm:max-w-sm border-[1.5px] border-black p-4 space-y-2 text-base">
            <div className="flex justify-between">
              <span>Montant de la facture</span>
              <strong className="font-mono tabular-nums">{formatMoneyDH(invoice.totalAmount)}</strong>
            </div>
            {invoice.avanceUsed > 0 && (
              <div className="flex justify-between text-neutral-700">
                <span>Avance déduite</span>
                <span className="font-mono tabular-nums">- {formatMoneyDH(invoice.avanceUsed)}</span>
              </div>
            )}
            <div className="flex justify-between text-neutral-700">
              <span>Montant payé</span>
              <span className="font-mono tabular-nums">{formatMoneyDH(invoice.paidAmount)}</span>
            </div>
            <div
              className={`flex justify-between border-t-[1.5px] border-black pt-2.5 text-lg font-bold ${
                invoice.remainingToPay > 0 ? 'text-red-700' : 'text-emerald-700'
              }`}
            >
              <span>RESTE À PAYER</span>
              <span className="font-mono tabular-nums">
                {invoice.remainingToPay <= 0 ? '0 DH' : formatMoneyDH(invoice.remainingToPay)}
              </span>
            </div>
          </div>

          {/* Signature Black Frame */}
          <div className="mt-8 grid grid-cols-2 border-2 border-black print-break-inside-avoid">
            <div className="min-h-[120px] p-3 text-sm font-bold text-black">
              Signature de l'entreprise
            </div>
            <div className="min-h-[120px] border-l-2 border-black p-3 text-sm font-bold text-black">
              Signature du client
            </div>
          </div>
        </article>

        {/* Action Buttons — Imprimer in BLUE + Télécharger + Fermer */}
        <div className="no-print mt-5 flex flex-wrap items-center justify-center gap-3 pb-6">
          <button
            type="button"
            onClick={() => {
              playSound('print');
              window.print();
            }}
            className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-2xl bg-blue-600 hover:bg-blue-700 px-7 text-lg font-bold text-white shadow-md active:scale-95 transition"
          >
            <Printer className="h-5 w-5" />
            <span>Imprimer</span>
          </button>

          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-2xl bg-slate-800 hover:bg-slate-900 px-7 text-lg font-bold text-white shadow-md active:scale-95 transition"
          >
            <Download className="h-5 w-5" />
            <span>Télécharger</span>
          </button>

          <button
            type="button"
            onClick={() => {
              playSound('tick');
              onClose();
            }}
            className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-2xl bg-white dark:bg-[#1a2230] px-7 text-lg font-bold text-slate-900 dark:text-white shadow-md border border-slate-300 dark:border-slate-700 active:scale-95 transition"
          >
            <X className="h-5 w-5" />
            <span>Fermer</span>
          </button>
        </div>
      </div>
    </div>
  );
}
