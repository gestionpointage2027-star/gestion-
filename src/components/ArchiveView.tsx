import { useRef, useState } from 'react';
import {
  Archive,
  Download,
  FileText,
  FolderDown,
  Printer,
  Trash2,
  Upload,
} from 'lucide-react';
import type { AppData, Invoice } from '../types';
import { SubPageHeader } from './SubPageHeader';
import { ConfirmDialog } from './ConfirmDialog';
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

type TabKey = 'factures' | 'ouvriers' | 'sauvegarde';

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
  const [deleteInv, setDeleteInv] = useState<Invoice | null>(null);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [serialInput, setSerialInput] = useState(String(data.settings.nextInvoiceNumber));
  const [dateInput, setDateInput] = useState(data.settings.activeDate);
  const fileRef = useRef<HTMLInputElement | null>(null);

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

  const sortedInvoices = [...data.invoices].sort((a, b) => b.number - a.number);

  return (
    <div className="min-h-screen bg-[#eef1f5] dark:bg-[#0f141c] pb-20">
      <SubPageHeader
        title="ARCHIVE"
        subtitle={`${data.invoices.length} facture(s) · ${data.archivedWorkers.length} ouvrier(s)`}
        onBack={onBack}
        right={
          <div className="flex items-center gap-2 no-print">
            <button
              type="button"
              onClick={() => {
                playSound('print');
                window.print();
              }}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl bg-blue-600 hover:bg-blue-700 px-3.5 py-2 text-sm font-bold text-white whitespace-nowrap"
            >
              <Printer className="h-4 w-4" />
              <span className="hidden sm:inline">Imprimer tout</span>
            </button>
            <button
              type="button"
              disabled={busyZip}
              onClick={handleDownloadFullArchive}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl bg-slate-900 hover:bg-slate-800 px-3.5 py-2 text-sm font-bold text-white whitespace-nowrap"
            >
              <FolderDown className="h-4 w-4" />
              <span className="hidden sm:inline">{busyZip ? '...' : 'Télécharger tout'}</span>
            </button>
          </div>
        }
      />

      <div className="mx-auto max-w-5xl px-4 sm:px-6 py-5">
        {statusMsg && (
          <div
            className={`no-print mb-4 rounded-2xl px-4 py-3 text-sm font-bold ${
              statusMsg.type === 'err'
                ? 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-200'
                : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200'
            }`}
          >
            {statusMsg.text}
          </div>
        )}

        {/* Tabs */}
        <div className="no-print grid grid-cols-3 gap-2 rounded-2xl bg-white dark:bg-[#1a2230] p-1.5 shadow-sm">
          {(
            [
              { key: 'factures', label: `Factures (${data.invoices.length})` },
              { key: 'ouvriers', label: `Ouvriers (${data.archivedWorkers.length})` },
              { key: 'sauvegarde', label: 'Sauvegarde' },
            ] as Array<{ key: TabKey; label: string }>
          ).map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => {
                playSound('tick');
                setTab(t.key);
              }}
              className={`min-h-[46px] rounded-xl text-sm sm:text-base font-bold transition ${
                tab === t.key
                  ? 'bg-slate-900 dark:bg-amber-600 text-white'
                  : 'text-slate-600 dark:text-slate-300'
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
          <h3 className="mt-6 font-bold">Ouvriers archivés ({data.archivedWorkers.length})</h3>
          <ul className="mt-2 space-y-1 text-sm">
            {data.archivedWorkers.map((w) => (
              <li key={w.id}>
                <strong>{w.name}</strong> — {w.infos.map((i) => `${i.label}: ${i.value}`).join(' · ')}
              </li>
            ))}
          </ul>
        </div>

        {/* Interactive Tab Content */}
        <div className="no-print mt-5">
          {tab === 'factures' && (
            <div className="space-y-3">
              {sortedInvoices.length === 0 ? (
                <div className="rounded-3xl bg-white dark:bg-[#1a2230] p-10 text-center shadow-sm">
                  <FileText className="mx-auto h-12 w-12 text-slate-400" />
                  <p className="mt-3 text-base text-slate-500">Aucune facture dans l’historique.</p>
                </div>
              ) : (
                sortedInvoices.map((inv) => (
                  <div
                    key={inv.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-white dark:bg-[#1a2230] p-5 shadow-sm"
                  >
                    <div>
                      <div className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                        FACTURE N° {inv.number} — {inv.clientName}
                      </div>
                      <div className="text-sm text-slate-500 dark:text-slate-400 font-mono">
                        {formatDateFR(inv.date)} · {inv.time} · {inv.paymentMode}
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <div className="font-mono text-lg font-bold text-slate-900 dark:text-white">
                          {formatMoneyDH(inv.totalAmount)}
                        </div>
                        <div
                          className={`font-mono text-sm font-bold ${
                            inv.remainingToPay > 0
                              ? 'text-red-600 dark:text-red-400'
                              : 'text-emerald-700 dark:text-emerald-400'
                          }`}
                        >
                          Reste : {formatMoneyDH(inv.remainingToPay)}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          playSound('tick');
                          onOpenInvoice(inv);
                        }}
                        className="min-h-[44px] rounded-2xl bg-blue-600 hover:bg-blue-700 px-4 text-sm font-bold text-white"
                      >
                        Ouvrir
                      </button>

                      <button
                        type="button"
                        aria-label={`Supprimer facture N° ${inv.number}`}
                        onClick={() => setDeleteInv(inv)}
                        className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-2xl text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30"
                      >
                        <Trash2 className="h-5 w-5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'ouvriers' && (
            <div className="space-y-3">
              {data.archivedWorkers.length === 0 ? (
                <div className="rounded-3xl bg-white dark:bg-[#1a2230] p-10 text-center shadow-sm">
                  <Archive className="mx-auto h-12 w-12 text-slate-400" />
                  <p className="mt-3 text-base text-slate-500">Aucun ouvrier archivé.</p>
                </div>
              ) : (
                data.archivedWorkers.map((w) => (
                  <div
                    key={w.id}
                    className="rounded-3xl bg-white dark:bg-[#1a2230] p-5 shadow-sm"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
                        {w.name}
                      </h3>
                      <span className="text-sm font-mono text-slate-500 dark:text-slate-400">
                        Archivé le {w.archivedAt ? formatDateFR(w.archivedAt) : '-'}
                      </span>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-600 dark:text-slate-300">
                      {w.infos.map((inf) => (
                        <span key={inf.id}>
                          <strong>{inf.label}:</strong> {inf.value}
                        </span>
                      ))}
                    </div>
                    <div className="mt-2 text-sm font-mono text-slate-500 dark:text-slate-400">
                      Avance : {formatMoneyDH(w.avance)} · Paiements : {w.payments.length}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'sauvegarde' && (
            <div className="space-y-4">
              {/* Full folder ZIP + HTML summary */}
              <div className="rounded-3xl bg-white dark:bg-[#1a2230] p-5 shadow-sm space-y-3">
                <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                  Télécharger le dossier complet
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  Télécharge toutes vos factures, fiches d'ouvriers archivés, clients, stock et sauvegarde dans un seul dossier ZIP sur votre téléphone.
                </p>
                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    disabled={busyZip}
                    onClick={handleDownloadFullArchive}
                    className="inline-flex min-h-[48px] items-center gap-2 rounded-2xl bg-slate-900 dark:bg-amber-600 px-5 font-bold text-white"
                  >
                    <FolderDown className="h-5 w-5" />
                    <span>{busyZip ? 'Préparation…' : 'Télécharger Archive (.zip)'}</span>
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
                    className="inline-flex min-h-[48px] items-center gap-2 rounded-2xl bg-slate-200 dark:bg-slate-800 px-5 font-bold text-slate-900 dark:text-white"
                  >
                    <Download className="h-5 w-5" />
                    <span>Résumé HTML</span>
                  </button>
                </div>
              </div>

              {/* Transfer to new phone (Backup JSON) */}
              <div className="rounded-3xl bg-white dark:bg-[#1a2230] p-5 shadow-sm space-y-3">
                <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                  Sauvegarde (changer de téléphone)
                </h2>
                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={handleExportJson}
                    className="inline-flex min-h-[48px] items-center gap-2 rounded-2xl bg-emerald-600 hover:bg-emerald-700 px-5 font-bold text-white"
                  >
                    <Download className="h-5 w-5" />
                    <span>Exporter sauvegarde (.json)</span>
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
                    className="inline-flex min-h-[48px] items-center gap-2 rounded-2xl bg-blue-600 hover:bg-blue-700 px-5 font-bold text-white"
                  >
                    <Upload className="h-5 w-5" />
                    <span>Importer sauvegarde</span>
                  </button>
                </div>
              </div>

              {/* Date & Serial Number validation controls */}
              <div className="rounded-3xl bg-white dark:bg-[#1a2230] p-5 shadow-sm space-y-4">
                <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                  Date & Numéro de série
                </h2>
                <div className="flex flex-wrap items-end gap-3">
                  <div className="flex-1 min-w-[180px]">
                    <label className="text-sm font-semibold">Date active (max 31/12/2027)</label>
                    <input
                      type="date"
                      max={MAX_DATE_ISO}
                      value={dateInput}
                      onChange={(e) => setDateInput(e.target.value)}
                      className="mt-1 min-h-[48px] w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 font-mono"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleSaveDate}
                    className="min-h-[48px] rounded-xl bg-slate-900 dark:bg-slate-700 px-5 font-bold text-white"
                  >
                    Valider la date
                  </button>
                </div>

                <div className="flex flex-wrap items-end gap-3">
                  <div className="flex-1 min-w-[180px]">
                    <label className="text-sm font-semibold">Prochain N° de Facture</label>
                    <input
                      type="number"
                      min="1"
                      value={serialInput}
                      onChange={(e) => setSerialInput(e.target.value)}
                      className="mt-1 min-h-[48px] w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 font-mono"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleSaveSerial}
                    className="min-h-[48px] rounded-xl bg-slate-900 dark:bg-slate-700 px-5 font-bold text-white"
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
          if (deleteInv) onDeleteInvoice(deleteInv.id);
          setDeleteInv(null);
        }}
      />
    </div>
  );
}
