import { useState } from 'react';
import { Package, Plus, Trash2, AlertTriangle, Check } from 'lucide-react';
import type { StockItem } from '../types';
import { SubPageHeader } from './SubPageHeader';
import { PrintDownloadBar } from './PrintDownloadBar';
import { PhotoPicker } from './PhotoPicker';
import { ImageViewerModal } from './ImageViewerModal';
import { ConfirmDialog } from './ConfirmDialog';
import { formatDateFR, makeId } from '../utils/date';
import { buildStockHtml, downloadTextFile } from '../utils/export';
import { playSound } from '../utils/sounds';

interface StockViewProps {
  items: StockItem[];
  activeDate: string;
  companyName: string;
  onBack: () => void;
  onAdd: (item: StockItem) => void;
  onUpdate: (item: StockItem) => void;
  onDelete: (id: string) => void;
}

export function StockView({
  items,
  activeDate,
  companyName,
  onBack,
  onAdd,
  onUpdate,
  onDelete,
}: StockViewProps) {
  const [name, setName] = useState('');
  const [entree, setEntree] = useState('');
  const [unit, setUnit] = useState('');
  const [photo, setPhoto] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [viewer, setViewer] = useState<{ src: string; title: string } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<StockItem | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const selectedItem = items.find((i) => i.id === selectedId) ?? null;

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) {
      playSound('error');
      return;
    }
    const q = Math.max(0, Number(entree.replace(',', '.')) || 0);
    const newItem: StockItem = {
      id: makeId('stk'),
      name: cleanName,
      entree: q,
      sortie: 0,
      unit: unit.trim(),
      photo,
      createdAt: activeDate,
      updatedAt: activeDate,
    };
    onAdd(newItem);
    if (q <= 0) {
      playSound('alert');
    } else {
      playSound('success');
    }
    setName('');
    setEntree('');
    setUnit('');
    setPhoto('');
    setShowAdd(false);
  };

  const handleNumberChange = (item: StockItem, field: 'entree' | 'sortie', raw: string) => {
    const val = Math.max(0, Number(raw.replace(',', '.')) || 0);
    const updated: StockItem = {
      ...item,
      [field]: val,
      updatedAt: activeDate,
    };
    const prevReste = item.entree - item.sortie;
    const nextReste = updated.entree - updated.sortie;
    onUpdate(updated);
    if (prevReste > 0 && nextReste <= 0) {
      playSound('alert');
    }
  };

  const handleDownload = () => {
    const html = buildStockHtml(items, activeDate, companyName);
    downloadTextFile(html, `Stock_${companyName.replace(/\s+/g, '_')}_${activeDate}.html`);
  };

  const totalEntree = items.reduce((s, i) => s + i.entree, 0);
  const totalSortie = items.reduce((s, i) => s + i.sortie, 0);
  const totalReste = totalEntree - totalSortie;
  const zeroCount = items.filter((i) => i.entree - i.sortie <= 0).length;

  return (
    <div className="min-h-screen bg-[#eef1f5] dark:bg-[#0f141c] pb-16">
      <SubPageHeader
        title="STOCK"
        subtitle={`Matières premières · ${formatDateFR(activeDate)}`}
        onBack={() => {
          if (selectedItem) {
            setSelectedId(null);
          } else {
            onBack();
          }
        }}
        right={
          <button
            type="button"
            onClick={() => {
              playSound('tick');
              setShowAdd((v) => !v);
            }}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl bg-amber-600 hover:bg-amber-500 px-4 py-2 text-sm font-bold text-white active:scale-95 transition whitespace-nowrap"
          >
            <Plus className="h-5 w-5" />
            <span>Ajouter</span>
          </button>
        }
      />

      <div className="mx-auto max-w-4xl px-4 sm:px-6 py-5">
        <div className="flex flex-wrap items-center justify-between gap-3 no-print">
          <div className="text-sm text-slate-600 dark:text-slate-400">
            {items.length} matériau(x)
            {zeroCount > 0 && (
              <>
                <span className="mx-2">·</span>
                <span className="font-bold text-amber-700 dark:text-amber-400">
                  {zeroCount} épuisé(s)
                </span>
              </>
            )}
          </div>
          <PrintDownloadBar onDownload={handleDownload} />
        </div>

        {/* Summary row */}
        <div className="mt-4 grid grid-cols-3 gap-3">
          <div className="rounded-2xl bg-white dark:bg-[#1a2230] p-4 shadow-sm">
            <div className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">Total Entrée</div>
            <div className="mt-1 font-mono tabular-nums text-xl sm:text-2xl font-bold text-emerald-700 dark:text-emerald-400">
              {totalEntree}
            </div>
          </div>
          <div className="rounded-2xl bg-white dark:bg-[#1a2230] p-4 shadow-sm">
            <div className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">Total Sortie</div>
            <div className="mt-1 font-mono tabular-nums text-xl sm:text-2xl font-bold text-slate-700 dark:text-slate-200">
              {totalSortie}
            </div>
          </div>
          <div className="rounded-2xl bg-white dark:bg-[#1a2230] p-4 shadow-sm">
            <div className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">Total Reste</div>
            <div className="mt-1 font-mono tabular-nums text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
              {totalReste}
            </div>
          </div>
        </div>

        {/* Add Material Form */}
        {showAdd && (
          <form
            onSubmit={handleAdd}
            className="mt-5 rounded-3xl bg-white dark:bg-[#1a2230] p-5 shadow-md border border-slate-200 dark:border-slate-800 no-print"
          >
            <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
              Nouveau matériau
            </h2>
            <div className="mt-4 flex flex-col sm:flex-row gap-4">
              <div className="flex flex-col items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (photo) setViewer({ src: photo, title: name || 'Photo matériau' });
                  }}
                  className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-2xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                >
                  {photo ? (
                    <img src={photo} alt="Aperçu" className="h-full w-full object-cover" />
                  ) : (
                    <Package className="h-10 w-10 text-slate-400" />
                  )}
                </button>
                <PhotoPicker label="Caméra" onPhotoSelected={setPhoto} />
              </div>

              <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                    Nom du matériau
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ex: Tôle inox, Brique réfractaire…"
                    className="mt-1 min-h-[48px] w-full rounded-2xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-4 text-base text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                    Quantité Entrée
                  </label>
                  <input
                    type="number"
                    step="any"
                    min="0"
                    value={entree}
                    onChange={(e) => setEntree(e.target.value)}
                    placeholder="0"
                    className="mt-1 min-h-[48px] w-full rounded-2xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-4 font-mono text-base text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                    Unité (optionnel)
                  </label>
                  <input
                    type="text"
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                    placeholder="Ex: kg, m, pièce…"
                    className="mt-1 min-h-[48px] w-full rounded-2xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-4 text-base text-slate-900 dark:text-white"
                  />
                </div>
              </div>
            </div>

            <div className="mt-5 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => {
                  playSound('back');
                  setShowAdd(false);
                }}
                className="min-h-[48px] rounded-2xl bg-slate-100 dark:bg-slate-800 px-5 text-base font-semibold text-slate-700 dark:text-slate-200"
              >
                Annuler
              </button>
              <button
                type="submit"
                className="inline-flex min-h-[48px] items-center gap-2 rounded-2xl bg-emerald-600 hover:bg-emerald-700 px-6 text-base font-bold text-white"
              >
                <Check className="h-5 w-5" />
                Enregistrer
              </button>
            </div>
          </form>
        )}

        {/* Dedicated Material Page View */}
        {selectedItem ? (
          <div className="mt-5 rounded-3xl bg-white dark:bg-[#1a2230] p-6 shadow-md print-sheet">
            <div className="flex flex-col sm:flex-row gap-6">
              <div className="flex flex-col items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    if (selectedItem.photo) {
                      playSound('tick');
                      setViewer({ src: selectedItem.photo, title: selectedItem.name });
                    }
                  }}
                  className="h-44 w-44 overflow-hidden rounded-3xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center"
                >
                  {selectedItem.photo ? (
                    <img src={selectedItem.photo} alt={selectedItem.name} className="h-full w-full object-cover" />
                  ) : (
                    <Package className="h-14 w-14 text-slate-400" />
                  )}
                </button>
                <div className="no-print">
                  <PhotoPicker
                    label="Changer la photo"
                    onPhotoSelected={(url) => onUpdate({ ...selectedItem, photo: url, updatedAt: activeDate })}
                  />
                </div>
              </div>

              <div className="flex-1">
                <h2 className="font-display text-4xl font-bold text-slate-900 dark:text-white">
                  {selectedItem.name}
                </h2>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  Mis à jour le {formatDateFR(selectedItem.updatedAt)}
                </p>

                <div className="mt-5 space-y-3">
                  <div>
                    <label className="text-sm font-bold text-emerald-700 dark:text-emerald-400">
                      ENTRÉE {selectedItem.unit ? `(${selectedItem.unit})` : ''}
                    </label>
                    <input
                      type="number"
                      step="any"
                      min="0"
                      value={selectedItem.entree}
                      onChange={(e) => handleNumberChange(selectedItem, 'entree', e.target.value)}
                      className="mt-1 min-h-[52px] w-full rounded-2xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-4 font-mono text-2xl font-bold text-emerald-700 dark:text-emerald-400"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-bold text-slate-700 dark:text-slate-300">
                      SORTIE {selectedItem.unit ? `(${selectedItem.unit})` : ''}
                    </label>
                    <input
                      type="number"
                      step="any"
                      min="0"
                      value={selectedItem.sortie}
                      onChange={(e) => handleNumberChange(selectedItem, 'sortie', e.target.value)}
                      className="mt-1 min-h-[52px] w-full rounded-2xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-4 font-mono text-2xl font-bold text-slate-900 dark:text-white"
                    />
                  </div>
                  <div
                    className={`rounded-2xl p-4 ${
                      selectedItem.entree - selectedItem.sortie <= 0
                        ? 'bg-yellow-200 dark:bg-yellow-900/50 text-yellow-950 dark:text-yellow-200'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white'
                    }`}
                  >
                    <div className="text-sm font-semibold">RESTE (Entrée − Sortie)</div>
                    <div className="font-mono tabular-nums text-3xl font-bold">
                      {selectedItem.entree - selectedItem.sortie} {selectedItem.unit}
                    </div>
                  </div>
                </div>

                <div className="mt-6 flex items-center justify-between no-print">
                  <button
                    type="button"
                    onClick={() => {
                      playSound('tick');
                      setSelectedId(null);
                    }}
                    className="min-h-[48px] rounded-2xl bg-slate-200 dark:bg-slate-800 px-5 text-base font-semibold text-slate-800 dark:text-slate-100"
                  >
                    Retour à la liste
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(selectedItem)}
                    className="inline-flex min-h-[48px] items-center gap-2 rounded-2xl bg-red-600 hover:bg-red-700 px-5 text-base font-semibold text-white"
                  >
                    <Trash2 className="h-5 w-5" />
                    Supprimer
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : items.length === 0 ? (
          <div className="mt-8 rounded-3xl bg-white dark:bg-[#1a2230] p-10 text-center shadow-sm">
            <Package className="mx-auto h-12 w-12 text-slate-400" />
            <h2 className="mt-3 font-display text-3xl font-bold text-slate-900 dark:text-white">
              Aucun matériau dans le stock
            </h2>
            <p className="mt-2 text-base text-slate-500 dark:text-slate-400">
              Cliquez sur « Ajouter » pour enregistrer vos matières premières.
            </p>
          </div>
        ) : (
          <div className="mt-5 space-y-4 print-sheet">
            <div className="hidden print:block mb-4 border-b-2 border-black pb-2">
              <h2 className="text-2xl font-bold">{companyName} — FICHE DE STOCK</h2>
              <p className="text-sm">Date : {formatDateFR(activeDate)}</p>
            </div>
            {items.map((item) => {
              const reste = Math.round((item.entree - item.sortie) * 100) / 100;
              const isEmpty = reste <= 0;
              return (
                <div
                  key={item.id}
                  className={`rounded-3xl p-4 sm:p-5 shadow-sm print-break-inside-avoid transition-colors border ${
                    isEmpty
                      ? 'bg-yellow-100 dark:bg-yellow-900/35 border-yellow-400 dark:border-yellow-600'
                      : 'bg-white dark:bg-[#1a2230] border-transparent'
                  }`}
                >
                  <div className="flex items-start gap-4">
                    {/* Square Photo — click to enlarge */}
                    <button
                      type="button"
                      onClick={() => {
                        if (item.photo) {
                          playSound('tick');
                          setViewer({ src: item.photo, title: item.name });
                        } else {
                          playSound('tick');
                          setSelectedId(item.id);
                        }
                      }}
                      className="h-20 w-20 sm:h-24 sm:w-24 shrink-0 overflow-hidden rounded-2xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center"
                    >
                      {item.photo ? (
                        <img
                          src={item.photo}
                          alt={item.name}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <Package className="h-8 w-8 text-slate-400" />
                      )}
                    </button>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            playSound('tick');
                            setSelectedId(item.id);
                          }}
                          className="text-left min-w-0"
                        >
                          <h3 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white truncate">
                            {item.name}
                          </h3>
                          {isEmpty && (
                            <div className="mt-0.5 inline-flex items-center gap-1 text-sm font-bold text-yellow-900 dark:text-yellow-300">
                              <AlertTriangle className="h-4 w-4" />
                              <span>Stock épuisé (0)</span>
                            </div>
                          )}
                        </button>

                        <button
                          type="button"
                          aria-label={`Supprimer ${item.name}`}
                          onClick={() => setDeleteTarget(item)}
                          className="no-print flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30"
                        >
                          <Trash2 className="h-5 w-5" />
                        </button>
                      </div>

                      {/* Entrée on top, Sortie below, Reste calculated alone */}
                      <div className="mt-3 space-y-2">
                        <div className="flex items-center justify-between gap-3">
                          <span className="text-sm font-bold text-emerald-700 dark:text-emerald-400 w-20">
                            Entrée
                          </span>
                          <input
                            type="number"
                            step="any"
                            min="0"
                            value={item.entree}
                            onChange={(e) => handleNumberChange(item, 'entree', e.target.value)}
                            className="min-h-[44px] w-full max-w-[160px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-right font-mono tabular-nums text-lg font-bold text-emerald-700 dark:text-emerald-400"
                          />
                        </div>
                        <div className="flex items-center justify-between gap-3">
                          <span className="text-sm font-bold text-slate-600 dark:text-slate-300 w-20">
                            Sortie
                          </span>
                          <input
                            type="number"
                            step="any"
                            min="0"
                            value={item.sortie}
                            onChange={(e) => handleNumberChange(item, 'sortie', e.target.value)}
                            className="min-h-[44px] w-full max-w-[160px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-right font-mono tabular-nums text-lg font-bold text-slate-900 dark:text-white"
                          />
                        </div>
                        <div className="flex items-center justify-between gap-3 border-t border-slate-200 dark:border-slate-700 pt-2">
                          <span className="text-sm font-bold text-slate-900 dark:text-white">
                            Reste
                          </span>
                          <span className="font-mono tabular-nums text-2xl font-bold text-slate-900 dark:text-white">
                            {reste} {item.unit}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <ImageViewerModal src={viewer?.src ?? null} title={viewer?.title} onClose={() => setViewer(null)} />
      <ConfirmDialog
        open={!!deleteTarget}
        message={
          deleteTarget
            ? `Voulez-vous vraiment supprimer « ${deleteTarget.name} » du stock ?`
            : ''
        }
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            onDelete(deleteTarget.id);
            if (selectedId === deleteTarget.id) setSelectedId(null);
          }
          setDeleteTarget(null);
        }}
      />
    </div>
  );
}
