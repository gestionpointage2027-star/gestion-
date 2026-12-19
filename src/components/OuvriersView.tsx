import { useState } from 'react';
import {
  Banknote,
  ChevronLeft,
  ChevronRight,
  FileText,
  Plus,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import type { AttendanceCode, InfoField, Worker } from '../types';
import { SubPageHeader } from './SubPageHeader';
import { PrintDownloadBar } from './PrintDownloadBar';
import { ConfirmDialog } from './ConfirmDialog';
import {
  formatDateFR,
  formatMoneyDH,
  formatMonthYearFR,
  makeId,
} from '../utils/date';
import { getWorkerMonthSummary } from '../utils/storage';
import { buildWorkerHtml, downloadTextFile } from '../utils/export';
import { playSound } from '../utils/sounds';

interface OuvriersViewProps {
  workers: Worker[];
  activeDate: string;
  companyName: string;
  onBack: () => void;
  onAdd: (worker: Worker) => void;
  onUpdate: (worker: Worker) => void;
  onArchiveAndDelete: (id: string) => void;
}

const ATTENDANCE_OPTIONS: Array<{ code: AttendanceCode; label: string }> = [
  { code: '', label: '-' },
  { code: '0', label: '0 Ghayeb' },
  { code: '4', label: '4h' },
  { code: '8', label: '8h' },
  { code: '8.4', label: '8,4h' },
  { code: '16', label: '16h' },
];

export function OuvriersView({
  workers,
  activeDate,
  companyName,
  onBack,
  onAdd,
  onUpdate,
  onArchiveAndDelete,
}: OuvriersViewProps) {
  const [initY, initM] = activeDate.split('-').map(Number);
  const [year, setYear] = useState(initY);
  const [monthIndex, setMonthIndex] = useState(initM - 1);

  const [showAdd, setShowAdd] = useState(false);
  const [newName, setNewName] = useState('');
  const [newInfos, setNewInfos] = useState<InfoField[]>([
    { id: makeId('inf'), label: 'Salaire', value: '' },
  ]);

  const [moneyWorkerId, setMoneyWorkerId] = useState<string | null>(null);
  const [payAmountInput, setPayAmountInput] = useState('');
  const [sheetWorkerId, setSheetWorkerId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Worker | null>(null);

  const moneyWorker = workers.find((w) => w.id === moneyWorkerId) ?? null;
  const sheetWorker = workers.find((w) => w.id === sheetWorkerId) ?? null;

  const shiftMonth = (delta: number) => {
    playSound('tick');
    const dt = new Date(year, monthIndex + delta, 1);
    setYear(dt.getFullYear());
    setMonthIndex(dt.getMonth());
  };

  const handleAddWorker = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newName.trim();
    if (!clean) {
      playSound('error');
      return;
    }
    const validInfos = newInfos.filter((i) => i.label.trim() || i.value.trim());
    const worker: Worker = {
      id: makeId('wrk'),
      name: clean,
      infos: validInfos,
      attendance: {},
      avance: 0,
      payments: [],
      createdAt: activeDate,
    };
    onAdd(worker);
    playSound('success');
    setNewName('');
    setNewInfos([{ id: makeId('inf'), label: 'Salaire', value: '' }]);
    setShowAdd(false);
  };

  const handleSetAttendance = (worker: Worker, dateISO: string, code: AttendanceCode) => {
    const next: Worker = {
      ...worker,
      attendance: {
        ...worker.attendance,
        [dateISO]: code,
      },
    };
    onUpdate(next);
    if (code === '0') {
      playSound('error');
    } else if (code !== '') {
      playSound('success');
    } else {
      playSound('tick');
    }
  };

  const handlePayWorker = (worker: Worker) => {
    const amt = Number(payAmountInput.replace(',', '.'));
    if (!Number.isFinite(amt) || amt <= 0) {
      playSound('error');
      return;
    }
    const next: Worker = {
      ...worker,
      payments: [
        ...worker.payments,
        {
          id: makeId('pay'),
          date: activeDate,
          amount: amt,
          note: 'Paiement',
        },
      ],
    };
    onUpdate(next);
    playSound('cash');
    setPayAmountInput('');
  };

  const handleDownloadWorker = (worker: Worker) => {
    const html = buildWorkerHtml(worker, year, monthIndex, activeDate, companyName);
    downloadTextFile(
      html,
      `Ouvrier_${worker.name.replace(/\s+/g, '_')}_${year}-${String(monthIndex + 1).padStart(2, '0')}.html`
    );
  };

  // Individual Printable Sheet View
  if (sheetWorker) {
    const summary = getWorkerMonthSummary(sheetWorker, year, monthIndex);
    return (
      <div className="min-h-screen bg-[#eef1f5] dark:bg-[#0f141c] pb-16">
        <SubPageHeader
          title={`FICHE — ${sheetWorker.name}`}
          subtitle={formatMonthYearFR(year, monthIndex)}
          onBack={() => setSheetWorkerId(null)}
          right={
            <PrintDownloadBar
              onDownload={() => handleDownloadWorker(sheetWorker)}
            />
          }
        />
        <div className="mx-auto max-w-3xl px-4 py-6">
          <div className="print-sheet rounded-3xl bg-white dark:bg-[#1a2230] p-6 sm:p-8 shadow-md">
            <div className="flex items-start justify-between gap-4 border-b-2 border-slate-900 dark:border-slate-200 pb-4">
              <div>
                <h2 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
                  {companyName}
                </h2>
                <h3 className="text-xl font-bold text-slate-800 dark:text-slate-100">
                  FICHE OUVRIER — {sheetWorker.name}
                </h3>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  {formatMonthYearFR(year, monthIndex)}
                </p>
              </div>
              <div className="text-right text-sm text-slate-600 dark:text-slate-300">
                Date : <strong>{formatDateFR(activeDate)}</strong>
              </div>
            </div>

            {sheetWorker.infos.length > 0 && (
              <div className="mt-5">
                <h4 className="font-bold text-slate-900 dark:text-white">Informations</h4>
                <div className="mt-2 divide-y divide-slate-200 dark:divide-slate-700 border border-slate-200 dark:border-slate-700 rounded-xl">
                  {sheetWorker.infos.map((inf) => (
                    <div key={inf.id} className="flex justify-between px-4 py-2 text-sm">
                      <span className="font-semibold text-slate-700 dark:text-slate-300">{inf.label}</span>
                      <span className="text-slate-900 dark:text-white">{inf.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="rounded-xl border border-slate-300 dark:border-slate-700 p-3">
                <div className="text-xs text-slate-500 dark:text-slate-400">TOTAL JOURS</div>
                <div className="font-mono tabular-nums text-2xl font-bold text-emerald-700 dark:text-emerald-400">
                  {summary.presentDays} j
                </div>
              </div>
              <div className="rounded-xl border border-slate-300 dark:border-slate-700 p-3">
                <div className="text-xs text-slate-500 dark:text-slate-400">ABSENCES</div>
                <div className="font-mono tabular-nums text-2xl font-bold text-red-600 dark:text-red-400">
                  {summary.absentDays} j
                </div>
              </div>
              <div className="rounded-xl border border-slate-300 dark:border-slate-700 p-3">
                <div className="text-xs text-slate-500 dark:text-slate-400">TOTAL HEURES</div>
                <div className="font-mono tabular-nums text-2xl font-bold text-slate-900 dark:text-white">
                  {summary.totalHours} h
                </div>
              </div>
              <div className="rounded-xl border border-slate-300 dark:border-slate-700 p-3">
                <div className="text-xs text-slate-500 dark:text-slate-400">SALAIRE / JOUR</div>
                <div className="font-mono tabular-nums text-xl font-bold text-slate-900 dark:text-white">
                  {formatMoneyDH(summary.dailyRate)}
                </div>
              </div>
            </div>

            <div className="mt-5 rounded-xl border-2 border-slate-900 dark:border-slate-200 p-4 space-y-2 text-base">
              <div className="flex justify-between">
                <span>Salaire calculé ({summary.equivalentDays} j)</span>
                <strong className="font-mono tabular-nums">{formatMoneyDH(summary.earnedSalary)}</strong>
              </div>
              <div className="flex justify-between">
                <span>Avance</span>
                <span className="font-mono tabular-nums">- {formatMoneyDH(sheetWorker.avance)}</span>
              </div>
              <div className="flex justify-between">
                <span>Payé ce mois</span>
                <span className="font-mono tabular-nums">- {formatMoneyDH(summary.paidThisMonth)}</span>
              </div>
              <div className="flex justify-between border-t border-slate-300 dark:border-slate-600 pt-2 text-lg font-bold">
                <span>{summary.balance < 0 ? 'TROP PERÇU (Avance en plus)' : 'RESTE À PAYER'}</span>
                <span
                  className={`font-mono tabular-nums ${
                    summary.balance < 0
                      ? 'text-red-600 dark:text-red-400'
                      : 'text-emerald-700 dark:text-emerald-400'
                  }`}
                >
                  {formatMoneyDH(Math.abs(summary.balance))}
                </span>
              </div>
            </div>

            {/* Monthly Grid */}
            <h4 className="mt-6 font-bold text-slate-900 dark:text-white">
              Pointage détaillé — {formatMonthYearFR(year, monthIndex)}
            </h4>
            <div className="mt-3 grid grid-cols-4 sm:grid-cols-7 gap-2">
              {summary.days.map((d) => {
                const code = sheetWorker.attendance[d.iso] ?? '';
                const isAbs = code === '0';
                const isPres = code !== '' && code !== '0';
                return (
                  <div
                    key={d.iso}
                    className={`rounded-lg border p-2 text-center text-xs ${
                      isAbs
                        ? 'border-red-400 bg-red-50 text-red-800 dark:bg-red-900/40 dark:text-red-200'
                        : isPres
                          ? 'border-emerald-400 bg-emerald-50 text-emerald-900 dark:bg-emerald-900/40 dark:text-emerald-200'
                          : 'border-slate-200 dark:border-slate-700 text-slate-500'
                    }`}
                  >
                    <div className="font-bold">
                      {d.weekday} {d.day}
                    </div>
                    <div className="mt-0.5 font-mono font-bold">
                      {code === '' ? '-' : code === '0' ? 'Ghayeb' : code === '8.4' ? '8,4h' : `${code}h`}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-8 grid grid-cols-2 border-2 border-slate-900 dark:border-slate-200">
              <div className="h-28 p-3 text-sm font-bold text-slate-900 dark:text-white">
                Signature de l'entreprise
              </div>
              <div className="h-28 border-l-2 border-slate-900 dark:border-slate-200 p-3 text-sm font-bold text-slate-900 dark:text-white">
                Signature de l'ouvrier
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#eef1f5] dark:bg-[#0f141c] pb-16">
      <SubPageHeader
        title="POINTAGE"
        subtitle={`Ouvriers · ${formatMonthYearFR(year, monthIndex)}`}
        onBack={onBack}
        right={
          <button
            type="button"
            onClick={() => {
              playSound('tick');
              setShowAdd((v) => !v);
            }}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl bg-amber-600 hover:bg-amber-500 px-4 py-2 text-sm font-bold text-white active:scale-95 transition whitespace-nowrap"
          >
            <UserPlus className="h-5 w-5" />
            <span>Ajouter</span>
          </button>
        }
      />

      <div className="mx-auto max-w-5xl px-4 sm:px-6 py-5">
        {/* Month Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-3 no-print">
          <div className="flex items-center gap-2 rounded-2xl bg-white dark:bg-[#1a2230] p-1.5 shadow-sm">
            <button
              type="button"
              onClick={() => shiftMonth(-1)}
              aria-label="Mois précédent"
              className="flex h-11 w-11 items-center justify-center rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <span className="px-3 font-display text-2xl font-bold text-slate-900 dark:text-white min-w-[160px] text-center">
              {formatMonthYearFR(year, monthIndex)}
            </span>
            <button
              type="button"
              onClick={() => shiftMonth(1)}
              aria-label="Mois suivant"
              className="flex h-11 w-11 items-center justify-center rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>
          <div className="text-sm text-slate-600 dark:text-slate-400">
            Date active : <strong className="font-mono">{formatDateFR(activeDate)}</strong>
          </div>
        </div>

        {/* Add Worker Form */}
        {showAdd && (
          <form
            onSubmit={handleAddWorker}
            className="mt-5 rounded-3xl bg-white dark:bg-[#1a2230] p-5 shadow-md border border-slate-200 dark:border-slate-800 no-print"
          >
            <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
              Nouvel ouvrier
            </h2>
            <div className="mt-3">
              <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Nom</label>
              <input
                type="text"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Nom de l'ouvrier"
                className="mt-1 min-h-[48px] w-full rounded-2xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-4 text-base text-slate-900 dark:text-white"
              />
            </div>

            <div className="mt-4">
              <div className="flex items-center justify-between">
                <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                  Informations (Salaire, Téléphone, Poste…)
                </label>
                <button
                  type="button"
                  onClick={() => {
                    playSound('tick');
                    setNewInfos((prev) => [...prev, { id: makeId('inf'), label: '', value: '' }]);
                  }}
                  className="inline-flex min-h-[38px] items-center gap-1 rounded-xl bg-slate-100 dark:bg-slate-800 px-3 text-sm font-semibold text-slate-800 dark:text-slate-100"
                >
                  <Plus className="h-4 w-4" />
                  Ajouter info
                </button>
              </div>
              <div className="mt-2 space-y-2">
                {newInfos.map((inf, idx) => (
                  <div key={inf.id} className="grid grid-cols-1 sm:grid-cols-[1fr_1.4fr_auto] gap-2">
                    <input
                      type="text"
                      placeholder="Nom de l'info (ex: Salaire)"
                      value={inf.label}
                      onChange={(e) =>
                        setNewInfos((prev) =>
                          prev.map((row, i) => (i === idx ? { ...row, label: e.target.value } : row))
                        )
                      }
                      className="min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 text-base"
                    />
                    <input
                      type="text"
                      placeholder="Valeur (ex: 110 DH par jour)"
                      value={inf.value}
                      onChange={(e) =>
                        setNewInfos((prev) =>
                          prev.map((row, i) => (i === idx ? { ...row, value: e.target.value } : row))
                        )
                      }
                      className="min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 text-base"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        playSound('remove');
                        setNewInfos((prev) => prev.filter((_, i) => i !== idx));
                      }}
                      aria-label="Retirer cette ligne"
                      className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30"
                    >
                      <X className="h-5 w-5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-3">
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

        {/* Workers List */}
        {workers.length === 0 ? (
          <div className="mt-8 rounded-3xl bg-white dark:bg-[#1a2230] p-10 text-center shadow-sm">
            <UserPlus className="mx-auto h-12 w-12 text-slate-400" />
            <h2 className="mt-3 font-display text-3xl font-bold text-slate-900 dark:text-white">
              Aucun ouvrier enregistré
            </h2>
            <p className="mt-2 text-base text-slate-500 dark:text-slate-400">
              Ajoutez vos ouvriers et leur salaire dans leurs informations.
            </p>
          </div>
        ) : (
          <div className="mt-5 space-y-5">
            {workers.map((worker) => {
              const summary = getWorkerMonthSummary(worker, year, monthIndex);
              const todayCode = worker.attendance[activeDate] ?? '';
              const isTodayPresent = todayCode !== '' && todayCode !== '0';
              const isTodayAbsent = todayCode === '0';

              return (
                <div
                  key={worker.id}
                  className={`rounded-3xl p-5 shadow-sm border transition-colors ${
                    isTodayAbsent
                      ? 'bg-red-50/70 dark:bg-red-950/30 border-red-300 dark:border-red-800'
                      : isTodayPresent
                        ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-800'
                        : 'bg-white dark:bg-[#1a2230] border-transparent'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
                        {worker.name}
                      </h3>
                      <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-sm text-slate-600 dark:text-slate-300">
                        {worker.infos.map((inf) => (
                          <span key={inf.id}>
                            <strong>{inf.label}:</strong> {inf.value}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 no-print">
                      {/* Money icon */}
                      <button
                        type="button"
                        aria-label={`Paiement ${worker.name}`}
                        title="Salaire & Avance"
                        onClick={() => {
                          playSound('cash');
                          setPayAmountInput('');
                          setMoneyWorkerId(worker.id);
                        }}
                        className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white active:scale-95 transition"
                      >
                        <Banknote className="h-5 w-5" />
                      </button>

                      {/* Individual sheet */}
                      <button
                        type="button"
                        aria-label={`Fiche ${worker.name}`}
                        title="Fiche imprimable"
                        onClick={() => {
                          playSound('tick');
                          setSheetWorkerId(worker.id);
                        }}
                        className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-2xl bg-blue-600 hover:bg-blue-700 text-white active:scale-95 transition"
                      >
                        <FileText className="h-5 w-5" />
                      </button>

                      {/* Delete -> Archive */}
                      <button
                        type="button"
                        aria-label={`Archiver ${worker.name}`}
                        title="Archiver / Supprimer"
                        onClick={() => setDeleteTarget(worker)}
                        className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-2xl text-red-600 hover:bg-red-100 dark:hover:bg-red-900/40"
                      >
                        <Trash2 className="h-5 w-5" />
                      </button>
                    </div>
                  </div>

                  {/* Totals */}
                  <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm sm:text-base border-y border-slate-200 dark:border-slate-700/80 py-2.5">
                    <span>
                      TOTAL JOURS : <strong className="font-mono tabular-nums text-emerald-700 dark:text-emerald-400">{summary.presentDays}</strong>
                    </span>
                    <span>
                      TOTAL HEURES : <strong className="font-mono tabular-nums text-slate-900 dark:text-white">{summary.totalHours} h</strong>
                    </span>
                    <span>
                      Absences : <strong className="font-mono tabular-nums text-red-600 dark:text-red-400">{summary.absentDays}</strong>
                    </span>
                    <span>
                      Reste : <strong className="font-mono tabular-nums">{formatMoneyDH(summary.balance)}</strong>
                    </span>
                  </div>

                  {/* Quick Today Attendance */}
                  <div className="mt-4">
                    <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      Pointage du {formatDateFR(activeDate)}
                    </div>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {ATTENDANCE_OPTIONS.map((opt) => {
                        const active = todayCode === opt.code;
                        return (
                          <button
                            key={opt.label}
                            type="button"
                            onClick={() => handleSetAttendance(worker, activeDate, opt.code)}
                            className={`min-h-[44px] rounded-xl px-3.5 text-sm font-bold transition active:scale-95 ${
                              active
                                ? opt.code === '0'
                                  ? 'bg-red-600 text-white'
                                  : opt.code === ''
                                    ? 'bg-slate-600 text-white'
                                    : 'bg-emerald-600 text-white'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Full Monthly Calendar */}
                  <details className="mt-4">
                    <summary className="cursor-pointer select-none text-sm font-semibold text-amber-700 dark:text-amber-400 py-1">
                      Ouvrir le calendrier complet ({formatMonthYearFR(year, monthIndex)})
                    </summary>
                    <div className="mt-3 grid grid-cols-3 sm:grid-cols-5 md:grid-cols-7 gap-2">
                      {summary.days.map((d) => {
                        const code = worker.attendance[d.iso] ?? '';
                        const isAbs = code === '0';
                        const isPres = code !== '' && code !== '0';
                        return (
                          <label
                            key={d.iso}
                            className={`flex flex-col rounded-xl border p-2 text-xs ${
                              isAbs
                                ? 'border-red-400 bg-red-100 dark:bg-red-900/40'
                                : isPres
                                  ? 'border-emerald-400 bg-emerald-100 dark:bg-emerald-900/40'
                                  : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50'
                            }`}
                          >
                            <span className="font-bold text-slate-800 dark:text-slate-100">
                              {d.weekday} {d.day}
                            </span>
                            <select
                              value={code}
                              onChange={(e) =>
                                handleSetAttendance(worker, d.iso, e.target.value as AttendanceCode)
                              }
                              className="mt-1 min-h-[34px] rounded-lg bg-white dark:bg-slate-950 px-1 font-mono text-xs font-bold text-slate-900 dark:text-white border border-slate-300 dark:border-slate-700"
                            >
                              {ATTENDANCE_OPTIONS.map((opt) => (
                                <option key={opt.label} value={opt.code}>
                                  {opt.label}
                                </option>
                              ))}
                            </select>
                          </label>
                        );
                      })}
                    </div>
                  </details>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Money / Salary / Avance Modal */}
      {moneyWorker && (() => {
        const s = getWorkerMonthSummary(moneyWorker, year, monthIndex);
        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 no-print">
            <div className="w-full max-w-md rounded-3xl bg-white dark:bg-[#1a2230] p-6 shadow-2xl">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
                  Paie — {moneyWorker.name}
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    playSound('tick');
                    setMoneyWorkerId(null);
                  }}
                  aria-label="Fermer"
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="mt-4 space-y-2 text-base rounded-2xl bg-slate-50 dark:bg-slate-900 p-4">
                <div className="flex justify-between">
                  <span className="text-slate-600 dark:text-slate-400">Salaire (infos)</span>
                  <strong className="font-mono">{formatMoneyDH(s.dailyRate)} / jour</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600 dark:text-slate-400">Heures travaillées</span>
                  <strong className="font-mono">{s.totalHours} h ({s.equivalentDays} j)</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600 dark:text-slate-400">Salaire gagné</span>
                  <strong className="font-mono">{formatMoneyDH(s.earnedSalary)}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600 dark:text-slate-400">Payé ce mois</span>
                  <strong className="font-mono">- {formatMoneyDH(s.paidThisMonth)}</strong>
                </div>
              </div>

              <div className="mt-4">
                <label className="text-sm font-bold text-slate-700 dark:text-slate-300">
                  Avance (DH)
                </label>
                <input
                  type="number"
                  step="any"
                  min="0"
                  value={moneyWorker.avance}
                  onChange={(e) =>
                    onUpdate({
                      ...moneyWorker,
                      avance: Math.max(0, Number(e.target.value.replace(',', '.')) || 0),
                    })
                  }
                  className="mt-1 min-h-[48px] w-full rounded-2xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-4 font-mono text-xl font-bold"
                />
              </div>

              <div
                className={`mt-4 rounded-2xl p-4 flex items-center justify-between ${
                  s.balance < 0
                    ? 'bg-red-100 dark:bg-red-900/40 text-red-900 dark:text-red-200'
                    : 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-900 dark:text-emerald-200'
                }`}
              >
                <span className="font-bold">
                  {s.balance < 0 ? 'Déjà donné en plus' : 'Reste à payer'}
                </span>
                <span className="font-mono text-2xl font-bold">
                  {formatMoneyDH(Math.abs(s.balance))}
                </span>
              </div>

              <div className="mt-4 flex gap-2">
                <input
                  type="number"
                  step="any"
                  min="0"
                  placeholder="Montant à payer (DH)"
                  value={payAmountInput}
                  onChange={(e) => setPayAmountInput(e.target.value)}
                  className="min-h-[48px] flex-1 rounded-2xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-4 font-mono text-base"
                />
                <button
                  type="button"
                  onClick={() => handlePayWorker(moneyWorker)}
                  className="min-h-[48px] rounded-2xl bg-emerald-600 hover:bg-emerald-700 px-5 font-bold text-white whitespace-nowrap"
                >
                  Payer
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      <ConfirmDialog
        open={!!deleteTarget}
        title="Archiver l'ouvrier ?"
        message={
          deleteTarget
            ? `Voulez-vous retirer « ${deleteTarget.name} » ? Toutes ses informations resteront enregistrées dans l'Archive et ne seront jamais perdues.`
            : ''
        }
        confirmLabel="Oui, archiver"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            onArchiveAndDelete(deleteTarget.id);
          }
          setDeleteTarget(null);
        }}
      />
    </div>
  );
}
