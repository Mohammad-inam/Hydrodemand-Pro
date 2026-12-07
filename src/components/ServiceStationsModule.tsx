import React from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  Tooltip,
  Legend
} from 'chart.js';
import { Bar, Doughnut } from 'react-chartjs-2';
import {
  Car,
  Droplets,
  Gauge,
  GitBranch,
  MapPin,
  PieChart as PieIcon,
  Recycle,
  Sliders,
  Zap
} from 'lucide-react';
import {
  ServiceStationAssumptions,
  ServiceStationResults
} from '../types/engineering';
import { ActiveTab } from './Navbar';

ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement, Tooltip, Legend);

interface ServiceStationsModuleProps {
  assumptions: ServiceStationAssumptions;
  results: ServiceStationResults;
  activeSectorPlaceName: string;
  onUpdateAssumptions: (next: ServiceStationAssumptions) => void;
  onNavigateTab: (tab: ActiveTab) => void;
  isDarkMode: boolean;
}

export const ServiceStationsModule: React.FC<ServiceStationsModuleProps> = ({
  assumptions,
  results,
  activeSectorPlaceName,
  onUpdateAssumptions,
  onNavigateTab,
  isDarkMode
}) => {
  const handleChange = (
    field: keyof ServiceStationAssumptions,
    value: number | boolean
  ) => {
    onUpdateAssumptions({
      ...assumptions,
      [field]: value
    });
  };

  const washBalanceChartData = {
    labels: ['Net Fresh Makeup', 'Reclaimed Greywater'],
    datasets: [
      {
        data: [
          Number(results.netFreshWaterM3Day.toFixed(2)),
          Number(results.reclaimedM3Day.toFixed(2))
        ],
        backgroundColor: ['#0284c7', '#10b981'],
        borderColor: isDarkMode ? '#0f172a' : '#ffffff',
        borderWidth: 2,
        hoverOffset: 6
      }
    ]
  };

  const storageChartData = {
    labels: ['Fresh Makeup Tank', 'Reclaimed Settling Sump', 'Combined Autonomy'],
    datasets: [
      {
        label: 'Required Tank Capacity (m³)',
        data: [
          Number(results.freshStorageM3.toFixed(1)),
          Number(results.reclaimedSumpM3.toFixed(1)),
          Number(results.dedicatedStorageM3.toFixed(1))
        ],
        backgroundColor: ['#0ea5e9', '#14b8a6', '#6366f1'],
        borderRadius: 8,
        maxBarThickness: 44
      }
    ]
  };

  const savingsPct =
    results.grossWashM3Day > 0
      ? (results.reclaimedM3Day / results.grossWashM3Day) * 100
      : 0;

  return (
    <div className="space-y-5">
      {/* Module Context Header */}
      <div className="bg-gradient-to-r from-slate-900 via-cyan-950 to-slate-900 rounded-2xl p-4 sm:p-5 text-white shadow-xl border border-cyan-900/40 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-[10px] font-bold bg-cyan-500/20 text-cyan-200 border border-cyan-400/30 uppercase tracking-wider">
              <Car className="w-3 h-3 text-cyan-300" /> Dedicated Sub-Module · Separated from Commercial
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-white/10 text-slate-200">
              <MapPin className="w-3 h-3 text-sky-300" /> {activeSectorPlaceName}
            </span>
          </div>
          <h2 className="font-extrabold text-lg sm:text-xl tracking-tight text-white">
            Vehicle Service Stations &amp; High-Pressure Car Wash Design
          </h2>
          <p className="text-xs text-slate-300 max-w-2xl">
            Isolated hydraulic sizing for Hayatabad car wash &amp; truck service bays (Jamrud Road, Ring Road &amp; Sector Markaz pockets) covering oil-water reclamation, dual-tank storage, and booster pump duty.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onNavigateTab('demand')}
            className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
          >
            <PieIcon className="w-3.5 h-3.5" />
            <span>Back to Demand</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab('map')}
            className="px-3.5 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-white text-xs font-bold flex items-center gap-1.5 transition shadow-md shadow-sky-500/25 cursor-pointer"
          >
            <MapPin className="w-3.5 h-3.5" />
            <span>Sector Map</span>
          </button>
        </div>
      </div>

      {/* 4 KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">
            <span>Gross Wash Demand</span>
            <Droplets className="w-4 h-4 text-sky-500" />
          </div>
          <div className="text-2xl font-black text-slate-900 dark:text-white tabular-nums">
            {results.grossWashM3Day.toFixed(1)} <span className="text-xs font-bold text-slate-500">m³/d</span>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
            {Math.round(results.grossWashLitersDay).toLocaleString()} L/d across {assumptions.stationCount} bays
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between text-[11px] font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider mb-1">
            <span>Reclaimed Wash Water</span>
            <Recycle className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-black text-emerald-700 dark:text-emerald-300 tabular-nums">
            {results.reclaimedM3Day.toFixed(1)} <span className="text-xs font-bold">m³/d</span>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
            {savingsPct.toFixed(0)}% oil-separator greywater recovery
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between text-[11px] font-bold text-sky-700 dark:text-sky-400 uppercase tracking-wider mb-1">
            <span>Net Fresh Makeup</span>
            <Gauge className="w-4 h-4 text-cyan-500" />
          </div>
          <div className="text-2xl font-black text-sky-800 dark:text-sky-200 tabular-nums">
            {results.netFreshWaterM3Day.toFixed(1)} <span className="text-xs font-bold">m³/d</span>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
            {results.perStationNetM3Day.toFixed(2)} m³/d per service station
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between text-[11px] font-bold text-amber-700 dark:text-amber-400 uppercase tracking-wider mb-1">
            <span>Booster &amp; Feed Pipe</span>
            <Zap className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-black text-slate-900 dark:text-white tabular-nums">
            {results.boosterMotorKw.toFixed(1)} <span className="text-xs font-bold text-amber-600 dark:text-amber-400">kW</span>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
            {results.boosterMotorHp.toFixed(1)} HP · Feed Header DN {results.recommendedFeedPipeMm} mm
          </p>
        </div>
      </div>

      {/* Municipal Demand Coupling Banner */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="font-extrabold text-sm text-slate-900 dark:text-white">
            Municipal Grid Coupling Mode
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Car washes are excluded from Commercial Markaz demand. Choose whether net fresh makeup ({results.netFreshWaterM3Day.toFixed(1)} m³/d) feeds into overall Hayatabad WTP, pump, and main sizing or remains stand-alone (private bore/tanker supply).
          </p>
        </div>
        <label className="inline-flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 cursor-pointer shrink-0 select-none">
          <input
            type="checkbox"
            checked={assumptions.includeInMunicipalDemand}
            onChange={e => handleChange('includeInMunicipalDemand', e.target.checked)}
            className="rounded border-slate-300 text-sky-600 focus:ring-sky-500 cursor-pointer"
          />
          <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
            Include Net Fresh in Municipal Totals
          </span>
        </label>
      </div>

      {/* Main Design Grid: Inputs + Charts & Storage */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Station Workload & Reclamation Controls */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <Sliders className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
              <h3 className="font-extrabold text-sm text-slate-900 dark:text-white">
                Service Station Design Parameters
              </h3>
            </div>
            <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 tabular-nums">
              {assumptions.operatingHoursPerDay} h/day shift
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1">
                Active Service Stations
              </label>
              <input
                type="number"
                min="0"
                step="1"
                value={assumptions.stationCount}
                onChange={e => handleChange('stationCount', Math.max(0, parseInt(e.target.value, 10) || 0))}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 dark:text-white tabular-nums"
              />
            </div>

            <div>
              <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1">
                Operating Hours / Day
              </label>
              <input
                type="number"
                min="1"
                max="24"
                step="1"
                value={assumptions.operatingHoursPerDay}
                onChange={e =>
                  handleChange(
                    'operatingHoursPerDay',
                    Math.min(24, Math.max(1, parseFloat(e.target.value) || 12))
                  )
                }
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 dark:text-white tabular-nums"
              />
            </div>

            <div>
              <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1">
                Cars / Station / Day
              </label>
              <input
                type="number"
                min="0"
                step="1"
                value={assumptions.carsPerStationPerDay}
                onChange={e =>
                  handleChange('carsPerStationPerDay', Math.max(0, parseFloat(e.target.value) || 0))
                }
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 dark:text-white tabular-nums"
              />
            </div>

            <div>
              <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1">
                Wash Rate (L / Car)
              </label>
              <input
                type="number"
                min="20"
                step="10"
                value={assumptions.carWashLitersPerVehicle}
                onChange={e =>
                  handleChange('carWashLitersPerVehicle', Math.max(0, parseFloat(e.target.value) || 0))
                }
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 dark:text-white tabular-nums"
              />
            </div>

            <div>
              <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1">
                Heavy Vehicles / Station / Day
              </label>
              <input
                type="number"
                min="0"
                step="1"
                value={assumptions.heavyVehiclesPerStationPerDay}
                onChange={e =>
                  handleChange(
                    'heavyVehiclesPerStationPerDay',
                    Math.max(0, parseFloat(e.target.value) || 0)
                  )
                }
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 dark:text-white tabular-nums"
              />
            </div>

            <div>
              <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1">
                Wash Rate (L / Heavy Vehicle)
              </label>
              <input
                type="number"
                min="50"
                step="10"
                value={assumptions.heavyWashLitersPerVehicle}
                onChange={e =>
                  handleChange(
                    'heavyWashLitersPerVehicle',
                    Math.max(0, parseFloat(e.target.value) || 0)
                  )
                }
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 dark:text-white tabular-nums"
              />
            </div>
          </div>

          {/* Reclamation Percentage Slider */}
          <div className="p-3.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/50 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-emerald-900 dark:text-emerald-200">
                Greywater Reclamation &amp; Recycling (%)
              </span>
              <span className="font-mono font-black text-emerald-700 dark:text-emerald-300 tabular-nums">
                {assumptions.reclamationPercent}%
              </span>
            </div>
            <input
              type="range"
              min="0"
              max="85"
              step="5"
              value={assumptions.reclamationPercent}
              onChange={e => handleChange('reclamationPercent', parseFloat(e.target.value) || 0)}
              className="w-full accent-emerald-600 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-emerald-800/80 dark:text-emerald-300/80">
              <span>0% (Once-through)</span>
              <span>45% (Settling + Sand Filter)</span>
              <span>85% (Closed-loop DAF)</span>
            </div>
          </div>

          {/* Storage & Booster Pump Hydraulics Inputs */}
          <div className="grid grid-cols-3 gap-2.5 pt-1">
            <div>
              <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase block mb-1">
                Autonomy (h)
              </label>
              <input
                type="number"
                min="2"
                max="48"
                step="2"
                value={assumptions.storageAutonomyHours}
                onChange={e =>
                  handleChange('storageAutonomyHours', Math.max(2, parseFloat(e.target.value) || 12))
                }
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-1.5 text-xs font-bold text-slate-900 dark:text-white tabular-nums"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase block mb-1">
                Booster Head (m)
              </label>
              <input
                type="number"
                min="10"
                max="120"
                step="2"
                value={assumptions.boosterHeadM}
                onChange={e =>
                  handleChange('boosterHeadM', Math.max(5, parseFloat(e.target.value) || 38))
                }
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-1.5 text-xs font-bold text-slate-900 dark:text-white tabular-nums"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase block mb-1">
                Pump Eff (%)
              </label>
              <input
                type="number"
                min="30"
                max="92"
                step="2"
                value={assumptions.pumpEfficiencyPercent}
                onChange={e =>
                  handleChange(
                    'pumpEfficiencyPercent',
                    Math.min(95, Math.max(20, parseFloat(e.target.value) || 68))
                  )
                }
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-1.5 text-xs font-bold text-slate-900 dark:text-white tabular-nums"
              />
            </div>
          </div>
        </div>

        {/* Right: Dual-Tank Storage, Booster Sizing & Visual Charts */}
        <div className="lg:col-span-7 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Water Balance Doughnut */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs">
              <h3 className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white mb-2">
                Fresh Makeup vs. Reclaimed Split
              </h3>
              <div className="h-[190px] flex items-center justify-center">
                <Doughnut
                  data={washBalanceChartData}
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    cutout: '66%',
                    plugins: {
                      legend: {
                        position: 'bottom',
                        labels: {
                          color: isDarkMode ? '#cbd5e1' : '#334155',
                          boxWidth: 10,
                          font: { size: 11 }
                        }
                      }
                    }
                  }}
                />
              </div>
            </div>

            {/* Dual-Tank Storage Bar Chart */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs">
              <h3 className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white mb-2">
                Dedicated Tank &amp; Sump Sizing ({assumptions.storageAutonomyHours}h)
              </h3>
              <div className="h-[190px]">
                <Bar
                  data={storageChartData}
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: { legend: { display: false } },
                    scales: {
                      x: {
                        ticks: { color: isDarkMode ? '#94a3b8' : '#475569', font: { size: 10 } },
                        grid: { display: false }
                      },
                      y: {
                        ticks: { color: isDarkMode ? '#94a3b8' : '#475569', font: { size: 10 } },
                        grid: { color: isDarkMode ? '#1e293b' : '#f1f5f9' }
                      }
                    }
                  }}
                />
              </div>
            </div>
          </div>

          {/* Dedicated Hydraulic Sizing Output Matrix */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
              <h3 className="font-extrabold text-sm text-slate-900 dark:text-white">
                Service Station Hydraulic &amp; Storage Sizing Summary
              </h3>
              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                Separated Network Package
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700/70">
                <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase block">
                  Total Storage ({assumptions.storageAutonomyHours}h)
                </span>
                <span className="text-base font-black text-slate-900 dark:text-white tabular-nums">
                  {results.dedicatedStorageM3.toFixed(1)} m³
                </span>
                <span className="text-[10px] text-slate-500 block mt-0.5 tabular-nums">
                  Fresh {results.freshStorageM3.toFixed(1)} m³ + Sump {results.reclaimedSumpM3.toFixed(1)} m³
                </span>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700/70">
                <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase block">
                  High-Pressure Wash Flow
                </span>
                <span className="text-base font-black text-sky-700 dark:text-sky-300 tabular-nums">
                  {results.highPressureFeedFlowM3h.toFixed(2)} m³/h
                </span>
                <span className="text-[10px] text-slate-500 block mt-0.5 tabular-nums">
                  Fresh Makeup: {results.freshMakeupFlowM3h.toFixed(2)} m³/h
                </span>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700/70 col-span-2 sm:col-span-1">
                <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase block">
                  Dedicated Booster &amp; Header
                </span>
                <span className="text-base font-black text-amber-700 dark:text-amber-300 tabular-nums">
                  {results.boosterMotorKw.toFixed(1)} kW ({results.boosterMotorHp.toFixed(1)} HP)
                </span>
                <span className="text-[10px] text-slate-500 block mt-0.5 tabular-nums flex items-center gap-1">
                  <GitBranch className="w-3 h-3" /> Feed Pipe DN {results.recommendedFeedPipeMm} mm @ {assumptions.boosterHeadM}m TDH
                </span>
              </div>
            </div>

            <div className="rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-900/50 p-3 text-[11px] text-amber-950 dark:text-amber-200">
              <strong>PDA Pre-Treatment Note:</strong> Each service bay requires a 3-chamber grit/oil-water separator prior to entering the {results.reclaimedSumpM3.toFixed(1)} m³ settling sump or municipal sewer, protecting Hayatabad drainage collectors from hydrocarbon &amp; silt deposition.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
