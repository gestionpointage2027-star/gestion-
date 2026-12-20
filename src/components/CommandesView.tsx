import { useState } from 'react';
import {
  CheckCircle2,
  Hammer,
  Minus,
  Plus,
  Trash2,
  UserPlus,
} from 'lucide-react';
import type {
  CartItem,
  Client,
  Invoice,
  ModelItem,
  PaymentMode,
} from '../types';
import { SubPageHeader } from './SubPageHeader';
import { TruckTransition } from './TruckTransition';
import { ConfirmDialog } from './ConfirmDialog';
import { LottieState } from './LottieState';
import { ImageViewerModal } from './ImageViewerModal';
import {
  formatDateFR,
  formatMoneyDH,
  getCurrentTimeHHMM,
  makeId,
} from '../utils/date';
import { playSound } from '../utils/sounds';

interface CommandesViewProps {
  models: ModelItem[];
  cart: CartItem[];
  clients: Client[];
  nextInvoiceNumber: number;
  activeDate: string;
  onBack: () => void;
  onAddToCart: (model: ModelItem) => void;
  onUpdateCartItem: (item: CartItem) => void;
  onRemoveCartItem: (id: string) => void;
  onCompleteOrder: (invoice: Invoice, clientUpdate: Client, isNewClient: boolean) => void;
}

const PAYMENT_MODES: PaymentMode[] = ['Espèce', 'Chèque', 'Virement'];

export function CommandesView({
  models,
  cart,
  clients,
  nextInvoiceNumber,
  activeDate,
  onBack,
  onAddToCart,
  onUpdateCartItem,
  onRemoveCartItem,
  onCompleteOrder,
}: CommandesViewProps) {
  const [step, setStep] = useState<'cart' | 'client'>('cart');
  const [truckOpen, setTruckOpen] = useState(false);
  const [removeTarget, setRemoveTarget] = useState<CartItem | null>(null);
  const [viewer, setViewer] = useState<{ src: string; title: string } | null>(null);
  const [cartError, setCartError] = useState('');

  const [clientMode, setClientMode] = useState<'existing' | 'new'>(
    clients.length > 0 ? 'existing' : 'new'
  );
  const [selectedClientId, setSelectedClientId] = useState<string>(clients[0]?.id ?? '');
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newAvance, setNewAvance] = useState('0');
  const [newCredit, setNewCredit] = useState('0');
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('Espèce');
  const [paidNowInput, setPaidNowInput] = useState('');
  const [clientError, setClientError] = useState('');

  const cartTotal = cart.reduce((sum, item) => sum + (item.unitPrice ?? 0) * item.qty, 0);
  const missingPrice = cart.some((item) => item.unitPrice === null || item.unitPrice < 0);

  const selectedClient =
    clientMode === 'existing' ? clients.find((c) => c.id === selectedClientId) ?? null : null;

  const baseOldDebt = selectedClient
    ? selectedClient.credit
    : Math.max(0, Number(newCredit.replace(',', '.')) || 0);
  const baseAvance = selectedClient
    ? selectedClient.avance
    : Math.max(0, Number(newAvance.replace(',', '.')) || 0);

  const avanceUsed = Math.min(baseAvance, cartTotal);
  const netAfterAvance = Math.max(0, Math.round((cartTotal - avanceUsed) * 100) / 100);
  const paidNow = Math.max(0, Number(paidNowInput.replace(',', '.')) || 0);
  const invoiceRemaining = Math.max(0, Math.round((netAfterAvance - paidNow) * 100) / 100);
  const extraPayment = Math.max(0, Math.round((paidNow - netAfterAvance) * 100) / 100);
  const totalDebtAfterSale = Math.round((baseOldDebt + invoiceRemaining) * 100) / 100;
  const avanceAfterSale = Math.round((baseAvance - avanceUsed + extraPayment) * 100) / 100;

  const handleConfirmOrderClick = () => {
    if (cart.length === 0) {
      playSound('error');
      setCartError('Votre panier est vide.');
      return;
    }
    if (missingPrice) {
      playSound('error');
      setCartError('Veuillez saisir le prix pour chaque modèle marqué « Prix à saisir ».');
      return;
    }
    setCartError('');
    setTruckOpen(true);
  };

  const handleFinalizeInvoice = (e: React.FormEvent) => {
    e.preventDefault();
    let finalClient: Client;
    let isNew = false;

    if (clientMode === 'existing') {
      if (!selectedClient) {
        playSound('error');
        setClientError('Veuillez choisir un client.');
        return;
      }
      finalClient = {
        ...selectedClient,
        avance: avanceAfterSale,
        credit: totalDebtAfterSale,
        payments:
          paidNow > 0
            ? [
                ...selectedClient.payments,
                {
                  id: makeId('cpay'),
                  date: activeDate,
                  amount: paidNow,
                  mode: paymentMode,
                  note: `Facture N° ${nextInvoiceNumber}`,
                },
              ]
            : selectedClient.payments,
      };
    } else {
      const cleanName = newName.trim();
      if (!cleanName) {
        playSound('error');
        setClientError('Veuillez saisir le nom du client.');
        return;
      }
      isNew = true;
      finalClient = {
        id: makeId('cli'),
        name: cleanName,
        phone: newPhone.trim(),
        infos: [],
        avance: avanceAfterSale,
        credit: totalDebtAfterSale,
        payments:
          paidNow > 0
            ? [
                {
                  id: makeId('cpay'),
                  date: activeDate,
                  amount: paidNow,
                  mode: paymentMode,
                  note: `Facture N° ${nextInvoiceNumber}`,
                },
              ]
            : [],
        createdAt: activeDate,
      };
    }

    const invoice: Invoice = {
      id: makeId('inv'),
      number: nextInvoiceNumber,
      date: activeDate,
      time: getCurrentTimeHHMM(),
      clientId: finalClient.id,
      clientName: finalClient.name,
      clientPhone: finalClient.phone,
      lines: cart.map((item) => ({
        modelId: item.modelId,
        designation: item.name,
        qty: item.qty,
        unitPrice: item.unitPrice ?? 0,
        total: Math.round((item.unitPrice ?? 0) * item.qty * 100) / 100,
      })),
      totalAmount: Math.round(cartTotal * 100) / 100,
      oldDebtBefore: baseOldDebt,
      avanceUsed,
      paidAmount: paidNow,
      paymentMode,
      remainingToPay: invoiceRemaining,
    };

    setClientError('');
    playSound('cash');
    onCompleteOrder(invoice, finalClient, isNew);
  };

  return (
    <div className="iron-bg min-h-screen pb-28 text-white">
      <SubPageHeader
        title={step === 'cart' ? 'COMMANDES' : 'PAIEMENT'}
        subtitle={`Facture N° ${nextInvoiceNumber} · ${formatDateFR(activeDate)}`}
        onBack={() => {
          if (step === 'client') {
            setStep('cart');
          } else {
            onBack();
          }
        }}
      />

      <div className="mx-auto max-w-4xl px-4 sm:px-6 py-5">
        {step === 'cart' ? (
          <>
            {models.length > 0 && (
              <section>
                <h2 className="text-lg font-semibold text-white">Choisir des modèles</h2>
                <div className="mt-3 flex gap-3 overflow-x-auto pb-2">
                  {models.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        playSound('tick');
                        setCartError('');
                        onAddToCart(m);
                      }}
                      className="glass-card glass-shine flex w-36 shrink-0 flex-col overflow-hidden rounded-2xl text-left"
                    >
                      <div className="h-24 w-full bg-white/8 flex items-center justify-center">
                        {m.photo ? (
                          <img src={m.photo} alt={m.name} className="h-full w-full object-cover" />
                        ) : (
                          <Hammer className="h-8 w-8 text-white/45" strokeWidth={1.4} />
                        )}
                      </div>
                      <div className="p-2.5">
                        <div className="font-semibold text-sm text-white truncate">{m.name}</div>
                        <div className="font-mono text-xs font-bold text-sky-300">
                          {m.price === null ? 'Prix à saisir' : formatMoneyDH(m.price)}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </section>
            )}

            <section className="mt-6">
              <h2 className="text-lg font-semibold text-white">
                PANIER ({cart.reduce((s, c) => s + c.qty, 0)})
              </h2>

              {cart.length === 0 ? (
                <div className="glass-card animate-card-pop mt-3 rounded-[28px] p-10 text-center">
                  <LottieState kind="empty" size={96} />
                  <p className="mt-2 text-sm text-white/60">
                    {models.length === 0
                      ? 'Ajoutez d’abord des modèles dans la partie Modeles.'
                      : 'Appuyez sur un modèle ci-dessus pour l’ajouter au panier.'}
                  </p>
                </div>
              ) : (
                <div className="mt-3 space-y-3">
                  {cart.map((item, idx) => {
                    const lineTotal = (item.unitPrice ?? 0) * item.qty;
                    return (
                      <div
                        key={item.id}
                        style={{ animationDelay: `${idx * 45}ms` }}
                        className="glass-card animate-card-pop flex flex-col sm:flex-row gap-4 rounded-[26px] p-4"
                      >
                        <div className="flex items-center gap-3 flex-1 min-w-0">
                          <button
                            type="button"
                            onClick={() => {
                              if (item.photo) {
                                playSound('tick');
                                setViewer({ src: item.photo, title: item.name });
                              }
                            }}
                            className="glass-circle h-20 w-20 shrink-0 overflow-hidden rounded-2xl flex items-center justify-center"
                          >
                            {item.photo ? (
                              <img src={item.photo} alt={item.name} className="h-full w-full object-cover" />
                            ) : (
                              <Hammer className="h-8 w-8 text-white/50" strokeWidth={1.4} />
                            )}
                          </button>
                          <div className="min-w-0 flex-1">
                            <h3 className="text-lg font-semibold text-white truncate">
                              {item.name}
                            </h3>
                            <div className="mt-1 flex items-center gap-2">
                              <span className="text-xs font-medium text-white/60">Prix Unit. :</span>
                              <input
                                type="number"
                                step="any"
                                min="0"
                                placeholder="À saisir"
                                value={item.unitPrice ?? ''}
                                onChange={(e) => {
                                  const raw = e.target.value;
                                  onUpdateCartItem({
                                    ...item,
                                    unitPrice:
                                      raw.trim() === '' ? null : Math.max(0, Number(raw.replace(',', '.')) || 0),
                                  });
                                }}
                                className={`min-h-[38px] w-28 rounded-xl border px-2 font-mono text-sm font-bold ${
                                  item.unitPrice === null
                                    ? 'border-amber-400/70 bg-amber-500/20 text-amber-200 placeholder:text-amber-200/70'
                                    : 'glass-input'
                                }`}
                              />
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center justify-between sm:justify-end gap-3">
                          <div className="flex items-center gap-1 rounded-full border border-white/15 bg-black/30 p-1">
                            <button
                              type="button"
                              aria-label="Diminuer"
                              onClick={() => {
                                if (item.qty <= 1) {
                                  setRemoveTarget(item);
                                } else {
                                  playSound('tick');
                                  onUpdateCartItem({ ...item, qty: item.qty - 1 });
                                }
                              }}
                              className="glass-circle flex h-9 w-9 items-center justify-center rounded-full text-white"
                            >
                              <Minus className="h-4 w-4" />
                            </button>
                            <span className="w-9 text-center font-mono text-base font-bold">
                              {item.qty}
                            </span>
                            <button
                              type="button"
                              aria-label="Augmenter"
                              onClick={() => {
                                playSound('tick');
                                onUpdateCartItem({ ...item, qty: item.qty + 1 });
                              }}
                              className="glass-circle flex h-9 w-9 items-center justify-center rounded-full text-white"
                            >
                              <Plus className="h-4 w-4" />
                            </button>
                          </div>

                          <div className="text-right min-w-[92px]">
                            <div className="font-mono tabular-nums text-base font-bold text-sky-300">
                              {item.unitPrice === null ? '—' : formatMoneyDH(lineTotal)}
                            </div>
                          </div>

                          <button
                            type="button"
                            aria-label="Retirer"
                            onClick={() => setRemoveTarget(item)}
                            className="flex h-9 w-9 items-center justify-center rounded-full text-red-400 hover:bg-red-500/20"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {cart.length > 0 && (
              <div className="glass-card animate-card-pop mt-6 rounded-[28px] p-5">
                <div className="flex items-center justify-between">
                  <span className="text-lg font-semibold text-white/80">TOTAL</span>
                  <span className="font-mono tabular-nums text-3xl font-bold text-white">
                    {formatMoneyDH(cartTotal)}
                  </span>
                </div>
                {cartError && (
                  <p className="mt-2 text-xs font-semibold text-red-400">{cartError}</p>
                )}
                <button
                  type="button"
                  onClick={handleConfirmOrderClick}
                  className="mt-4 inline-flex min-h-[54px] w-full items-center justify-center gap-2 rounded-2xl border border-sky-300/40 bg-sky-500/25 hover:bg-sky-500/35 text-base font-semibold text-white"
                >
                  <CheckCircle2 className="h-5 w-5 text-sky-300" />
                  <span>Confirmer la commande</span>
                </button>
              </div>
            )}
          </>
        ) : (
          <form onSubmit={handleFinalizeInvoice} className="space-y-5">
            <div className="glass-card flex gap-1.5 rounded-full p-1.5">
              <button
                type="button"
                onClick={() => {
                  playSound('tick');
                  setClientMode('existing');
                }}
                className={`flex-1 min-h-[44px] rounded-full text-sm font-semibold ${
                  clientMode === 'existing'
                    ? 'border border-white/25 bg-white/18 text-white'
                    : 'border border-transparent text-white/60'
                }`}
              >
                Client existant ({clients.length})
              </button>
              <button
                type="button"
                onClick={() => {
                  playSound('tick');
                  setClientMode('new');
                }}
                className={`flex-1 min-h-[44px] rounded-full text-sm font-semibold inline-flex items-center justify-center gap-1.5 ${
                  clientMode === 'new'
                    ? 'border border-white/25 bg-white/18 text-white'
                    : 'border border-transparent text-white/60'
                }`}
              >
                <UserPlus className="h-4 w-4" />
                Nouveau client
              </button>
            </div>

            <div className="glass-card rounded-[28px] p-5 space-y-4">
              {clientMode === 'existing' ? (
                <div>
                  <label className="text-xs font-semibold text-white/75">Choisir le client</label>
                  {clients.length === 0 ? (
                    <p className="mt-2 text-xs text-amber-300">
                      Aucun client enregistré. Passez à « Nouveau client ».
                    </p>
                  ) : (
                    <select
                      value={selectedClientId}
                      onChange={(e) => {
                        playSound('tick');
                        setSelectedClientId(e.target.value);
                      }}
                      className="glass-input mt-1 min-h-[50px] w-full rounded-2xl px-4 text-sm font-semibold"
                    >
                      <option value="">-- Sélectionner --</option>
                      {clients.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} {c.phone ? `(${c.phone})` : ''} — Crédit: {formatMoneyDH(c.credit)}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="sm:col-span-2">
                    <label className="text-xs font-semibold text-white/75">Nom du client</label>
                    <input
                      type="text"
                      required
                      value={newName}
                      onChange={(e) => setNewName(e.target.value)}
                      placeholder="Nom complet"
                      className="glass-input mt-1 min-h-[46px] w-full rounded-2xl px-4 text-base"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="text-xs font-semibold text-white/75">Téléphone (optionnel)</label>
                    <input
                      type="tel"
                      value={newPhone}
                      onChange={(e) => setNewPhone(e.target.value)}
                      placeholder="Laisser vide si aucun"
                      className="glass-input mt-1 min-h-[46px] w-full rounded-2xl px-4 text-base"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-emerald-300">
                      Avance déjà donnée (DH)
                    </label>
                    <input
                      type="number"
                      step="any"
                      min="0"
                      value={newAvance}
                      onChange={(e) => setNewAvance(e.target.value)}
                      className="glass-input mt-1 min-h-[46px] w-full rounded-2xl px-4 font-mono text-base"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-red-400">Ancien Crédit (DH)</label>
                    <input
                      type="number"
                      step="any"
                      min="0"
                      value={newCredit}
                      onChange={(e) => setNewCredit(e.target.value)}
                      className="glass-input mt-1 min-h-[46px] w-full rounded-2xl px-4 font-mono text-base"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="text-xs font-semibold text-white/75">Mode de paiement</label>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  {PAYMENT_MODES.map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => {
                        playSound('tick');
                        setPaymentMode(mode);
                      }}
                      className={`min-h-[44px] rounded-xl border text-sm font-semibold ${
                        paymentMode === mode
                          ? 'border-white/35 bg-white/22 text-white'
                          : 'border-white/12 bg-white/6 text-white/65'
                      }`}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-white/75">
                  Combien il a payé maintenant (DH)
                </label>
                <div className="mt-1 flex gap-2">
                  <input
                    type="number"
                    step="any"
                    min="0"
                    value={paidNowInput}
                    onChange={(e) => setPaidNowInput(e.target.value)}
                    placeholder="0"
                    className="glass-input min-h-[50px] flex-1 rounded-2xl px-4 font-mono text-2xl font-bold"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      playSound('tick');
                      setPaidNowInput(String(netAfterAvance));
                    }}
                    className="min-h-[50px] rounded-2xl border border-white/20 bg-white/12 px-4 text-xs font-semibold text-white whitespace-nowrap"
                  >
                    Tout payer
                  </button>
                </div>
              </div>
            </div>

            <div className="glass-card rounded-[28px] p-5 space-y-2.5 text-sm sm:text-base">
              <div className="flex justify-between">
                <span className="text-white/65">Montant facture</span>
                <strong className="font-mono">{formatMoneyDH(cartTotal)}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-white/65">Ancienne dette (Crédit avant)</span>
                <strong className="font-mono text-red-400">
                  {formatMoneyDH(baseOldDebt)}
                </strong>
              </div>
              {baseAvance > 0 && (
                <div className="flex justify-between">
                  <span className="text-white/65">Avance déduite</span>
                  <strong className="font-mono text-emerald-300">
                    - {formatMoneyDH(avanceUsed)}
                  </strong>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-white/65">Payé maintenant ({paymentMode})</span>
                <strong className="font-mono">- {formatMoneyDH(paidNow)}</strong>
              </div>
              <div className="flex justify-between border-t border-white/15 pt-2.5 text-base font-bold">
                <span>RESTE SUR FACTURE</span>
                <span className={`font-mono ${invoiceRemaining > 0 ? 'text-red-400' : 'text-emerald-300'}`}>
                  {formatMoneyDH(invoiceRemaining)}
                </span>
              </div>
              <div className="flex justify-between text-base font-bold">
                <span>Total crédit après vente</span>
                <span className="font-mono text-white">
                  {formatMoneyDH(totalDebtAfterSale)}
                </span>
              </div>
              {avanceAfterSale > 0 && (
                <div className="flex justify-between text-xs font-semibold text-emerald-300">
                  <span>Avance restante du client</span>
                  <span className="font-mono">{formatMoneyDH(avanceAfterSale)}</span>
                </div>
              )}
            </div>

            {clientError && (
              <p className="text-xs font-semibold text-red-400">{clientError}</p>
            )}

            <button
              type="submit"
              className="min-h-[54px] w-full rounded-2xl border border-white/30 bg-white/20 hover:bg-white/28 text-base font-semibold text-white"
            >
              Créer la FACTURE N° {nextInvoiceNumber}
            </button>
          </form>
        )}
      </div>

      <TruckTransition
        open={truckOpen}
        invoiceNumber={nextInvoiceNumber}
        dateISO={activeDate}
        onContinue={() => {
          setTruckOpen(false);
          setStep('client');
        }}
      />

      <ImageViewerModal src={viewer?.src ?? null} title={viewer?.title} onClose={() => setViewer(null)} />
      <ConfirmDialog
        open={!!removeTarget}
        title="Retirer du panier ?"
        message={removeTarget ? `Voulez-vous retirer « ${removeTarget.name} » du PANIER ?` : ''}
        confirmLabel="Oui, retirer"
        onCancel={() => setRemoveTarget(null)}
        onConfirm={() => {
          if (removeTarget) onRemoveCartItem(removeTarget.id);
          setRemoveTarget(null);
        }}
      />
    </div>
  );
}
