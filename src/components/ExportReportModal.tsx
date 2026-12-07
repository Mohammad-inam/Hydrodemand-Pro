import React, { useState } from 'react';
import {
  FileText,
  Printer,
  Copy,
  Check,
  X,
  Droplets,
  Building,
  UserCheck
} from 'lucide-react';
import {
  DemandCategory,
  DisinfectionResults,
  ExistingConditionResults,
  GroundwaterResults,
  HospitalShiftResults,
  PlantResults,
  PumpResults,
  PipeResults,
  PopulationForecastResults,
  ProjectState,
  ServiceStationResults,
  TariffResults
} from '../types/engineering';

interface ExportReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  project: ProjectState;
  categories: DemandCategory[];
  totalDailyLiters: number;
  totalDailyM3: number;
  totalDailyMGD: number;
  lossLiters: number;
  lossPercentage: number;
  existingResults: ExistingConditionResults;
  hospitalResults: HospitalShiftResults;
  serviceStationResults: ServiceStationResults;
  plantResults: PlantResults;
  disinfectionResults: DisinfectionResults;
  tariffResults: TariffResults;
  groundwaterResults: GroundwaterResults;
  pumpResults: PumpResults;
  pipeResults: PipeResults;
  populationResults: PopulationForecastResults;
  activePresetName: string;
}

export const ExportReportModal: React.FC<ExportReportModalProps> = ({
  isOpen,
  onClose,
  project,
  categories,
  totalDailyLiters,
  totalDailyM3,
  totalDailyMGD,
  lossLiters,
  lossPercentage,
  existingResults,
  hospitalResults,
  serviceStationResults,
  plantResults,
  disinfectionResults,
  tariffResults,
  groundwaterResults,
  pumpResults,
  pipeResults,
  populationResults,
  activePresetName
}) => {
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const handlePrint = () => {
    window.print();
  };

  const handleCopy = () => {
    const text = `HYDRODEMAND PRO - HAYATABAD, PESHAWAR WATER DISTRIBUTION SURVEY REPORT
============================================================
Prepared by: M. Inam & Group
Project: ${project.name}
Selected Zone / Sector: ${project.activeSectorPlaceName || 'Overall Hayatabad Township (Phases 1–7 + HIE)'} (${project.activeSectorScope || 'township'})
Active Standard: ${activePresetName}
Assessment Date: ${new Date().toLocaleDateString()} ${new Date().toLocaleTimeString()}

EXISTING CONDITION BASELINE (${project.existingSupplyAssumptions.distributionZoneCode})
------------------------------------------------------------
- Active / Standby Tube-Wells: ${project.existingSupplyAssumptions.activeTubewells} active / ${project.existingSupplyAssumptions.standbyTubewells} standby @ ${project.existingSupplyAssumptions.avgTubewellYieldM3h} m³/h (${project.existingSupplyAssumptions.currentSupplyHours} h/d)
- Current Supply Output: ${existingResults.currentSupplyM3d.toFixed(1)} m³/d (${existingResults.supplyCoveragePercent.toFixed(1)}% of demand)
- Net Water Balance: ${existingResults.deficitM3d >= 0 ? `${existingResults.deficitM3d.toFixed(1)} m³/d DEFICIT (${existingResults.deficitPercent.toFixed(1)}%)` : `${Math.abs(existingResults.deficitM3d).toFixed(1)} m³/d SURPLUS`}
- OHR Storage: ${project.existingSupplyAssumptions.ohrCapacityM3.toLocaleString()} m³ (${project.existingSupplyAssumptions.ohrCount} tanks) · Residual Pressure ${project.existingSupplyAssumptions.residualPressureBar.toFixed(2)} bar

0. POPULATION FORECAST (${project.populationAssumptions.cityName})
------------------------------------------------------------
- Base Census (${populationResults.baseYear}): ${populationResults.basePopulation.toLocaleString()} capita
- Selected Method: ${populationResults.selectedResult.label}
- Target Forecast (${populationResults.targetYear}): ${populationResults.selectedResult.forecastedPopulation.toLocaleString()} capita
- Forecasted Avg Demand (${populationResults.futurePerCapitaLpcd.toFixed(1)} L/c/d): ${populationResults.selectedResult.avgDemandMld.toFixed(2)} MLD
- Coincident Fire + Max Daily Flow: ${populationResults.selectedResult.firePlusMaxDailyM3s.toFixed(4)} m³/s

1. TOTAL DAILY WATER CONSUMPTION & HOSPITAL / STATION SPLITS
------------------------------------------------------------
- Base Daily Demand: ${(totalDailyLiters - lossLiters).toLocaleString()} L/d
- Non-Revenue Water System Loss (${lossPercentage}%): ${Math.round(lossLiters).toLocaleString()} L/d
- TOTAL DAILY DEMAND: ${Math.round(totalDailyLiters).toLocaleString()} Liters/day
- Volumetric Equivalent: ${totalDailyM3.toFixed(2)} m³/day (${totalDailyMGD.toFixed(3)} MGD)
- Hospital Day Shift (9 AM–5 PM): ${hospitalResults.dayShiftM3.toFixed(1)} m³/d (${hospitalResults.dayPeakHourlyM3h.toFixed(1)} m³/h peak)
- Hospital After-Hours (5 PM–9 AM): ${hospitalResults.nightShiftM3.toFixed(1)} m³/d (${hospitalResults.nightHourlyM3h.toFixed(1)} m³/h) · Reserve Tank ${hospitalResults.recommendedRetentionTankM3.toFixed(0)} m³
- Service Stations (${project.serviceStationAssumptions.stationCount} bays): Gross ${serviceStationResults.grossWashM3Day.toFixed(1)} m³/d · ${project.serviceStationAssumptions.reclamationPercent}% Reclaimed · Net Fresh ${serviceStationResults.netFreshWaterM3Day.toFixed(1)} m³/d (${project.serviceStationAssumptions.includeInMunicipalDemand ? 'Included in Municipal Totals' : 'Stand-Alone'}) · Booster ${serviceStationResults.boosterMotorKw.toFixed(1)} kW / DN ${serviceStationResults.recommendedFeedPipeMm} mm

2. WATER TREATMENT PLANT (WTP) & DISINFECTION CHECK
------------------------------------------------------------
- Active Treatment Mode: ${project.plantAssumptions.treatmentMode === 'without_treatment' ? 'Without Treatment (Direct Supply Evaluation)' : 'Optimized Treatment Design'}
- Operating Hours: ${project.plantAssumptions.operatingHours} hours/day
- Required Net Production: ${plantResults.netProdM3h.toFixed(1)} m³/h
- Design Treatment Capacity (+${project.plantAssumptions.allowancePercent}%): ${plantResults.designCapM3h.toFixed(1)} m³/h
- Raw-Water Intake (Recovery ${project.plantAssumptions.recoveryPercent}%): ${plantResults.rawIntakeM3h.toFixed(1)} m³/h
- Disinfection Check: Dose ${project.disinfectionConfig.chlorineDoseMgL} mg/L · Actual CT ${disinfectionResults.actualCtMgMinL.toFixed(1)} vs Req ${disinfectionResults.requiredCtMgMinL.toFixed(1)} mg·min/L (${disinfectionResults.ctCompliant ? 'PASS' : 'FAIL'}) · Tail-End Residual ${disinfectionResults.tailEndResidualMgL.toFixed(2)} mg/L

3. PUMP DUTY & HYDRAULIC POWER SIZING
------------------------------------------------------------
- Daily Pumping Hours: ${project.pumpAssumptions.pumpHours} hours/day
- Design Flow: ${pumpResults.designFlowM3h.toFixed(1)} m³/h (${pumpResults.flowLs.toFixed(2)} L/s)
- Total Dynamic Head (TDH): ${pumpResults.tdh} meters
- Hydraulic Shaft Power: ${pumpResults.hydraulicPowerKw.toFixed(2)} kW
- Indicative Motor Rating (15% SF): ${pumpResults.motorRatingKw.toFixed(1)} kW (${pumpResults.motorRatingHp.toFixed(1)} HP)

4. TRANSMISSION PIPE REACH HYDRAULICS
------------------------------------------------------------
- Flow Basis: ${project.pipeAssumptions.flowBasis.toUpperCase()}
- Conveyance Flow: ${pipeResults.flowLs.toFixed(2)} L/s (${pipeResults.designFlowM3s.toFixed(5)} m³/s)
- Selected Internal Diameter: DN ${pipeResults.selectedDiameterMm} mm
- Actual Flow Velocity: ${pipeResults.actualVelocity.toFixed(3)} m/s (${pipeResults.status === 'optimal' ? 'Optimal Range 0.6-2.0 m/s' : pipeResults.status.toUpperCase()})
- Hazen-Williams Head Loss: ${pipeResults.headLossM.toFixed(2)} m (${pipeResults.headLossBar.toFixed(2)} bar over ${project.pipeAssumptions.pipeLengthM}m)
- Hydraulic Slope: ${pipeResults.hydraulicGradient.toFixed(2)} m/km

5. GROUNDWATER SUSTAINABILITY & PDA/WSSP TARIFF BILLING
------------------------------------------------------------
- Aquifer Depth Projection: ${project.groundwaterAssumptions.currentWaterTableDepthM.toFixed(1)}m (${populationResults.baseYear}) -> ${groundwaterResults.targetYearDepthM.toFixed(1)}m (${populationResults.targetYear}) @ ${groundwaterResults.projectedAnnualDeclineMYear.toFixed(2)} m/yr (Safe Yield: ${Math.round(groundwaterResults.safeSustainableYieldM3d).toLocaleString()} m³/d)
- Monthly Tariff Revenue: Billed PKR ${(tariffResults.monthlyBilledPkr / 1_000_000).toFixed(2)}M · Collected PKR ${(tariffResults.monthlyCollectedPkr / 1_000_000).toFixed(2)}M · O&M Recovery ${tariffResults.costRecoveryPercent.toFixed(1)}%

Sign-off:
Verified by: M. Inam & Group
Hydraulic Engineering Survey Group — Hayatabad, Peshawar
============================================================`;

    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs z-50 flex items-center justify-center p-3 sm:p-5">
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl max-w-2xl w-full overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between no-print">
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 flex items-center justify-center font-bold">
              <FileText className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-extrabold text-slate-900 dark:text-white text-base">
                Engineering Assessment Report
              </h3>
              <p className="text-[11px] text-slate-400">
                Official documentation & print-ready hydraulic sign-off
              </p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <button
              onClick={handleCopy}
              className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold hover:bg-slate-200 flex items-center space-x-1 cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
            <button
              onClick={handlePrint}
              className="px-3 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold flex items-center space-x-1 cursor-pointer shadow-xs"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print / PDF</span>
            </button>
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500 hover:text-slate-800 dark:hover:text-white transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Report Printable Body */}
        <div className="p-6 sm:p-8 overflow-y-auto space-y-6 text-slate-900 dark:text-slate-100 print:text-black">
          {/* Document Header */}
          <div className="border-b-2 border-slate-900 dark:border-slate-700 pb-4 flex flex-col sm:flex-row justify-between items-start gap-4">
            <div>
              <div className="flex items-center space-x-2 mb-1">
                <Droplets className="w-6 h-6 text-sky-600" />
                <h1 className="text-xl font-black uppercase tracking-tight text-slate-900 dark:text-white">
                  Hydrodemand Pro
                </h1>
              </div>
              <p className="text-xs font-bold text-slate-500 dark:text-slate-400">
                Hayatabad, Peshawar Water Distribution &amp; Hydraulic Calculation Report
              </p>
            </div>
            <div className="text-left sm:text-right text-xs space-y-0.5">
              <p className="font-extrabold text-sky-700 dark:text-sky-400">
                Prepared by: M. Inam &amp; Group
              </p>
              <p className="text-slate-500 dark:text-slate-400">
                Project: {project.name}
              </p>
              <p className="text-slate-600 dark:text-slate-300 font-semibold">
                Zone: {project.activeSectorPlaceName || 'Overall Hayatabad Township (Phases 1–7 + HIE)'}
              </p>
              <p className="text-slate-400">
                Standard: {activePresetName} • {new Date().toLocaleDateString()}
              </p>
            </div>
          </div>

          {/* Existing Condition Baseline */}
          <div className="space-y-2">
            <h2 className="text-xs font-black uppercase tracking-wider text-rose-800 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/60 px-3 py-1 rounded-lg">
              Existing Supply Infrastructure Baseline ({project.existingSupplyAssumptions.distributionZoneCode})
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs pt-1 tabular-nums">
              <div className="p-2.5 border border-slate-200 dark:border-slate-800 rounded-xl">
                <span className="text-[10px] text-slate-400 block">Current Supply</span>
                <strong className="text-slate-900 dark:text-white">{existingResults.currentSupplyM3d.toFixed(0)} m³/d</strong>
              </div>
              <div className="p-2.5 border border-slate-200 dark:border-slate-800 rounded-xl">
                <span className="text-[10px] text-slate-400 block">Supply Gap</span>
                <strong className={existingResults.deficitM3d > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600'}>
                  {existingResults.deficitM3d > 0
                    ? `-${existingResults.deficitM3d.toFixed(0)} m³/d`
                    : `+${Math.abs(existingResults.deficitM3d).toFixed(0)} m³/d`}
                </strong>
              </div>
              <div className="p-2.5 border border-slate-200 dark:border-slate-800 rounded-xl">
                <span className="text-[10px] text-slate-400 block">Tube-Wells / Hours</span>
                <strong className="text-slate-900 dark:text-white">
                  {project.existingSupplyAssumptions.activeTubewells} active ({project.existingSupplyAssumptions.currentSupplyHours}h)
                </strong>
              </div>
              <div className="p-2.5 border border-slate-200 dark:border-slate-800 rounded-xl">
                <span className="text-[10px] text-slate-400 block">OHR / Pressure</span>
                <strong className="text-slate-900 dark:text-white">
                  {project.existingSupplyAssumptions.ohrCapacityM3.toLocaleString()} m³ · {project.existingSupplyAssumptions.residualPressureBar.toFixed(2)} bar
                </strong>
              </div>
            </div>
          </div>

          {/* Section 0: Population Forecast */}
          <div className="space-y-2">
            <h2 className="text-xs font-black uppercase tracking-wider text-indigo-800 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/60 px-3 py-1 rounded-lg">
              0. Population Forecast ({project.populationAssumptions.cityName} · {populationResults.targetYear})
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs pt-1">
              <div className="p-2.5 border border-slate-200 dark:border-slate-800 rounded-xl">
                <span className="text-[10px] text-slate-400 block">Method</span>
                <strong className="text-slate-900 dark:text-white">{populationResults.selectedResult.shortLabel}</strong>
              </div>
              <div className="p-2.5 border border-slate-200 dark:border-slate-800 rounded-xl">
                <span className="text-[10px] text-slate-400 block">Forecasted Pop</span>
                <strong className="font-mono tabular-nums text-sky-600 dark:text-sky-400">
                  {populationResults.selectedResult.forecastedPopulation.toLocaleString()}
                </strong>
              </div>
              <div className="p-2.5 border border-slate-200 dark:border-slate-800 rounded-xl">
                <span className="text-[10px] text-slate-400 block">Design Flow (MLD)</span>
                <strong className="font-mono tabular-nums text-teal-600 dark:text-teal-400">
                  {populationResults.selectedResult.avgDemandMld.toFixed(2)} MLD
                </strong>
              </div>
              <div className="p-2.5 border border-slate-200 dark:border-slate-800 rounded-xl">
                <span className="text-[10px] text-slate-400 block">Fire + Max Daily</span>
                <strong className="font-mono tabular-nums text-amber-600 dark:text-amber-400">
                  {populationResults.selectedResult.firePlusMaxDailyM3s.toFixed(4)} m³/s
                </strong>
              </div>
            </div>
          </div>

          {/* Section 1: Total Demand */}
          <div className="space-y-2">
            <h2 className="text-xs font-black uppercase tracking-wider text-sky-800 dark:text-sky-400 bg-sky-50 dark:bg-sky-950/60 px-3 py-1 rounded-lg">
              1. Total Daily Water Consumption &amp; Special Sub-Modules
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs pt-1 tabular-nums">
              <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl">
                <span className="text-[10px] text-slate-400 uppercase font-bold block">Total Daily Demand</span>
                <span className="text-base font-black text-slate-900 dark:text-white">
                  {Math.round(totalDailyLiters).toLocaleString()} L/d
                </span>
              </div>
              <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl">
                <span className="text-[10px] text-slate-400 uppercase font-bold block">Volumetric Volume</span>
                <span className="text-base font-black text-teal-600 dark:text-teal-400">
                  {totalDailyM3.toFixed(2)} m³/d
                </span>
              </div>
              <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl">
                <span className="text-[10px] text-slate-400 uppercase font-bold block">System Loss ({lossPercentage}%)</span>
                <span className="text-base font-black text-amber-600 dark:text-amber-400">
                  +{Math.round(lossLiters).toLocaleString()} L/d
                </span>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs pt-1 tabular-nums">
              <div className="p-2.5 border border-slate-200 dark:border-slate-800 rounded-xl">
                <span className="text-[10px] font-bold text-slate-400 uppercase block">
                  Hospital Split (9 AM–5 PM / After-Hours)
                </span>
                <strong className="text-slate-900 dark:text-white">
                  {hospitalResults.dayShiftM3.toFixed(1)} m³ Day ({hospitalResults.dayPeakHourlyM3h.toFixed(1)} m³/h) · {hospitalResults.nightShiftM3.toFixed(1)} m³ Night
                </strong>
              </div>
              <div className="p-2.5 border border-slate-200 dark:border-slate-800 rounded-xl">
                <span className="text-[10px] font-bold text-slate-400 uppercase block">
                  Service Stations ({project.serviceStationAssumptions.stationCount} bays · {project.serviceStationAssumptions.reclamationPercent}% reclaimed)
                </span>
                <strong className="text-cyan-700 dark:text-cyan-300">
                  Net Fresh {serviceStationResults.netFreshWaterM3Day.toFixed(1)} m³/d · Booster {serviceStationResults.boosterMotorKw.toFixed(1)} kW
                </strong>
              </div>
            </div>
          </div>

          {/* Section 2: Treatment Sizing */}
          <div className="space-y-2">
            <h2 className="text-xs font-black uppercase tracking-wider text-teal-800 dark:text-teal-400 bg-teal-50 dark:bg-teal-950/60 px-3 py-1 rounded-lg">
              2. Water Treatment Plant (WTP) Sizing
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs pt-1">
              <div className="p-2.5 border border-slate-200 dark:border-slate-800 rounded-xl">
                <span className="text-[10px] text-slate-400 block">Operating Hours</span>
                <strong className="text-slate-900 dark:text-white">{project.plantAssumptions.operatingHours} h/day</strong>
              </div>
              <div className="p-2.5 border border-slate-200 dark:border-slate-800 rounded-xl">
                <span className="text-[10px] text-slate-400 block">Required Net Prod</span>
                <strong className="text-slate-900 dark:text-white">{plantResults.netProdM3h.toFixed(1)} m³/h</strong>
              </div>
              <div className="p-2.5 border border-slate-200 dark:border-slate-800 rounded-xl">
                <span className="text-[10px] text-slate-400 block">Design Capacity</span>
                <strong className="text-sky-600 dark:text-sky-400">{plantResults.designCapM3h.toFixed(1)} m³/h</strong>
              </div>
              <div className="p-2.5 border border-slate-200 dark:border-slate-800 rounded-xl">
                <span className="text-[10px] text-slate-400 block">Raw Water Intake</span>
                <strong className="text-teal-600 dark:text-teal-400">{plantResults.rawIntakeM3h.toFixed(1)} m³/h</strong>
              </div>
            </div>
          </div>

          {/* Section 3: Pump Duty */}
          <div className="space-y-2">
            <h2 className="text-xs font-black uppercase tracking-wider text-amber-800 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/60 px-3 py-1 rounded-lg">
              3. Delivery Pump Duty & Hydraulic Power
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs pt-1">
              <div className="p-2.5 border border-slate-200 dark:border-slate-800 rounded-xl">
                <span className="text-[10px] text-slate-400 block">Pumping Schedule</span>
                <strong className="text-slate-900 dark:text-white">{project.pumpAssumptions.pumpHours} h/day</strong>
              </div>
              <div className="p-2.5 border border-slate-200 dark:border-slate-800 rounded-xl">
                <span className="text-[10px] text-slate-400 block">Delivery Flow Rate</span>
                <strong className="text-slate-900 dark:text-white">{pumpResults.flowLs.toFixed(2)} L/s</strong>
              </div>
              <div className="p-2.5 border border-slate-200 dark:border-slate-800 rounded-xl">
                <span className="text-[10px] text-slate-400 block">Total Dynamic Head</span>
                <strong className="text-slate-900 dark:text-white">{pumpResults.tdh} meters</strong>
              </div>
              <div className="p-2.5 border border-slate-200 dark:border-slate-800 rounded-xl">
                <span className="text-[10px] text-slate-400 block">Motor Rating (+15%)</span>
                <strong className="text-emerald-600 dark:text-emerald-400">
                  {pumpResults.motorRatingKw.toFixed(1)} kW ({pumpResults.motorRatingHp.toFixed(1)} HP)
                </strong>
              </div>
            </div>
          </div>

          {/* Section 4: Pipe Reach */}
          <div className="space-y-2">
            <h2 className="text-xs font-black uppercase tracking-wider text-purple-800 dark:text-purple-400 bg-purple-50 dark:bg-purple-950/60 px-3 py-1 rounded-lg">
              4. Transmission Pipe Hydraulics &amp; Friction Loss
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs pt-1 tabular-nums">
              <div className="p-2.5 border border-slate-200 dark:border-slate-800 rounded-xl">
                <span className="text-[10px] text-slate-400 block">Selected Diameter</span>
                <strong className="text-slate-900 dark:text-white">DN {pipeResults.selectedDiameterMm} mm</strong>
              </div>
              <div className="p-2.5 border border-slate-200 dark:border-slate-800 rounded-xl">
                <span className="text-[10px] text-slate-400 block">Actual Velocity</span>
                <strong className={pipeResults.actualVelocity > 2.0 ? 'text-rose-600' : 'text-emerald-600'}>
                  {pipeResults.actualVelocity.toFixed(3)} m/s
                </strong>
              </div>
              <div className="p-2.5 border border-slate-200 dark:border-slate-800 rounded-xl">
                <span className="text-[10px] text-slate-400 block">Head Loss hf</span>
                <strong className="text-slate-900 dark:text-white">{pipeResults.headLossM.toFixed(2)} m ({pipeResults.headLossBar.toFixed(2)} bar)</strong>
              </div>
              <div className="p-2.5 border border-slate-200 dark:border-slate-800 rounded-xl">
                <span className="text-[10px] text-slate-400 block">Hydraulic Slope</span>
                <strong className="text-slate-900 dark:text-white">{pipeResults.hydraulicGradient.toFixed(2)} m/km</strong>
              </div>
            </div>
          </div>

          {/* Section 5: Disinfection, Groundwater & Tariff Sustainability */}
          <div className="space-y-2">
            <h2 className="text-xs font-black uppercase tracking-wider text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 px-3 py-1 rounded-lg">
              5. Disinfection CT, Aquifer Drawdown &amp; PDA/WSSP Tariff Recovery
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs pt-1 tabular-nums">
              <div className="p-2.5 border border-slate-200 dark:border-slate-800 rounded-xl">
                <span className="text-[10px] text-slate-400 block">Disinfection Check</span>
                <strong className="text-slate-900 dark:text-white">
                  CT {disinfectionResults.actualCtMgMinL.toFixed(1)} · Tail {disinfectionResults.tailEndResidualMgL.toFixed(2)} mg/L
                </strong>
              </div>
              <div className="p-2.5 border border-slate-200 dark:border-slate-800 rounded-xl">
                <span className="text-[10px] text-slate-400 block">Aquifer Depth ({populationResults.targetYear})</span>
                <strong className="text-rose-600 dark:text-rose-400">
                  {groundwaterResults.targetYearDepthM.toFixed(1)} m ({groundwaterResults.projectedAnnualDeclineMYear.toFixed(2)} m/yr)
                </strong>
              </div>
              <div className="p-2.5 border border-slate-200 dark:border-slate-800 rounded-xl">
                <span className="text-[10px] text-slate-400 block">Monthly Collection / Recovery</span>
                <strong className="text-emerald-700 dark:text-emerald-300">
                  PKR {(tariffResults.monthlyCollectedPkr / 1_000_000).toFixed(2)}M ({tariffResults.costRecoveryPercent.toFixed(0)}%)
                </strong>
              </div>
            </div>
          </div>

          {/* Signature Footer */}
          <div className="pt-6 border-t border-slate-200 dark:border-slate-800 flex justify-between items-end">
            <div className="text-[11px] text-slate-400">
              <p>Generated by Hydrodemand Pro Engineering Suite</p>
              <p>Authentic Calculations Grounded in Hydraulic Principles</p>
            </div>
            <div className="text-right">
              <div className="font-serif italic text-base text-slate-800 dark:text-slate-200 underline decoration-sky-500">
                M. Inam &amp; Group
              </div>
              <p className="text-[10px] font-bold text-slate-500 uppercase mt-0.5">
                Hydraulic Survey Team · Hayatabad, Peshawar
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
