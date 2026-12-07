import React, { useMemo } from 'react';
import {
  Factory,
  Clock,
  ShieldAlert,
  ShieldCheck,
  Waves,
  Info,
  CheckCircle2,
  AlertTriangle,
  FlaskConical,
  Droplets,
  HelpCircle
} from 'lucide-react';
import {
  DisinfectionConfig,
  DisinfectionResults,
  PlantAssumptions,
  PlantResults,
  RawWaterQualityParams,
  TreatmentDesignMode
} from '../types/engineering';
import { calculateTreatmentAnalysis } from '../utils/engineeringMath';

interface PlantModuleProps {
  plantAssumptions: PlantAssumptions;
  onUpdatePlantAssumptions: (newAssumptions: PlantAssumptions) => void;
  plantResults: PlantResults;
  disinfectionConfig: DisinfectionConfig;
  disinfectionResults: DisinfectionResults;
  onUpdateDisinfectionConfig: (next: DisinfectionConfig) => void;
  activeSectorPlaceName: string;
  totalDailyM3: number;
}

const RAW_QUALITY_PRESETS: {
  id: string;
  label: string;
  quality: RawWaterQualityParams;
}[] = [
  {
    id: 'hayatabad_typical',
    label: 'Typical Hayatabad Tube-Well',
    quality: {
      turbidityNtu: 6.8,
      tdsMgL: 580,
      hardnessMgL: 345,
      ironMgL: 0.36,
      ph: 7.6,
      nitrateMgL: 24,
      fecalColiformCfu100ml: 3
    }
  },
  {
    id: 'clean_deep_aquifer',
    label: 'Clean Deep Borewell (Direct Viable)',
    quality: {
      turbidityNtu: 1.4,
      tdsMgL: 440,
      hardnessMgL: 220,
      ironMgL: 0.14,
      ph: 7.4,
      nitrateMgL: 14,
      fecalColiformCfu100ml: 0
    }
  },
  {
    id: 'high_mineral_monsoon',
    label: 'High-Hardness / Runoff Alert',
    quality: {
      turbidityNtu: 14.5,
      tdsMgL: 1120,
      hardnessMgL: 460,
      ironMgL: 0.55,
      ph: 7.9,
      nitrateMgL: 54,
      fecalColiformCfu100ml: 12
    }
  }
];

export const PlantModule: React.FC<PlantModuleProps> = ({
  plantAssumptions,
  onUpdatePlantAssumptions,
  plantResults,
  disinfectionConfig,
  disinfectionResults,
  onUpdateDisinfectionConfig,
  activeSectorPlaceName,
  totalDailyM3
}) => {
  const analysis = useMemo(
    () => calculateTreatmentAnalysis(plantAssumptions, plantResults),
    [plantAssumptions, plantResults]
  );

  const updateField = (field: 'operatingHours' | 'allowancePercent' | 'recoveryPercent', value: number) => {
    onUpdatePlantAssumptions({
      ...plantAssumptions,
      [field]: value
    });
  };

  const setMode = (mode: TreatmentDesignMode) => {
    onUpdatePlantAssumptions({
      ...plantAssumptions,
      treatmentMode: mode
    });
  };

  const updateQuality = (field: keyof RawWaterQualityParams, value: number) => {
    onUpdatePlantAssumptions({
      ...plantAssumptions,
      rawWaterQuality: {
        ...plantAssumptions.rawWaterQuality,
        [field]: value
      }
    });
  };

  const updateDisinfection = (field: keyof DisinfectionConfig, value: number) => {
    onUpdateDisinfectionConfig({
      ...disinfectionConfig,
      [field]: value
    });
  };

  const tailMin = disinfectionConfig.targetMinResidualMgL || 0.2;
  const tailMax = disinfectionConfig.targetMaxResidualMgL || 0.5;
  const tailBarMaxScale = 1.0;
  const tailMarkerPct = Math.min(100, Math.max(0, (disinfectionResults.tailEndResidualMgL / tailBarMaxScale) * 100));

  return (
    <div className="space-y-5">
      {/* Overview & Mode Switcher Banner */}
      <div className="bg-gradient-to-r from-teal-900 via-slate-900 to-teal-950 rounded-2xl p-4 sm:p-5 text-white shadow-xl border border-teal-800/40 relative overflow-hidden">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs text-teal-300 font-medium">
              <span>Treatment &amp; Water Quality</span>
              <span aria-hidden="true">·</span>
              <span className="truncate max-w-xs sm:max-w-md">{activeSectorPlaceName}</span>
            </div>
            <h2 className="text-lg sm:text-xl font-extrabold text-white flex items-center gap-2.5">
              <Factory className="w-5 h-5 text-teal-300 flex-shrink-0" />
              <span>Water Treatment &amp; Disinfection Design</span>
            </h2>
            <p className="text-xs text-slate-300 max-w-2xl">
              Compare raw groundwater viability against WHO/PEPA standards for daily demand (<strong className="tabular-nums">{totalDailyM3.toFixed(1)} m³/d</strong>), size optimized unit processes, and verify CT disinfection &amp; tail-end residual chlorine.
            </p>
          </div>

          {/* Mode A vs Mode B Segmented Toggle */}
          <div className="inline-flex p-1 rounded-xl bg-slate-950/70 border border-white/15 shrink-0 self-start lg:self-center">
            <button
              type="button"
              onClick={() => setMode('without_treatment')}
              className={`px-3 py-2 rounded-lg text-xs font-bold transition cursor-pointer whitespace-nowrap shrink-0 ${
                plantAssumptions.treatmentMode === 'without_treatment'
                  ? 'bg-amber-500 text-slate-950 shadow-sm'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Mode A: Without Treatment
            </button>
            <button
              type="button"
              onClick={() => setMode('optimized_design')}
              className={`px-3 py-2 rounded-lg text-xs font-bold transition cursor-pointer whitespace-nowrap shrink-0 ${
                plantAssumptions.treatmentMode === 'optimized_design'
                  ? 'bg-teal-500 text-slate-950 shadow-sm'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Mode B: Optimized Design
            </button>
          </div>
        </div>
      </div>

      {/* Mode Verdict Callout */}
      <div
        className={`rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
          plantAssumptions.treatmentMode === 'without_treatment'
            ? analysis.directSupplyViable
              ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900 text-emerald-950 dark:text-emerald-100'
              : 'bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-900 text-rose-950 dark:text-rose-100'
            : 'bg-teal-50 dark:bg-teal-950/30 border-teal-200 dark:border-teal-900 text-teal-950 dark:text-teal-100'
        }`}
      >
        <div className="flex items-start gap-3">
          {plantAssumptions.treatmentMode === 'without_treatment' ? (
            analysis.directSupplyViable ? (
              <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
            ) : (
              <ShieldAlert className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
            )
          ) : (
            <CheckCircle2 className="w-5 h-5 text-teal-600 dark:text-teal-400 shrink-0 mt-0.5" />
          )}
          <div>
            <h3 className="font-extrabold text-sm">
              {plantAssumptions.treatmentMode === 'without_treatment'
                ? analysis.directSupplyViable
                  ? 'Mode A Verdict: Direct Supply Viable (WHO / PEPA Health Limits Met)'
                  : 'Mode A Verdict: Direct Supply Unsafe — Treatment & Chlorination Required'
                : 'Mode B Verdict: Optimized Multi-Barrier Treatment Design Active'}
            </h3>
            <p className="text-xs opacity-90 mt-0.5">{analysis.summaryVerdict}</p>
          </div>
        </div>
        <div className="text-xs font-mono font-bold tabular-nums shrink-0">
          {analysis.failedSafetyCount} Unsafe · {analysis.warningCount} Aesthetic Warnings
        </div>
      </div>

      {/* Hydraulic Sizing Assumptions & Output */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Hydraulic Sizing Inputs */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
          <div className="flex items-center space-x-2.5 border-b border-slate-100 dark:border-slate-800 pb-3">
            <div className="w-8 h-8 rounded-xl bg-teal-50 dark:bg-teal-950/60 text-teal-600 dark:text-teal-400 flex items-center justify-center font-bold">
              <Clock className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-extrabold text-slate-900 dark:text-white text-sm">
                Treatment Hydraulic Assumptions
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Operational shift constraints and sizing margins
              </p>
            </div>
          </div>

          <div className="space-y-3.5">
            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Plant Operating Hours / day
                </label>
                <span className="text-[11px] font-mono text-slate-400">1 to 24 hrs</span>
              </div>
              <div className="relative">
                <input
                  type="number"
                  value={plantAssumptions.operatingHours}
                  min="1"
                  max="24"
                  step="0.5"
                  onChange={e => updateField('operatingHours', parseFloat(e.target.value) || 1)}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2.5 text-sm font-bold text-slate-900 dark:text-white pr-20 tabular-nums focus:ring-2 focus:ring-teal-500"
                />
                <span className="absolute right-3 top-3 text-xs font-semibold text-slate-400">
                  hours/day
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Capacity Margin (%)
                </label>
                <div className="relative">
                  <input
                    type="number"
                    value={plantAssumptions.allowancePercent}
                    min="0"
                    max="50"
                    onChange={e => updateField('allowancePercent', parseFloat(e.target.value) || 0)}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2.5 text-sm font-bold text-slate-900 dark:text-white pr-8 tabular-nums focus:ring-2 focus:ring-teal-500"
                  />
                  <span className="absolute right-3 top-3 text-xs font-semibold text-slate-400">%</span>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Process Recovery (%)
                </label>
                <div className="relative">
                  <input
                    type="number"
                    value={plantAssumptions.recoveryPercent}
                    min="50"
                    max="100"
                    onChange={e => updateField('recoveryPercent', parseFloat(e.target.value) || 95)}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2.5 text-sm font-bold text-slate-900 dark:text-white pr-8 tabular-nums focus:ring-2 focus:ring-teal-500"
                  />
                  <span className="absolute right-3 top-3 text-xs font-semibold text-slate-400">%</span>
                </div>
              </div>
            </div>

            <div className="p-3 bg-teal-50/60 dark:bg-teal-950/30 rounded-xl border border-teal-100 dark:border-teal-900/40 text-[11px] text-teal-800 dark:text-teal-300 space-y-1">
              <div className="flex items-center space-x-1.5 font-bold">
                <Info className="w-3.5 h-3.5 text-teal-600" />
                <span>Process Note</span>
              </div>
              <p>
                A 95–96% recovery factor accounts for filter media backwash, clarifier sludge bleed, and softener regeneration losses.
              </p>
            </div>
          </div>
        </div>

        {/* Right: Capacity Output */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xs space-y-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3 mb-3">
              <h3 className="font-extrabold text-slate-900 dark:text-white text-base">
                Treatment Capacity Output
              </h3>
              <span className="text-xs font-semibold text-teal-700 dark:text-teal-300">
                {plantAssumptions.treatmentMode === 'without_treatment'
                  ? 'Baseline Flow Check'
                  : 'Optimized Plant Flow'}
              </span>
            </div>

            <div className="space-y-3">
              <div className="flex justify-between items-center py-2 border-b border-slate-100 dark:border-slate-800/80">
                <div>
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
                    Required Net Production
                  </span>
                  <span className="text-[10px] text-slate-400">Total daily demand ÷ operating hours</span>
                </div>
                <span className="font-mono font-black text-slate-900 dark:text-white text-base tabular-nums">
                  {plantResults.netProdM3h.toFixed(1)} m³/h
                </span>
              </div>

              <div className="flex justify-between items-center py-2 border-b border-slate-100 dark:border-slate-800/80">
                <div>
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
                    Design Treatment Capacity (+{plantAssumptions.allowancePercent}%)
                  </span>
                  <span className="text-[10px] text-slate-400">Includes emergency peak capacity cushion</span>
                </div>
                <span className="font-mono font-black text-sky-600 dark:text-sky-400 text-lg tabular-nums">
                  {plantResults.designCapM3h.toFixed(1)} m³/h
                </span>
              </div>

              <div className="flex justify-between items-center py-2 border-b border-slate-100 dark:border-slate-800/80">
                <div>
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
                    Raw-Water Intake Demand
                  </span>
                  <span className="text-[10px] text-slate-400">
                    Gross tube-well intake with {plantAssumptions.recoveryPercent}% recovery
                  </span>
                </div>
                <span className="font-mono font-black text-teal-600 dark:text-teal-400 text-lg tabular-nums">
                  {plantResults.rawIntakeM3h.toFixed(1)} m³/h
                </span>
              </div>

              <div className="flex justify-between items-center py-3 px-4 bg-teal-50 dark:bg-teal-950/50 rounded-2xl border border-teal-200/80 dark:border-teal-900/60">
                <div>
                  <span className="text-xs font-extrabold text-teal-900 dark:text-teal-200 block">
                    Total Daily Treated Output ({plantAssumptions.operatingHours} hrs)
                  </span>
                  <span className="text-[10px] text-teal-700 dark:text-teal-400 font-medium">
                    At continuous design hourly rate
                  </span>
                </div>
                <span className="font-mono font-black text-teal-950 dark:text-teal-100 text-xl sm:text-2xl tabular-nums">
                  {Math.round(plantResults.dailyProdM3d).toLocaleString()} m³/d
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800">
            <span>Flow equivalent</span>
            <span className="font-mono font-bold text-slate-700 dark:text-slate-300 tabular-nums">
              {((plantResults.designCapM3h * 1000) / 3600).toFixed(2)} Liters / second
            </span>
          </div>
        </div>
      </div>

      {/* Raw Groundwater Quality Inputs & WHO/PEPA Comparison */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
              <FlaskConical className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-extrabold text-slate-900 dark:text-white text-sm sm:text-base">
                Raw Groundwater Quality Screening (WHO &amp; Pak-EPA / PEPA Standards)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Adjust laboratory borehole readings to test direct supply viability (Mode A) or auto-size treatment stages (Mode B)
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {RAW_QUALITY_PRESETS.map(p => (
              <button
                key={p.id}
                type="button"
                onClick={() =>
                  onUpdatePlantAssumptions({
                    ...plantAssumptions,
                    rawWaterQuality: { ...p.quality }
                  })
                }
                className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-[11px] font-semibold text-slate-700 dark:text-slate-200 transition cursor-pointer whitespace-nowrap"
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {/* Editable Water Quality Inputs */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5 text-xs">
          <div>
            <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 block mb-1">
              Turbidity (NTU)
            </label>
            <input
              type="number"
              min="0"
              step="0.2"
              value={plantAssumptions.rawWaterQuality.turbidityNtu}
              onChange={e => updateQuality('turbidityNtu', Math.max(0, parseFloat(e.target.value) || 0))}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 font-bold text-slate-900 dark:text-white tabular-nums"
            />
          </div>
          <div>
            <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 block mb-1">
              TDS (mg/L)
            </label>
            <input
              type="number"
              min="0"
              step="20"
              value={plantAssumptions.rawWaterQuality.tdsMgL}
              onChange={e => updateQuality('tdsMgL', Math.max(0, parseFloat(e.target.value) || 0))}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 font-bold text-slate-900 dark:text-white tabular-nums"
            />
          </div>
          <div>
            <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 block mb-1">
              Hardness (mg/L)
            </label>
            <input
              type="number"
              min="0"
              step="10"
              value={plantAssumptions.rawWaterQuality.hardnessMgL}
              onChange={e => updateQuality('hardnessMgL', Math.max(0, parseFloat(e.target.value) || 0))}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 font-bold text-slate-900 dark:text-white tabular-nums"
            />
          </div>
          <div>
            <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 block mb-1">
              Iron Fe (mg/L)
            </label>
            <input
              type="number"
              min="0"
              step="0.02"
              value={plantAssumptions.rawWaterQuality.ironMgL}
              onChange={e => updateQuality('ironMgL', Math.max(0, parseFloat(e.target.value) || 0))}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 font-bold text-slate-900 dark:text-white tabular-nums"
            />
          </div>
          <div>
            <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 block mb-1">
              pH Level
            </label>
            <input
              type="number"
              min="4"
              max="11"
              step="0.1"
              value={plantAssumptions.rawWaterQuality.ph}
              onChange={e => updateQuality('ph', parseFloat(e.target.value) || 7.4)}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 font-bold text-slate-900 dark:text-white tabular-nums"
            />
          </div>
          <div>
            <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 block mb-1">
              Nitrate (mg/L)
            </label>
            <input
              type="number"
              min="0"
              step="2"
              value={plantAssumptions.rawWaterQuality.nitrateMgL}
              onChange={e => updateQuality('nitrateMgL', Math.max(0, parseFloat(e.target.value) || 0))}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 font-bold text-slate-900 dark:text-white tabular-nums"
            />
          </div>
          <div>
            <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 block mb-1">
              Fecal (CFU/100mL)
            </label>
            <input
              type="number"
              min="0"
              step="1"
              value={plantAssumptions.rawWaterQuality.fecalColiformCfu100ml}
              onChange={e =>
                updateQuality('fecalColiformCfu100ml', Math.max(0, parseInt(e.target.value, 10) || 0))
              }
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 font-bold text-slate-900 dark:text-white tabular-nums"
            />
          </div>
        </div>

        {/* Mode A vs Mode B Output Panel */}
        {plantAssumptions.treatmentMode === 'without_treatment' ? (
          <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
                  <th className="py-2.5 px-3 font-bold">Parameter</th>
                  <th className="py-2.5 px-3 font-bold text-right">Raw Groundwater</th>
                  <th className="py-2.5 px-3 font-bold">WHO / PEPA Limit</th>
                  <th className="py-2.5 px-3 font-bold">Direct Supply Status</th>
                  <th className="py-2.5 px-3 font-bold">Engineering Finding</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {analysis.qualityRows.map(row => (
                  <tr key={row.parameter} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-2.5 px-3 font-bold text-slate-900 dark:text-white">
                      {row.parameter}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono font-bold tabular-nums text-slate-800 dark:text-slate-200">
                      {row.value} {row.unit}
                    </td>
                    <td className="py-2.5 px-3 text-slate-600 dark:text-slate-400 font-mono">
                      {row.whoLimitLabel}
                    </td>
                    <td className="py-2.5 px-3 font-bold">
                      {row.severity === 'ok' && (
                        <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-300">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Compliant
                        </span>
                      )}
                      {row.severity === 'aesthetic-warning' && (
                        <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-300">
                          <AlertTriangle className="w-3.5 h-3.5" /> Warning
                        </span>
                      )}
                      {row.severity === 'unsafe' && (
                        <span className="inline-flex items-center gap-1 text-rose-700 dark:text-rose-400">
                          <ShieldAlert className="w-3.5 h-3.5" /> Unsafe
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-slate-600 dark:text-slate-300">{row.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {analysis.unitProcesses.map(unit => (
                <div
                  key={unit.id}
                  className={`p-3.5 rounded-xl border space-y-1.5 ${
                    unit.required
                      ? 'bg-teal-50/50 dark:bg-teal-950/25 border-teal-200 dark:border-teal-800/70'
                      : 'bg-slate-50/70 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800 opacity-75'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="font-extrabold text-xs text-slate-900 dark:text-white">
                      {unit.name}
                    </h4>
                    <span
                      className={`text-[10px] font-bold whitespace-nowrap ${
                        unit.required
                          ? 'text-teal-700 dark:text-teal-300'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {unit.statusLabel}
                    </span>
                  </div>
                  <div className="text-xs font-mono font-bold text-sky-700 dark:text-sky-300 tabular-nums">
                    {unit.sizingMetric}
                  </div>
                  <p className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                    {unit.chemicalOrSpec}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                    {unit.reason}
                  </p>
                </div>
              ))}
            </div>

            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-200 flex flex-wrap gap-x-5 gap-y-1">
              <strong className="text-slate-900 dark:text-white">Optimized Process Summary:</strong>
              {analysis.chemicalNotes.map((note, idx) => (
                <span key={idx} className="font-mono tabular-nums">
                  {note}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Dedicated Disinfection Check Calculator Panel */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-cyan-50 dark:bg-cyan-950/60 text-cyan-600 dark:text-cyan-400 flex items-center justify-center shrink-0">
              <Droplets className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-extrabold text-slate-900 dark:text-white text-sm sm:text-base">
                Disinfection Checks — Chlorine Dosing, CT Verification &amp; Tail-End Residual
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Verifies WHO/EPA inactivation CT value and maintains 0.2–0.5 mg/L free chlorine at distribution tail-ends
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs font-bold shrink-0">
            <span
              className={`px-2.5 py-1 rounded-lg border ${
                disinfectionResults.ctCompliant && disinfectionResults.tailEndStatus === 'compliant'
                  ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
                  : 'bg-amber-50 dark:bg-amber-950/50 border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300'
              }`}
            >
              {disinfectionResults.ctCompliant && disinfectionResults.tailEndStatus === 'compliant'
                ? 'CT & Tail Residual Verified'
                : 'Adjustment Required'}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Disinfection Inputs */}
          <div className="lg:col-span-6 grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
            <div>
              <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1">
                Chlorine Dose (mg/L)
              </label>
              <input
                type="number"
                min="0"
                max="10"
                step="0.1"
                value={disinfectionConfig.chlorineDoseMgL}
                onChange={e =>
                  updateDisinfection('chlorineDoseMgL', Math.max(0, parseFloat(e.target.value) || 0))
                }
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 font-bold text-slate-900 dark:text-white tabular-nums"
              />
            </div>

            <div>
              <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1">
                Raw Demand (mg/L)
              </label>
              <input
                type="number"
                min="0"
                max="8"
                step="0.1"
                value={disinfectionConfig.chlorineDemandMgL}
                onChange={e =>
                  updateDisinfection('chlorineDemandMgL', Math.max(0, parseFloat(e.target.value) || 0))
                }
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 font-bold text-slate-900 dark:text-white tabular-nums"
              />
            </div>

            <div>
              <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1">
                Network Decay (mg/L)
              </label>
              <input
                type="number"
                min="0"
                max="5"
                step="0.05"
                value={disinfectionConfig.networkDecayMgL}
                onChange={e =>
                  updateDisinfection('networkDecayMgL', Math.max(0, parseFloat(e.target.value) || 0))
                }
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 font-bold text-slate-900 dark:text-white tabular-nums"
              />
            </div>

            <div>
              <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1">
                Contact Time T (min)
              </label>
              <input
                type="number"
                min="5"
                max="180"
                step="5"
                value={disinfectionConfig.contactTimeMin}
                onChange={e =>
                  updateDisinfection('contactTimeMin', Math.max(1, parseFloat(e.target.value) || 30))
                }
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 font-bold text-slate-900 dark:text-white tabular-nums"
              />
            </div>

            <div>
              <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1">
                Baffling Factor (T₁₀/T)
              </label>
              <select
                value={disinfectionConfig.bafflingFactor}
                onChange={e => updateDisinfection('bafflingFactor', parseFloat(e.target.value))}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-2 font-bold text-slate-900 dark:text-white tabular-nums cursor-pointer"
              >
                <option value={0.1}>0.10 (Unbaffled)</option>
                <option value={0.3}>0.30 (Poor Baffling)</option>
                <option value={0.5}>0.50 (Standard Baffled)</option>
                <option value={0.7}>0.70 (Superior Serpentine)</option>
                <option value={1.0}>1.00 (Plug Flow Pipe)</option>
              </select>
            </div>

            <div>
              <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1">
                Temp (°C) / pH
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                <input
                  type="number"
                  min="5"
                  max="35"
                  step="1"
                  value={disinfectionConfig.waterTempC}
                  onChange={e => updateDisinfection('waterTempC', parseFloat(e.target.value) || 20)}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-2 py-2 font-bold text-slate-900 dark:text-white tabular-nums"
                  title="Water Temperature (°C)"
                />
                <input
                  type="number"
                  min="6"
                  max="9"
                  step="0.1"
                  value={disinfectionConfig.ph}
                  onChange={e => updateDisinfection('ph', parseFloat(e.target.value) || 7.6)}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-2 py-2 font-bold text-slate-900 dark:text-white tabular-nums"
                  title="Water pH"
                />
              </div>
            </div>
          </div>

          {/* Disinfection Results & Tail-End Corridor */}
          <div className="lg:col-span-6 space-y-3">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs tabular-nums">
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/70">
                <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase block">
                  CT Actual vs. Req
                </span>
                <div
                  className={`text-base font-black mt-0.5 ${
                    disinfectionResults.ctCompliant
                      ? 'text-emerald-700 dark:text-emerald-300'
                      : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {disinfectionResults.actualCtMgMinL.toFixed(1)} mg·min/L
                </div>
                <span className="text-[10px] text-slate-500 block">
                  Req ≥ {disinfectionResults.requiredCtMgMinL.toFixed(1)} ({disinfectionResults.ctCompliant ? 'PASS' : 'FAIL'})
                </span>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/70">
                <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase block">
                  Plant Exit Residual
                </span>
                <div className="text-base font-black text-sky-700 dark:text-sky-300 mt-0.5">
                  {disinfectionResults.freeResidualPlantMgL.toFixed(2)} mg/L
                </div>
                <span className="text-[10px] text-slate-500 block">
                  T₁₀ = {disinfectionResults.effectiveT10Min.toFixed(1)} min
                </span>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/70 col-span-2 sm:col-span-1">
                <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase block">
                  Daily Chlorine Feed
                </span>
                <div className="text-base font-black text-slate-900 dark:text-white mt-0.5">
                  {disinfectionResults.chlorineGasKgDay.toFixed(1)} kg/d Cl₂
                </div>
                <span className="text-[10px] text-slate-500 block">
                  or {disinfectionResults.naocl125LitersDay.toFixed(0)} L/d NaOCl · Tank {disinfectionResults.contactBasinVolumeM3.toFixed(0)} m³
                </span>
              </div>
            </div>

            {/* Tail-End Residual Visual Band (0.2 - 0.5 mg/L) */}
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-2">
              <div className="flex items-center justify-between text-xs tabular-nums">
                <span className="font-bold text-slate-800 dark:text-slate-200">
                  Distribution Tail-End Residual Chlorine Check
                </span>
                <span
                  className={`font-mono font-black ${
                    disinfectionResults.tailEndStatus === 'compliant'
                      ? 'text-emerald-700 dark:text-emerald-300'
                      : disinfectionResults.tailEndStatus === 'under-dosed'
                        ? 'text-rose-600 dark:text-rose-400'
                        : 'text-amber-700 dark:text-amber-300'
                  }`}
                >
                  {disinfectionResults.tailEndResidualMgL.toFixed(2)} mg/L ·{' '}
                  {disinfectionResults.tailEndStatus === 'compliant'
                    ? 'Within 0.2–0.5 mg/L'
                    : disinfectionResults.tailEndStatus === 'under-dosed'
                      ? 'Under-Dosed (< 0.2 mg/L)'
                      : 'Taste/Odor Risk (> 0.5 mg/L)'}
                </span>
              </div>

              <div className="relative h-3 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                {/* Target 0.2 - 0.5 mg/L green zone on 0..1.0 scale */}
                <div
                  className="absolute top-0 bottom-0 bg-emerald-500/35 border-x border-emerald-600/60"
                  style={{
                    left: `${(tailMin / tailBarMaxScale) * 100}%`,
                    width: `${((tailMax - tailMin) / tailBarMaxScale) * 100}%`
                  }}
                />
                {/* Current marker */}
                <div
                  className={`absolute top-0 bottom-0 w-1.5 rounded-full ${
                    disinfectionResults.tailEndStatus === 'compliant'
                      ? 'bg-emerald-600 dark:bg-emerald-400'
                      : disinfectionResults.tailEndStatus === 'under-dosed'
                        ? 'bg-rose-600'
                        : 'bg-amber-600'
                  }`}
                  style={{ left: `calc(${tailMarkerPct}% - 3px)` }}
                />
              </div>

              <div className="flex justify-between text-[10px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                <span>0.0 mg/L</span>
                <span className="text-emerald-700 dark:text-emerald-300 font-bold">
                  WHO Target: {tailMin.toFixed(1)}–{tailMax.toFixed(1)} mg/L
                </span>
                <span>1.0 mg/L</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Visual Treatment Process Flowchart */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
        <h3 className="font-extrabold text-slate-900 dark:text-white text-sm flex items-center space-x-2">
          <Waves className="w-4 h-4 text-sky-500" />
          <span>Hydraulic Process Stage Flow Diagram</span>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 space-y-2">
            <span className="text-[10px] font-bold text-sky-600 dark:text-sky-400 uppercase">Stage 01</span>
            <h4 className="font-bold text-xs text-slate-900 dark:text-white">Hayatabad Tube-Well / Intake</h4>
            <div className="text-xs font-mono font-black text-teal-600 dark:text-teal-400 tabular-nums">
              {plantResults.rawIntakeM3h.toFixed(1)} m³/h
            </div>
            <p className="text-[10px] text-slate-400 leading-tight">
              {plantAssumptions.rawWaterQuality.ironMgL > 0.3 ? 'Cascade aeration + grit removal' : 'Screens & raw header'}
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 space-y-2">
            <span className="text-[10px] font-bold text-sky-600 dark:text-sky-400 uppercase">Stage 02</span>
            <h4 className="font-bold text-xs text-slate-900 dark:text-white">
              {plantAssumptions.treatmentMode === 'without_treatment'
                ? 'Bypassed (Direct Supply)'
                : 'Clarifier & Softening'}
            </h4>
            <div className="text-xs font-mono font-black text-sky-600 dark:text-sky-400 tabular-nums">
              {plantResults.designCapM3h.toFixed(1)} m³/h
            </div>
            <p className="text-[10px] text-slate-400 leading-tight">
              {plantAssumptions.rawWaterQuality.hardnessMgL > 250
                ? 'Tube-settling + split softening'
                : 'Coagulant dosing & settling'}
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 space-y-2">
            <span className="text-[10px] font-bold text-sky-600 dark:text-sky-400 uppercase">Stage 03</span>
            <h4 className="font-bold text-xs text-slate-900 dark:text-white">Rapid Sand Filtration</h4>
            <div className="text-xs font-mono font-black text-sky-600 dark:text-sky-400 tabular-nums">
              {plantResults.netProdM3h.toFixed(1)} m³/h
            </div>
            <p className="text-[10px] text-slate-400 leading-tight">Media depth &amp; backwash cycle</p>
          </div>

          <div className="p-3.5 rounded-xl bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800 space-y-2">
            <span className="text-[10px] font-bold text-teal-700 dark:text-teal-300 uppercase">Stage 04</span>
            <h4 className="font-bold text-xs text-slate-900 dark:text-white">CT Contact &amp; Storage</h4>
            <div className="text-xs font-mono font-black text-teal-700 dark:text-teal-300 tabular-nums">
              {Math.round(plantResults.dailyProdM3d).toLocaleString()} m³/d
            </div>
            <p className="text-[10px] text-teal-600 dark:text-teal-400 leading-tight">
              CT {disinfectionResults.actualCtMgMinL.toFixed(1)} · Tail {disinfectionResults.tailEndResidualMgL.toFixed(2)} mg/L
            </p>
          </div>
        </div>
      </div>

      {/* Engineering Formulas Card */}
      <div className="bg-slate-950 text-slate-300 rounded-2xl p-4 sm:p-5 text-xs font-mono space-y-2 shadow-inner border border-slate-800">
        <div className="flex items-center justify-between">
          <p className="text-teal-400 font-sans font-bold text-xs uppercase tracking-wider flex items-center space-x-1">
            <HelpCircle className="w-3.5 h-3.5 mr-1" />
            <span>Treatment &amp; Disinfection Mathematical Formulations</span>
          </p>
          <span className="text-[10px] text-slate-500 font-mono">PDA / WHO / PEPA Standard</span>
        </div>
        <div className="space-y-1.5 text-slate-400 pt-1">
          <p><span className="text-white">Design Capacity (m³/h)</span> = (MDD ÷ {plantAssumptions.operatingHours}h) × [1 + {plantAssumptions.allowancePercent}%]</p>
          <p><span className="text-white">CT Verification (mg·min/L)</span> = C_out (Dose − Demand) × (Contact Time × T₁₀/T Baffling Factor)</p>
          <p><span className="text-white">Tail-End Residual (mg/L)</span> = C_out − Network Decay (Target 0.20–0.50 mg/L at Phase extreme nodes)</p>
        </div>
      </div>
    </div>
  );
};
