import { useMemo, useState } from 'react';
import type { AppData } from '../types';
import { SubPageHeader } from './SubPageHeader';
import { PrintDownloadBar } from './PrintDownloadBar';
import { addDaysISO, formatDateFR, formatMoneyDH } from '../utils/date';
import { buildStatsHtml, downloadTextFile } from '../utils/export';
import { playSound } from '../utils/sounds';

interface StatsViewProps {
  data: AppData;
  onBack: () => void;
}

type PeriodKey = '7' | '14' | '30';

export function StatsView({ data, onBack }: StatsViewProps) {
  const [period, setPeriod] = useState<PeriodKey>('7');
  const today = data.settings.activeDate;
  const daysCount = Number(period);
  const startDate = addDaysISO(today, -(daysCount - 1));

  const periodLabel =
    period === '7' ? '1 Semaine' : period === '14' ? '2 Semaines' : '1 Mois (30 jours)';

  const computed = useMemo(() => {
    const filteredInvoices = data.invoices.filter(
      (inv) => inv.date >= startDate && inv.date <= today
    );

    const salesTotal = filteredInvoices.reduce((s, inv) => s + inv.totalAmount, 0);
    const paidFromInvoices = filteredInvoices.reduce((s, inv) => s + inv.paidAmount, 0);
    const clientDebtTotal = data.clients.reduce((s, c) => s + c.credit, 0);

    const workerPaid = data.workers.reduce((sum, w) => {
      const p = w.payments
        .filter((pay) => pay.date >= startDate && pay.date <= today)
        .reduce((s, pay) => s + pay.amount, 0);
      return sum + p;
    }, 0);

    const profit = Math.round((salesTotal - workerPaid) * 100) / 100;

    // Daily bar series
    const dailyMap = new Map<string, number>();
    for (let i = 0; i < daysCount; i++) {
      dailyMap.set(addDaysISO(startDate, i), 0);
    }
    for (const inv of filteredInvoices) {
      dailyMap.set(inv.date, (dailyMap.get(inv.date) ?? 0) + inv.totalAmount);
    }
    const dailySeries = Array.from(dailyMap.entries()).map(([date, value]) => ({
      date,
      label: date.slice(8, 10) + '/' + date.slice(5, 7),
      value,
    }));
    const maxDaily = Math.max(1, ...dailySeries.map((d) => d.value));

    // Per-model ranking (highest sold first)
    const modelMap = new Map<string, { name: string; qty: number; revenue: number; byDay: Map<string, number> }>();
    for (const inv of filteredInvoices) {
      for (const line of inv.lines) {
        const key = line.modelId || line.designation;
        const existing = modelMap.get(key) ?? {
          name: line.designation,
          qty: 0,
          revenue: 0,
          byDay: new Map<string, number>(),
        };
        existing.qty += line.qty;
        existing.revenue += line.total;
        existing.byDay.set(inv.date, (existing.byDay.get(inv.date) ?? 0) + line.total);
        modelMap.set(key, existing);
      }
    }

    const ranking = Array.from(modelMap.values())
      .sort((a, b) => b.revenue - a.revenue || b.qty - a.qty)
      .map((entry) => ({
        name: entry.name,
        qty: entry.qty,
        revenue: Math.round(entry.revenue * 100) / 100,
        points: dailySeries.map((d) => entry.byDay.get(d.date) ?? 0),
      }));

    return {
      salesTotal,
      paidFromInvoices,
      clientDebtTotal,
      workerPaid,
      profit,
      dailySeries,
      maxDaily,
      ranking,
      invoiceCount: filteredInvoices.length,
    };
  }, [data.invoices, data.clients, data.workers, startDate, today, daysCount]);

  const handleDownload = () => {
    const html = buildStatsHtml(
      `${periodLabel} (${formatDateFR(startDate)} - ${formatDateFR(today)})`,
      today,
      data.settings.company.name,
      [
        { label: 'Total des ventes', value: formatMoneyDH(computed.salesTotal) },
        { label: 'Encaissé sur factures', value: formatMoneyDH(computed.paidFromInvoices) },
        { label: 'Reste dû par clients', value: formatMoneyDH(computed.clientDebtTotal) },
        { label: 'Payé aux ouvriers', value: formatMoneyDH(computed.workerPaid) },
        { label: 'Bénéfice estimé (Ventes − Ouvriers)', value: formatMoneyDH(computed.profit) },
      ],
      computed.ranking
    );
    downloadTextFile(html, `Stats_${period}j_${today}.html`);
  };

  return (
    <div className="min-h-screen bg-[#eef1f5] dark:bg-[#0f141c] pb-20">
      <SubPageHeader
        title="STATS"
        subtitle={`${formatDateFR(startDate)} — ${formatDateFR(today)}`}
        onBack={onBack}
        right={<PrintDownloadBar onDownload={handleDownload} />}
      />

      <div className="mx-auto max-w-5xl px-4 sm:px-6 py-5 print-sheet">
        {/* Period Switcher */}
        <div className="grid grid-cols-3 gap-2 rounded-2xl bg-white dark:bg-[#1a2230] p-1.5 shadow-sm no-print">
          {(
            [
              { key: '7', label: 'Semaine' },
              { key: '14', label: '2 Semaines' },
              { key: '30', label: 'Mois' },
            ] as Array<{ key: PeriodKey; label: string }>
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => {
                playSound('tick');
                setPeriod(tab.key);
              }}
              className={`min-h-[46px] rounded-xl text-sm sm:text-base font-bold transition ${
                period === tab.key
                  ? 'bg-slate-900 dark:bg-amber-600 text-white'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Summary KPI Strip */}
        <div className="mt-5 grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-2xl bg-white dark:bg-[#1a2230] p-4 shadow-sm">
            <div className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">Ventes ({periodLabel})</div>
            <div className="mt-1 font-mono tabular-nums text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
              {formatMoneyDH(computed.salesTotal)}
            </div>
          </div>
          <div className="rounded-2xl bg-white dark:bg-[#1a2230] p-4 shadow-sm">
            <div className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">Payé ouvriers</div>
            <div className="mt-1 font-mono tabular-nums text-xl sm:text-2xl font-bold text-amber-700 dark:text-amber-400">
              {formatMoneyDH(computed.workerPaid)}
            </div>
          </div>
          <div className="rounded-2xl bg-white dark:bg-[#1a2230] p-4 shadow-sm">
            <div className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">Reste clients (total)</div>
            <div className="mt-1 font-mono tabular-nums text-xl sm:text-2xl font-bold text-red-600 dark:text-red-400">
              {formatMoneyDH(computed.clientDebtTotal)}
            </div>
          </div>
          <div className="rounded-2xl bg-white dark:bg-[#1a2230] p-4 shadow-sm">
            <div className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">Bénéfice estimé</div>
            <div
              className={`mt-1 font-mono tabular-nums text-xl sm:text-2xl font-bold ${
                computed.profit >= 0
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-red-600 dark:text-red-400'
              }`}
            >
              {formatMoneyDH(computed.profit)}
            </div>
          </div>
        </div>

        {/* Main Offline SVG Bar Chart */}
        <section className="mt-5 rounded-3xl bg-white dark:bg-[#1a2230] p-5 shadow-sm print-break-inside-avoid">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
              Évolution des ventes (DH)
            </h2>
            <span className="text-sm font-mono text-slate-500 dark:text-slate-400">
              {computed.invoiceCount} facture(s)
            </span>
          </div>

          <div className="mt-4 overflow-x-auto">
            <svg
              viewBox={`0 0 ${Math.max(360, computed.dailySeries.length * 36)} 180`}
              className="h-48 w-full min-w-[340px]"
              role="img"
              aria-label="Graphique des ventes"
            >
              {computed.dailySeries.map((pt, idx) => {
                const slot = Math.max(360, computed.dailySeries.length * 36) / computed.dailySeries.length;
                const barW = Math.max(10, slot * 0.62);
                const x = idx * slot + (slot - barW) / 2;
                const h = pt.value > 0 ? Math.max(8, (pt.value / computed.maxDaily) * 125) : 3;
                const y = 148 - h;
                const showLabel = computed.dailySeries.length <= 14 || idx % 3 === 0 || idx === computed.dailySeries.length - 1;
                return (
                  <g key={pt.date}>
                    <rect
                      x={x}
                      y={y}
                      width={barW}
                      height={h}
                      rx="5"
                      fill={pt.value > 0 ? '#d97706' : '#cbd5e1'}
                    />
                    {pt.value > 0 && computed.dailySeries.length <= 14 && (
                      <text
                        x={x + barW / 2}
                        y={y - 5}
                        textAnchor="middle"
                        fontSize="10"
                        fill="currentColor"
                        className="fill-slate-700 dark:fill-slate-300 font-mono"
                      >
                        {Math.round(pt.value)}
                      </text>
                    )}
                    {showLabel && (
                      <text
                        x={x + barW / 2}
                        y="168"
                        textAnchor="middle"
                        fontSize="10"
                        className="fill-slate-500 dark:fill-slate-400 font-mono"
                      >
                        {pt.label}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>
        </section>

        {/* Ranked Models with Individual Charts */}
        <section className="mt-5 rounded-3xl bg-white dark:bg-[#1a2230] p-5 shadow-sm">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            Classement des modèles (du plus vendu au moins vendu)
          </h2>

          {computed.ranking.length === 0 ? (
            <p className="mt-4 text-base text-slate-500 dark:text-slate-400">
              Aucune vente enregistrée sur cette période.
            </p>
          ) : (
            <div className="mt-4 space-y-4">
              {computed.ranking.map((entry, idx) => {
                const maxPt = Math.max(1, ...entry.points);
                return (
                  <div
                    key={entry.name}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4 last:border-b-0 last:pb-0 print-break-inside-avoid"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="font-mono text-xl font-bold text-amber-600 dark:text-amber-400 w-9 shrink-0">
                        #{idx + 1}
                      </span>
                      <div className="min-w-0">
                        <div className="font-display text-2xl font-bold text-slate-900 dark:text-white truncate">
                          {entry.name}
                        </div>
                        <div className="text-sm text-slate-500 dark:text-slate-400 font-mono">
                          {entry.qty} vendu(s) · {formatMoneyDH(entry.revenue)}
                        </div>
                      </div>
                    </div>

                    {/* Individual Mini SVG Chart */}
                    <svg
                      viewBox={`0 0 ${entry.points.length * 10} 36`}
                      className="h-10 w-full sm:w-52 shrink-0"
                      aria-label={`Progression ${entry.name}`}
                    >
                      {entry.points.map((v, i) => {
                        const bh = v > 0 ? Math.max(5, (v / maxPt) * 32) : 2;
                        return (
                          <rect
                            key={i}
                            x={i * 10 + 1}
                            y={34 - bh}
                            width="7"
                            height={bh}
                            rx="2"
                            fill={v > 0 ? '#059669' : '#cbd5e1'}
                          />
                        );
                      })}
                    </svg>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
