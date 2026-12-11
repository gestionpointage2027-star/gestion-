import React, {useMemo, useState} from 'react';
import {Check, Clock, Minus, Plus, UserCheck, UserX, X} from 'lucide-react';
import {Worker, WorkerPointageRecord} from '../../types';
import {EmptyMonochromeArt} from '../chrome/EmptyMonochromeArt';
import {FloatingWorkerCharacter} from '../FloatingWorkerCharacter';

interface PointageWorkersSectionProps {
  workers: Worker[];
  pointage: Record<string, WorkerPointageRecord>;
  onSetPointage: (workerId: string, status: 'present' | 'absent', hours?: number) => void;
}

export const PointageWorkersSection: React.FC<PointageWorkersSectionProps> = ({
  workers,
  pointage,
  onSetPointage,
}) => {
  const today = new Date().toISOString().slice(0, 10);
  const activeWorkers = useMemo(() => workers.filter((w) => !w.archived), [workers]);
  const [selectedWorkerId, setSelectedWorkerId] = useState<string | null>(null);
  const selectedWorker = activeWorkers.find((w) => w.id === selectedWorkerId) ?? null;

  const presentCount = activeWorkers.filter((w) => {
    const rec = pointage[`${today}__${w.id}`];
    return !rec || rec.status === 'present';
  }).length;

  const absentCount = activeWorkers.length - presentCount;

  const renderPopupContent = (worker: Worker) => {
    const rec = pointage[`${today}__${worker.id}`];
    const status: 'present' | 'absent' = rec?.status ?? 'present';
    const hours = rec ? rec.hours : 8;
    const isPresent = status === 'present';

    return (
      <article className="neu-card flex w-full max-w-md flex-col justify-between gap-4 rounded-[20px] p-5 sm:p-6 animate-fade-slide-up">
        <div className="flex items-center justify-between gap-3">
          {/* ONLY Photo + Name */}
          <div className="flex items-center gap-3.5 min-w-0">
            <img
              src={worker.photo}
              alt={worker.name}
              referrerPolicy="no-referrer"
              className={`h-16 w-16 shrink-0 rounded-full object-cover shadow-[4px_4px_10px_#B8BCC4,-4px_-4px_10px_#FFFFFF] ${
                isPresent ? '' : 'grayscale-[45%]'
              }`}
            />
            <h3 className="truncate text-lg sm:text-xl font-extrabold text-slate-800" dir="auto">
              {worker.name}
            </h3>
          </div>

          <button
            type="button"
            onClick={() => setSelectedWorkerId(null)}
            aria-label="إغلاق"
            className="neu-btn-round flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-slate-700 hover:text-red-600"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Present / Absent Buttons */}
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => onSetPointage(worker.id, 'present', hours > 0 ? hours : 8)}
            className={`flex items-center justify-center gap-2 rounded-[20px] py-3 text-sm font-extrabold min-h-[48px] transition-all ${
              isPresent
                ? 'neu-pressed text-emerald-700'
                : 'neu-btn text-slate-700 hover:text-emerald-700'
            }`}
          >
            <UserCheck className="h-4 w-4" />
            <span>حاضر</span>
            {isPresent && <Check className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={() => onSetPointage(worker.id, 'absent', 0)}
            className={`flex items-center justify-center gap-2 rounded-[20px] py-3 text-sm font-extrabold min-h-[48px] transition-all ${
              !isPresent
                ? 'neu-pressed text-red-600'
                : 'neu-btn text-slate-700 hover:text-red-600'
            }`}
          >
            <UserX className="h-4 w-4" />
            <span>غائب</span>
          </button>
        </div>

        {/* Hours Worked (Default 8 hours) */}
        <div
          className={`neu-inset flex flex-wrap items-center justify-between gap-2.5 rounded-[20px] px-4 py-3 transition-opacity ${
            isPresent ? 'opacity-100' : 'opacity-45'
          }`}
        >
          <span className="text-xs sm:text-sm font-extrabold text-slate-700">
            ساعات العمل:
          </span>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              disabled={!isPresent}
              onClick={() =>
                onSetPointage(worker.id, 'present', Math.max(1, hours - 1))
              }
              aria-label="نقص ساعة"
              className="neu-btn-round flex h-10 w-10 items-center justify-center rounded-full text-slate-800 hover:text-red-600 disabled:opacity-40"
            >
              <Minus className="h-4 w-4" />
            </button>

            <input
              type="number"
              min={0}
              max={24}
              disabled={!isPresent}
              value={isPresent ? hours : 0}
              onChange={(e) =>
                onSetPointage(worker.id, 'present', Math.max(0, Number(e.target.value)))
              }
              aria-label={`ساعات عمل ${worker.name}`}
              className="neu-inset h-10 w-16 rounded-[20px] text-center font-mono text-lg font-black text-slate-800 tabular-nums outline-none disabled:opacity-40"
            />

            <button
              type="button"
              disabled={!isPresent}
              onClick={() =>
                onSetPointage(worker.id, 'present', Math.min(24, hours + 1))
              }
              aria-label="زيادة ساعة"
              className="neu-btn-round flex h-10 w-10 items-center justify-center rounded-full text-red-600 disabled:opacity-40"
            >
              <Plus className="h-4 w-4" />
            </button>

            <span className="text-xs font-bold text-slate-600">ساعة</span>
          </div>
        </div>
      </article>
    );
  };

  return (
    <div dir="rtl" className="space-y-5 animate-fade-slide-up text-slate-800">
      {/* Clean Pointage Header (No Money, No Personal Info) */}
      <div className="neu-card flex flex-wrap items-center justify-between gap-3 rounded-[20px] p-4 sm:p-5">
        <div className="flex items-center gap-3">
          <Clock className="h-6 w-6 text-red-600 shrink-0" />
          <div>
            <h2 className="text-lg sm:text-xl font-extrabold text-slate-800">حضور العمال اليومي</h2>
            <p className="text-xs font-bold text-slate-600 tabular-nums" dir="ltr">
              {today}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4 text-sm font-extrabold tabular-nums">
          <span className="text-emerald-700">حاضر: {presentCount}</span>
          <span className="text-slate-400">·</span>
          <span className="text-red-600">غائب: {absentCount}</span>
        </div>
      </div>

      {/* Floating Workers Grid: 3 per row desktop, 2 per row mobile */}
      {activeWorkers.length === 0 ? (
        <div className="neu-card rounded-[20px] p-8 text-center text-sm font-bold text-slate-600">
          <EmptyMonochromeArt label="لا يوجد عمال حالياً" />
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-x-6 gap-y-10 sm:gap-x-10 sm:gap-y-12 py-4">
          {activeWorkers.map((worker) => {
            const rec = pointage[`${today}__${worker.id}`];
            const isPresent = !rec || rec.status === 'present';
            return (
              <FloatingWorkerCharacter
                key={worker.id}
                worker={worker}
                dimmed={!isPresent}
                onClick={() => setSelectedWorkerId(worker.id)}
              />
            );
          })}
        </div>
      )}

      {selectedWorker && (
        <div
          onClick={() => setSelectedWorkerId(null)}
          className="fixed inset-0 z-[60] flex items-center justify-center bg-[#E0E5EC]/75 backdrop-blur-sm p-4"
        >
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md">
            {renderPopupContent(selectedWorker)}
          </div>
        </div>
      )}
    </div>
  );
};
