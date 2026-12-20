import { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckSquare,
  Download,
  FolderDown,
  Package,
  Printer,
  Square,
  Trash2,
  Upload,
} from 'lucide-react';
import type { AppData, Client, Invoice, StockItem, Worker } from '../types';
import { SubPageHeader } from './SubPageHeader';
import { ConfirmDialog } from './ConfirmDialog';
import { AvatarCircle } from './AvatarCircle';
import { LottieState } from './LottieState';
import {
  formatDateFR,
  formatMoneyDH,
  MAX_DATE_ISO,
  validateAppDate,
  validateSerialNumber,
} from '../utils/date';
import {
  buildArchiveSummaryHtml,
  downloadArchiveFolderZip,
  downloadTextFile,
} from '../utils/export';
import {
  downloadSelectedItemsPdf,
  downloadSingleClientPdf,
  downloadSingleInvoicePdf,
  downloadSingleStockItemPdf,
  downloadSingleWorkerPdf,
} from '../utils/pdf';
import { validateBackupPayload } from '../utils/storage';
import { playSound } from '../utils/sounds';

interface ArchiveViewProps {
  data: AppData;
  onBack: () => void;
  onOpenInvoice: (invoice: Invoice) => void;
  onDeleteInvoice: (id: string) => void;
  onImportBackup: (data: AppData) => void;
  onUpdateSettings: (patch: Partial<AppData['settings']>) => void;
}

type TabKey = 'factures' | 'ouvriers' | 'clients' | 'stock' | 'sauvegarde';

interface GlassCheckboxProps {
  checked: boolean;
  label: string;
  onToggle: () => void;
}

function GlassCheckbox({ checked, label, onToggle }: GlassCheckboxProps) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      onClick={(e) => {
        e.stopPropagation();
        playSound('tick');
        onToggle();
      }}
      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border transition-all ${
        checked
          ? 'border-sky-300 bg-sky-500/85 text-white shadow-[0_0_12px_rgba(56,189,248,0.45)]'
          : 'border-white/25 bg-black/28 text-transparent hover:border-white/45'
      }`}
    >
      <Check className="h-4 w-4" strokeWidth={2.8} />
    </button>
  );
}

export function ArchiveView({
  data,
  onBack,
  onOpenInvoice,
  onDeleteInvoice,
  onImportBackup,
  onUpdateSettings,
}: ArchiveViewProps) {
  const [tab, setTab] = useState<TabKey>('factures');
  const [busyZip, setBusyZip] = useState(false);
  const [busyPdf, setBusyPdf] = useState(false);
  const [deleteInv, setDeleteInv] = useState<Invoice | null>(null);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [serialInput, setSerialInput] = useState(String(data.settings.nextInvoiceNumber));
  const [dateInput, setDateInput] = useState(data.settings.activeDate);
  const fileRef = useRef<HTMLInputElement | null>(null);

  // Selection Sets for multi-page PDF export
  const [selInvoices, setSelInvoices] = useState<Set<string>>(() => new Set());
  const [selWorkers, setSelWorkers] = useState<Set<string>>(() => new Set());
  const [selClients, setSelClients] = useState<Set<string>>(() => new Set());
  const [selStock, setSelStock] = useState<Set<string>>(() => new Set());

  const sortedInvoices = useMemo(
    () => [...data.invoices].sort((a, b) => b.number - a.number),
    [data.invoices]
  );

  const allWorkers = useMemo(() => {
    const active = data.workers.map((w) => ({ worker: w, archived: false }));
    const archived = data.archivedWorkers.map((w) => ({ worker: w, archived: true }));
    return [...active, ...archived];
  }, [data.workers, data.archivedWorkers]);

  const totalSelected =
    selInvoices.size + selWorkers.size + selClients.size + selStock.size;

  const toggleId = (
    setter: React.Dispatch<React.SetStateAction<Set<string>>>,
    id: string
  ) => {
    setter((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleSelectAll = () => {
    playSound('tick');
    setSelInvoices(new Set(data.invoices.map((i) => i.id)));
    setSelWorkers(new Set(allWorkers.map((x) => x.worker.id)));
    setSelClients(new Set(data.clients.map((c) => c.id)));
    setSelStock(new Set(data.stock.map((s) => s.id)));
    const count =
      data.invoices.length + allWorkers.length + data.clients.length + data.stock.length;
    setStatusMsg({
      type: 'ok',
      text: `${count} élément(s) sélectionné(s).`,
    });
  };

  const handleDeselectAll = () => {
    playSound('back');
    setSelInvoices(new Set());
    setSelWorkers(new Set());
    setSelClients(new Set());
    setSelStock(new Set());
    setStatusMsg(null);
  };

  const handleDownloadSelection = () => {
    if (totalSelected === 0) {
      playSound('error');
      setStatusMsg({ type: 'err', text: 'Sélectionnez au moins un élément à télécharger.' });
      return;
    }
    setBusyPdf(true);
    playSound('download');
    try {
      const pages = downloadSelectedItemsPdf(data, {
        invoiceIds: Array.from(selInvoices),
        workerIds: Array.from(selWorkers),
        clientIds: Array.from(selClients),
        stockIds: Array.from(selStock),
      });
      if (pages > 0) {
        playSound('success');
        setStatusMsg({
          type: 'ok',
          text: `PDF généré : ${pages} page(s) (1 élément par page).`,
        });
      }
    } catch {
      playSound('error');
      setStatusMsg({ type: 'err', text: 'Impossible de générer le PDF.' });
    } finally {
      setBusyPdf(false);
    }
  };

  const handleSingleInvoiceDownload = (inv: Invoice) => {
    playSound('download');
    try {
      downloadSingleInvoicePdf(inv, data.settings.company);
      setStatusMsg({ type: 'ok', text: `Facture N° ${inv.number} téléchargée (PDF).` });
    } catch {
      playSound('error');
      setStatusMsg({ type: 'err', text: 'Erreur lors de la création du PDF.' });
    }
  };

  const handleSingleWorkerDownload = (worker: Worker) => {
    playSound('download');
    try {
      downloadSingleWorkerPdf(worker, data.settings.activeDate, data.settings.company.name);
      setStatusMsg({ type: 'ok', text: `Fiche Ouvrier: ${worker.name} téléchargée (PDF).` });
    } catch {
      playSound('error');
      setStatusMsg({ type: 'err', text: 'Erreur lors de la création du PDF.' });
    }
  };

  const handleSingleClientDownload = (client: Client) => {
    playSound('download');
    try {
      downloadSingleClientPdf(
        client,
        data.invoices,
        data.settings.activeDate,
        data.settings.company.name
      );
      setStatusMsg({ type: 'ok', text: `Fiche Client: ${client.name} téléchargée (PDF).` });
    } catch {
      playSound('error');
      setStatusMsg({ type: 'err', text: 'Erreur lors de la création du PDF.' });
    }
  };

  const handleSingleStockDownload = (item: StockItem) => {
    playSound('download');
    try {
      downloadSingleStockItemPdf(item, data.settings.activeDate, data.settings.company.name);
      setStatusMsg({ type: 'ok', text: `Produit Stock: ${item.name} téléchargé (PDF).` });
    } catch {
      playSound('error');
      setStatusMsg({ type: 'err', text: 'Erreur lors de la création du PDF.' });
    }
  };

  const handleDownloadFullArchive = async () => {
    setBusyZip(true);
    playSound('download');
    try {
      await downloadArchiveFolderZip(data);
      setStatusMsg({ type: 'ok', text: 'Dossier Archive téléchargé (.zip).' });
    } catch {
      playSound('error');
      setStatusMsg({ type: 'err', text: 'Impossible de créer le dossier Archive.' });
    } finally {
      setBusyZip(false);
    }
  };

  const handleExportJson = () => {
    playSound('download');
    downloadTextFile(
      JSON.stringify(data, null, 2),
      `Sauvegarde_ONE_FOUR_EL-MASSIRA_${data.settings.activeDate}.json`,
      'application/json;charset=utf-8'
    );
    setStatusMsg({ type: 'ok', text: 'Sauvegarde exportée.' });
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const res = validateBackupPayload(String(reader.result));
      if (res.error || !res.data) {
        playSound('error');
        setStatusMsg({ type: 'err', text: res.error ?? 'Sauvegarde invalide.' });
        return;
      }
      playSound('success');
      onImportBackup(res.data);
      setStatusMsg({ type: 'ok', text: 'Sauvegarde restaurée avec succès.' });
    };
    reader.readAsText(file);
  };

  const handleSaveDate = () => {
    const err = validateAppDate(dateInput);
    if (err) {
      playSound('error');
      setStatusMsg({ type: 'err', text: err });
      return;
    }
    playSound('success');
    onUpdateSettings({ activeDate: dateInput, autoDateSync: false });
    setStatusMsg({ type: 'ok', text: `Date mise à jour : ${formatDateFR(dateInput)}` });
  };

  const handleSaveSerial = () => {
    const num = Number(serialInput);
    const existing = data.invoices.map((i) => i.number);
    const err = validateSerialNumber(num, existing);
    if (err) {
      playSound('error');
      setStatusMsg({ type: 'err', text: err });
      return;
    }
    playSound('success');
    onUpdateSettings({ nextInvoiceNumber: num });
    setStatusMsg({ type: 'ok', text: `Prochaine facture : N° ${num}` });
  };

  const TABS: Array<{ key: TabKey; label: string }> = [
    { key: 'factures', label: `Factures (${data.invoices.length})` },
    { key: 'ouvriers', label: `Ouvriers (${allWorkers.length})` },
    { key: 'clients', label: `Clients (${data.clients.length})` },
    { key: 'stock', label: `Stock (${data.stock.length})` },
    { key: 'sauvegarde', label: 'Sauvegarde' },
  ];

  return (
    <div className="iron-bg min-h-screen pb-28 text-white">
      <SubPageHeader
        title="ARCHIVE & SAUVEGARDE"
        subtitle={`${data.invoices.length} facture(s) · ${allWorkers.length} ouvrier(s)`}
        onBack={onBack}
        right={
          <div className="flex items-center gap-2 no-print">
            <button
              type="button"
              onClick={() => {
                playSound('print');
                window.print();
              }}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-sky-300/35 bg-sky-500/20 px-3.5 text-xs font-semibold text-sky-100 whitespace-nowrap"
            >
              <Printer className="h-4 w-4 text-sky-300" />
              <span className="hidden sm:inline">Imprimer</span>
            </button>
            <button
              type="button"
              disabled={busyZip}
              onClick={handleDownloadFullArchive}
              className="glass-circle inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold text-white whitespace-nowrap"
            >
              <FolderDown className="h-4 w-4" />
              <span className="hidden sm:inline">{busyZip ? '...' : 'ZIP'}</span>
            </button>
          </div>
        }
      />

      <div className="mx-auto max-w-5xl px-4 sm:px-6 py-5">
        {(busyZip || busyPdf) && (
          <div className="no-print mb-4 flex items-center justify-center gap-3 glass-card rounded-2xl p-4">
            <LottieState kind="loading" size={44} className="mx-0" />
            <span className="text-sm font-semibold text-white">
              {busyZip ? 'Préparation du dossier Archive (.zip)…' : 'Génération du PDF…'}
            </span>
          </div>
        )}

        {statusMsg && (
          <div
            className={`no-print mb-4 rounded-2xl border px-4 py-3 text-sm font-semibold ${
              statusMsg.type === 'err'
                ? 'border-red-400/50 bg-red-500/18 text-red-200'
                : 'border-emerald-400/45 bg-emerald-500/16 text-emerald-200'
            }`}
          >
            {statusMsg.text}
          </div>
        )}

        {/* Top Selection Controls Bar — 3 required buttons */}
        <div className="no-print glass-card mb-4 rounded-[26px] p-3 sm:p-3.5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleSelectAll}
              className="inline-flex min-h-[42px] flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-full border border-white/22 bg-white/10 hover:bg-white/18 px-3.5 text-xs font-semibold text-white whitespace-nowrap"
            >
              <CheckSquare className="h-4 w-4 text-sky-300" />
              <span>Tout sélectionner</span>
            </button>

            <button
              type="button"
              onClick={handleDeselectAll}
              className="inline-flex min-h-[42px] flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-full border border-white/18 bg-white/6 hover:bg-white/14 px-3.5 text-xs font-semibold text-white/85 whitespace-nowrap"
            >
              <Square className="h-4 w-4 text-white/65" />
              <span>Tout désélectionner</span>
            </button>

            <button
              type="button"
              disabled={busyPdf}
              onClick={handleDownloadSelection}
              className={`inline-flex min-h-[42px] w-full sm:w-auto sm:ml-auto items-center justify-center gap-2 rounded-full border px-4 text-xs sm:text-sm font-semibold whitespace-nowrap transition ${
                totalSelected > 0
                  ? 'border-sky-300/60 bg-sky-500/30 hover:bg-sky-500/42 text-white shadow-[0_0_16px_rgba(56,189,248,0.28)]'
                  : 'border-white/15 bg-white/8 text-white/55'
              }`}
            >
              <Download className="h-4 w-4" />
              <span>
                Télécharger la sélection{totalSelected > 0 ? ` (${totalSelected})` : ''}
              </span>
            </button>
          </div>
        </div>

        {/* Scrollable Pill Tabs */}
        <div className="no-print glass-card flex gap-1.5 overflow-x-auto rounded-full p-1.5">
          {TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => {
                playSound('tick');
                setTab(t.key);
              }}
              className={`min-h-[42px] shrink-0 flex-1 rounded-full px-3.5 text-xs sm:text-sm font-semibold transition whitespace-nowrap ${
                tab === t.key
                  ? 'border border-white/25 bg-white/18 text-white'
                  : 'border border-transparent text-white/60 hover:text-white/90'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Printable full archive fallback view */}
        <div className="hidden print:block print-sheet">
          <h2 className="text-2xl font-bold border-b-2 border-black pb-2">
            {data.settings.company.name} — ARCHIVE COMPLÈTE ({formatDateFR(data.settings.activeDate)})
          </h2>
          <h3 className="mt-4 font-bold">Factures ({data.invoices.length})</h3>
          <table className="w-full border-collapse text-sm mt-2">
            <thead>
              <tr>
                <th className="border border-black p-1.5 text-left">N°</th>
                <th className="border border-black p-1.5 text-left">Date</th>
                <th className="border border-black p-1.5 text-left">Client</th>
                <th className="border border-black p-1.5 text-right">Total</th>
                <th className="border border-black p-1.5 text-right">Reste</th>
              </tr>
            </thead>
            <tbody>
              {sortedInvoices.map((inv) => (
                <tr key={inv.id}>
                  <td className="border border-black p-1.5">N° {inv.number}</td>
                  <td className="border border-black p-1.5">{formatDateFR(inv.date)}</td>
                  <td className="border border-black p-1.5">{inv.clientName}</td>
                  <td className="border border-black p-1.5 text-right font-mono">{formatMoneyDH(inv.totalAmount)}</td>
                  <td className="border border-black p-1.5 text-right font-mono">{formatMoneyDH(inv.remainingToPay)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <h3 className="mt-6 font-bold">Ouvriers ({allWorkers.length})</h3>
          <ul className="mt-2 space-y-1 text-sm">
            {allWorkers.map(({ worker: w, archived }) => (
              <li key={w.id}>
                <strong>{w.name}</strong> {archived ? '(Archivé)' : '(Actif)'} —{' '}
                {w.infos.map((i) => `${i.label}: ${i.value}`).join(' · ')}
              </li>
            ))}
          </ul>
        </div>

        <div className="no-print mt-5">
          {/* FACTURES TAB */}
          {tab === 'factures' && (
            <div className="space-y-3">
              {sortedInvoices.length === 0 ? (
                <div className="glass-card animate-card-pop rounded-[28px] p-10 text-center">
                  <LottieState kind="empty" size={96} />
                  <p className="mt-2 text-sm text-white/60">
                    Aucune facture dans l’historique.
                  </p>
                </div>
              ) : (
                sortedInvoices.map((inv, idx) => {
                  const checked = selInvoices.has(inv.id);
                  return (
                    <div
                      key={inv.id}
                      onClick={() => {
                        playSound('tick');
                        toggleId(setSelInvoices, inv.id);
                      }}
                      style={{ animationDelay: `${Math.min(idx * 40, 320)}ms` }}
                      className={`glass-card glass-shine animate-card-pop cursor-pointer flex flex-wrap items-center justify-between gap-3 rounded-[26px] p-4 sm:p-5 transition ${
                        checked ? 'border-sky-300/60 bg-sky-500/10' : ''
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <GlassCheckbox
                          checked={checked}
                          label={`Sélectionner facture N° ${inv.number}`}
                          onToggle={() => toggleId(setSelInvoices, inv.id)}
                        />
                        <div className="min-w-0">
                          <div className="text-base sm:text-lg font-semibold text-white truncate">
                            FACTURE N° {inv.number} — {inv.clientName}
                          </div>
                          <div className="text-xs text-white/60 font-mono">
                            {formatDateFR(inv.date)} · {inv.time} · {inv.paymentMode}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 ml-auto">
                        <div className="text-right mr-1">
                          <div className="font-mono text-sm sm:text-base font-bold text-white">
                            {formatMoneyDH(inv.totalAmount)}
                          </div>
                          <div
                            className={`font-mono text-xs font-semibold ${
                              inv.remainingToPay > 0 ? 'text-red-400' : 'text-emerald-300'
                            }`}
                          >
                            Reste : {formatMoneyDH(inv.remainingToPay)}
                          </div>
                        </div>

                        <button
                          type="button"
                          title="Télécharger PDF (1 page)"
                          aria-label={`Télécharger facture N° ${inv.number} en PDF`}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSingleInvoiceDownload(inv);
                          }}
                          className="glass-circle flex h-10 w-10 items-center justify-center rounded-full text-sky-300"
                        >
                          <Download className="h-4 w-4" />
                        </button>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            playSound('tick');
                            onOpenInvoice(inv);
                          }}
                          className="min-h-[38px] rounded-full border border-white/25 bg-white/14 hover:bg-white/22 px-3.5 text-xs font-semibold text-white"
                        >
                          Ouvrir
                        </button>

                        <button
                          type="button"
                          aria-label={`Supprimer facture N° ${inv.number}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            setDeleteInv(inv);
                          }}
                          className="flex h-10 w-10 items-center justify-center rounded-full text-red-400 hover:bg-red-500/20"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* OUVRIERS TAB (Active + Archived) */}
          {tab === 'ouvriers' && (
            <div className="space-y-3">
              {allWorkers.length === 0 ? (
                <div className="glass-card animate-card-pop rounded-[28px] p-10 text-center">
                  <LottieState kind="empty" size={96} />
                  <p className="mt-2 text-sm text-white/60">Aucun ouvrier enregistré.</p>
                </div>
              ) : (
                allWorkers.map(({ worker: w, archived }, idx) => {
                  const checked = selWorkers.has(w.id);
                  return (
                    <div
                      key={w.id}
                      onClick={() => {
                        playSound('tick');
                        toggleId(setSelWorkers, w.id);
                      }}
                      style={{ animationDelay: `${Math.min(idx * 40, 320)}ms` }}
                      className={`glass-card glass-shine animate-card-pop cursor-pointer rounded-[26px] p-4 sm:p-5 transition ${
                        checked ? 'border-sky-300/60 bg-sky-500/10' : ''
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <GlassCheckbox
                            checked={checked}
                            label={`Sélectionner ouvrier ${w.name}`}
                            onToggle={() => toggleId(setSelWorkers, w.id)}
                          />
                          <AvatarCircle name={w.name} photo={w.photo} sizeClass="h-11 w-11" />
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <h3 className="text-lg font-semibold text-white truncate">{w.name}</h3>
                              <span
                                className={`text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full border ${
                                  archived
                                    ? 'border-amber-300/40 bg-amber-500/15 text-amber-200'
                                    : 'border-emerald-300/40 bg-emerald-500/15 text-emerald-200'
                                }`}
                              >
                                {archived ? 'Archivé' : 'Actif'}
                              </span>
                            </div>
                            <div className="mt-0.5 flex flex-wrap gap-x-3 text-xs text-white/60">
                              {w.infos.slice(0, 3).map((inf) => (
                                <span key={inf.id}>
                                  <strong className="text-white/85">{inf.label}:</strong> {inf.value}
                                </span>
                              ))}
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          title="Télécharger PDF (1 page)"
                          aria-label={`Télécharger fiche ouvrier ${w.name} en PDF`}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSingleWorkerDownload(w);
                          }}
                          className="glass-circle flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sky-300"
                        >
                          <Download className="h-4 w-4" />
                        </button>
                      </div>
                      <div className="mt-2.5 pl-11 text-xs font-mono text-white/55">
                        Avance : {formatMoneyDH(w.avance)} · Paiements : {w.payments.length}
                        {archived && w.archivedAt ? ` · Archivé le ${formatDateFR(w.archivedAt)}` : ''}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* CLIENTS TAB */}
          {tab === 'clients' && (
            <div className="space-y-3">
              {data.clients.length === 0 ? (
                <div className="glass-card animate-card-pop rounded-[28px] p-10 text-center">
                  <LottieState kind="empty" size={96} />
                  <p className="mt-2 text-sm text-white/60">Aucun client enregistré.</p>
                </div>
              ) : (
                data.clients.map((client, idx) => {
                  const checked = selClients.has(client.id);
                  return (
                    <div
                      key={client.id}
                      onClick={() => {
                        playSound('tick');
                        toggleId(setSelClients, client.id);
                      }}
                      style={{ animationDelay: `${Math.min(idx * 40, 320)}ms` }}
                      className={`glass-card glass-shine animate-card-pop cursor-pointer flex flex-wrap items-center justify-between gap-3 rounded-[26px] p-4 sm:p-5 transition ${
                        checked ? 'border-sky-300/60 bg-sky-500/10' : ''
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <GlassCheckbox
                          checked={checked}
                          label={`Sélectionner client ${client.name}`}
                          onToggle={() => toggleId(setSelClients, client.id)}
                        />
                        <AvatarCircle name={client.name} sizeClass="h-11 w-11" />
                        <div className="min-w-0">
                          <h3 className="text-lg font-semibold text-white truncate">{client.name}</h3>
                          <div className="text-xs font-mono text-white/60">
                            {client.phone || 'Sans téléphone'}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 ml-auto">
                        <div className="text-right">
                          <div className="text-xs font-mono text-emerald-300">
                            Avance : {formatMoneyDH(client.avance)}
                          </div>
                          <div
                            className={`text-xs font-mono font-semibold ${
                              client.credit > 0 ? 'text-red-400' : 'text-white/65'
                            }`}
                          >
                            Crédit : {formatMoneyDH(client.credit)}
                          </div>
                        </div>

                        <button
                          type="button"
                          title="Télécharger PDF (1 page)"
                          aria-label={`Télécharger fiche client ${client.name} en PDF`}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSingleClientDownload(client);
                          }}
                          className="glass-circle flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sky-300"
                        >
                          <Download className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* STOCK TAB */}
          {tab === 'stock' && (
            <div className="space-y-3">
              {data.stock.length === 0 ? (
                <div className="glass-card animate-card-pop rounded-[28px] p-10 text-center">
                  <LottieState kind="empty" size={96} />
                  <p className="mt-2 text-sm text-white/60">Aucun produit en stock.</p>
                </div>
              ) : (
                data.stock.map((item, idx) => {
                  const checked = selStock.has(item.id);
                  const reste = Math.round((item.entree - item.sortie) * 100) / 100;
                  const isEmpty = reste <= 0;
                  return (
                    <div
                      key={item.id}
                      onClick={() => {
                        playSound('tick');
                        toggleId(setSelStock, item.id);
                      }}
                      style={{ animationDelay: `${Math.min(idx * 40, 320)}ms` }}
                      className={`glass-card glass-shine animate-card-pop cursor-pointer flex flex-wrap items-center justify-between gap-3 rounded-[26px] p-4 sm:p-5 transition ${
                        checked
                          ? 'border-sky-300/60 bg-sky-500/10'
                          : isEmpty
                            ? 'border-amber-400/55 bg-amber-500/12'
                            : ''
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <GlassCheckbox
                          checked={checked}
                          label={`Sélectionner produit ${item.name}`}
                          onToggle={() => toggleId(setSelStock, item.id)}
                        />
                        <div className="glass-circle h-12 w-12 shrink-0 overflow-hidden rounded-xl flex items-center justify-center">
                          {item.photo ? (
                            <img src={item.photo} alt={item.name} className="h-full w-full object-cover" />
                          ) : (
                            <Package className="h-5 w-5 text-white/65" strokeWidth={1.5} />
                          )}
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-lg font-semibold text-white truncate">{item.name}</h3>
                          <div className="flex items-center gap-2 text-xs font-mono text-white/65">
                            <span>E: {item.entree}</span>
                            <span>S: {item.sortie}</span>
                            {isEmpty && (
                              <span className="inline-flex items-center gap-0.5 text-amber-300 font-semibold">
                                <AlertTriangle className="h-3 w-3" />
                                Épuisé
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 ml-auto">
                        <div className="text-right">
                          <div className="text-[11px] text-white/55">Reste</div>
                          <div
                            className={`font-mono text-base font-bold ${
                              isEmpty ? 'text-amber-300' : 'text-white'
                            }`}
                          >
                            {reste} {item.unit}
                          </div>
                        </div>

                        <button
                          type="button"
                          title="Télécharger PDF (1 page)"
                          aria-label={`Télécharger produit stock ${item.name} en PDF`}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSingleStockDownload(item);
                          }}
                          className="glass-circle flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sky-300"
                        >
                          <Download className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* SAUVEGARDE TAB — keeps all existing ZIP / HTML / JSON / Import / Date / Serial controls */}
          {tab === 'sauvegarde' && (
            <div className="space-y-4">
              <div className="glass-card animate-card-pop rounded-[28px] p-5 space-y-3">
                <h2 className="text-lg font-semibold text-white">
                  Télécharger le dossier complet
                </h2>
                <p className="text-xs text-white/65">
                  Télécharge toutes vos factures, fiches d'ouvriers archivés, clients, stock et sauvegarde dans un seul dossier ZIP sur votre téléphone.
                </p>
                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    disabled={busyZip}
                    onClick={handleDownloadFullArchive}
                    className="inline-flex min-h-[46px] items-center gap-2 rounded-2xl border border-white/28 bg-white/16 hover:bg-white/24 px-5 text-sm font-semibold text-white"
                  >
                    <FolderDown className="h-4 w-4" />
                    <span>{busyZip ? 'Préparation…' : 'Archive (zip)'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playSound('download');
                      downloadTextFile(
                        buildArchiveSummaryHtml(data),
                        `Archive_Complete_${data.settings.activeDate}.html`
                      );
                    }}
                    className="inline-flex min-h-[46px] items-center gap-2 rounded-2xl border border-white/18 bg-white/8 hover:bg-white/14 px-5 text-sm font-semibold text-white"
                  >
                    <Download className="h-4 w-4" />
                    <span>Résumé HTML</span>
                  </button>
                </div>
              </div>

              <div className="glass-card animate-card-pop rounded-[28px] p-5 space-y-3" style={{ animationDelay: '60ms' }}>
                <h2 className="text-lg font-semibold text-white">
                  Sauvegarde (changer de téléphone)
                </h2>
                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={handleExportJson}
                    className="inline-flex min-h-[46px] items-center gap-2 rounded-2xl border border-sky-300/35 bg-sky-500/20 hover:bg-sky-500/30 px-5 text-sm font-semibold text-sky-100"
                  >
                    <Download className="h-4 w-4 text-sky-300" />
                    <span>Exporter sauvegarde (json)</span>
                  </button>
                  <input
                    ref={fileRef}
                    type="file"
                    accept="application/json,.json"
                    onChange={handleImportFile}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      playSound('tick');
                      fileRef.current?.click();
                    }}
                    className="inline-flex min-h-[46px] items-center gap-2 rounded-2xl border border-white/22 bg-white/10 hover:bg-white/16 px-5 text-sm font-semibold text-white"
                  >
                    <Upload className="h-4 w-4" />
                    <span>Importer sauvegarde</span>
                  </button>
                </div>
              </div>

              <div className="glass-card animate-card-pop rounded-[28px] p-5 space-y-4" style={{ animationDelay: '120ms' }}>
                <h2 className="text-lg font-semibold text-white">
                  Date & Numéro de série
                </h2>
                <div className="flex flex-wrap items-end gap-3">
                  <div className="flex-1 min-w-[180px]">
                    <label className="text-xs font-semibold text-white/70">Date active (max 31/12/2027)</label>
                    <input
                      type="date"
                      max={MAX_DATE_ISO}
                      value={dateInput}
                      onChange={(e) => setDateInput(e.target.value)}
                      className="glass-input mt-1 min-h-[46px] w-full rounded-xl px-3 font-mono text-sm"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleSaveDate}
                    className="min-h-[46px] rounded-xl border border-white/25 bg-white/16 hover:bg-white/24 px-5 text-sm font-semibold text-white"
                  >
                    Valider la date
                  </button>
                </div>

                <div className="flex flex-wrap items-end gap-3">
                  <div className="flex-1 min-w-[180px]">
                    <label className="text-xs font-semibold text-white/70">Prochain N° de Facture</label>
                    <input
                      type="number"
                      min="1"
                      value={serialInput}
                      onChange={(e) => setSerialInput(e.target.value)}
                      className="glass-input mt-1 min-h-[46px] w-full rounded-xl px-3 font-mono text-sm"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleSaveSerial}
                    className="min-h-[46px] rounded-xl border border-white/25 bg-white/16 hover:bg-white/24 px-5 text-sm font-semibold text-white"
                  >
                    Valider N°
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={!!deleteInv}
        message={
          deleteInv
            ? `Voulez-vous vraiment supprimer la FACTURE N° ${deleteInv.number} ?`
            : ''
        }
        onCancel={() => setDeleteInv(null)}
        onConfirm={() => {
          if (deleteInv) {
            onDeleteInvoice(deleteInv.id);
            setSelInvoices((prev) => {
              const next = new Set(prev);
              next.delete(deleteInv.id);
              return next;
            });
          }
          setDeleteInv(null);
        }}
      />
    </div>
  );
}
