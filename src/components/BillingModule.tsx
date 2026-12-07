import React from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Tooltip,
  Legend
} from 'chart.js';
import { Bar } from 'react-chartjs-2';
import {
  Banknote,
  Building2,
  Calculator,
  Car,
  MapPin,
  PieChart as PieIcon,
  Receipt,
  TrendingUp
} from 'lucide-react';
import {
  TariffAssumptions,
  TariffEstimatorClass,
  TariffResults
} from '../types/engineering';
import { ActiveTab } from './Navbar';

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend);

interface BillingModuleProps {
  assumptions: TariffAssumptions;
  results: TariffResults;
  activeSectorPlaceName: string;
  onUpdateAssumptions: (next: TariffAssumptions) => void;
  onNavigateTab: (tab: ActiveTab) => void;
  isDarkMode: boolean;
}

const TARIFF_PRESETS: {
  id: string;
  label: string;
  patch: Partial<TariffAssumptions>;
}[] = [
  {
    id: 'pda_current',
    label: 'Current PDA / WSSP Slabs',
    patch: {
      marla5MonthlyPkr: 550,
      marla10MonthlyPkr: 900,
      kanal1MonthlyPkr: 1550,
      kanal2HighRiseMonthlyPkr: 2650,
      commercialRatePkrM3: 115,
      hospitalRatePkrM3: 95,
      serviceStationRatePkrM3: 175,
      industrialRatePkrM3: 145,
      collectionEfficiencyPercent: 78
    }
  },
  {
    id: 'full_cost_recovery',
    label: '100% O&M Cost-Recovery Target',
    patch: {
      marla5MonthlyPkr: 750,
      marla10MonthlyPkr: 1250,
      kanal1MonthlyPkr: 2200,
      kanal2HighRiseMonthlyPkr: 3600,
      commercialRatePkrM3: 145,
      hospitalRatePkrM3: 115,
      serviceStationRatePkrM3: 220,
      industrialRatePkrM3: 175,
      collectionEfficiencyPercent: 90
    }
  }
];

function formatPkrMillions(amountPkr: number): string {
  const millions = amountPkr / 1_000_000;
  if (Math.abs(millions) >= 1) {
    return `PKR ${millions.toFixed(2)}M`;
  }
  return `PKR ${Math.round(amountPkr).toLocaleString()}`;
}

export const BillingModule: React.FC<BillingModuleProps> = ({
  assumptions,
  results,
  activeSectorPlaceName,
  onUpdateAssumptions,
  onNavigateTab,
  isDarkMode
}) => {
  const updateNum = (field: keyof TariffAssumptions, value: number) => {
    onUpdateAssumptions({
      ...assumptions,
      [field]: value
    });
  };

  const chartData = {
    labels: ['Domestic', 'Commercial', 'Hospitals', 'Service Stations', 'Industrial (HIE)'],
    datasets: [
      {
        label: 'Gross Billed (PKR M/mo)',
        data: results.breakdownRows.map(r => Number((r.billedPkrMonth / 1_000_000).toFixed(2))),
        backgroundColor: '#0284c7',
        borderRadius: 6
      },
      {
        label: 'Net Collected (PKR M/mo)',
        data: results.breakdownRows.map(r => Number((r.collectedPkrMonth / 1_000_000).toFixed(2))),
        backgroundColor: '#10b981',
        borderRadius: 6
      }
    ]
  };

  const isSurplus = results.netMonthlyBalancePkr >= 0;

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-emerald-950 to-slate-900 rounded-2xl p-4 sm:p-5 text-white shadow-xl border border-emerald-900/40 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2 text-xs text-emerald-300 font-medium">
            <span>PDA / WSSP Tariff Model</span>
            <span aria-hidden="true">·</span>
            <span className="truncate max-w-xs sm:max-w-md">{activeSectorPlaceName}</span>
          </div>
          <h2 className="font-extrabold text-lg sm:text-xl tracking-tight text-white flex items-center gap-2.5">
            <Receipt className="w-5 h-5 text-emerald-400 flex-shrink-0" />
            <span>Consumer Billing &amp; Water Tariff Revenue Estimator</span>
          </h2>
          <p className="text-xs text-slate-300 max-w-2xl">
            Calibrated to Hayatabad plot-size slabs (5 Marla to 2 Kanal+) and metered institutional, commercial, service station, and HIE bulk tariffs in PKR.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {TARIFF_PRESETS.map(p => (
            <button
              key={p.id}
              type="button"
              onClick={() => onUpdateAssumptions({ ...assumptions, ...p.patch })}
              className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition cursor-pointer whitespace-nowrap shrink-0"
            >
              {p.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => onNavigateTab('demand')}
            className="px-3 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap shrink-0"
          >
            <PieIcon className="w-3.5 h-3.5" />
            <span>Demand</span>
          </button>
        </div>
      </div>

      {/* 4 Financial KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">
            <span>Monthly Gross Billed</span>
            <Receipt className="w-4 h-4 text-sky-500" />
          </div>
          <div className="text-2xl font-black text-slate-900 dark:text-white tabular-nums">
            {formatPkrMillions(results.monthlyBilledPkr)}
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
            Across all Hayatabad customer tiers
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between text-[11px] font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider mb-1">
            <span>Monthly Collected ({assumptions.collectionEfficiencyPercent}%)</span>
            <Banknote className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-black text-emerald-700 dark:text-emerald-300 tabular-nums">
            {formatPkrMillions(results.monthlyCollectedPkr)}
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
            PKR {results.annualCollectedMillionPkr.toFixed(1)}M / year revenue
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">
            <span>Monthly Supply O&amp;M Cost</span>
            <Building2 className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-black text-slate-900 dark:text-white tabular-nums">
            {formatPkrMillions(results.monthlySupplyCostPkr)}
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
            @ PKR {assumptions.opexPkrPerM3}/m³ incl. NRW pumping loss
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">
            <span>O&amp;M Cost Recovery Ratio</span>
            <TrendingUp className={`w-4 h-4 ${isSurplus ? 'text-emerald-500' : 'text-rose-500'}`} />
          </div>
          <div
            className={`text-2xl font-black tabular-nums ${
              isSurplus ? 'text-emerald-700 dark:text-emerald-300' : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {results.costRecoveryPercent.toFixed(1)}%
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
            {isSurplus ? 'Surplus ' : 'Subsidy Gap '}
            {formatPkrMillions(Math.abs(results.netMonthlyBalancePkr))}/mo
          </p>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Tariff Slabs & Financial Controls */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
            <h3 className="font-extrabold text-sm text-slate-900 dark:text-white">
              PDA / WSSP Hayatabad Tariff Slabs (PKR)
            </h3>
            <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
              Plot &amp; Metered Rates
            </span>
          </div>

          {/* Domestic Plot Size Slabs */}
          <div className="space-y-2.5 text-xs">
            <div className="font-bold text-slate-700 dark:text-slate-300">
              Domestic Monthly Base Tariff &amp; Sector Plot Mix
            </div>
            <div className="grid grid-cols-12 gap-2 items-center text-[11px] font-bold text-slate-500 dark:text-slate-400">
              <span className="col-span-5">Plot Category</span>
              <span className="col-span-3 text-right">Share (%)</span>
              <span className="col-span-4 text-right">Monthly (PKR)</span>
            </div>

            {[
              { label: '5 Marla Plots', pctKey: 'marla5Pct' as const, rateKey: 'marla5MonthlyPkr' as const },
              { label: '10 Marla Plots', pctKey: 'marla10Pct' as const, rateKey: 'marla10MonthlyPkr' as const },
              { label: '1 Kanal Bungalows', pctKey: 'kanal1Pct' as const, rateKey: 'kanal1MonthlyPkr' as const },
              { label: '2 Kanal+ / High-Rise', pctKey: 'kanal2HighRisePct' as const, rateKey: 'kanal2HighRiseMonthlyPkr' as const }
            ].map(item => (
              <div key={item.pctKey} className="grid grid-cols-12 gap-2 items-center">
                <span className="col-span-5 font-semibold text-slate-800 dark:text-slate-200">
                  {item.label}
                </span>
                <div className="col-span-3">
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={assumptions[item.pctKey]}
                    onChange={e => updateNum(item.pctKey, Math.max(0, parseFloat(e.target.value) || 0))}
                    className="w-full text-right bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1 font-bold text-slate-900 dark:text-white tabular-nums"
                  />
                </div>
                <div className="col-span-4">
                  <input
                    type="number"
                    min="0"
                    step="50"
                    value={assumptions[item.rateKey]}
                    onChange={e => updateNum(item.rateKey, Math.max(0, parseFloat(e.target.value) || 0))}
                    className="w-full text-right bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1 font-bold text-slate-900 dark:text-white tabular-nums"
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Metered Non-Domestic Tariffs */}
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2.5 text-xs">
            <div className="font-bold text-slate-700 dark:text-slate-300">
              Non-Domestic Volumetric Tariffs (PKR / m³)
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase block mb-1">
                  Commercial (PKR/m³)
                </label>
                <input
                  type="number"
                  min="0"
                  step="5"
                  value={assumptions.commercialRatePkrM3}
                  onChange={e => updateNum('commercialRatePkrM3', Math.max(0, parseFloat(e.target.value) || 0))}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 font-bold text-slate-900 dark:text-white tabular-nums"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase block mb-1">
                  Hospitals (PKR/m³)
                </label>
                <input
                  type="number"
                  min="0"
                  step="5"
                  value={assumptions.hospitalRatePkrM3}
                  onChange={e => updateNum('hospitalRatePkrM3', Math.max(0, parseFloat(e.target.value) || 0))}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 font-bold text-slate-900 dark:text-white tabular-nums"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase block mb-1">
                  Service Stations (PKR/m³)
                </label>
                <input
                  type="number"
                  min="0"
                  step="5"
                  value={assumptions.serviceStationRatePkrM3}
                  onChange={e => updateNum('serviceStationRatePkrM3', Math.max(0, parseFloat(e.target.value) || 0))}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 font-bold text-slate-900 dark:text-white tabular-nums"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase block mb-1">
                  Industrial HIE (PKR/m³)
                </label>
                <input
                  type="number"
                  min="0"
                  step="5"
                  value={assumptions.industrialRatePkrM3}
                  onChange={e => updateNum('industrialRatePkrM3', Math.max(0, parseFloat(e.target.value) || 0))}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 font-bold text-slate-900 dark:text-white tabular-nums"
                />
              </div>
            </div>
          </div>

          {/* Collection Efficiency & OpEx */}
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 grid grid-cols-2 gap-3 text-xs">
            <div>
              <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1">
                Bill Collection Rate (%)
              </label>
              <input
                type="number"
                min="10"
                max="100"
                step="2"
                value={assumptions.collectionEfficiencyPercent}
                onChange={e =>
                  updateNum(
                    'collectionEfficiencyPercent',
                    Math.min(100, Math.max(10, parseFloat(e.target.value) || 78))
                  )
                }
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 font-bold text-slate-900 dark:text-white tabular-nums"
              />
            </div>
            <div>
              <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1">
                O&amp;M Supply Cost (PKR/m³)
              </label>
              <input
                type="number"
                min="5"
                max="200"
                step="2"
                value={assumptions.opexPkrPerM3}
                onChange={e => updateNum('opexPkrPerM3', Math.max(1, parseFloat(e.target.value) || 44))}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 font-bold text-slate-900 dark:text-white tabular-nums"
              />
            </div>
          </div>
        </div>

        {/* Right: Single Consumer Bill Estimator + Chart */}
        <div className="lg:col-span-7 space-y-5">
          {/* Interactive Consumer Bill Estimator */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3.5">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Calculator className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <h3 className="font-extrabold text-sm text-slate-900 dark:text-white">
                  Individual Consumer Monthly Bill Estimator
                </h3>
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab('stations')}
                className="text-[11px] font-semibold text-cyan-700 dark:text-cyan-300 hover:underline flex items-center gap-1 cursor-pointer"
              >
                <Car className="w-3.5 h-3.5" />
                <span>Service Stations</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end text-xs">
              <div className="sm:col-span-5">
                <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1">
                  Consumer Class / Plot Size
                </label>
                <select
                  value={assumptions.estimatorClass}
                  onChange={e =>
                    onUpdateAssumptions({
                      ...assumptions,
                      estimatorClass: e.target.value as TariffEstimatorClass
                    })
                  }
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 font-bold text-slate-900 dark:text-white cursor-pointer"
                >
                  <option value="domestic_5marla">Domestic — 5 Marla Plot</option>
                  <option value="domestic_10marla">Domestic — 10 Marla Plot</option>
                  <option value="domestic_1kanal">Domestic — 1 Kanal Bungalow</option>
                  <option value="domestic_2kanal">Domestic — 2 Kanal+ / High-Rise</option>
                  <option value="commercial">Commercial Markaz / Plaza</option>
                  <option value="hospital">Hospital / Healthcare Facility</option>
                  <option value="service_station">Vehicle Service Station / Car Wash</option>
                  <option value="industrial">Hayatabad Industrial Estate (HIE Unit)</option>
                </select>
              </div>

              <div className="sm:col-span-3">
                <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1">
                  Monthly Use (m³/mo)
                </label>
                <input
                  type="number"
                  min="0"
                  step="5"
                  value={assumptions.estimatorMonthlyM3}
                  onChange={e =>
                    updateNum('estimatorMonthlyM3', Math.max(0, parseFloat(e.target.value) || 0))
                  }
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 font-bold text-slate-900 dark:text-white tabular-nums"
                />
              </div>

              <div className="sm:col-span-4 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/60 tabular-nums">
                <span className="text-[10px] font-bold text-emerald-800 dark:text-emerald-300 uppercase block">
                  Estimated Monthly Bill
                </span>
                <span className="text-xl font-black text-emerald-950 dark:text-emerald-100">
                  PKR {Math.round(results.estimatedConsumerBillPkr).toLocaleString()}
                </span>
              </div>
            </div>

            <p className="text-[11px] text-slate-600 dark:text-slate-300 font-mono bg-slate-50 dark:bg-slate-800/60 px-3 py-2 rounded-lg border border-slate-200/70 dark:border-slate-700/70 tabular-nums">
              {results.estimatedConsumerBreakdown}
            </p>
          </div>

          {/* Revenue Chart */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-sm text-slate-900 dark:text-white">
                Monthly Billed vs. Collected Revenue by Consumer Class (PKR Millions)
              </h3>
              <button
                type="button"
                onClick={() => onNavigateTab('map')}
                className="text-[11px] font-semibold text-sky-600 dark:text-sky-400 hover:underline flex items-center gap-1 cursor-pointer"
              >
                <MapPin className="w-3.5 h-3.5" />
                <span>Zone Scope</span>
              </button>
            </div>
            <div className="h-[220px]">
              <Bar
                data={chartData}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: {
                    legend: {
                      position: 'bottom',
                      labels: {
                        color: isDarkMode ? '#cbd5e1' : '#334155',
                        boxWidth: 12,
                        font: { size: 11 }
                      }
                    }
                  },
                  scales: {
                    x: {
                      ticks: { color: isDarkMode ? '#94a3b8' : '#475569', font: { size: 11 } },
                      grid: { display: false }
                    },
                    y: {
                      ticks: { color: isDarkMode ? '#94a3b8' : '#475569', font: { size: 11 } },
                      grid: { color: isDarkMode ? '#1e293b' : '#f1f5f9' }
                    }
                  }
                }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Revenue Ledger Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
          <h3 className="font-extrabold text-sm text-slate-900 dark:text-white">
            Sector Revenue Recovery &amp; Volumetric Ledger
          </h3>
          <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
            30-Day Billing Cycle
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
                <th className="py-2.5 px-3 font-bold">Consumer Category</th>
                <th className="py-2.5 px-3 font-bold text-right">Volume (m³/mo)</th>
                <th className="py-2.5 px-3 font-bold text-right">Gross Billed (PKR)</th>
                <th className="py-2.5 px-3 font-bold text-right">Net Collected (PKR)</th>
                <th className="py-2.5 px-3 font-bold text-right">Effective Rate (PKR/m³)</th>
                <th className="py-2.5 px-3 font-bold text-right">Revenue Share</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {results.breakdownRows.map(row => {
                const sharePct =
                  results.monthlyBilledPkr > 0
                    ? (row.billedPkrMonth / results.monthlyBilledPkr) * 100
                    : 0;
                return (
                  <tr key={row.label} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-2.5 px-3 font-semibold text-slate-900 dark:text-white">
                      {row.label}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                      {Math.round(row.volumeM3Month).toLocaleString()}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums font-bold text-slate-900 dark:text-white">
                      {Math.round(row.billedPkrMonth).toLocaleString()}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums font-bold text-emerald-700 dark:text-emerald-300">
                      {Math.round(row.collectedPkrMonth).toLocaleString()}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300">
                      {row.effectiveRatePkrM3.toFixed(1)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-sky-700 dark:text-sky-300">
                      {sharePct.toFixed(1)}%
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
