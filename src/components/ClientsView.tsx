import { useState } from 'react';
import { Banknote, FileText, Plus, Trash2, UserPlus, X } from 'lucide-react';
import type { Client, InfoField, Invoice, PaymentMode } from '../types';
import { SubPageHeader } from './SubPageHeader';
import { PrintDownloadBar } from './PrintDownloadBar';
import { ConfirmDialog } from './ConfirmDialog';
import { AvatarCircle } from './AvatarCircle';
import { LottieState } from './LottieState';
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
      <div className="iron-bg min-h-screen pb-28 text-white">
        <SubPageHeader
          title={`FICHE — ${sheetClient.name}`}
          subtitle={sheetClient.phone || 'Sans téléphone'}
          onBack={() => setSheetClientId(null)}
          right={<PrintDownloadBar onDownload={() => handleDownloadClient(sheetClient)} />}
        />
        <div className="mx-auto max-w-3xl px-4 py-6">
          <div className="print-sheet glass-card animate-card-pop rounded-[28px] p-6 sm:p-8">
            <div className="flex justify-between items-start border-b border-white/25 pb-4">
              <div>
                <h2 className="text-2xl font-bold">{companyName}</h2>
                <h3 className="text-lg font-semibold text-white/90">FICHE CLIENT — {sheetClient.name}</h3>
                {sheetClient.phone && <p className="text-sm text-white/70">Tél : {sheetClient.phone}</p>}
              </div>
              <div className="text-sm text-right text-white/75">Date : <strong>{formatDateFR(activeDate)}</strong></div>
            </div>

            {sheetClient.infos.length > 0 && (
              <div className="mt-5 divide-y divide-white/12 border border-white/15 rounded-2xl">
                {sheetClient.infos.map((inf) => (
                  <div key={inf.id} className="flex justify-between px-4 py-2 text-sm">
                    <span className="font-semibold text-white/70">{inf.label}</span>
                    <span>{inf.value}</span>
                  </div>
                ))}
              </div>
            )}

            <div className="mt-5 grid grid-cols-2 gap-3">
              <div className="rounded-2xl border border-white/15 bg-white/6 p-4">
                <div className="text-xs text-white/60">Avance</div>
                <div className="font-mono text-2xl font-bold text-emerald-300">
                  {formatMoneyDH(sheetClient.avance)}
                </div>
              </div>
              <div className="rounded-2xl border border-white/15 bg-white/6 p-4">
                <div className="text-xs text-white/60">Crédit restant</div>
                <div className={`font-mono text-2xl font-bold ${sheetClient.credit > 0 ? 'text-red-400' : 'text-emerald-300'}`}>
                  {formatMoneyDH(sheetClient.credit)}
                </div>
              </div>
            </div>

            <h4 className="mt-6 font-semibold">Factures ({clientInvoices.length})</h4>
            {clientInvoices.length === 0 ? (
              <p className="mt-2 text-sm text-white/60">Aucune facture pour ce client.</p>
            ) : (
              <div className="mt-2 overflow-x-auto">
                <table className="w-full border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-white/25">
                      <th className="py-2 text-left">N°</th>
                      <th className="py-2 text-left">Date</th>
                      <th className="py-2 text-right">Total</th>
                      <th className="py-2 text-right">Payé</th>
                      <th className="py-2 text-right">Reste</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10">
                    {clientInvoices.map((inv) => (
                      <tr key={inv.id}>
                        <td className="py-2 font-mono">N° {inv.number}</td>
                        <td className="py-2">{formatDateFR(inv.date)}</td>
                        <td className="py-2 text-right font-mono">{formatMoneyDH(inv.totalAmount)}</td>
                        <td className="py-2 text-right font-mono">{formatMoneyDH(inv.paidAmount)}</td>
                        <td className={`py-2 text-right font-mono font-bold ${inv.remainingToPay > 0 ? 'text-red-400' : 'text-emerald-300'}`}>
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
    <div className="iron-bg min-h-screen pb-28 text-white">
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
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-white/25 bg-white/14 hover:bg-white/22 px-4 py-2 text-sm font-semibold text-white whitespace-nowrap"
          >
            <UserPlus className="h-4 w-4" />
            <span>Ajouter</span>
          </button>
        }
      />

      <div className="mx-auto max-w-4xl px-4 sm:px-6 py-5">
        {showAdd && (
          <form
            onSubmit={handleAdd}
            className="glass-card animate-card-pop mb-6 rounded-[28px] p-5 space-y-3"
          >
            <h2 className="text-lg font-semibold text-white">Nouveau client</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-white/70">Nom</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Nom du client"
                  className="glass-input mt-1 min-h-[46px] w-full rounded-2xl px-4"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-white/70">Téléphone (optionnel)</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Optionnel"
                  className="glass-input mt-1 min-h-[46px] w-full rounded-2xl px-4"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-emerald-300">Avance (DH)</label>
                <input
                  type="number"
                  step="any"
                  min="0"
                  value={avance}
                  onChange={(e) => setAvance(e.target.value)}
                  className="glass-input mt-1 min-h-[46px] w-full rounded-2xl px-4 font-mono"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-red-400">Crédit (DH)</label>
                <input
                  type="number"
                  step="any"
                  min="0"
                  value={credit}
                  onChange={(e) => setCredit(e.target.value)}
                  className="glass-input mt-1 min-h-[46px] w-full rounded-2xl px-4 font-mono"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-white/70">Infos supplémentaires</label>
                <button
                  type="button"
                  onClick={() => {
                    playSound('tick');
                    setInfos((prev) => [...prev, { id: makeId('cinf'), label: '', value: '' }]);
                  }}
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-white/18 bg-white/10 px-3 text-xs font-semibold text-white"
                >
                  <Plus className="h-3.5 w-3.5" />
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
                      className="glass-input min-h-[42px] rounded-xl px-3"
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
                      className="glass-input min-h-[42px] rounded-xl px-3"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        playSound('remove');
                        setInfos((prev) => prev.filter((_, i) => i !== idx));
                      }}
                      className="flex min-h-[42px] min-w-[42px] items-center justify-center rounded-full text-red-400 hover:bg-red-500/20"
                    >
                      <X className="h-4 w-4" />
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
                className="min-h-[46px] rounded-2xl border border-white/15 bg-white/8 px-5 text-sm font-semibold text-white"
              >
                Annuler
              </button>
              <button
                type="submit"
                className="min-h-[46px] rounded-2xl border border-white/30 bg-white/20 hover:bg-white/28 px-6 text-sm font-semibold text-white"
              >
                Enregistrer
              </button>
            </div>
          </form>
        )}

        {clients.length === 0 ? (
          <div className="glass-card animate-card-pop mt-8 rounded-[28px] p-10 text-center">
            <LottieState kind="empty" size={96} />
            <h2 className="mt-2 text-xl font-semibold text-white">
              Aucun client enregistré
            </h2>
            <p className="mt-1.5 text-sm text-white/60">
              Ajoutez vos clients pour suivre leurs avances et crédits.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {clients.map((client, idx) => (
              <div
                key={client.id}
                style={{ animationDelay: `${Math.min(idx * 45, 320)}ms` }}
                className="glass-card glass-shine animate-card-pop rounded-[26px] p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <AvatarCircle name={client.name} sizeClass="h-12 w-12" textClass="text-base" />
                    <div>
                      <h3 className="text-xl font-semibold text-white">
                        {client.name}
                      </h3>
                      {client.phone && (
                        <div className="text-xs font-mono text-white/60">
                          {client.phone}
                        </div>
                      )}
                      {client.infos.length > 0 && (
                        <div className="mt-1 flex flex-wrap gap-x-3 text-xs text-white/65">
                          {client.infos.map((inf) => (
                            <span key={inf.id}>
                              <strong className="text-white/90">{inf.label}:</strong> {inf.value}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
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
                      className="glass-circle flex h-10 w-10 items-center justify-center rounded-full text-emerald-300"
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
                      className="glass-circle flex h-10 w-10 items-center justify-center rounded-full text-white"
                    >
                      <FileText className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Supprimer ${client.name}`}
                      onClick={() => setDeleteTarget(client)}
                      className="flex h-10 w-10 items-center justify-center rounded-full text-red-400 hover:bg-red-500/20"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3 border-t border-white/12 pt-3">
                  <div>
                    <div className="text-xs text-white/55">Avance</div>
                    <div className="font-mono tabular-nums text-lg font-bold text-emerald-300">
                      {formatMoneyDH(client.avance)}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs text-white/55">Crédit</div>
                    <div
                      className={`font-mono tabular-nums text-lg font-bold ${
                        client.credit > 0 ? 'text-red-400' : 'text-emerald-300'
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

      {payClient && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/68 p-4 backdrop-blur-sm no-print">
          <div className="glass-card animate-card-pop w-full max-w-sm rounded-[28px] p-6 text-white">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold text-white">
                Paiement — {payClient.name}
              </h2>
              <button
                type="button"
                onClick={() => {
                  playSound('tick');
                  setPayClientId(null);
                }}
                className="glass-circle flex h-9 w-9 items-center justify-center rounded-full"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-2 text-sm text-white/70">
              Crédit actuel : <strong className="font-mono text-red-400">{formatMoneyDH(payClient.credit)}</strong>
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
                  className={`min-h-[42px] rounded-xl border text-xs font-semibold ${
                    payMode === m
                      ? 'border-white/40 bg-white/22 text-white'
                      : 'border-white/12 bg-white/6 text-white/70'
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
              className="glass-input mt-4 min-h-[50px] w-full rounded-2xl px-4 font-mono text-xl font-bold"
            />
            <button
              type="button"
              onClick={() => handlePayClient(payClient)}
              className="mt-4 min-h-[50px] w-full rounded-2xl border border-white/30 bg-white/20 hover:bg-white/28 text-base font-semibold text-white"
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
