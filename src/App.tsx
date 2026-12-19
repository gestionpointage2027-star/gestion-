import { useEffect, useState } from 'react';
import { registerSW } from 'virtual:pwa-register';
import type {
  AppData,
  AppRoute,
  CartItem,
  Client,
  CompanyInfo,
  Invoice,
  ModelItem,
  StockItem,
  Worker,
} from './types';
import { loadAppData, saveAppData } from './utils/storage';
import { setSoundMuted } from './utils/sounds';
import { makeId } from './utils/date';
import { LoginView } from './components/LoginView';
import { HomeView } from './components/HomeView';
import { StockView } from './components/StockView';
import { OuvriersView } from './components/OuvriersView';
import { ModelesView } from './components/ModelesView';
import { CommandesView } from './components/CommandesView';
import { ClientsView } from './components/ClientsView';
import { StatsView } from './components/StatsView';
import { ArchiveView } from './components/ArchiveView';
import { FactureView } from './components/FactureView';

export default function App() {
  const [data, setData] = useState<AppData>(() => loadAppData());
  const [unlocked, setUnlocked] = useState(false);
  const [route, setRoute] = useState<AppRoute>('home');
  const [activeInvoiceId, setActiveInvoiceId] = useState<string | null>(null);
  const [storageWarning, setStorageWarning] = useState<string | null>(null);

  // Register offline service worker cleanly in production builds
  useEffect(() => {
    try {
      registerSW({ immediate: true });
    } catch {
      // Ignore in restricted dev sandboxes
    }
  }, []);

  // Sync light/dark class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', data.settings.theme === 'dark');
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', data.settings.theme === 'dark' ? '#0f141c' : '#eef1f5');
    }
  }, [data.settings.theme]);

  // Sync sound mute flag
  useEffect(() => {
    setSoundMuted(data.settings.muted);
  }, [data.settings.muted]);

  // Persist offline immediately on every change
  useEffect(() => {
    const res = saveAppData(data);
    setStorageWarning(res.ok ? null : res.error ?? null);
  }, [data]);

  const updateSettings = (patch: Partial<AppData['settings']>) => {
    setData((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        ...patch,
      },
    }));
  };

  const handleToggleTheme = () => {
    updateSettings({ theme: data.settings.theme === 'light' ? 'dark' : 'light' });
  };

  const handleToggleMute = () => {
    updateSettings({ muted: !data.settings.muted });
  };

  const handleAddToCart = (model: ModelItem) => {
    setData((prev) => {
      const existing = prev.cart.find((c) => c.modelId === model.id);
      if (existing) {
        return {
          ...prev,
          cart: prev.cart.map((c) =>
            c.modelId === model.id ? { ...c, qty: c.qty + 1 } : c
          ),
        };
      }
      const nextItem: CartItem = {
        id: makeId('crt'),
        modelId: model.id,
        name: model.name,
        photo: model.photo,
        unitPrice: model.price,
        qty: 1,
      };
      return { ...prev, cart: [...prev.cart, nextItem] };
    });
  };

  const handleCompleteOrder = (invoice: Invoice, clientUpdate: Client, isNewClient: boolean) => {
    setData((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        nextInvoiceNumber: Math.max(prev.settings.nextInvoiceNumber, invoice.number) + 1,
      },
      clients: isNewClient
        ? [clientUpdate, ...prev.clients]
        : prev.clients.map((c) => (c.id === clientUpdate.id ? clientUpdate : c)),
      invoices: [invoice, ...prev.invoices],
      cart: [],
    }));
    setActiveInvoiceId(invoice.id);
  };

  const handleSaveCompany = (company: CompanyInfo) => {
    updateSettings({ company });
  };

  const activeInvoice = activeInvoiceId
    ? data.invoices.find((i) => i.id === activeInvoiceId) ?? null
    : null;

  // Always show Login keypad when locked
  if (!unlocked) {
    return (
      <LoginView
        profilePhoto={data.settings.profilePhoto}
        theme={data.settings.theme}
        muted={data.settings.muted}
        onUpdatePhoto={(url) => updateSettings({ profilePhoto: url })}
        onToggleTheme={handleToggleTheme}
        onToggleMute={handleToggleMute}
        onUnlock={() => {
          setRoute('home');
          setUnlocked(true);
        }}
      />
    );
  }

  return (
    <>
      {storageWarning && (
        <div className="no-print fixed top-0 inset-x-0 z-50 bg-red-600 px-4 py-2 text-center text-xs font-bold text-white">
          {storageWarning}
        </div>
      )}

      {route === 'home' && (
        <HomeView
          data={data}
          onNavigate={setRoute}
          onLock={() => {
            setActiveInvoiceId(null);
            setUnlocked(false);
          }}
          onToggleTheme={handleToggleTheme}
          onToggleMute={handleToggleMute}
          onChangeActiveDate={(activeDate) => updateSettings({ activeDate, autoDateSync: false })}
        />
      )}

      {route === 'stock' && (
        <StockView
          items={data.stock}
          activeDate={data.settings.activeDate}
          companyName={data.settings.company.name}
          onBack={() => setRoute('home')}
          onAdd={(item: StockItem) => setData((prev) => ({ ...prev, stock: [item, ...prev.stock] }))}
          onUpdate={(item: StockItem) =>
            setData((prev) => ({
              ...prev,
              stock: prev.stock.map((s) => (s.id === item.id ? item : s)),
            }))
          }
          onDelete={(id) =>
            setData((prev) => ({ ...prev, stock: prev.stock.filter((s) => s.id !== id) }))
          }
        />
      )}

      {route === 'ouvriers' && (
        <OuvriersView
          workers={data.workers}
          activeDate={data.settings.activeDate}
          companyName={data.settings.company.name}
          onBack={() => setRoute('home')}
          onAdd={(worker: Worker) =>
            setData((prev) => ({ ...prev, workers: [worker, ...prev.workers] }))
          }
          onUpdate={(worker: Worker) =>
            setData((prev) => ({
              ...prev,
              workers: prev.workers.map((w) => (w.id === worker.id ? worker : w)),
            }))
          }
          onArchiveAndDelete={(id) =>
            setData((prev) => {
              const target = prev.workers.find((w) => w.id === id);
              if (!target) return prev;
              const archived: Worker = { ...target, archivedAt: prev.settings.activeDate };
              return {
                ...prev,
                workers: prev.workers.filter((w) => w.id !== id),
                archivedWorkers: [archived, ...prev.archivedWorkers],
              };
            })
          }
        />
      )}

      {route === 'modeles' && (
        <ModelesView
          models={data.models}
          cartCount={data.cart.reduce((s, c) => s + c.qty, 0)}
          activeDate={data.settings.activeDate}
          onBack={() => setRoute('home')}
          onOpenCart={() => setRoute('commandes')}
          onAddModel={(model: ModelItem) =>
            setData((prev) => ({ ...prev, models: [model, ...prev.models] }))
          }
          onUpdateModel={(model: ModelItem) =>
            setData((prev) => ({
              ...prev,
              models: prev.models.map((m) => (m.id === model.id ? model : m)),
            }))
          }
          onDeleteModel={(id) =>
            setData((prev) => ({ ...prev, models: prev.models.filter((m) => m.id !== id) }))
          }
          onAddToCart={handleAddToCart}
        />
      )}

      {route === 'commandes' && (
        <CommandesView
          models={data.models}
          cart={data.cart}
          clients={data.clients}
          nextInvoiceNumber={data.settings.nextInvoiceNumber}
          activeDate={data.settings.activeDate}
          onBack={() => setRoute('home')}
          onAddToCart={handleAddToCart}
          onUpdateCartItem={(item) =>
            setData((prev) => ({
              ...prev,
              cart: prev.cart.map((c) => (c.id === item.id ? item : c)),
            }))
          }
          onRemoveCartItem={(id) =>
            setData((prev) => ({ ...prev, cart: prev.cart.filter((c) => c.id !== id) }))
          }
          onCompleteOrder={handleCompleteOrder}
        />
      )}

      {route === 'clients' && (
        <ClientsView
          clients={data.clients}
          invoices={data.invoices}
          activeDate={data.settings.activeDate}
          companyName={data.settings.company.name}
          onBack={() => setRoute('home')}
          onAdd={(client: Client) =>
            setData((prev) => ({ ...prev, clients: [client, ...prev.clients] }))
          }
          onUpdate={(client: Client) =>
            setData((prev) => ({
              ...prev,
              clients: prev.clients.map((c) => (c.id === client.id ? client : c)),
            }))
          }
          onDelete={(id) =>
            setData((prev) => ({ ...prev, clients: prev.clients.filter((c) => c.id !== id) }))
          }
        />
      )}

      {route === 'stats' && <StatsView data={data} onBack={() => setRoute('home')} />}

      {route === 'archive' && (
        <ArchiveView
          data={data}
          onBack={() => setRoute('home')}
          onOpenInvoice={(inv) => setActiveInvoiceId(inv.id)}
          onDeleteInvoice={(id) =>
            setData((prev) => ({ ...prev, invoices: prev.invoices.filter((i) => i.id !== id) }))
          }
          onImportBackup={(imported) => setData(imported)}
          onUpdateSettings={updateSettings}
        />
      )}

      {activeInvoice && (
        <FactureView
          invoice={activeInvoice}
          company={data.settings.company}
          onSaveCompany={handleSaveCompany}
          onClose={() => {
            setActiveInvoiceId(null);
            if (route === 'commandes') {
              setRoute('home');
            }
          }}
        />
      )}
    </>
  );
}
