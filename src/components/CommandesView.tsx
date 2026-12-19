import { useState } from 'react';
import {
  CheckCircle2,
  Hammer,
  Minus,
  Plus,
  ShoppingCart,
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
  const [cartError, setCartError] = useState('');

  // Client step state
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
    <div className="min-h-screen bg-[#eef1f5] dark:bg-[#0f141c] pb-20">
      <SubPageHeader
        title={step === 'cart' ? 'PANIER' : 'CLIENTS — PAIEMENT'}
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
            {/* Quick Add Models strip */}
            {models.length > 0 && (
              <section>
                <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                  Choisir des modèles
                </h2>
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
                      className="flex w-36 shrink-0 flex-col overflow-hidden rounded-2xl bg-white dark:bg-[#1a2230] text-left shadow-sm active:scale-95 transition"
                    >
                      <div className="h-24 w-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
                        {m.photo ? (
                          <img src={m.photo} alt={m.name} className="h-full w-full object-cover" />
                        ) : (
                          <Hammer className="h-8 w-8 text-slate-400" />
                        )}
                      </div>
                      <div className="p-2.5">
                        <div className="font-bold text-sm text-slate-900 dark:text-white truncate">
                          {m.name}
                        </div>
                        <div className="font-mono text-xs font-bold text-amber-700 dark:text-amber-400">
                          {m.price === null ? 'Prix à saisir' : formatMoneyDH(m.price)}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </section>
            )}

            {/* Cart Items */}
            <section className="mt-6">
              <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                Articles dans le PANIER ({cart.reduce((s, c) => s + c.qty, 0)})
              </h2>

              {cart.length === 0 ? (
                <div className="mt-3 rounded-3xl bg-white dark:bg-[#1a2230] p-10 text-center shadow-sm">
                  <ShoppingCart className="mx-auto h-12 w-12 text-slate-400" />
                  <p className="mt-3 text-base text-slate-500 dark:text-slate-400">
                    {models.length === 0
                      ? 'Ajoutez d’abord des modèles dans la partie Modèles.'
                      : 'Appuyez sur un modèle ci-dessus pour l’ajouter au panier.'}
                  </p>
                </div>
              ) : (
                <div className="mt-3 space-y-3">
                  {cart.map((item) => {
                    const lineTotal = (item.unitPrice ?? 0) * item.qty;
                    return (
                      <div
                        key={item.id}
                        className="flex flex-col sm:flex-row gap-4 rounded-3xl bg-white dark:bg-[#1a2230] p-4 shadow-sm"
                      >
                        <div className="flex items-center gap-3 flex-1 min-w-0">
                          <div className="h-20 w-20 shrink-0 overflow-hidden rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
                            {item.photo ? (
                              <img src={item.photo} alt={item.name} className="h-full w-full object-cover" />
                            ) : (
                              <Hammer className="h-8 w-8 text-slate-400" />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <h3 className="font-display text-2xl font-bold text-slate-900 dark:text-white truncate">
                              {item.name}
                            </h3>
                            <div className="mt-1 flex items-center gap-2">
                              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                                Prix Unit. (DH) :
                              </span>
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
                                    ? 'border-amber-500 bg-amber-50 dark:bg-amber-900/30 text-amber-900 dark:text-amber-200'
                                    : 'border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900'
                                }`}
                              />
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center justify-between sm:justify-end gap-3">
                          <div className="flex items-center gap-1 rounded-2xl bg-slate-100 dark:bg-slate-800 p-1">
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
                              className="flex h-10 w-10 items-center justify-center rounded-xl bg-white dark:bg-slate-900"
                            >
                              <Minus className="h-4 w-4" />
                            </button>
                            <span className="w-10 text-center font-mono text-lg font-bold">
                              {item.qty}
                            </span>
                            <button
                              type="button"
                              aria-label="Augmenter"
                              onClick={() => {
                                playSound('tick');
                                onUpdateCartItem({ ...item, qty: item.qty + 1 });
                              }}
                              className="flex h-10 w-10 items-center justify-center rounded-xl bg-white dark:bg-slate-900"
                            >
                              <Plus className="h-4 w-4" />
                            </button>
                          </div>

                          <div className="text-right min-w-[96px]">
                            <div className="font-mono tabular-nums text-lg font-bold text-slate-900 dark:text-white">
                              {item.unitPrice === null ? '—' : formatMoneyDH(lineTotal)}
                            </div>
                          </div>

                          <button
                            type="button"
                            aria-label="Retirer"
                            onClick={() => setRemoveTarget(item)}
                            className="flex h-10 w-10 items-center justify-center rounded-xl text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30"
                          >
                            <Trash2 className="h-5 w-5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Total & Confirm Button */}
            {cart.length > 0 && (
              <div className="mt-6 rounded-3xl bg-white dark:bg-[#1a2230] p-5 shadow-md">
                <div className="flex items-center justify-between">
                  <span className="font-display text-2xl font-bold text-slate-700 dark:text-slate-200">
                    TOTAL
                  </span>
                  <span className="font-mono tabular-nums text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white">
                    {formatMoneyDH(cartTotal)}
                  </span>
                </div>
                {cartError && (
                  <p className="mt-2 text-sm font-bold text-red-600 dark:text-red-400">{cartError}</p>
                )}
                <button
                  type="button"
                  onClick={handleConfirmOrderClick}
                  className="mt-4 inline-flex min-h-[56px] w-full items-center justify-center gap-2 rounded-2xl bg-amber-600 hover:bg-amber-500 text-xl font-bold text-white active:scale-[0.98] transition"
                >
                  <CheckCircle2 className="h-6 w-6" />
                  <span>Confirmer la commande</span>
                </button>
              </div>
            )}
          </>
        ) : (
          /* Step 2: Client selection & payment */
          <form onSubmit={handleFinalizeInvoice} className="space-y-5">
            <div className="flex gap-2 rounded-2xl bg-white dark:bg-[#1a2230] p-1.5 shadow-sm">
              <button
                type="button"
                onClick={() => {
                  playSound('tick');
                  setClientMode('existing');
                }}
                className={`flex-1 min-h-[46px] rounded-xl text-base font-bold transition ${
                  clientMode === 'existing'
                    ? 'bg-slate-900 dark:bg-amber-600 text-white'
                    : 'text-slate-600 dark:text-slate-300'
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
                className={`flex-1 min-h-[46px] rounded-xl text-base font-bold transition inline-flex items-center justify-center gap-1.5 ${
                  clientMode === 'new'
                    ? 'bg-slate-900 dark:bg-amber-600 text-white'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                <UserPlus className="h-5 w-5" />
                Nouveau client
              </button>
            </div>

            <div className="rounded-3xl bg-white dark:bg-[#1a2230] p-5 shadow-sm space-y-4">
              {clientMode === 'existing' ? (
                <div>
                  <label className="text-sm font-bold text-slate-700 dark:text-slate-300">
                    Choisir le client
                  </label>
                  {clients.length === 0 ? (
                    <p className="mt-2 text-sm text-amber-700 dark:text-amber-400">
                      Aucun client enregistré. Passez à « Nouveau client ».
                    </p>
                  ) : (
                    <select
                      value={selectedClientId}
                      onChange={(e) => {
                        playSound('tick');
                        setSelectedClientId(e.target.value);
                      }}
                      className="mt-1 min-h-[52px] w-full rounded-2xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-4 text-base font-semibold"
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
                    <label className="text-sm font-bold text-slate-700 dark:text-slate-300">
                      Nom du client
                    </label>
                    <input
                      type="text"
                      required
                      value={newName}
                      onChange={(e) => setNewName(e.target.value)}
                      placeholder="Nom complet"
                      className="mt-1 min-h-[48px] w-full rounded-2xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-4 text-base"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="text-sm font-bold text-slate-700 dark:text-slate-300">
                      Téléphone (optionnel)
                    </label>
                    <input
                      type="tel"
                      value={newPhone}
                      onChange={(e) => setNewPhone(e.target.value)}
                      placeholder="Laisser vide si aucun"
                      className="mt-1 min-h-[48px] w-full rounded-2xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-4 text-base"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-bold text-emerald-700 dark:text-emerald-400">
                      Avance déjà donnée (DH)
                    </label>
                    <input
                      type="number"
                      step="any"
                      min="0"
                      value={newAvance}
                      onChange={(e) => setNewAvance(e.target.value)}
                      className="mt-1 min-h-[48px] w-full rounded-2xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-4 font-mono text-base"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-bold text-red-700 dark:text-red-400">
                      Ancien Crédit (DH)
                    </label>
                    <input
                      type="number"
                      step="any"
                      min="0"
                      value={newCredit}
                      onChange={(e) => setNewCredit(e.target.value)}
                      className="mt-1 min-h-[48px] w-full rounded-2xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-4 font-mono text-base"
                    />
                  </div>
                </div>
              )}

              {/* Payment Mode */}
              <div>
                <label className="text-sm font-bold text-slate-700 dark:text-slate-300">
                  Mode de paiement
                </label>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  {PAYMENT_MODES.map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => {
                        playSound('tick');
                        setPaymentMode(mode);
                      }}
                      className={`min-h-[48px] rounded-2xl text-base font-bold transition ${
                        paymentMode === mode
                          ? 'bg-blue-600 text-white'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
              </div>

              {/* Amount Paid Now */}
              <div>
                <label className="text-sm font-bold text-slate-700 dark:text-slate-300">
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
                    className="min-h-[52px] flex-1 rounded-2xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-4 font-mono text-2xl font-bold"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      playSound('tick');
                      setPaidNowInput(String(netAfterAvance));
                    }}
                    className="min-h-[52px] rounded-2xl bg-slate-200 dark:bg-slate-800 px-4 text-sm font-bold whitespace-nowrap"
                  >
                    Tout payer
                  </button>
                </div>
              </div>
            </div>

            {/* Balance Preview Before & After Sale */}
            <div className="rounded-3xl bg-white dark:bg-[#1a2230] p-5 shadow-md space-y-2.5 text-base">
              <div className="flex justify-between">
                <span className="text-slate-600 dark:text-slate-400">Montant facture</span>
                <strong className="font-mono">{formatMoneyDH(cartTotal)}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600 dark:text-slate-400">Ancienne dette (Crédit avant)</span>
                <strong className="font-mono text-red-600 dark:text-red-400">
                  {formatMoneyDH(baseOldDebt)}
                </strong>
              </div>
              {baseAvance > 0 && (
                <div className="flex justify-between">
                  <span className="text-slate-600 dark:text-slate-400">Avance déduite de la facture</span>
                  <strong className="font-mono text-emerald-700 dark:text-emerald-400">
                    - {formatMoneyDH(avanceUsed)}
                  </strong>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-slate-600 dark:text-slate-400">Payé maintenant ({paymentMode})</span>
                <strong className="font-mono">- {formatMoneyDH(paidNow)}</strong>
              </div>
              <div className="flex justify-between border-t border-slate-200 dark:border-slate-700 pt-2.5 text-lg font-bold">
                <span>RESTE SUR FACTURE</span>
                <span className={`font-mono ${invoiceRemaining > 0 ? 'text-red-600 dark:text-red-400' : 'text-emerald-700 dark:text-emerald-400'}`}>
                  {formatMoneyDH(invoiceRemaining)}
                </span>
              </div>
              <div className="flex justify-between text-lg font-bold">
                <span>Total crédit après vente</span>
                <span className="font-mono text-slate-900 dark:text-white">
                  {formatMoneyDH(totalDebtAfterSale)}
                </span>
              </div>
              {avanceAfterSale > 0 && (
                <div className="flex justify-between text-sm font-semibold text-emerald-700 dark:text-emerald-400">
                  <span>Avance restante du client</span>
                  <span className="font-mono">{formatMoneyDH(avanceAfterSale)}</span>
                </div>
              )}
            </div>

            {clientError && (
              <p className="text-sm font-bold text-red-600 dark:text-red-400">{clientError}</p>
            )}

            <button
              type="submit"
              className="min-h-[56px] w-full rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-xl font-bold text-white active:scale-[0.98] transition"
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

      <ConfirmDialog
        open={!!removeTarget}
        title="Retirer du panier ?"
        message={removeTarget ? `Voulez-vous retirer « ${removeTarget.name} » du PANIER ?` : ''}
        confirmLabel="Oui, retirer"
        onCancel={() => setRemoveTarget(null)}
        onConfirm={() => {
          if (removeTarget) {
            onRemoveCartItem(removeTarget.id);
          }
          setRemoveTarget(null);
        }}
      />
    </div>
  );
}
