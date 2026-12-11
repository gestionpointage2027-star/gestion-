import React from 'react';
import {Activity, Check, FileText, UserCheck, UserX, X} from 'lucide-react';
import {Worker, WorkerPointageRecord} from '../types';
import {resolveCountryOption} from '../utils/countries';
import {isResidencyExpiringSoon} from '../utils/residency';
import {getWorkerProblems} from '../utils/smartAlerts';
import {CountryFlagSvg} from './FloatingWorkerCharacter';
import {WorkerMachineBadge} from './WorkerMachineBadge';

interface ManagerWorkersListProps {
  workers: Worker[];
  pointage?: Record<string, WorkerPointageRecord>;
  onSelectWorker: (worker: Worker) => void;
}

export function getWorkerTodayStatus(
  worker: Worker,
  pointage: Record<string, WorkerPointageRecord> | undefined,
): {isAbsent: boolean; hours: number | null; problems: string[]; hasAlert: boolean} {
  const today = new Date().toISOString().slice(0, 10);
  const rec = pointage?.[`${today}__${worker.id}`];
  const isAbsent = rec?.status === 'absent';
  const hours = rec && rec.status === 'present' ? rec.hours : null;
  const problems = getWorkerProblems(worker);
  return {
    isAbsent,
    hours,
    problems,
    hasAlert: isAbsent || problems.length > 0,
  };
}

function getDaysWorkedCount(
  worker: Worker,
  pointage: Record<string, WorkerPointageRecord> | undefined,
): number {
  const safePointage = pointage ?? {};
  const records = Object.values(safePointage).filter((r) => r.workerId === worker.id);
  const presentDates = new Set(
    records.filter((r) => r.status === 'present').map((r) => r.date),
  );
  if (presentDates.size > 0) return presentDates.size;

  if (worker.personalInfo?.hireDate) {
    const startMs = Date.parse(worker.personalInfo.hireDate);
    if (!Number.isNaN(startMs)) {
      const diffDays = Math.max(1, Math.floor((Date.now() - startMs) / (1000 * 60 * 60 * 24)));
      const absentCount = records.filter((r) => r.status === 'absent').length;
      return Math.max(0, Math.min(diffDays, 3650) - absentCount);
    }
  }
  return 0;
}

interface ManagerWorkerDetailsContentProps {
  worker: Worker;
  pointage?: Record<string, WorkerPointageRecord>;
  showHeader?: boolean;
  onPreviewImage?: (img: {src: string; title: string}) => void;
}

export const ManagerWorkerDetailsContent: React.FC<ManagerWorkerDetailsContentProps> = ({
  worker,
  pointage,
  showHeader = true,
  onPreviewImage,
}) => {
  const {isAbsent, hours, problems, hasAlert} = getWorkerTodayStatus(worker, pointage);
  const countryOpt = resolveCountryOption(worker.country);
  const daysWorked = getDaysWorkedCount(worker, pointage);
  const residencyAlert = isResidencyExpiringSoon(worker.residencyExpiry);
  const jobLabel = worker.job?.trim() || worker.machineName;
  const noteTrimmed = worker.personalInfo.notes?.trim() ?? '';
  const hasDistinctNote =
    noteTrimmed.length > 0 &&
    noteTrimmed.toLowerCase() !== worker.machineName.trim().toLowerCase();

  return (
    <div dir="ltr" className="space-y-4 text-left">
      {showHeader && (
        <div className="flex items-center gap-4 min-w-0">
          <img
            src={worker.photo}
            alt={worker.name}
            referrerPolicy="no-referrer"
            className={`h-16 w-16 shrink-0 rounded-full object-cover ${
              hasAlert ? 'ring-2 ring-red-500' : 'ring-2 ring-emerald-500/70'
            }`}
          />
          <div className="min-w-0 flex-1">
            <h3
              className={`text-xl font-black truncate ${
                hasAlert ? 'text-red-600 dark:text-red-400' : 'text-slate-800 dark:text-white'
              }`}
              dir="auto"
            >
              {worker.name}
            </h3>
            <p className="text-xs font-extrabold text-slate-600 dark:text-slate-300 truncate" dir="auto">
              {jobLabel}
            </p>
            <div className="mt-1 flex items-center gap-2">
              <CountryFlagSvg
                country={worker.country}
                idPrefix={`mgr-det-flag-${worker.id}`}
                className="h-4 w-6 shrink-0"
              />
              <span className="text-xs font-bold text-slate-500 dark:text-slate-300 truncate">
                {countryOpt.labelFr} · {countryOpt.labelAr}
              </span>
            </div>
          </div>
          <span
            aria-label={isAbsent ? 'Absent' : hasAlert ? 'Problème' : 'Présent'}
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-white ${
              hasAlert ? 'bg-red-600' : 'bg-emerald-500'
            }`}
          >
            {hasAlert ? <X className="h-6 w-6 stroke-[3]" /> : <Check className="h-6 w-6 stroke-[3]" />}
          </span>
        </div>
      )}

      {/* Attendance Status + What he is doing now */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div
          className={`flex items-center gap-3 rounded-[18px] p-3.5 ${
            isAbsent
              ? 'bg-red-500/15 ring-1 ring-red-500/70 text-red-700 dark:text-red-300'
              : 'bg-emerald-500/15 ring-1 ring-emerald-500/50 text-emerald-700 dark:text-emerald-300'
          }`}
        >
          {isAbsent ? (
            <UserX className="h-5 w-5 shrink-0" />
          ) : (
            <UserCheck className="h-5 w-5 shrink-0" />
          )}
          <div className="min-w-0">
            <span className="block text-[11px] font-bold opacity-80">Statut aujourd&apos;hui</span>
            <p className="text-sm font-black">
              {isAbsent ? 'Absent' : hours !== null ? `Présent · ${hours}h` : 'Présent'}
            </p>
          </div>
        </div>

        <div className="neu-inset flex items-start gap-3 rounded-[18px] p-3.5 text-slate-800 dark:text-slate-100">
          <Activity
            className={`mt-0.5 h-5 w-5 shrink-0 ${
              isAbsent ? 'text-slate-400' : 'text-red-600'
            }`}
          />
          <div className="min-w-0 flex-1">
            <span className="block text-[11px] font-bold text-slate-500 dark:text-slate-400">
              En cours / Activité actuelle
            </span>
            {isAbsent ? (
              <p className="mt-0.5 text-sm font-extrabold text-red-600 dark:text-red-400">
                Hors poste (Absent)
              </p>
            ) : (
              <div className="mt-1 space-y-1">
                <WorkerMachineBadge
                  machineKind={worker.machineKind}
                  machineName={worker.machineName}
                  compact
                />
                {hasDistinctNote && (
                  <p className="text-xs font-bold text-slate-700 dark:text-slate-200 leading-snug" dir="auto">
                    {noteTrimmed}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Active Alerts */}
      {hasAlert && (
        <div className="space-y-1 rounded-[16px] bg-red-500/12 ring-1 ring-red-500/60 p-3.5 text-xs font-bold text-red-700 dark:text-red-300">
          {isAbsent && <p>Absent aujourd&apos;hui</p>}
          {problems.map((msg, idx) => (
            <p key={idx}>{msg}</p>
          ))}
        </div>
      )}

      {/* Full Worker Information */}
      <div className="neu-inset grid grid-cols-2 gap-3 rounded-[20px] p-4 text-xs sm:text-sm">
        <div>
          <span className="block text-[11px] font-bold text-slate-500 dark:text-slate-400">
            Poste / Job
          </span>
          <p className="mt-0.5 font-extrabold text-slate-800 dark:text-white" dir="auto">
            {jobLabel}
          </p>
        </div>

        <div>
          <span className="block text-[11px] font-bold text-slate-500 dark:text-slate-400">
            Machine
          </span>
          <p className="mt-0.5 font-extrabold text-slate-800 dark:text-white" dir="auto">
            {worker.machineName || '—'}
          </p>
        </div>

        <div>
          <span className="block text-[11px] font-bold text-slate-500 dark:text-slate-400">
            Jours travaillés
          </span>
          <p className="mt-0.5 font-mono font-black text-emerald-700 dark:text-emerald-400 tabular-nums">
            {daysWorked} j
          </p>
        </div>

        <div>
          <span className="block text-[11px] font-bold text-slate-500 dark:text-slate-400">
            Salaire
          </span>
          <p className="mt-0.5 font-mono font-black text-red-600 dark:text-red-400 tabular-nums">
            {typeof worker.salary === 'number'
              ? `${worker.salary.toLocaleString('fr-FR')} DH`
              : '—'}
          </p>
        </div>

        <div>
          <span className="block text-[11px] font-bold text-slate-500 dark:text-slate-400">
            Téléphone
          </span>
          <p className="mt-0.5 font-mono font-bold text-slate-800 dark:text-slate-100 tabular-nums">
            {worker.personalInfo.phone || '—'}
          </p>
        </div>

        <div>
          <span className="block text-[11px] font-bold text-slate-500 dark:text-slate-400">
            CIN
          </span>
          <p className="mt-0.5 font-mono font-bold text-slate-800 dark:text-slate-100">
            {worker.personalInfo.cin || '—'}
          </p>
        </div>

        <div>
          <span className="block text-[11px] font-bold text-slate-500 dark:text-slate-400">
            Adresse
          </span>
          <p className="mt-0.5 font-bold text-slate-800 dark:text-slate-100" dir="auto">
            {worker.personalInfo.address || '—'}
          </p>
        </div>

        <div>
          <span className="block text-[11px] font-bold text-slate-500 dark:text-slate-400">
            Date de début
          </span>
          <p className="mt-0.5 font-mono font-bold text-slate-800 dark:text-slate-100 tabular-nums">
            {worker.personalInfo.hireDate || '—'}
          </p>
        </div>

        <div className="col-span-2">
          <span className="block text-[11px] font-bold text-slate-500 dark:text-slate-400">
            Expiration résidence
          </span>
          <p
            className={`mt-0.5 font-mono font-extrabold tabular-nums ${
              residencyAlert
                ? 'text-red-600 dark:text-red-400'
                : 'text-slate-800 dark:text-slate-100'
            }`}
          >
            {worker.residencyExpiry || '—'}
          </p>
        </div>

        {noteTrimmed && (
          <div className="col-span-2">
            <span className="block text-[11px] font-bold text-slate-500 dark:text-slate-400">
              Détails / Notes
            </span>
            <p className="mt-0.5 font-semibold text-slate-800 dark:text-slate-100 leading-relaxed" dir="auto">
              {noteTrimmed}
            </p>
          </div>
        )}
      </div>

      {/* Documents */}
      {worker.documents.length > 0 && (
        <div className="space-y-2">
          <span className="block text-xs font-extrabold text-slate-600 dark:text-slate-300">
            Documents ({worker.documents.length})
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {worker.documents.map((d) => (
              <button
                key={d.id}
                type="button"
                disabled={!d.image || !onPreviewImage}
                onClick={() => {
                  if (d.image && onPreviewImage) {
                    onPreviewImage({src: d.image, title: `${worker.name} — ${d.title}`});
                  }
                }}
                className={`neu-card flex items-center gap-2.5 rounded-[14px] p-2.5 text-left ${
                  d.image && onPreviewImage ? 'cursor-pointer hover:scale-[1.01]' : 'cursor-default'
                }`}
              >
                {d.image ? (
                  <img
                    src={d.image}
                    alt={d.title}
                    referrerPolicy="no-referrer"
                    className="h-9 w-9 shrink-0 rounded-[10px] object-cover"
                  />
                ) : (
                  <FileText className="h-4 w-4 shrink-0 text-red-600" />
                )}
                <div className="min-w-0">
                  <p className="truncate text-xs font-extrabold text-slate-800 dark:text-white" dir="auto">
                    {d.title}
                  </p>
                  {d.note && (
                    <p className="truncate text-[11px] font-semibold text-slate-500 dark:text-slate-300" dir="auto">
                      {d.note}
                    </p>
                  )}
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export const ManagerWorkersList: React.FC<ManagerWorkersListProps> = ({
  workers,
  pointage,
  onSelectWorker,
}) => {
  return (
    <div dir="ltr" className="mx-auto flex w-full max-w-2xl flex-col gap-3 py-2">
      {workers.map((worker) => {
        const {isAbsent, hasAlert} = getWorkerTodayStatus(worker, pointage);
        const statusLabel = isAbsent
          ? 'Absent'
          : hasAlert
            ? 'Problème'
            : 'Présent';

        return (
          <button
            key={worker.id}
            type="button"
            onClick={() => onSelectWorker(worker)}
            className={`flex w-full items-center gap-4 rounded-[20px] px-4 py-3 sm:px-5 sm:py-3.5 text-left transition-all duration-200 hover:scale-[1.008] active:scale-[0.99] ${
              hasAlert
                ? 'bg-red-500/15 dark:bg-red-950/60 ring-2 ring-red-500/80 shadow-[6px_6px_14px_rgba(220,38,38,0.18),-4px_-4px_10px_rgba(255,255,255,0.65)] dark:shadow-[0_6px_18px_rgba(220,38,38,0.28)]'
                : 'neu-card bg-[#E0E5EC] dark:bg-[#1E1E1E]'
            }`}
          >
            {/* Left: Photo */}
            <img
              src={worker.photo}
              alt={worker.name}
              referrerPolicy="no-referrer"
              className={`h-14 w-14 sm:h-16 sm:w-16 shrink-0 rounded-full object-cover ${
                hasAlert
                  ? 'ring-2 ring-red-500'
                  : 'ring-2 ring-emerald-500/70'
              }`}
            />

            {/* Middle: Name only */}
            <span
              dir="auto"
              className={`min-w-0 flex-1 truncate text-base sm:text-xl font-black ${
                hasAlert
                  ? 'text-red-600 dark:text-red-400'
                  : 'text-slate-800 dark:text-white'
              }`}
            >
              {worker.name}
            </span>

            {/* Right: Status icon */}
            <span
              aria-label={statusLabel}
              title={statusLabel}
              className={`flex h-11 w-11 sm:h-12 sm:w-12 shrink-0 items-center justify-center rounded-full text-white ${
                hasAlert
                  ? 'bg-red-600 shadow-[0_4px_12px_rgba(220,38,38,0.45)]'
                  : 'bg-emerald-500 shadow-[0_4px_12px_rgba(16,185,129,0.4)]'
              }`}
            >
              {hasAlert ? (
                <X className="h-6 w-6 stroke-[3]" />
              ) : (
                <Check className="h-6 w-6 stroke-[3]" />
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
};
