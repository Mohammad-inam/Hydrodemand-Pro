import React from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
  Legend
} from 'chart.js';
import { Line } from 'react-chartjs-2';
import { AlertTriangle, CheckCircle2, Layers, TrendingDown } from 'lucide-react';
import {
  GroundwaterAssumptions,
  GroundwaterResults
} from '../types/engineering';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
  Legend
);

interface GroundwaterDepletionPanelProps {
  assumptions: GroundwaterAssumptions;
  results: GroundwaterResults;
  onUpdateAssumptions: (next: GroundwaterAssumptions) => void;
  targetYear: number;
  baseYear: number;
  isDarkMode: boolean;
}

const SUSTAINABILITY_META: Record<
  GroundwaterResults['sustainabilityStatus'],
  { label: string; className: string }
> = {
  sustainable: {
    label: 'Sustainable Balance',
    className:
      'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
  },
  stressed: {
    label: 'Aquifer Overdraft Stress',
    className:
      'bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800'
  },
  'critical-mining': {
    label: 'Critical Groundwater Mining',
    className:
      'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800'
  }
};

export const GroundwaterDepletionPanel: React.FC<GroundwaterDepletionPanelProps> = ({
  assumptions,
  results,
  onUpdateAssumptions,
  targetYear,
  baseYear,
  isDarkMode
}) => {
  const updateField = (field: keyof GroundwaterAssumptions, value: number) => {
    onUpdateAssumptions({
      ...assumptions,
      [field]: value
    });
  };

  const badge = SUSTAINABILITY_META[results.sustainabilityStatus];
  const yearsLabels = results.timeline.map(pt => String(pt.year));

  const depthChartData = {
    labels: yearsLabels,
    datasets: [
      {
        label: 'Projected Water Table Depth (m bgl)',
        data: results.timeline.map(pt => pt.projectedDepthM),
        borderColor: '#e11d48',
        backgroundColor: 'rgba(225, 29, 72, 0.12)',
        fill: true,
        tension: 0.25,
        pointRadius: 3
      },
      {
        label: 'Managed Recharge Scenario (m bgl)',
        data: results.timeline.map(pt => pt.safeDepthM),
        borderColor: '#10b981',
        backgroundColor: 'transparent',
        borderDash: [5, 4],
        tension: 0.2,
        pointRadius: 2
      },
      {
        label: `Tube-Well Pump Cutoff Limit (${assumptions.pumpCutoffDepthM} m)`,
        data: results.timeline.map(() => assumptions.pumpCutoffDepthM),
        borderColor: '#f59e0b',
        backgroundColor: 'transparent',
        borderDash: [3, 3],
        pointRadius: 0
      }
    ]
  };

  const extractionChartData = {
    labels: yearsLabels,
    datasets: [
      {
        label: 'Projected Aquifer Extraction (m³/d)',
        data: results.timeline.map(pt => pt.extractionM3d),
        borderColor: '#0284c7',
        backgroundColor: 'rgba(2, 132, 199, 0.12)',
        fill: true,
        tension: 0.25,
        pointRadius: 2
      },
      {
        label: 'Safe Sustainable Yield Limit (m³/d)',
        data: results.timeline.map(pt => pt.safeYieldM3d),
        borderColor: '#14b8a6',
        backgroundColor: 'transparent',
        borderDash: [5, 4],
        pointRadius: 0
      }
    ]
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xs space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
            <TrendingDown className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-extrabold text-slate-900 dark:text-white text-sm sm:text-base">
              Groundwater Depletion &amp; Aquifer Sustainability Tracker ({baseYear}–{targetYear})
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Peshawar basin water-table drawdown (m/year), safe recharge yield vs. tube-well pumping along population forecast years
            </p>
          </div>
        </div>
        <span
          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border text-xs font-extrabold shrink-0 ${badge.className}`}
        >
          {results.sustainabilityStatus === 'sustainable' ? (
            <CheckCircle2 className="w-3.5 h-3.5" />
          ) : (
            <AlertTriangle className="w-3.5 h-3.5" />
          )}
          <span>{badge.label}</span>
        </span>
      </div>

      {/* 4 KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs tabular-nums">
        <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/70">
          <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase block">
            Current vs. {targetYear} Depth
          </span>
          <div className="text-lg font-black text-slate-900 dark:text-white mt-0.5">
            {assumptions.currentWaterTableDepthM.toFixed(1)} →{' '}
            <span className="text-rose-600 dark:text-rose-400">{results.targetYearDepthM.toFixed(1)} m</span>
          </div>
          <span className="text-[10px] text-slate-500 block mt-0.5">
            Decline rate: {results.projectedAnnualDeclineMYear.toFixed(2)} m/year
          </span>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/70">
          <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase block">
            Safe Extraction Limit
          </span>
          <div className="text-lg font-black text-teal-700 dark:text-teal-300 mt-0.5">
            {Math.round(results.safeSustainableYieldM3d).toLocaleString()} m³/d
          </div>
          <span className="text-[10px] text-slate-500 block mt-0.5">
            Incl. +{assumptions.artificialRechargeBoostPercent}% managed recharge
          </span>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/70">
          <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase block">
            Current Extraction / Overdraft
          </span>
          <div className="text-lg font-black text-sky-700 dark:text-sky-300 mt-0.5">
            {Math.round(results.currentExtractionM3d).toLocaleString()} m³/d
          </div>
          <span className="text-[10px] text-slate-500 block mt-0.5">
            {results.overdraftM3d > 0
              ? `Overdraft +${Math.round(results.overdraftM3d).toLocaleString()} m³/d (${results.overdraftRatio.toFixed(2)}×)`
              : `Within safe yield (${results.overdraftRatio.toFixed(2)}×)`}
          </span>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/70">
          <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase block">
            Headroom to {assumptions.pumpCutoffDepthM}m Cutoff
          </span>
          <div
            className={`text-lg font-black mt-0.5 ${
              results.yearsUntilCutoff !== null && results.yearsUntilCutoff <= 20
                ? 'text-rose-600 dark:text-rose-400'
                : 'text-amber-700 dark:text-amber-300'
            }`}
          >
            {results.yearsUntilCutoff !== null ? `${results.yearsUntilCutoff.toFixed(1)} Years` : 'Stabilized'}
          </div>
          <span className="text-[10px] text-slate-500 block mt-0.5">
            Before borewell lowering / surface swap
          </span>
        </div>
      </div>

      {/* Inputs + Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Aquifer Parameters */}
        <div className="lg:col-span-4 space-y-3 text-xs">
          <div className="flex items-center gap-1.5 font-bold text-slate-800 dark:text-slate-200">
            <Layers className="w-4 h-4 text-sky-500" />
            <span>Aquifer &amp; Recharge Parameters</span>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase block mb-1">
                Water Table (m bgl)
              </label>
              <input
                type="number"
                min="10"
                max="200"
                step="1"
                value={assumptions.currentWaterTableDepthM}
                onChange={e =>
                  updateField('currentWaterTableDepthM', Math.max(5, parseFloat(e.target.value) || 74))
                }
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 font-bold text-slate-900 dark:text-white tabular-nums"
              />
            </div>

            <div>
              <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase block mb-1">
                Baseline Decline (m/yr)
              </label>
              <input
                type="number"
                min="0"
                max="5"
                step="0.05"
                value={assumptions.historicalDeclineRateMYear}
                onChange={e =>
                  updateField('historicalDeclineRateMYear', Math.max(0, parseFloat(e.target.value) || 0))
                }
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 font-bold text-slate-900 dark:text-white tabular-nums"
              />
            </div>

            <div>
              <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase block mb-1">
                Natural Recharge (m³/d)
              </label>
              <input
                type="number"
                min="100"
                step="500"
                value={assumptions.naturalRechargeM3d}
                onChange={e =>
                  updateField('naturalRechargeM3d', Math.max(100, parseFloat(e.target.value) || 34500))
                }
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 font-bold text-slate-900 dark:text-white tabular-nums"
              />
            </div>

            <div>
              <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase block mb-1">
                Pump Cutoff (m bgl)
              </label>
              <input
                type="number"
                min="40"
                max="260"
                step="5"
                value={assumptions.pumpCutoffDepthM}
                onChange={e =>
                  updateField('pumpCutoffDepthM', Math.max(30, parseFloat(e.target.value) || 125))
                }
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 font-bold text-slate-900 dark:text-white tabular-nums"
              />
            </div>
          </div>

          <div className="p-3 rounded-xl bg-teal-50/70 dark:bg-teal-950/30 border border-teal-200 dark:border-teal-900/50 space-y-1.5">
            <div className="flex justify-between items-center text-xs">
              <span className="font-bold text-teal-900 dark:text-teal-200">
                Artificial Recharge Offset (%)
              </span>
              <span className="font-mono font-black text-teal-700 dark:text-teal-300 tabular-nums">
                +{assumptions.artificialRechargeBoostPercent}%
              </span>
            </div>
            <input
              type="range"
              min="0"
              max="60"
              step="5"
              value={assumptions.artificialRechargeBoostPercent}
              onChange={e =>
                updateField('artificialRechargeBoostPercent', parseFloat(e.target.value) || 0)
              }
              className="w-full accent-teal-600 cursor-pointer"
            />
            <p className="text-[10px] text-teal-800/80 dark:text-teal-300/80">
              Models rainwater injection wells (Shalman/Tatara Parks) and Bara floodwall check-dams.
            </p>
          </div>
        </div>

        {/* Two Paired Forecast-Horizon Charts */}
        <div className="lg:col-span-8 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30">
            <h4 className="font-bold text-xs text-slate-900 dark:text-white mb-2">
              Water Table Drawdown Trajectory (m below ground)
            </h4>
            <div className="h-[210px]">
              <Line
                data={depthChartData}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: {
                    legend: {
                      position: 'bottom',
                      labels: {
                        color: isDarkMode ? '#cbd5e1' : '#334155',
                        boxWidth: 10,
                        font: { size: 10 }
                      }
                    }
                  },
                  scales: {
                    x: {
                      ticks: { color: isDarkMode ? '#94a3b8' : '#475569', font: { size: 10 } },
                      grid: { display: false }
                    },
                    y: {
                      reverse: true,
                      ticks: { color: isDarkMode ? '#94a3b8' : '#475569', font: { size: 10 } },
                      grid: { color: isDarkMode ? '#1e293b' : '#e2e8f0' }
                    }
                  }
                }}
              />
            </div>
          </div>

          <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30">
            <h4 className="font-bold text-xs text-slate-900 dark:text-white mb-2">
              Projected Extraction vs. Safe Aquifer Yield (m³/d)
            </h4>
            <div className="h-[210px]">
              <Line
                data={extractionChartData}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: {
                    legend: {
                      position: 'bottom',
                      labels: {
                        color: isDarkMode ? '#cbd5e1' : '#334155',
                        boxWidth: 10,
                        font: { size: 10 }
                      }
                    }
                  },
                  scales: {
                    x: {
                      ticks: { color: isDarkMode ? '#94a3b8' : '#475569', font: { size: 10 } },
                      grid: { display: false }
                    },
                    y: {
                      ticks: { color: isDarkMode ? '#94a3b8' : '#475569', font: { size: 10 } },
                      grid: { color: isDarkMode ? '#1e293b' : '#e2e8f0' }
                    }
                  }
                }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
