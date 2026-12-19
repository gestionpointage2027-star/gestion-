import { useState } from 'react';
import { Hammer, Plus, ShoppingCart, Trash2 } from 'lucide-react';
import type { ModelItem } from '../types';
import { SubPageHeader } from './SubPageHeader';
import { PhotoPicker } from './PhotoPicker';
import { ImageViewerModal } from './ImageViewerModal';
import { ConfirmDialog } from './ConfirmDialog';
import { formatMoneyDH, makeId } from '../utils/date';
import { playSound } from '../utils/sounds';

interface ModelesViewProps {
  models: ModelItem[];
  cartCount: number;
  activeDate: string;
  onBack: () => void;
  onOpenCart: () => void;
  onAddModel: (model: ModelItem) => void;
  onUpdateModel: (model: ModelItem) => void;
  onDeleteModel: (id: string) => void;
  onAddToCart: (model: ModelItem) => void;
}

export function ModelesView({
  models,
  cartCount,
  activeDate,
  onBack,
  onOpenCart,
  onAddModel,
  onUpdateModel,
  onDeleteModel,
  onAddToCart,
}: ModelesViewProps) {
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [photo, setPhoto] = useState('');
  const [viewer, setViewer] = useState<{ src: string; title: string } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ModelItem | null>(null);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = name.trim();
    if (!clean) {
      playSound('error');
      return;
    }
    const parsedPrice = price.trim() === '' ? null : Math.max(0, Number(price.replace(',', '.')) || 0);
    onAddModel({
      id: makeId('mdl'),
      name: clean,
      price: parsedPrice,
      photo,
      createdAt: activeDate,
    });
    playSound('success');
    setName('');
    setPrice('');
    setPhoto('');
    setShowAdd(false);
  };

  return (
    <div className="min-h-screen bg-[#eef1f5] dark:bg-[#0f141c] pb-20">
      <SubPageHeader
        title="MODÈLES"
        subtitle={`${models.length} modèle(s)`}
        onBack={onBack}
        right={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                playSound('tick');
                onOpenCart();
              }}
              className="relative inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl bg-slate-900 dark:bg-slate-700 px-3.5 py-2 text-sm font-bold text-white whitespace-nowrap"
            >
              <ShoppingCart className="h-5 w-5" />
              <span className="font-mono">{cartCount}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                playSound('tick');
                setShowAdd((v) => !v);
              }}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl bg-amber-600 hover:bg-amber-500 px-4 py-2 text-sm font-bold text-white whitespace-nowrap"
            >
              <Plus className="h-5 w-5" />
              <span>Ajouter</span>
            </button>
          </div>
        }
      />

      <div className="mx-auto max-w-5xl px-4 sm:px-6 py-5">
        {showAdd && (
          <form
            onSubmit={handleAdd}
            className="mb-6 rounded-3xl bg-white dark:bg-[#1a2230] p-5 shadow-md border border-slate-200 dark:border-slate-800"
          >
            <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
              Nouveau modèle
            </h2>
            <div className="mt-4 flex flex-col sm:flex-row gap-4">
              <div className="flex flex-col items-center gap-2">
                <div className="flex h-28 w-28 items-center justify-center overflow-hidden rounded-2xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                  {photo ? (
                    <img src={photo} alt="Aperçu modèle" className="h-full w-full object-cover" />
                  ) : (
                    <Hammer className="h-10 w-10 text-slate-400" />
                  )}
                </div>
                <PhotoPicker label="Caméra" onPhotoSelected={setPhoto} />
              </div>

              <div className="flex-1 space-y-3">
                <div>
                  <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                    Nom du modèle
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Nom du modèle"
                    className="mt-1 min-h-[48px] w-full rounded-2xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-4 text-base text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                    Prix (DH) — laisser vide pour « Prix à saisir »
                  </label>
                  <input
                    type="number"
                    step="any"
                    min="0"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    placeholder="Prix à saisir"
                    className="mt-1 min-h-[48px] w-full rounded-2xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-4 font-mono text-base text-slate-900 dark:text-white"
                  />
                </div>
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

        {models.length === 0 ? (
          <div className="mt-8 rounded-3xl bg-white dark:bg-[#1a2230] p-10 text-center shadow-sm">
            <Hammer className="mx-auto h-12 w-12 text-slate-400" />
            <h2 className="mt-3 font-display text-3xl font-bold text-slate-900 dark:text-white">
              Aucun modèle enregistré
            </h2>
            <p className="mt-2 text-base text-slate-500 dark:text-slate-400">
              Ajoutez vos modèles avec leur photo et leur prix.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {models.map((model) => (
              <div
                key={model.id}
                className="overflow-hidden rounded-3xl bg-white dark:bg-[#1a2230] shadow-sm flex flex-col"
              >
                <div className="relative h-52 w-full bg-slate-100 dark:bg-slate-800">
                  {model.photo ? (
                    <button
                      type="button"
                      onClick={() => {
                        playSound('tick');
                        setViewer({ src: model.photo, title: model.name });
                      }}
                      className="h-full w-full block"
                    >
                      <img
                        src={model.photo}
                        alt={model.name}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    </button>
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-slate-400">
                      <Hammer className="h-14 w-14" />
                    </div>
                  )}
                  <div className="absolute right-3 bottom-3">
                    <PhotoPicker
                      iconOnly
                      label={`Photo ${model.name}`}
                      onPhotoSelected={(url) => onUpdateModel({ ...model, photo: url })}
                      className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-900/80 text-white shadow-lg backdrop-blur-xs"
                    />
                  </div>
                </div>

                <div className="flex flex-1 flex-col p-4">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                      {model.name}
                    </h3>
                    <button
                      type="button"
                      aria-label={`Supprimer ${model.name}`}
                      onClick={() => setDeleteTarget(model)}
                      className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30"
                    >
                      <Trash2 className="h-5 w-5" />
                    </button>
                  </div>

                  <div className="mt-1 font-mono tabular-nums text-xl font-bold text-amber-700 dark:text-amber-400">
                    {model.price === null ? 'Prix à saisir' : formatMoneyDH(model.price)}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      playSound('tick');
                      onAddToCart(model);
                    }}
                    className="mt-4 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-slate-900 hover:bg-slate-800 dark:bg-amber-600 dark:hover:bg-amber-500 text-base font-bold text-white active:scale-95 transition"
                  >
                    <ShoppingCart className="h-5 w-5" />
                    <span>Ajouter au PANIER</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <ImageViewerModal src={viewer?.src ?? null} title={viewer?.title} onClose={() => setViewer(null)} />
      <ConfirmDialog
        open={!!deleteTarget}
        message={deleteTarget ? `Voulez-vous vraiment supprimer le modèle « ${deleteTarget.name} » ?` : ''}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) onDeleteModel(deleteTarget.id);
          setDeleteTarget(null);
        }}
      />
    </div>
  );
}
