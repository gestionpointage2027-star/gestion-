import { useState } from 'react';
import { Package, Plus, Trash2, AlertTriangle, Check } from 'lucide-react';
import type { StockItem } from '../types';
import { SubPageHeader } from './SubPageHeader';
import { PrintDownloadBar } from './PrintDownloadBar';
import { PhotoPicker } from './PhotoPicker';
import { ImageViewerModal } from './ImageViewerModal';
import { ConfirmDialog } from './ConfirmDialog';
import { LottieState } from './LottieState';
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
    <div className="iron-bg min-h-screen pb-28 text-white">
      <SubPageHeader
        title="STOCK"
        subtitle={`${items.length} matériau(x)`}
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
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-white/25 bg-white/14 hover:bg-white/22 px-4 py-2 text-sm font-semibold text-white whitespace-nowrap backdrop-blur-md"
          >
            <Plus className="h-4 w-4" />
            <span>Ajouter</span>
          </button>
        }
      />

      <div className="mx-auto max-w-4xl px-4 sm:px-6 py-5">
        <div className="flex flex-wrap items-center justify-between gap-3 no-print">
          <div className="text-sm text-white/65">
            {items.length} matériau(x)
            {zeroCount > 0 && (
              <>
                <span className="mx-2">·</span>
                <span className="font-semibold text-amber-300">
                  {zeroCount} épuisé(s)
                </span>
              </>
            )}
          </div>
          <PrintDownloadBar onDownload={handleDownload} />
        </div>

        {/* Summary KPI Strip */}
        <div className="mt-4 grid grid-cols-3 gap-3">
          <div className="glass-card glass-shine animate-card-pop rounded-2xl p-4" style={{ animationDelay: '30ms' }}>
            <div className="text-xs text-white/60">Entrée</div>
            <div className="mt-1 font-mono tabular-nums text-xl sm:text-2xl font-bold text-emerald-300">
              {totalEntree}
            </div>
          </div>
          <div className="glass-card glass-shine animate-card-pop rounded-2xl p-4" style={{ animationDelay: '80ms' }}>
            <div className="text-xs text-white/60">Sortie</div>
            <div className="mt-1 font-mono tabular-nums text-xl sm:text-2xl font-bold text-white/85">
              {totalSortie}
            </div>
          </div>
          <div className="glass-card glass-shine animate-card-pop rounded-2xl p-4" style={{ animationDelay: '130ms' }}>
            <div className="text-xs text-white/60">Reste</div>
            <div className="mt-1 font-mono tabular-nums text-xl sm:text-2xl font-bold text-white">
              {totalReste}
            </div>
          </div>
        </div>

        {/* Add Product Form with Photo Upload */}
        {showAdd && (
          <form
            onSubmit={handleAdd}
            className="glass-card animate-card-pop mt-5 rounded-[28px] p-5 no-print"
          >
            <h2 className="text-lg font-semibold text-white">
              Nouveau matériau
            </h2>
            <div className="mt-4 flex flex-col sm:flex-row gap-4">
              <div className="flex flex-col items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (photo) setViewer({ src: photo, title: name || 'Photo matériau' });
                  }}
                  className="glass-circle flex h-24 w-24 items-center justify-center overflow-hidden rounded-2xl"
                >
                  {photo ? (
                    <img src={photo} alt="Aperçu" className="h-full w-full object-cover" />
                  ) : (
                    <Package className="h-10 w-10 text-white/60" strokeWidth={1.5} />
                  )}
                </button>
                <PhotoPicker
                  label="Photo produit"
                  onPhotoSelected={setPhoto}
                  className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-full border border-white/22 bg-white/12 px-3.5 text-xs font-semibold text-white"
                />
              </div>

              <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="text-xs font-medium text-white/70">Nom du matériau</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ex: Tôle inox, Brique réfractaire…"
                    className="glass-input mt-1 min-h-[46px] w-full rounded-2xl px-4 text-base"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-white/70">Quantité Entrée</label>
                  <input
                    type="number"
                    step="any"
                    min="0"
                    value={entree}
                    onChange={(e) => setEntree(e.target.value)}
                    placeholder="0"
                    className="glass-input mt-1 min-h-[46px] w-full rounded-2xl px-4 font-mono text-base"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-white/70">Unité (optionnel)</label>
                  <input
                    type="text"
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                    placeholder="Ex: kg, m, pièce…"
                    className="glass-input mt-1 min-h-[46px] w-full rounded-2xl px-4 text-base"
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
                className="min-h-[46px] rounded-2xl border border-white/15 bg-white/8 px-5 text-sm font-semibold text-white"
              >
                Annuler
              </button>
              <button
                type="submit"
                className="inline-flex min-h-[46px] items-center gap-2 rounded-2xl border border-white/30 bg-white/20 hover:bg-white/28 px-6 text-sm font-semibold text-white"
              >
                <Check className="h-4 w-4" />
                Enregistrer
              </button>
            </div>
          </form>
        )}

        {/* Dedicated Material Page View */}
        {selectedItem ? (
          <div className="glass-card animate-card-pop mt-5 rounded-[28px] p-6 print-sheet">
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
                  className="glass-circle h-44 w-44 overflow-hidden rounded-3xl flex items-center justify-center"
                >
                  {selectedItem.photo ? (
                    <img src={selectedItem.photo} alt={selectedItem.name} className="h-full w-full object-cover" />
                  ) : (
                    <Package className="h-14 w-14 text-white/60" strokeWidth={1.4} />
                  )}
                </button>
                <div className="no-print">
                  <PhotoPicker
                    label="Changer la photo"
                    onPhotoSelected={(url) => onUpdate({ ...selectedItem, photo: url, updatedAt: activeDate })}
                    className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-full border border-white/22 bg-white/12 px-4 text-xs font-semibold text-white"
                  />
                </div>
              </div>

              <div className="flex-1">
                <h2 className="text-3xl font-semibold text-white">
                  {selectedItem.name}
                </h2>
                <p className="mt-1 text-xs text-white/55">
                  Mis à jour le {formatDateFR(selectedItem.updatedAt)}
                </p>

                <div className="mt-5 space-y-3">
                  <div>
                    <label className="text-xs font-semibold tracking-wide text-emerald-300">
                      ENTRÉE {selectedItem.unit ? `(${selectedItem.unit})` : ''}
                    </label>
                    <input
                      type="number"
                      step="any"
                      min="0"
                      value={selectedItem.entree}
                      onChange={(e) => handleNumberChange(selectedItem, 'entree', e.target.value)}
                      className="glass-input mt-1 min-h-[50px] w-full rounded-2xl px-4 font-mono text-2xl font-bold text-emerald-300"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold tracking-wide text-white/70">
                      SORTIE {selectedItem.unit ? `(${selectedItem.unit})` : ''}
                    </label>
                    <input
                      type="number"
                      step="any"
                      min="0"
                      value={selectedItem.sortie}
                      onChange={(e) => handleNumberChange(selectedItem, 'sortie', e.target.value)}
                      className="glass-input mt-1 min-h-[50px] w-full rounded-2xl px-4 font-mono text-2xl font-bold text-white"
                    />
                  </div>
                  <div
                    className={`rounded-2xl border p-4 ${
                      selectedItem.entree - selectedItem.sortie <= 0
                        ? 'border-amber-400/60 bg-amber-500/18 text-amber-200'
                        : 'border-white/18 bg-white/8 text-white'
                    }`}
                  >
                    <div className="text-xs font-semibold tracking-wide opacity-80">RESTE (Entrée − Sortie)</div>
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
                    className="min-h-[46px] rounded-2xl border border-white/16 bg-white/10 px-5 text-sm font-semibold text-white"
                  >
                    Retour
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(selectedItem)}
                    className="inline-flex min-h-[46px] items-center gap-2 rounded-2xl border border-red-400/35 bg-red-600/80 hover:bg-red-600 px-5 text-sm font-semibold text-white"
                  >
                    <Trash2 className="h-4 w-4" />
                    Supprimer
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : items.length === 0 ? (
          <div className="glass-card animate-card-pop mt-8 rounded-[28px] p-10 text-center">
            <LottieState kind="empty" size={96} />
            <h2 className="mt-2 text-xl font-semibold text-white">
              Aucun matériau dans le stock
            </h2>
            <p className="mt-1.5 text-sm text-white/60">
              Cliquez sur « Ajouter » pour enregistrer vos matières premières.
            </p>
          </div>
        ) : (
          <div className="mt-5 space-y-3.5 print-sheet">
            <div className="hidden print:block mb-4 border-b-2 border-black pb-2">
              <h2 className="text-2xl font-bold">{companyName} — FICHE DE STOCK</h2>
              <p className="text-sm">Date : {formatDateFR(activeDate)}</p>
            </div>
            {items.map((item, idx) => {
              const reste = Math.round((item.entree - item.sortie) * 100) / 100;
              const isEmpty = reste <= 0;
              return (
                <div
                  key={item.id}
                  style={{ animationDelay: `${Math.min(idx * 45, 320)}ms` }}
                  className={`animate-card-pop rounded-[26px] p-4 sm:p-5 print-break-inside-avoid transition-colors border ${
                    isEmpty
                      ? 'bg-amber-500/16 border-amber-400/60 backdrop-blur-lg'
                      : 'glass-card glass-shine'
                  }`}
                >
                  <div className="flex items-start gap-3.5 sm:gap-4">
                    {/* Small Square Photo — click to enlarge fullscreen */}
                    <div className="flex flex-col items-center gap-1.5 shrink-0">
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
                        aria-label={`Agrandir photo de ${item.name}`}
                        className="glass-circle h-16 w-16 sm:h-20 sm:w-20 overflow-hidden rounded-2xl flex items-center justify-center"
                      >
                        {item.photo ? (
                          <img
                            src={item.photo}
                            alt={item.name}
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <Package className="h-7 w-7 text-white/65" strokeWidth={1.5} />
                        )}
                      </button>
                      <div className="no-print">
                        <PhotoPicker
                          iconOnly
                          label={`Photo ${item.name}`}
                          onPhotoSelected={(url) => onUpdate({ ...item, photo: url, updatedAt: activeDate })}
                          className="flex h-7 w-12 items-center justify-center rounded-full border border-white/20 bg-white/12 text-white"
                        />
                      </div>
                    </div>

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
                          <h3 className="text-xl font-semibold text-white truncate">
                            {item.name}
                          </h3>
                          {isEmpty && (
                            <div className="mt-0.5 inline-flex items-center gap-1 text-xs font-semibold text-amber-300">
                              <AlertTriangle className="h-3.5 w-3.5" />
                              <span>Stock épuisé (0)</span>
                            </div>
                          )}
                        </button>

                        <button
                          type="button"
                          aria-label={`Supprimer ${item.name}`}
                          onClick={() => setDeleteTarget(item)}
                          className="no-print flex min-h-[38px] min-w-[38px] shrink-0 items-center justify-center rounded-full text-red-400 hover:bg-red-500/20"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      {/* Entrée on top, Sortie below, Reste calculated alone */}
                      <div className="mt-3 space-y-2">
                        <div className="flex items-center justify-between gap-3">
                          <span className="text-xs font-semibold text-emerald-300 w-14">
                            Entrée
                          </span>
                          <input
                            type="number"
                            step="any"
                            min="0"
                            value={item.entree}
                            onChange={(e) => handleNumberChange(item, 'entree', e.target.value)}
                            className="glass-input min-h-[40px] w-full max-w-[150px] rounded-xl px-3 text-right font-mono tabular-nums text-base font-bold text-emerald-300"
                          />
                        </div>
                        <div className="flex items-center justify-between gap-3">
                          <span className="text-xs font-semibold text-white/65 w-14">
                            Sortie
                          </span>
                          <input
                            type="number"
                            step="any"
                            min="0"
                            value={item.sortie}
                            onChange={(e) => handleNumberChange(item, 'sortie', e.target.value)}
                            className="glass-input min-h-[40px] w-full max-w-[150px] rounded-xl px-3 text-right font-mono tabular-nums text-base font-bold text-white"
                          />
                        </div>
                        <div className="flex items-center justify-between gap-3 border-t border-white/14 pt-2">
                          <span className="text-xs font-semibold text-white/80">
                            Reste
                          </span>
                          <span className={`font-mono tabular-nums text-lg font-bold ${isEmpty ? 'text-amber-300' : 'text-white'}`}>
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
