import { useState } from 'react';
import { Banknote, FileText, Plus, Trash2, UserPlus, Users, X } from 'lucide-react';
import type { Client, InfoField, Invoice, PaymentMode } from '../types';
import { SubPageHeader } from './SubPageHeader';
import { PrintDownloadBar } from './PrintDownloadBar';
import { ConfirmDialog } from './ConfirmDialog';
import { formatDateFR, formatMoneyDH, makeId } from '../utils/date';
import { buildClientHtml, downloadTextFile } from '../utils/export';
import { playSound } from '../utils/sounds';

interface ClientsViewProps {
  clients: Client[];
  invoices: Invoice[];
  activeDate: string;
  companyName: string;
  onBack: () => void;
  onAdd: (client: Client) => void;
  onUpdate: (client: Client) => void;
  onDelete: (id: string) => void;
}

const PAYMENT_MODES: PaymentMode[] = ['Espèce', 'Chèque', 'Virement'];

export function ClientsView({
  clients,
  invoices,
  activeDate,
  companyName,
  onBack,
  onAdd,
  onUpdate,
  onDelete,
}: ClientsViewProps) {
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [avance, setAvance] = useState('0');
  const [credit, setCredit] = useState('0');
  const [infos, setInfos] = useState<InfoField[]>([]);

  const [payClientId, setPayClientId] = useState<string | null>(null);
  const [payAmount, setPayAmount] = useState('');
  const [payMode, setPayMode] = useState<PaymentMode>('Espèce');
  const [sheetClientId, setSheetClientId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Client | null>(null);

  const payClient = clients.find((c) => c.id === payClientId) ?? null;
  const sheetClient = clients.find((c) => c.id === sheetClientId) ?? null;

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = name.trim();
    if (!clean) {
      playSound('error');
      return;
    }
    onAdd({
      id: makeId('cli'),
      name: clean,
      phone: phone.trim(),
      infos: infos.filter((i) => i.label.trim() || i.value.trim()),
      avance: Math.max(0, Number(avance.replace(',', '.')) || 0),
      credit: Math.max(0, Number(credit.replace(',', '.')) || 0),
      payments: [],
      createdAt: activeDate,
    });
    playSound('success');
    setName('');
    setPhone('');
    setAvance('0');
    setCredit('0');
    setInfos([]);
    setShowAdd(false);
  };

  const handlePayClient = (client: Client) => {
    const amt = Number(payAmount.replace(',', '.'));
    if (!Number.isFinite(amt) || amt <= 0) {
      playSound('error');
      return;
    }
    const reduced = Math.min(client.credit, amt);
    const excess = Math.max(0, Math.round((amt - reduced) * 100) / 100);
    onUpdate({
      ...client,
      credit: Math.round((client.credit - reduced) * 100) / 100,
      avance: Math.round((client.avance + excess) * 100) / 100,
      payments: [
        ...client.payments,
        {
          id: makeId('cpay'),
          date: activeDate,
          amount: amt,
          mode: payMode,
          note: 'Règlement crédit',
        },
      ],
    });
    playSound('cash');
    setPayAmount('');
    setPayClientId(null);
  };

  const handleDownloadClient = (client: Client) => {
    const html = buildClientHtml(client, invoices, activeDate, companyName);
    downloadTextFile(html, `Client_${client.name.replace(/\s+/g, '_')}_${activeDate}.html`);
  };

  if (sheetClient) {
    const clientInvoices = invoices.filter((i) => i.clientId === sheetClient.id);
    return (
      <div className="min-h-screen bg-[#eef1f5] dark:bg-[#0f141c] pb-16">
        <SubPageHeader
          title={`FICHE — ${sheetClient.name}`}
          subtitle={sheetClient.phone || 'Sans téléphone'}
          onBack={() => setSheetClientId(null)}
          right={<PrintDownloadBar onDownload={() => handleDownloadClient(sheetClient)} />}
        />
        <div className="mx-auto max-w-3xl px-4 py-6">
          <div className="print-sheet rounded-3xl bg-white dark:bg-[#1a2230] p-6 sm:p-8 shadow-md">
            <div className="flex justify-between items-start border-b-2 border-slate-900 dark:border-slate-200 pb-4">
              <div>
                <h2 className="font-display text-3xl font-bold">{companyName}</h2>
                <h3 className="text-xl font-bold">FICHE CLIENT — {sheetClient.name}</h3>
                {sheetClient.phone && <p className="text-sm">Tél : {sheetClient.phone}</p>}
              </div>
              <div className="text-sm text-right">Date : <strong>{formatDateFR(activeDate)}</strong></div>
            </div>

            {sheetClient.infos.length > 0 && (
              <div className="mt-5 divide-y divide-slate-200 dark:divide-slate-700 border border-slate-200 dark:border-slate-700 rounded-xl">
                {sheetClient.infos.map((inf) => (
                  <div key={inf.id} className="flex justify-between px-4 py-2 text-sm">
                    <span className="font-semibold">{inf.label}</span>
                    <span>{inf.value}</span>
                  </div>
                ))}
              </div>
            )}

            <div className="mt-5 grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-slate-300 dark:border-slate-700 p-4">
                <div className="text-xs text-slate-500">Avance</div>
                <div className="font-mono text-2xl font-bold text-emerald-700 dark:text-emerald-400">
                  {formatMoneyDH(sheetClient.avance)}
                </div>
              </div>
              <div className="rounded-xl border border-slate-300 dark:border-slate-700 p-4">
                <div className="text-xs text-slate-500">Crédit restant</div>
                <div className={`font-mono text-2xl font-bold ${sheetClient.credit > 0 ? 'text-red-600 dark:text-red-400' : 'text-emerald-700 dark:text-emerald-400'}`}>
                  {formatMoneyDH(sheetClient.credit)}
                </div>
              </div>
            </div>

            <h4 className="mt-6 font-bold">Factures ({clientInvoices.length})</h4>
            {clientInvoices.length === 0 ? (
              <p className="mt-2 text-sm text-slate-500">Aucune facture pour ce client.</p>
            ) : (
              <div className="mt-2 overflow-x-auto">
                <table className="w-full border-collapse text-sm">
                  <thead>
                    <tr className="border-b-2 border-slate-900 dark:border-slate-200">
                      <th className="py-2 text-left">N°</th>
                      <th className="py-2 text-left">Date</th>
                      <th className="py-2 text-right">Total</th>
                      <th className="py-2 text-right">Payé</th>
                      <th className="py-2 text-right">Reste</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                    {clientInvoices.map((inv) => (
                      <tr key={inv.id}>
                        <td className="py-2 font-mono">N° {inv.number}</td>
                        <td className="py-2">{formatDateFR(inv.date)}</td>
                        <td className="py-2 text-right font-mono">{formatMoneyDH(inv.totalAmount)}</td>
                        <td className="py-2 text-right font-mono">{formatMoneyDH(inv.paidAmount)}</td>
                        <td className={`py-2 text-right font-mono font-bold ${inv.remainingToPay > 0 ? 'text-red-600' : ''}`}>
                          {formatMoneyDH(inv.remainingToPay)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#eef1f5] dark:bg-[#0f141c] pb-20">
      <SubPageHeader
        title="CLIENTS"
        subtitle={`${clients.length} client(s)`}
        onBack={onBack}
        right={
          <button
            type="button"
            onClick={() => {
              playSound('tick');
              setShowAdd((v) => !v);
            }}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl bg-amber-600 hover:bg-amber-500 px-4 py-2 text-sm font-bold text-white whitespace-nowrap"
          >
            <UserPlus className="h-5 w-5" />
            <span>Ajouter</span>
          </button>
        }
      />

      <div className="mx-auto max-w-4xl px-4 sm:px-6 py-5">
        {showAdd && (
          <form
            onSubmit={handleAdd}
            className="mb-6 rounded-3xl bg-white dark:bg-[#1a2230] p-5 shadow-md border border-slate-200 dark:border-slate-800 space-y-3"
          >
            <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
              Nouveau client
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-sm font-semibold">Nom</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Nom du client"
                  className="mt-1 min-h-[48px] w-full rounded-2xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-4"
                />
              </div>
              <div>
                <label className="text-sm font-semibold">Téléphone (optionnel)</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Optionnel"
                  className="mt-1 min-h-[48px] w-full rounded-2xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-4"
                />
              </div>
              <div>
                <label className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">
                  Avance (DH)
                </label>
                <input
                  type="number"
                  step="any"
                  min="0"
                  value={avance}
                  onChange={(e) => setAvance(e.target.value)}
                  className="mt-1 min-h-[48px] w-full rounded-2xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-4 font-mono"
                />
              </div>
              <div>
                <label className="text-sm font-semibold text-red-600 dark:text-red-400">
                  Crédit (DH)
                </label>
                <input
                  type="number"
                  step="any"
                  min="0"
                  value={credit}
                  onChange={(e) => setCredit(e.target.value)}
                  className="mt-1 min-h-[48px] w-full rounded-2xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-4 font-mono"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label className="text-sm font-semibold">Infos supplémentaires</label>
                <button
                  type="button"
                  onClick={() => {
                    playSound('tick');
                    setInfos((prev) => [...prev, { id: makeId('cinf'), label: '', value: '' }]);
                  }}
                  className="inline-flex min-h-[38px] items-center gap-1 rounded-xl bg-slate-100 dark:bg-slate-800 px-3 text-sm font-semibold"
                >
                  <Plus className="h-4 w-4" />
                  Ajouter info
                </button>
              </div>
              <div className="mt-2 space-y-2">
                {infos.map((inf, idx) => (
                  <div key={inf.id} className="grid grid-cols-1 sm:grid-cols-[1fr_1.4fr_auto] gap-2">
                    <input
                      type="text"
                      placeholder="Nom (ex: Ville)"
                      value={inf.label}
                      onChange={(e) =>
                        setInfos((prev) =>
                          prev.map((row, i) => (i === idx ? { ...row, label: e.target.value } : row))
                        )
                      }
                      className="min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3"
                    />
                    <input
                      type="text"
                      placeholder="Valeur"
                      value={inf.value}
                      onChange={(e) =>
                        setInfos((prev) =>
                          prev.map((row, i) => (i === idx ? { ...row, value: e.target.value } : row))
                        )
                      }
                      className="min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        playSound('remove');
                        setInfos((prev) => prev.filter((_, i) => i !== idx));
                      }}
                      className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-red-600"
                    >
                      <X className="h-5 w-5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  playSound('back');
                  setShowAdd(false);
                }}
                className="min-h-[48px] rounded-2xl bg-slate-100 dark:bg-slate-800 px-5 font-semibold"
              >
                Annuler
              </button>
              <button
                type="submit"
                className="min-h-[48px] rounded-2xl bg-emerald-600 hover:bg-emerald-700 px-6 font-bold text-white"
              >
                Enregistrer
              </button>
            </div>
          </form>
        )}

        {clients.length === 0 ? (
          <div className="mt-8 rounded-3xl bg-white dark:bg-[#1a2230] p-10 text-center shadow-sm">
            <Users className="mx-auto h-12 w-12 text-slate-400" />
            <h2 className="mt-3 font-display text-3xl font-bold text-slate-900 dark:text-white">
              Aucun client enregistré
            </h2>
            <p className="mt-2 text-base text-slate-500 dark:text-slate-400">
              Ajoutez vos clients pour suivre leurs avances et crédits.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {clients.map((client) => (
              <div
                key={client.id}
                className="rounded-3xl bg-white dark:bg-[#1a2230] p-5 shadow-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
                      {client.name}
                    </h3>
                    {client.phone && (
                      <div className="text-sm font-mono text-slate-500 dark:text-slate-400">
                        {client.phone}
                      </div>
                    )}
                    {client.infos.length > 0 && (
                      <div className="mt-1 flex flex-wrap gap-x-3 text-sm text-slate-600 dark:text-slate-300">
                        {client.infos.map((inf) => (
                          <span key={inf.id}>
                            <strong>{inf.label}:</strong> {inf.value}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      aria-label={`Paiement ${client.name}`}
                      onClick={() => {
                        playSound('cash');
                        setPayClientId(client.id);
                        setPayAmount('');
                      }}
                      className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white"
                    >
                      <Banknote className="h-5 w-5" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Fiche ${client.name}`}
                      onClick={() => {
                        playSound('tick');
                        setSheetClientId(client.id);
                      }}
                      className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-2xl bg-blue-600 hover:bg-blue-700 text-white"
                    >
                      <FileText className="h-5 w-5" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Supprimer ${client.name}`}
                      onClick={() => setDeleteTarget(client)}
                      className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-2xl text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30"
                    >
                      <Trash2 className="h-5 w-5" />
                    </button>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-100 dark:border-slate-800 pt-3">
                  <div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">Avance</div>
                    <div className="font-mono tabular-nums text-xl font-bold text-emerald-700 dark:text-emerald-400">
                      {formatMoneyDH(client.avance)}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs text-slate-500 dark:text-slate-400">Crédit</div>
                    <div
                      className={`font-mono tabular-nums text-xl font-bold ${
                        client.credit > 0
                          ? 'text-red-600 dark:text-red-400'
                          : 'text-emerald-700 dark:text-emerald-400'
                      }`}
                    >
                      {formatMoneyDH(client.credit)}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Pay Modal */}
      {payClient && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 no-print">
          <div className="w-full max-w-sm rounded-3xl bg-white dark:bg-[#1a2230] p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
                Paiement — {payClient.name}
              </h2>
              <button
                type="button"
                onClick={() => {
                  playSound('tick');
                  setPayClientId(null);
                }}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
              Crédit actuel : <strong className="font-mono text-red-600 dark:text-red-400">{formatMoneyDH(payClient.credit)}</strong>
            </p>
            <div className="mt-4 grid grid-cols-3 gap-2">
              {PAYMENT_MODES.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => {
                    playSound('tick');
                    setPayMode(m);
                  }}
                  className={`min-h-[42px] rounded-xl text-sm font-bold ${
                    payMode === m ? 'bg-blue-600 text-white' : 'bg-slate-100 dark:bg-slate-800'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
            <input
              type="number"
              step="any"
              min="0"
              placeholder="Montant payé (DH)"
              value={payAmount}
              onChange={(e) => setPayAmount(e.target.value)}
              className="mt-4 min-h-[52px] w-full rounded-2xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-4 font-mono text-xl font-bold"
            />
            <button
              type="button"
              onClick={() => handlePayClient(payClient)}
              className="mt-4 min-h-[52px] w-full rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-lg font-bold text-white"
            >
              Enregistrer le paiement
            </button>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={!!deleteTarget}
        message={deleteTarget ? `Voulez-vous vraiment supprimer le client « ${deleteTarget.name} » ?` : ''}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) onDelete(deleteTarget.id);
          setDeleteTarget(null);
        }}
      />
    </div>
  );
}
