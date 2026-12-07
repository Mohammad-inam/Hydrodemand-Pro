import React, { useMemo } from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
  Legend
} from 'chart.js';
import { Bar, Line } from 'react-chartjs-2';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Droplets,
  Gauge,
  MapPin,
  RotateCcw,
  Waves
} from 'lucide-react';
import {
  ExistingConditionResults,
  ExistingSupplyAssumptions
} from '../types/engineering';
import {
  getHayatabadZoneById,
  getZoneExistingVsDemandSnapshot,
  HAYATABAD_ZONES
} from '../utils/hayatabadSectors';
import { ActiveTab } from './Navbar';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
  Legend
);

interface ExistingConditionModuleProps {
  activeSectorId: string;
  activeSectorPlaceName: string;
  supplyAssumptions: ExistingSupplyAssumptions;
  existingResults: ExistingConditionResults;
  currentDemandM3d: number;
  onUpdateSupplyAssumptions: (next: ExistingSupplyAssumptions) => void;
  onSelectPhase: (zoneId: string) => void;
  onNavigateTab: (tab: ActiveTab) => void;
  isDarkMode: boolean;
}

const STATUS_META: Record<
  ExistingConditionResults['status'],
  { label: string; className: string }
> = {
  surplus: {
    label: 'Surplus Capacity',
    className:
      'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
  },
  balanced: {
    label: 'Near Balanced',
    className:
      'bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-800'
  },
  'moderate-deficit': {
    label: 'Moderate Deficit',
    className:
      'bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800'
  },
  'critical-deficit': {
    label: 'Critical Deficit',
    className:
      'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800'
  }
};

export const ExistingConditionModule: React.FC<ExistingConditionModuleProps> = ({
  activeSectorId,
  activeSectorPlaceName,
  supplyAssumptions,
  existingResults,
  currentDemandM3d,
  onUpdateSupplyAssumptions,
  onSelectPhase,
  onNavigateTab,
  isDarkMode
}) => {
  const phaseSnapshots = useMemo(
    () =>
      HAYATABAD_ZONES.filter(z => z.id !== 'all_hayatabad').map(z =>
        getZoneExistingVsDemandSnapshot(z)
      ),
    []
  );

  const updateNumField = (field: keyof ExistingSupplyAssumptions, val: number) => {
    onUpdateSupplyAssumptions({
      ...supplyAssumptions,
      [field]: val
    });
  };

  const handleResetZoneBaseline = () => {
    const baseZone = getHayatabadZoneById(activeSectorId);
    onUpdateSupplyAssumptions({ ...baseZone.existingSupply });
  };

  const statusMeta = STATUS_META[existingResults.status];
  const isDeficit = existingResults.deficitM3d > 0;

  // Chart 1: Phase-by-Phase Existing Supply vs Demand & Deficit
  const phaseComparisonData = useMemo(
    () => ({
      labels: phaseSnapshots.map(s => s.zone.code),
      datasets: [
        {
          label: 'Existing Tube-Well Supply (m³/d)',
          data: phaseSnapshots.map(s => Math.round(s.existing.currentSupplyM3d)),
          backgroundColor: '#0284c7',
          borderRadius: 6
        },
        {
          label: '2026 Current Demand (m³/d)',
          data: phaseSnapshots.map(s => Math.round(s.demandM3d)),
          backgroundColor: isDarkMode ? '#475569' : '#94a3b8',
          borderRadius: 6
        },
        {
          label: 'Daily Supply Deficit (m³/d)',
          data: phaseSnapshots.map(s => Math.max(0, Math.round(s.existing.deficitM3d))),
          backgroundColor: '#f43f5e',
          borderRadius: 6
        }
      ]
    }),
    [phaseSnapshots, isDarkMode]
  );

  // Chart 2: 24-Hour Intermittent Tube-Well Pumping vs Hourly Demand
  const hourlyProfileData = useMemo(
    () => ({
      labels: existingResults.hourlyProfile.map(p => p.hourLabel),
      datasets: [
        {
          label: 'Active Pumping Supply (m³/h)',
          data: existingResults.hourlyProfile.map(p => p.supplyM3h),
          borderColor: '#0ea5e9',
          backgroundColor: 'rgba(14, 165, 233, 0.16)',
          fill: true,
          stepped: true as const,
          tension: 0,
          borderWidth: 2,
          pointRadius: 0
        },
        {
          label: 'Hourly Municipal Demand (m³/h)',
          data: existingResults.hourlyProfile.map(p => p.demandM3h),
          borderColor: '#f59e0b',
          backgroundColor: 'rgba(245, 158, 11, 0.08)',
          fill: false,
          tension: 0.35,
          borderWidth: 2.5,
          pointRadius: 2
        }
      ]
    }),
    [existingResults.hourlyProfile]
  );

  const axisColor = isDarkMode ? '#94a3b8' : '#64748b';
  const gridColor = isDarkMode ? 'rgba(51, 65, 85, 0.4)' : 'rgba(226, 232, 240, 0.8)';

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-cyan-950 to-slate-900 rounded-2xl p-4 sm:p-5 text-white shadow-xl border border-cyan-900/40">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs text-cyan-300 font-medium">
              <span>Baseline Infrastructure Audit</span>
              <span aria-hidden="true">·</span>
              <span>{supplyAssumptions.distributionZoneCode}</span>
              <span aria-hidden="true">·</span>
              <span>{supplyAssumptions.supplyTierLabel}</span>
            </div>
            <h2 className="text-lg sm:text-xl font-extrabold text-white flex items-center gap-2.5">
              <Activity className="w-5 h-5 text-cyan-400 flex-shrink-0" />
              <span>Existing Condition &amp; Supply Deficit Dashboard</span>
            </h2>
            <p className="text-xs text-slate-300 max-w-2xl">
              Current PDA / WSSP deep tube-well infrastructure performance, supply hours, overhead reservoir capacity, and water deficit across{' '}
              <strong className="text-white">{activeSectorPlaceName}</strong>.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleResetZoneBaseline}
              className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-slate-100 text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Field Baseline</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab('map')}
              className="px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-white text-xs font-bold flex items-center gap-1.5 shadow-md shadow-sky-500/20 cursor-pointer whitespace-nowrap shrink-0"
            >
              <MapPin className="w-3.5 h-3.5" />
              <span>Open Deficit Heat Map</span>
            </button>
          </div>
        </div>
      </div>

      {/* 4-Column KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-1">
            <span className="font-semibold">Current Daily Supply</span>
            <Droplets className="w-4 h-4 text-sky-500" />
          </div>
          <div className="text-2xl font-black font-mono tabular-nums text-slate-900 dark:text-white">
            {Math.round(existingResults.currentSupplyM3d).toLocaleString()} m³/d
          </div>
          <div className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400 mt-1">
            Installed pump rate: {Math.round(existingResults.installedCapacityM3h).toLocaleString()} m³/h
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-1">
            <span className="font-semibold">Tube-Well Fleet Status</span>
            <Waves className="w-4 h-4 text-teal-500" />
          </div>
          <div className="text-2xl font-black font-mono tabular-nums text-teal-700 dark:text-teal-300">
            {supplyAssumptions.activeTubewells} Active
          </div>
          <div className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400 mt-1">
            {supplyAssumptions.standbyTubewells} standby/faulty · {supplyAssumptions.avgTubewellYieldM3h.toFixed(1)} m³/h/well
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-1">
            <span className="font-semibold">Supply Hours &amp; OHR</span>
            <Clock className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="text-2xl font-black font-mono tabular-nums text-indigo-700 dark:text-indigo-300">
            {supplyAssumptions.currentSupplyHours.toFixed(1)} hrs/d
          </div>
          <div className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400 mt-1">
            {supplyAssumptions.ohrCount} OHRs ({supplyAssumptions.ohrCapacityM3.toLocaleString()} m³ · {existingResults.storageCoverageHours.toFixed(1)}h buffer)
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-1">
            <span className="font-semibold">
              {isDeficit ? 'Daily Water Deficit' : 'Daily Water Surplus'}
            </span>
            {isDeficit ? (
              <AlertTriangle className="w-4 h-4 text-rose-500" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
            )}
          </div>
          <div
            className={`text-2xl font-black font-mono tabular-nums ${
              isDeficit
                ? 'text-rose-600 dark:text-rose-400'
                : 'text-emerald-600 dark:text-emerald-400'
            }`}
          >
            {isDeficit ? '-' : '+'}
            {Math.abs(Math.round(existingResults.deficitM3d)).toLocaleString()} m³/d
          </div>
          <div className="mt-1 flex items-center justify-between gap-2 text-[11px]">
            <span className={`px-2 py-0.5 rounded-md border font-bold ${statusMeta.className}`}>
              {statusMeta.label}
            </span>
            <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
              {existingResults.supplyCoveragePercent.toFixed(1)}% met
            </span>
          </div>
        </div>
      </div>

      {/* Main Split: Field Infrastructure Parameters + Visualizations */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Interactive Existing Condition Inputs */}
        <div className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
            <div>
              <h3 className="font-extrabold text-slate-900 dark:text-white text-sm">
                Existing Tube-Well &amp; Network Parameters
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Adjust field audit values for {supplyAssumptions.distributionZoneCode}
              </p>
            </div>
            <Gauge className="w-4 h-4 text-sky-500 flex-shrink-0" />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1">
                Active Tube-Wells
              </label>
              <input
                type="number"
                min="0"
                max="300"
                value={supplyAssumptions.activeTubewells}
                onChange={e => updateNumField('activeTubewells', parseInt(e.target.value, 10) || 0)}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-mono font-bold tabular-nums text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1">
                Standby / Faulty Wells
              </label>
              <input
                type="number"
                min="0"
                max="100"
                value={supplyAssumptions.standbyTubewells}
                onChange={e => updateNumField('standbyTubewells', parseInt(e.target.value, 10) || 0)}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-mono font-bold tabular-nums text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1">
                Avg Well Yield (m³/h)
              </label>
              <input
                type="number"
                min="5"
                max="200"
                step="0.5"
                value={supplyAssumptions.avgTubewellYieldM3h}
                onChange={e =>
                  updateNumField('avgTubewellYieldM3h', parseFloat(e.target.value) || 0)
                }
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-mono font-bold tabular-nums text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1">
                Supply Hours / day
              </label>
              <input
                type="number"
                min="0"
                max="24"
                step="0.5"
                value={supplyAssumptions.currentSupplyHours}
                onChange={e =>
                  updateNumField('currentSupplyHours', parseFloat(e.target.value) || 0)
                }
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-mono font-bold tabular-nums text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1">
                OHR Storage (m³)
              </label>
              <input
                type="number"
                min="0"
                step="100"
                value={supplyAssumptions.ohrCapacityM3}
                onChange={e => updateNumField('ohrCapacityM3', parseFloat(e.target.value) || 0)}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-mono font-bold tabular-nums text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1">
                Residual Pressure (bar)
              </label>
              <input
                type="number"
                min="0.2"
                max="6"
                step="0.05"
                value={supplyAssumptions.residualPressureBar}
                onChange={e =>
                  updateNumField('residualPressureBar', parseFloat(e.target.value) || 0)
                }
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-mono font-bold tabular-nums text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-500 dark:text-slate-400">Current Target Demand:</span>
              <span className="font-mono font-bold tabular-nums text-slate-900 dark:text-white">
                {Math.round(currentDemandM3d).toLocaleString()} m³/d
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500 dark:text-slate-400">Static Aquifer Depth:</span>
              <span className="font-mono font-bold tabular-nums text-slate-900 dark:text-white">
                {supplyAssumptions.staticWaterTableM} m BGL
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500 dark:text-slate-400">Hours Needed at Current Yield:</span>
              <span className="font-mono font-bold tabular-nums text-sky-600 dark:text-sky-400">
                {existingResults.installedCapacityM3h > 0
                  ? `${(currentDemandM3d / existingResults.installedCapacityM3h).toFixed(1)} hrs/d`
                  : 'N/A'}
              </span>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/70 text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
            {existingResults.deficitM3d > 0 ? (
              <span>
                Closing the{' '}
                <strong className="text-rose-600 dark:text-rose-400">
                  {Math.round(existingResults.deficitM3d).toLocaleString()} m³/d
                </strong>{' '}
                gap requires approximately{' '}
                <strong>
                  {Math.ceil(
                    existingResults.deficitM3d /
                      Math.max(
                        1,
                        supplyAssumptions.avgTubewellYieldM3h *
                          Math.max(4, supplyAssumptions.currentSupplyHours)
                      )
                  )}
                </strong>{' '}
                rehabilitated/new tube-wells or extending pumping schedule + reducing NRW losses.
              </span>
            ) : (
              <span>
                Existing tube-well capacity covers baseline demand in this zone at the configured supply schedule.
              </span>
            )}
          </div>
        </div>

        {/* Right: Dual Visualizations */}
        <div className="lg:col-span-8 space-y-5">
          {/* Chart 1: Phase-by-Phase Supply vs Demand & Deficit */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
              <div>
                <h3 className="font-extrabold text-slate-900 dark:text-white text-sm">
                  Hayatabad Phases 1–7 &amp; HIE: Supply vs. Demand Deficit (m³/d)
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Comparison of existing PDA tube-well output against 2026 baseline demand across all 8 zones
                </p>
              </div>
              <span className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                8 Distribution Zones
              </span>
            </div>
            <div className="h-[240px] sm:h-[260px]">
              <Bar
                data={phaseComparisonData}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  scales: {
                    x: {
                      ticks: { color: axisColor, font: { size: 11, weight: 'bold' } },
                      grid: { display: false }
                    },
                    y: {
                      ticks: { color: axisColor, font: { size: 11 } },
                      grid: { color: gridColor }
                    }
                  },
                  plugins: {
                    legend: {
                      position: 'bottom',
                      labels: { color: axisColor, boxWidth: 12, font: { size: 11 } }
                    }
                  }
                }}
              />
            </div>
          </div>

          {/* Chart 2: 24-Hour Supply Schedule vs Hourly Demand */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
              <div>
                <h3 className="font-extrabold text-slate-900 dark:text-white text-sm">
                  24-Hour Intermittent Supply Schedule vs. Diurnal Demand ({supplyAssumptions.distributionZoneCode})
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Morning &amp; evening tube-well pumping windows ({supplyAssumptions.currentSupplyHours.toFixed(1)} hrs/d) vs. continuous 24h municipal demand
                </p>
              </div>
              <span className="text-[11px] font-mono tabular-nums text-sky-600 dark:text-sky-400 font-bold">
                Peak Hourly: {Math.max(...existingResults.hourlyProfile.map(p => p.demandM3h)).toFixed(0)} m³/h
              </span>
            </div>
            <div className="h-[220px] sm:h-[240px]">
              <Line
                data={hourlyProfileData}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  scales: {
                    x: {
                      ticks: { color: axisColor, maxTicksLimit: 12, font: { size: 10 } },
                      grid: { display: false }
                    },
                    y: {
                      ticks: { color: axisColor, font: { size: 11 } },
                      grid: { color: gridColor }
                    }
                  },
                  plugins: {
                    legend: {
                      position: 'bottom',
                      labels: { color: axisColor, boxWidth: 12, font: { size: 11 } }
                    }
                  }
                }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Distribution Zones Infrastructure Matrix Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
          <div>
            <h3 className="font-extrabold text-slate-900 dark:text-white text-sm">
              Distribution Zone Infrastructure &amp; Deficit Matrix (Click a row to inspect zone)
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Tube-well yield, supply duration, OHR capacity, water table depth, and pressure across Hayatabad
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                <th className="py-2 px-2.5 font-semibold">Zone</th>
                <th className="py-2 px-2.5 font-semibold">Dist. Code</th>
                <th className="py-2 px-2.5 font-semibold text-right">Tube-Wells</th>
                <th className="py-2 px-2.5 font-semibold text-right">Supply Hrs</th>
                <th className="py-2 px-2.5 font-semibold text-right">Supply (m³/d)</th>
                <th className="py-2 px-2.5 font-semibold text-right">Demand (m³/d)</th>
                <th className="py-2 px-2.5 font-semibold text-right">Deficit (m³/d)</th>
                <th className="py-2 px-2.5 font-semibold text-right">Pressure</th>
                <th className="py-2 px-2.5 font-semibold text-right">Water Table</th>
                <th className="py-2 px-2.5 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {phaseSnapshots.map(({ zone, demandM3d, existing }) => {
                const isSelected = activeSectorId === zone.id;
                const rowMeta = STATUS_META[existing.status];
                return (
                  <tr
                    key={zone.id}
                    onClick={() => onSelectPhase(zone.id)}
                    className={`cursor-pointer transition ${
                      isSelected
                        ? 'bg-sky-50/90 dark:bg-sky-950/40'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                    }`}
                  >
                    <td className="py-2.5 px-2.5 font-bold text-slate-900 dark:text-white whitespace-nowrap">
                      {zone.shortName}
                    </td>
                    <td className="py-2.5 px-2.5 font-mono text-slate-600 dark:text-slate-300">
                      {zone.existingSupply.distributionZoneCode}
                    </td>
                    <td className="py-2.5 px-2.5 font-mono tabular-nums text-right text-slate-700 dark:text-slate-200">
                      {zone.existingSupply.activeTubewells} (+{zone.existingSupply.standbyTubewells})
                    </td>
                    <td className="py-2.5 px-2.5 font-mono tabular-nums text-right text-slate-700 dark:text-slate-200">
                      {zone.existingSupply.currentSupplyHours.toFixed(1)}h
                    </td>
                    <td className="py-2.5 px-2.5 font-mono tabular-nums text-right font-semibold text-sky-700 dark:text-sky-300">
                      {Math.round(existing.currentSupplyM3d).toLocaleString()}
                    </td>
                    <td className="py-2.5 px-2.5 font-mono tabular-nums text-right font-semibold text-slate-900 dark:text-white">
                      {Math.round(demandM3d).toLocaleString()}
                    </td>
                    <td className="py-2.5 px-2.5 font-mono tabular-nums text-right font-bold text-rose-600 dark:text-rose-400">
                      {existing.deficitM3d > 0
                        ? `-${Math.round(existing.deficitM3d).toLocaleString()}`
                        : `+${Math.abs(Math.round(existing.deficitM3d)).toLocaleString()}`}
                    </td>
                    <td className="py-2.5 px-2.5 font-mono tabular-nums text-right text-slate-700 dark:text-slate-200">
                      {zone.existingSupply.residualPressureBar.toFixed(2)} bar
                    </td>
                    <td className="py-2.5 px-2.5 font-mono tabular-nums text-right text-slate-600 dark:text-slate-300">
                      {zone.existingSupply.staticWaterTableM} m
                    </td>
                    <td className="py-2.5 px-2.5 whitespace-nowrap">
                      <span className={`px-2 py-0.5 rounded-md border text-[11px] font-bold ${rowMeta.className}`}>
                        {rowMeta.label}
                      </span>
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
