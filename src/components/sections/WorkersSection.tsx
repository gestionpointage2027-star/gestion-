import React, {useMemo, useRef, useState} from 'react';
import {
  Archive,
  ArrowRight,
  Check,
  Edit3,
  FileText,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
  UserCheck,
  UserX,
  Users,
  X,
} from 'lucide-react';
import {WORKER_WELDER_IMAGE} from '../../data/initialData';
import {
  MachineKind,
  Worker,
  WorkerCharacterStyle,
  WorkerDocument,
  WorkerPointageRecord,
} from '../../types';
import {resolveCountryOption, WORKER_COUNTRIES} from '../../utils/countries';
import {formatOffsetDateISO} from '../../utils/residency';
import {getWorkerProblems} from '../../utils/smartAlerts';
import {EmptyMonochromeArt} from '../chrome/EmptyMonochromeArt';
import {CountryFlagSvg, FloatingWorkerCharacter} from '../FloatingWorkerCharacter';
import {ManagerWorkerDetailsContent, ManagerWorkersList} from '../ManagerWorkersList';
import {MACHINE_KIND_LABELS, WorkerMachineBadge} from '../WorkerMachineBadge';

interface WorkersSectionProps {
  role?: 'developer' | 'manager';
  workers: Worker[];
  pointage?: Record<string, WorkerPointageRecord>;
  onSetPointage?: (workerId: string, status: 'present' | 'absent', hours?: number) => void;
  onAddWorker: (worker: Omit<Worker, 'id' | 'archived' | 'archivedAt'>) => void;
  onUpdateWorker: (id: string, patch: Partial<Worker>) => void;
  onArchiveWorker: (id: string) => void;
  onRestoreWorker: (id: string) => void;
  onPermanentDeleteWorker: (id: string) => void;
  onBack: () => void;
}

const CHARACTER_STYLE_OPTIONS: Array<{value: WorkerCharacterStyle; label: string}> = [
  {value: 'face', label: 'Face (وجه)'},
  {value: 'helmet', label: 'Helmet (خوذة)'},
  {value: 'cap', label: 'Cap (كاسكيط)'},
];

function resizePhoto(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const size = 220;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        resolve(canvas.toDataURL('image/jpeg', 0.72));
      };
      img.onerror = reject;
      img.src = String(reader.result);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export function countWorkerDaysWorked(
  worker: Worker,
  pointage: Record<string, WorkerPointageRecord> | undefined,
): number {
  const safePointage = pointage ?? {};
  const records = Object.values(safePointage).filter((r) => r.workerId === worker.id);
  const presentDates = new Set(
    records.filter((r) => r.status === 'present').map((r) => r.date),
  );
  if (presentDates.size > 0) return presentDates.size;

  // Compute baseline days if worker has a hireDate and no absent marks yet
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

export const WorkersSection: React.FC<WorkersSectionProps> = ({
  role = 'developer',
  workers,
  pointage = {},
  onSetPointage,
  onAddWorker,
  onUpdateWorker,
  onArchiveWorker,
  onRestoreWorker,
  onPermanentDeleteWorker,
  onBack,
}) => {
  const isGerant = role === 'manager';
  const today = new Date().toISOString().slice(0, 10);

  const [tab, setTab] = useState<'active' | 'archive'>('active');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [selectedWorkerId, setSelectedWorkerId] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [country, setCountry] = useState('MA');
  const [characterStyle, setCharacterStyle] = useState<WorkerCharacterStyle>('helmet');
  const [job, setJob] = useState('Soudure');
  const [salary, setSalary] = useState<string>('4000');
  const [photo, setPhoto] = useState(WORKER_WELDER_IMAGE);
  const [machineKind, setMachineKind] = useState<MachineKind>('welder');
  const [machineName, setMachineName] = useState('آلة اللحام الكهربائي');
  const [phone, setPhone] = useState('');
  const [cin, setCin] = useState('');
  const [address, setAddress] = useState('');
  const [hireDate, setHireDate] = useState(formatOffsetDateISO(0));
  const [notes, setNotes] = useState('');
  const [residencyExpiry, setResidencyExpiry] = useState(formatOffsetDateISO(180));
  const [documents, setDocuments] = useState<WorkerDocument[]>([]);

  const [docTitle, setDocTitle] = useState('');
  const [docNote, setDocNote] = useState('');
  const [docImage, setDocImage] = useState('');

  const workerPhotoRef = useRef<HTMLInputElement | null>(null);
  const docPhotoRef = useRef<HTMLInputElement | null>(null);

  const activeWorkers = useMemo(() => workers.filter((w) => !w.archived), [workers]);
  const archivedWorkers = useMemo(() => workers.filter((w) => w.archived), [workers]);
  const selectedWorker = activeWorkers.find((w) => w.id === selectedWorkerId) ?? null;

  const openAddForm = () => {
    setEditingId(null);
    setName('');
    setCountry('MA');
    setCharacterStyle('helmet');
    setJob('Soudure');
    setSalary('4000');
    setPhoto(WORKER_WELDER_IMAGE);
    setMachineKind('welder');
    setMachineName('آلة اللحام الكهربائي');
    setPhone('');
    setCin('');
    setAddress('');
    setHireDate(formatOffsetDateISO(0));
    setNotes('');
    setResidencyExpiry(formatOffsetDateISO(180));
    setDocuments([]);
    setDocTitle('');
    setDocNote('');
    setDocImage('');
    setShowForm(true);
  };

  const openEditForm = (w: Worker) => {
    setEditingId(w.id);
    setName(w.name);
    setCountry(w.country ?? 'MA');
    setCharacterStyle(w.characterStyle ?? 'helmet');
    setJob(w.job ?? w.machineName);
    setSalary(typeof w.salary === 'number' ? String(w.salary) : '');
    setPhoto(w.photo);
    setMachineKind(w.machineKind);
    setMachineName(w.machineName);
    setPhone(w.personalInfo.phone);
    setCin(w.personalInfo.cin);
    setAddress(w.personalInfo.address);
    setHireDate(w.personalInfo.hireDate);
    setNotes(w.personalInfo.notes);
    setResidencyExpiry(w.residencyExpiry);
    setDocuments(w.documents);
    setDocTitle('');
    setDocNote('');
    setDocImage('');
    setShowForm(true);
  };

  const handleWorkerPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const url = await resizePhoto(file);
      setPhoto(url);
    } catch {
      // Ignore error
    } finally {
      e.target.value = '';
    }
  };

  const handleDocPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const url = await resizePhoto(file);
      setDocImage(url);
    } catch {
      // Ignore error
    } finally {
      e.target.value = '';
    }
  };

  const handleAddDocumentToDraft = () => {
    if (!docTitle.trim()) return;
    setDocuments((prev) => [
      ...prev,
      {
        id: `doc-${Date.now()}`,
        title: docTitle.trim(),
        note: docNote.trim() || undefined,
        image: docImage || undefined,
      },
    ]);
    setDocTitle('');
    setDocNote('');
    setDocImage('');
  };

  const handleSaveWorker = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const parsedSalary = Number(salary);
    const payload: Omit<Worker, 'id' | 'archived' | 'archivedAt'> = {
      name: name.trim(),
      country: country || 'MA',
      characterStyle,
      job: job.trim() || machineName.trim() || MACHINE_KIND_LABELS[machineKind],
      salary: Number.isFinite(parsedSalary) && parsedSalary >= 0 ? parsedSalary : undefined,
      photo: photo || WORKER_WELDER_IMAGE,
      machineKind,
      machineName: machineName.trim() || MACHINE_KIND_LABELS[machineKind],
      personalInfo: {
        phone: phone.trim(),
        cin: cin.trim(),
        address: address.trim(),
        hireDate: hireDate.trim(),
        notes: notes.trim(),
      },
      residencyExpiry: residencyExpiry.trim(),
      documents,
    };

    if (editingId) {
      onUpdateWorker(editingId, payload);
    } else {
      onAddWorker(payload);
    }
    setShowForm(false);
    setEditingId(null);
  };

  return (
    <div dir="rtl" className="space-y-6 animate-fade-slide-up pb-10 text-slate-800">
      {/* Header */}
      <div className="neu-card rounded-[20px] px-4 flex flex-wrap items-center justify-between gap-4 py-3.5">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="neu-btn flex h-12 w-12 items-center justify-center rounded-[20px] text-slate-800 hover:text-red-600 shrink-0"
            aria-label="رجوع"
          >
            <ArrowRight className="h-5 w-5" />
          </button>
          <div>
            <h2 className="style-thermal-title text-xl sm:text-2xl font-extrabold">
              إدارة العمال والأرشيف · WORKERS
            </h2>
            <p className="text-xs sm:text-sm text-slate-600">
              إضافة العمال، الآلات، المعلومات الشخصية، الوثائق، وتواريخ الإقامة
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={openAddForm}
          className="glass-btn-red flex items-center gap-2 rounded-[20px] px-5 py-3 text-base font-extrabold min-h-[52px]"
        >
          <Plus className="h-6 w-6 stroke-[2.75]" />
          <span>إضافة عامل جديد</span>
        </button>
      </div>

      {/* Tabs: Active vs Archive */}
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => setTab('active')}
          className={`flex items-center gap-2 rounded-[20px] px-4 py-2.5 text-sm font-extrabold transition-all min-h-[44px] ${
            tab === 'active'
              ? 'neu-pressed text-red-600'
              : 'neu-btn text-slate-700 hover:text-red-600'
          }`}
        >
          <Users className="h-4 w-4" />
          <span>العمال ({activeWorkers.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setTab('archive')}
          className={`flex items-center gap-2 rounded-[20px] px-4 py-2.5 text-sm font-extrabold transition-all min-h-[44px] ${
            tab === 'archive'
              ? 'neu-pressed text-red-600'
              : 'neu-btn text-slate-700 hover:text-red-600'
          }`}
        >
          <Archive className="h-4 w-4" />
          <span>أرشيف العمال ({archivedWorkers.length})</span>
        </button>
      </div>

      {/* Add / Edit Worker Form */}
      {showForm && (
        <section className="rounded-[20px] neu-card p-5 sm:p-6 animate-fade-slide-up">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-extrabold text-slate-800">
              {editingId ? 'تعديل بيانات العامل' : 'إضافة عامل جديد للورشة'}
            </h3>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="neu-btn-round flex h-10 w-10 items-center justify-center rounded-full text-slate-700 hover:text-red-600"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <form onSubmit={handleSaveWorker} className="space-y-4">
            <div className="flex flex-wrap items-center gap-4">
              <img
                src={photo}
                alt="صورة العامل"
                referrerPolicy="no-referrer"
                className="h-20 w-20 rounded-full object-cover"
              />
              <button
                type="button"
                onClick={() => workerPhotoRef.current?.click()}
                className="neu-btn inline-flex items-center gap-2 rounded-[20px] px-4 py-2.5 text-sm font-semibold text-slate-800 hover:text-red-600 min-h-[44px]"
              >
                <Upload className="h-4 w-4 text-red-600" />
                <span>رفع صورة العامل</span>
              </button>
              <input
                ref={workerPhotoRef}
                type="file"
                accept="image/*"
                onChange={handleWorkerPhotoUpload}
                className="hidden"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <label className="block">
                <span className="text-xs font-semibold text-slate-600">الاسم (Name)</span>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="الاسم الكامل..."
                  className="neu-inset mt-1 w-full rounded-[20px] px-3.5 py-2.5 text-sm font-bold text-slate-800 outline-none"
                />
              </label>

              <label className="block">
                <span className="text-xs font-semibold text-slate-600">الدولة (Country)</span>
                <div className="mt-1 flex items-center gap-2.5">
                  <div className="neu-card flex h-11 w-14 shrink-0 items-center justify-center rounded-[14px]">
                    <CountryFlagSvg
                      country={country}
                      idPrefix="form-preview"
                      className="h-6 w-9"
                    />
                  </div>
                  <select
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    className="neu-inset w-full rounded-[20px] px-3.5 py-2.5 text-sm font-bold text-slate-800 outline-none"
                  >
                    {WORKER_COUNTRIES.map((c) => (
                      <option key={c.code} value={c.code} className="bg-[#E0E5EC] text-slate-800">
                        {c.labelAr} · {c.labelFr}
                      </option>
                    ))}
                  </select>
                </div>
              </label>

              <div className="sm:col-span-2">
                <span className="text-xs font-semibold text-slate-600">
                  الشخصية (Character: Face / Helmet / Cap)
                </span>
                <div className="mt-1.5 grid grid-cols-3 gap-2.5">
                  {CHARACTER_STYLE_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setCharacterStyle(opt.value)}
                      className={`rounded-[20px] py-2.5 px-3 text-xs sm:text-sm font-extrabold transition-all min-h-[44px] ${
                        characterStyle === opt.value
                          ? 'neu-pressed text-red-600'
                          : 'neu-btn text-slate-700 hover:text-red-600'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <label className="block">
                <span className="text-xs font-semibold text-slate-600">الوظيفة (Job)</span>
                <input
                  type="text"
                  required
                  value={job}
                  onChange={(e) => setJob(e.target.value)}
                  placeholder="مثال: Soudeur / Découpe / Peinture"
                  className="neu-inset mt-1 w-full rounded-[20px] px-3.5 py-2.5 text-sm font-bold text-slate-800 outline-none"
                />
              </label>

              <label className="block">
                <span className="text-xs font-semibold text-slate-600">الأجرة (Salary DH)</span>
                <input
                  type="number"
                  min={0}
                  step="50"
                  value={salary}
                  onChange={(e) => setSalary(e.target.value)}
                  placeholder="مثال: 4000"
                  className="neu-inset mt-1 w-full rounded-[20px] px-3.5 py-2.5 text-sm font-mono font-bold text-red-600 tabular-nums outline-none"
                />
              </label>

              <label className="block">
                <span className="text-xs font-semibold text-slate-600">نوع الآلة الصغيرة</span>
                <select
                  value={machineKind}
                  onChange={(e) => {
                    const kind = e.target.value as MachineKind;
                    setMachineKind(kind);
                    setMachineName(MACHINE_KIND_LABELS[kind]);
                  }}
                  className="neu-inset mt-1 w-full rounded-[20px] px-3.5 py-2.5 text-sm font-bold text-slate-800 outline-none"
                >
                  {(Object.keys(MACHINE_KIND_LABELS) as MachineKind[]).map((k) => (
                    <option key={k} value={k} className="bg-[#E0E5EC] text-slate-800">
                      {MACHINE_KIND_LABELS[k]}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="text-xs font-semibold text-slate-600">اسم الآلة (Machine)</span>
                <input
                  type="text"
                  required
                  value={machineName}
                  onChange={(e) => setMachineName(e.target.value)}
                  placeholder="مثال: Poste à Souder"
                  className="neu-inset mt-1 w-full rounded-[20px] px-3.5 py-2.5 text-sm text-slate-800 outline-none"
                />
              </label>

              <label className="block">
                <span className="text-xs font-semibold text-slate-600">الهاتف (Phone)</span>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="06..."
                  className="neu-inset mt-1 w-full rounded-[20px] px-3.5 py-2.5 text-sm text-slate-800 outline-none"
                />
              </label>

              <label className="block">
                <span className="text-xs font-semibold text-slate-600">تاريخ البدء (Start Date)</span>
                <input
                  type="date"
                  value={hireDate}
                  onChange={(e) => setHireDate(e.target.value)}
                  className="neu-inset mt-1 w-full rounded-[20px] px-3.5 py-2.5 text-sm font-mono text-slate-800 outline-none"
                />
              </label>

              <label className="block">
                <span className="text-xs font-semibold text-slate-600">تاريخ انتهاء الإقامة</span>
                <input
                  type="date"
                  required
                  value={residencyExpiry}
                  onChange={(e) => setResidencyExpiry(e.target.value)}
                  className="neu-inset mt-1 w-full rounded-[20px] px-3.5 py-2.5 text-sm font-mono text-slate-800 outline-none"
                />
              </label>

              <label className="block">
                <span className="text-xs font-semibold text-slate-600">البطاقة الوطنية (CIN)</span>
                <input
                  type="text"
                  value={cin}
                  onChange={(e) => setCin(e.target.value)}
                  placeholder="EE..."
                  className="neu-inset mt-1 w-full rounded-[20px] px-3.5 py-2.5 text-sm text-slate-800 outline-none"
                />
              </label>

              <label className="block sm:col-span-2">
                <span className="text-xs font-semibold text-slate-600">ملاحظات (Notes)</span>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="ملاحظات عن العامل..."
                  className="neu-inset mt-1 w-full rounded-[20px] px-3.5 py-2.5 text-sm text-slate-800 outline-none"
                />
              </label>
            </div>

            {/* Documents Builder */}
            <div className="rounded-[20px] neu-inset p-4 space-y-3">
              <p className="text-xs font-extrabold text-red-600">الوثائق ({documents.length})</p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <input
                  type="text"
                  placeholder="اسم الوثيقة (مثال: بطاقة الإقامة)"
                  value={docTitle}
                  onChange={(e) => setDocTitle(e.target.value)}
                  className="neu-btn rounded-[20px] px-3.5 py-2 text-xs text-slate-800 outline-none"
                />
                <input
                  type="text"
                  placeholder="ملاحظة عن الوثيقة"
                  value={docNote}
                  onChange={(e) => setDocNote(e.target.value)}
                  className="neu-btn rounded-[20px] px-3.5 py-2 text-xs text-slate-800 outline-none"
                />
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => docPhotoRef.current?.click()}
                    className="neu-btn rounded-[20px] px-3 py-2 text-xs font-bold text-slate-700 hover:text-red-600"
                  >
                    {docImage ? 'تم اختيار صورة' : 'صورة الوثيقة'}
                  </button>
                  <button
                    type="button"
                    onClick={handleAddDocumentToDraft}
                    className="glass-btn-red flex-1 rounded-[20px] px-3 py-2 text-xs font-extrabold"
                  >
                    + وثيقة
                  </button>
                </div>
                <input
                  ref={docPhotoRef}
                  type="file"
                  accept="image/*"
                  onChange={handleDocPhotoUpload}
                  className="hidden"
                />
              </div>

              {documents.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {documents.map((d) => (
                    <div
                      key={d.id}
                      className="flex items-center justify-between gap-2 rounded-[20px] neu-card px-3 py-2"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        {d.image ? (
                          <img
                            src={d.image}
                            alt={d.title}
                            referrerPolicy="no-referrer"
                            className="h-8 w-8 rounded-[10px] object-cover"
                          />
                        ) : (
                          <FileText className="h-4 w-4 text-red-600 shrink-0" />
                        )}
                        <span className="truncate text-xs font-bold text-slate-800">{d.title}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setDocuments((prev) => prev.filter((item) => item.id !== d.id))
                        }
                        className="neu-btn-round flex h-7 w-7 items-center justify-center rounded-full text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <button
              type="submit"
              className="glass-btn-red flex items-center gap-2 rounded-[20px] px-6 py-3 text-sm font-extrabold min-h-[48px]"
            >
              <Check className="h-5 w-5" />
              <span>{editingId ? 'حفظ التعديلات' : 'حفظ العامل'}</span>
            </button>
          </form>
        </section>
      )}

      {/* Workers List: Floating Transparent Characters (3 per row desktop, 2 per row mobile) */}
      {tab === 'active' ? (
        activeWorkers.length === 0 ? (
          <div className="neu-card rounded-[20px] p-8 text-center">
            <EmptyMonochromeArt label="لا يوجد عمال حالياً" />
          </div>
        ) : isGerant ? (
          <ManagerWorkersList
            workers={activeWorkers}
            pointage={pointage}
            onSelectWorker={(worker) => setSelectedWorkerId(worker.id)}
          />
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 gap-x-6 gap-y-10 sm:gap-x-10 sm:gap-y-12 py-4">
            {activeWorkers.map((worker) => (
              <FloatingWorkerCharacter
                key={worker.id}
                worker={worker}
                hasProblem={getWorkerProblems(worker).length > 0}
                onClick={() => setSelectedWorkerId(worker.id)}
              />
            ))}
          </div>
        )
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {archivedWorkers.length === 0 ? (
            <div className="col-span-full rounded-[20px] neu-card p-6 text-center text-sm text-slate-500">
              <EmptyMonochromeArt label="الأرشيف فارغ. أي عامل يمسحو المدير كيتحفظ هنا أوتوماتيكيا." />
            </div>
          ) : (
            archivedWorkers.map((worker) => (
              <article key={worker.id} className="neu-card rounded-[20px] p-5">
                <div className="flex items-center gap-3">
                  <img
                    src={worker.photo}
                    alt={worker.name}
                    referrerPolicy="no-referrer"
                    className="h-14 w-14 rounded-full object-cover grayscale-[35%]"
                  />
                  <div className="min-w-0">
                    <h3 className="text-lg font-extrabold text-slate-800 truncate">{worker.name}</h3>
                    <p className="text-xs text-amber-700 font-semibold">
                      تأرشف بتاريخ: {worker.archivedAt ?? '—'}
                    </p>
                    <p className="text-xs text-slate-500">{worker.machineName}</p>
                  </div>
                </div>

                <div className="mt-4 flex items-center gap-2.5 style-topo-divider pt-3">
                  <button
                    type="button"
                    onClick={() => onRestoreWorker(worker.id)}
                    className="neu-btn flex flex-1 items-center justify-center gap-1.5 rounded-[20px] py-2.5 text-xs font-bold text-emerald-700 min-h-[44px]"
                  >
                    <RotateCcw className="h-4 w-4" />
                    <span>إرجاع للعمل</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onPermanentDeleteWorker(worker.id)}
                    className="neu-btn flex items-center justify-center gap-1.5 rounded-[20px] px-4 py-2.5 text-xs font-bold text-red-600 min-h-[44px]"
                  >
                    <Trash2 className="h-4 w-4" />
                    <span>حذف نهائي</span>
                  </button>
                </div>
              </article>
            ))
          )}
        </div>
      )}

      {/* Role-Based Worker Details Popup on Click */}
      {selectedWorker && (
        <div
          onClick={() => setSelectedWorkerId(null)}
          className="fixed inset-0 z-[80] flex items-center justify-center bg-[#E0E5EC]/75 backdrop-blur-sm p-4"
        >
          <article
            onClick={(e) => e.stopPropagation()}
            className="neu-card w-full max-w-lg max-h-[88vh] overflow-y-auto smooth-scroll rounded-[20px] p-5 sm:p-6 animate-fade-slide-up space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <img
                  src={selectedWorker.photo}
                  alt={selectedWorker.name}
                  referrerPolicy="no-referrer"
                  className="h-14 w-14 rounded-full object-cover shadow-[4px_4px_10px_#B8BCC4,-4px_-4px_10px_#FFFFFF]"
                />
                <div className="min-w-0">
                  <h3 className="text-lg font-extrabold text-slate-800 truncate">
                    {selectedWorker.name}
                  </h3>
                  <div className="mt-1 flex items-center gap-2">
                    <CountryFlagSvg
                      country={selectedWorker.country}
                      idPrefix="pop-flag"
                      className="h-4 w-6 shrink-0"
                    />
                    <span className="text-xs font-bold text-slate-600">
                      {resolveCountryOption(selectedWorker.country).labelFr}
                    </span>
                  </div>
                </div>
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

            {isGerant ? (
              /* MANAGER / GÉRANT POPUP: Complete worker info + current activity + attendance */
              <>
                <ManagerWorkerDetailsContent
                  worker={selectedWorker}
                  pointage={pointage}
                  showHeader={false}
                />

                {/* Daily attendance toggle for Gérant */}
                {onSetPointage && (
                  <div className="grid grid-cols-2 gap-2.5">
                    {(() => {
                      const rec = pointage[`${today}__${selectedWorker.id}`];
                      const isPresent = !rec || rec.status === 'present';
                      return (
                        <>
                          <button
                            type="button"
                            onClick={() => onSetPointage(selectedWorker.id, 'present', rec?.hours || 8)}
                            className={`flex items-center justify-center gap-2 rounded-[20px] py-2.5 text-xs font-extrabold ${
                              isPresent ? 'neu-pressed text-emerald-700' : 'neu-btn text-slate-700'
                            }`}
                          >
                            <UserCheck className="h-4 w-4" />
                            <span>حاضر اليوم</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onSetPointage(selectedWorker.id, 'absent', 0)}
                            className={`flex items-center justify-center gap-2 rounded-[20px] py-2.5 text-xs font-extrabold ${
                              !isPresent ? 'neu-pressed text-red-600' : 'neu-btn text-slate-700'
                            }`}
                          >
                            <UserX className="h-4 w-4" />
                            <span>غائب اليوم</span>
                          </button>
                        </>
                      );
                    })()}
                  </div>
                )}

                <div className="flex items-center gap-2.5 style-topo-divider pt-3">
                  <button
                    type="button"
                    onClick={() => {
                      const target = selectedWorker;
                      setSelectedWorkerId(null);
                      openEditForm(target);
                    }}
                    className="neu-btn flex flex-1 items-center justify-center gap-1.5 rounded-[20px] py-2.5 text-xs font-bold text-slate-800 hover:text-red-600 min-h-[44px]"
                  >
                    <Edit3 className="h-4 w-4 text-red-600" />
                    <span>تعديل</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const id = selectedWorker.id;
                      setSelectedWorkerId(null);
                      onArchiveWorker(id);
                    }}
                    className="neu-btn flex items-center justify-center gap-1.5 rounded-[20px] px-4 py-2.5 text-xs font-bold text-red-600 min-h-[44px]"
                  >
                    <Trash2 className="h-4 w-4" />
                    <span>حذف / أرشيف</span>
                  </button>
                </div>
              </>
            ) : (
              /* ADMIN POPUP: Full worker info, attendance toggle, and edit/archive controls */
              <>
                <div className="neu-inset grid grid-cols-2 gap-3 rounded-[20px] p-4 text-xs sm:text-sm">
                  <div>
                    <span className="text-slate-500">الآلة (Machine)</span>
                    <div className="mt-1">
                      <WorkerMachineBadge
                        machineKind={selectedWorker.machineKind}
                        machineName={selectedWorker.machineName}
                        compact
                      />
                    </div>
                  </div>
                  <div>
                    <span className="text-slate-500">الوظيفة (Job)</span>
                    <p className="mt-1 font-extrabold text-slate-800">
                      {selectedWorker.job || selectedWorker.machineName}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500">الأجرة (Salaire)</span>
                    <p className="mt-1 font-mono font-black text-red-600 tabular-nums" dir="ltr">
                      {typeof selectedWorker.salary === 'number'
                        ? `${selectedWorker.salary.toLocaleString('fr-FR')} DH`
                        : '—'}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500">الهاتف (Téléphone)</span>
                    <p className="mt-1 font-mono font-bold text-slate-800 tabular-nums" dir="ltr">
                      {selectedWorker.personalInfo.phone || '—'}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500">أيام العمل (Jours travaillés)</span>
                    <p className="mt-1 font-mono font-black text-emerald-700 tabular-nums">
                      {countWorkerDaysWorked(selectedWorker, pointage)} يوم
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500">تاريخ البدء / الإقامة</span>
                    <p className="mt-1 font-mono text-xs font-bold text-slate-700 tabular-nums" dir="ltr">
                      {selectedWorker.personalInfo.hireDate || '—'} · {selectedWorker.residencyExpiry}
                    </p>
                  </div>
                  {selectedWorker.personalInfo.notes && (
                    <div className="col-span-2">
                      <span className="text-slate-500">ملاحظات (Notes)</span>
                      <p className="mt-0.5 font-semibold text-slate-800">
                        {selectedWorker.personalInfo.notes}
                      </p>
                    </div>
                  )}
                </div>

                {onSetPointage && (
                  <div className="grid grid-cols-2 gap-2.5">
                    {(() => {
                      const rec = pointage[`${today}__${selectedWorker.id}`];
                      const isPresent = !rec || rec.status === 'present';
                      return (
                        <>
                          <button
                            type="button"
                            onClick={() => onSetPointage(selectedWorker.id, 'present', rec?.hours || 8)}
                            className={`flex items-center justify-center gap-2 rounded-[20px] py-2.5 text-xs font-extrabold ${
                              isPresent ? 'neu-pressed text-emerald-700' : 'neu-btn text-slate-700'
                            }`}
                          >
                            <UserCheck className="h-4 w-4" />
                            <span>حاضر اليوم</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onSetPointage(selectedWorker.id, 'absent', 0)}
                            className={`flex items-center justify-center gap-2 rounded-[20px] py-2.5 text-xs font-extrabold ${
                              !isPresent ? 'neu-pressed text-red-600' : 'neu-btn text-slate-700'
                            }`}
                          >
                            <UserX className="h-4 w-4" />
                            <span>غائب اليوم</span>
                          </button>
                        </>
                      );
                    })()}
                  </div>
                )}

                <div className="flex items-center gap-2.5 style-topo-divider pt-3">
                  <button
                    type="button"
                    onClick={() => {
                      const target = selectedWorker;
                      setSelectedWorkerId(null);
                      openEditForm(target);
                    }}
                    className="neu-btn flex flex-1 items-center justify-center gap-1.5 rounded-[20px] py-2.5 text-xs font-bold text-slate-800 hover:text-red-600 min-h-[44px]"
                  >
                    <Edit3 className="h-4 w-4 text-red-600" />
                    <span>تعديل</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const id = selectedWorker.id;
                      setSelectedWorkerId(null);
                      onArchiveWorker(id);
                    }}
                    className="neu-btn flex items-center justify-center gap-1.5 rounded-[20px] px-4 py-2.5 text-xs font-bold text-red-600 min-h-[44px]"
                  >
                    <Trash2 className="h-4 w-4" />
                    <span>حذف / أرشيف</span>
                  </button>
                </div>
              </>
            )}
          </article>
        </div>
      )}
    </div>
  );
};
