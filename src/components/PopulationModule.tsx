import React, { useState } from 'react';
import {
  Users,
  TrendingUp,
  Plus,
  Trash2,
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  Flame,
  Droplets,
  Calendar,
  Sliders,
  Info,
  RotateCcw,
  Globe,
  Search,
  ExternalLink,
  Loader2,
  AlertCircle
} from 'lucide-react';
import {
  PopulationAssumptions,
  PopulationForecastResults,
  PopulationMethodId,
  CityGrowthProfile,
  GeometricRateBasis,
  GroundwaterAssumptions,
  GroundwaterResults
} from '../types/engineering';
import { POPULATION_PRESETS } from '../utils/engineeringMath';
import { PopulationD3Chart } from './PopulationD3Chart';
import { GroundwaterDepletionPanel } from './GroundwaterDepletionPanel';

interface PopulationModuleProps {
  assumptions: PopulationAssumptions;
  results: PopulationForecastResults;
  groundwaterAssumptions: GroundwaterAssumptions;
  groundwaterResults: GroundwaterResults;
  onUpdateAssumptions: (next: PopulationAssumptions) => void;
  onUpdateGroundwaterAssumptions: (next: GroundwaterAssumptions) => void;
  onApplyToDemand: (forecastedPopulation: number, perCapitaLpcd: number, syncRate: boolean) => void;
  isDarkMode: boolean;
}

const METHOD_COLORS: Record<PopulationMethodId, string> = {
  arithmetic: '#f59e0b',
  geometric: '#0ea5e9',
  incremental: '#8b5cf6',
  decreasing: '#10b981',
  logistic: '#ec4899',
  exponential: '#ef4444'
};

const METHOD_ORDER: PopulationMethodId[] = [
  'arithmetic',
  'geometric',
  'incremental',
  'decreasing',
  'logistic',
  'exponential'
];

export const PopulationModule: React.FC<PopulationModuleProps> = ({
  assumptions,
  results,
  groundwaterAssumptions,
  groundwaterResults,
  onUpdateAssumptions,
  onUpdateGroundwaterAssumptions,
  onApplyToDemand,
  isDarkMode
}) => {
  const [newYear, setNewYear] = useState<string>('');
  const [newPopulation, setNewPopulation] = useState<string>('');
  const [syncRateWithDemand, setSyncRateWithDemand] = useState<boolean>(true);
  const [appliedBanner, setAppliedBanner] = useState<string | null>(null);
  const [visibleMethods, setVisibleMethods] = useState<Record<PopulationMethodId, boolean>>({
    arithmetic: true,
    geometric: true,
    incremental: true,
    decreasing: true,
    logistic: true,
    exponential: false
  });
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [searchLoading, setSearchLoading] = useState<boolean>(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [searchResult, setSearchResult] = useState<{
    text: string;
    sources: { title: string; uri: string }[];
    searchQueries: string[];
  } | null>(null);

  const runGoogleSearch = async (queryOverride?: string) => {
    const q = (queryOverride ?? searchQuery).trim();
    if (!q || searchLoading) return;
    if (queryOverride) setSearchQuery(queryOverride);
    setSearchLoading(true);
    setSearchError(null);

    try {
      const res = await fetch('/api/gemini/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: q,
          context: `Active dataset: ${assumptions.cityName}, Base Year ${results.baseYear} (${results.basePopulation.toLocaleString()}), Target Year ${results.targetYear} (${results.selectedResult.forecastedPopulation.toLocaleString()} via ${results.selectedResult.shortLabel}), q = ${results.futurePerCapitaLpcd.toFixed(1)} L/c/d`
        })
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || `Search failed with status ${res.status}`);
      }
      setSearchResult({
        text: data.text,
        sources: Array.isArray(data.sources) ? data.sources : [],
        searchQueries: Array.isArray(data.searchQueries) ? data.searchQueries : []
      });
    } catch (err) {
      setSearchError(err instanceof Error ? err.message : 'Unable to perform Google Search lookup.');
    } finally {
      setSearchLoading(false);
    }
  };

  const updateField = <K extends keyof PopulationAssumptions>(
    field: K,
    value: PopulationAssumptions[K]
  ) => {
    onUpdateAssumptions({
      ...assumptions,
      [field]: value
    });
  };

  const handleLoadPreset = (presetId: string) => {
    const found = POPULATION_PRESETS.find(p => p.id === presetId);
    if (found) {
      onUpdateAssumptions({
        ...found.assumptions,
        censusRecords: found.assumptions.censusRecords.map(r => ({ ...r }))
      });
    }
  };

  const handleUpdateRecord = (id: string, field: 'year' | 'population', val: number) => {
    const updated = assumptions.censusRecords.map(r =>
      r.id === id ? { ...r, [field]: val } : r
    );
    updateField('censusRecords', updated);
  };

  const handleAddRecord = (e: React.FormEvent) => {
    e.preventDefault();
    const yr = parseInt(newYear, 10);
    const pop = parseInt(newPopulation, 10);
    if (!Number.isFinite(yr) || !Number.isFinite(pop) || pop <= 0) return;

    const existing = assumptions.censusRecords.find(r => r.year === yr);
    if (existing) {
      handleUpdateRecord(existing.id, 'population', pop);
    } else {
      updateField('censusRecords', [
        ...assumptions.censusRecords,
        { id: `rec_${Date.now()}`, year: yr, population: pop }
      ]);
    }
    setNewYear('');
    setNewPopulation('');
  };

  const handleDeleteRecord = (id: string) => {
    if (assumptions.censusRecords.length <= 2) return;
    updateField(
      'censusRecords',
      assumptions.censusRecords.filter(r => r.id !== id)
    );
  };

  const toggleCurve = (method: PopulationMethodId) => {
    setVisibleMethods(prev => ({ ...prev, [method]: !prev[method] }));
  };

  const handleApplyClick = () => {
    const pop = results.selectedResult.forecastedPopulation;
    const lpcd = Math.round(results.futurePerCapitaLpcd * 10) / 10;
    onApplyToDemand(pop, lpcd, syncRateWithDemand);
    setAppliedBanner(
      `Applied ${pop.toLocaleString()} capita (${results.selectedResult.shortLabel}, ${results.targetYear}) to Residential Demand.`
    );
    setTimeout(() => setAppliedBanner(null), 4500);
  };

  const selected = results.selectedResult;
  const growthMultiple =
    results.basePopulation > 0 ? selected.forecastedPopulation / results.basePopulation : 1;

  return (
    <div className="space-y-5">
      {/* Module Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-sky-950 to-slate-900 rounded-2xl p-4 sm:p-5 text-white shadow-xl border border-sky-900/40 relative overflow-hidden">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs text-sky-300 font-medium">
              <span>Module 01</span>
              <span aria-hidden="true">·</span>
              <span>Design Period {results.horizonYears} Years ({results.baseYear}–{results.targetYear})</span>
              <span aria-hidden="true">·</span>
              <span>{results.isUnevenIntervals ? 'Uneven Census (Annual Basis)' : `${results.periodUnit === 'decades' ? 'Decade' : 'Annual'} Basis`}</span>
            </div>
            <h2 className="font-extrabold text-lg sm:text-xl tracking-tight text-white flex items-center gap-2.5">
              <Users className="w-5 h-5 text-sky-400 flex-shrink-0" />
              <span>Population Forecasting & Design Flow Projection</span>
            </h2>
            <p className="text-xs text-slate-300 max-w-2xl">
              Compare Arithmetic, Geometric, Incremental, Decreasing Rate, Logistic S-Curve, and Continuous Exponential projections to derive future municipal demand (Q = P × q) and coincident fire demand.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              onClick={handleApplyClick}
              className="px-4 py-2.5 bg-sky-500 hover:bg-sky-400 text-white rounded-xl text-xs font-bold transition shadow-md shadow-sky-500/25 cursor-pointer flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              <span>Apply {selected.forecastedPopulation.toLocaleString()} to Demand</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => handleLoadPreset('hayatabad_overall_survey')}
              className="px-3 py-2.5 bg-white/10 hover:bg-white/20 text-slate-200 rounded-xl text-xs font-medium transition cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0"
              title="Reset to Hayatabad Peshawar Overall Survey (Phases 1–7)"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          </div>
        </div>

        {/* Preset Quick Selector Strip */}
        <div className="mt-4 pt-3.5 border-t border-white/10 flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-semibold text-slate-400 mr-1">
            Benchmark Datasets:
          </span>
          {POPULATION_PRESETS.map(preset => {
            const active = assumptions.presetId === preset.id;
            return (
              <button
                key={preset.id}
                onClick={() => handleLoadPreset(preset.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-sky-500/30 text-white border border-sky-400/50'
                    : 'bg-white/5 hover:bg-white/15 text-slate-300 border border-white/10'
                }`}
                title={`${preset.subtitle} (${preset.source})`}
              >
                {preset.name}
              </button>
            );
          })}
        </div>
      </div>

      {appliedBanner && (
        <div className="bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 rounded-xl px-4 py-3 text-xs font-semibold text-emerald-800 dark:text-emerald-300 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
            <span>{appliedBanner}</span>
          </div>
        </div>
      )}

      {/* 4-Column KPI Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-1">
            <span className="font-semibold">{selected.shortLabel} ({results.targetYear})</span>
            <span className="font-mono tabular-nums text-sky-600 dark:text-sky-400 font-bold">
              {growthMultiple.toFixed(2)}× base
            </span>
          </div>
          <div className="text-2xl font-black font-mono tabular-nums text-slate-900 dark:text-white tracking-tight">
            {selected.forecastedPopulation.toLocaleString()}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 font-mono tabular-nums">
            {results.intermediateYear}: {selected.intermediatePopulation.toLocaleString()} capita
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-1">
            <span className="font-semibold">Average Design Flow</span>
            <Droplets className="w-3.5 h-3.5 text-teal-500" />
          </div>
          <div className="text-2xl font-black font-mono tabular-nums text-teal-700 dark:text-teal-300 tracking-tight">
            {selected.avgDemandMld.toFixed(2)} MLD
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 font-mono tabular-nums">
            {Math.round(selected.avgDemandM3d).toLocaleString()} m³/d at {results.futurePerCapitaLpcd.toFixed(1)} L/c/d
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-1">
            <span className="font-semibold">Peak Daily & Hourly</span>
            <TrendingUp className="w-3.5 h-3.5 text-sky-500" />
          </div>
          <div className="text-2xl font-black font-mono tabular-nums text-sky-700 dark:text-sky-300 tracking-tight">
            {Math.round(selected.maxDailyM3d).toLocaleString()} m³/d
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 font-mono tabular-nums">
            1.8× Daily · 2.7× Hourly: {Math.round(selected.maxHourlyM3d).toLocaleString()} m³/d
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-1">
            <span className="font-semibold">Fire + Max Daily Flow</span>
            <Flame className="w-3.5 h-3.5 text-amber-500" />
          </div>
          <div className="text-2xl font-black font-mono tabular-nums text-amber-700 dark:text-amber-300 tracking-tight">
            {selected.firePlusMaxDailyM3s.toFixed(4)} m³/s
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 font-mono tabular-nums">
            Fire: {selected.fireDemandM3Min.toFixed(2)} m³/min ({assumptions.fireDurationHours}h/d)
          </div>
        </div>
      </div>

      {/* Main 2-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Column: Census Records & Forecasting Parameters */}
        <div className="lg:col-span-5 space-y-5">
          {/* Census Records Editor */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <h3 className="font-extrabold text-slate-900 dark:text-white text-sm">
                  Historical Census Records
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {assumptions.cityName} · {results.rows.length} census points ({results.firstYear}–{results.baseYear})
                </p>
              </div>
              <label className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={assumptions.normalizeUnevenYears || results.isUnevenIntervals}
                  disabled={results.isUnevenIntervals}
                  onChange={e => updateField('normalizeUnevenYears', e.target.checked)}
                  className="rounded border-slate-300 text-sky-600 focus:ring-sky-500"
                />
                <span>Per-year basis</span>
              </label>
            </div>

            {results.isUnevenIntervals && (
              <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 text-[11px] text-amber-800 dark:text-amber-300 flex items-start gap-2">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
                <span>
                  Uneven survey intervals detected (avg {results.avgIntervalYears.toFixed(1)} yrs). Increases and growth rates are automatically normalized to a per-year basis for Hayatabad PBS/PDA records.
                </span>
              </div>
            )}

            <div className="overflow-x-auto max-h-[250px] overflow-y-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="text-slate-500 dark:text-slate-400 border-b border-slate-100 dark:border-slate-800 text-left">
                    <th className="py-1.5 px-2 font-semibold">Census Year</th>
                    <th className="py-1.5 px-2 font-semibold">Population</th>
                    <th className="py-1.5 px-1 text-right font-semibold">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                  {assumptions.censusRecords
                    .slice()
                    .sort((a, b) => a.year - b.year)
                    .map(rec => (
                      <tr key={rec.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                        <td className="py-1.5 px-2">
                          <input
                            type="number"
                            value={rec.year}
                            onChange={e =>
                              handleUpdateRecord(rec.id, 'year', parseInt(e.target.value, 10) || 1900)
                            }
                            className="w-24 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1 text-xs font-mono font-bold tabular-nums text-slate-900 dark:text-white"
                          />
                        </td>
                        <td className="py-1.5 px-2">
                          <input
                            type="number"
                            min="1"
                            value={rec.population}
                            onChange={e =>
                              handleUpdateRecord(
                                rec.id,
                                'population',
                                parseInt(e.target.value, 10) || 0
                              )
                            }
                            className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1 text-xs font-mono font-bold tabular-nums text-slate-900 dark:text-white"
                          />
                        </td>
                        <td className="py-1.5 px-1 text-right">
                          <button
                            type="button"
                            onClick={() => handleDeleteRecord(rec.id)}
                            disabled={assumptions.censusRecords.length <= 2}
                            className="p-1.5 text-slate-400 hover:text-rose-500 disabled:opacity-30 transition cursor-pointer"
                            title="Remove census record"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>

            {/* Add Census Row Form */}
            <form onSubmit={handleAddRecord} className="flex items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <input
                type="number"
                placeholder="Year (e.g. 2030)"
                value={newYear}
                onChange={e => setNewYear(e.target.value)}
                className="w-28 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-1.5 text-xs font-mono tabular-nums text-slate-900 dark:text-white"
              />
              <input
                type="number"
                placeholder="Population"
                value={newPopulation}
                onChange={e => setNewPopulation(e.target.value)}
                className="flex-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-1.5 text-xs font-mono tabular-nums text-slate-900 dark:text-white"
              />
              <button
                type="submit"
                className="px-3 py-1.5 bg-sky-600 hover:bg-sky-500 text-white rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add</span>
              </button>
            </form>
          </div>

          {/* Forecast Horizon, Method Tuning & Water Demand Coupling */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
              <Sliders className="w-4 h-4 text-sky-500" />
              <h3 className="font-extrabold text-slate-900 dark:text-white text-sm">
                Design Horizon & Demand Parameters
              </h3>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1">
                  Target Design Year
                </label>
                <div className="relative">
                  <input
                    type="number"
                    min={results.baseYear + 1}
                    max={2150}
                    value={assumptions.targetYear}
                    onChange={e => updateField('targetYear', parseInt(e.target.value, 10) || results.baseYear + 30)}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-mono font-bold tabular-nums text-slate-900 dark:text-white"
                  />
                  <Calendar className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-2.5 pointer-events-none" />
                </div>
              </div>
              <div>
                <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1">
                  Mid-Horizon Check Year
                </label>
                <input
                  type="number"
                  min={results.baseYear + 1}
                  max={assumptions.targetYear}
                  value={assumptions.intermediateYear}
                  onChange={e => updateField('intermediateYear', parseInt(e.target.value, 10) || results.baseYear + 15)}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-mono font-bold tabular-nums text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1">
                  City Growth Profile
                </label>
                <select
                  value={assumptions.cityProfile}
                  onChange={e => updateField('cityProfile', e.target.value as CityGrowthProfile)}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-2 text-xs font-semibold text-slate-900 dark:text-white"
                >
                  <option value="young_fast">Young / Fast-Growing</option>
                  <option value="medium">Medium City (Balanced)</option>
                  <option value="old_stable">Old / Well-Settled</option>
                  <option value="metro_saturated">Large Metro (Density Limit)</option>
                </select>
              </div>
              <div>
                <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1">
                  Geometric Rate Basis
                </label>
                <select
                  value={assumptions.geometricBasis}
                  onChange={e => updateField('geometricBasis', e.target.value as GeometricRateBasis)}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-2 text-xs font-semibold text-slate-900 dark:text-white"
                >
                  <option value="cagr">Compound CAGR (Span)</option>
                  <option value="geomean">Geometric Mean of Rates</option>
                  <option value="arithmean">Arithmetic Mean of Rates</option>
                  <option value="manual">Manual Annual Rate (%)</option>
                </select>
              </div>
            </div>

            {assumptions.geometricBasis === 'manual' && (
              <div>
                <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1">
                  Manual Annual Growth Rate R (% / year) — e.g. PBS 2.55% or Urban 3.67%
                </label>
                <input
                  type="number"
                  step="0.05"
                  min="0"
                  max="20"
                  value={assumptions.manualAnnualRatePercent}
                  onChange={e => updateField('manualAnnualRatePercent', parseFloat(e.target.value) || 0)}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-mono font-bold tabular-nums text-slate-900 dark:text-white"
                />
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1">
                  Logistic Saturation Pₛ
                </label>
                <input
                  type="number"
                  min={results.basePopulation + 1000}
                  step={5000}
                  value={assumptions.saturationPopulation}
                  onChange={e => updateField('saturationPopulation', parseInt(e.target.value, 10) || results.basePopulation * 2)}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-mono font-bold tabular-nums text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1">
                  Exponential K_g (/yr)
                </label>
                <input
                  type="number"
                  step="0.002"
                  min="0.001"
                  max="0.2"
                  value={assumptions.exponentialKg}
                  onChange={e => updateField('exponentialKg', parseFloat(e.target.value) || 0.036)}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-mono font-bold tabular-nums text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1">
                    Per Capita Demand q₀ (L/c/d)
                  </label>
                  <input
                    type="number"
                    min="20"
                    max="1000"
                    value={assumptions.perCapitaDemandLpcd}
                    onChange={e => updateField('perCapitaDemandLpcd', parseFloat(e.target.value) || 200)}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-mono font-bold tabular-nums text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1">
                    Fire Flow Duration (hrs/day)
                  </label>
                  <input
                    type="number"
                    min="4"
                    max="10"
                    step="1"
                    value={assumptions.fireDurationHours}
                    onChange={e => updateField('fireDurationHours', parseFloat(e.target.value) || 10)}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-mono font-bold tabular-nums text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 text-xs">
                <label className="flex items-center gap-2 text-slate-700 dark:text-slate-300 font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    checked={assumptions.applyWcGrowth}
                    onChange={e => updateField('applyWcGrowth', e.target.checked)}
                    className="rounded border-slate-300 text-sky-600 focus:ring-sky-500"
                  />
                  <span>Escalate W.C. ({assumptions.wcGrowthRatioPercent}% of pop rate)</span>
                </label>
                <span className="font-mono font-bold tabular-nums text-sky-600 dark:text-sky-400">
                  q_f = {results.futurePerCapitaLpcd.toFixed(1)} L/c/d
                </span>
              </div>

              <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400 cursor-pointer">
                <input
                  type="checkbox"
                  checked={syncRateWithDemand}
                  onChange={e => setSyncRateWithDemand(e.target.checked)}
                  className="rounded border-slate-300 text-sky-600 focus:ring-sky-500"
                />
                <span>Also update Residential rate to {results.futurePerCapitaLpcd.toFixed(1)} L/c/d when applying</span>
              </label>
            </div>
          </div>
        </div>

        {/* Right Column: Trajectory Chart & All-Method Matrix */}
        <div className="lg:col-span-7 space-y-5">
          {/* Multi-Method Trajectory Chart */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="font-extrabold text-slate-900 dark:text-white text-sm">
                  Multi-Method Population Trajectory ({results.firstYear}–{results.targetYear})
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Solid line marks active design method ({selected.shortLabel}). Toggle curves to compare bounds.
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {METHOD_ORDER.map(mId => {
                  const active = visibleMethods[mId];
                  return (
                    <button
                      key={mId}
                      onClick={() => toggleCurve(mId)}
                      className={`px-2 py-1 rounded-lg text-[11px] font-semibold transition cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0 border ${
                        active
                          ? 'bg-slate-50 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200'
                          : 'bg-transparent border-slate-200/60 dark:border-slate-800 text-slate-400 opacity-60'
                      }`}
                    >
                      <span
                        className="w-2 h-2 rounded-full flex-shrink-0"
                        style={{ backgroundColor: METHOD_COLORS[mId] }}
                      />
                      <span>{results.methods[mId].shortLabel}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <PopulationD3Chart
              results={results}
              selectedMethod={assumptions.selectedMethod}
              visibleMethods={visibleMethods}
              methodColors={METHOD_COLORS}
              methodOrder={METHOD_ORDER}
              isDarkMode={isDarkMode}
            />

            {/* Recommendation Callout */}
            <div className="p-3 rounded-xl bg-sky-50/70 dark:bg-sky-950/30 border border-sky-200/70 dark:border-sky-900/50 text-xs flex items-start justify-between gap-3">
              <div className="flex items-start gap-2 text-sky-900 dark:text-sky-200">
                <Info className="w-4 h-4 text-sky-600 dark:text-sky-400 flex-shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold">Recommended for {assumptions.cityProfile.replace('_', ' ')}: {results.methods[results.recommendedMethod].shortLabel}</span>
                  <p className="text-[11px] text-sky-800/80 dark:text-sky-300/80 mt-0.5">
                    {results.recommendationReason}
                  </p>
                </div>
              </div>
              {assumptions.selectedMethod !== results.recommendedMethod && (
                <button
                  onClick={() => updateField('selectedMethod', results.recommendedMethod)}
                  className="px-2.5 py-1 bg-sky-600 hover:bg-sky-500 text-white rounded-lg text-[11px] font-bold cursor-pointer whitespace-nowrap shrink-0"
                >
                  Use Recommended
                </button>
              )}
            </div>
          </div>

          {/* 6-Method Comparison Table (Click row to select active design method) */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2.5">
              <div>
                <h3 className="font-extrabold text-slate-900 dark:text-white text-sm">
                  Forecast Method Comparison ({results.targetYear})
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Select a method row to set the active design population and demand basis
                </p>
              </div>
              <span className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                q = {results.futurePerCapitaLpcd.toFixed(1)} L/c/d
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
                    <th className="py-2 px-2.5 font-bold">Method</th>
                    <th className="py-2 px-2.5 font-bold text-right">{results.intermediateYear} Pop</th>
                    <th className="py-2 px-2.5 font-bold text-right">{results.targetYear} Pop</th>
                    <th className="py-2 px-2.5 font-bold text-right">Q_avg (MLD)</th>
                    <th className="py-2 px-2.5 font-bold text-right">Max Daily (m³/d)</th>
                    <th className="py-2 px-2.5 font-bold text-right">Fire+Max (m³/s)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {METHOD_ORDER.map(mId => {
                    const m = results.methods[mId];
                    const isSelected = assumptions.selectedMethod === mId;
                    const isRecommended = results.recommendedMethod === mId;
                    return (
                      <tr
                        key={mId}
                        onClick={() => updateField('selectedMethod', mId)}
                        className={`cursor-pointer transition ${
                          isSelected
                            ? 'bg-sky-50 dark:bg-sky-950/50'
                            : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                        }`}
                      >
                        <td className="py-2.5 px-2.5">
                          <div className="flex items-center gap-2">
                            <span
                              className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                              style={{ backgroundColor: METHOD_COLORS[mId] }}
                            />
                            <div className="min-w-0">
                              <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                                <span>{m.shortLabel}</span>
                                {isSelected && (
                                  <span className="text-[10px] text-sky-600 dark:text-sky-400 font-semibold">
                                    · Active
                                  </span>
                                )}
                                {isRecommended && (
                                  <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold">
                                    · Suggested
                                  </span>
                                )}
                              </div>
                              <div className="text-[10px] text-slate-400 font-mono truncate max-w-[190px]">
                                {m.formula}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-2.5 px-2.5 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300">
                          {m.intermediatePopulation.toLocaleString()}
                        </td>
                        <td className="py-2.5 px-2.5 text-right font-mono tabular-nums font-extrabold text-slate-900 dark:text-white">
                          {m.forecastedPopulation.toLocaleString()}
                        </td>
                        <td className="py-2.5 px-2.5 text-right font-mono tabular-nums font-bold text-teal-700 dark:text-teal-300">
                          {m.avgDemandMld.toFixed(2)}
                        </td>
                        <td className="py-2.5 px-2.5 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                          {Math.round(m.maxDailyM3d).toLocaleString()}
                        </td>
                        <td className="py-2.5 px-2.5 text-right font-mono tabular-nums font-semibold text-amber-700 dark:text-amber-300">
                          {m.firePlusMaxDailyM3s.toFixed(4)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* Step-by-Step Census Analysis Ledger */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
          <div>
            <h3 className="font-extrabold text-slate-900 dark:text-white text-sm">
              Step-by-Step Census Calculation Ledger
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Interval increases (x), incremental changes (y), and compound annual growth rates derived from census records
            </p>
          </div>
          <span className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
            Basis: {results.periodUnit === 'decades' ? 'Per Decade (10 yrs)' : 'Per Year (Normalized)'}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
                <th className="py-2 px-3 font-bold">Year</th>
                <th className="py-2 px-3 font-bold text-right">Population</th>
                <th className="py-2 px-3 font-bold text-right">Interval Δt (yr)</th>
                <th className="py-2 px-3 font-bold text-right">
                  Increase x ({results.periodUnit === 'decades' ? '/dec' : '/yr'})
                </th>
                <th className="py-2 px-3 font-bold text-right">
                  Incr. of Increase y
                </th>
                <th className="py-2 px-3 font-bold text-right">Period Growth (%)</th>
                <th className="py-2 px-3 font-bold text-right">Annual Rate (%/yr)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {results.rows.map(row => (
                <tr key={row.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="py-2 px-3 font-mono font-bold tabular-nums text-slate-900 dark:text-white">
                    {row.year}
                  </td>
                  <td className="py-2 px-3 text-right font-mono tabular-nums font-semibold text-slate-800 dark:text-slate-200">
                    {row.population.toLocaleString()}
                  </td>
                  <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    {row.deltaYears !== null ? row.deltaYears : '—'}
                  </td>
                  <td className="py-2 px-3 text-right font-mono tabular-nums text-amber-700 dark:text-amber-300 font-semibold">
                    {row.increasePerPeriod !== null
                      ? Math.round(row.increasePerPeriod).toLocaleString()
                      : '—'}
                  </td>
                  <td className="py-2 px-3 text-right font-mono tabular-nums text-purple-700 dark:text-purple-300 font-semibold">
                    {row.incrementalIncrease !== null
                      ? `${row.incrementalIncrease >= 0 ? '+' : ''}${Math.round(row.incrementalIncrease).toLocaleString()}`
                      : '—'}
                  </td>
                  <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                    {row.growthRateDecimal !== null
                      ? `${(row.growthRateDecimal * 100).toFixed(1)}%`
                      : '—'}
                  </td>
                  <td className="py-2 px-3 text-right font-mono tabular-nums text-sky-700 dark:text-sky-300 font-semibold">
                    {row.annualGrowthRateDecimal !== null
                      ? `${(row.annualGrowthRateDecimal * 100).toFixed(2)}%`
                      : '—'}
                  </td>
                </tr>
              ))}
              {/* Summary Averages Row */}
              <tr className="bg-slate-50 dark:bg-slate-800/70 font-bold border-t-2 border-slate-200 dark:border-slate-700">
                <td className="py-2.5 px-3 text-slate-900 dark:text-white">Summary Averages</td>
                <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-500">
                  P₀ = {results.basePopulation.toLocaleString()}
                </td>
                <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-500">
                  n = {results.horizonPeriods.toFixed(results.periodUnit === 'years' ? 0 : 1)}
                </td>
                <td className="py-2.5 px-3 text-right font-mono tabular-nums text-amber-700 dark:text-amber-300">
                  x̄ = {Math.round(results.avgIncreaseX).toLocaleString()}
                </td>
                <td className="py-2.5 px-3 text-right font-mono tabular-nums text-purple-700 dark:text-purple-300">
                  ȳ = {Math.round(results.avgIncrementalY).toLocaleString()}
                </td>
                <td className="py-2.5 px-3 text-right font-mono tabular-nums text-sky-700 dark:text-sky-300">
                  r = {(results.effectiveGeometricPeriodRate * 100).toFixed(2)}%
                </td>
                <td className="py-2.5 px-3 text-right font-mono tabular-nums text-emerald-700 dark:text-emerald-300">
                  {results.effectiveAnnualRatePercent.toFixed(2)}%/yr
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Worked Formula Breakdown & Engineering Guidance */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-slate-950 text-slate-300 rounded-2xl p-4 sm:p-5 text-xs font-mono space-y-2.5 border border-slate-800">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <span className="text-sky-400 font-sans font-bold text-xs uppercase tracking-wider">
              Active Method Worked Substitution ({selected.label})
            </span>
            <span className="text-[11px] text-slate-500">Hydraulic Design Standard</span>
          </div>
          <p className="text-slate-400">
            <span className="text-white font-bold">Equation:</span> {selected.formula}
          </p>
          <p className="text-slate-400">
            <span className="text-white font-bold">Substituted:</span> {selected.substitutedFormula}
          </p>
          <p className="text-sky-300 font-bold">
            P({results.targetYear}) = {selected.forecastedPopulation.toLocaleString()} capita
          </p>
          <div className="pt-2 border-t border-slate-800/80 space-y-1 text-[11px] text-slate-400">
            <p>
              <span className="text-white">Average Demand (Q_avg)</span> = P × q = {selected.forecastedPopulation.toLocaleString()} × {results.futurePerCapitaLpcd.toFixed(1)} L/c/d = <span className="text-teal-300 font-bold">{selected.avgDemandMld.toFixed(2)} MLD</span> ({selected.avgDemandM3s.toFixed(4)} m³/s)
            </p>
            <p>
              <span className="text-white">Peak Factors</span>: Monthly (1.4×) = {Math.round(selected.maxMonthlyM3d).toLocaleString()} m³/d · Daily (1.8×) = {Math.round(selected.maxDailyM3d).toLocaleString()} m³/d · Hourly (2.7×) = {Math.round(selected.maxHourlyM3d).toLocaleString()} m³/d
            </p>
            <p>
              <span className="text-white">Fire Demand (Kuichling)</span>: 3.86√P_k·(1 − 0.01√P_k) = {selected.fireDemandM3Min.toFixed(2)} m³/min → {selected.fireDemandM3s.toFixed(4)} m³/s over {assumptions.fireDurationHours} h/d
            </p>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xs space-y-2.5 text-xs">
          <h4 className="font-extrabold text-slate-900 dark:text-white text-sm">
            Hayatabad, Peshawar Survey &amp; Design Notes
          </h4>
          <ul className="space-y-2 text-slate-600 dark:text-slate-400 leading-relaxed">
            <li>
              <strong className="text-slate-800 dark:text-slate-200">Phases 1–4 vs. Phases 5–7:</strong> Older UC-55 sectors (Phases 1–4) show near-linear infill suited to Arithmetic/Incremental curves, whereas UC-56 (Phases 5–7) exhibits rapid vertical and plot build-out.
            </li>
            <li>
              <strong className="text-slate-800 dark:text-slate-200">Long-horizon check (2050):</strong> Pure Geometric compounding can over-predict once Hayatabad&apos;s ~22,500+ residential plots reach capacity; cross-check with Incremental Increase or Logistic S-Curve.
            </li>
            <li>
              <strong className="text-slate-800 dark:text-slate-200">Logistic S-curve:</strong> {results.logisticParams.note}. Reflects PDA boundary constraints across ~3,300 acres of planned township land.
            </li>
          </ul>
        </div>
      </div>

      {/* Groundwater Depletion & Aquifer Sustainability Tracker (Synced to Forecast Years) */}
      <GroundwaterDepletionPanel
        assumptions={groundwaterAssumptions}
        results={groundwaterResults}
        onUpdateAssumptions={onUpdateGroundwaterAssumptions}
        baseYear={results.baseYear}
        targetYear={results.targetYear}
        isDarkMode={isDarkMode}
      />

      {/* Live Google Search Grounding Panel */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 flex items-center justify-center flex-shrink-0">
              <Globe className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-extrabold text-slate-900 dark:text-white text-sm">
                Hayatabad Survey &amp; PDA Standard Lookup (Google Search Grounding)
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Verify Hayatabad UC-55/UC-56 census figures, PDA tube wells, and municipal water demand benchmarks
              </p>
            </div>
          </div>
          <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
            gemini-4-hydrogen · googleSearch
          </span>
        </div>

        <form
          onSubmit={e => {
            e.preventDefault();
            runGoogleSearch();
          }}
          className="flex flex-col sm:flex-row gap-2"
        >
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search e.g. Hayatabad Peshawar UC 55 UC 56 population or PDA tube wells capacity..."
              className="w-full pl-9 pr-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-sky-500"
            />
          </div>
          <button
            type="submit"
            disabled={!searchQuery.trim() || searchLoading}
            className="px-4 py-2 bg-sky-600 hover:bg-sky-500 disabled:opacity-40 text-white rounded-xl text-xs font-bold transition cursor-pointer flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
          >
            {searchLoading ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Searching...</span>
              </>
            ) : (
              <>
                <Globe className="w-3.5 h-3.5" />
                <span>Search Web</span>
              </>
            )}
          </button>
        </form>

        <div className="flex flex-wrap gap-1.5">
          {[
            'Hayatabad Peshawar UC 55 UC 56 population census growth',
            'Hayatabad Peshawar PDA tube wells water supply capacity LPCD',
            'Hayatabad Industrial Estate Peshawar water demand acres units',
            'Hayatabad Peshawar groundwater depth pumping head distribution pipes'
          ].map((presetQ, idx) => (
            <button
              key={idx}
              type="button"
              disabled={searchLoading}
              onClick={() => runGoogleSearch(presetQ)}
              className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-[11px] font-medium text-slate-700 dark:text-slate-300 transition cursor-pointer disabled:opacity-40"
            >
              {presetQ}
            </button>
          ))}
        </div>

        {searchError && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-800 dark:text-rose-300 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 flex-shrink-0 mt-0.5" />
            <span>{searchError}</span>
          </div>
        )}

        {searchResult && (
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3">
            <div className="text-xs text-slate-800 dark:text-slate-100 leading-relaxed whitespace-pre-wrap">
              {searchResult.text}
            </div>

            {searchResult.sources.length > 0 && (
              <div className="pt-2.5 border-t border-slate-200 dark:border-slate-700 space-y-1.5">
                <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block">
                  Cited Web Sources
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {searchResult.sources.slice(0, 6).map((src, idx) => (
                    <a
                      key={idx}
                      href={src.uri}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[11px] text-sky-700 dark:text-sky-300 hover:border-sky-400 transition flex items-center gap-1.5 truncate"
                    >
                      <ExternalLink className="w-3 h-3 flex-shrink-0" />
                      <span className="truncate">{src.title}</span>
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
