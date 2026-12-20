import { useState } from 'react';
import { Hammer, Plus, ShoppingCart, Trash2 } from 'lucide-react';
import type { ModelItem } from '../types';
import { SubPageHeader } from './SubPageHeader';
import { PhotoPicker } from './PhotoPicker';
import { ImageViewerModal } from './ImageViewerModal';
import { ConfirmDialog } from './ConfirmDialog';
import { LottieState } from './LottieState';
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
    <div className="iron-bg min-h-screen pb-28 text-white">
      <SubPageHeader
        title="MODELES"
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
              className="glass-circle inline-flex min-h-[42px] items-center gap-1.5 rounded-full px-3.5 text-sm font-semibold text-white whitespace-nowrap"
            >
              <ShoppingCart className="h-4 w-4" />
              <span className="font-mono">{cartCount}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                playSound('tick');
                setShowAdd((v) => !v);
              }}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-white/25 bg-white/14 hover:bg-white/22 px-4 py-2 text-sm font-semibold text-white whitespace-nowrap"
            >
              <Plus className="h-4 w-4" />
              <span>Ajouter</span>
            </button>
          </div>
        }
      />

      <div className="mx-auto max-w-5xl px-4 sm:px-6 py-5">
        {showAdd && (
          <form
            onSubmit={handleAdd}
            className="glass-card animate-card-pop mb-6 rounded-[28px] p-5"
          >
            <h2 className="text-lg font-semibold text-white">
              Nouveau modèle
            </h2>
            <div className="mt-4 flex flex-col sm:flex-row gap-4">
              <div className="flex flex-col items-center gap-2">
                <div className="glass-circle flex h-28 w-28 items-center justify-center overflow-hidden rounded-2xl">
                  {photo ? (
                    <img src={photo} alt="Aperçu modèle" className="h-full w-full object-cover" />
                  ) : (
                    <Hammer className="h-10 w-10 text-white/60" strokeWidth={1.5} />
                  )}
                </div>
                <PhotoPicker
                  label="Photo"
                  onPhotoSelected={setPhoto}
                  className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-full border border-white/22 bg-white/12 px-4 text-xs font-semibold text-white"
                />
              </div>

              <div className="flex-1 space-y-3">
                <div>
                  <label className="text-xs font-medium text-white/70">Nom du modèle</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Nom du modèle"
                    className="glass-input mt-1 min-h-[46px] w-full rounded-2xl px-4 text-base"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-white/70">
                    Prix (DH) — laisser vide pour « Prix à saisir »
                  </label>
                  <input
                    type="number"
                    step="any"
                    min="0"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    placeholder="Prix à saisir"
                    className="glass-input mt-1 min-h-[46px] w-full rounded-2xl px-4 font-mono text-base"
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

        {models.length === 0 ? (
          <div className="glass-card animate-card-pop mt-8 rounded-[28px] p-10 text-center">
            <LottieState kind="empty" size={96} />
            <h2 className="mt-2 text-xl font-semibold text-white">
              Aucun modèle enregistré
            </h2>
            <p className="mt-1.5 text-sm text-white/60">
              Ajoutez vos modèles avec leur photo et leur prix.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {models.map((model, idx) => (
              <div
                key={model.id}
                style={{ animationDelay: `${Math.min(idx * 45, 320)}ms` }}
                className="glass-card glass-shine animate-card-pop overflow-hidden rounded-[26px] flex flex-col"
              >
                <div className="relative h-52 w-full bg-white/6">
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
                    <div className="flex h-full w-full items-center justify-center text-white/40">
                      <Hammer className="h-14 w-14" strokeWidth={1.3} />
                    </div>
                  )}
                  <div className="absolute right-3 bottom-3">
                    <PhotoPicker
                      iconOnly
                      label={`Photo ${model.name}`}
                      onPhotoSelected={(url) => onUpdateModel({ ...model, photo: url })}
                      className="glass-circle flex h-11 w-11 items-center justify-center rounded-full text-white"
                    />
                  </div>
                </div>

                <div className="flex flex-1 flex-col p-4">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-xl font-semibold text-white">
                      {model.name}
                    </h3>
                    <button
                      type="button"
                      aria-label={`Supprimer ${model.name}`}
                      onClick={() => setDeleteTarget(model)}
                      className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-full text-red-400 hover:bg-red-500/20"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="mt-1 font-mono tabular-nums text-lg font-bold text-sky-300">
                    {model.price === null ? 'Prix à saisir' : formatMoneyDH(model.price)}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      playSound('tick');
                      onAddToCart(model);
                    }}
                    className="mt-4 inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-2xl border border-white/25 bg-white/14 hover:bg-white/22 text-sm font-semibold text-white"
                  >
                    <ShoppingCart className="h-4 w-4" />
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
