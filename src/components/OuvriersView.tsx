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
import { AvatarCircle } from './AvatarCircle';
import { PhotoPicker } from './PhotoPicker';
import { ImageViewerModal } from './ImageViewerModal';
import { LottieState } from './LottieState';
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
  mode?: 'ouvriers' | 'pointage';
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
  mode = 'ouvriers',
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
  const [newPhoto, setNewPhoto] = useState('');
  const [newInfos, setNewInfos] = useState<InfoField[]>([
    { id: makeId('inf'), label: 'Salaire', value: '' },
  ]);

  const [moneyWorkerId, setMoneyWorkerId] = useState<string | null>(null);
  const [payAmountInput, setPayAmountInput] = useState('');
  const [sheetWorkerId, setSheetWorkerId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Worker | null>(null);
  const [viewer, setViewer] = useState<{ src: string; title: string } | null>(null);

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
      photo: newPhoto,
      infos: validInfos,
      attendance: {},
      avance: 0,
      payments: [],
      createdAt: activeDate,
    };
    onAdd(worker);
    playSound('success');
    setNewName('');
    setNewPhoto('');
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
      <div className="iron-bg min-h-screen pb-28 text-white">
        <SubPageHeader
          title={`FICHE — ${sheetWorker.name}`}
          subtitle={formatMonthYearFR(year, monthIndex)}
          onBack={() => setSheetWorkerId(null)}
          right={<PrintDownloadBar onDownload={() => handleDownloadWorker(sheetWorker)} />}
        />
        <div className="mx-auto max-w-3xl px-4 py-6">
          <div className="print-sheet glass-card animate-card-pop rounded-[28px] p-6 sm:p-8">
            <div className="flex items-start justify-between gap-4 border-b border-white/25 pb-4">
              <div className="flex items-center gap-3">
                <div className="no-print">
                  <AvatarCircle
                    name={sheetWorker.name}
                    photo={sheetWorker.photo}
                    sizeClass="h-14 w-14"
                    textClass="text-lg"
                    onClick={sheetWorker.photo ? () => setViewer({ src: sheetWorker.photo!, title: sheetWorker.name }) : undefined}
                  />
                </div>
                <div>
                  <h2 className="text-2xl font-bold text-white">{companyName}</h2>
                  <h3 className="text-base font-semibold text-white/90">
                    FICHE OUVRIER — {sheetWorker.name}
                  </h3>
                  <p className="text-xs text-white/60">
                    {formatMonthYearFR(year, monthIndex)}
                  </p>
                </div>
              </div>
              <div className="text-right text-xs text-white/70">
                Date : <strong>{formatDateFR(activeDate)}</strong>
              </div>
            </div>

            {sheetWorker.infos.length > 0 && (
              <div className="mt-5">
                <h4 className="text-sm font-semibold text-white/85">Informations</h4>
                <div className="mt-2 divide-y divide-white/12 border border-white/15 rounded-2xl">
                  {sheetWorker.infos.map((inf) => (
                    <div key={inf.id} className="flex justify-between px-4 py-2 text-sm">
                      <span className="font-semibold text-white/65">{inf.label}</span>
                      <span className="text-white">{inf.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="rounded-2xl border border-white/15 bg-white/6 p-3">
                <div className="text-[11px] text-white/60">TOTAL JOURS</div>
                <div className="font-mono tabular-nums text-2xl font-bold text-emerald-300">
                  {summary.presentDays} j
                </div>
              </div>
              <div className="rounded-2xl border border-white/15 bg-white/6 p-3">
                <div className="text-[11px] text-white/60">ABSENCES</div>
                <div className="font-mono tabular-nums text-2xl font-bold text-red-400">
                  {summary.absentDays} j
                </div>
              </div>
              <div className="rounded-2xl border border-white/15 bg-white/6 p-3">
                <div className="text-[11px] text-white/60">TOTAL HEURES</div>
                <div className="font-mono tabular-nums text-2xl font-bold text-white">
                  {summary.totalHours} h
                </div>
              </div>
              <div className="rounded-2xl border border-white/15 bg-white/6 p-3">
                <div className="text-[11px] text-white/60">SALAIRE / JOUR</div>
                <div className="font-mono tabular-nums text-xl font-bold text-sky-300">
                  {formatMoneyDH(summary.dailyRate)}
                </div>
              </div>
            </div>

            <div className="mt-5 rounded-2xl border border-white/25 bg-white/6 p-4 space-y-2 text-sm sm:text-base">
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
              <div className="flex justify-between border-t border-white/20 pt-2 text-base font-bold">
                <span>{summary.balance < 0 ? 'TROP PERÇU (Avance en plus)' : 'RESTE À PAYER'}</span>
                <span
                  className={`font-mono tabular-nums ${
                    summary.balance < 0 ? 'text-red-400' : 'text-emerald-300'
                  }`}
                >
                  {formatMoneyDH(Math.abs(summary.balance))}
                </span>
              </div>
            </div>

            <h4 className="mt-6 text-sm font-semibold text-white">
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
                    className={`rounded-xl border p-2 text-center text-xs ${
                      isAbs
                        ? 'border-red-400/50 bg-red-500/20 text-red-200'
                        : isPres
                          ? 'border-emerald-400/50 bg-emerald-500/18 text-emerald-200'
                          : 'border-white/14 text-white/55'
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

            <div className="mt-8 grid grid-cols-2 border border-white/30">
              <div className="h-28 p-3 text-xs font-bold text-white/85">
                Signature de l'entreprise
              </div>
              <div className="h-28 border-l border-white/30 p-3 text-xs font-bold text-white/85">
                Signature de l'ouvrier
              </div>
            </div>
          </div>
        </div>
        <ImageViewerModal src={viewer?.src ?? null} title={viewer?.title} onClose={() => setViewer(null)} />
      </div>
    );
  }

  return (
    <div className="iron-bg min-h-screen pb-28 text-white">
      <SubPageHeader
        title={mode === 'pointage' ? 'POINTAGE' : 'OUVRIERS'}
        subtitle={`${workers.length} ouvrier(s) · ${formatMonthYearFR(year, monthIndex)}`}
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

      <div className="mx-auto max-w-5xl px-4 sm:px-6 py-5">
        {/* Month Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-3 no-print">
          <div className="glass-card flex items-center gap-1 rounded-full p-1">
            <button
              type="button"
              onClick={() => shiftMonth(-1)}
              aria-label="Mois précédent"
              className="flex h-10 w-10 items-center justify-center rounded-full text-white hover:bg-white/12"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <span className="px-3 text-base sm:text-lg font-semibold text-white min-w-[148px] text-center">
              {formatMonthYearFR(year, monthIndex)}
            </span>
            <button
              type="button"
              onClick={() => shiftMonth(1)}
              aria-label="Mois suivant"
              className="flex h-10 w-10 items-center justify-center rounded-full text-white hover:bg-white/12"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>
          <div className="text-xs text-white/60">
            Date : <strong className="font-mono text-white/90">{formatDateFR(activeDate)}</strong>
          </div>
        </div>

        {/* Add Worker Form with Photo Upload */}
        {showAdd && (
          <form
            onSubmit={handleAddWorker}
            className="glass-card animate-card-pop mt-5 rounded-[28px] p-5 no-print"
          >
            <h2 className="text-lg font-semibold text-white">Nouvel ouvrier</h2>

            <div className="mt-4 flex flex-col sm:flex-row gap-4 items-center sm:items-start">
              <div className="flex flex-col items-center gap-2 shrink-0">
                <AvatarCircle
                  name={newName || 'OU'}
                  photo={newPhoto}
                  sizeClass="h-20 w-20"
                  textClass="text-2xl"
                  onClick={newPhoto ? () => setViewer({ src: newPhoto, title: newName || 'Ouvrier' }) : undefined}
                />
                <PhotoPicker
                  capture="user"
                  maxDim={280}
                  label="Photo"
                  onPhotoSelected={setNewPhoto}
                  className="inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-full border border-white/22 bg-white/12 px-3.5 text-xs font-semibold text-white"
                />
              </div>

              <div className="flex-1 w-full">
                <label className="text-xs font-medium text-white/70">Nom</label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Nom de l'ouvrier"
                  className="glass-input mt-1 min-h-[46px] w-full rounded-2xl px-4 text-base"
                />
              </div>
            </div>

            <div className="mt-4">
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-white/70">
                  Informations (Salaire, Téléphone, Poste…)
                </label>
                <button
                  type="button"
                  onClick={() => {
                    playSound('tick');
                    setNewInfos((prev) => [...prev, { id: makeId('inf'), label: '', value: '' }]);
                  }}
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-white/18 bg-white/10 px-3 text-xs font-semibold text-white"
                >
                  <Plus className="h-3.5 w-3.5" />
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
                      className="glass-input min-h-[42px] rounded-xl px-3 text-sm"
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
                      className="glass-input min-h-[42px] rounded-xl px-3 text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        playSound('remove');
                        setNewInfos((prev) => prev.filter((_, i) => i !== idx));
                      }}
                      aria-label="Retirer cette ligne"
                      className="flex min-h-[42px] min-w-[42px] items-center justify-center rounded-full text-red-400 hover:bg-red-500/20"
                    >
                      <X className="h-4 w-4" />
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

        {/* Workers List */}
        {workers.length === 0 ? (
          <div className="glass-card animate-card-pop mt-8 rounded-[28px] p-10 text-center">
            <LottieState kind="empty" size={96} />
            <h2 className="mt-2 text-xl font-semibold text-white">
              Aucun ouvrier enregistré
            </h2>
            <p className="mt-1.5 text-sm text-white/60">
              Ajoutez vos ouvriers avec leur photo et leur salaire dans leurs informations.
            </p>
          </div>
        ) : (
          <div className="mt-5 space-y-4">
            {workers.map((worker, idx) => {
              const summary = getWorkerMonthSummary(worker, year, monthIndex);
              const todayCode = worker.attendance[activeDate] ?? '';
              const isTodayPresent = todayCode !== '' && todayCode !== '0';
              const isTodayAbsent = todayCode === '0';

              return (
                <div
                  key={worker.id}
                  style={{ animationDelay: `${Math.min(idx * 45, 320)}ms` }}
                  className={`animate-card-pop rounded-[26px] p-4 sm:p-5 border transition-colors backdrop-blur-lg ${
                    isTodayAbsent
                      ? 'bg-red-500/14 border-red-400/50'
                      : isTodayPresent
                        ? 'bg-emerald-500/12 border-emerald-400/45'
                        : 'glass-card glass-shine'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-center gap-3.5 min-w-0">
                      {/* Small circular worker photo (or frosted glass initials) */}
                      <div className="relative shrink-0">
                        <AvatarCircle
                          name={worker.name}
                          photo={worker.photo}
                          sizeClass="h-14 w-14"
                          textClass="text-lg"
                          onClick={
                            worker.photo
                              ? () => setViewer({ src: worker.photo!, title: worker.name })
                              : undefined
                          }
                        />
                        <div className="no-print absolute -right-1 -bottom-1">
                          <PhotoPicker
                            capture="user"
                            maxDim={280}
                            iconOnly
                            label={`Photo ${worker.name}`}
                            onPhotoSelected={(url) => onUpdate({ ...worker, photo: url })}
                            className="flex h-6 w-6 items-center justify-center rounded-full border border-white/30 bg-[#1A1D21] text-white shadow"
                          />
                        </div>
                      </div>

                      <div className="min-w-0">
                        <h3 className="text-xl sm:text-2xl font-semibold text-white truncate">
                          {worker.name}
                        </h3>
                        <div className="mt-0.5 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-white/65">
                          {worker.infos.map((inf) => (
                            <span key={inf.id}>
                              <strong className="text-white/90">{inf.label}:</strong> {inf.value}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 no-print">
                      <button
                        type="button"
                        aria-label={`Paiement ${worker.name}`}
                        title="Salaire & Avance"
                        onClick={() => {
                          playSound('cash');
                          setPayAmountInput('');
                          setMoneyWorkerId(worker.id);
                        }}
                        className="glass-circle flex h-10 w-10 items-center justify-center rounded-full text-emerald-300"
                      >
                        <Banknote className="h-5 w-5" />
                      </button>

                      <button
                        type="button"
                        aria-label={`Fiche ${worker.name}`}
                        title="Fiche imprimable"
                        onClick={() => {
                          playSound('tick');
                          setSheetWorkerId(worker.id);
                        }}
                        className="glass-circle flex h-10 w-10 items-center justify-center rounded-full text-white"
                      >
                        <FileText className="h-4 w-4" />
                      </button>

                      <button
                        type="button"
                        aria-label={`Archiver ${worker.name}`}
                        title="Archiver / Supprimer"
                        onClick={() => setDeleteTarget(worker)}
                        className="flex h-10 w-10 items-center justify-center rounded-full text-red-400 hover:bg-red-500/20"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {/* Totals */}
                  <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs sm:text-sm border-y border-white/12 py-2.5 text-white/75">
                    <span>
                      TOTAL JOURS : <strong className="font-mono tabular-nums text-emerald-300">{summary.presentDays}</strong>
                    </span>
                    <span>
                      TOTAL HEURES : <strong className="font-mono tabular-nums text-white">{summary.totalHours} h</strong>
                    </span>
                    <span>
                      Absences : <strong className="font-mono tabular-nums text-red-400">{summary.absentDays}</strong>
                    </span>
                    <span>
                      Reste : <strong className="font-mono tabular-nums text-sky-300">{formatMoneyDH(summary.balance)}</strong>
                    </span>
                  </div>

                  {/* Quick Today Attendance */}
                  <div className="mt-3.5">
                    <div className="text-xs font-medium text-white/60">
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
                            className={`min-h-[40px] rounded-xl border px-3.5 text-xs sm:text-sm font-semibold ${
                              active
                                ? opt.code === '0'
                                  ? 'border-red-400 bg-red-600/85 text-white'
                                  : opt.code === ''
                                    ? 'border-white/35 bg-white/22 text-white'
                                    : 'border-emerald-400 bg-emerald-600/85 text-white'
                                : 'border-white/14 bg-white/8 text-white/80 hover:bg-white/14'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Full Monthly Calendar */}
                  <details className="mt-4" open={mode === 'pointage'}>
                    <summary className="cursor-pointer select-none text-xs font-semibold text-sky-300 py-1">
                      Calendrier complet ({formatMonthYearFR(year, monthIndex)})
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
                                ? 'border-red-400/50 bg-red-500/18'
                                : isPres
                                  ? 'border-emerald-400/45 bg-emerald-500/16'
                                  : 'border-white/12 bg-black/22'
                            }`}
                          >
                            <span className="font-semibold text-white/90">
                              {d.weekday} {d.day}
                            </span>
                            <select
                              value={code}
                              onChange={(e) =>
                                handleSetAttendance(worker, d.iso, e.target.value as AttendanceCode)
                              }
                              className="glass-input mt-1 min-h-[34px] rounded-lg px-1 font-mono text-xs font-bold"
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
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/68 p-4 backdrop-blur-sm no-print">
            <div className="glass-card animate-card-pop w-full max-w-md rounded-[28px] p-6 text-white">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-3 min-w-0">
                  <AvatarCircle name={moneyWorker.name} photo={moneyWorker.photo} sizeClass="h-11 w-11" />
                  <h2 className="text-xl font-semibold text-white truncate">
                    Paie — {moneyWorker.name}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    playSound('tick');
                    setMoneyWorkerId(null);
                  }}
                  aria-label="Fermer"
                  className="glass-circle flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-4 space-y-2 text-sm rounded-2xl border border-white/12 bg-black/28 p-4">
                <div className="flex justify-between">
                  <span className="text-white/60">Salaire (infos)</span>
                  <strong className="font-mono">{formatMoneyDH(s.dailyRate)} / jour</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-white/60">Heures travaillées</span>
                  <strong className="font-mono">{s.totalHours} h ({s.equivalentDays} j)</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-white/60">Salaire gagné</span>
                  <strong className="font-mono">{formatMoneyDH(s.earnedSalary)}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-white/60">Payé ce mois</span>
                  <strong className="font-mono">- {formatMoneyDH(s.paidThisMonth)}</strong>
                </div>
              </div>

              <div className="mt-4">
                <label className="text-xs font-semibold text-white/75">Avance (DH)</label>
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
                  className="glass-input mt-1 min-h-[46px] w-full rounded-2xl px-4 font-mono text-xl font-bold"
                />
              </div>

              <div
                className={`mt-4 rounded-2xl border p-4 flex items-center justify-between ${
                  s.balance < 0
                    ? 'border-red-400/50 bg-red-500/18 text-red-200'
                    : 'border-emerald-400/45 bg-emerald-500/16 text-emerald-200'
                }`}
              >
                <span className="text-sm font-semibold">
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
                  className="glass-input min-h-[48px] flex-1 rounded-2xl px-4 font-mono text-base"
                />
                <button
                  type="button"
                  onClick={() => handlePayWorker(moneyWorker)}
                  className="min-h-[48px] rounded-2xl border border-white/30 bg-white/20 hover:bg-white/28 px-5 text-sm font-semibold text-white whitespace-nowrap"
                >
                  Payer
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      <ImageViewerModal src={viewer?.src ?? null} title={viewer?.title} onClose={() => setViewer(null)} />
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
